const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const organizerSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Organizer name is required'],
    trim: true,
    unique: true
  },
  category: {
    type: String,
    required: [true, 'Category is required'],
    enum: ['Technical', 'Cultural', 'Sports', 'Literary', 'Gaming', 'Management', 'Design', 'Other'],
    default: 'Other'
  },
  description: {
    type: String,
    required: [true, 'Description is required'],
    maxlength: [1000, 'Description cannot exceed 1000 characters']
  },
  contactEmail: {
    type: String,
    required: [true, 'Contact email is required'],
    unique: true,
    lowercase: true,
    trim: true,
    match: [/^\w+([\.-]?\w+)*@\w+([\.-]?\w+)*(\.\w{2,3})+$/, 'Please provide a valid email']
  },
  loginEmail: {
    type: String,
    unique: true,
    sparse: true,
    lowercase: true,
    trim: true,
    match: [/^\w+([\.-]?\w+)*@\w+([\.-]?\w+)*(\.\w{2,3})+$/, 'Please provide a valid login email']
  },
  contactNumber: {
    type: String,
    trim: true
  },
  password: {
    type: String,
    required: [true, 'Password is required'],
    minlength: [6, 'Password must be at least 6 characters'],
    select: false
  },
  discordWebhook: {
    type: String,
    trim: true,
    default: null
  },
  isApproved: {
    type: Boolean,
    default: true
  },
  accountStatus: {
    type: String,
    enum: ['Active', 'Disabled', 'Archived'],
    default: 'Active'
  },
  archivedAt: {
    type: Date,
    default: null
  },
  role: {
    type: String,
    default: 'organizer',
    enum: ['organizer']
  },
  followerCount: {
    type: Number,
    default: 0
  }
}, {
  timestamps: true
});

// Indexes (name and contactEmail indexes are created by unique: true)
organizerSchema.index({ category: 1 });

// Hash password before saving
organizerSchema.pre('save', async function(next) {
  if (!this.isModified('password')) {
    return next();
  }
  
  try {
    const salt = await bcrypt.genSalt(10);
    this.password = await bcrypt.hash(this.password, salt);
    next();
  } catch (error) {
    next(error);
  }
});

// Method to compare password
organizerSchema.methods.comparePassword = async function(candidatePassword) {
  try {
    return await bcrypt.compare(candidatePassword, this.password);
  } catch (error) {
    throw new Error('Password comparison failed');
  }
};

// Method to get public profile
organizerSchema.methods.toPublicJSON = function() {
  return {
    id: this._id,
    name: this.name,
    category: this.category,
    description: this.description,
    contactEmail: this.contactEmail,
    loginEmail: this.loginEmail || this.contactEmail,
    contactNumber: this.contactNumber,
    accountStatus: this.accountStatus,
    followerCount: this.followerCount,
    role: this.role,
    createdAt: this.createdAt
  };
};

module.exports = mongoose.model('Organizer', organizerSchema);
