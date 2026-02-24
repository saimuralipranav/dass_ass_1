const Event = require('../models/Event');
const Registration = require('../models/Registration');
const Organizer = require('../models/Organizer');
const User = require('../models/User');
const ForumMessage = require('../models/ForumMessage');
const { generateTicketQR } = require('../utils/qrCode');
const { sendEventTicket } = require('../utils/email');
const { generateICSFile, generateGoogleCalendarURL, generateOutlookCalendarURL } = require('../utils/calendar');
const { deriveDisplayStatus, withDisplayStatus } = require('../utils/eventStatus');

const levenshteinDistance = (a = '', b = '') => {
  const source = a.toLowerCase();
  const target = b.toLowerCase();
  const matrix = Array(target.length + 1).fill(null).map(() => Array(source.length + 1).fill(0));

  for (let i = 0; i <= source.length; i += 1) matrix[0][i] = i;
  for (let j = 0; j <= target.length; j += 1) matrix[j][0] = j;

  for (let j = 1; j <= target.length; j += 1) {
    for (let i = 1; i <= source.length; i += 1) {
      const indicator = source[i - 1] === target[j - 1] ? 0 : 1;
      matrix[j][i] = Math.min(
        matrix[j][i - 1] + 1,
        matrix[j - 1][i] + 1,
        matrix[j - 1][i - 1] + indicator
      );
    }
  }

  return matrix[target.length][source.length];
};

const isFuzzyMatch = (text, keyword) => {
  if (!text || !keyword) return false;
  const normalizedText = text.toLowerCase();
  const normalizedKeyword = keyword.toLowerCase();

  // Exact substring match (primary check)
  if (normalizedText.includes(normalizedKeyword)) return true;

  // For very short keywords (< 3 chars), only do exact substring matching
  // to avoid too many false positives with fuzzy matching
  if (normalizedKeyword.length < 3) return false;

  // Fuzzy matching for longer keywords
  const words = normalizedText.split(/\s+/).filter(Boolean);
  const threshold = normalizedKeyword.length > 6 ? 2 : 1;
  return words.some(word => levenshteinDistance(word, normalizedKeyword) <= threshold);
};

const canUserAccessForum = async (eventId, user, userRole) => {
  const event = await Event.findById(eventId).select('organizerId');
  if (!event) return { allowed: false, reason: 'Event not found' };

  if (userRole === 'organizer') {
    if (event.organizerId.toString() !== user._id.toString()) {
      return { allowed: false, reason: 'Not authorized for this event forum' };
    }
    return { allowed: true, event };
  }

  if (userRole === 'participant') {
    const registration = await Registration.findOne({
      eventId,
      userId: user._id,
      status: 'Active',
      paymentStatus: { $in: ['Completed', 'Approved'] }
    }).select('_id');

    if (!registration) {
      return { allowed: false, reason: 'Only registered participants can access this forum' };
    }
    return { allowed: true, event };
  }

  return { allowed: false, reason: 'Role not authorized for forum access' };
};

/**
 * @route   GET /api/events
 * @desc    Get all published events with search and filters
 * @access  Public
 */
