const nodemailer = require('nodemailer');

const sendEmail = async ({ to, subject, text, html }) => {
  try {
    let transporter;

    // Use actual SMTP if configured
    if (process.env.SMTP_HOST) {
      transporter = nodemailer.createTransport({
        host: process.env.SMTP_HOST,
        port: process.env.SMTP_PORT,
        auth: {
          user: process.env.SMTP_USER,
          pass: process.env.SMTP_PASS,
        },
      });
    } else {
      // Fallback: Generate Ethereal test account automatically
      const testAccount = await nodemailer.createTestAccount();
      transporter = nodemailer.createTransport({
        host: 'smtp.ethereal.email',
        port: 587,
        secure: false,
        auth: {
          user: testAccount.user, 
          pass: testAccount.pass, 
        },
      });
    }

    const mailOptions = {
      from: `"${process.env.FROM_NAME || 'NGO Platform'}" <${process.env.FROM_EMAIL || 'noreply@ngoplatform.in'}>`,
      to,
      subject,
      text,
      html,
    };

    const info = await transporter.sendMail(mailOptions);
    
    // In dev mode with ethereal, log the preview URL
    if (!process.env.SMTP_HOST) {
      console.log(`✅ Email sent to ${to}: ${subject}`);
      console.log(`🔍 Preview URL: ${nodemailer.getTestMessageUrl(info)}`);
    }

    return info;
  } catch (err) {
    console.error(`❌ Email sending failed: ${err.message}`);
    // Don't crash main thread if email fails to send
  }
};

module.exports = sendEmail;
