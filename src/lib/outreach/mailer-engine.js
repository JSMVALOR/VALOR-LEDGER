/**
 * Wired to src/lib/outreach/email-service/server.js (Express + Nodemailer @ port 3001)
 * Also supports VALOR MAILER Next.js endpoint (http://localhost:3000/api/send).
 */
const DEFAULT_MAILER_BASE =
  (typeof import.meta !== 'undefined' && import.meta.env?.VITE_MAILER_ENGINE_URL) ||
  (typeof import.meta !== 'undefined' && import.meta.env?.PROD ? '' : 'http://localhost:3002');

export function getMailerConfig() {
  const baseUrl =
    (typeof localStorage !== 'undefined' && localStorage.getItem('valor_mailer_url')) ||
    DEFAULT_MAILER_BASE;
  const apiKey =
    (typeof localStorage !== 'undefined' && localStorage.getItem('valor_mailer_api_key')) ||
    (typeof import.meta !== 'undefined' && import.meta.env?.VITE_EMAIL_SERVICE_API_KEY) ||
    '';
  return { baseUrl: baseUrl.replace(/\/+$/, ''), apiKey };
}

let rotationCounter = 0;

export const mailerEngine = {
  async getStatus() {
    const { baseUrl } = getMailerConfig();
    const isNextMailer = baseUrl.includes(':3000') || baseUrl.endsWith('/api/send');

    try {
      const healthUrl = isNextMailer
        ? baseUrl.endsWith('/api/send')
          ? baseUrl
          : `${baseUrl}/api/send`
        : `${baseUrl}/api/email-health`;
      const res = await fetch(healthUrl, { method: 'GET' });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();

      if (isNextMailer) {
        const firstEmail = data.accounts?.[0]?.email;
        return {
          channel: 'email',
          state: data.ready ? 'ready' : 'disconnected',
          provider: 'valor-mailer-smtp',
          accountLabel: data.accounts?.length
            ? `${data.accounts.length} sender(s) (${firstEmail})`
            : 'Configured',
        };
      }

      return {
        channel: 'email',
        state: data.ok !== false ? 'ready' : 'disconnected',
        provider: 'email-service-nodemailer',
        accountLabel: data.email || data.sender || `Listening on ${baseUrl}`,
      };
    } catch (err) {
      return {
        channel: 'email',
        state: 'disconnected',
        provider: isNextMailer ? 'valor-mailer-smtp' : 'email-service-nodemailer',
        lastError: err?.message || `Unreachable at ${baseUrl}`,
      };
    }
  },

  async sendEmail(payload) {
    const timestamp = new Date().toISOString();
    const { baseUrl, apiKey } = getMailerConfig();
    const isNextMailer = baseUrl.includes(':3000') || baseUrl.endsWith('/api/send');
    const accountIndex = rotationCounter++;

    try {
      const headers = { 'Content-Type': 'application/json' };
      if (apiKey) headers['x-api-key'] = apiKey;

      const endpoint = isNextMailer
        ? baseUrl.endsWith('/api/send')
          ? baseUrl
          : `${baseUrl}/api/send`
        : `${baseUrl}/api/send-email`;

      const body = isNextMailer
        ? {
            fromEmail: payload.fromEmail || 'auto',
            fromName: payload.fromName || 'Swaroop | VALOR Digital',
            to: payload.to,
            subject: payload.subject,
            bodyText: payload.bodyText,
            bodyHtml: payload.bodyHtml,
            accountIndex,
          }
        : {
            to_email: payload.to,
            subject: payload.subject,
            message_body: payload.bodyHtml || payload.bodyText,
            recipient_mode: 'to',
          };

      const res = await fetch(endpoint, {
        method: 'POST',
        headers,
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok || data.error) {
        return {
          success: false,
          channel: 'email',
          leadId: payload.leadId,
          recipient: payload.to,
          provider: isNextMailer ? 'valor-mailer-smtp' : 'email-service-nodemailer',
          error: data.error || `HTTP ${res.status}`,
          timestamp,
        };
      }
      return {
        success: true,
        channel: 'email',
        leadId: payload.leadId,
        recipient: payload.to,
        provider: data.provider || (isNextMailer ? 'valor-mailer-smtp' : 'email-service-nodemailer'),
        messageId: data.messageId || 'sent',
        timestamp,
      };
    } catch (err) {
      return {
        success: false,
        channel: 'email',
        leadId: payload.leadId,
        recipient: payload.to,
        provider: isNextMailer ? 'valor-mailer-smtp' : 'email-service-nodemailer',
        error: err?.message || `Mailer unreachable at ${baseUrl}`,
        timestamp,
      };
    }
  },
};