exports.getEvents = async (req, res) => {
  try {
    const {
      search,
      type,
      eligibility,
      startDate,
      endDate,
      followedClubs,
      page = 1,
      limit = 20
    } = req.query;
    
    let query = { status: { $in: ['Published', 'Ongoing'] } };
    
    // Filters
    if (type) {
      query.type = type;
    }
    
    if (eligibility && eligibility !== 'All') {
      query.eligibility = { $in: [eligibility, 'All'] };
    }
    
    // Date range filter
    if (startDate || endDate) {
      query.startDate = {};
      if (startDate) query.startDate.$gte = new Date(startDate);
      if (endDate) query.startDate.$lte = new Date(endDate);
    }
    
    // Followed clubs filter
    if (followedClubs === 'true' && req.user && req.userRole === 'participant') {
      query.organizerId = { $in: req.user.followedClubs || [] };
    } else if (followedClubs && followedClubs !== 'true' && req.user) {
      const clubIds = Array.isArray(followedClubs) ? followedClubs : [followedClubs];
      query.organizerId = { $in: clubIds };
    }

    let events = await Event.find(query)
      .populate('organizerId', 'name category')
      .sort({ startDate: 1 });

    const now = new Date();
    events = events
      .map(event => withDisplayStatus(event, now))
      .filter(event => ['Published', 'Ongoing'].includes(event.displayStatus));

    if (search) {
      const searchTerm = search.trim().toLowerCase();
      events = events.filter(event => {
        const organizerName = event.organizerId?.name || '';
        const tagsText = (event.tags || []).join(' ');
        return (
          isFuzzyMatch(event.name, searchTerm) ||
          isFuzzyMatch(organizerName, searchTerm) ||
          isFuzzyMatch(tagsText, searchTerm)
        );
      });
    }

    if (req.user && req.userRole === 'participant' && Array.isArray(req.user.interests) && req.user.interests.length > 0) {
      const interestSet = new Set(req.user.interests.map(interest => interest.toLowerCase()));
      events.sort((a, b) => {
        const aScore = (a.tags || []).filter(tag => interestSet.has(tag.toLowerCase())).length;
        const bScore = (b.tags || []).filter(tag => interestSet.has(tag.toLowerCase())).length;
        return bScore - aScore;
      });
    }

    const parsedPage = parseInt(page, 10);
    const parsedLimit = parseInt(limit, 10);
    const total = events.length;
    const skip = (parsedPage - 1) * parsedLimit;
    const paginatedEvents = events.slice(skip, skip + parsedLimit);
    
    res.status(200).json({
      success: true,
      count: paginatedEvents.length,
      total,
      page: parsedPage,
      pages: Math.ceil(total / parsedLimit),
      events: paginatedEvents
    });
  } catch (error) {
    console.error('Get events error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch events'
    });
  }
};

/**
 * @route   GET /api/events/trending
 * @desc    Get top 5 trending events (last 24h)
 * @access  Public
 */
exports.getTrendingEvents = async (req, res) => {
  try {
    const last24Hours = new Date(Date.now() - 24 * 60 * 60 * 1000);
    
    let events = await Event.find({
      status: { $in: ['Published', 'Ongoing'] },
      lastTrendingUpdate: { $gte: last24Hours }
    })
      .populate('organizerId', 'name category')
      .sort({ trendingScore: -1 })
      .limit(5);

    const now = new Date();
    events = events
      .map(event => withDisplayStatus(event, now))
      .filter(event => ['Published', 'Ongoing'].includes(event.displayStatus));

    res.status(200).json({
      success: true,
      events
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: 'Failed to fetch trending events'
    });
  }
};

/**
 * @route   GET /api/events/:id
 * @desc    Get single event details
 * @access  Public
 */
exports.getEvent = async (req, res) => {
  try {
    const event = await Event.findById(req.params.id)
      .populate('organizerId', 'name category description contactEmail');
    
    if (!event) {
      return res.status(404).json({
        success: false,
        error: 'Event not found'
      });
    }
    
    // Check if user is registered (if authenticated)
    let isRegistered = false;
    let registration = null;
    if (req.user && req.userRole === 'participant') {
      registration = await Registration.findOne({
        userId: req.user._id,
        eventId: event._id,
        status: 'Active'
      });
      isRegistered = !!registration;
    }
    
    // Update trending score
    event.trendingScore += 1;
    event.lastTrendingUpdate = new Date();
    await event.save();
    
    res.status(200).json({
      success: true,
      event: withDisplayStatus(event),
      isRegistered,
      registration
    });
  } catch (error) {
    console.error('Get event error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch event'
    });
  }
};

/**
 * @route   POST /api/events/:id/register
 * @desc    Register for an event
 * @access  Private (Participant)
 */
