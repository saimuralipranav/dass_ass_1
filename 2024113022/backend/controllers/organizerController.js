const Event = require('../models/Event');
const Registration = require('../models/Registration');
const Announcement = require('../models/Announcement');
const PasswordReset = require('../models/PasswordReset');
const { generateTicketQR, verifyTicketQR } = require('../utils/qrCode');
const { sendPurchaseApprovalEmail } = require('../utils/email');
const { deriveDisplayStatus } = require('../utils/eventStatus');
const { randomUUID } = require('crypto');

const postToDiscord = async (webhookUrl, event) => {
  if (!webhookUrl) return;

  try {
    const message = {
      content: `📣 New Event Published: **${event.name}**\nType: ${event.type}\nEligibility: ${event.eligibility}\nStart: ${new Date(event.startDate).toLocaleString()}`
    };

    await fetch(webhookUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(message)
    });
  } catch (error) {
    console.error('Discord webhook post failed:', error.message);
  }
};

const buildMerchandiseDetails = (body, existing = {}) => {
  if (body.type !== 'Merchandise') return undefined;

  const rawVariants = Array.isArray(body.merchandiseVariants) ? body.merchandiseVariants : [];
  const variants = rawVariants.map((variant, index) => ({
    variantId: variant.variantId || randomUUID(),
    size: variant.size,
    color: variant.color,
    price: Number(variant.price),
    stockQuantity: Number(variant.stock)
  }));

  return {
    itemName: body.merchandiseItemName || body.name || existing.itemName,
    variants,
    purchaseLimit: body.purchaseLimit ? Number(body.purchaseLimit) : (existing.purchaseLimit || 1),
    paymentMode: body.paymentMode || existing.paymentMode,
    upiId: body.upiId || existing.upiId
  };
};

exports.getOrganizerDashboard = async (req, res) => {
  try {
    const events = await Event.find({ organizerId: req.user._id }).sort({ createdAt: -1 });
    const eventIds = events.map(event => event._id);
    const registrations = await Registration.find({ eventId: { $in: eventIds } })
      .select('eventId paymentStatus');

    const registrationStatsByEvent = new Map();
    registrations.forEach(registration => {
      const eventId = registration.eventId.toString();
      if (!registrationStatsByEvent.has(eventId)) {
        registrationStatsByEvent.set(eventId, {
          total: 0,
          approved: 0,
          pending: 0,
          rejected: 0
        });
      }

      const stats = registrationStatsByEvent.get(eventId);
      stats.total += 1;

      if (registration.paymentStatus === 'Pending') {
        stats.pending += 1;
      } else if (registration.paymentStatus === 'Rejected') {
        stats.rejected += 1;
      } else if (registration.paymentStatus === 'Approved' || registration.paymentStatus === 'Completed') {
        stats.approved += 1;
      }
    });

    const now = new Date();
    const enrichedEvents = events.map(event => {
      const data = event.toObject();
      const stats = registrationStatsByEvent.get(event._id.toString()) || {
        total: 0,
        approved: 0,
        pending: 0,
        rejected: 0
      };
      return {
        ...data,
        displayStatus: deriveDisplayStatus(data, now),
        registrationStats: stats
      };
    });
    const completedEvents = enrichedEvents.filter(event => event.displayStatus === 'Completed');
    
    const analytics = {
      totalEvents: enrichedEvents.length,
      totalRegistrations: completedEvents.reduce((sum, event) => sum + (event.registrationStats?.total || 0), 0),
      totalRevenue: completedEvents.reduce((sum, event) => sum + (event.totalRevenue || 0), 0),
      totalAttendance: completedEvents.reduce((sum, event) => sum + (event.totalAttendance || 0), 0),
      draftEvents: enrichedEvents.filter(event => event.status === 'Draft').length,
      publishedEvents: enrichedEvents.filter(event => event.displayStatus === 'Published').length,
      completedEvents: completedEvents.length
    };
    
    res.status(200).json({ success: true, events: enrichedEvents, analytics });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Failed to fetch dashboard' });
  }
};

