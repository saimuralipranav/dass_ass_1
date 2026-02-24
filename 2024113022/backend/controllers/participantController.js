const Registration = require('../models/Registration');
const Event = require('../models/Event');
const User = require('../models/User');
const Organizer = require('../models/Organizer');
const { deriveDisplayStatus } = require('../utils/eventStatus');

/**
 * @route   GET /api/participant/dashboard
 * @desc    Get participant dashboard data
 * @access  Private (Participant)
 */
exports.getDashboard = async (req, res) => {
  try {
    const now = new Date();
    
    // Get all registrations (including qrCode and ticketId)
    const registrations = await Registration.find({
      userId: req.user._id
    })
      .select('eventId ticketId qrCode paymentStatus status registrationDate attended attendanceTimestamp merchandisePurchase')
      .populate('eventId', 'name type startDate endDate organizerId status')
      .populate({
        path: 'eventId',
        populate: {
          path: 'organizerId',
          select: 'name'
        }
      })
      .sort({ registrationDate: -1 });
    
    const normalizedRegistrations = registrations.map(reg => {
      const regData = reg.toObject();
      if (regData.eventId) {
        regData.eventId.displayStatus = deriveDisplayStatus(regData.eventId, now);
      }
      return regData;
    });

    // Categorize events
    const upcomingEvents = [];
    const normal = [];
    const merchandise = [];
    const completed = [];
    const cancelled = [];
    
    normalizedRegistrations.forEach(reg => {
      if (!reg.eventId) return;
      
      const event = reg.eventId;
      const displayStatus = event.displayStatus || event.status;
      
      if (reg.status === 'Cancelled' || reg.paymentStatus === 'Rejected') {
        cancelled.push(reg);
      } else if (displayStatus === 'Completed' || displayStatus === 'Closed') {
        completed.push(reg);
      } else if (event.startDate > now && displayStatus === 'Published') {
        upcomingEvents.push(reg);
      }
      
      // Category by type
      if (event.type === 'Normal') {
        normal.push(reg);
      } else if (event.type === 'Merchandise') {
        merchandise.push(reg);
      }
    });
    
    res.status(200).json({
      success: true,
      dashboard: {
        upcomingEvents,
        history: {
          normal,
          merchandise,
          completed,
          cancelled
        },
        stats: {
          totalRegistrations: normalizedRegistrations.length,
          upcomingCount: upcomingEvents.length,
          completedCount: completed.length
        }
      }
    });
  } catch (error) {
    console.error('Dashboard error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch dashboard data'
    });
  }
};

/**
 * @route   GET /api/participant/profile
 * @desc    Get participant profile
 * @access  Private (Participant)
 */
exports.getProfile = async (req, res) => {
  try {
    const profile = await User.findById(req.user._id)
      .populate('followedClubs', 'name category description contactEmail');

    res.status(200).json({
      success: true,
      profile: profile.toPublicJSON()
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: 'Failed to fetch profile'
    });
  }
};

/**
 * @route   PATCH /api/participant/profile/password
 * @desc    Change participant password
 * @access  Private (Participant)
 */
exports.changePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
      return res.status(400).json({ success: false, error: 'Current and new password are required' });
    }

    if (newPassword.length < 6) {
      return res.status(400).json({ success: false, error: 'New password must be at least 6 characters' });
    }

    const user = await User.findById(req.user._id).select('+password');
    if (!user) {
      return res.status(404).json({ success: false, error: 'User not found' });
    }

    const isMatch = await user.comparePassword(currentPassword);
    if (!isMatch) {
      return res.status(400).json({ success: false, error: 'Current password is incorrect' });
    }

    user.password = newPassword;
    await user.save();

    res.status(200).json({ success: true, message: 'Password changed successfully' });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Failed to change password' });
  }
};

/**
 * @route   PUT /api/participant/profile
 * @desc    Update participant profile
 * @access  Private (Participant)
 */
exports.updateProfile = async (req, res) => {
  try {
    const allowedFields = ['firstName', 'lastName', 'contactNumber', 'college', 'interests', 'followedClubs'];
    const updates = {};
    
    allowedFields.forEach(field => {
      if (req.body[field] !== undefined) {
        updates[field] = req.body[field];
      }
    });
    
    const user = await User.findByIdAndUpdate(
      req.user._id,
      updates,
      { new: true, runValidators: true }
    );
    
    res.status(200).json({
      success: true,
      message: 'Profile updated successfully',
      profile: user.toPublicJSON()
    });
  } catch (error) {
    console.error('Update profile error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to update profile'
    });
  }
};

