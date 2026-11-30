import { useEffect, useMemo, useRef, useState } from 'react';
import { Bot, CheckCircle2, Mail, MessageCircle, Pause, Play, RefreshCw, ShieldCheck, Target, AlertCircle, Snowflake, X, } from 'lucide-react';
import { useStore } from '../../lib/store';
import { whatsappEngine } from '../../lib/outreach/whatsapp-engine';
import { mailerEngine } from '../../lib/outreach/mailer-engine';
import { runOutreachSequence } from '../../lib/outreach/auto-runner';
export function AutoOutreach() {
    const { leads, updateLead } = useStore();
    const [selectedIds, setSelectedIds] = useState(() => {
        try {
            const raw = sessionStorage.getItem('valor_outreach_selected_ids');
            return raw ? JSON.parse(raw) : [];
        }
        catch {
            return [];
        }
    });
    const [waStatus, setWaStatus] = useState({
        channel: 'whatsapp',
        state: 'disconnected',
        provider: 'baileys-engine',
    });
    const [mailStatus, setMailStatus] = useState({
        channel: 'email',
        state: 'disconnected',
        provider: 'email-service-nodemailer',
    });
    const [useWhatsApp, setUseWhatsApp] = useState(true);
    const [useEmail, setUseEmail] = useState(true);
    const [dryRun, setDryRun] = useState(true);
    const [onlyNewStage, setOnlyNewStage] = useState(true);
    const [delaySeconds, setDelaySeconds] = useState(8);
    const [maxBatch, setMaxBatch] = useState(25);
    const [isRunning, setIsRunning] = useState(false);
    const [progress, setProgress] = useState({ done: 0, total: 0 });
    const [logs, setLogs] = useState([]);
    const abortRef = useRef(null);
    const refreshEngines = async () => {
        const [wa, mail] = await Promise.all([whatsappEngine.getStatus(), mailerEngine.getStatus()]);
        setWaStatus(wa);
        setMailStatus(mail);
    };
    useEffect(() => {
        refreshEngines();
    }, []);
    const stageCounts = useMemo(() => {
        const now = Date.now();
        const staleContacted = leads.filter((l) => l.stage === 'Contacted' &&
            l.lastContactedAt &&
            now - l.lastContactedAt > 24 * 3600 * 1000).length;
        return {
            new: leads.filter((l) => l.stage === 'New').length,
            contacted: leads.filter((l) => l.stage === 'Contacted').length,
            cold: leads.filter((l) => l.stage === 'Cold').length,
            rejected: leads.filter((l) => l.stage === 'Rejected' || l.stage === 'Lost').length,
            won: leads.filter((l) => l.stage === 'Won').length,
            staleContacted,
        };
    }, [leads]);
    const targetLeads = useMemo(() => {
        if (selectedIds.length > 0) {
            const idSet = new Set(selectedIds);
            return leads.filter((l) => idSet.has(l.id));
        }
        return leads.filter((l) => {
            if (l.stage === 'Won' || l.stage === 'Lost' || l.stage === 'Rejected')
                return false;
            if (onlyNewStage && l.stage !== 'New')
                return false;
            const hasPhone = Boolean(l.phone && l.phone.replace(/[^0-9]/g, '').length >= 10);
            const hasEmail = Boolean(l.email && l.email.includes('@'));
            return (useWhatsApp && hasPhone) || (useEmail && hasEmail);
        });
    }, [leads, selectedIds, onlyNewStage, useWhatsApp, useEmail]);
    const wonRevenue = useMemo(() => {
        return leads.filter((l) => l.stage === 'Won').reduce((sum, l) => sum + (l.value || 0), 0);
    }, [leads]);
    const clearSelection = () => {
        sessionStorage.removeItem('valor_outreach_selected_ids');
        setSelectedIds([]);
    };
    const handleSweepColdLeads = async () => {
        const now = Date.now();
        const stale = leads.filter((l) => l.stage === 'Contacted' &&
            l.lastContactedAt &&
            now - l.lastContactedAt > 24 * 3600 * 1000);
        for (const lead of stale) {
            await updateLead(lead.id, { stage: 'Cold' });
        }
    };
    const handleStart = async () => {
        const channels = [];
        if (useWhatsApp)
            channels.push('whatsapp');
        if (useEmail)
            channels.push('email');
        if (channels.length === 0 || targetLeads.length === 0)
            return;
        const controller = new AbortController();
        abortRef.current = controller;
        setIsRunning(true);
        setProgress({ done: 0, total: Math.min(targetLeads.length, maxBatch) });
        setLogs([]);
        try {
            await runOutreachSequence(targetLeads, {
                channels,
                delayMsMin: Math.max(1, delaySeconds) * 1000,
                delayMsMax: Math.max(2, delaySeconds + 4) * 1000,
                dryRun,
                markContactedOnSuccess: true,
                maxLeads: maxBatch,
            }, {
                onLog: (entry) => setLogs((prev) => [entry, ...prev].slice(0, 150)),
                onLeadUpdate: async (lead, updates) => {
                    await updateLead(lead.id, updates);
                },
                onProgress: (done, total) => setProgress({ done, total }),
            }, controller.signal);
        }
        catch (err) {
            if (err?.name !== 'AbortError') {
                console.error('Outreach sequence error:', err);
            }
        }
        finally {
            setIsRunning(false);
            abortRef.current = null;
        }
    };
    const handleStop = () => {
        abortRef.current?.abort();
        setIsRunning(false);
    };
    const handleConnectWhatsApp = async () => {
        const status = await whatsappEngine.connect();
        setWaStatus(status);
    };
    return (<div className="space-y-5 max-w-7xl mx-auto w-full pb-20 md:pb-8">
      {/* Header + $5k Sprint Goal */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs">
        <div>
          <div className="flex items-center gap-2.5">
            <Bot className="w-5 h-5 text-slate-900"/>
            <h1 className="text-xl font-bold tracking-tight text-slate-900">
              US Auto-Outreach Engine
            </h1>
            <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
              $1,500–$2,500 Offer
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Select leads in Pipeline or run automatically on New leads. Stages update live as messages dispatch.
          </p>
        </div>

        <div className="flex items-center gap-3 bg-slate-50 px-4 py-2.5 rounded-xl border border-slate-200">
          <Target className="w-4 h-4 text-emerald-600"/>
          <div>
            <div className="text-[11px] text-slate-500 font-medium">EOW Sprint Goal</div>
            <div className="text-sm font-bold text-slate-900">
              ${wonRevenue.toLocaleString()} / $5,000 USD
            </div>
          </div>
        </div>
      </div>

      {/* Pipeline Status Breakdown (New / Contacted / Cold / Rejected / Won) */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        <div className="bg-white px-4 py-3 rounded-2xl border border-slate-200">
          <div className="text-[11px] text-slate-500 font-medium">New</div>
          <div className="text-lg font-bold text-slate-900">{stageCounts.new}</div>
        </div>
        <div className="bg-white px-4 py-3 rounded-2xl border border-amber-200/80">
          <div className="text-[11px] text-amber-700 font-medium">Contacted</div>
          <div className="text-lg font-bold text-amber-800">{stageCounts.contacted}</div>
        </div>
        <div className="bg-white px-4 py-3 rounded-2xl border border-sky-200/80 flex items-center justify-between">
          <div>
            <div className="text-[11px] text-sky-700 font-medium">Cold</div>
            <div className="text-lg font-bold text-sky-800">{stageCounts.cold}</div>
          </div>
          {stageCounts.staleContacted > 0 && (<button onClick={handleSweepColdLeads} title="Move Contacted leads >24h with no reply to Cold" className="px-2 py-1 rounded-lg bg-sky-50 text-sky-700 border border-sky-200 text-[10px] font-semibold flex items-center gap-1 hover:bg-sky-100">
              <Snowflake className="w-3 h-3"/> Sweep ({stageCounts.staleContacted})
            </button>)}
        </div>
        <div className="bg-white px-4 py-3 rounded-2xl border border-rose-200/80">
          <div className="text-[11px] text-rose-700 font-medium">Rejected / Lost</div>
          <div className="text-lg font-bold text-rose-800">{stageCounts.rejected}</div>
        </div>
        <div className="bg-white px-4 py-3 rounded-2xl border border-emerald-200/80">
          <div className="text-[11px] text-emerald-700 font-medium">Won</div>
          <div className="text-lg font-bold text-emerald-800">{stageCounts.won}</div>
        </div>
      </div>

      {/* Selected from Pipeline Banner */}
      {selectedIds.length > 0 && (<div className="bg-emerald-50 border border-emerald-200 rounded-2xl px-4 py-3 flex items-center justify-between text-xs text-emerald-900">
          <span>
            <strong>{selectedIds.length} leads</strong> selected from Pipeline. Outreach will target only these accounts.
          </span>
          <button onClick={clearSelection} className="px-2.5 py-1 rounded-lg bg-white border border-emerald-200 text-emerald-800 font-semibold flex items-center gap-1 hover:bg-emerald-100">
            <X className="w-3 h-3"/> Clear Selection
          </button>
        </div>)}

      {/* Engine Status Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* WhatsApp Engine */}
        <div className="bg-white p-4 rounded-2xl border border-slate-200 flex items-start justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <MessageCircle className="w-4 h-4 text-emerald-600"/>
              <span className="text-sm font-semibold text-slate-900">WhatsApp Engine</span>
              <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${waStatus.state === 'ready'
            ? 'bg-emerald-50 text-emerald-700'
            : waStatus.state === 'qr_pending'
                ? 'bg-amber-50 text-amber-700'
                : 'bg-slate-100 text-slate-600'}`}>
                {waStatus.state}
              </span>
            </div>
            <p className="text-xs text-slate-500">
              Provider: {waStatus.provider}
              {waStatus.accountLabel ? ` • ${waStatus.accountLabel}` : ''}
            </p>
            {waStatus.lastError && (<p className="text-[11px] text-amber-600 flex items-center gap-1">
                <AlertCircle className="w-3 h-3"/> {waStatus.lastError}
              </p>)}
          </div>

          <div className="flex items-center gap-2">
            {waStatus.qrCodeDataUrl && (<img src={waStatus.qrCodeDataUrl} alt="WhatsApp QR" className="w-16 h-16 rounded-lg border border-slate-200"/>)}
            <button onClick={handleConnectWhatsApp} className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-slate-900 text-white hover:bg-slate-800 transition-colors">
              Refresh QR
            </button>
          </div>
        </div>

        {/* Mailer Engine */}
        <div className="bg-white p-4 rounded-2xl border border-slate-200 flex items-start justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <Mail className="w-4 h-4 text-blue-600"/>
              <span className="text-sm font-semibold text-slate-900">Mailer Engine</span>
              <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${mailStatus.state === 'ready'
            ? 'bg-emerald-50 text-emerald-700'
            : 'bg-slate-100 text-slate-600'}`}>
                {mailStatus.state}
              </span>
            </div>
            <p className="text-xs text-slate-500">
              Provider: {mailStatus.provider}
              {mailStatus.accountLabel ? ` • ${mailStatus.accountLabel}` : ''}
            </p>
            {mailStatus.lastError && (<p className="text-[11px] text-amber-600 flex items-center gap-1">
                <AlertCircle className="w-3 h-3"/> {mailStatus.lastError}
              </p>)}
          </div>

          <button onClick={refreshEngines} className="px-3 py-1.5 rounded-xl text-xs font-medium bg-slate-100 text-slate-700 hover:bg-slate-200 flex items-center gap-1.5 transition-colors">
            <RefreshCw className="w-3.5 h-3.5"/> Refresh
          </button>
        </div>
      </div>

      {/* Sequence Controls */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-4 text-xs">
            <label className="flex items-center gap-2 font-medium text-slate-700 cursor-pointer">
              <input type="checkbox" checked={useWhatsApp} onChange={(e) => setUseWhatsApp(e.target.checked)} className="rounded border-slate-300"/>
              WhatsApp (+1 US)
            </label>
            <label className="flex items-center gap-2 font-medium text-slate-700 cursor-pointer">
              <input type="checkbox" checked={useEmail} onChange={(e) => setUseEmail(e.target.checked)} className="rounded border-slate-300"/>
              Cold Email
            </label>
            {selectedIds.length === 0 && (<label className="flex items-center gap-2 font-medium text-slate-700 cursor-pointer">
                <input type="checkbox" checked={onlyNewStage} onChange={(e) => setOnlyNewStage(e.target.checked)} className="rounded border-slate-300"/>
                Only "New" Leads
              </label>)}
            <label className="flex items-center gap-2 font-medium text-amber-700 cursor-pointer">
              <input type="checkbox" checked={dryRun} onChange={(e) => setDryRun(e.target.checked)} className="rounded border-amber-300"/>
              <ShieldCheck className="w-3.5 h-3.5"/> Dry-Run Mode
            </label>
          </div>

          <div className="flex items-center gap-3 text-xs">
            <label className="flex items-center gap-1.5 text-slate-600">
              Delay (s):
              <input type="number" min={1} max={120} value={delaySeconds} onChange={(e) => setDelaySeconds(Number(e.target.value) || 5)} className="w-14 px-2 py-1 border border-slate-200 rounded-lg text-slate-900"/>
            </label>
            <label className="flex items-center gap-1.5 text-slate-600">
              Batch:
              <input type="number" min={1} max={200} value={maxBatch} onChange={(e) => setMaxBatch(Number(e.target.value) || 25)} className="w-16 px-2 py-1 border border-slate-200 rounded-lg text-slate-900"/>
            </label>

            {isRunning ? (<button onClick={handleStop} className="px-4 py-2 rounded-xl bg-rose-600 text-white font-semibold flex items-center gap-1.5 hover:bg-rose-700">
                <Pause className="w-3.5 h-3.5"/> Stop ({progress.done}/{progress.total})
              </button>) : (<button onClick={handleStart} disabled={targetLeads.length === 0} className="px-4 py-2 rounded-xl bg-slate-900 text-white font-semibold flex items-center gap-1.5 hover:bg-slate-800 disabled:opacity-40">
                <Play className="w-3.5 h-3.5"/> Launch ({Math.min(targetLeads.length, maxBatch)} leads)
              </button>)}
          </div>
        </div>

        {/* Live Dispatch Log */}
        <div className="border border-slate-200 rounded-xl bg-slate-50 p-3 max-h-80 overflow-y-auto space-y-1.5">
          {logs.length === 0 ? (<div className="text-xs text-slate-400 py-8 text-center">
              {targetLeads.length} actionable leads ready in queue. Toggle Dry-Run off when your engines are connected.
            </div>) : (logs.map((log) => (<div key={log.id} className="flex items-center justify-between text-xs bg-white px-3 py-2 rounded-lg border border-slate-100">
                <div className="flex items-center gap-2 min-w-0">
                  <CheckCircle2 className={`w-3.5 h-3.5 shrink-0 ${log.status === 'sent'
                ? 'text-emerald-600'
                : log.status === 'dry-run'
                    ? 'text-blue-600'
                    : log.status === 'skipped'
                        ? 'text-slate-400'
                        : 'text-rose-600'}`}/>
                  <span className="font-semibold text-slate-900 truncate">{log.company}</span>
                  <span className="uppercase text-[10px] font-bold px-1.5 py-0.5 rounded bg-slate-100 text-slate-600">
                    {log.channel}
                  </span>
                  <span className="text-slate-500 truncate">{log.recipient}</span>
                </div>
                <span className="text-slate-600 text-[11px] shrink-0 ml-2">{log.detail}</span>
              </div>)))}
        </div>
      </div>
    </div>);
}
