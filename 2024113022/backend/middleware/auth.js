const { verifyToken } = require('../utils/jwt');
const User = require('../models/User');
const Organizer = require('../models/Organizer');
const Admin = require('../models/Admin');

/**
 * Protect routes - verify JWT token
 */
const protect = async (req, res, next) => {
  try {
    let token;
    
    // Get token from header
    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
      token = req.headers.authorization.split(' ')[1];
    }
    
    if (!token) {
      return res.status(401).json({
        success: false,
        error: 'Not authorized to access this route. Please login.'
      });
    }
    
    try {
      // Verify token
      const decoded = verifyToken(token);
      
      // Attach user to request based on role
      if (decoded.role === 'participant') {
        req.user = await User.findById(decoded.id).select('-password');
      } else if (decoded.role === 'organizer') {
        req.user = await Organizer.findById(decoded.id).select('-password');
      } else if (decoded.role === 'admin') {
        req.user = await Admin.findById(decoded.id).select('-password');
      }
      
      if (!req.user) {
        return res.status(401).json({
          success: false,
          error: 'User not found. Token invalid.'
        });
      }
      
      req.userRole = decoded.role;
      next();
    } catch (error) {
      return res.status(401).json({
        success: false,
        error: 'Not authorized. Invalid or expired token.'
      });
    }
  } catch (error) {
    return res.status(500).json({
      success: false,
      error: 'Server error during authentication'
    });
  }
};

/**
 * Authorize specific roles
 * @param  {...String} roles - Allowed roles
 */
const authorize = (...roles) => {
  return (req, res, next) => {
    if (!roles.includes(req.userRole)) {
      return res.status(403).json({
        success: false,
        error: `User role '${req.userRole}' is not authorized to access this route`
      });
    }
    next();
  };
};

/**
 * Optional auth - attach user if token exists but don't block
 */
const optionalAuth = async (req, res, next) => {
  try {
    let token;
    
    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
      token = req.headers.authorization.split(' ')[1];
    }
    
    if (token) {
      try {
        const decoded = verifyToken(token);
        
        if (decoded.role === 'participant') {
          req.user = await User.findById(decoded.id).select('-password');
        } else if (decoded.role === 'organizer') {
          req.user = await Organizer.findById(decoded.id).select('-password');
        } else if (decoded.role === 'admin') {
          req.user = await Admin.findById(decoded.id).select('-password');
        }
        
        req.userRole = decoded.role;
      } catch (error) {
        // Token invalid but don't block request
        req.user = null;
        req.userRole = null;
      }
    }
    
    next();
  } catch (error) {
    next();
  }
};

module.exports = {
  protect,
  authorize,
  optionalAuth
};