exports.createEvent = async (req, res) => {
  try {
    const now = new Date();
    const startDate = req.body.startDate ? new Date(req.body.startDate) : null;
    const endDate = req.body.endDate ? new Date(req.body.endDate) : null;
    const registrationDeadline = req.body.registrationDeadline
      ? new Date(req.body.registrationDeadline)
      : (req.body.type === 'Merchandise' ? startDate : null);

    if (!registrationDeadline || !startDate || !endDate) {
      return res.status(400).json({ success: false, error: 'Registration deadline, start date, and end date are required' });
    }

    if (registrationDeadline <= now) {
      return res.status(400).json({ success: false, error: 'Registration deadline must be in the future' });
    }

    if (startDate <= registrationDeadline) {
      return res.status(400).json({ success: false, error: 'Start date must be after the registration deadline' });
    }

    if (endDate <= startDate) {
      return res.status(400).json({ success: false, error: 'End date must be after the start date' });
    }

    const merchandiseDetails = buildMerchandiseDetails(req.body);

    const event = await Event.create({
      ...req.body,
      ...(merchandiseDetails ? { merchandiseDetails } : {}),
      organizerId: req.user._id,
      status: 'Draft'
    });
    res.status(201).json({ success: true, event });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
};

exports.updateEvent = async (req, res) => {
  try {
    const event = await Event.findOne({ _id: req.params.id, organizerId: req.user._id });
    
    if (!event) {
      return res.status(404).json({ success: false, error: 'Event not found' });
    }

    const displayStatus = deriveDisplayStatus(event);
    const allowedFieldsByStatus = {
      Draft: null,
      Published: ['description', 'registrationDeadline', 'registrationLimit', 'status'],
      Ongoing: ['status'],
      Completed: ['status'],
      Closed: ['status']
    };

    const allowedFields = allowedFieldsByStatus[displayStatus];
    if (allowedFields && Object.keys(req.body).some(field => !allowedFields.includes(field))) {
      return res.status(400).json({
        success: false,
        error: `Only these fields can be updated for ${displayStatus} events: ${allowedFields.join(', ')}`
      });
    }

    if (event.isFormLocked && req.body.customForm) {
      return res.status(400).json({ success: false, error: 'Custom form is locked after first registration' });
    }

    const now = new Date();
    const nextType = req.body.type || event.type;
    const startDate = req.body.startDate ? new Date(req.body.startDate) : new Date(event.startDate);
    const endDate = req.body.endDate ? new Date(req.body.endDate) : new Date(event.endDate);
    const registrationDeadline = req.body.registrationDeadline
      ? new Date(req.body.registrationDeadline)
      : (nextType === 'Merchandise' ? startDate : new Date(event.registrationDeadline));

    if (registrationDeadline <= now) {
      return res.status(400).json({ success: false, error: 'Registration deadline must be in the future' });
    }

    if (startDate <= registrationDeadline) {
      return res.status(400).json({ success: false, error: 'Start date must be after the registration deadline' });
    }

    if (endDate <= startDate) {
      return res.status(400).json({ success: false, error: 'End date must be after the start date' });
    }

    Object.entries(req.body).forEach(([key, value]) => {
      event[key] = value;
    });

    if (req.body.type === 'Merchandise' || req.body.merchandiseVariants || req.body.paymentMode || req.body.upiId) {
      event.merchandiseDetails = buildMerchandiseDetails(req.body, event.merchandiseDetails || {});
    }

    await event.save();
    
    res.status(200).json({ success: true, event });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Failed to update event' });
  }
};

exports.publishEvent = async (req, res) => {
  try {
    const event = await Event.findOne({ _id: req.params.id, organizerId: req.user._id });
    
    if (!event) {
      return res.status(404).json({ success: false, error: 'Event not found' });
    }
    
    event.status = 'Published';
    await event.save();

    await postToDiscord(req.user.discordWebhook, event);
    
    res.status(200).json({ success: true, event });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Failed to publish event' });
  }
};

exports.closeEvent = async (req, res) => {
  try {
    const event = await Event.findOne({ _id: req.params.id, organizerId: req.user._id });
    
    if (!event) {
      return res.status(404).json({ success: false, error: 'Event not found' });
    }
    
    event.status = 'Closed';
    await event.save();
    
    res.status(200).json({ success: true, event });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Failed to close event' });
  }
};

exports.getOrganizerEvents = async (req, res) => {
  try {
    const events = await Event.find({ organizerId: req.user._id }).sort({ createdAt: -1 });
    const enriched = events.map(event => {
      const data = event.toObject();
      return {
        ...data,
        displayStatus: deriveDisplayStatus(data)
      };
    });
    res.status(200).json({ success: true, events: enriched });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Failed to fetch events' });
  }
};

exports.getEventDetails = async (req, res) => {
  try {
    const event = await Event.findOne({ _id: req.params.id, organizerId: req.user._id })
      .populate('organizerId', 'name category');
    
    if (!event) {
      return res.status(404).json({ success: false, error: 'Event not found' });
    }
    
    const eventData = event.toObject();
    res.status(200).json({ success: true, event: { ...eventData, displayStatus: deriveDisplayStatus(eventData) } });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Failed to fetch event' });
  }
};

exports.getEventParticipants = async (req, res) => {
  try {
    const event = await Event.findOne({ _id: req.params.id, organizerId: req.user._id }).select('_id');
    if (!event) {
      return res.status(404).json({ success: false, error: 'Event not found' });
    }

    const { attendance, participantType, search } = req.query;

    const participantMatch = {};
    if (participantType === 'IIIT' || participantType === 'Non-IIIT') {
      participantMatch.participantType = participantType;
    }

    if (search) {
      participantMatch.$or = [
        { firstName: { $regex: search, $options: 'i' } },
        { lastName: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } }
      ];
    }

    const registrationQuery = { eventId: req.params.id };
    if (attendance === 'Attended') registrationQuery.attended = true;
    if (attendance === 'Not Attended') registrationQuery.attended = false;

    const registrations = await Registration.find(registrationQuery)
      .populate('userId', 'firstName lastName email contactNumber participantType')
      .sort({ registrationDate: -1 });

    const participants = registrations.filter(registration => {
      if (!registration.userId) return false;
      if (!Object.keys(participantMatch).length) return true;

      const user = registration.userId.toObject();
      if (participantMatch.participantType && user.participantType !== participantMatch.participantType) return false;

      if (participantMatch.$or) {
        const fullName = `${user.firstName || ''} ${user.lastName || ''}`.toLowerCase();
        const needle = search.toLowerCase();
        return fullName.includes(needle) || (user.email || '').toLowerCase().includes(needle);
      }

      return true;
    });
    
    res.status(200).json({ success: true, participants });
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

exports.getEventRegistrations = async (req, res) => {
  try {
    const event = await Event.findOne({ _id: req.params.id, organizerId: req.user._id });
    
    if (!event) {
      return res.status(404).json({ success: false, error: 'Event not found' });
    }
    
    const registrations = await Registration.find({ eventId: req.params.id })
      .populate('userId', 'firstName lastName email')
      .populate('eventId', 'name')
      .sort({ registrationDate: -1 });
    
    res.status(200).json({ success: true, registrations });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Failed to fetch registrations' });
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

    if (!registration.eventId || registration.eventId.organizerId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, error: 'Not authorized to approve this payment' });
    }

    if (registration.paymentStatus !== 'Pending') {
      return res.status(400).json({ success: false, error: 'Only pending payments can be approved' });
    }

    if (registration.eventId.type !== 'Merchandise') {
      return res.status(400).json({ success: false, error: 'Payment approval is only applicable for merchandise events' });
    }

    const event = registration.eventId;
    const quantity = registration.merchandisePurchase?.quantity || 1;

    if (registration.merchandisePurchase?.variantId && event.merchandiseDetails?.variants?.length) {
      const variant = event.merchandiseDetails.variants.find(item => item.variantId === registration.merchandisePurchase.variantId);
      if (!variant || variant.stockQuantity < quantity) {
        return res.status(400).json({ success: false, error: 'Insufficient stock to approve this payment' });
      }
      variant.stockQuantity -= quantity;
    }
    
    registration.paymentStatus = 'Approved';
    registration.approvedBy = req.user._id;
    registration.approvedAt = new Date();
    
    registration.ticketId = registration.generateTicketId();
    const qrCode = await generateTicketQR({
      ticketId: registration.ticketId,
      eventId: registration.eventId._id.toString(),
      userId: registration.userId._id.toString(),
      userName: `${registration.userId.firstName} ${registration.userId.lastName}`,
      eventName: registration.eventId.name
    });
    registration.qrCode = qrCode;
    
    event.currentRegistrations += quantity;
    event.totalRevenue += registration.merchandisePurchase?.totalAmount || (event.registrationFee * quantity);

    await event.save();
    await registration.save();
    
    sendPurchaseApprovalEmail({
      email: registration.userId.email,
      userName: `${registration.userId.firstName} ${registration.userId.lastName}`,
      eventName: registration.eventId.name,
      amount: registration.merchandisePurchase?.totalAmount || registration.eventId.registrationFee,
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

    const event = await Event.findById(registration.eventId).select('organizerId');
    if (!event || event.organizerId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, error: 'Not authorized to reject this payment' });
    }

    if (registration.paymentStatus !== 'Pending') {
      return res.status(400).json({ success: false, error: 'Only pending payments can be rejected' });
    }
    
    registration.paymentStatus = 'Rejected';
    registration.rejectionReason = req.body.reason || 'Payment verification failed';
    
    await registration.save();
    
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

    if (registration.eventId?._id?.toString() !== req.params.id.toString()) {
      return res.status(400).json({ success: false, error: 'Ticket does not belong to this event' });
    }

    const event = await Event.findById(req.params.id).select('organizerId');
    if (!event || event.organizerId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, error: 'Not authorized to scan tickets for this event' });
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
    const registration = await Registration.findById(req.params.id).populate('eventId', 'organizerId');
    
    if (!registration) {
      return res.status(404).json({ success: false, error: 'Registration not found' });
    }

    if (!registration.eventId || registration.eventId.organizerId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, error: 'Not authorized to mark attendance for this registration' });
    }
    
    if (registration.attended) {
      return res.status(400).json({ success: false, error: 'Attendance already marked' });
    }
    
    registration.attended = true;
    registration.attendanceTimestamp = new Date();
    registration.markedByOrganizer = req.user._id;
    
    await registration.save();
    
    const event = await Event.findById(registration.eventId._id);
    event.totalAttendance += 1;
    await event.save();
    
    res.status(200).json({ success: true, message: 'Attendance marked successfully' });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Failed to mark attendance' });
  }
};

