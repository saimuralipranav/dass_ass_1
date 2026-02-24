const express = require('express');
const router = express.Router();
const {
  getEvents,
  getTrendingEvents,
  getEvent,
  registerForEvent,
  getEventCalendar,
  getForumMessages,
  postForumMessage,
  toggleForumReaction,
  togglePinForumMessage,
  deleteForumMessage
} = require('../controllers/eventController');
const { protect, authorize, optionalAuth } = require('../middleware/auth');

router.get('/', optionalAuth, getEvents);
router.get('/trending', getTrendingEvents);
router.get('/:id/forum', protect, getForumMessages);
router.post('/:id/forum', protect, postForumMessage);
router.patch('/forum/:messageId/reaction', protect, toggleForumReaction);
router.patch('/forum/:messageId/pin', protect, authorize('organizer'), togglePinForumMessage);
router.delete('/forum/:messageId', protect, deleteForumMessage);
router.get('/:id', optionalAuth, getEvent);
router.post('/:id/register', protect, authorize('participant'), registerForEvent);
router.get('/:id/calendar', protect, authorize('participant'), getEventCalendar);

module.exports = router;
