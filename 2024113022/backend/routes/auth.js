const express = require('express');
const router = express.Router();
const { body } = require('express-validator');
const { registerParticipant, login, getMe, logout } = require('../controllers/authController');
const { protect } = require('../middleware/auth');
const { validate, checkIIITEmail } = require('../middleware/validation');

const registerValidation = [
  body('firstName').trim().notEmpty().withMessage('First name is required'),
  body('lastName').trim().notEmpty().withMessage('Last name is required'),
  body('email').isEmail().withMessage('Valid email is required'),
  body('participantType').isIn(['IIIT', 'Non-IIIT']).withMessage('Valid participant type required'),
  body('college').trim().notEmpty().withMessage('College name is required'),
  body('contactNumber').trim().notEmpty().withMessage('Contact number is required'),
  body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters')
];

const loginValidation = [
  body('email').isEmail().withMessage('Valid email is required'),
  body('password').notEmpty().withMessage('Password is required')
];

router.post('/register', registerValidation, validate, checkIIITEmail, registerParticipant);
router.post('/login', loginValidation, validate, login);
router.get('/me', protect, getMe);
router.post('/logout', protect, logout);

module.exports = router;
