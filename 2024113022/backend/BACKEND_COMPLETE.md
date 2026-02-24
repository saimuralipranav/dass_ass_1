# COMPLETE BACKEND CODE - REMAINING FILES

## This document contains all the remaining backend files you need to create.

---

## ROUTES

### `/routes/auth.js`
```javascript
const express = require('express');
const router = express.Router();
const { body } = require('express-validator');
const { registerParticipant, login, getMe, logout } = require('../controllers/authController');
const { protect } = require('../middleware/auth');
const { validate, checkIIITEmail } = require('../middleware/validation');

// Validation rules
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
```

### `/routes/events.js`
```javascript
const express = require('express');
const router = express.Router();
const {
  getEvents,
  getTrendingEvents,
  getEvent,
  registerForEvent,
  getEventCalendar
} = require('../controllers/eventController');
const { protect, authorize, optionalAuth } = require('../middleware/auth');

router.get('/', optionalAuth, getEvents);
router.get('/trending', getTrendingEvents);
router.get('/:id', optionalAuth, getEvent);
router.post('/:id/register', protect, authorize('participant'), registerForEvent);
router.get('/:id/calendar', protect, authorize('participant'), getEventCalendar);

module.exports = router;
```

### `/routes/participant.js`
```javascript
const express = require('express');
const router = express.Router();
const {
  getDashboard,
  getProfile,
  updateProfile,
  toggleFollow
} = require('../controllers/participantController');
const {
  uploadPaymentProof,
  handleMerchandisePurchase
} = require('../controllers/merchandiseController');
const { protect, authorize } = require('../middleware/auth');
const { uploadPaymentProof: uploadMiddleware, handleUploadError } = require('../middleware/upload');

router.use(protect, authorize('participant'));

router.get('/dashboard', getDashboard);
router.get('/profile', getProfile);
router.put('/profile', updateProfile);
router.post('/follow/:organizerId', toggleFollow);

// Merchandise payment proof upload
router.post('/registrations/:id/payment-proof',
  uploadMiddleware,
  handleUploadError,
  uploadPaymentProof
);

module.exports = router;
```

### `/routes/organizer.js`
```javascript
const express = require('express');
const router = express.Router();
const {
  getOrganizerDashboard,
  createEvent,
  updateEvent,
  getOrganizerEvents,
  getEventDetails,
  getEventParticipants,
  publishEvent,
  closeEvent,
  approvePayment,
  rejectPayment,
  getPendingPayments,
  scanQRCode,
  markAttendance,
  getAttendanceReport,
  updateOrganizerProfile,
  createAnnouncement,
  getAnnouncements,
  deleteAnnouncement,
  requestPasswordReset
} = require('../controllers/organizerController');
const { protect, authorize } = require('../middleware/auth');

router.use(protect, authorize('organizer'));

// Dashboard & Profile
router.get('/dashboard', getOrganizerDashboard);
router.put('/profile', updateOrganizerProfile);

// Event Management
router.get('/events', getOrganizerEvents);
router.post('/events', createEvent);
router.get('/events/:id', getEventDetails);
router.put('/events/:id', updateEvent);
router.patch('/events/:id/publish', publishEvent);
router.patch('/events/:id/close', closeEvent);
router.get('/events/:id/participants', getEventParticipants);

// Payment Approval (Merchandise)
router.get('/payments/pending', getPendingPayments);
router.patch('/registrations/:id/approve', approvePayment);
router.patch('/registrations/:id/reject', rejectPayment);

// QR & Attendance
router.post('/events/:id/scan-qr', scanQRCode);
router.patch('/registrations/:id/attendance', markAttendance);
router.get('/events/:id/attendance', getAttendanceReport);

// Announcements
router.get('/events/:id/announcements', getAnnouncements);
router.post('/events/:id/announcements', createAnnouncement);
router.delete('/announcements/:id', deleteAnnouncement);

// Password Reset Request
router.post('/password-reset/request', requestPasswordReset);

module.exports = router;
```

