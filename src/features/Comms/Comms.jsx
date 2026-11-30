import { useState, useEffect, useMemo, useRef } from 'react';
import { MessageCircle, Mail, Send, QrCode, RefreshCw, Trash2, CheckCircle2, AlertCircle, Search, Users, Sparkles, LogOut, Play, Plus, Radio, Clock, RotateCcw, } from 'lucide-react';
import { useSearchParams, Link } from 'react-router-dom';
import { useStore } from '../../lib/store';
import { supabase } from '../../lib/supabase';
import { buildUsWhatsAppMessage, buildUsEmailPitch, normalizePhoneToE164, plainTextToValorHtml, } from '../../lib/outreach/us-templates';
const WA_ENGINE_URL = import.meta.env.VITE_WHATSAPP_ENGINE_URL ||
    (import.meta.env.PROD ? 'https://valor-ledger.onrender.com' : 'http://localhost:3006');
const EMAIL_ENGINE_URL = import.meta.env.VITE_MAILER_ENGINE_URL ||
    import.meta.env.VITE_EMAIL_ENGINE_URL ||
    (import.meta.env.PROD ? '' : 'http://localhost:3002');
const WA_API_KEY = import.meta.env.VITE_WA_API_KEY || (typeof localStorage !== 'undefined' && localStorage.getItem('valor_wa_api_key')) || '';
const EMAIL_API_KEY = import.meta.env.VITE_EMAIL_SERVICE_API_KEY || (typeof localStorage !== 'undefined' && localStorage.getItem('valor_mailer_api_key')) || '';
const waHeaders = (extra = {}) => ({
    ...extra,
    ...(WA_API_KEY ? { 'x-api-key': WA_API_KEY } : {}),
});
const mailHeaders = (extra = {}) => ({
    ...extra,
    ...(EMAIL_API_KEY ? { 'x-api-key': EMAIL_API_KEY } : {}),
});
const LOCAL_CHAT_STORAGE_KEY = 'valor_comms_client_messages_v1';
const PRESET_TEMPLATES = [
    {
        id: 'initial_pitch',
        name: 'Initial Pitch (No Website / Redesign)',
        buildWa: (lead) => buildUsWhatsAppMessage(lead),
        buildEmail: (lead) => buildUsEmailPitch(lead),
    },
    {
        id: 'follow_up',
        name: '48h Follow-Up',
        buildWa: (lead) => `Hi ${lead.contactPerson?.split(' ')[0] || 'there'}, following up on ${lead.company} — pricing is reasonable and negotiable. If interested, let's discuss!`,
        buildEmail: (lead) => {
            const subject = `Quick follow-up — ${lead.company}`;
            const bodyText = `Hi ${lead.contactPerson?.split(' ')[0] || 'Team'},\n\nJust floating this back to the top of your inbox. Our pricing starts reasonably and is completely negotiable — if interested, let's discuss!\n\nBest,\nSwaroop\nVALOR Digital\n+91 7780 566 636`;
            return {
                subject,
                bodyText,
                bodyHtml: plainTextToValorHtml(subject, bodyText),
            };
        },
    },
    {
        id: 'meeting_confirm',
        name: 'Demo / Call Confirmation',
        buildWa: (lead) => `Hi ${lead.contactPerson?.split(' ')[0] || 'there'}, confirming our quick 15-min walkthrough for ${lead.company}. Let me know if you prefer a different slot!`,
        buildEmail: (lead) => {
            const subject = `Confirming our walkthrough for ${lead.company}`;
            const bodyText = `Hi ${lead.contactPerson?.split(' ')[0] || 'Team'},\n\nLooking forward to our quick walkthrough for ${lead.company}. Let me know if you need to reschedule.\n\nBest,\nVALOR Digital`;
            return {
                subject,
                bodyText,
                bodyHtml: plainTextToValorHtml(subject, bodyText),
            };
        },
    },
];
function phoneTail(raw) {
    const digits = String(raw || '').replace(/[^0-9]/g, '');
    return digits.length >= 10 ? digits.slice(-10) : digits;
}
export function Comms() {
    const { leads, allLeads, recordCommsOutreach, isSuperadmin } = useStore();
    const [searchParams] = useSearchParams();
    const pool = isSuperadmin && allLeads.length > 0 ? allLeads : leads;
    const [activeTab, setActiveTab] = useState('chat');
    // Engine Status
    const [waStatus, setWaStatus] = useState('LOADING');
    const [waQr, setWaQr] = useState(null);
    const [waError, setWaError] = useState(null);
    const [emailHealth, setEmailHealth] = useState({
        online: false,
        configured: false,
    });
    // Client-Only Chat State
    const [messages, setMessages] = useState(() => {
        try {
            const raw = localStorage.getItem(LOCAL_CHAT_STORAGE_KEY);
            return raw ? JSON.parse(raw) : [];
        }
        catch {
            return [];
        }
    });
    const [selectedLeadId, setSelectedLeadId] = useState(null);
    const [chatSearch, setChatSearch] = useState('');
    const [chatChannel, setChatChannel] = useState('whatsapp');
    const [chatSubject, setChatSubject] = useState('');
    const [chatInput, setChatInput] = useState('');
    const [isSendingChat, setIsSendingChat] = useState(false);
    const [showNewChatPicker, setShowNewChatPicker] = useState(false);
    const chatEndRef = useRef(null);
    // Deep-link from Pipeline (/comms?leadId=...)
    useEffect(() => {
        const paramLeadId = searchParams.get('leadId');
        if (paramLeadId) {
            setSelectedLeadId(paramLeadId);
            setActiveTab('chat');
        }
    }, [searchParams]);
    // Broadcast & Templates State
    const [broadcastFilter, setBroadcastFilter] = useState('new');
    const [broadcastChannel, setBroadcastChannel] = useState('whatsapp');
    const [selectedLeadIds, setSelectedLeadIds] = useState([]);
    const [selectedTemplateId, setSelectedTemplateId] = useState('initial_pitch');
    const [customSubject, setCustomSubject] = useState('Quick concept for {company}');
    const [customMessage, setCustomMessage] = useState('');
    const [isBroadcasting, setIsBroadcasting] = useState(false);
    const [broadcastNotice, setBroadcastNotice] = useState(null);
    // Queues State
    const [queueChannel, setQueueChannel] = useState('whatsapp');
    const [waQueue, setWaQueue] = useState([]);
    const [emailQueue, setEmailQueue] = useState([]);
    const [loadingQueues, setLoadingQueues] = useState(false);
    // Persist local client messages
    useEffect(() => {
        try {
            localStorage.setItem(LOCAL_CHAT_STORAGE_KEY, JSON.stringify(messages.slice(-500)));
        }
        catch {
            // ignore storage quota
        }
    }, [messages]);
    // Fetch Engine Statuses + Client Chats
    const fetchEngineStatus = async () => {
        try {
            const res = await fetch(`${WA_ENGINE_URL}/api/whatsapp/status`, {
                headers: waHeaders(),
            });
            if (res.ok) {
                const data = await res.json();
                setWaStatus(data.status || 'DISCONNECTED');
                setWaQr(data.qr || null);
                setWaError(null);
            }
            else {
                setWaStatus('DISCONNECTED');
                setWaError(`WhatsApp auth/status error (HTTP ${res.status})`);
            }
        }
        catch {
            setWaStatus('DISCONNECTED');
            setWaError(`WhatsApp engine offline (${WA_ENGINE_URL})`);
        }
        try {
            const res = await fetch(`${EMAIL_ENGINE_URL}/api/email-health`, {
                headers: mailHeaders(),
            });
            if (res.ok) {
                const data = await res.json();
                setEmailHealth({
                    online: Boolean(data.ok),
                    configured: Boolean(data.providers?.gmail?.configured),
                });
            }
            else {
                setEmailHealth({ online: false, configured: false });
            }
        }
        catch {
            setEmailHealth({ online: false, configured: false });
        }
    };
    const fetchClientChats = async () => {
        try {
            const res = await fetch(`${WA_ENGINE_URL}/api/whatsapp/client-chats`, {
                headers: waHeaders(),
            });
            if (res.ok) {
                const data = await res.json();
                if (Array.isArray(data.messages) && data.messages.length > 0) {
                    setMessages(prev => {
                        const byId = new Map();
                        prev.forEach(m => byId.set(m.id, m));
                        data.messages.forEach((m) => byId.set(m.id, m));
                        return Array.from(byId.values()).sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime());
                    });
                }
            }
        }
        catch {
            // engine offline; local state still works
        }
    };
    const fetchQueues = async () => {
        if (!supabase)
            return;
        setLoadingQueues(true);
        try {
            const [waRes, emRes] = await Promise.all([
                supabase.from('whatsapp_queue').select('*').order('created_at', { ascending: false }).limit(80),
                supabase.from('email_queue').select('*').order('created_at', { ascending: false }).limit(80),
            ]);
            if (!waRes.error && waRes.data)
                setWaQueue(waRes.data);
            if (!emRes.error && emRes.data)
                setEmailQueue(emRes.data);
        }
        catch {
            // tables may not exist yet
        }
        finally {
            setLoadingQueues(false);
        }
    };
    useEffect(() => {
        fetchEngineStatus();
        fetchClientChats();
        fetchQueues();
        const timer = setInterval(() => {
            fetchEngineStatus();
            fetchClientChats();
        }, 8000);
        return () => clearInterval(timer);
    }, []);
    // STRICT CLIENT-ONLY FILTER:
    // Only leads contacted via Comms/Outreach/Pipeline (stage !== 'New' or lastContactedAt or has messages)
    const contactedClients = useMemo(() => {
        const phonesWithMsgs = new Set(messages.map(m => phoneTail(m.phone)).filter(Boolean));
        const leadIdsWithMsgs = new Set(messages.map(m => m.lead_id).filter(Boolean));
        return pool.filter(l => {
            const tail = phoneTail(l.phone);
            const hasMsg = leadIdsWithMsgs.has(l.id) || (tail && phonesWithMsgs.has(tail));
            const wasContacted = l.stage !== 'New' || Boolean(l.lastContactedAt);
            return hasMsg || wasContacted;
        });
    }, [pool, messages]);
    const filteredClients = useMemo(() => {
        const q = chatSearch.toLowerCase().trim();
        const list = contactedClients.filter(l => !q ||
            l.company.toLowerCase().includes(q) ||
            (l.contactPerson || '').toLowerCase().includes(q) ||
            (l.phone || '').includes(q));
        return list.sort((a, b) => (b.lastContactedAt || 0) - (a.lastContactedAt || 0));
    }, [contactedClients, chatSearch]);
    const activeClient = useMemo(() => pool.find(l => l.id === selectedLeadId) || filteredClients[0] || null, [pool, selectedLeadId, filteredClients]);
    const activeThread = useMemo(() => {
        if (!activeClient)
            return [];
        const tail = phoneTail(activeClient.phone);
        return messages.filter(m => m.lead_id === activeClient.id || (tail && phoneTail(m.phone) === tail));
    }, [activeClient, messages]);
    useEffect(() => {
        chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [activeThread.length, activeClient?.id]);
    // Send 1-on-1 client message
    const handleSendClientMessage = async (e) => {
        if (e)
            e.preventDefault();
        if (!activeClient || !chatInput.trim())
            return;
        setIsSendingChat(true);
        const body = chatInput.trim();
        const tail = phoneTail(activeClient.phone);
        try {
            if (chatChannel === 'whatsapp') {
                const toPhone = normalizePhoneToE164(activeClient.phone, '1') || activeClient.phone;
                try {
                    await fetch(`${WA_ENGINE_URL}/api/whatsapp/client-chats/send`, {
                        method: 'POST',
                        headers: waHeaders({ 'Content-Type': 'application/json' }),
                        body: JSON.stringify({
                            to_phone: toPhone,
                            message: body,
                            lead_id: activeClient.id,
                            recipient_name: activeClient.company,
                        }),
                    });
                }
                catch {
                    // Fallback: queue in Supabase if local engine is offline
                    if (supabase) {
                        await supabase.from('whatsapp_queue').insert([
                            {
                                phone: toPhone,
                                message: body,
                                status: 'PENDING',
                                recipient_name: activeClient.company,
                            },
                        ]);
                    }
                }
            }
            else {
                if (!activeClient.email) {
                    setBroadcastNotice('This client does not have an email address on file.');
                    setIsSendingChat(false);
                    return;
                }
                const subject = chatSubject.trim() || `Re: ${activeClient.company}`;
                const htmlBody = plainTextToValorHtml(subject, body);
                try {
                    await fetch(`${EMAIL_ENGINE_URL}/api/send-email`, {
                        method: 'POST',
                        headers: mailHeaders({ 'Content-Type': 'application/json' }),
                        body: JSON.stringify({
                            to_email: activeClient.email,
                            subject,
                            message_body: htmlBody,
                        }),
                    });
                }
                catch {
                    if (supabase) {
                        await supabase.from('email_queue').insert([
                            {
                                to_email: activeClient.email,
                                subject,
                                message_body: htmlBody,
                                status: 'PENDING',
                            },
                        ]);
                    }
                }
            }
            const newMsg = {
                id: `cm-${Date.now()}`,
                phone: tail || activeClient.id,
                lead_id: activeClient.id,
                direction: 'outbound',
                channel: chatChannel,
                subject: chatChannel === 'email' ? chatSubject.trim() || `Re: ${activeClient.company}` : undefined,
                body,
                created_at: new Date().toISOString(),
            };
            setMessages(prev => [...prev, newMsg]);
            setChatInput('');
            // Sync to Pipeline & Ledger
            recordCommsOutreach(activeClient.id, chatChannel, body.slice(0, 48));
        }
        finally {
            setIsSendingChat(false);
        }
    };
    // Start chat with an uncontacted Pipeline lead
    const handleStartClientChat = (lead) => {
        setSelectedLeadId(lead.id);
        setShowNewChatPicker(false);
        if (lead.stage === 'New') {
            recordCommsOutreach(lead.id, 'whatsapp', 'Opened client thread');
        }
    };
    // Broadcast target leads
    const broadcastCandidates = useMemo(() => {
        return pool.filter(l => {
            if (broadcastFilter === 'new')
                return l.stage === 'New';
            if (broadcastFilter === 'no-web')
                return !l.website || l.website.trim() === '';
            if (broadcastFilter === 'contacted')
                return l.stage === 'Contacted';
            return true;
        });
    }, [pool, broadcastFilter]);
    const toggleBroadcastLead = (id) => {
        setSelectedLeadIds(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);
    };
    const handleSendBroadcast = async () => {
        const targets = broadcastCandidates.filter(l => selectedLeadIds.includes(l.id));
        if (targets.length === 0)
            return;
        setIsBroadcasting(true);
        setBroadcastNotice(null);
        const tpl = PRESET_TEMPLATES.find(t => t.id === selectedTemplateId) || PRESET_TEMPLATES[0];
        let sentCount = 0;
        for (const lead of targets) {
            const waText = customMessage.trim()
                ? customMessage
                    .replace(/\{company\}/gi, lead.company)
                    .replace(/\{contact\}/gi, lead.contactPerson || 'there')
                    .replace(/\{city\}/gi, lead.city || '')
                : tpl.buildWa(lead);
            const emailData = tpl.buildEmail(lead);
            const emailSubject = customSubject
                .replace(/\{company\}/gi, lead.company)
                .replace(/\{contact\}/gi, lead.contactPerson || 'Team');
            if ((broadcastChannel === 'whatsapp' || broadcastChannel === 'both') && lead.phone) {
                const toPhone = normalizePhoneToE164(lead.phone, '1') || lead.phone;
                try {
                    await fetch(`${WA_ENGINE_URL}/api/whatsapp/client-chats/send`, {
                        method: 'POST',
                        headers: waHeaders({ 'Content-Type': 'application/json' }),
                        body: JSON.stringify({
                            to_phone: toPhone,
                            message: waText,
                            lead_id: lead.id,
                            recipient_name: lead.company,
                        }),
                    });
                }
                catch {
                    if (supabase) {
                        await supabase.from('whatsapp_queue').insert([
                            { phone: toPhone, message: waText, status: 'PENDING', recipient_name: lead.company },
                        ]);
                    }
                }
                setMessages(prev => [
                    ...prev,
                    {
                        id: `cm-${Date.now()}-${lead.id}`,
                        phone: phoneTail(lead.phone),
                        lead_id: lead.id,
                        direction: 'outbound',
                        channel: 'whatsapp',
                        body: waText,
                        created_at: new Date().toISOString(),
                    },
                ]);
                sentCount++;
            }
            if ((broadcastChannel === 'email' || broadcastChannel === 'both') && lead.email) {
                const finalSubject = emailSubject || emailData.subject;
                const finalHtml = customMessage.trim()
                    ? plainTextToValorHtml(finalSubject, waText)
                    : emailData.bodyHtml;
                try {
                    await fetch(`${EMAIL_ENGINE_URL}/api/send-email`, {
                        method: 'POST',
                        headers: mailHeaders({ 'Content-Type': 'application/json' }),
                        body: JSON.stringify({
                            to_email: lead.email,
                            subject: finalSubject,
                            message_body: finalHtml,
                        }),
                    });
                }
                catch {
                    if (supabase) {
                        await supabase.from('email_queue').insert([
                            {
                                to_email: lead.email,
                                subject: finalSubject,
                                message_body: finalHtml,
                                status: 'PENDING',
                            },
                        ]);
                    }
                }
                sentCount++;
            }
            const channelUsed = broadcastChannel === 'email' ? 'email' : 'whatsapp';
            recordCommsOutreach(lead.id, channelUsed, 'Broadcast outreach');
        }
        setIsBroadcasting(false);
        setSelectedLeadIds([]);
        setBroadcastNotice(`Dispatched ${sentCount} outreach message(s) across ${targets.length} client(s).`);
        fetchQueues();
    };
    // Queue actions
    const handleProcessQueue = async () => {
        try {
            if (queueChannel === 'whatsapp') {
                await fetch(`${WA_ENGINE_URL}/api/whatsapp/process-queue`, { method: 'POST', headers: waHeaders() });
            }
            else {
                await fetch(`${EMAIL_ENGINE_URL}/api/email/queue/process`, { method: 'POST', headers: mailHeaders() });
            }
        }
        catch {
            // ignore if offline
        }
        fetchQueues();
    };
    const handleClearPending = async () => {
        if (!supabase)
            return;
        const table = queueChannel === 'whatsapp' ? 'whatsapp_queue' : 'email_queue';
        await supabase.from(table).delete().eq('status', 'PENDING');
        fetchQueues();
    };
    const handleDeleteQueueRow = async (id) => {
        if (!supabase)
            return;
        const table = queueChannel === 'whatsapp' ? 'whatsapp_queue' : 'email_queue';
        await supabase.from(table).delete().eq('id', id);
        fetchQueues();
    };
    const handleWaLogout = async () => {
        try {
            await fetch(`${WA_ENGINE_URL}/api/whatsapp/logout`, { method: 'POST', headers: waHeaders() });
            setTimeout(fetchEngineStatus, 1000);
        }
        catch {
            // ignore
        }
    };
    const activeQueue = queueChannel === 'whatsapp' ? waQueue : emailQueue;
    const queueStats = useMemo(() => ({
        pending: activeQueue.filter(r => r.status === 'PENDING').length,
        sent: activeQueue.filter(r => r.status === 'SENT').length,
        failed: activeQueue.filter(r => r.status === 'FAILED').length,
    }), [activeQueue]);
    return (<div className="space-y-4 max-w-[1600px] mx-auto w-full pb-24 md:pb-10 font-sans">
      {/* 1. Header + Tab Bar */}
      <div className="glass-panel rounded-3xl px-6 py-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-serif font-bold text-[#1D1611] tracking-tight">
            Comms Hub
          </h1>
          <p className="text-xs font-body text-[#5C4E40] mt-0.5 font-numeric">
            {contactedClients.length} active clients · Client-only threads
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <div className="flex items-center bg-[#1D1611]/[0.05] p-1 rounded-2xl">
            {[
            { id: 'chat', label: 'Client Chat', icon: MessageCircle },
            { id: 'broadcast', label: 'Broadcast', icon: Send },
            { id: 'queues', label: 'Queues', icon: Clock },
            { id: 'engines', label: 'Engines & QR', icon: QrCode },
        ].map(t => {
            const Icon = t.icon;
            const active = activeTab === t.id;
            return (<button key={t.id} onClick={() => setActiveTab(t.id)} className={`px-3.5 py-1.5 rounded-xl text-xs font-ui font-semibold transition-all flex items-center gap-1.5 ${active
                    ? 'bg-[#1D1611] text-white shadow-xs'
                    : 'text-[#5C4E40] hover:text-[#1D1611]'}`}>
                  <Icon className={`w-3.5 h-3.5 ${active ? 'text-[#FF2E23]' : ''}`}/>
                  <span>{t.label}</span>
                </button>);
        })}
          </div>
        </div>
      </div>

      {/* 2. TAB 1: CLIENT-ONLY CHAT */}
      {activeTab === 'chat' && (<div className="grid grid-cols-1 lg:grid-cols-12 gap-4 h-[calc(100vh-230px)] min-h-[540px]">
          {/* Left: Contacted Clients Only */}
          <div className="lg:col-span-4 glass-panel rounded-3xl p-4 flex flex-col overflow-hidden">
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-[rgba(29,22,17,0.08)]">
              <div className="relative flex-1">
                <Search className="w-3.5 h-3.5 text-[#5C4E40]/70 absolute left-3 top-1/2 -translate-y-1/2"/>
                <input type="text" placeholder="Search contacted clients..." value={chatSearch} onChange={e => setChatSearch(e.target.value)} className="w-full pl-8 pr-3 py-2 bg-white/60 border border-white/80 rounded-xl text-xs text-[#1D1611] focus:outline-none focus:bg-white font-ui"/>
              </div>
              <button onClick={() => setShowNewChatPicker(!showNewChatPicker)} title="Start chat with a Pipeline client" className="p-2 bg-[#FF2E23] hover:bg-[#E02015] text-white rounded-xl transition-colors shrink-0">
                <Plus className="w-4 h-4"/>
              </button>
            </div>

            {showNewChatPicker && (<div className="mt-2 p-2.5 rounded-2xl glass-subtle space-y-2 max-h-48 overflow-y-auto no-scrollbar">
                <span className="text-[10px] font-badge uppercase tracking-wider text-[#5C4E40] font-bold block">
                  Start Client Thread
                </span>
                {pool
                    .filter(l => l.stage === 'New')
                    .slice(0, 10)
                    .map(l => (<button key={l.id} onClick={() => handleStartClientChat(l)} className="w-full text-left px-2.5 py-1.5 rounded-xl hover:bg-white/75 text-xs flex items-center justify-between">
                      <span className="font-ui font-semibold text-[#1D1611] truncate">{l.company}</span>
                      <span className="text-[10px] text-[#FF2E23] font-semibold shrink-0 ml-2">
                        Open
                      </span>
                    </button>))}
              </div>)}

            <div className="flex-1 overflow-y-auto divide-y divide-[rgba(29,22,17,0.06)] mt-2 no-scrollbar">
              {filteredClients.length === 0 ? (<div className="py-12 text-center text-xs text-[#5C4E40] font-body px-4">
                  No contacted clients yet. Click <b>+</b> to message a lead from Pipeline, or run
                  a Broadcast.
                </div>) : (filteredClients.map(client => {
                const isSelected = activeClient?.id === client.id;
                const tail = phoneTail(client.phone);
                const clientMsgs = messages.filter(m => m.lead_id === client.id || (tail && phoneTail(m.phone) === tail));
                const lastMsg = clientMsgs[clientMsgs.length - 1];
                return (<button key={client.id} onClick={() => setSelectedLeadId(client.id)} className={`w-full text-left py-3 px-3 rounded-2xl transition-all flex items-start justify-between gap-2 my-0.5 ${isSelected ? 'bg-white/80 shadow-xs' : 'hover:bg-white/45'}`}>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <span className="font-ui font-semibold text-xs text-[#1D1611] truncate">
                            {client.company}
                          </span>
                        </div>
                        <p className="text-[11px] font-body text-[#5C4E40] truncate mt-0.5">
                          {lastMsg ? lastMsg.body : `${client.contactPerson} · ${client.city}`}
                        </p>
                      </div>
                      <span className="text-[10px] font-ui font-semibold px-2 py-0.5 rounded-full glass-subtle text-[#5C4E40] shrink-0">
                        {client.stage}
                      </span>
                    </button>);
            }))}
            </div>
          </div>

          {/* Right: 1-on-1 Client Conversation */}
          <div className="lg:col-span-8 glass-panel rounded-3xl flex flex-col overflow-hidden">
            {activeClient ? (<>
                {/* Thread Header */}
                <div className="px-5 py-3.5 border-b border-[rgba(29,22,17,0.08)] flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <h2 className="text-base font-serif font-bold text-[#1D1611] truncate">
                        {activeClient.company}
                      </h2>
                      <Link to="/leads" className="text-[10px] font-ui font-semibold px-2 py-0.5 rounded-full glass-subtle text-[#5C4E40] hover:text-[#1D1611] shrink-0">
                        {activeClient.stage}
                      </Link>
                    </div>
                    <p className="text-[11px] font-body text-[#5C4E40] truncate font-numeric">
                      {activeClient.contactPerson || 'Decision Maker'} · {activeClient.phone}
                      {activeClient.email ? ` · ${activeClient.email}` : ''}
                    </p>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button type="button" onClick={() => setChatInput(buildUsWhatsAppMessage(activeClient))} className="px-2.5 py-1.5 rounded-xl glass-subtle text-[11px] font-ui font-semibold text-[#1D1611] hover:bg-white/80 flex items-center gap-1">
                      <Sparkles className="w-3 h-3 text-[#FF2E23]"/>
                      Insert Pitch
                    </button>
                  </div>
                </div>

                {/* Messages */}
                <div className="flex-1 overflow-y-auto p-5 space-y-3 no-scrollbar">
                  {activeThread.length === 0 ? (<div className="h-full flex flex-col items-center justify-center text-center text-xs text-[#5C4E40] font-body">
                      <MessageCircle className="w-8 h-8 text-[#FF2E23]/60 mb-2"/>
                      <p>Start a direct client conversation with {activeClient.company}.</p>
                      <p className="text-[11px] opacity-75 mt-0.5">
                        Only replies from contacted clients appear here.
                      </p>
                    </div>) : (activeThread.map(msg => {
                    const isOut = msg.direction === 'outbound';
                    return (<div key={msg.id} className={`flex ${isOut ? 'justify-end' : 'justify-start'}`}>
                          <div className={`max-w-[78%] rounded-2xl px-4 py-2.5 text-xs space-y-1 ${isOut
                            ? 'bg-[#1D1611] text-white shadow-sm'
                            : 'bg-white/85 border border-white text-[#1D1611] shadow-xs'}`}>
                            {msg.subject && (<p className="font-ui font-bold text-[11px] opacity-80">
                                {msg.subject}
                              </p>)}
                            <p className="font-body whitespace-pre-wrap leading-relaxed">
                              {msg.body}
                            </p>
                            <div className="flex items-center justify-end gap-1.5 text-[10px] opacity-65 font-numeric">
                              <span className="uppercase">{msg.channel}</span>
                              <span>·</span>
                              <span>
                                {new Date(msg.created_at).toLocaleTimeString([], {
                            hour: '2-digit',
                            minute: '2-digit',
                        })}
                              </span>
                            </div>
                          </div>
                        </div>);
                }))}
                  <div ref={chatEndRef}/>
                </div>

                {/* Composer */}
                <form onSubmit={handleSendClientMessage} className="p-3.5 border-t border-[rgba(29,22,17,0.08)] bg-white/35 space-y-2">
                  <div className="flex items-center gap-2">
                    <div className="flex items-center bg-[#1D1611]/[0.06] p-0.5 rounded-xl">
                      <button type="button" onClick={() => setChatChannel('whatsapp')} className={`px-2.5 py-1 rounded-lg text-[11px] font-ui font-semibold flex items-center gap-1 transition-all ${chatChannel === 'whatsapp'
                    ? 'bg-[#25D366] text-white shadow-2xs'
                    : 'text-[#5C4E40]'}`}>
                        <MessageCircle className="w-3 h-3"/> WhatsApp
                      </button>
                      <button type="button" onClick={() => setChatChannel('email')} className={`px-2.5 py-1 rounded-lg text-[11px] font-ui font-semibold flex items-center gap-1 transition-all ${chatChannel === 'email'
                    ? 'bg-[#1D1611] text-white shadow-2xs'
                    : 'text-[#5C4E40]'}`}>
                        <Mail className="w-3 h-3"/> Email
                      </button>
                    </div>

                    {chatChannel === 'email' && (<input type="text" placeholder="Email subject..." value={chatSubject} onChange={e => setChatSubject(e.target.value)} className="flex-1 px-3 py-1 bg-white/70 border border-white/80 rounded-xl text-xs text-[#1D1611] focus:outline-none font-ui"/>)}
                  </div>

                  <div className="flex items-end gap-2">
                    <textarea rows={2} placeholder={`Message ${activeClient.company} via ${chatChannel}...`} value={chatInput} onChange={e => setChatInput(e.target.value)} onKeyDown={e => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                        e.preventDefault();
                        handleSendClientMessage();
                    }
                }} className="flex-1 px-3.5 py-2.5 bg-white/75 border border-white/85 rounded-2xl text-xs text-[#1D1611] focus:outline-none focus:bg-white font-body resize-none"/>
                    <button type="submit" disabled={isSendingChat || !chatInput.trim()} className="px-4 py-2.5 bg-[#FF2E23] hover:bg-[#E02015] text-white rounded-2xl text-xs font-ui font-semibold flex items-center gap-1.5 shadow-md shadow-[#FF2E23]/20 disabled:opacity-50 transition-all">
                      <Send className="w-3.5 h-3.5"/>
                      Send
                    </button>
                  </div>
                </form>
              </>) : (<div className="flex-1 flex flex-col items-center justify-center text-center p-8 text-xs text-[#5C4E40]">
                <Users className="w-8 h-8 text-[#5C4E40]/50 mb-2"/>
                Select a contacted client on the left to open their thread.
              </div>)}
          </div>
        </div>)}

      {/* 3. TAB 2: BROADCAST & TEMPLATES */}
      {activeTab === 'broadcast' && (<div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* Left: Recipient Selector */}
          <div className="lg:col-span-5 glass-panel rounded-3xl p-5 space-y-3">
            <div className="flex items-center justify-between border-b border-[rgba(29,22,17,0.08)] pb-3">
              <h2 className="text-base font-serif font-bold text-[#1D1611]">
                Select Clients ({selectedLeadIds.length})
              </h2>
              <button onClick={() => setSelectedLeadIds(selectedLeadIds.length === broadcastCandidates.length
                ? []
                : broadcastCandidates.map(l => l.id))} className="text-xs font-ui font-semibold text-[#FF2E23] hover:underline">
                {selectedLeadIds.length === broadcastCandidates.length ? 'Clear' : 'Select All'}
              </button>
            </div>

            <div className="flex gap-1.5 flex-wrap">
              {[
                { id: 'new', label: 'New' },
                { id: 'no-web', label: 'No Website' },
                { id: 'contacted', label: 'Contacted' },
                { id: 'all', label: 'All' },
            ].map(f => (<button key={f.id} onClick={() => setBroadcastFilter(f.id)} className={`px-3 py-1 rounded-xl text-[11px] font-ui font-semibold transition-all ${broadcastFilter === f.id
                    ? 'bg-[#1D1611] text-white'
                    : 'glass-subtle text-[#5C4E40] hover:text-[#1D1611]'}`}>
                  {f.label}
                </button>))}
            </div>

            <div className="max-h-[420px] overflow-y-auto divide-y divide-[rgba(29,22,17,0.06)] no-scrollbar">
              {broadcastCandidates.slice(0, 60).map(l => {
                const checked = selectedLeadIds.includes(l.id);
                return (<label key={l.id} className="py-2.5 flex items-center justify-between gap-2 cursor-pointer hover:bg-white/40 px-2 rounded-xl">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <input type="checkbox" checked={checked} onChange={() => toggleBroadcastLead(l.id)} className="w-4 h-4 accent-[#FF2E23]"/>
                      <div className="min-w-0">
                        <p className="text-xs font-ui font-semibold text-[#1D1611] truncate">
                          {l.company}
                        </p>
                        <p className="text-[11px] font-body text-[#5C4E40] truncate">
                          {l.phone} {l.email ? `· ${l.email}` : ''}
                        </p>
                      </div>
                    </div>
                  </label>);
            })}
            </div>
          </div>

          {/* Right: Composer & Templates */}
          <div className="lg:col-span-7 glass-panel rounded-3xl p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-[rgba(29,22,17,0.08)] pb-3">
              <h2 className="text-base font-serif font-bold text-[#1D1611]">
                Broadcast & Templates
              </h2>
              <div className="flex items-center bg-[#1D1611]/[0.06] p-0.5 rounded-xl">
                {['whatsapp', 'email', 'both'].map(ch => (<button key={ch} onClick={() => setBroadcastChannel(ch)} className={`px-3 py-1 rounded-lg text-[11px] font-ui font-semibold capitalize transition-all ${broadcastChannel === ch ? 'bg-[#1D1611] text-white' : 'text-[#5C4E40]'}`}>
                    {ch}
                  </button>))}
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-xs font-ui font-semibold text-[#1D1611] block">
                Template
              </label>
              <select value={selectedTemplateId} onChange={e => setSelectedTemplateId(e.target.value)} className="w-full px-3.5 py-2 bg-white/70 border border-white/80 rounded-xl text-xs font-ui text-[#1D1611] focus:outline-none">
                {PRESET_TEMPLATES.map(t => (<option key={t.id} value={t.id}>
                    {t.name}
                  </option>))}
              </select>
            </div>

            {(broadcastChannel === 'email' || broadcastChannel === 'both') && (<div className="space-y-1.5">
                <label className="text-xs font-ui font-semibold text-[#1D1611] block">
                  Email Subject
                </label>
                <input type="text" value={customSubject} onChange={e => setCustomSubject(e.target.value)} className="w-full px-3.5 py-2 bg-white/70 border border-white/80 rounded-xl text-xs font-ui text-[#1D1611] focus:outline-none"/>
              </div>)}

            <div className="space-y-1.5">
              <label className="text-xs font-ui font-semibold text-[#1D1611] block">
                Custom Message (leave blank to auto-generate per lead)
              </label>
              <textarea rows={5} placeholder="Optional override — supports {company}, {contact}, {city}..." value={customMessage} onChange={e => setCustomMessage(e.target.value)} className="w-full p-3.5 bg-white/70 border border-white/80 rounded-2xl text-xs font-body text-[#1D1611] focus:outline-none focus:bg-white"/>
            </div>

            {broadcastNotice && (<div className="p-3 rounded-2xl bg-emerald-50/90 border border-emerald-200 text-xs text-emerald-900 font-ui font-medium flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0"/>
                <span>{broadcastNotice}</span>
              </div>)}

            <button onClick={handleSendBroadcast} disabled={isBroadcasting || selectedLeadIds.length === 0} className="w-full py-3 bg-[#FF2E23] hover:bg-[#E02015] text-white rounded-2xl text-xs font-ui font-bold flex items-center justify-center gap-2 shadow-md shadow-[#FF2E23]/20 disabled:opacity-50 transition-all">
              <Send className="w-3.5 h-3.5"/>
              {isBroadcasting
                ? 'Dispatching...'
                : `Send to ${selectedLeadIds.length} Selected Client(s)`}
            </button>
          </div>
        </div>)}

      {/* 4. TAB 3: LIVE QUEUES */}
      {activeTab === 'queues' && (<div className="glass-panel rounded-3xl p-5 sm:p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[rgba(29,22,17,0.08)] pb-3">
            <div className="flex items-center gap-2">
              <div className="flex items-center bg-[#1D1611]/[0.06] p-1 rounded-xl">
                <button onClick={() => setQueueChannel('whatsapp')} className={`px-3 py-1 rounded-lg text-xs font-ui font-semibold ${queueChannel === 'whatsapp' ? 'bg-[#1D1611] text-white' : 'text-[#5C4E40]'}`}>
                  WhatsApp ({waQueue.length})
                </button>
                <button onClick={() => setQueueChannel('email')} className={`px-3 py-1 rounded-lg text-xs font-ui font-semibold ${queueChannel === 'email' ? 'bg-[#1D1611] text-white' : 'text-[#5C4E40]'}`}>
                  Email ({emailQueue.length})
                </button>
              </div>

              <div className="flex items-center gap-2 text-[11px] font-ui font-numeric text-[#5C4E40] ml-2">
                <span>Pending: {queueStats.pending}</span>
                <span>·</span>
                <span className="text-emerald-700">Sent: {queueStats.sent}</span>
                <span>·</span>
                <span className="text-[#FF2E23]">Failed: {queueStats.failed}</span>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button onClick={handleProcessQueue} className="px-3 py-1.5 bg-[#1D1611] text-white rounded-xl text-xs font-ui font-semibold flex items-center gap-1.5">
                <Play className="w-3 h-3"/> Process
              </button>
              <button onClick={handleClearPending} className="px-3 py-1.5 glass-subtle text-[#1D1611] rounded-xl text-xs font-ui font-semibold">
                Clear Pending
              </button>
              <button onClick={fetchQueues} className="p-1.5 glass-subtle text-[#1D1611] rounded-xl" title="Refresh">
                <RefreshCw className={`w-4 h-4 ${loadingQueues ? 'animate-spin' : ''}`}/>
              </button>
            </div>
          </div>

          {activeQueue.length === 0 ? (<div className="py-12 text-center text-xs text-[#5C4E40] font-body">
              No items in {queueChannel} queue.
            </div>) : (<div className="divide-y divide-[rgba(29,22,17,0.06)]">
              {activeQueue.map(row => (<div key={row.id} className="py-3 flex items-center justify-between gap-3 text-xs">
                  <div className="min-w-0 flex-1">
                    <p className="font-ui font-semibold text-[#1D1611] truncate">
                      {row.recipient_name || row.phone || row.to_email}
                    </p>
                    <p className="text-[11px] font-body text-[#5C4E40] truncate">
                      {row.subject || row.message}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-ui font-bold ${row.status === 'SENT'
                        ? 'bg-emerald-50 text-emerald-800'
                        : row.status === 'FAILED'
                            ? 'bg-rose-50 text-[#FF2E23]'
                            : 'glass-subtle text-[#5C4E40]'}`}>
                      {row.status}
                    </span>
                    <button onClick={() => handleDeleteQueueRow(row.id)} className="p-1 text-[#5C4E40] hover:text-[#FF2E23]">
                      <Trash2 className="w-3.5 h-3.5"/>
                    </button>
                  </div>
                </div>))}
            </div>)}
        </div>)}

      {/* 5. TAB 4: ENGINES & QR */}
      {activeTab === 'engines' && (<div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* WhatsApp Engine Card */}
          <div className="glass-panel rounded-3xl p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-[rgba(29,22,17,0.08)] pb-3">
              <div className="flex items-center gap-2">
                <Radio className="w-4 h-4 text-[#25D366]"/>
                <h2 className="text-base font-serif font-bold text-[#1D1611]">
                  WhatsApp Engine (Baileys)
                </h2>
              </div>
              <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-ui font-bold ${waStatus === 'CONNECTED'
                ? 'bg-emerald-50 text-emerald-800'
                : waStatus === 'QR_READY'
                    ? 'bg-amber-50 text-amber-800'
                    : 'bg-rose-50 text-[#FF2E23]'}`}>
                {waStatus}
              </span>
            </div>

            {waStatus === 'QR_READY' && waQr ? (<div className="flex flex-col items-center gap-3 py-4">
                <img src={waQr} alt="WhatsApp QR" className="w-52 h-52 rounded-2xl bg-white p-2 shadow-sm"/>
                <p className="text-xs font-body text-[#5C4E40]">
                  Scan with WhatsApp → Linked Devices
                </p>
              </div>) : waStatus === 'CONNECTED' ? (<div className="py-6 flex items-center justify-between">
                <div className="flex items-center gap-2.5 text-xs text-emerald-800 font-ui font-semibold">
                  <CheckCircle2 className="w-5 h-5 text-emerald-600"/>
                  <span>WhatsApp session active & filtering client-only chats.</span>
                </div>
                <button onClick={handleWaLogout} className="px-3 py-1.5 glass-subtle text-[#FF2E23] rounded-xl text-xs font-ui font-semibold flex items-center gap-1">
                  <LogOut className="w-3.5 h-3.5"/> Unlink
                </button>
              </div>) : (<div className="py-4 space-y-3 text-xs text-[#5C4E40]">
                <div className="flex items-center gap-2 text-[#FF2E23] font-ui font-semibold">
                  <AlertCircle className="w-4 h-4"/>
                  <span>{waError || 'Engine disconnected'}</span>
                </div>
                <p className="font-body">
                  Run <code className="px-1.5 py-0.5 rounded bg-white/70">npm start</code> inside{' '}
                  <code className="px-1.5 py-0.5 rounded bg-white/70">
                    src/lib/outreach/whatsapp-engine
                  </code>{' '}
                  to pair QR and sync live client replies.
                </p>
                <button onClick={fetchEngineStatus} className="px-3.5 py-2 bg-[#1D1611] text-white rounded-xl text-xs font-ui font-semibold inline-flex items-center gap-1.5">
                  <RotateCcw className="w-3.5 h-3.5"/> Check Connection
                </button>
              </div>)}
          </div>

          {/* Email Engine Card */}
          <div className="glass-panel rounded-3xl p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-[rgba(29,22,17,0.08)] pb-3">
              <div className="flex items-center gap-2">
                <Mail className="w-4 h-4 text-[#FF2E23]"/>
                <h2 className="text-base font-serif font-bold text-[#1D1611]">Email Engine</h2>
              </div>
              <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-ui font-bold ${emailHealth.online
                ? 'bg-emerald-50 text-emerald-800'
                : 'bg-rose-50 text-[#FF2E23]'}`}>
                {emailHealth.online ? 'ONLINE' : 'OFFLINE'}
              </span>
            </div>

            <div className="space-y-3 text-xs text-[#5C4E40]">
              <p className="font-body">
                SMTP / Gmail status:{' '}
                <strong className="text-[#1D1611]">
                  {emailHealth.configured ? 'Configured' : 'Not detected'}
                </strong>
              </p>
              <p className="font-body">
                Run <code className="px-1.5 py-0.5 rounded bg-white/70">npm start</code> inside{' '}
                <code className="px-1.5 py-0.5 rounded bg-white/70">
                  src/lib/outreach/email-service
                </code>{' '}
                to send direct & queued emails.
              </p>
              <button onClick={fetchEngineStatus} className="px-3.5 py-2 glass-subtle text-[#1D1611] rounded-xl text-xs font-ui font-semibold inline-flex items-center gap-1.5">
                <RefreshCw className="w-3.5 h-3.5"/> Refresh Health
              </button>
            </div>
          </div>
        </div>)}
    </div>);
}
export default Comms;
