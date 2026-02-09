const nodemailer = require('nodemailer');

// 1. Configure the Email Transporter (Gmail)
const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.EMAIL_USER, // Your Gmail Address
    pass: process.env.EMAIL_PASS  // Your Gmail App Password
  }
});

/*
|--------------------------------------------------------------------------
| SEND MFA RESET EMAIL (For Admin -> User)
|--------------------------------------------------------------------------
*/
const sendMFAEmail = async (toEmail, username, qrCodeUrl, secretKey) => {
  const mailOptions = {
    from: `"Secure System Admin" <${process.env.EMAIL_USER}>`,
    to: toEmail,
    subject: '⚠️ ACTION REQUIRED: Your MFA Has Been Reset',
    html: `
      <div style="font-family: Arial, sans-serif; padding: 20px; border: 1px solid #e5e7eb; border-radius: 10px;">
        <h2 style="color: #ef4444;">MFA Security Reset</h2>
        <p>Hello <strong>${username}</strong>,</p>
        <p>Your Multi-Factor Authentication (MFA) has been reset by the Administrator.</p>
        
        <div style="background: #f3f4f6; padding: 20px; border-radius: 8px; text-align: center; margin: 20px 0;">
          <h3 style="margin-top: 0;">Step 1: Scan this QR Code</h3>
          <img src="${qrCodeUrl}" alt="MFA QR Code" style="width: 200px; height: 200px; border: 5px solid white;"/>
          
          <h3>Step 2: Or Enter Manually</h3>
          <p style="font-family: monospace; font-size: 1.4em; letter-spacing: 2px; background: #fff; padding: 10px; border-radius: 4px; border: 1px solid #ddd;">${secretKey}</p>
        </div>

        <p>Please configure your Google Authenticator app immediately.</p>
      </div>
    `
  };

  await transporter.sendMail(mailOptions);
  console.log(`✅ MFA Reset Email sent to ${toEmail}`);
};

/*
|--------------------------------------------------------------------------
| SEND VERIFICATION OTP (For Registration Step 1)
|--------------------------------------------------------------------------
*/
const sendVerificationOtp = async (toEmail, otp) => {
  const mailOptions = {
    from: `"Secure System Login" <${process.env.EMAIL_USER}>`,
    to: toEmail,
    subject: '🔐 Verify Your Account - OTP',
    html: `
      <div style="font-family: Arial, sans-serif; padding: 20px; text-align: center; border: 1px solid #e5e7eb; border-radius: 10px;">
        <h2 style="color: #4f46e5;">Email Verification</h2>
        <p>Thank you for registering. Please use the One-Time Password (OTP) below to activate your account.</p>
        
        <div style="margin: 30px 0;">
          <span style="font-size: 2.5em; font-weight: bold; letter-spacing: 5px; background: #f3f4f6; padding: 15px 30px; border-radius: 8px; border: 2px dashed #4f46e5; color: #333;">
            ${otp}
          </span>
        </div>

        <p style="color: #6b7280;">This code will expire in 10 minutes.</p>
        <p style="font-size: 0.8em; color: #9ca3af;">If you did not request this, please ignore this email.</p>
      </div>
    `
  };

  await transporter.sendMail(mailOptions);
  console.log(`✅ Verification OTP sent to ${toEmail}`);
};

module.exports = { sendMFAEmail, sendVerificationOtp };