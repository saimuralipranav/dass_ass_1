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