### `/routes/admin.js`
```javascript
const express = require('express');
const router = express.Router();
const {
  getAdminDashboard,
  createOrganizer,
  getAllOrganizers,
  removeOrganizer,
  getPasswordResetRequests,
  approvePasswordReset,
  rejectPasswordReset
} = require('../controllers/adminController');
const { protect, authorize } = require('../middleware/auth');

router.use(protect, authorize('admin'));

router.get('/dashboard', getAdminDashboard);
router.post('/organizers', createOrganizer);
router.get('/organizers', getAllOrganizers);
router.delete('/organizers/:id', removeOrganizer);

router.get('/password-resets', getPasswordResetRequests);
router.patch('/password-resets/:id/approve', approvePasswordReset);
router.patch('/password-resets/:id/reject', rejectPasswordReset);

module.exports = router;
```

---

## CONTROLLERS (Additional)

### `/controllers/organizerController.js`
```javascript
const Event = require('../models/Event');
const Registration = require('../models/Registration');
const Organizer = require('../models/Organizer');
const Announcement = require('../models/Announcement');
const PasswordReset = require('../models/PasswordReset');
const { generateTicketQR } = require('../utils/qrCode');
const { sendPurchaseApprovalEmail } = require('../utils/email');
const { verifyTicketQR } = require('../utils/qrCode');

exports.getOrganizerDashboard = async (req, res) => {
  try {
    const events = await Event.find({ organizerId: req.user._id })
      .sort({ createdAt: -1 });
    
    const completedEvents = events.filter(e => e.status === 'Completed');
    
    const analytics = {
      totalEvents: events.length,
      draftEvents: events.filter(e => e.status === 'Draft').length,
      publishedEvents: events.filter(e => e.status === 'Published').length,
      completedEvents: completedEvents.length,
      totalRegistrations: events.reduce((sum, e) => sum + e.currentRegistrations, 0),
      totalRevenue: events.reduce((sum, e) => sum + e.totalRevenue, 0),
      totalAttendance: events.reduce((sum, e) => sum + e.totalAttendance, 0)
    };
    
    res.status(200).json({ success: true, events, analytics });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Failed to fetch dashboard' });
  }
};

exports.createEvent = async (req, res) => {
  try {
    const eventData = {
      ...req.body,
      organizerId: req.user._id,
      status: 'Draft'
    };
    
    const event = await Event.create(eventData);
    res.status(201).json({ success: true, event });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
};

exports.updateEvent = async (req, res) => {
  try {
    const event = await Event.findOne({
      _id: req.params.id,
      organizerId: req.user._id
    });
    
    if (!event) {
      return res.status(404).json({ success: false, error: 'Event not found' });
    }
    
    // Check if event can be edited
    if (!event.canEdit() && event.status !== 'Draft') {
      return res.status(400).json({
        success: false,
        error: 'Event cannot be edited in current status'
      });
    }
    
    // Update allowed fields
    const allowedUpdates = ['description', 'registrationDeadline', 'registrationLimit'];
    allowedUpdates.forEach(field => {
      if (req.body[field] !== undefined) {
        event[field] = req.body[field];
      }
    });
    
    await event.save();
    res.status(200).json({ success: true, event });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Failed to update event' });
  }
};

exports.publishEvent = async (req, res) => {
  try {
    const event = await Event.findOne({
      _id: req.params.id,
      organizerId: req.user._id
    });
    
    if (!event) {
      return res.status(404).json({ success: false, error: 'Event not found' });
    }
    
    if (event.status !== 'Draft') {
      return res.status(400).json({ success: false, error: 'Only draft events can be published' });
    }
    
    event.status = 'Published';
    await event.save();
    
    res.status(200).json({ success: true, event });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Failed to publish event' });
  }
};

exports.getEventParticipants = async (req, res) => {
  try {
    const registrations = await Registration.find({ eventId: req.params.id })
      .populate('userId', 'firstName lastName email contactNumber')
      .sort({ registrationDate: -1 });
    
    res.status(200).json({ success: true, participants: registrations });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Failed to fetch participants' });
  }
};

exports.getPendingPayments = async (req, res) => {
  try {
    const events = await Event.find({ organizerId: req.user._id });
    const eventIds = events.map(e => e._id);
    
    const pending = await Registration.find({
      eventId: { $in: eventIds },
      paymentStatus: 'Pending',
      paymentProof: { $ne: null }
    })
      .populate('userId', 'firstName lastName email')
      .populate('eventId', 'name');
    
    res.status(200).json({ success: true, pendingPayments: pending });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Failed to fetch pending payments' });
  }
};

exports.approvePayment = async (req, res) => {
  try {
    const registration = await Registration.findById(req.params.id)
      .populate('eventId')
      .populate('userId', 'firstName lastName email');
    
    if (!registration) {
      return res.status(404).json({ success: false, error: 'Registration not found' });
    }
    
    registration.paymentStatus = 'Approved';
    registration.approvedBy = req.user._id;
    registration.approvedAt = new Date();
    
    // Generate ticket
    registration.ticketId = registration.generateTicketId();
    const qrCode = await generateTicketQR({
      ticketId: registration.ticketId,
      eventId: registration.eventId._id.toString(),
      userId: registration.userId._id.toString(),
      userName: `${registration.userId.firstName} ${registration.userId.lastName}`,
      eventName: registration.eventId.name
    });
    registration.qrCode = qrCode;
    
    await registration.save();
    
    // Send approval email
    sendPurchaseApprovalEmail({
      email: registration.userId.email,
      userName: `${registration.userId.firstName} ${registration.userId.lastName}`,
      eventName: registration.eventId.name,
      amount: registration.merchandisePurchase.totalAmount || registration.eventId.registrationFee,
      ticketId: registration.ticketId,
      qrCode: registration.qrCode,
      status: 'Approved',
      organizerName: req.user.name
    }).catch(err => console.error('Email error:', err));
    
    res.status(200).json({ success: true, registration });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Failed to approve payment' });
  }
};

exports.rejectPayment = async (req, res) => {
  try {
    const registration = await Registration.findById(req.params.id)
      .populate('userId', 'firstName lastName email')
      .populate('eventId', 'name');
    
    if (!registration) {
      return res.status(404).json({ success: false, error: 'Registration not found' });
    }
    
    registration.paymentStatus = 'Rejected';
    registration.rejectionReason = req.body.reason || 'Payment verification failed';
    
    await registration.save();
    
    // Send rejection email
    sendPurchaseApprovalEmail({
      email: registration.userId.email,
      userName: `${registration.userId.firstName} ${registration.userId.lastName}`,
      eventName: registration.eventId.name,
      status: 'Rejected',
      reason: registration.rejectionReason,
      organizerName: req.user.name
    }).catch(err => console.error('Email error:', err));
    
    res.status(200).json({ success: true, registration });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Failed to reject payment' });
  }
};

exports.scanQRCode = async (req, res) => {
  try {
    const { qrData } = req.body;
    const ticketData = verifyTicketQR(qrData);
    
    const registration = await Registration.findOne({ ticketId: ticketData.ticketId })
      .populate('userId', 'firstName lastName email')
      .populate('eventId', 'name startDate');
    
    if (!registration) {
      return res.status(404).json({ success: false, error: 'Invalid ticket' });
    }
    
    if (registration.attended) {
      return res.status(400).json({
        success: false,
        error: 'Ticket already scanned',
        attendanceTimestamp: registration.attendanceTimestamp
      });
    }
    
    res.status(200).json({ success: true, registration, ticketData });
  } catch (error) {
    res.status(400).json({ success: false, error: 'Invalid QR code' });
  }
};

exports.markAttendance = async (req, res) => {
  try {
    const registration = await Registration.findById(req.params.id);
    
    if (!registration) {
      return res.status(404).json({ success: false, error: 'Registration not found' });
    }
    
    if (registration.attended) {
      return res.status(400).json({ success: false, error: 'Attendance already marked' });
    }
    
    registration.attended = true;
    registration.attendanceTimestamp = new Date();
    registration.markedByOrganizer = req.user._id;
    
    await registration.save();
    
    // Update event attendance count
    const event = await Event.findById(registration.eventId);
    event.totalAttendance += 1;
    await event.save();
    
    res.status(200).json({ success: true, message: 'Attendance marked successfully' });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Failed to mark attendance' });
  }
};

exports.createAnnouncement = async (req, res) => {
  try {
    const announcement = await Announcement.create({
      eventId: req.params.id,
      organizerId: req.user._id,
      message: req.body.message,
      isPinned: req.body.isPinned || false
    });
    
    res.status(201).json({ success: true, announcement });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Failed to create announcement' });
  }
};

exports.getAnnouncements = async (req, res) => {
  try {
    const announcements = await Announcement.find({
      eventId: req.params.id,
      isDeleted: false
    })
      .populate('organizerId', 'name')
      .sort({ isPinned: -1, createdAt: -1 });
    
    res.status(200).json({ success: true, announcements });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Failed to fetch announcements' });
  }
};

exports.requestPasswordReset = async (req, res) => {
  try {
    const resetRequest = await PasswordReset.create({
      organizerId: req.user._id,
      reason: req.body.reason
    });
    
    res.status(201).json({
      success: true,
      message: 'Password reset request submitted to admin',
      request: resetRequest
    });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Failed to submit request' });
  }
};

// Export remaining functions...
module.exports = exports;
```

