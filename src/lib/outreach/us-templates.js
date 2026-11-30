/**
 * Normalizes a phone string to E.164 format.
 * Defaults 10-digit numbers to US (+1) unless they already start with 91/+91.
 */
export function normalizePhoneToE164(rawPhone, defaultCountryCode = '1') {
  const digits = String(rawPhone || '').replace(/[^0-9]/g, '');
  if (!digits) return '';
  if (digits.length === 11 && digits.startsWith('1')) return `+${digits}`;
  if (digits.length === 12 && digits.startsWith('91')) return `+${digits}`;
  if (digits.length === 10) return `+${defaultCountryCode}${digits}`;
  return `+${digits}`;
}

function getFirstName(lead) {
  if (lead.contactPerson && lead.contactPerson !== 'Decision Maker') {
    const first = lead.contactPerson.split(' ')[0];
    if (first === 'Dr.' && lead.contactPerson.split(' ')[1]) {
      return `Dr. ${lead.contactPerson.split(' ')[1]}`;
    }
    return first;
  }
  return 'there';
}

export function buildUsWhatsAppMessage(lead) {
  const name = getFirstName(lead);
  const company = lead.company || 'your team';
  const city = lead.city || 'your area';
  const hasWeb = Boolean(lead.website && lead.website.trim().length > 3);
  const industry = (lead.industry || 'business').toLowerCase();

  if (!hasWeb) {
    return `Hi ${name}, I came across ${company} in ${city} on Google Maps. Noticed you don't have a fast mobile booking & showcase site live yet — we build high-converting websites and automated booking funnels for ${industry} with reasonable, negotiable pricing. If interested, let's discuss!`;
  }

  return `Hi ${name}, I checked out ${company} in ${city}. Your reputation is strong, and we specialize in high-speed mobile website upgrades + automated booking funnels for ${industry}. Pricing starts reasonably and is completely negotiable — if interested, let's discuss!`;
}

export function buildUsEmailPitch(lead) {
  const name =
    lead.contactPerson && lead.contactPerson !== 'Decision Maker'
      ? getFirstName(lead)
      : 'Team';
  const company = lead.company || 'your team';
  const city = lead.city || 'your area';
  const hasWeb = Boolean(lead.website && lead.website.trim().length > 3);
  const industry = (lead.industry || 'local business').toLowerCase();

  const subject = hasWeb
    ? `Quick idea for ${company}'s website & booking flow`
    : `Online booking & website setup for ${company}`;

  const signatureText =
    `\n\nBest,\nSwaroop\nFounder, VALOR Digital\nDirect / WhatsApp: +91 7780 566 636\nEmail: jsmvalor@gmail.com\nHigh-Speed Web Rebuilds • Automated Booking & Lead Funnels`;

  const bodyText = hasWeb
    ? `Hi ${name},\n\nI was looking at ${company} in ${city} — great local reputation. We build high-speed mobile website upgrades and automated booking/lead-capture funnels specifically for ${industry}.\n\nTurnaround is fast, and our pricing starts reasonably and is negotiable based on what you need.\n\nIf interested, let's discuss! Just reply here or message me on WhatsApp at +91 7780 566 636.${signatureText}`
    : `Hi ${name},\n\nI noticed ${company} in ${city} has strong reviews on Google Maps, but no dedicated online booking & showcase website yet. We build fast, high-converting websites and automated lead-capture funnels for ${industry}.\n\nPricing starts reasonably and is negotiable based on scope.\n\nIf interested, let's discuss! Just reply here or message me on WhatsApp at +91 7780 566 636.${signatureText}`;

  const bodyParagraphs = (hasWeb
    ? [
        `Hi ${name},`,
        `I was looking at <strong>${company}</strong> in ${city} — great local reputation. We build high-speed mobile website upgrades and automated booking &amp; lead-capture funnels specifically for ${industry}.`,
        `Turnaround is fast, and our pricing starts reasonably and is negotiable based on what you need.`,
        `If interested, let's discuss! Just reply to this email or message me directly on <a href="https://wa.me/917780566636" style="color:#111827;font-weight:600;text-decoration:underline;">WhatsApp</a>.`,
      ]
    : [
        `Hi ${name},`,
        `I noticed <strong>${company}</strong> in ${city} has strong reviews on Google Maps, but no dedicated online booking &amp; showcase website yet. We build fast, high-converting websites and automated lead-capture funnels for ${industry}.`,
        `Pricing starts reasonably and is negotiable based on scope.`,
        `If interested, let's discuss! Just reply to this email or message me directly on <a href="https://wa.me/917780566636" style="color:#111827;font-weight:600;text-decoration:underline;">WhatsApp</a>.`,
      ]
  )
    .map(
      (p) =>
        `<p style="margin:0 0 13px 0;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;font-size:14px;line-height:1.6;color:#1f2937;">${p}</p>`
    )
    .join('');

  const signatureHtml = `
    <div style="margin-top:20px;padding-top:14px;border-top:1px solid #e5e7eb;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;">
      <div style="font-size:14px;font-weight:700;color:#111827;">Swaroop</div>
      <div style="font-size:12px;font-weight:600;color:#dc2626;letter-spacing:0.03em;margin-top:2px;">FOUNDER · VALOR DIGITAL</div>
      <div style="font-size:12px;color:#4b5563;margin-top:6px;line-height:1.5;">
        Direct / WhatsApp: <a href="https://wa.me/917780566636" style="color:#111827;text-decoration:none;font-weight:600;">+91 7780 566 636</a><br/>
        Email: <a href="mailto:jsmvalor@gmail.com" style="color:#111827;text-decoration:none;">jsmvalor@gmail.com</a><br/>
        <span style="color:#6b7280;">High-Speed Web Rebuilds · Automated Booking &amp; Lead Funnels</span>
      </div>
    </div>
  `;

  return { subject, bodyText, bodyHtml: `${bodyParagraphs}${signatureHtml}` };
}

export function plainTextToValorHtml(textOrSubject, maybeBody) {
  const raw = maybeBody !== undefined ? maybeBody : textOrSubject;
  const safe = String(raw || '').trim();
  const paragraphs = safe
    .split(/\n\n+/)
    .map(
      (p) =>
        `<p style="margin:0 0 13px 0;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;font-size:14px;line-height:1.6;color:#1f2937;">${p.replace(/\n/g, '<br/>')}</p>`
    )
    .join('');

  return `${paragraphs}
    <div style="margin-top:20px;padding-top:14px;border-top:1px solid #e5e7eb;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;">
      <div style="font-size:14px;font-weight:700;color:#111827;">Swaroop</div>
      <div style="font-size:12px;font-weight:600;color:#dc2626;letter-spacing:0.03em;margin-top:2px;">FOUNDER · VALOR DIGITAL</div>
      <div style="font-size:12px;color:#4b5563;margin-top:6px;line-height:1.5;">
        Direct / WhatsApp: <a href="https://wa.me/917780566636" style="color:#111827;text-decoration:none;font-weight:600;">+91 7780 566 636</a><br/>
        Email: <a href="mailto:jsmvalor@gmail.com" style="color:#111827;text-decoration:none;">jsmvalor@gmail.com</a>
      </div>
    </div>`;
}
