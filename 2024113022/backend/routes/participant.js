const express = require('express');
const router = express.Router();
const {
  getDashboard,
  getProfile,
  updateProfile,
  changePassword,
  toggleFollow,
  uploadPaymentProof,
  getOrganizers,
  getOrganizerDetail
} = require('../controllers/participantController');
const { protect, authorize } = require('../middleware/auth');
const { uploadPaymentProof: uploadMiddleware } = require('../middleware/upload');

router.use(protect, authorize('participant'));

router.get('/dashboard', getDashboard);
router.get('/profile', getProfile);
router.put('/profile', updateProfile);
router.patch('/profile/password', changePassword);
router.get('/organizers', getOrganizers);
router.get('/organizers/:id', getOrganizerDetail);
router.post('/follow/:organizerId', toggleFollow);
router.post('/registrations/:id/upload-payment', uploadMiddleware, uploadPaymentProof);

module.exports = router;