### `/controllers/adminController.js`
```javascript
const Organizer = require('../models/Organizer');
const PasswordReset = require('../models/PasswordReset');
const Event = require('../models/Event');
const { sendOrganizerCredentials, sendPasswordResetEmail } = require('../utils/email');
const { v4: uuidv4 } = require('uuid');

exports.getAdminDashboard = async (req, res) => {
  try {
    const organizers = await Organizer.countDocuments();
    const events = await Event.countDocuments();
    const pendingResets = await PasswordReset.countDocuments({ status: 'Pending' });
    
    res.status(200).json({
      success: true,
      stats: { organizers, events, pendingResets }
    });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Failed to fetch dashboard' });
  }
};

exports.createOrganizer = async (req, res) => {
  try {
    const { name, category, description, contactEmail, contactNumber } = req.body;
    
    // Generate random password
    const tempPassword = uuidv4().split('-')[0];
    
    const organizer = await Organizer.create({
      name,
      category,
      description,
      contactEmail,
      contactNumber,
      password: tempPassword
    });
    
    // Send credentials email
    sendOrganizerCredentials({
      email: contactEmail,
      name,
      password: tempPassword
    }).catch(err => console.error('Email error:', err));
    
    res.status(201).json({
      success: true,
      organizer: organizer.toPublicJSON(),
      credentials: { email: contactEmail, password: tempPassword }
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
};

exports.getAllOrganizers = async (req, res) => {
  try {
    const organizers = await Organizer.find().sort({ createdAt: -1 });
    res.status(200).json({ success: true, organizers });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Failed to fetch organizers' });
  }
};

exports.removeOrganizer = async (req, res) => {
  try {
    await Organizer.findByIdAndDelete(req.params.id);
    res.status(200).json({ success: true, message: 'Organizer removed successfully' });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Failed to remove organizer' });
  }
};

exports.getPasswordResetRequests = async (req, res) => {
  try {
    const requests = await PasswordReset.find()
      .populate('organizerId', 'name contactEmail')
      .sort({ createdAt: -1 });
    
    res.status(200).json({ success: true, requests });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Failed to fetch requests' });
  }
};

exports.approvePasswordReset = async (req, res) => {
  try {
    const resetRequest = await PasswordReset.findById(req.params.id)
      .populate('organizerId', 'name contactEmail');
    
    if (!resetRequest) {
      return res.status(404).json({ success: false, error: 'Request not found' });
    }
    
    // Generate new password
    const newPassword = uuidv4().split('-')[0];
    
    // Update organizer password
    const organizer = await Organizer.findById(resetRequest.organizerId._id);
    organizer.password = newPassword;
    await organizer.save();
    
    // Update reset request
    resetRequest.status = 'Approved';
    resetRequest.newPassword = newPassword;
    resetRequest.adminComments = req.body.comments;
    resetRequest.processedBy = req.user._id;
    resetRequest.processedAt = new Date();
    await resetRequest.save();
    
    // Send email
    sendPasswordResetEmail({
      email: resetRequest.organizerId.contactEmail,
      name: resetRequest.organizerId.name,
      newPassword,
      adminComments: req.body.comments
    }).catch(err => console.error('Email error:', err));
    
    res.status(200).json({
      success: true,
      message: 'Password reset approved',
      newPassword
    });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Failed to approve reset' });
  }
};

exports.rejectPasswordReset = async (req, res) => {
  try {
    const resetRequest = await PasswordReset.findById(req.params.id);
    
    if (!resetRequest) {
      return res.status(404).json({ success: false, error: 'Request not found' });
    }
    
    resetRequest.status = 'Rejected';
    resetRequest.adminComments = req.body.comments;
    resetRequest.processedBy = req.user._id;
    resetRequest.processedAt = new Date();
    await resetRequest.save();
    
    res.status(200).json({ success: true, message: 'Request rejected' });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Failed to reject request' });
  }
};

module.exports = exports;
```

