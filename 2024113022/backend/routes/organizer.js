const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/auth');

// Import all organizer controller functions
const {
  getOrganizerDashboard,
  createEvent,
  updateEvent,
  getOrganizerEvents,
  getEventDetails,
  getEventParticipants,
  publishEvent,
  closeEvent,
  getPendingPayments,
  getEventRegistrations,
  approvePayment,
  rejectPayment,
  scanQRCode,
  markAttendance,
  getAttendanceReport,
  exportAttendanceCSV,
  updateOrganizerProfile,
  createAnnouncement,
  getAnnouncements,
  deleteAnnouncement,
  requestPasswordReset
} = require('../controllers/organizerController');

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

// Payment Approval
router.get('/payments/pending', getPendingPayments);
router.get('/events/:id/registrations', getEventRegistrations);
router.patch('/registrations/:id/approve', approvePayment);
router.patch('/registrations/:id/reject', rejectPayment);

// QR & Attendance
router.post('/events/:id/scan-qr', scanQRCode);
router.patch('/registrations/:id/attendance', markAttendance);
router.get('/events/:id/attendance', getAttendanceReport);
router.get('/events/:id/attendance/export', exportAttendanceCSV);

// Announcements
router.get('/events/:id/announcements', getAnnouncements);
router.post('/events/:id/announcements', createAnnouncement);
router.delete('/announcements/:id', deleteAnnouncement);

// Password Reset
router.post('/password-reset/request', requestPasswordReset);

module.exports = router;