exports.registerForEvent = async (req, res) => {
  try {
    const event = await Event.findById(req.params.id).populate('organizerId', 'name');
    
    if (!event) {
      return res.status(404).json({
        success: false,
        error: 'Event not found'
      });
    }
    
    const displayStatus = deriveDisplayStatus(event);

    // Check if event is open
    if (!['Published', 'Ongoing'].includes(displayStatus)) {
      return res.status(400).json({
        success: false,
        error: 'Event is not open for registration'
      });
    }
    
    const now = new Date();

    // Check registration deadline
    if (now > event.registrationDeadline) {
      return res.status(400).json({
        success: false,
        error: 'Registration deadline has passed'
      });
    }

    if (now >= event.startDate) {
      return res.status(400).json({
        success: false,
        error: 'Event has already started'
      });
    }
    
    // Check registration limit
    if (event.currentRegistrations >= event.registrationLimit) {
      return res.status(400).json({
        success: false,
        error: 'Registration limit reached'
      });
    }
    
    // Check eligibility
    if (event.eligibility !== 'All' && event.eligibility !== req.user.participantType) {
      return res.status(400).json({
        success: false,
        error: `This event is only for ${event.eligibility} participants`
      });
    }
    
    // Check if already registered
    const existingRegistration = await Registration.findOne({
      userId: req.user._id,
      eventId: event._id
    });
    
    if (existingRegistration) {
      return res.status(400).json({
        success: false,
        error: 'You are already registered for this event'
      });
    }
    
    // Create registration
    const registration = new Registration({
      eventId: event._id,
      userId: req.user._id,
      formResponses: req.body.formResponses || {}
    });

    if (event.type === 'Merchandise') {
      const quantity = parseInt(req.body.quantity || 1, 10);
      const purchaseLimit = event.merchandiseDetails?.purchaseLimit || 1;

      if (quantity < 1 || quantity > purchaseLimit) {
        return res.status(400).json({
          success: false,
          error: `You can purchase between 1 and ${purchaseLimit} items`
        });
      }

      const variants = event.merchandiseDetails?.variants || [];
      if (variants.length > 0) {
        const variantId = req.body.variantId;
        const variantIndex = Number.isInteger(req.body.variantIndex) ? req.body.variantIndex : parseInt(req.body.variantIndex, 10);
        const variant = variantId
          ? variants.find(item => item.variantId === variantId)
          : (Number.isInteger(variantIndex) ? variants[variantIndex] : null);

        if (!variant) {
          return res.status(400).json({
            success: false,
            error: 'Invalid merchandise variant selected'
          });
        }

        if (variant.stockQuantity < quantity) {
          return res.status(400).json({
            success: false,
            error: 'Selected item is out of stock or quantity exceeds available stock'
          });
        }

        registration.merchandisePurchase = {
          variantId: variant.variantId || (Number.isInteger(variantIndex) ? `index:${variantIndex}` : undefined),
          size: variant.size,
          color: variant.color,
          quantity,
          price: variant.price || event.registrationFee,
          totalAmount: (variant.price || event.registrationFee) * quantity
        };
      } else {
        registration.merchandisePurchase = {
          quantity,
          price: event.registrationFee,
          totalAmount: event.registrationFee * quantity
        };
      }

      registration.paymentStatus = 'Pending';
    } else {
      registration.paymentStatus = 'Completed';
    }
    
    // Generate ticket for normal events
    if (event.type === 'Normal') {
      registration.ticketId = registration.generateTicketId();
      
      // Generate QR code
      const qrCode = await generateTicketQR({
        ticketId: registration.ticketId,
        eventId: event._id.toString(),
        userId: req.user._id.toString(),
        userName: `${req.user.firstName} ${req.user.lastName}`,
        eventName: event.name
      });
      
      registration.qrCode = qrCode;
      
      // Lock form if first registration
      if (event.customForm && event.customForm.length > 0 && !event.isFormLocked) {
        event.isFormLocked = true;
      }
    }
    
    await registration.save();
    
    // Update event stats only for normal events. Merchandise stats are updated on approval.
    if (event.type === 'Normal') {
      event.currentRegistrations += 1;
      event.totalRevenue += event.registrationFee;
    }
    await event.save();
    
    // Send confirmation email for normal events
    if (event.type === 'Normal') {
      sendEventTicket({
        email: req.user.email,
        userName: `${req.user.firstName} ${req.user.lastName}`,
        eventName: event.name,
        eventDate: event.startDate,
        ticketId: registration.ticketId,
        qrCode: registration.qrCode,
        registrationFee: event.registrationFee,
        organizerName: event.organizerId.name
      }).catch(err => console.error('Email error:', err));
    }
    
    await registration.populate('eventId', 'name startDate endDate type');
    
    res.status(201).json({
      success: true,
      message: event.type === 'Merchandise' 
        ? 'Purchase initiated. Please upload payment proof.'
        : 'Registration successful',
      registration
    });
  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({
      success: false,
      error: 'Registration failed'
    });
  }
};