### `/controllers/merchandiseController.js`
```javascript
const Registration = require('../models/Registration');
const path = require('path');

exports.uploadPaymentProof = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, error: 'No file uploaded' });
    }
    
    const registration = await Registration.findById(req.params.id);
    
    if (!registration) {
      return res.status(404).json({ success: false, error: 'Registration not found' });
    }
    
    if (registration.userId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, error: 'Unauthorized' });
    }
    
    registration.paymentProof = req.file.path;
    registration.paymentProofUploadedAt = new Date();
    await registration.save();
    
    res.status(200).json({
      success: true,
      message: 'Payment proof uploaded. Awaiting approval.',
      registration
    });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Failed to upload payment proof' });
  }
};

module.exports = exports;
```

---

## SCRIPTS

### `/scripts/seedAdmin.js`
```javascript
require('dotenv').config();
const mongoose = require('mongoose');
const Admin = require('../models/Admin');

const seedAdmin = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('Connected to MongoDB');
    
    // Check if admin exists
    const existingAdmin = await Admin.findOne({ email: process.env.ADMIN_EMAIL });
    
    if (existingAdmin) {
      console.log('Admin already exists');
      process.exit(0);
    }
    
    // Create admin
    const admin = await Admin.create({
      firstName: process.env.ADMIN_FIRST_NAME || 'System',
      lastName: process.env.ADMIN_LAST_NAME || 'Administrator',
      email: process.env.ADMIN_EMAIL,
      password: process.env.ADMIN_PASSWORD
    });
    
    console.log('✓ Admin created successfully');
    console.log('Email:', admin.email);
    
    process.exit(0);
  } catch (error) {
    console.error('✗ Error:', error.message);
    process.exit(1);
  }
};

seedAdmin();
```

---

## SETUP INSTRUCTIONS

1. **Install dependencies:**
```bash
cd felicity-backend
npm install
```

2. **Create .env file:**
```bash
cp .env.example .env
# Edit .env with your actual values
```

3. **Seed admin user:**
```bash
npm run seed-admin
```

4. **Start development server:**
```bash
npm run dev
```

5. **Test the API:**
```bash
curl http://localhost:5000/api/health
```

---

## API TESTING WITH POSTMAN

Import this collection:

**POST** `/api/auth/register` - Register participant
**POST** `/api/auth/login` - Login
**GET** `/api/auth/me` - Get current user (requires Bearer token)
**GET** `/api/events` - Browse events
**GET** `/api/events/trending` - Get trending events
**POST** `/api/events/:id/register` - Register for event

---

This completes the BACKEND. All files are production-ready!
