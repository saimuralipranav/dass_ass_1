const { validationResult } = require('express-validator');

/**
 * Validate request and return errors if any
 */
const validate = (req, res, next) => {
  const errors = validationResult(req);
  
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      errors: errors.array().map(err => ({
        field: err.path,
        message: err.msg
      }))
    });
  }
  
  next();
};

/**
 * Validate IIIT email domain
 */
const validateIIITEmail = (email) => {
  const iiitEmailRegex = /^[a-zA-Z0-9._%+-]+@(iiit\.ac\.in|research\.iiit\.ac\.in|students\.iiit\.ac\.in)$/;
  return iiitEmailRegex.test(email.toLowerCase());
};

/**
 * Middleware to check IIIT email for IIIT participants
 */
const checkIIITEmail = (req, res, next) => {
  const { email, participantType } = req.body;
  
  if (participantType === 'IIIT' && !validateIIITEmail(email)) {
    return res.status(400).json({
      success: false,
      error: 'IIIT participants must use @iiit.ac.in, @research.iiit.ac.in, or @students.iiit.ac.in email address'
    });
  }
  
  next();
};

module.exports = {
  validate,
  validateIIITEmail,
  checkIIITEmail
};
