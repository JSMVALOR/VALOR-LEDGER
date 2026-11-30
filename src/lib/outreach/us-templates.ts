export interface OutreachLead {
  id?: string;
  company?: string;
  contactPerson?: string;
  city?: string;
  website?: string;
  industry?: string;
  phone?: string;
  email?: string;
}

/**
 * Normalizes a phone string to E.164 format.
 * Defaults 10-digit numbers to US (+1) unless they already start with 91/+91.
 */
export function normalizePhoneToE164(rawPhone: string, defaultCountryCode: '1' | '91' = '1'): string {
  const digits = (rawPhone || '').replace(/[^0-9]/g, '');
  if (!digits) return '';
  if (digits.length === 11 && digits.startsWith('1')) return `+${digits}`;
  if (digits.length === 12 && digits.startsWith('91')) return `+${digits}`;
  if (digits.length === 10) return `+${defaultCountryCode}${digits}`;
  return `+${digits}`;
}

export function escapeHtml(input: string): string {
  return String(input || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Luxury glassmorphic HTML email wrapper matching VALOR LEDGER's editorial aesthetic.
 */
export function generateValorEmailHtml(title: string, innerHtml: string): string {
  const year = new Date().getFullYear();
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(title)}</title>
  <style>
    body { margin: 0; padding: 0; background-color: #140F0C; color: #E7DFD3; font-family: 'Outfit', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; -webkit-font-smoothing: antialiased; }
    .shell { padding: 32px 14px; background: radial-gradient(circle at 50% 0%, rgba(255, 46, 35, 0.14) 0%, rgba(153, 27, 27, 0.10) 38%, #140F0C 78%); background-color: #140F0C; }
    .container { max-width: 600px; margin: 0 auto; background: linear-gradient(165deg, rgba(35, 27, 22, 0.94) 0%, rgba(22, 17, 13, 0.98) 100%); background-color: #1A1410; border-radius: 24px; overflow: hidden; border: 1px solid rgba(255, 255, 255, 0.12); box-shadow: 0 28px 60px -15px rgba(0, 0, 0, 0.72), inset 0 1px 0 rgba(255, 255, 255, 0.14); }
    .specular-bar { height: 2px; background: linear-gradient(90deg, rgba(255,255,255,0) 0%, rgba(255,46,35,0.85) 50%, rgba(255,255,255,0) 100%); }
    .header { background: linear-gradient(180deg, rgba(255, 255, 255, 0.04) 0%, rgba(255, 255, 255, 0.01) 100%); padding: 28px 24px 22px; text-align: center; border-bottom: 1px solid rgba(255, 255, 255, 0.08); }
    .monogram { width: 52px; height: 52px; line-height: 52px; margin: 0 auto 12px auto; border-radius: 16px; background: rgba(255, 46, 35, 0.12); border: 1px solid rgba(255, 46, 35, 0.35); color: #FF2E23; font-family: Georgia, serif; font-style: italic; font-weight: 800; font-size: 24px; text-align: center; }
    .header h1 { margin: 0; color: #FAF6ED; font-size: 19px; letter-spacing: 5px; text-transform: uppercase; font-weight: 800; font-family: Georgia, serif; }
    .header p { margin: 5px 0 0 0; color: #FF2E23; font-size: 10px; letter-spacing: 3px; text-transform: uppercase; font-weight: 700; }
    .content { padding: 30px 28px; color: #E7DFD3; line-height: 1.7; font-size: 15px; }
    .content p { margin: 0 0 15px 0; }
    .content h2 { color: #FAF6ED; font-size: 20px; margin: 0 0 18px 0; font-weight: 700; letter-spacing: -0.2px; padding-bottom: 12px; border-bottom: 1px solid rgba(255, 255, 255, 0.10); font-family: Georgia, serif; }
    .highlight-box { background: rgba(255, 255, 255, 0.04); border: 1px solid rgba(255, 255, 255, 0.10); border-left: 3px solid #FF2E23; padding: 16px 18px; margin: 20px 0; border-radius: 14px; color: #FAF6ED; font-size: 14px; font-weight: 600; }
    .btn { display: inline-block; padding: 13px 26px; background: linear-gradient(135deg, #FF2E23 0%, #D92016 100%); color: #FFFFFF !important; text-decoration: none; border-radius: 12px; font-weight: 700; font-size: 12px; margin-top: 14px; border: 1px solid rgba(255, 255, 255, 0.22); box-shadow: 0 10px 24px -6px rgba(255, 46, 35, 0.45); text-transform: uppercase; letter-spacing: 1.2px; }
    .footer { background: rgba(12, 9, 7, 0.75); padding: 22px; text-align: center; border-top: 1px solid rgba(255, 255, 255, 0.08); font-size: 11px; color: #9C8E7E; line-height: 1.6; }
  </style>
</head>
<body>
  <div class="shell">
    <div class="container">
      <div class="specular-bar"></div>
      <div class="header">
        <div class="monogram">V.</div>
        <h1>VALOR</h1>
        <p>Digital Operations</p>
      </div>
      <div class="content">
        ${innerHtml}
      </div>
      <div class="footer">
        &copy; ${year} VALOR Digital &middot; Commercial Operations.<br />
        Sent directly via VALOR Ledger Comms.
      </div>
    </div>
  </div>
</body>
</html>`;
}

export function plainTextToValorHtml(title: string, bodyText: string): string {
  const paragraphs = bodyText
    .split(/\n{2,}/)
    .map(p => `<p>${escapeHtml(p).replace(/\n/g, '<br />')}</p>`)
    .join('');
  return generateValorEmailHtml(title, `<h2>${escapeHtml(title)}</h2>${paragraphs}`);
}

export function buildUsWhatsAppMessage(lead: OutreachLead): string {
  const name =
    lead.contactPerson && lead.contactPerson !== 'Decision Maker'
      ? lead.contactPerson.split(' ')[0]
      : 'there';
  const company = lead.company || 'your team';
  const city = lead.city || 'your area';
  const hasWeb = Boolean(lead.website && lead.website.trim().length > 3);
  const industry = (lead.industry || 'business').toLowerCase();

  if (!hasWeb) {
    return `Hi ${name}, I came across ${company} in ${city} on Google Maps. Noticed you don't have a fast mobile booking & showcase site live yet — we build high-converting sites + automated lead capture for ${industry} in 48-72 hrs ($1,500-$2,500). Open to seeing a quick 2-min mockup I put together for ${company}?`;
  }

  return `Hi ${name}, I checked out ${company}'s site in ${city}. Your reviews are strong, but the mobile page speed & instant booking flow are leaving leads on the table. We build high-speed ${industry} rebuilds + AI/SMS booking funnels in 72 hrs ($1,500-$2,500). Want me to send a 60-sec audit video?`;
}

export function buildUsEmailPitch(lead: OutreachLead): { subject: string; bodyText: string; bodyHtml: string } {
  const name =
    lead.contactPerson && lead.contactPerson !== 'Decision Maker'
      ? lead.contactPerson.split(' ')[0]
      : 'Team';
  const company = lead.company || 'your practice';
  const city = lead.city || 'your area';
  const hasWeb = Boolean(lead.website && lead.website.trim().length > 3);
  const industry = (lead.industry || 'local business').toLowerCase();

  const subject = hasWeb
    ? `Quick 60s mobile + booking audit for ${company}`
    : `Built a quick booking site concept for ${company}`;

  const bodyText = hasWeb
    ? `Hi ${name},\n\nI was looking at ${company} in ${city} — great reputation, but your current website is losing high-intent mobile visitors before they book.\n\nWe build high-speed website rebuilds + automated booking & WhatsApp follow-up funnels specifically for ${industry}. Turnaround is 72 hours.\n\nWant me to send over a 60-second teardown + live mockup for ${company}?\n\nBest,\nVALOR Digital`
    : `Hi ${name},\n\nI noticed ${company} in ${city} has strong local presence, but no dedicated online booking & showcase website yet.\n\nWe launch high-converting websites + automated lead-capture funnels for ${industry} in 72 hours.\n\nReply "mockup" and I'll send a custom preview for ${company} today.\n\nBest,\nVALOR Digital`;

  const innerHtml = hasWeb
    ? `<h2>Mobile &amp; Conversion Audit: ${escapeHtml(company)}</h2>
       <p>Hi ${escapeHtml(name)},</p>
       <p>I was reviewing <strong>${escapeHtml(company)}</strong> in ${escapeHtml(city)} — your local reputation is strong, but your current website is losing high-intent mobile visitors before they book.</p>
       <div class="highlight-box">
         72-Hour Rebuild &amp; Booking Funnel<br />
         <span style="color:#9C8E7E; font-weight:400; font-size:13px;">Custom mobile-first UI + automated WhatsApp &amp; Email follow-up for ${escapeHtml(industry)}.</span>
       </div>
       <p>Want me to send over a 60-second teardown and live concept for <strong>${escapeHtml(company)}</strong>?</p>
       <p>Best,<br /><strong>VALOR Digital</strong></p>`
    : `<h2>Booking Site Concept: ${escapeHtml(company)}</h2>
       <p>Hi ${escapeHtml(name)},</p>
       <p>I noticed <strong>${escapeHtml(company)}</strong> in ${escapeHtml(city)} has strong local presence, but no dedicated online booking &amp; showcase website yet.</p>
       <div class="highlight-box">
         48–72 Hour Launch Package<br />
         <span style="color:#9C8E7E; font-weight:400; font-size:13px;">High-converting showcase site + instant lead capture for ${escapeHtml(industry)}.</span>
       </div>
       <p>Reply <strong>"mockup"</strong> and I&apos;ll send over a custom preview for <strong>${escapeHtml(company)}</strong> today.</p>
       <p>Best,<br /><strong>VALOR Digital</strong></p>`;

  return {
    subject,
    bodyText,
    bodyHtml: generateValorEmailHtml(subject, innerHtml),
  };
}