/**
 * @route   GET /api/events/:id/calendar
 * @desc    Get calendar export options for event
 * @access  Private (Participant)
 */
exports.getEventCalendar = async (req, res) => {
  try {
    const event = await Event.findById(req.params.id).populate('organizerId', 'name');
    
    if (!event) {
      return res.status(404).json({
        success: false,
        error: 'Event not found'
      });
    }
    
    // Check if user is registered
    const registration = await Registration.findOne({
      userId: req.user._id,
      eventId: event._id,
      status: 'Active',
      paymentStatus: { $in: ['Completed', 'Approved'] }
    });
    
    if (!registration) {
      return res.status(403).json({
        success: false,
        error: 'You must be registered for this event to add it to calendar'
      });
    }
    
    const eventData = {
      eventId: event._id.toString(),
      eventName: event.name,
      description: event.description,
      startDate: event.startDate,
      endDate: event.endDate,
      organizerName: event.organizerId.name,
      location: 'IIIT Hyderabad'
    };
    
    res.status(200).json({
      success: true,
      calendar: {
        icsFile: generateICSFile(eventData),
        googleCalendarURL: generateGoogleCalendarURL(eventData),
        outlookCalendarURL: generateOutlookCalendarURL(eventData)
      }
    });
  } catch (error) {
    console.error('Calendar error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to generate calendar data'
    });
  }
};

/**
 * @route   GET /api/events/:id/forum
 * @desc    Get event discussion forum messages
 * @access  Private (Participant/Organizer)
 */
exports.getForumMessages = async (req, res) => {
  try {
    const access = await canUserAccessForum(req.params.id, req.user, req.userRole);
    if (!access.allowed) {
      return res.status(403).json({ success: false, error: access.reason });
    }

    const messages = await ForumMessage.find({
      eventId: req.params.id,
      isDeleted: false
    }).sort({ isPinned: -1, createdAt: 1 });

    res.status(200).json({ success: true, messages });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Failed to fetch forum messages' });
  }
};

/**
 * @route   POST /api/events/:id/forum
 * @desc    Post a message in event discussion forum
 * @access  Private (Participant/Organizer)
 */
exports.postForumMessage = async (req, res) => {
  try {
    const access = await canUserAccessForum(req.params.id, req.user, req.userRole);
    if (!access.allowed) {
      return res.status(403).json({ success: false, error: access.reason });
    }

    const { message, parentMessageId } = req.body;
    if (!message || !message.trim()) {
      return res.status(400).json({ success: false, error: 'Message is required' });
    }

    if (parentMessageId) {
      const parentMessage = await ForumMessage.findOne({
        _id: parentMessageId,
        eventId: req.params.id,
        isDeleted: false
      });
      if (!parentMessage) {
        return res.status(400).json({ success: false, error: 'Invalid thread parent message' });
      }
    }

    const payload = {
      eventId: req.params.id,
      message: message.trim(),
      parentMessageId: parentMessageId || null,
      authorRole: req.userRole,
      authorName: req.userRole === 'participant'
        ? `${req.user.firstName} ${req.user.lastName}`
        : req.user.name,
      participantId: req.userRole === 'participant' ? req.user._id : null,
      organizerId: req.userRole === 'organizer' ? req.user._id : null
    };

    const forumMessage = await ForumMessage.create(payload);
    const io = req.app.get('io');
    if (io) {
      io.to(`event:${req.params.id}`).emit('forum:message:new', forumMessage);
    }

    res.status(201).json({ success: true, message: forumMessage });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Failed to post forum message' });
  }
};

