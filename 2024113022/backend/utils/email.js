const nodemailer = require('nodemailer');

// Create reusable transporter
const createTransporter = () => {
  return nodemailer.createTransport({
    host: process.env.EMAIL_HOST,
    port: process.env.EMAIL_PORT,
    secure: process.env.EMAIL_SECURE === 'true',
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASSWORD
    }
  });
};

/**
 * Send registration confirmation email
 * @param {Object} data - Email data
 */
const sendRegistrationEmail = async (data) => {
  try {
    const transporter = createTransporter();
    
    const mailOptions = {
      from: process.env.EMAIL_FROM || 'Felicity Events <noreply@felicity.com>',
      to: data.email,
      subject: 'Registration Successful - Felicity 2026',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #2563eb;">Welcome to Felicity 2026!</h2>
          <p>Dear ${data.firstName} ${data.lastName},</p>
          <p>Thank you for registering with Felicity Event Management System.</p>
          <p><strong>Your Account Details:</strong></p>
          <ul>
            <li>Email: ${data.email}</li>
            <li>Participant Type: ${data.participantType}</li>
          </ul>
          <p>You can now login and explore upcoming events!</p>
          <p>Best regards,<br>Team Felicity</p>
        </div>
      `
    };
    
    await transporter.sendMail(mailOptions);
    console.log(`Registration email sent to ${data.email}`);
  } catch (error) {
    console.error('Email sending error:', error);
    // Don't throw error - email failure shouldn't break registration
  }
};

/**
 * Send event registration confirmation with ticket
 * @param {Object} data - Event registration data
 */
const sendEventTicket = async (data) => {
  try {
    const transporter = createTransporter();
    
    const mailOptions = {
      from: process.env.EMAIL_FROM || 'Felicity Events <noreply@felicity.com>',
      to: data.email,
      subject: `Event Registration Confirmed - ${data.eventName}`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #2563eb;">Event Registration Confirmed!</h2>
          <p>Dear ${data.userName},</p>
          <p>Your registration for <strong>${data.eventName}</strong> has been confirmed!</p>
          
          <div style="background: #f3f4f6; padding: 20px; border-radius: 8px; margin: 20px 0;">
            <h3 style="margin-top: 0;">Event Details:</h3>
            <p><strong>Event:</strong> ${data.eventName}</p>
            <p><strong>Date:</strong> ${new Date(data.eventDate).toLocaleDateString()}</p>
            <p><strong>Ticket ID:</strong> ${data.ticketId}</p>
            ${data.registrationFee > 0 ? `<p><strong>Fee Paid:</strong> ₹${data.registrationFee}</p>` : ''}
          </div>
          
          ${data.qrCode ? `
            <div style="text-align: center; margin: 20px 0;">
              <p><strong>Your Ticket QR Code:</strong></p>
              <img src="${data.qrCode}" alt="Ticket QR Code" style="max-width: 250px;" />
              <p style="font-size: 12px; color: #6b7280;">Please show this QR code at the event venue</p>
            </div>
          ` : ''}
          
          <p>Looking forward to seeing you at the event!</p>
          <p>Best regards,<br>${data.organizerName || 'Team Felicity'}</p>
        </div>
      `
    };
    
    await transporter.sendMail(mailOptions);
    console.log(`Event ticket sent to ${data.email}`);
  } catch (error) {
    console.error('Email sending error:', error);
  }
};

/**
 * Send merchandise purchase approval notification
 * @param {Object} data - Purchase data
 */
