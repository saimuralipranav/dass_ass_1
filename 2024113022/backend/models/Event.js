const mongoose = require('mongoose');

const eventSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Event name is required'],
    trim: true,
    maxlength: [200, 'Event name cannot exceed 200 characters']
  },
  description: {
    type: String,
    required: [true, 'Event description is required'],
    maxlength: [5000, 'Description cannot exceed 5000 characters']
  },
  type: {
    type: String,
    required: [true, 'Event type is required'],
    enum: ['Normal', 'Merchandise']
  },
  eligibility: {
    type: String,
    required: [true, 'Eligibility is required'],
    enum: ['IIIT', 'Non-IIIT', 'All'],
    default: 'All'
  },
  registrationDeadline: {
    type: Date,
    required: [true, 'Registration deadline is required']
  },
  startDate: {
    type: Date,
    required: [true, 'Start date is required']
  },
  endDate: {
    type: Date,
    required: [true, 'End date is required']
  },
  registrationLimit: {
    type: Number,
    required: [true, 'Registration limit is required'],
    min: [1, 'Registration limit must be at least 1']
  },
  registrationFee: {
    type: Number,
    required: [true, 'Registration fee is required'],
    min: [0, 'Registration fee cannot be negative'],
    default: 0
  },
  organizerId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Organizer',
    required: [true, 'Organizer is required']
  },
  tags: [{
    type: String,
    trim: true
  }],
  status: {
    type: String,
    enum: ['Draft', 'Published', 'Ongoing', 'Completed', 'Closed'],
    default: 'Draft'
  },
  
  // Custom Form Builder (for Normal events)
  customForm: [{
    fieldId: {
      type: String,
      required: true
    },
    fieldLabel: {
      type: String,
      required: true
    },
    fieldType: {
      type: String,
      enum: ['text', 'email', 'number', 'tel', 'textarea', 'select', 'checkbox', 'radio', 'file', 'date'],
      required: true
    },
    fieldOptions: [String], // For select, radio, checkbox
    isRequired: {
      type: Boolean,
      default: false
    },
    placeholder: String,
    order: {
      type: Number,
      required: true
    }
  }],
  
  isFormLocked: {
    type: Boolean,
    default: false
  },
  
  // Merchandise-specific fields
  merchandiseDetails: {
    itemName: String,
    variants: [{
      variantId: String,
      size: String,
      color: String,
      price: Number,
      stockQuantity: Number
    }],
    purchaseLimit: {
      type: Number,
      default: 1
    },
    paymentMode: String,
    upiId: String
  },
  
  // Statistics
  currentRegistrations: {
    type: Number,
    default: 0
  },
  totalRevenue: {
    type: Number,
    default: 0
  },
  totalAttendance: {
    type: Number,
    default: 0
  },
  
  // Trending score (for Browse Events)
  trendingScore: {
    type: Number,
    default: 0
  },
  lastTrendingUpdate: {
    type: Date,
    default: Date.now
  }
}, {
  timestamps: true
});

// Indexes for faster queries
eventSchema.index({ organizerId: 1 });
eventSchema.index({ status: 1 });
eventSchema.index({ type: 1 });
eventSchema.index({ eligibility: 1 });
eventSchema.index({ startDate: 1 });
eventSchema.index({ registrationDeadline: 1 });
eventSchema.index({ trendingScore: -1 });
eventSchema.index({ name: 'text', description: 'text', tags: 'text' });

// Virtual for spots remaining
eventSchema.virtual('spotsRemaining').get(function() {
  return Math.max(0, this.registrationLimit - this.currentRegistrations);
});

// Method to check if registration is open
eventSchema.methods.isRegistrationOpen = function() {
  const now = new Date();
  return (
    this.status === 'Published' &&
    now < this.registrationDeadline &&
    this.currentRegistrations < this.registrationLimit
  );
};

// Method to check if event can be edited
eventSchema.methods.canEdit = function() {
  return ['Draft', 'Published'].includes(this.status);
};

// Ensure virtuals are included in JSON
eventSchema.set('toJSON', { virtuals: true });
eventSchema.set('toObject', { virtuals: true });

module.exports = mongoose.model('Event', eventSchema);
