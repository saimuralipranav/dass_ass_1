const QRCode = require('qrcode');

/**
 * Generate QR code for event ticket
 * @param {Object} ticketData - Ticket information
 * @returns {Promise<String>} Base64 encoded QR code image
 */
const generateTicketQR = async (ticketData) => {
  try {
    const qrData = JSON.stringify({
      ticketId: ticketData.ticketId,
      eventId: ticketData.eventId,
      userId: ticketData.userId,
      userName: ticketData.userName,
      eventName: ticketData.eventName,
      timestamp: new Date().toISOString()
    });
    
    // Generate QR code as base64 data URL
    const qrCodeDataURL = await QRCode.toDataURL(qrData, {
      errorCorrectionLevel: 'H',
      type: 'image/png',
      width: 300,
      margin: 2,
      color: {
        dark: '#000000',
        light: '#FFFFFF'
      }
    });
    
    return qrCodeDataURL;
  } catch (error) {
    console.error('QR Code generation error:', error);
    throw new Error('Failed to generate QR code');
  }
};

/**
 * Verify QR code data
 * @param {String} qrData - QR code data string
 * @returns {Object} Parsed ticket data
 */
const verifyTicketQR = (qrData) => {
  try {
    const ticketData = JSON.parse(qrData);
    
    // Basic validation
    if (!ticketData.ticketId || !ticketData.eventId || !ticketData.userId) {
      throw new Error('Invalid QR code data');
    }
    
    return ticketData;
  } catch (error) {
    throw new Error('Invalid QR code format');
  }
};

module.exports = {
  generateTicketQR,
  verifyTicketQR
};