const sendPurchaseApprovalEmail = async (data) => {
  try {
    const transporter = createTransporter();
    
    const mailOptions = {
      from: process.env.EMAIL_FROM || 'Felicity Events <noreply@felicity.com>',
      to: data.email,
      subject: `Purchase ${data.status === 'Approved' ? 'Approved' : 'Update'} - ${data.eventName}`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: ${data.status === 'Approved' ? '#16a34a' : '#dc2626'};">
            Purchase ${data.status}
          </h2>
          <p>Dear ${data.userName},</p>
          
          ${data.status === 'Approved' ? `
            <p>Great news! Your payment has been verified and approved.</p>
            <div style="background: #f0fdf4; padding: 20px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #16a34a;">
              <h3 style="margin-top: 0;">Purchase Details:</h3>
              <p><strong>Item:</strong> ${data.eventName}</p>
              <p><strong>Amount:</strong> ₹${data.amount}</p>
              <p><strong>Ticket ID:</strong> ${data.ticketId}</p>
            </div>
            
            ${data.qrCode ? `
              <div style="text-align: center; margin: 20px 0;">
                <p><strong>Your Purchase QR Code:</strong></p>
                <img src="${data.qrCode}" alt="Purchase QR Code" style="max-width: 250px;" />
              </div>
            ` : ''}
            
            <p>Please collect your merchandise by showing this QR code.</p>
          ` : `
            <p>Unfortunately, your payment could not be verified.</p>
            <div style="background: #fef2f2; padding: 20px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #dc2626;">
              <p><strong>Reason:</strong> ${data.reason || 'Payment verification failed'}</p>
            </div>
            <p>Please contact the organizers if you believe this is an error.</p>
          `}
          
          <p>Best regards,<br>${data.organizerName || 'Team Felicity'}</p>
        </div>
      `
    };
    
    await transporter.sendMail(mailOptions);
    console.log(`Purchase ${data.status} email sent to ${data.email}`);
  } catch (error) {
    console.error('Email sending error:', error);
  }
};

/**
 * Send organizer credentials email
 * @param {Object} data - Organizer data
 */
const sendOrganizerCredentials = async (data) => {
  try {
    const transporter = createTransporter();
    
    const mailOptions = {
      from: process.env.EMAIL_FROM || 'Felicity Events <noreply@felicity.com>',
      to: data.email,
      subject: 'Your Organizer Account - Felicity 2026',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #2563eb;">Organizer Account Created</h2>
          <p>Dear ${data.name},</p>
          <p>An organizer account has been created for you on the Felicity Event Management System.</p>
          
          <div style="background: #fef3c7; padding: 20px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #f59e0b;">
            <h3 style="margin-top: 0;">Login Credentials:</h3>
            <p><strong>Login Email:</strong> ${data.loginEmail || data.email}</p>
            <p><strong>Contact Email:</strong> ${data.email}</p>
            <p><strong>Temporary Password:</strong> ${data.password}</p>
          </div>
          
          <p><strong>Important:</strong> Please change your password after first login for security.</p>
          <p>You can now login and start creating events!</p>
          
          <p>Login URL: ${process.env.FRONTEND_BASE_URL}/login</p>
          
          <p>Best regards,<br>Team Felicity</p>
        </div>
      `
    };
    
    await transporter.sendMail(mailOptions);
    console.log(`Organizer credentials sent to ${data.email}`);
  } catch (error) {
    console.error('Email sending error:', error);
  }
};

/**
 * Send password reset notification to organizer
 * @param {Object} data - Reset data
 */
const sendPasswordResetEmail = async (data) => {
  try {
    const transporter = createTransporter();
    
    const mailOptions = {
      from: process.env.EMAIL_FROM || 'Felicity Events <noreply@felicity.com>',
      to: data.email,
      subject: 'Password Reset - Felicity 2026',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #2563eb;">Password Reset Successful</h2>
          <p>Dear ${data.name},</p>
          <p>Your password reset request has been approved by the admin.</p>
          
          <div style="background: #fef3c7; padding: 20px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #f59e0b;">
            <h3 style="margin-top: 0;">New Login Credentials:</h3>
            <p><strong>Email:</strong> ${data.email}</p>
            <p><strong>New Password:</strong> ${data.newPassword}</p>
          </div>
          
          <p><strong>Important:</strong> Please change this password after login for security.</p>
          
          ${data.adminComments ? `
            <p><strong>Admin Comments:</strong> ${data.adminComments}</p>
          ` : ''}
          
          <p>Login URL: ${process.env.FRONTEND_BASE_URL}/login</p>
          
          <p>Best regards,<br>Team Felicity</p>
        </div>
      `
    };
    
    await transporter.sendMail(mailOptions);
    console.log(`Password reset email sent to ${data.email}`);
  } catch (error) {
    console.error('Email sending error:', error);
  }
};

module.exports = {
  sendRegistrationEmail,
  sendEventTicket,
  sendPurchaseApprovalEmail,
  sendOrganizerCredentials,
  sendPasswordResetEmail
};