/**
 * @route   POST /api/participant/follow/:organizerId
 * @desc    Follow/Unfollow an organizer
 * @access  Private (Participant)
 */
exports.toggleFollow = async (req, res) => {
  try {
    const organizer = await Organizer.findById(req.params.organizerId);
    
    if (!organizer) {
      return res.status(404).json({
        success: false,
        error: 'Organizer not found'
      });
    }
    
    const user = await User.findById(req.user._id);
    const isFollowing = user.followedClubs.includes(req.params.organizerId);
    
    if (isFollowing) {
      // Unfollow
      user.followedClubs = user.followedClubs.filter(
        id => id.toString() !== req.params.organizerId
      );
      organizer.followerCount = Math.max(0, organizer.followerCount - 1);
    } else {
      // Follow
      user.followedClubs.push(req.params.organizerId);
      organizer.followerCount += 1;
    }
    
    await user.save();
    await organizer.save();
    
    res.status(200).json({
      success: true,
      message: isFollowing ? 'Unfollowed successfully' : 'Followed successfully',
      isFollowing: !isFollowing
    });
  } catch (error) {
    console.error('Toggle follow error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to update follow status'
    });
  }
};

/**
 * @route   POST /api/participant/registrations/:id/upload-payment
 * @desc    Upload payment proof for merchandise purchase
 * @access  Private (Participant)
 */
exports.uploadPaymentProof = async (req, res) => {
  try {
    const registration = await Registration.findById(req.params.id).populate('eventId');
    
    if (!registration) {
      return res.status(404).json({ success: false, error: 'Registration not found' });
    }
    
    if (registration.userId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, error: 'Unauthorized' });
    }
    
    if (!req.file) {
      return res.status(400).json({ success: false, error: 'No file uploaded' });
    }
    
    // Store file info (in production, upload to cloud storage)
    registration.paymentProof = `/uploads/${req.file.filename}`;
    registration.paymentProofUploadedAt = new Date();
    if (registration.paymentStatus === 'Approved' || registration.paymentStatus === 'Completed') {
      return res.status(400).json({ success: false, error: 'Payment already approved for this registration' });
    }

    registration.paymentStatus = 'Pending';
    
    await registration.save();
    
    res.status(200).json({
      success: true,
      message: 'Payment proof uploaded successfully',
      registration
    });
  } catch (error) {
    console.error('Payment proof upload error:', error);
    res.status(500).json({ success: false, error: 'Failed to upload payment proof' });
  }
};

/**
 * @route   GET /api/participant/organizers
 * @desc    List organizers for follow/unfollow page
 * @access  Private (Participant)
 */
exports.getOrganizers = async (req, res) => {
  try {
    const organizers = await Organizer.find({ isApproved: true })
      .select('name category description contactEmail followerCount createdAt')
      .sort({ name: 1 });

    const user = await User.findById(req.user._id).select('followedClubs');
    const followedSet = new Set((user.followedClubs || []).map(id => id.toString()));

    const data = organizers.map(organizer => ({
      ...organizer.toObject(),
      isFollowing: followedSet.has(organizer._id.toString())
    }));

    res.status(200).json({ success: true, organizers: data });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Failed to fetch organizers' });
  }
};

/**
 * @route   GET /api/participant/organizers/:id
 * @desc    Organizer detail with upcoming and past events
 * @access  Private (Participant)
 */
exports.getOrganizerDetail = async (req, res) => {
  try {
    const organizer = await Organizer.findById(req.params.id)
      .select('name category description contactEmail followerCount isApproved');

    if (!organizer || !organizer.isApproved) {
      return res.status(404).json({ success: false, error: 'Organizer not found' });
    }

    const now = new Date();
    const events = await Event.find({
      organizerId: organizer._id,
      status: { $in: ['Published', 'Ongoing', 'Completed', 'Closed'] }
    }).sort({ startDate: 1 });

    const mappedEvents = events.map(event => {
      const data = event.toObject();
      const displayStatus = deriveDisplayStatus(data);
      return {
        ...data,
        displayStatus
      };
    });

    const upcomingEvents = mappedEvents.filter(event => new Date(event.endDate) >= now && event.displayStatus !== 'Closed');
    const pastEvents = mappedEvents.filter(event => new Date(event.endDate) < now || event.displayStatus === 'Completed' || event.displayStatus === 'Closed');

    res.status(200).json({
      success: true,
      organizer,
      events: {
        upcoming: upcomingEvents,
        past: pastEvents
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Failed to fetch organizer details' });
  }
};

module.exports = exports;
