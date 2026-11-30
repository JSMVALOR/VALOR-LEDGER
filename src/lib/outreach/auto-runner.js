import { mailerEngine } from './mailer-engine.js';
import { whatsappEngine } from './whatsapp-engine.js';
import { buildUsEmailPitch, buildUsWhatsAppMessage, normalizePhoneToE164 } from './us-templates.js';

function sleep(ms, signal) {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(new DOMException('Aborted', 'AbortError'));
      return;
    }
    const timer = setTimeout(resolve, ms);
    signal?.addEventListener(
      'abort',
      () => {
        clearTimeout(timer);
        reject(new DOMException('Aborted', 'AbortError'));
      },
      { once: true }
    );
  });
}

function randomDelay(min, max) {
  if (max <= min) return min;
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

export async function runOutreachSequence(leads, config, callbacks, signal) {
  const queue = config.maxLeads ? leads.slice(0, config.maxLeads) : leads;
  const total = queue.length;

  for (let i = 0; i < queue.length; i++) {
    if (signal?.aborted) break;
    const lead = queue[i];
    let anySuccess = false;
    let attempted = 0;

    if (config.channels.includes('whatsapp')) {
      const e164 = normalizePhoneToE164(lead.phone || '', '1');
      if (!e164 || e164.length < 10) {
        callbacks.onLog({
          id: `${lead.id}-wa-${Date.now()}`,
          leadId: lead.id,
          company: lead.company,
          channel: 'whatsapp',
          recipient: lead.phone || 'missing',
          status: 'skipped',
          detail: 'No valid phone number',
          timestamp: new Date().toISOString(),
        });
      } else if (config.dryRun) {
        attempted++;
        callbacks.onLog({
          id: `${lead.id}-wa-${Date.now()}`,
          leadId: lead.id,
          company: lead.company,
          channel: 'whatsapp',
          recipient: e164,
          status: 'dry-run',
          detail: 'Simulated WhatsApp dispatch (dry-run)',
          timestamp: new Date().toISOString(),
        });
        anySuccess = true;
      } else {
        attempted++;
        const res = await whatsappEngine.sendMessage({
          leadId: lead.id,
          to: e164,
          body: buildUsWhatsAppMessage(lead),
        });
        if (res.success) anySuccess = true;
        callbacks.onLog({
          id: `${lead.id}-wa-${Date.now()}`,
          leadId: lead.id,
          company: lead.company,
          channel: 'whatsapp',
          recipient: e164,
          status: res.success ? 'sent' : 'failed',
          detail: res.success ? `Sent via ${res.provider}` : res.error || 'Failed',
          timestamp: res.timestamp,
        });
      }
    }

    if (signal?.aborted) break;

    if (config.channels.includes('email')) {
      const email = (lead.email || '').trim();
      if (!email || !email.includes('@')) {
        callbacks.onLog({
          id: `${lead.id}-mail-${Date.now()}`,
          leadId: lead.id,
          company: lead.company,
          channel: 'email',
          recipient: email || 'missing',
          status: 'skipped',
          detail: 'No valid email address',
          timestamp: new Date().toISOString(),
        });
      } else {
        const pitch = buildUsEmailPitch(lead);
        if (config.dryRun) {
          attempted++;
          callbacks.onLog({
            id: `${lead.id}-mail-${Date.now()}`,
            leadId: lead.id,
            company: lead.company,
            channel: 'email',
            recipient: email,
            status: 'dry-run',
            detail: `Simulated email: "${pitch.subject}"`,
            timestamp: new Date().toISOString(),
          });
          anySuccess = true;
        } else {
          attempted++;
          const res = await mailerEngine.sendEmail({
            leadId: lead.id,
            to: email,
            subject: pitch.subject,
            bodyText: pitch.bodyText,
            bodyHtml: pitch.bodyHtml,
          });
          if (res.success) anySuccess = true;
          callbacks.onLog({
            id: `${lead.id}-mail-${Date.now()}`,
            leadId: lead.id,
            company: lead.company,
            channel: 'email',
            recipient: email,
            status: res.success ? 'sent' : 'failed',
            detail: res.success ? `Sent via ${res.provider}` : res.error || 'Failed',
            timestamp: res.timestamp,
          });
        }
      }
    }

    if (anySuccess && !config.dryRun && config.markContactedOnSuccess && callbacks.onLeadUpdate) {
      await callbacks.onLeadUpdate(lead, {
        stage: lead.stage === 'New' ? 'Contacted' : lead.stage,
        lastContactedAt: Date.now(),
      });
    } else if (!anySuccess && attempted > 0 && !config.dryRun && callbacks.onLeadUpdate) {
      await callbacks.onLeadUpdate(lead, {
        stage: 'Cold',
        notes: `${lead.notes ? lead.notes + '\n' : ''}[Auto-Outreach] Delivery failed on all channels (${new Date().toLocaleDateString()}).`,
      });
    }

    callbacks.onProgress?.(i + 1, total);

    if (i < queue.length - 1) {
      await sleep(randomDelay(config.delayMsMin, config.delayMsMax), signal);
    }
  }
}
