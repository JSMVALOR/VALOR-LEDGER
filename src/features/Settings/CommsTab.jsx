import { useState } from 'react';
import { Mail, MessageCircle, Save, Send, CheckCircle2, AlertCircle, Key, Link as LinkIcon, } from 'lucide-react';
import { getWaConfig, whatsappEngine } from '../../lib/outreach/whatsapp-engine';
import { getMailerConfig, mailerEngine } from '../../lib/outreach/mailer-engine';
import { normalizePhoneToE164 } from '../../lib/outreach/us-templates';
import { AutoOutreach } from '../Outreach/AutoOutreach';
export function CommsTab() {
    const initialWa = getWaConfig();
    const initialMail = getMailerConfig();
    const [waUrl, setWaUrl] = useState(initialWa.baseUrl);
    const [waKey, setWaKey] = useState(initialWa.apiKey);
    const [mailUrl, setMailUrl] = useState(initialMail.baseUrl);
    const [mailKey, setMailKey] = useState(initialMail.apiKey);
    const [savedMsg, setSavedMsg] = useState('');
    // Quick test dispatch
    const [testPhone, setTestPhone] = useState('');
    const [testEmail, setTestEmail] = useState('');
    const [testResult, setTestResult] = useState(null);
    const [isTesting, setIsTesting] = useState(false);
    const handleSaveConfig = () => {
        localStorage.setItem('valor_wa_url', waUrl.trim());
        localStorage.setItem('valor_wa_api_key', waKey.trim());
        localStorage.setItem('valor_mailer_url', mailUrl.trim());
        localStorage.setItem('valor_mailer_api_key', mailKey.trim());
        setSavedMsg('Comms engine endpoints & keys saved.');
        setTimeout(() => setSavedMsg(''), 3000);
    };
    const handleTestWa = async () => {
        if (!testPhone.trim())
            return;
        setIsTesting(true);
        setTestResult(null);
        const e164 = normalizePhoneToE164(testPhone, '1');
        const res = await whatsappEngine.sendMessage({
            leadId: 'admin-test',
            to: e164,
            body: 'Test message from VALOR LEDGER Comms Engine.',
        });
        setTestResult({
            ok: res.success,
            text: res.success
                ? `WhatsApp queued/sent to ${res.recipient} (${res.provider})`
                : `WhatsApp failed: ${res.error}`,
        });
        setIsTesting(false);
    };
    const handleTestMail = async () => {
        if (!testEmail.trim())
            return;
        setIsTesting(true);
        setTestResult(null);
        const res = await mailerEngine.sendEmail({
            leadId: 'admin-test',
            to: testEmail.trim(),
            subject: 'VALOR LEDGER Comms Test',
            bodyText: 'Test email from VALOR LEDGER Mail Engine.',
        });
        setTestResult({
            ok: res.success,
            text: res.success
                ? `Email sent to ${res.recipient} (${res.provider})`
                : `Email failed: ${res.error}`,
        });
        setIsTesting(false);
    };
    return (<div className="space-y-6">
      {/* Engine Endpoint & API Key Configuration */}
      <div className="bg-white/95 backdrop-blur-xl border border-slate-200/90 rounded-3xl p-6 shadow-xs space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-editorial text-lg font-bold text-[#1D1611]">
              Comms Engine Configuration
            </h2>
            <p className="text-xs text-[#5C4E40]">
              Wired to your Baileys WhatsApp Engine (<code>:3005</code>) &amp; Nodemailer Email Service (<code>:3001</code> / MAILER <code>:3000</code>).
            </p>
          </div>
          <button onClick={handleSaveConfig} className="px-4 py-2 rounded-xl bg-[#1D1611] text-white text-xs font-bold flex items-center gap-1.5 hover:bg-slate-800 transition-colors self-start">
            <Save className="w-3.5 h-3.5"/> Save Settings
          </button>
        </div>

        {savedMsg && (<div className="px-3.5 py-2 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-medium flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4"/> {savedMsg}
          </div>)}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* WhatsApp Config */}
          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-3">
            <div className="flex items-center gap-2 text-xs font-bold text-slate-900">
              <MessageCircle className="w-4 h-4 text-emerald-600"/>
              <span>WhatsApp Engine (Baileys)</span>
            </div>
            <div className="space-y-2">
              <label className="block text-[11px] font-semibold text-slate-600">
                <span className="flex items-center gap-1 mb-1">
                  <LinkIcon className="w-3 h-3"/> Engine URL
                </span>
                <input type="text" value={waUrl} onChange={(e) => setWaUrl(e.target.value)} placeholder="http://localhost:3005" className="w-full px-3 py-1.5 rounded-xl bg-white border border-slate-200 text-xs text-slate-900"/>
              </label>
              <label className="block text-[11px] font-semibold text-slate-600">
                <span className="flex items-center gap-1 mb-1">
                  <Key className="w-3 h-3"/> WA_API_KEY (x-api-key)
                </span>
                <input type="password" value={waKey} onChange={(e) => setWaKey(e.target.value)} placeholder="Optional if WA_REQUIRE_AUTH=false" className="w-full px-3 py-1.5 rounded-xl bg-white border border-slate-200 text-xs text-slate-900"/>
              </label>
              <div className="flex items-center gap-2 pt-1">
                <input type="text" value={testPhone} onChange={(e) => setTestPhone(e.target.value)} placeholder="Test +1 phone..." className="flex-1 px-3 py-1.5 rounded-xl bg-white border border-slate-200 text-xs text-slate-900"/>
                <button onClick={handleTestWa} disabled={isTesting || !testPhone.trim()} className="px-3 py-1.5 rounded-xl bg-emerald-600 text-white text-xs font-semibold flex items-center gap-1 hover:bg-emerald-700 disabled:opacity-40">
                  <Send className="w-3 h-3"/> Test
                </button>
              </div>
            </div>
          </div>

          {/* Mailer Config */}
          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-3">
            <div className="flex items-center gap-2 text-xs font-bold text-slate-900">
              <Mail className="w-4 h-4 text-blue-600"/>
              <span>Mail Engine (Email Service / MAILER)</span>
            </div>
            <div className="space-y-2">
              <label className="block text-[11px] font-semibold text-slate-600">
                <span className="flex items-center gap-1 mb-1">
                  <LinkIcon className="w-3 h-3"/> Engine URL (:3001 or :3000/api/send)
                </span>
                <input type="text" value={mailUrl} onChange={(e) => setMailUrl(e.target.value)} placeholder="http://localhost:3001" className="w-full px-3 py-1.5 rounded-xl bg-white border border-slate-200 text-xs text-slate-900"/>
              </label>
              <label className="block text-[11px] font-semibold text-slate-600">
                <span className="flex items-center gap-1 mb-1">
                  <Key className="w-3 h-3"/> EMAIL_SERVICE_API_KEY (x-api-key)
                </span>
                <input type="password" value={mailKey} onChange={(e) => setMailKey(e.target.value)} placeholder="Optional for MAILER :3000" className="w-full px-3 py-1.5 rounded-xl bg-white border border-slate-200 text-xs text-slate-900"/>
              </label>
              <div className="flex items-center gap-2 pt-1">
                <input type="email" value={testEmail} onChange={(e) => setTestEmail(e.target.value)} placeholder="Test email address..." className="flex-1 px-3 py-1.5 rounded-xl bg-white border border-slate-200 text-xs text-slate-900"/>
                <button onClick={handleTestMail} disabled={isTesting || !testEmail.trim()} className="px-3 py-1.5 rounded-xl bg-blue-600 text-white text-xs font-semibold flex items-center gap-1 hover:bg-blue-700 disabled:opacity-40">
                  <Send className="w-3 h-3"/> Test
                </button>
              </div>
            </div>
          </div>
        </div>

        {testResult && (<div className={`px-3.5 py-2 rounded-xl border text-xs font-medium flex items-center gap-2 ${testResult.ok
                ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                : 'bg-rose-50 border-rose-200 text-rose-700'}`}>
            {testResult.ok ? (<CheckCircle2 className="w-4 h-4 shrink-0"/>) : (<AlertCircle className="w-4 h-4 shrink-0"/>)}
            <span>{testResult.text}</span>
          </div>)}
      </div>

      {/* Embedded Auto-Outreach Runner & Live Status */}
      <AutoOutreach />
    </div>);
}
