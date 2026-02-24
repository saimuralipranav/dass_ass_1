const Organizer = require('../models/Organizer');
const PasswordReset = require('../models/PasswordReset');
const Event = require('../models/Event');
const Registration = require('../models/Registration');
const Announcement = require('../models/Announcement');
const ForumMessage = require('../models/ForumMessage');
const User = require('../models/User');
const { sendOrganizerCredentials, sendPasswordResetEmail } = require('../utils/email');
const { v4: uuidv4 } = require('uuid');

const normalizeName = (value = '') => value.toLowerCase().replace(/[^a-z0-9]+/g, '.').replace(/^\.+|\.+$/g, '');

const generateLoginEmail = async (name) => {
  const base = normalizeName(name) || 'organizer';
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const suffix = uuidv4().replace(/-/g, '').slice(0, 6);
    const loginEmail = `${base}.${suffix}@felicity.organizer`;
    const existing = await Organizer.findOne({ loginEmail }).select('_id');
    if (!existing) {
      return loginEmail;
    }
  }
  return `organizer.${Date.now()}@felicity.organizer`;
};

const generatePassword = () => {
  const raw = uuidv4().replace(/-/g, '');
  return `Org@${raw.slice(0, 10)}`;
};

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

    if (!name || !category || !description || !contactEmail) {
      return res.status(400).json({
        success: false,
        error: 'Name, category, description and contact email are required'
      });
    }

    const loginEmail = await generateLoginEmail(name);
    const password = generatePassword();
    
    const organizer = await Organizer.create({
      name,
      category,
      description,
      contactEmail,
      loginEmail,
      contactNumber,
      password
    });
    
    sendOrganizerCredentials({
      email: contactEmail,
      name,
      loginEmail,
      password
    }).catch(err => console.error('Email error:', err));
    
    res.status(201).json({
      success: true,
      organizer: organizer.toPublicJSON(),
      credentials: { email: loginEmail, password }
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
    const { mode = 'delete' } = req.query;
    const organizer = await Organizer.findById(req.params.id);

    if (!organizer) {
      return res.status(404).json({ success: false, error: 'Organizer not found' });
    }

    if (mode === 'disable') {
      organizer.isApproved = false;
      organizer.accountStatus = 'Disabled';
      organizer.archivedAt = null;
      await organizer.save();
      return res.status(200).json({ success: true, message: 'Organizer disabled successfully' });
    }

    if (mode === 'archive') {
      organizer.isApproved = false;
      organizer.accountStatus = 'Archived';
      organizer.archivedAt = new Date();
      await organizer.save();
      return res.status(200).json({ success: true, message: 'Organizer archived successfully' });
    }

    if (mode === 'activate') {
      organizer.isApproved = true;
      organizer.accountStatus = 'Active';
      organizer.archivedAt = null;
      await organizer.save();
      return res.status(200).json({ success: true, message: 'Organizer activated successfully' });
    }

    const eventIds = await Event.find({ organizerId: organizer._id }).distinct('_id');

    await Registration.deleteMany({ eventId: { $in: eventIds } });
    await Announcement.deleteMany({ eventId: { $in: eventIds } });
    await ForumMessage.deleteMany({ eventId: { $in: eventIds } });
    await Event.deleteMany({ organizerId: organizer._id });
    await PasswordReset.deleteMany({ organizerId: organizer._id });
    await User.updateMany(
      { followedClubs: organizer._id },
      { $pull: { followedClubs: organizer._id } }
    );

    await Organizer.findByIdAndDelete(req.params.id);

    res.status(200).json({ success: true, message: 'Organizer and associated data removed successfully' });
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
    const { newPassword, comments } = req.body;
    
    const resetRequest = await PasswordReset.findById(req.params.id)
      .populate('organizerId', 'name contactEmail');
    
    if (!resetRequest) {
      return res.status(404).json({ success: false, error: 'Request not found' });
    }
    
    // Validate password is provided
    if (!newPassword) {
      return res.status(400).json({
        success: false,
        error: 'New password is required'
      });
    }
    
    // Validate password strength
    if (newPassword.length < 6) {
      return res.status(400).json({
        success: false,
        error: 'Password must be at least 6 characters long'
      });
    }
    
    const organizer = await Organizer.findById(resetRequest.organizerId._id);
    organizer.password = newPassword;
    await organizer.save();
    
    resetRequest.status = 'Approved';
    resetRequest.newPassword = newPassword;
    resetRequest.adminComments = comments;
    resetRequest.processedBy = req.user._id;
    resetRequest.processedAt = new Date();
    await resetRequest.save();
    
    sendPasswordResetEmail({
      email: resetRequest.organizerId.contactEmail,
      name: resetRequest.organizerId.name,
      newPassword,
      adminComments: comments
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