/**
 * Email configuration
 */

const nodemailer = require('nodemailer');

// Create reusable transporter object using SMTP transport
let transporter;

const initializeTransporter = () => {
  // Only initialize if not already initialized
  if (!transporter) {
    // Create transporter based on environment
    if (process.env.NODE_ENV === 'production') {
      // Production email service
      transporter = nodemailer.createTransport({
        service: process.env.EMAIL_SERVICE,
        auth: {
          user: process.env.EMAIL_USERNAME,
          pass: process.env.EMAIL_PASSWORD
        }
      });
    } else {
      // Development email service (can use services like Ethereal or Mailtrap)
      // For testing, you can use Ethereal: https://ethereal.email/
      console.log('Email service initialized in development mode');
      
      // If test credentials are provided, use them
      if (process.env.EMAIL_USERNAME && process.env.EMAIL_PASSWORD) {
        transporter = nodemailer.createTransport({
          host: 'smtp.ethereal.email',
          port: 587,
          secure: false,
          auth: {
            user: process.env.EMAIL_USERNAME,
            pass: process.env.EMAIL_PASSWORD
          }
        });
      } else {
        // Create a test account on the fly
        console.log('No email credentials provided, creating test account...');
        nodemailer.createTestAccount().then(account => {
          transporter = nodemailer.createTransport({
            host: 'smtp.ethereal.email',
            port: 587,
            secure: false,
            auth: {
              user: account.user,
              pass: account.pass
            }
          });
          console.log('Test email account created:', account.user);
        }).catch(err => {
          console.error('Failed to create test email account:', err);
        });
      }
    }
  }
  
  return transporter;
};

// Send email
const sendEmail = async (options) => {
  try {
    // Initialize transporter if not already initialized
    const emailTransporter = initializeTransporter();
    
    if (!emailTransporter) {
      throw new Error('Email transporter not initialized');
    }
    
    // Mail options
    const mailOptions = {
      from: `${options.senderName || 'ChatSphere'} <${process.env.EMAIL_FROM || 'noreply@chatsphere.com'}>`,
      to: options.email,
      subject: options.subject,
      text: options.message,
      html: options.html
    };
    
    // Send mail
    const info = await emailTransporter.sendMail(mailOptions);
    
    // Log preview URL in development
    if (process.env.NODE_ENV !== 'production') {
      console.log('Preview URL: %s', nodemailer.getTestMessageUrl(info));
    }
    
    return info;
  } catch (error) {
    console.error('Error sending email:', error);
    throw new Error('Email could not be sent');
  }
};

module.exports = {
  initializeTransporter,
  sendEmail
};