exports.getAttendanceReport = async (req, res) => {
  try {
    const event = await Event.findOne({ _id: req.params.id, organizerId: req.user._id }).select('_id type');
    if (!event) {
      return res.status(404).json({ success: false, error: 'Event not found' });
    }

    // For merchandise events, only include approved registrations in attendance
    const query = { eventId: req.params.id };
    if (event.type === 'Merchandise') {
      query.paymentStatus = 'Approved';
    }

    const registrations = await Registration.find(query)
      .populate('userId', 'firstName lastName email')
      .select('ticketId userId attended attendanceTimestamp paymentStatus');
    
    const stats = {
      total: registrations.length,
      attended: registrations.filter(r => r.attended).length,
      pending: registrations.filter(r => !r.attended).length
    };
    
    res.status(200).json({ success: true, registrations, stats });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Failed to fetch attendance' });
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

exports.deleteAnnouncement = async (req, res) => {
  try {
    const announcement = await Announcement.findOne({
      _id: req.params.id,
      organizerId: req.user._id
    });
    
    if (!announcement) {
      return res.status(404).json({ success: false, error: 'Announcement not found' });
    }
    
    announcement.isDeleted = true;
    await announcement.save();
    
    res.status(200).json({ success: true, message: 'Announcement deleted' });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Failed to delete announcement' });
  }
};

exports.updateOrganizerProfile = async (req, res) => {
  try {
    const allowedFields = ['name', 'description', 'category', 'contactEmail', 'contactNumber', 'discordWebhook'];
    const updates = {};
    
    allowedFields.forEach(field => {
      if (req.body[field] !== undefined) {
        updates[field] = req.body[field];
      }
    });
    
    const Organizer = req.user.constructor;
    const organizer = await Organizer.findByIdAndUpdate(
      req.user._id,
      updates,
      { new: true, runValidators: true }
    );
    
    res.status(200).json({ success: true, profile: organizer.toPublicJSON() });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Failed to update profile' });
  }
};

/**
 * @route   GET /api/organizer/events/:id/attendance/export
 * @desc    Export attendance report as CSV
 * @access  Private (Organizer)
 */
exports.exportAttendanceCSV = async (req, res) => {
  try {
    const ownedEvent = await Event.findOne({ _id: req.params.id, organizerId: req.user._id }).select('_id');
    if (!ownedEvent) {
      return res.status(404).json({ success: false, error: 'Event not found' });
    }

    const registrations = await Registration.find({ eventId: req.params.id })
      .populate('userId', 'firstName lastName email');
    
    const event = await Event.findById(req.params.id);
    
    if (!event) {
      return res.status(404).json({ success: false, error: 'Event not found' });
    }
    
    // Create CSV header
    let csv = 'Ticket ID,First Name,Last Name,Email,Attended,Attendance Time\n';
    
    // Add data rows
    registrations.forEach(reg => {
      const attendanceTime = reg.attendanceTimestamp 
        ? new Date(reg.attendanceTimestamp).toLocaleString() 
        : 'Not attended';
      
      csv += `"${reg.ticketId || 'N/A'}"`;
      csv += `,"${reg.userId?.firstName || 'N/A'}"`;
      csv += `,"${reg.userId?.lastName || 'N/A'}"`;
      csv += `,"${reg.userId?.email || 'N/A'}"`;
      csv += `,"${reg.attended ? 'Yes' : 'No'}"`;
      csv += `,"${attendanceTime}"\n`;
    });
    
    // Set response headers for CSV file download
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename="attendance-${event.name}-${new Date().getTime()}.csv"`);
    res.send(csv);
  } catch (error) {
    console.error('CSV export error:', error);
    res.status(500).json({ success: false, error: 'Failed to export attendance' });
  }
};

exports.requestPasswordReset = async (req, res) => {
  try {
    const existingPending = await PasswordReset.findOne({ organizerId: req.user._id, status: 'Pending' });
    if (existingPending) {
      return res.status(400).json({ success: false, error: 'You already have a pending reset request' });
    }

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

module.exports = exports;