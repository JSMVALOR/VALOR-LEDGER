export const maxDuration = 30;

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, x-api-key, Authorization');
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed' });

  const hasGmail = Boolean(process.env.EMAIL_USER && process.env.EMAIL_PASS);
  return res.status(200).json({
    ok: true,
    sender: process.env.EMAIL_USER || null,
    configured: hasGmail,
    time: new Date().toISOString(),
    providers: {
      gmail: {
        configured: hasGmail,
        userSet: Boolean(process.env.EMAIL_USER),
      },
    },
  });
}
