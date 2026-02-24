const Registration = require('../models/Registration');

exports.uploadPaymentProof = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, error: 'No file uploaded' });
    }
    
    const registration = await Registration.findById(req.params.id);
    
    if (!registration) {
      return res.status(404).json({ success: false, error: 'Registration not found' });
    }
    
    if (registration.userId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, error: 'Unauthorized' });
    }
    
    registration.paymentProof = req.file.path;
    registration.paymentProofUploadedAt = new Date();
    await registration.save();
    
    res.status(200).json({
      success: true,
      message: 'Payment proof uploaded. Awaiting approval.',
      registration
    });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Failed to upload payment proof' });
  }
};

module.exports = exports;