/**
 * @route   PATCH /api/events/forum/:messageId/reaction
 * @desc    Toggle reaction on forum message
 * @access  Private (Participant/Organizer)
 */
exports.toggleForumReaction = async (req, res) => {
  try {
    const { emoji } = req.body;
    if (!emoji) {
      return res.status(400).json({ success: false, error: 'Emoji is required' });
    }

    const forumMessage = await ForumMessage.findOne({
      _id: req.params.messageId,
      isDeleted: false
    });

    if (!forumMessage) {
      return res.status(404).json({ success: false, error: 'Forum message not found' });
    }

    const access = await canUserAccessForum(forumMessage.eventId, req.user, req.userRole);
    if (!access.allowed) {
      return res.status(403).json({ success: false, error: access.reason });
    }

    const actorId = `${req.userRole}:${req.user._id.toString()}`;
    const existingReaction = forumMessage.reactions.find(reaction => reaction.emoji === emoji);

    if (!existingReaction) {
      forumMessage.reactions.push({ emoji, users: [actorId] });
    } else if (existingReaction.users.includes(actorId)) {
      existingReaction.users = existingReaction.users.filter(user => user !== actorId);
      if (existingReaction.users.length === 0) {
        forumMessage.reactions = forumMessage.reactions.filter(reaction => reaction.emoji !== emoji);
      }
    } else {
      existingReaction.users.push(actorId);
    }

    await forumMessage.save();
    const io = req.app.get('io');
    if (io) {
      io.to(`event:${forumMessage.eventId}`).emit('forum:message:updated', forumMessage);
    }

    res.status(200).json({ success: true, message: forumMessage });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Failed to update reaction' });
  }
};

/**
 * @route   PATCH /api/events/forum/:messageId/pin
 * @desc    Toggle pin on forum message
 * @access  Private (Organizer)
 */
exports.togglePinForumMessage = async (req, res) => {
  try {
    const forumMessage = await ForumMessage.findOne({ _id: req.params.messageId, isDeleted: false });
    if (!forumMessage) {
      return res.status(404).json({ success: false, error: 'Forum message not found' });
    }

    const event = await Event.findById(forumMessage.eventId).select('organizerId');
    if (!event || event.organizerId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, error: 'Not authorized to pin this message' });
    }

    forumMessage.isPinned = !forumMessage.isPinned;
    await forumMessage.save();

    const io = req.app.get('io');
    if (io) {
      io.to(`event:${forumMessage.eventId}`).emit('forum:message:updated', forumMessage);
    }

    res.status(200).json({ success: true, message: forumMessage });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Failed to pin/unpin message' });
  }
};

/**
 * @route   DELETE /api/events/forum/:messageId
 * @desc    Delete forum message
 * @access  Private (Organizer or message owner)
 */
exports.deleteForumMessage = async (req, res) => {
  try {
    const forumMessage = await ForumMessage.findOne({ _id: req.params.messageId, isDeleted: false });
    if (!forumMessage) {
      return res.status(404).json({ success: false, error: 'Forum message not found' });
    }

    let canDelete = false;

    if (req.userRole === 'organizer') {
      const event = await Event.findById(forumMessage.eventId).select('organizerId');
      canDelete = !!event && event.organizerId.toString() === req.user._id.toString();
    }

    if (req.userRole === 'participant' && forumMessage.participantId) {
      canDelete = forumMessage.participantId.toString() === req.user._id.toString();
    }

    if (!canDelete) {
      return res.status(403).json({ success: false, error: 'Not authorized to delete this message' });
    }

    forumMessage.isDeleted = true;
    await forumMessage.save();

    const io = req.app.get('io');
    if (io) {
      io.to(`event:${forumMessage.eventId}`).emit('forum:message:deleted', { messageId: forumMessage._id.toString() });
    }

    res.status(200).json({ success: true, message: 'Message deleted' });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Failed to delete forum message' });
  }
};

module.exports = exports;
