const express = require('express');
const nodemailer = require('nodemailer');
const cors = require('cors');

const app = express();
const PORT = 3001;

// Middleware
app.use(cors());
app.use(express.json());

// Gmail SMTP Configuration
const transporter = nodemailer.createTransport({
  host: 'smtp.gmail.com',
  port: 587,
  secure: false, // true for 465, false for other ports
  auth: {
    user: 'snipiostudios@gmail.com',
    pass: 'qkwpowszwvrznxzy', // App Password
  },
});

// Verify SMTP connection
transporter.verify((error, success) => {
  if (error) {
    console.error('SMTP connection error:', error);
  } else {
    console.log('✅ SMTP server is ready to send emails');
  }
});

// Email templates
function generateEmailContent(type, userName, data) {
  const baseUrl = process.env.APP_URL || 'http://localhost:8080';

  switch (type) {
    case 'low_remaining_funds':
      return {
        subject: `⚠️ Low Remaining Funds Alert - ${data.month} ${data.year}`,
        html: `
          <!DOCTYPE html>
          <html>
          <head>
            <meta charset="utf-8">
            <meta name="viewport" content="width=device-width, initial-scale=1.0">
          </head>
          <body style="font-family: 'Inter', Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px;">
            <div style="background: linear-gradient(135deg, #20b2aa 0%, #3cb371 100%); padding: 30px; text-align: center; border-radius: 10px 10px 0 0;">
              <h1 style="color: white; margin: 0; font-size: 24px;">Snipy Tracker</h1>
              <p style="color: rgba(255,255,255,0.9); margin: 5px 0 0 0; font-size: 14px;">Expense Tracking & Budget Management</p>
            </div>
            <div style="background: #ffffff; padding: 30px; border: 1px solid #e0e0e0; border-top: none; border-radius: 0 0 10px 10px;">
              <h2 style="color: #ff9800; margin-top: 0;">⚠️ Low Remaining Funds Alert</h2>
              <p style="font-size: 16px;">Hello ${userName || 'User'},</p>
              <p>Your budget for <strong>${data.month} ${data.year}</strong> is running low!</p>
              <div style="background: #fff3cd; padding: 20px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #ff9800;">
                <p style="margin: 5px 0;"><strong>Budget:</strong> ₹${Number(data.budget).toLocaleString('en-IN')}</p>
                <p style="margin: 5px 0;"><strong>Spent:</strong> ₹${Number(data.spent).toLocaleString('en-IN')} (${data.spentPercentage}%)</p>
                <p style="margin: 5px 0;"><strong>Remaining:</strong> ₹${Number(data.remaining).toLocaleString('en-IN')}</p>
                <p style="margin: 5px 0; font-size: 18px; color: #ff9800; font-weight: bold;">
                  <strong>Only ${data.remainingPercentage.toFixed(1)}% remaining!</strong>
                </p>
              </div>
              <p>Please monitor your spending carefully to stay within budget.</p>
              <div style="text-align: center; margin-top: 30px;">
                <a href="${baseUrl}" style="display: inline-block; background: linear-gradient(135deg, #20b2aa 0%, #3cb371 100%); color: white; padding: 12px 30px; text-decoration: none; border-radius: 5px; font-weight: 600;">
                  View Dashboard
                </a>
              </div>
              <hr style="border: none; border-top: 1px solid #e0e0e0; margin: 30px 0;">
              <p style="font-size: 12px; color: #999; text-align: center; margin: 0;">
                This is an automated email from Snipy Tracker.<br>
                Created by Jasmeet Sethi
              </p>
            </div>
          </body>
          </html>
        `,
        text: `Low Remaining Funds Alert: You have only ${data.remainingPercentage.toFixed(1)}% (₹${Number(data.remaining).toLocaleString('en-IN')}) remaining in your ${data.month} ${data.year} budget.`,
      };

    case 'budget_exceeded':
      return {
        subject: `⚠️ Budget Exceeded - ${data.month} ${data.year}`,
        html: `
          <h2>Budget Exceeded Alert</h2>
          <p>Hello ${userName || 'User'},</p>
          <p>Your budget for <strong>${data.month} ${data.year}</strong> has been exceeded.</p>
          <div style="background: #f8d7da; padding: 15px; border-radius: 5px;">
            <p><strong>Budget:</strong> ₹${Number(data.budget).toLocaleString('en-IN')}</p>
            <p><strong>Spent:</strong> ₹${Number(data.spent).toLocaleString('en-IN')}</p>
            <p><strong>Overage:</strong> ₹${Number(data.overage).toLocaleString('en-IN')}</p>
          </div>
        `,
        text: `Budget Exceeded: Your budget of ₹${data.budget} has been exceeded by ₹${data.overage}.`,
      };

    case 'budget_warning':
      return {
        subject: `⚠️ Budget Warning - ${data.month} ${data.year}`,
        html: `
          <h2>Budget Warning</h2>
          <p>Hello ${userName || 'User'},</p>
          <p>You've used <strong>${data.percentage}%</strong> of your budget.</p>
        `,
        text: `Budget Warning: You've used ${data.percentage}% of your budget.`,
      };

    case 'expense_added':
      return {
        subject: `✅ Expense Added - ₹${data.amount}`,
        html: `
          <h2>Expense Recorded</h2>
          <p>Your expense of ₹${data.amount} for ${data.category} has been recorded.</p>
        `,
        text: `Expense Added: ₹${data.amount} for ${data.category}`,
      };

    case 'user_approved':
      return {
        subject: '✅ Account Approved - Welcome to Snipy Tracker!',
        html: `
          <h2>Welcome to Snipy Tracker!</h2>
          <p>Your account has been approved. You can now access all features.</p>
        `,
        text: 'Your account has been approved. Welcome to Snipy Tracker!',
      };

    default:
      return {
        subject: 'Notification from Snipy Tracker',
        html: `<p>Hello ${userName || 'User'},</p><p>You have a new notification.</p>`,
        text: 'You have a new notification from Snipy Tracker.',
      };
  }
}

// API endpoint to send email
app.post('/api/send-email', async (req, res) => {
  try {
    const { type, recipientEmail, recipientName, data } = req.body;

    if (!recipientEmail) {
      return res.status(400).json({ error: 'Recipient email is required' });
    }

    const emailContent = generateEmailContent(type, recipientName, data);

    const mailOptions = {
      from: '"Snipy Tracker" <snipiostudios@gmail.com>',
      to: recipientEmail,
      subject: emailContent.subject,
      html: emailContent.html,
      text: emailContent.text,
    };

    const info = await transporter.sendMail(mailOptions);
    
    console.log('✅ Email sent:', info.messageId);
    res.json({ success: true, messageId: info.messageId });
  } catch (error) {
    console.error('❌ Error sending email:', error);
    res.status(500).json({ error: error.message || 'Failed to send email' });
  }
});

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({ status: 'ok', service: 'email-api' });
});

app.listen(PORT, () => {
  console.log(`📧 Email API server running on http://localhost:${PORT}`);
  console.log(`📝 Endpoint: POST http://localhost:${PORT}/api/send-email`);
});
