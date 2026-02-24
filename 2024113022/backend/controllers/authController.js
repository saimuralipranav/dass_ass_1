const User = require('../models/User');
const Organizer = require('../models/Organizer');
const Admin = require('../models/Admin');
const { generateAuthToken } = require('../utils/jwt');
const { sendRegistrationEmail } = require('../utils/email');

/**
 * @route   POST /api/auth/register
 * @desc    Register a new participant
 * @access  Public
 */
exports.registerParticipant = async (req, res) => {
  try {
    const {
      firstName,
      lastName,
      email,
      participantType,
      college,
      contactNumber,
      password,
      interests,
      followedClubs
    } = req.body;
    
    // Check if user already exists
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({
        success: false,
        error: 'User with this email already exists'
      });
    }
    
    // Create user
    const user = await User.create({
      firstName,
      lastName,
      email,
      participantType,
      college,
      contactNumber,
      password,
      interests: interests || [],
      followedClubs: followedClubs || []
    });
    
    // Generate token
    const token = generateAuthToken(user, 'participant');
    
    // Send registration email (don't wait)
    sendRegistrationEmail({
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      participantType: user.participantType
    }).catch(err => console.error('Email error:', err));
    
    res.status(201).json({
      success: true,
      message: 'Registration successful',
      user: user.toPublicJSON(),
      token
    });
  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({
      success: false,
      error: error.message || 'Registration failed'
    });
  }
};

/**
 * @route   POST /api/auth/login
 * @desc    Login user (Participant, Organizer, or Admin)
 * @access  Public
 */
exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;
    
    if (!email || !password) {
      return res.status(400).json({
        success: false,
        error: 'Please provide email and password'
      });
    }
    
    // Check in all user types
    let user = null;
    let role = null;
    
    // Check Participant
    user = await User.findOne({ email }).select('+password');
    if (user) {
      role = 'participant';
    }
    
    // Check Organizer if not found
    if (!user) {
      user = await Organizer.findOne({ $or: [{ loginEmail: email }, { contactEmail: email }] }).select('+password');
      if (user) {
        role = 'organizer';
        
        // Check if organizer is approved
        if (!user.isApproved || user.accountStatus === 'Disabled' || user.accountStatus === 'Archived') {
          const status = user.accountStatus || 'Disabled';
          return res.status(403).json({
            success: false,
            error: `Your organizer account is ${status.toLowerCase()}. Contact admin.`
          });
        }
      }
    }
    
    // Check Admin if not found
    if (!user) {
      user = await Admin.findOne({ email }).select('+password');
      if (user) {
        role = 'admin';
      }
    }
    
    if (!user) {
      return res.status(401).json({
        success: false,
        error: 'Invalid credentials'
      });
    }
    
    // Check password
    const isPasswordMatch = await user.comparePassword(password);
    if (!isPasswordMatch) {
      return res.status(401).json({
        success: false,
        error: 'Invalid credentials'
      });
    }
    
    // Generate token
    const token = generateAuthToken(user, role);
    
    // Prepare user data based on role
    let userData;
    if (role === 'participant') {
      userData = user.toPublicJSON();
    } else if (role === 'organizer') {
      userData = user.toPublicJSON();
    } else {
      userData = {
        id: user._id,
        firstName: user.firstName,
        lastName: user.lastName,
        email: user.email,
        role: user.role
      };
    }
    
    res.status(200).json({
      success: true,
      user: userData,
      role,
      token
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({
      success: false,
      error: 'Login failed'
    });
  }
};

/**
 * @route   GET /api/auth/me
 * @desc    Get current logged in user
 * @access  Private
 */
exports.getMe = async (req, res) => {
  try {
    let userData;
    
    if (req.userRole === 'participant') {
      userData = req.user.toPublicJSON();
    } else if (req.userRole === 'organizer') {
      userData = req.user.toPublicJSON();
    } else {
      userData = {
        id: req.user._id,
        firstName: req.user.firstName,
        lastName: req.user.lastName,
        email: req.user.email,
        role: req.user.role
      };
    }
    
    res.status(200).json({
      success: true,
      user: userData,
      role: req.userRole
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: 'Failed to get user data'
    });
  }
};

/**
 * @route   POST /api/auth/logout
 * @desc    Logout user (client-side token removal)
 * @access  Private
 */
exports.logout = async (req, res) => {
  res.status(200).json({
    success: true,
    message: 'Logout successful'
  });
};
