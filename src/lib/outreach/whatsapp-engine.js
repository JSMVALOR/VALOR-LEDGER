/**
 * Wired to src/lib/outreach/whatsapp-engine/server.js (Baileys @ port 3005)
 */
const DEFAULT_WA_BASE =
  (typeof import.meta !== 'undefined' && import.meta.env?.VITE_WHATSAPP_ENGINE_URL) ||
  (typeof import.meta !== 'undefined' && import.meta.env?.PROD
    ? 'https://valor-ledger.onrender.com'
    : 'http://localhost:3006');

export function getWaConfig() {
  const baseUrl =
    (typeof localStorage !== 'undefined' && localStorage.getItem('valor_wa_url')) ||
    DEFAULT_WA_BASE;
  const apiKey =
    (typeof localStorage !== 'undefined' && localStorage.getItem('valor_wa_api_key')) ||
    (typeof import.meta !== 'undefined' && import.meta.env?.VITE_WA_API_KEY) ||
    '';
  return { baseUrl: baseUrl.replace(/\/+$/, ''), apiKey };
}

function authHeaders(apiKey) {
  const headers = { 'Content-Type': 'application/json' };
  if (apiKey) headers['x-api-key'] = apiKey;
  return headers;
}

export const whatsappEngine = {
  async getStatus() {
    const { baseUrl, apiKey } = getWaConfig();
    try {
      const healthRes = await fetch(`${baseUrl}/api/whatsapp/health`);
      if (!healthRes.ok) throw new Error(`HTTP ${healthRes.status}`);
      const health = await healthRes.json();

      let qrCodeDataUrl;
      try {
        const statusRes = await fetch(`${baseUrl}/api/whatsapp/status`, {
          headers: authHeaders(apiKey),
        });
        if (statusRes.ok) {
          const statusData = await statusRes.json();
          if (statusData.qr) qrCodeDataUrl = statusData.qr;
        }
      } catch {
        // ignore if auth required without key
      }

      const rawStatus = String(health.status || '').toLowerCase();
      const state =
        rawStatus === 'connected' || rawStatus === 'open' || rawStatus === 'ready'
          ? 'ready'
          : qrCodeDataUrl || rawStatus.includes('qr')
            ? 'qr_pending'
            : 'disconnected';

      return {
        channel: 'whatsapp',
        state,
        provider: `baileys-v${health.version || '2'}`,
        accountLabel: health.queue
          ? `Queue: ${health.queue.pending ?? 0} pending`
          : `Status: ${health.status || 'unknown'}`,
        qrCodeDataUrl,
      };
    } catch (err) {
      return {
        channel: 'whatsapp',
        state: 'disconnected',
        provider: 'baileys-engine',
        lastError: err?.message || `Unreachable at ${baseUrl}`,
      };
    }
  },

  async connect() {
    return this.getStatus();
  },

  async disconnect() {
    const { baseUrl, apiKey } = getWaConfig();
    try {
      await fetch(`${baseUrl}/api/whatsapp/logout`, {
        method: 'POST',
        headers: authHeaders(apiKey),
      });
    } catch {
      // ignore when offline
    }
  },

  async sendMessage(payload) {
    const timestamp = new Date().toISOString();
    const { baseUrl, apiKey } = getWaConfig();

    try {
      const res = await fetch(`${baseUrl}/api/whatsapp/send`, {
        method: 'POST',
        headers: authHeaders(apiKey),
        body: JSON.stringify({
          to_phone: payload.to,
          message: payload.body,
          dedupe_key: `${payload.leadId}_${new Date().toISOString().slice(0, 10)}`,
          media_url: payload.mediaUrl,
        }),
      });
      const data = await res.json();
      if (!res.ok || data.error) {
        return {
          success: false,
          channel: 'whatsapp',
          leadId: payload.leadId,
          recipient: payload.to,
          provider: 'baileys-engine',
          error: data.error || `HTTP ${res.status}`,
          timestamp,
        };
      }
      return {
        success: true,
        channel: 'whatsapp',
        leadId: payload.leadId,
        recipient: payload.to,
        provider: 'baileys-engine',
        messageId: data.queued ? 'queued' : data.messageId,
        timestamp,
      };
    } catch (err) {
      return {
        success: false,
        channel: 'whatsapp',
        leadId: payload.leadId,
        recipient: payload.to,
        provider: 'baileys-engine',
        error: err?.message || `WhatsApp engine unreachable at ${baseUrl}`,
        timestamp,
      };
    }
  },
};
