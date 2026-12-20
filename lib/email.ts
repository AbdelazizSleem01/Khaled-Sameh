import nodemailer from 'nodemailer'
import { escapeHtml } from './security'

interface EmailOptions {
  to: string
  name: string
  originalMessage: string
  reply: string
}

function createTransporter() {
  return nodemailer.createTransport({
    service: 'gmail',
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.PASS_USER,
    },
  })
}

export async function sendReplyEmail({ to, name, originalMessage, reply }: EmailOptions) {
  const transporter = createTransporter()
  const websiteUrl = process.env.NEXTAUTH_URL || 'https://yourwebsite.com'

  const safeName = escapeHtml(name)
  const safeReplyHtml = escapeHtml(reply).replace(/\n/g, '<br>')
  const safeOriginalHtml = escapeHtml(originalMessage).replace(/\n/g, '<br>')
  const safeWebsiteUrl = escapeHtml(websiteUrl)

  const htmlContent = `
    <!DOCTYPE html>
    <html lang="en">
    <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>Reply to Your Message</title>
      <style>
        body {
          font-family: 'Inter', 'Arial', sans-serif;
          line-height: 1.7;
          color: #4A5568;
          background: #FAF3E4;
          margin: 0;
          padding: 20px;
        }
        .email-container {
          max-width: 600px;
          margin: 0 auto;
          background: white;
          border-radius: 20px;
          overflow: hidden;
          box-shadow: 0 20px 60px rgba(0, 0, 0, 0.1);
        }
        .header {
          background: linear-gradient(135deg, #6B4423 0%, #8B4513 60%, #D97706 100%);
          padding: 36px 28px;
          text-align: center;
          color: white;
        }
        .brand-name {
          font-size: 24px;
          font-weight: 700;
          color: white;
        }
        .header h1 {
          color: white;
          font-size: 28px;
          font-weight: 700;
          margin: 10px 0 0 0;
        }
        .content {
          padding: 32px 28px;
          background: #FFFFFF;
        }
        .section {
          margin-bottom: 24px;
        }
        .section-title {
          color: #6B4423;
          font-size: 16px;
          font-weight: 600;
          margin-bottom: 10px;
        }
        .reply-box {
          background: #FEF7ED;
          padding: 20px;
          border-radius: 12px;
          border-left: 4px solid #8B4513;
        }
        .original-message {
          background: #F7FAFC;
          padding: 18px;
          border-radius: 12px;
          border: 1px solid #E2E8F0;
          font-style: italic;
          color: #4A5568;
        }
        .message-text {
          white-space: pre-wrap;
          line-height: 1.7;
          color: #2D3748;
        }
        .signature {
          margin-top: 28px;
          padding-top: 20px;
          border-top: 1px solid #E2E8F0;
          text-align: center;
        }
        .footer {
          background: #1A202C;
          color: #A0AEC0;
          padding: 24px;
          text-align: center;
          font-size: 13px;
        }
        .website-link {
          display: inline-block;
          margin-top: 12px;
          padding: 10px 20px;
          background: #8B4513;
          color: white;
          text-decoration: none;
          border-radius: 8px;
          font-weight: 600;
        }
      </style>
    </head>
    <body>
      <div class="email-container">
        <div class="header">
          <div class="brand-name">Khaled Sameh</div>
          <h1>Reply to Your Message</h1>
          <p style="margin:8px 0 0;opacity:0.9;">Thank you for getting in touch!</p>
        </div>
        <div class="content">
          <p style="font-size:16px;margin-bottom:24px;">
            Hi <strong>${safeName}</strong>,<br><br>
            Thank you for reaching out through my portfolio. Here is my response to your message:
          </p>
          <div class="section">
            <div class="section-title">My Response</div>
            <div class="reply-box">
              <div class="message-text">${safeReplyHtml}</div>
            </div>
          </div>
          <div class="section">
            <div class="section-title">Your Original Message</div>
            <div class="original-message">
              <div class="message-text">${safeOriginalHtml}</div>
            </div>
          </div>
          <div class="signature">
            <div style="font-size:18px;font-weight:700;color:#6B4423;">Warm regards,</div>
            <div style="color:#8B4513;font-weight:600;margin-top:4px;">Khaled Sameh</div>
            <div style="font-size:14px;color:#718096;">Professional Barista &amp; Coffee Consultant</div>
          </div>
        </div>
        <div class="footer">
          <div style="color:#D97706;font-weight:700;font-size:18px;">Khaled Sameh</div>
          <a href="${safeWebsiteUrl}" class="website-link">Visit My Website</a>
          <p style="margin-top:16px;">This email was sent in response to your contact form submission.</p>
        </div>
      </div>
    </body>
    </html>
  `

  const textContent = `
REPLY TO YOUR MESSAGE - KHALED SAMEH
=====================================

Hi ${name},

Thank you for reaching out through my portfolio. Here is my response to your message:

MY RESPONSE:
${reply}

YOUR ORIGINAL MESSAGE:
${originalMessage}

Warm regards,
Khaled Sameh
Professional Barista & Coffee Consultant
${websiteUrl}
  `

  const info = await transporter.sendMail({
    from: `"${process.env.SMTP_FROM_NAME || 'Khaled Sameh'}" <${process.env.EMAIL_USER}>`,
    to,
    subject: 'Re: Your Message - Khaled Sameh Portfolio',
    text: textContent,
    html: htmlContent,
  })

  return info
}

export async function sendLoginOtpEmail(to: string, code: string) {
  const transporter = createTransporter()
  const safeCode = escapeHtml(code)

  const htmlContent = `
    <!DOCTYPE html>
    <html lang="en">
    <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>Admin Login Verification Code</title>
    </head>
    <body style="font-family:Arial,sans-serif;background:#FAF3E4;margin:0;padding:24px;color:#3D2B1F;">
      <div style="max-width:480px;margin:0 auto;background:#FFFFFF;border-radius:16px;overflow:hidden;box-shadow:0 12px 32px rgba(111,78,55,0.15);">
        <div style="background:linear-gradient(135deg,#6F4E37,#8B4513);padding:28px 24px;text-align:center;color:#FAF3E4;">
          <h1 style="margin:0;font-size:22px;">Khaled Sameh Admin</h1>
          <p style="margin:6px 0 0;font-size:14px;opacity:0.9;">One-Time Sign-In Code</p>
        </div>
        <div style="padding:28px 24px;text-align:center;">
          <p style="margin:0 0 18px;font-size:15px;color:#6F4E37;">
            Use the 6-digit code below to sign in to your admin dashboard:
          </p>
          <div style="display:inline-block;padding:16px 28px;background:#FAF3E4;border:2px solid #D2B48C;border-radius:12px;font-size:32px;font-weight:700;letter-spacing:8px;color:#6F4E37;font-family:monospace;">
            ${safeCode}
          </div>
          <p style="margin:20px 0 0;font-size:13px;color:#8B6F56;">
            This code expires in <strong>10 minutes</strong> and can only be used once.<br>
            If you did not request this code, you can safely ignore this email.
          </p>
        </div>
      </div>
    </body>
    </html>
  `

  const textContent = `Your Khaled Sameh Admin login code is: ${code}\n\nThis code expires in 10 minutes and can only be used once. If you did not request this code, please ignore this email.`

  return transporter.sendMail({
    from: `"${process.env.SMTP_FROM_NAME || 'Khaled Sameh'}" <${process.env.EMAIL_USER}>`,
    to,
    subject: 'Your Admin Login Code - Khaled Sameh Portfolio',
    text: textContent,
    html: htmlContent,
  })
}