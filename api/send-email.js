import nodemailer from 'nodemailer';

export const maxDuration = 60;

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, x-api-key, Authorization');
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  try {
    const requireAuth = process.env.EMAIL_REQUIRE_AUTH !== 'false';
    const apiKey = process.env.EMAIL_SERVICE_API_KEY;
    if (requireAuth && apiKey && req.headers['x-api-key'] !== apiKey) {
      return res.status(401).json({ error: 'Invalid or missing x-api-key' });
    }

    const { to_email, subject, message_body, cc, bcc } = req.body || {};
    if (!to_email || !subject || !message_body) {
      return res.status(400).json({ error: 'Missing required fields: to_email, subject, or message_body' });
    }

    if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) {
      return res.status(500).json({ error: 'EMAIL_USER / EMAIL_PASS not configured in Vercel env' });
    }

    const transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: {
        user: process.env.EMAIL_USER.trim(),
        pass: process.env.EMAIL_PASS.trim(),
      },
    });

    const info = await transporter.sendMail({
      from: `"Swaroop | VALOR Digital" <${process.env.EMAIL_USER.trim()}>`,
      to: Array.isArray(to_email) ? to_email.join(', ') : to_email,
      cc: cc || undefined,
      bcc: bcc || undefined,
      subject: String(subject).replace(/[\r\n]+/g, ' ').trim().slice(0, 200),
      html: message_body,
      text: String(message_body).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim(),
    });

    return res.status(200).json({
      success: true,
      sent: 1,
      messages: 1,
      messageId: info.messageId,
      message: '1 recipient(s) reached in 1 email(s).',
    });
  } catch (error) {
    return res.status(500).json({ error: error?.message || 'Failed to send email' });
  }
}
