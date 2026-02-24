const mongoose = require('mongoose');

const registrationSchema = new mongoose.Schema({
  eventId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Event',
    required: [true, 'Event is required']
  },
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'User is required']
  },
  registrationDate: {
    type: Date,
    default: Date.now
  },
  
  // Payment & Approval (for Merchandise)
  paymentStatus: {
    type: String,
    enum: ['Pending', 'Approved', 'Rejected', 'Completed'],
    default: function() {
      // For normal events, directly mark as Completed
      // For merchandise, start as Pending until payment proof is uploaded
      return 'Completed';
    }
  },
  paymentProof: {
    type: String, // File path or URL
    default: null
  },
  paymentProofUploadedAt: {
    type: Date
  },
  rejectionReason: {
    type: String
  },
  approvedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Organizer'
  },
  approvedAt: {
    type: Date
  },
  
  // Custom form responses (for Normal events)
  formResponses: {
    type: Map,
    of: mongoose.Schema.Types.Mixed,
    default: new Map()
  },
  
  // Merchandise purchase details
  merchandisePurchase: {
    variantId: String,
    size: String,
    color: String,
    quantity: {
      type: Number,
      default: 1
    },
    price: Number,
    totalAmount: Number
  },
  
  // Ticket information
  ticketId: {
    type: String,
    unique: true,
    sparse: true // Only for approved/completed registrations
  },
  qrCode: {
    type: String // Base64 encoded QR code or URL
  },
  
  // Attendance tracking
  attended: {
    type: Boolean,
    default: false
  },
  attendanceTimestamp: {
    type: Date
  },
  markedByOrganizer: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Organizer'
  },
  
  // Team reference (if part of team event - for future use)
  teamId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Team'
  },
  
  // Status
  status: {
    type: String,
    enum: ['Active', 'Cancelled', 'Completed'],
    default: 'Active'
  }
}, {
  timestamps: true
});

// Compound index to prevent duplicate registrations
registrationSchema.index({ userId: 1, eventId: 1 }, { unique: true });
registrationSchema.index({ eventId: 1 });
registrationSchema.index({ userId: 1 });
// ticketId index is created by unique: true
registrationSchema.index({ paymentStatus: 1 });
registrationSchema.index({ attended: 1 });

// Method to generate ticket ID
registrationSchema.methods.generateTicketId = function() {
  const prefix = 'FEL2026';
  const random = Math.random().toString(36).substring(2, 8).toUpperCase();
  const timestamp = Date.now().toString(36).toUpperCase();
  return `${prefix}-${timestamp}${random}`;
};

// Method to check if ticket can be generated
registrationSchema.methods.canGenerateTicket = function() {
  return this.paymentStatus === 'Approved' || this.paymentStatus === 'Completed';
};

module.exports = mongoose.model('Registration', registrationSchema);
