const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '.env') });
require('dotenv').config({ path: path.resolve(__dirname, '../../../../.env.local') });
const express = require('express');
const cors = require('cors');
const fs = require('fs');
const qrcode = require('qrcode');
const { createClient } = require('@supabase/supabase-js');
const { default: makeWASocket, useMultiFileAuthState, DisconnectReason, makeCacheableSignalKeyStore, Browsers, fetchLatestBaileysVersion, fetchLatestWaWebVersion } = require('@whiskeysockets/baileys');
const pino = require('pino');

const app = express();
const EXTRA_ORIGINS = (process.env.ALLOWED_ORIGINS || '')
    .split(',')
    .map(s => s.trim())
    .filter(Boolean);
const ALLOWED_WA_ORIGINS = [
    'https://prudentiacollegeoflaw.com',
    'https://www.prudentiacollegeoflaw.com',
    'capacitor://localhost',
    'https://localhost',
    'http://localhost',
    process.env.VITE_SITE_URL,
    process.env.SITE_URL,
    ...EXTRA_ORIGINS,
].filter(Boolean);
app.use(cors({
    origin: (origin, cb) => {
        if (!origin) return cb(null, true);
        if (
            ALLOWED_WA_ORIGINS.includes(origin) ||
            /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin) ||
            /^https:\/\/[a-zA-Z0-9-]+\.vercel\.app$/.test(origin)
        ) {
            return cb(null, true);
        }
        return cb(new Error('CORS origin not allowed'), false);
    },
    credentials: true
}));
app.use(express.json({ limit: '1mb' }));

const supabase = createClient(
    process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL,
    process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.VITE_SUPABASE_ANON_KEY
);

let qrDataURL = null;
let qrIssuedAt = null;
let clientStatus = 'DISCONNECTED';
let isProcessingQueue = false;
let sock = null;
let reconnectAttempts = 0;
const MAX_RECONNECT_ATTEMPTS = 25;
let heartbeatInterval = null;
let reconnectTimer = null;
let lastSentAt = null;
let lastCredsSaveAt = null;
let lastConnectAt = null;
let lastDisconnectCode = null;
let lastDisconnectReason = null;
let pendingCredsSave = Promise.resolve();
const ENGINE_VERSION = '2.1.0';

const logger = pino({ level: 'silent' });

// ==========================================
// REQUEST AUTH — send/mutate endpoints require a Supabase user JWT
// (or WA_API_KEY service secret). Status QR stays behind auth too;
// /health and /templates stay open for monitors.
// Set WA_REQUIRE_AUTH=false only for isolated local debugging.
// ==========================================
const REQUIRE_AUTH = process.env.WA_REQUIRE_AUTH !== 'false';
const WA_STAFF_ROLES = new Set(['admin', 'superadmin', 'developer', 'faculty', 'staff']);

function isSafeMediaUrl(rawUrl) {
    try {
        const u = new URL(rawUrl);
        if (u.protocol !== 'https:') return false;
        const h = u.hostname.toLowerCase();
        if (h === 'localhost' || h.endsWith('.local') || h.endsWith('.internal')) return false;
        if (/^(127\.|10\.|192\.168\.|169\.254\.|0\.)/.test(h)) return false;
        if (/^172\.(1[6-9]|2\d|3[01])\./.test(h)) return false;
        if (h === '::1' || h === '[::1]' || h.startsWith('fc') || h.startsWith('fd') || h.startsWith('fe80')) return false;
        return true;
    } catch {
        return false;
    }
}

async function requireAuth(req, res, next) {
    try {
        if (!REQUIRE_AUTH) return next();
        const apiKey = process.env.WA_API_KEY;
        if (apiKey && req.headers['x-api-key'] === apiKey) return next();
        const auth = req.headers.authorization || '';
        const token = auth.startsWith('Bearer ') ? auth.slice(7) : null;
        if (!token) return res.status(401).json({ error: 'Authentication required' });
        const { data, error } = await supabase.auth.getUser(token);
        if (error || !data?.user) return res.status(401).json({ error: 'Invalid or expired session' });
        const { data: profile, error: profErr } = await supabase
            .from('profiles')
            .select('id, role, status')
            .eq('id', data.user.id)
            .single();
        if (profErr || !profile || String(profile.status).toLowerCase() !== 'active' || !WA_STAFF_ROLES.has(String(profile.role).toLowerCase())) {
            return res.status(403).json({ error: 'Staff or administrator access required' });
        }
        req.user = data.user;
        req.profile = profile;
        return next();
    } catch (e) {
        return res.status(401).json({ error: 'Authentication failed' });
    }
}

// Use absolute path for auth to prevent CWD-related mismatches
const AUTH_DIR = path.join(__dirname, '.baileys_auth');

// Ensure auth directory exists on startup
if (!fs.existsSync(AUTH_DIR)) {
    fs.mkdirSync(AUTH_DIR, { recursive: true });
}

// ==========================================
// MESSAGE TEMPLATES (Clean, Crisp, Mobile-First)
// ==========================================
const PCL_LOGIN_URL = 'https://prudentiacollegeoflaw.com/login';

const MESSAGE_TEMPLATES = {
    // Parent Login OTP (WhatsApp-first Guardian Auth)
    PARENT_LOGIN_OTP: ({ otp }) =>
        `🔐 *PARENT PORTAL OTP*\n\nYour one-time verification code is *${otp}*.\n\n• Valid for *10 minutes*\n• Do not share this code with anyone\n\n— Prudentia College of Law`,

    // Attendance Absence Alert (Parents/Guardians receive absence alerts only)
    PARENT_ABSENT_ALERT: ({ student_name, erp_id, subject_name, date, time_slot, period_count }) =>
        `📛 *ABSENCE ALERT*\n\nDear Parent/Guardian,\n\n*${student_name}*${erp_id ? ` (${erp_id})` : ''} was marked *ABSENT* ${subject_name ? `for *${subject_name}*` : period_count ? `for *${period_count} session(s)*` : 'for today\'s session'}${time_slot ? ` (${time_slot})` : ''} on *${date}*.\n\nView full attendance & academic records:\n${PCL_LOGIN_URL}\n\n— Prudentia College of Law`,

    // Leave Granted Notification (Student-facing)
    PARENT_LEAVE_GRANTED: ({ student_name, erp_id, requested_on, reason, mentor_name, granted_on, start_date, end_date, leave_type }) =>
        `✅ *LEAVE APPROVED*\n\nDear *${student_name}*${erp_id ? ` (${erp_id})` : ''},\n\nYour *${leave_type || 'Leave'}* request (${start_date} to ${end_date}) has been approved by *${mentor_name || 'your Mentor'}* on *${granted_on}*.\n\n• Requested: ${requested_on}\n• Reason: ${reason || 'Personal'}\n\n— Prudentia College of Law`,

    // Weekly Cumulative Attendance Report (kept for template preview compatibility)
    WEEKLY_ATTENDANCE_REPORT: ({ student_name, erp_id, batch, percentage, attended, absent, total, standing }) =>
        `📊 *ATTENDANCE SUMMARY*\n\n*${student_name}* (${erp_id || 'N/A'}) · ${batch || 'Law Program'}\n\n• Attendance: *${percentage}%* (${standing || 'Active'})\n• Attended: *${attended}* / ${total} sessions\n• Absent: *${absent}*\n\nMinimum BCI requirement: *75%*\nPortal: ${PCL_LOGIN_URL}\n\n— Prudentia College of Law`,

    // Notice / Broadcast
    NOTICE_BROADCAST: ({ category, title, content, link }) =>
        `📢 *${(category || 'NOTICE').toUpperCase()}: ${title}*\n\n${content}${link ? `\n\n🔗 ${link}` : ''}\n\n— Prudentia College of Law`,

    // Holiday / Campus Leave
    HOLIDAY_REMINDER: ({ event_type, title, date, description }) =>
        `🏫 *${event_type === 'holiday' ? 'HOLIDAY' : 'CAMPUS LEAVE'} REMINDER*\n\n*${title}*\n📅 *Date:* ${date}${description ? `\n\n${description}` : ''}\n\n— Prudentia College of Law`,

    // Timetable Published
    TIMETABLE_PUBLISHED: ({ batch_name }) =>
        `📚 *NEW TIMETABLE PUBLISHED*\n\nThe updated class schedule for *${batch_name}* is now live.\n\nView schedule: ${PCL_LOGIN_URL}\n\n— Prudentia College of Law`,

    // Leave Status Update
    LEAVE_STATUS: ({ student_name, status, leave_type, dates }) =>
        `📋 *LEAVE ${(status || '').toUpperCase()}*\n\n• Student: *${student_name}*\n• Type: ${leave_type}\n• Dates: ${dates}\n\n— Prudentia College of Law`,

    // Fee Reminder
    FEE_REMINDER: ({ student_name, amount, due_date }) =>
        `💰 *FEE PAYMENT REMINDER*\n\nDear *${student_name}*,\n\nA fee payment of *₹${amount}* is due on *${due_date}*.\n\nPay online: ${PCL_LOGIN_URL}\n\n— Prudentia College of Law`,

    // Account Status Change
    ACCOUNT_STATUS: ({ name, status }) =>
        `🔔 *ACCOUNT ${(status || 'UPDATED').toUpperCase()}*\n\nDear *${name || 'User'}*,\n\nYour ERP account status has been updated to *${(status || 'updated').toUpperCase()}*.\n\n${status === 'suspended' ? '⚠️ Portal access is paused. Please contact the Admin office.' : `✅ You may log in at ${PCL_LOGIN_URL}`}\n\n— Prudentia College of Law`,

    // Generic / Custom
    GENERIC: ({ message }) => message || '',

    // Fee Payment Confirmed
    FEE_PAYMENT_CONFIRMED: ({ student_name, amount, transaction_id, date }) =>
        `✅ *PAYMENT CONFIRMED*\n\nDear *${student_name}*,\n\n• Amount: *₹${amount}*\n• Ref ID: ${transaction_id || 'N/A'}\n• Date: ${date || new Date().toLocaleDateString('en-IN')}\n\nYour digital receipt is available in the ERP Finance Hub.\n\n— Prudentia College of Law`,

    // Fee Invoice Raised
    FEE_INVOICE_RAISED: ({ student_name, title, amount, due_date }) =>
        `🧾 *NEW FEE INVOICE*\n\nDear *${student_name || 'Student'}*,\n\n• Fee: *${title || 'Academic Fee'}*\n• Amount: *₹${amount || 'See Portal'}*\n• Due Date: *${due_date}*\n\nView & pay: ${PCL_LOGIN_URL}\n\n— Prudentia College of Law`,

    // Grievance Update
    GRIEVANCE_UPDATE: ({ student_name, category, new_status, notes }) =>
        `⚖️ *GRIEVANCE UPDATE*\n\nDear *${student_name}*,\n\n• Category: *${category}*\n• Status: *${new_status}*${notes ? `\n• Remarks: ${notes}` : ''}\n\nCheck details: ${PCL_LOGIN_URL}\n\n— Prudentia College of Law`,

    // Meeting Call
    MEETING_CALL: ({ student_name, category, time }) =>
        `🔴 *MANDATORY MEETING*\n\nDear *${student_name}*,\n\n• Regarding: *${category}*\n• Time: *${time}*\n\nAttendance is mandatory.\n\n— Prudentia College of Law`,

    // Attendance Shortage Warning
    ATTENDANCE_WARNING: ({ student_name, percentage, threshold }) =>
        `⚠️ *ATTENDANCE WARNING*\n\nDear *${student_name}*,\n\nYour attendance is *${percentage}%* (minimum required: *${threshold}%*).\n\nPlease attend upcoming classes regularly to avoid examination debarment.\n\n— Prudentia College of Law`,

    // Debarment Notice
    DEBARMENT_NOTICE: ({ student_name, percentage, threshold }) =>
        `🚨 *DEBARMENT NOTICE*\n\nDear *${student_name}*,\n\nDue to attendance shortage (*${percentage}%* vs required *${threshold}%*), you have been *DEBARRED* from upcoming examinations.\n\nPlease contact the Academic Office immediately.\n\n— Prudentia College of Law`,

    // Assignment Published
    ASSIGNMENT_PUBLISHED: ({ subject_name, title, deadline }) =>
        `📝 *NEW ASSIGNMENT*\n\n• Subject: *${subject_name}*\n• Title: *${title}*\n• Deadline: *${deadline}*\n\nSubmit via Student Portal: ${PCL_LOGIN_URL}\n\n— Prudentia College of Law`,

    // Admission Rejection
    APPLICATION_REJECTED: ({ student_name, program, reason }) =>
        `📋 *ADMISSION UPDATE*\n\nDear *${student_name}*,\n\nThank you for applying to *${program}* at Prudentia College of Law. We are unable to offer admission at this time.${reason ? `\n\n• Note: ${reason}` : ''}\n\nWe wish you every success ahead.\n\n— Prudentia College of Law`,

    // First Credentials / New Account
    FIRST_CREDENTIALS: ({ name, erp_id, password }) =>
        `🎓 *WELCOME TO PCL ERP*\n\nDear *${name || 'User'}*,\n\n• ERP ID: *${erp_id}*\n• Temporary Password: *${password}*\n\nLog in & update your password: ${PCL_LOGIN_URL}\n\n— Prudentia College of Law`,

    // Payroll Disbursal
    PAYROLL_DISBURSAL: ({ faculty_name, month, year, net_pay }) =>
        `💼 *SALARY DISBURSAL — ${month} ${year}*\n\nDear Prof. *${faculty_name}*,\n\nYour net salary of *₹${net_pay}* has been processed. Your payslip is available in the ERP Faculty Dashboard.\n\n— Prudentia College of Law`,

    // Passcode Reset
    PASSCODE_RESET: ({ name, erp_id }) =>
        `🔐 *PASSWORD RESET*\n\nDear *${name || 'User'}*,\n\nYour ERP password for ID *${erp_id}* has been reset. Check your registered email for your temporary passcode and update it after login.\n\n— Prudentia College of Law`,

    // Happy Birthday
    HAPPY_BIRTHDAY: ({ name }) =>
        `🎂 *HAPPY BIRTHDAY, ${name || 'Member'}!* 🎉\n\nWishing you clarity of thought, academic excellence, good health, and lasting success in the year ahead.\n\n— Prudentia College of Law`,

    // Moot Court Certificate Released
    MOOT_CERTIFICATE: ({ name, competition, variant, team, verify }) =>
        `🏛️ *MOOT CERTIFICATE READY*\n\nDear *${name || 'Participant'}*,\n\nYour *${variant || 'Participation'}* certificate for *${competition || 'Moot Court'}* (Team ${team || '—'}) is ready in ERP > Moot Court > My Teams.\n\n• Verify ID: *${verify || '—'}*\n\n— Prudentia College of Law`,

    // Event Certificate Released
    EVENT_CERTIFICATE: ({ name, event, variant, verify }) =>
        `🎓 *EVENT CERTIFICATE READY*\n\nDear *${name || 'Participant'}*,\n\nYour *${variant || 'Participation'}* certificate for *${event || 'College Event'}* is ready in ERP > My Certificates.\n\n• Verify ID: *${verify || '—'}*\n\n— Prudentia College of Law`,

    // Society / Club Certificate Released
    CLUB_CERTIFICATE: ({ name, club, activity, variant, verify }) =>
        `🏅 *SOCIETY CERTIFICATE READY*\n\nDear *${name || 'Member'}*,\n\nYour *${variant || 'Participation'}* certificate for *${club || 'your society'}*${activity ? ` (${activity})` : ''} is ready in ERP > My Certificates.\n\n• Verify ID: *${verify || '—'}*\n\n— Prudentia College of Law`,

    // Generic Broadcast (structured)
    GENERAL_BROADCAST: ({ title, priority, message, name }) =>
        `📢 *${title || 'Official Notice'}*\n\n${name ? `Dear ${name},\n\n` : ''}${message || ''}\n\n— Prudentia College of Law`,

    // Batch Fee Reminder to a Group
    FEE_REMINDER_GROUP: ({ batch, title, amount, due_date }) =>
        `💰 *FEE PAYMENT REMINDER*\n\n• Batch: *${batch || 'All Batches'}*\n• Fee: *${title || 'Academic Fee'}*\n• Amount: *₹${amount || 'See Portal'}*\n• Due Date: *${due_date || 'See Portal'}*\n\nPay via ERP: ${PCL_LOGIN_URL}\n\n— Accounts Dept, Prudentia College of Law`,

    // Event Reminder (with image when media_url attached at queue time)
    EVENT_REMINDER: ({ title, date, venue, description }) =>
        `📅 *${title || 'College Event'}*\n\n• Date: *${date || 'See Events page'}*${venue ? `\n• Venue: *${venue}*` : ''}${description ? `\n\n${description}` : ''}\n\n— Prudentia College of Law`,
};

// ==========================================
// WHATSAPP SESSION - BULLETPROOF PERSISTENCE
// ==========================================

function startHeartbeat() {
    if (heartbeatInterval) clearInterval(heartbeatInterval);
    // Send a lightweight presence update every 2 minutes to keep the connection alive
    // WhatsApp can idle-drop connections that go quiet for >3 minutes
    heartbeatInterval = setInterval(async () => {
        if (sock && clientStatus === 'CONNECTED') {
            try {
                await sock.sendPresenceUpdate('available');
            } catch (e) {
                console.log('[WA] Heartbeat presence failed (non-fatal):', e.message);
            }
        }
    }, 2 * 60 * 1000);
}

function stopHeartbeat() {
    if (heartbeatInterval) {
        clearInterval(heartbeatInterval);
        heartbeatInterval = null;
    }
}

function clearReconnectTimer() {
    if (reconnectTimer) {
        clearTimeout(reconnectTimer);
        reconnectTimer = null;
    }
}

async function startWhatsApp() {
    // Clear any pending reconnect timer
    clearReconnectTimer();
    
    try {
        let state, saveCreds;
        let useSupabase = false;
        try {
            const { error: probeErr } = await supabase.from('whatsapp_auth').select('id').limit(1);
            if (!probeErr) useSupabase = true;
        } catch { /* fallback to file auth */ }

        if (useSupabase) {
            const useSupabaseAuthState = require('./supabaseAuthState');
            const sessionName = process.env.NODE_ENV === 'production' ? 'baileys_session' : 'baileys_session_dev';
            ({ state, saveCreds } = await useSupabaseAuthState(supabase, sessionName));
        } else {
            console.log('[WA] whatsapp_auth table not found in Supabase — using local .baileys_auth file session');
            ({ state, saveCreds } = await useMultiFileAuthState(AUTH_DIR));
        }

        let version;
        try {
            const latest = typeof fetchLatestWaWebVersion === 'function'
                ? await fetchLatestWaWebVersion()
                : await fetchLatestBaileysVersion();
            version = latest?.version;
            if (!version) {
                const fb = await fetchLatestBaileysVersion();
                version = fb?.version;
            }
            console.log('[WA] Using WA Web version:', version);
        } catch (vErr) {
            console.log('[WA] fetchLatestWaWebVersion fallback:', vErr.message);
        }

        sock = makeWASocket({
            ...(version ? { version } : {}),
            auth: {
                creds: state.creds,
                keys: makeCacheableSignalKeyStore(state.keys, logger),
            },
            printQRInTerminal: false,
            logger,
            // Use macOS Desktop identity — this is the most stable fingerprint
            // that WhatsApp's servers recognise as a legitimate multi-device client.
            // ubuntu('Chrome') gets flagged and force-disconnected.
            browser: Browsers.macOS('Desktop'),
            connectTimeoutMs: 120000,
            // Keep connection alive with frequent pings — critical for persistence
            keepAliveIntervalMs: 15000,
            // Don't request full history sync — this prevents the heavy
            // sync that causes Baileys to choke and disconnect
            syncFullHistory: false,
            // Reduce noise from message receipts
            markOnlineOnConnect: false,
            // Retry connection on failure
            retryRequestDelayMs: 2000,
            // CRITICAL: Provide getMessage for message retry requests.
            // Without this, WhatsApp considers the client "broken" and
            // drops the session after a few hours.
            getMessage: async (key) => {
                // We don't store messages, so return undefined.
                // This is enough to satisfy the retry protocol.
                return undefined;
            },
        });

        // CRITICAL: Save credentials on every update — this is what keeps
        // the session alive across restarts and device switches
        sock.ev.on('creds.update', () => {
            pendingCredsSave = (async () => {
                try {
                    await saveCreds();
                    lastCredsSaveAt = new Date().toISOString();
                } catch (e) {
                    console.error('[WA] Failed to save credentials:', e.message);
                }
            })();
        });

        sock.ev.on('connection.update', async (update) => {
            const { connection, lastDisconnect, qr } = update;

            if (qr) {
                clientStatus = 'QR_READY';
                qrDataURL = await qrcode.toDataURL(qr);
                qrIssuedAt = new Date().toISOString();
                console.log('[WA] QR Code Generated - Ready to scan');
            }

            if (connection === 'close') {
                stopHeartbeat();
                clearReconnectTimer();
                await pendingCredsSave;
                const statusCode = lastDisconnect?.error?.output?.statusCode;
                const reason = lastDisconnect?.error?.output?.payload?.message || lastDisconnect?.error?.message || '';
                lastDisconnectCode = statusCode || null;
                lastDisconnectReason = reason || null;

                const isRestartRequired = statusCode === DisconnectReason.restartRequired || statusCode === 515;
                const isLoggedOut = statusCode === DisconnectReason.loggedOut;
                const shouldReconnect = !isLoggedOut;

                console.log(`[WA] Connection closed. Code: ${statusCode} | Reason: ${reason} | Reconnecting: ${shouldReconnect}`);

                clientStatus = 'DISCONNECTED';
                qrDataURL = null;
                qrIssuedAt = null;

                if (isLoggedOut) {
                    console.log('[WA] Explicitly logged out. Clearing auth for re-link.');
                    clientStatus = 'LOGGED_OUT';
                    try {
                        const useSupabaseAuthState = require('./supabaseAuthState');
                        const sessionName = process.env.NODE_ENV === 'production' ? 'baileys_session' : 'baileys_session_dev';
                        const helper = await useSupabaseAuthState(supabase, sessionName);
                        if (helper.clearSession) await helper.clearSession();
                    } catch(e) {}
                    reconnectTimer = setTimeout(() => startWhatsApp(), 3000);
                } else if (isRestartRequired) {
                    console.log('[WA] Stream restart required (515) after pairing — reconnecting immediately...');
                    reconnectTimer = setTimeout(() => startWhatsApp(), 300);
                } else if (shouldReconnect && reconnectAttempts < MAX_RECONNECT_ATTEMPTS) {
                    reconnectAttempts++;
                    // Exponential backoff: 1s, 2s, 4s, 8s... capped at 30s
                    // Faster initial reconnects to minimise downtime
                    const delay = Math.min(1000 * Math.pow(2, reconnectAttempts - 1), 30000);
                    console.log(`[WA] Reconnecting in ${delay / 1000}s (attempt ${reconnectAttempts}/${MAX_RECONNECT_ATTEMPTS})...`);
                    reconnectTimer = setTimeout(() => startWhatsApp(), delay);
                } else if (!shouldReconnect) {
                    console.log('[WA] Session ended. Manual restart required.');
                    clientStatus = 'DISCONNECTED';
                } else {
                    console.log('[WA] Max reconnect attempts reached. Will retry in 2 minutes...');
                    clientStatus = 'DISCONNECTED';
                    // Even after max attempts, try again after 2 minutes
                    reconnectTimer = setTimeout(() => {
                        reconnectAttempts = 0;
                        startWhatsApp();
                    }, 2 * 60 * 1000);
                }
            }

            if (connection === 'open') {
                clientStatus = 'CONNECTED';
                qrDataURL = null;
                qrIssuedAt = null;
                reconnectAttempts = 0; // Reset on successful connection
                lastConnectAt = new Date().toISOString();
                startHeartbeat();
                console.log('[WA] WhatsApp Client is Ready!');
            }
        });

        // Handle messages-upsert: ONLY record incoming messages from contacted clients
        sock.ev.on('messages.upsert', async ({ messages, type }) => {
            if (type !== 'notify' || !Array.isArray(messages)) return;
            for (const msg of messages) {
                try {
                    if (!msg.message || msg.key.fromMe) continue;
                    const jid = msg.key.remoteJid || '';
                    if (!jid || jid.endsWith('@g.us') || jid === 'status@broadcast') continue;

                    const rawPhone = jid.split('@')[0].replace(/[^0-9]/g, '');
                    if (!rawPhone || rawPhone.length < 10) continue;

                    const text =
                        msg.message.conversation ||
                        msg.message.extendedTextMessage?.text ||
                        msg.message.imageMessage?.caption ||
                        msg.message.videoMessage?.caption ||
                        '';
                    if (!text) continue;

                    const isClient = await isContactedClientPhone(rawPhone);
                    if (!isClient) continue; // Ignore non-client personal chats

                    await recordClientMessage({
                        phone: rawPhone,
                        direction: 'inbound',
                        channel: 'whatsapp',
                        body: text,
                        message_id: msg.key.id || String(Date.now()),
                    });
                } catch (err) {
                    console.log('[WA] Client message upsert error (non-fatal):', err.message);
                }
            }
        });

    } catch (err) {
        console.error('[WA] Failed to start WhatsApp:', err.message);
        // Generic error — retry after backoff
        reconnectAttempts++;
        const delay = Math.min(3000 * Math.pow(2, reconnectAttempts - 1), 60000);
        console.log(`[WA] Retrying in ${delay / 1000}s...`);
        setTimeout(() => startWhatsApp(), delay);
    }
}

// ==========================================
// GRACEFUL SHUTDOWN — flush creds before exit
// ==========================================
async function gracefulShutdown(signal) {
    console.log(`[WA] Received ${signal}. Shutting down gracefully...`);
    stopHeartbeat();
    clearReconnectTimer();
    if (sock) {
        try {
            // End the socket cleanly without logging out
            // This preserves the auth state for next startup
            sock.end(undefined);
        } catch (e) {
            console.log('[WA] Socket close error (non-fatal):', e.message);
        }
    }
    // Give a moment for final creds.update to fire
    await new Promise(r => setTimeout(r, 1000));
    process.exit(0);
}

process.on('SIGINT', () => gracefulShutdown('SIGINT'));
process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));

startWhatsApp();

// ==========================================
// EXPRESS ENDPOINTS
// ==========================================

// Health check (open — no QR, no sensitive rows; safe for uptime monitors)
app.get('/api/whatsapp/health', async (req, res) => {
    let authRows = null;
    let queue = { pending: null, processing: null, failed: null };
    try {
        const { count: rows } = await supabase.from('whatsapp_auth').select('id', { count: 'exact', head: true });
        authRows = rows;
    } catch { /* table may not exist yet */ }
    try {
        const [p, pr, f] = await Promise.all([
            supabase.from('whatsapp_queue').select('id', { count: 'exact', head: true }).eq('status', 'PENDING'),
            supabase.from('whatsapp_queue').select('id', { count: 'exact', head: true }).eq('status', 'PROCESSING'),
            supabase.from('whatsapp_queue').select('id', { count: 'exact', head: true }).eq('status', 'FAILED'),
        ]);
        queue = { pending: p.count, processing: pr.count, failed: f.count };
    } catch { /* queue table missing */ }
    res.json({
        ok: true,
        version: ENGINE_VERSION,
        status: clientStatus,
        uptime: process.uptime(),
        reconnectAttempts,
        sessionPersisted: (authRows || 0) > 0,
        authRows,
        lastConnectAt,
        lastCredsSaveAt,
        lastSentAt,
        queue,
    });
});

app.get('/api/whatsapp/status', requireAuth, (req, res) => {
    res.json({
        status: clientStatus,
        qr: qrDataURL,
        qrIssuedAt,
        lastDisconnectCode,
        lastDisconnectReason,
    });
});

// Get available templates
app.get('/api/whatsapp/templates', (req, res) => {
    const templateList = Object.keys(MESSAGE_TEMPLATES).map(key => ({
        id: key,
        name: key.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase()),
    }));
    res.json({ templates: templateList });
});

// Preview a template with sample data
app.post('/api/whatsapp/templates/preview', (req, res) => {
    const { template_id, variables } = req.body;
    const templateFn = MESSAGE_TEMPLATES[template_id];
    if (!templateFn) {
        return res.status(404).json({ error: `Template '${template_id}' not found` });
    }
    const preview = templateFn(variables || {});
    res.json({ preview });
});

// Queue insert that survives missing optional columns (variables,
// is_group, dedupe_key, media_url, attempts are added by the SQL block;
// older schemas keep working by retrying with the base columns only).
const BASE_QUEUE_COLS = ['phone', 'message', 'status', 'recipient_name', 'template_id'];
async function insertQueueRows(rows) {
    const full = rows.map(r => ({
        phone: r.phone,
        message: r.message,
        status: r.status || 'PENDING',
        recipient_name: r.recipient_name || null,
        template_id: r.template_id || null,
        media_url: r.media_url || null,
        variables: r.variables || null,
        is_group: r.is_group === true,
        dedupe_key: r.dedupe_key || null,
        attempts: 0,
    }));
    const { error } = await supabase.from('whatsapp_queue').insert(full);
    if (error && error.code === '42703') {
        const base = full.map(r => {
            const o = {};
            for (const k of BASE_QUEUE_COLS) o[k] = r[k];
            return o;
        });
        const retry = await supabase.from('whatsapp_queue').insert(base);
        if (retry.error) throw retry.error;
        return { degraded: true };
    }
    if (error) throw error;
    return { degraded: false };
}

// ==========================================
// ==========================================
// DIRECT SEND ENDPOINT (for FacultyAttendance, etc.)
// Requires auth (user JWT or WA_API_KEY) — see requireAuth.
// ==========================================
app.post('/api/whatsapp/send', requireAuth, async (req, res) => {
    const { to_phone, message, template_id, variables, recipient_name, is_group, dedupe_key, media_url } = req.body;

    if (!to_phone) {
        return res.status(400).json({ error: 'to_phone is required' });
    }
    if (media_url && !isSafeMediaUrl(media_url)) {
        return res.status(400).json({ error: 'Invalid or unsafe media_url (HTTPS public URL required)' });
    }

    // Build message from template or use raw message
    let finalMessage = message;
    if (template_id && MESSAGE_TEMPLATES[template_id]) {
        finalMessage = MESSAGE_TEMPLATES[template_id](variables || {});
    }
    if (!finalMessage) {
        return res.status(400).json({ error: 'message or valid template_id is required' });
    }

    try {
        // Queue it in Supabase for the background processor
        await insertQueueRows([{
            phone: to_phone,
            message: finalMessage,
            status: 'PENDING',
            recipient_name: recipient_name || null,
            template_id: template_id || null,
            variables: variables || null,
            is_group: is_group === true,
            dedupe_key: dedupe_key || null,
            media_url: media_url || null,
        }]);
        res.json({ success: true, queued: true });
    } catch (e) {
        console.error('[WA] Failed to queue send:', e.message);
        res.status(500).json({ error: e.message });
    }
});

// ==========================================
// BATCH SEND (for bulk notifications)
// ==========================================
app.post('/api/whatsapp/send-batch', requireAuth, async (req, res) => {
    const { messages } = req.body; // Array of { to_phone, message, template_id, variables, recipient_name }
    
    if (!messages || !Array.isArray(messages) || messages.length === 0) {
        return res.status(400).json({ error: 'messages array is required' });
    }
    if (messages.length > 200) {
        return res.status(400).json({ error: 'Batch limit exceeded (max 200 messages per request)' });
    }

    try {
        const queueItems = messages.map(m => {
            let finalMessage = m.message;
            if (m.template_id && MESSAGE_TEMPLATES[m.template_id]) {
                finalMessage = MESSAGE_TEMPLATES[m.template_id](m.variables || {});
            }
            const safeMedia = m.media_url && isSafeMediaUrl(m.media_url) ? m.media_url : null;
            return {
                phone: m.to_phone,
                message: finalMessage || '',
                status: 'PENDING',
                recipient_name: m.recipient_name || null,
                template_id: m.template_id || null,
                variables: m.variables || null,
                is_group: m.is_group === true,
                dedupe_key: m.dedupe_key || null,
                media_url: safeMedia,
            };
        }).filter(m => m.phone && m.message);

        if (queueItems.length === 0) {
            return res.status(400).json({ error: 'No valid messages to send' });
        }

        await insertQueueRows(queueItems);
        res.json({ success: true, queued: queueItems.length });
    } catch (e) {
        console.error('[WA] Failed to queue batch:', e.message);
        res.status(500).json({ error: e.message });
    }
});

// ==========================================
// FETCH STUDENT/PARENT CONTACTS
// ==========================================
app.get('/api/whatsapp/contacts', requireAuth, async (req, res) => {
    try {
        const { batch, role } = req.query;
        
        let query = supabase.from('profiles').select('id, full_name, phone, parent_phone, email, role, academic_batch, erp_id');
        
        if (role) query = query.eq('role', role);
        if (batch) query = query.eq('academic_batch', batch);
        
        const { data, error } = await query.order('full_name');
        if (error) throw error;

        // Also fetch parent mappings for student-parent relationships
        const studentIds = (data || []).filter(p => p.role === 'student').map(p => p.id);
        let parentMappings = [];
        if (studentIds.length > 0) {
            const { data: mappings } = await supabase
                .from('parent_student_mappings')
                .select('student_id, parent_id, profiles!parent_student_mappings_parent_id_fkey(full_name, phone, email)')
                .in('student_id', studentIds);
            parentMappings = mappings || [];
        }

        const contacts = (data || []).map(p => ({
            id: p.id,
            name: p.full_name,
            phone: p.phone || null,
            parent_phone: p.parent_phone || null,
            email: p.email,
            role: p.role,
            batch: p.academic_batch,
            erp_id: p.erp_id,
            parent: parentMappings.find(m => m.student_id === p.id)?.profiles || null,
        }));

        res.json({ contacts });
    } catch (e) {
        console.error('[WA] Contacts fetch error:', e.message);
        res.status(500).json({ error: e.message });
    }
});

app.post('/api/whatsapp/logout', requireAuth, async (req, res) => {
    try {
        stopHeartbeat();
        if (sock) {
            try { await sock.logout(); } catch(err) { console.log('[WA] Sock logout err:', err.message); }
        }
    } catch (e) {
        console.error(e);
    } finally {
        // Clear auth files (using consistent absolute path)
        if (fs.existsSync(AUTH_DIR)) {
            try { fs.rmSync(AUTH_DIR, { recursive: true, force: true }); } catch(e){}
        }
        fs.mkdirSync(AUTH_DIR, { recursive: true });
        clientStatus = 'DISCONNECTED';
        qrDataURL = null;
        reconnectAttempts = 0;
        // Restart to get a new QR
        setTimeout(() => startWhatsApp(), 1000);
        res.json({ success: true });
    }
});


app.get('/api/whatsapp/groups', requireAuth, async (req, res) => {
    try {
        if (!sock || clientStatus !== 'CONNECTED') {
            return res.status(400).json({ error: 'WhatsApp not connected' });
        }
        
        // Fetch all groups from store or directly
        const groupMetadata = await sock.groupFetchAllParticipating();
        const groups = Object.values(groupMetadata).map(g => ({
            id: g.id,
            name: g.subject,
            participants: g.participants.length
        }));
        
        res.json({ groups });
    } catch (e) {
        res.status(500).json({ error: e.message });
    }
});

// ==========================================
// THE THROTTLE QUEUE LOOP (Anti-Ban Protected)
// ==========================================
let sentBurstCount = 0;
const URGENT_TEMPLATES = [
    'PARENT_LOGIN_OTP',
    'PARENT_ABSENT_ALERT',
    'PARENT_LEAVE_GRANTED',
    'PASSCODE_RESET',
    'FIRST_CREDENTIALS',
    'ATTENDANCE_WARNING',
    'DEBARMENT_NOTICE'
];

async function processQueue() {
    if (isProcessingQueue || clientStatus !== 'CONNECTED' || !sock) return;
    isProcessingQueue = true;

    try {
        // Recover any rows stuck in PROCESSING for > 5 minutes (e.g. after process restart)
        try {
            const staleCutoff = new Date(Date.now() - 5 * 60 * 1000).toISOString();
            await supabase
                .from('whatsapp_queue')
                .update({ status: 'PENDING', error_log: 'Recovered from stale PROCESSING state' })
                .eq('status', 'PROCESSING')
                .lt('created_at', staleCutoff);
        } catch { /* non-fatal */ }

        let pendingMsgs = [];

        // 1. Prioritize Urgent Alerts (Leave Grants, Immediate Absent Alerts, Credentials)
        try {
            const { data: urgentData } = await supabase
                .from('whatsapp_queue')
                .select('*')
                .eq('status', 'PENDING')
                .in('template_id', URGENT_TEMPLATES)
                .order('created_at', { ascending: true })
                .limit(5);

            if (urgentData && urgentData.length > 0) {
                pendingMsgs = urgentData;
            }
        } catch (priorityErr) {
            // Degraded query fallback
        }

        // 2. If no urgent alerts, process regular/bulk queue
        if (!pendingMsgs || pendingMsgs.length === 0) {
            const { data: regularData, error } = await supabase
                .from('whatsapp_queue')
                .select('*')
                .eq('status', 'PENDING')
                .order('created_at', { ascending: true })
                .limit(5);

            if (error) {
                console.error('[WA] Supabase queue fetch error:', error);
                isProcessingQueue = false;
                return;
            }
            pendingMsgs = regularData || [];
        }

        if (pendingMsgs && pendingMsgs.length > 0) {
            for (const msg of pendingMsgs) {
                // Idempotency: never resend a batch that already went out
                // (double-clicks, dual engines, retries all converge here).
                if (msg.dedupe_key) {
                    try {
                        const { data: dup } = await supabase.from('whatsapp_queue')
                            .select('id').eq('dedupe_key', msg.dedupe_key).eq('status', 'SENT').limit(1);
                        if (dup && dup.length > 0) {
                            await supabase.from('whatsapp_queue')
                                .update({ status: 'SKIPPED', error_log: 'Duplicate of an already-sent batch' })
                                .eq('id', msg.id);
                            continue;
                        }
                    } catch { /* dedupe column may not exist yet — proceed */ }
                }
                await supabase.from('whatsapp_queue').update({ status: 'PROCESSING' }).eq('id', msg.id);
                console.log(`[WA] Processing message for ${msg.recipient_name || msg.phone}...`);

                let jid = '';
                // Explicit flag wins. Strict fallback: real group JIDs end with
                // @g.us (or carry the G: prefix). NEVER sniff '-' — Indian
                // mobile numbers are routinely written with dashes.
                const isGroup = msg.is_group === true
                    || (msg.phone || '').endsWith('@g.us')
                    || (msg.phone || '').startsWith('G:');
                let formattedPhone = msg.phone;
                
                if (isGroup) {
                    const cleanId = String(msg.phone || '').trim().replace(/^G:/, '').replace(/@g\.us$/, '');
                    jid = cleanId + '@g.us';
                } else {
                    formattedPhone = String(msg.phone || '').replace(/[^0-9]/g, '');
                    if (!formattedPhone.startsWith('91') && formattedPhone.length === 10) {
                        formattedPhone = '91' + formattedPhone;
                    }
                    if (formattedPhone.length < 10 || formattedPhone.length > 15) {
                        throw new Error('Invalid phone number format');
                    }
                    jid = `${formattedPhone}@s.whatsapp.net`;
                }

                try {
                    let targetJid = jid;
                    
                    if (!isGroup) {
                        // Check if registered
                        const [result] = await sock.onWhatsApp(jid);
                        if (!result?.exists) {
                            throw new Error('Phone number not registered on WhatsApp');
                        }
                        targetJid = result.jid;
                    }

                    // Reconstruct message from template if it exists
                    let finalMessage = msg.message;
                    if (msg.template_id && MESSAGE_TEMPLATES[msg.template_id]) {
                        finalMessage = MESSAGE_TEMPLATES[msg.template_id](msg.variables || {});
                    }

                    // Send message with media if available or default campus logo
                    let sendOptions = {};
                    if (msg.media_url && isSafeMediaUrl(msg.media_url)) {
                        sendOptions = {
                            image: { url: msg.media_url },
                            caption: finalMessage
                        };
                    } else {
                        // Send cached campus logo buffer (zero disk I/O per message)
                        if (!global._cachedCampusLogo) {
                            const logoPath = path.resolve(__dirname, '../../Frontend/public/ASSETS/LOGOS/pcl_campus_logo.webp');
                            const altLogoPath = path.resolve(__dirname, '../../Frontend/public/assets/LOGOS/pcl_campus_logo.webp');
                            if (fs.existsSync(logoPath)) global._cachedCampusLogo = fs.readFileSync(logoPath);
                            else if (fs.existsSync(altLogoPath)) global._cachedCampusLogo = fs.readFileSync(altLogoPath);
                        }
                        if (global._cachedCampusLogo) {
                            sendOptions = {
                                image: global._cachedCampusLogo,
                                caption: finalMessage
                            };
                        } else {
                            sendOptions = { text: finalMessage };
                        }
                    }
                    
                    await sock.sendMessage(targetJid, sendOptions);
                    
                    // Update Supabase
                    await supabase.from('whatsapp_queue')
                        .update({ status: 'SENT', sent_at: new Date().toISOString() })
                        .eq('id', msg.id);
                    lastSentAt = new Date().toISOString();
                        
                    console.log(`[WA] Successfully sent to ${msg.recipient_name || formattedPhone}`);
                } catch (err) {
                    console.error(`[WA] Failed to send to ${formattedPhone}:`, err.message);
                    const attempts = (msg.attempts || 0) + 1;
                    if (attempts >= 3) {
                        await supabase.from('whatsapp_queue')
                            .update({ status: 'FAILED', error_log: err.message, attempts })
                            .eq('id', msg.id);
                    } else {
                        // Transient failure — back to PENDING for the next pass
                        await supabase.from('whatsapp_queue')
                            .update({ status: 'PENDING', error_log: err.message, attempts })
                            .eq('id', msg.id);
                    }
                }

                // Anti-Ban Throttling & Human-Cadence Pacing:
                // Prevents hitting WhatsApp/Baileys rate limits and spam detection algorithms.
                sentBurstCount++;
                if (sentBurstCount >= 12) {
                    console.log('[WA] Anti-ban pacing: 12 messages sent in burst. Pausing for 25s cool-down...');
                    await new Promise(r => setTimeout(r, 25000));
                    sentBurstCount = 0;
                } else {
                    // Random human typing jitter between 3,500ms and 6,000ms
                    const jitter = Math.floor(3500 + Math.random() * 2500);
                    await new Promise(r => setTimeout(r, jitter));
                }
            }
        }
    } catch (err) {
        console.error('[WA] Queue processing error:', err);
    }

    isProcessingQueue = false;
}

// ==========================================
// CLIENT-ONLY CHAT STORE & ENDPOINTS
// Strictly scoped to leads contacted via Comms/Pipeline
// ==========================================
const clientChatMemory = new Map(); // normalizedLast10 -> Array<msg>

function last10Digits(phone) {
    const d = String(phone || '').replace(/[^0-9]/g, '');
    return d.length >= 10 ? d.slice(-10) : d;
}

async function isContactedClientPhone(rawPhone) {
    const tail = last10Digits(rawPhone);
    if (!tail) return false;
    if (clientChatMemory.has(tail)) return true;

    try {
        const { data: leadRows } = await supabase
            .from('leads')
            .select('id, phone, stage, "lastContactedAt"')
            .ilike('phone', `%${tail}%`)
            .limit(5);
        if (leadRows && leadRows.some(l => l.stage !== 'New' || Boolean(l.lastContactedAt))) {
            return true;
        }
    } catch { /* ignore */ }

    try {
        const { data: qRows } = await supabase
            .from('whatsapp_queue')
            .select('id')
            .ilike('phone', `%${tail}%`)
            .limit(1);
        if (qRows && qRows.length > 0) return true;
    } catch { /* ignore */ }

    return false;
}

async function recordClientMessage({ phone, direction, channel, body, message_id, lead_id }) {
    const tail = last10Digits(phone);
    const entry = {
        id: message_id || `cm-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        phone: tail,
        lead_id: lead_id || null,
        direction,
        channel: channel || 'whatsapp',
        body,
        created_at: new Date().toISOString(),
    };
    const existing = clientChatMemory.get(tail) || [];
    clientChatMemory.set(tail, [...existing, entry].slice(-100));

    try {
        await supabase.from('client_messages').insert([entry]);
    } catch { /* table optional */ }
    return entry;
}

app.get('/api/whatsapp/client-chats', requireAuth, async (req, res) => {
    const phoneFilter = req.query.phone ? last10Digits(req.query.phone) : null;
    try {
        let query = supabase.from('client_messages').select('*').order('created_at', { ascending: true }).limit(500);
        if (phoneFilter) query = query.eq('phone', phoneFilter);
        const { data, error } = await query;
        if (!error && Array.isArray(data)) {
            return res.json({ messages: data, source: 'supabase' });
        }
    } catch { /* fallback to memory */ }

    if (phoneFilter) {
        return res.json({ messages: clientChatMemory.get(phoneFilter) || [], source: 'memory' });
    }
    const all = [];
    for (const msgs of clientChatMemory.values()) all.push(...msgs);
    all.sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime());
    res.json({ messages: all, source: 'memory' });
});

app.post('/api/whatsapp/client-chats/send', requireAuth, async (req, res) => {
    const { to_phone, message, lead_id, recipient_name } = req.body;
    if (!to_phone || !message) {
        return res.status(400).json({ error: 'to_phone and message are required' });
    }
    try {
        let sentDirect = false;
        if (sock && clientStatus === 'CONNECTED') {
            const cleanDigits = String(to_phone).replace(/[^0-9]/g, '');
            const [waCheck] = await sock.onWhatsApp(cleanDigits).catch(() => []);
            if (!waCheck || !waCheck.exists) {
                return res.status(422).json({
                    success: false,
                    notOnWhatsApp: true,
                    error: 'Number not registered on WhatsApp',
                });
            }
            const jid = waCheck.jid || `${cleanDigits}@s.whatsapp.net`;
            // Human-like typing simulation before sending
            await sock.presenceSubscribe(jid).catch(() => {});
            await sock.sendPresenceUpdate('composing', jid).catch(() => {});
            await new Promise((r) => setTimeout(r, 2000 + Math.floor(Math.random() * 2000)));
            await sock.sendPresenceUpdate('paused', jid).catch(() => {});
            await sock.sendMessage(jid, { text: message });
            sentDirect = true;
            lastSentAt = new Date().toISOString();
        } else {
            await insertQueueRows([{
                phone: to_phone,
                message,
                status: 'PENDING',
                recipient_name: recipient_name || null,
            }]);
        }

        const saved = await recordClientMessage({
            phone: to_phone,
            direction: 'outbound',
            channel: 'whatsapp',
            body: message,
            lead_id,
        });
        res.json({ success: true, sentDirect, queued: !sentDirect, message: saved });
    } catch (e) {
        res.status(500).json({ error: e.message });
    }
});

// Endpoint to force process queue manually
app.post('/api/whatsapp/process-queue', requireAuth, (req, res) => {
    processQueue();
    res.json({ success: true, message: 'Queue processing triggered.' });
});

// Endpoint to clear unsent messages
app.post('/api/whatsapp/queue/clear', requireAuth, async (req, res) => {
    try {
        const { error } = await supabase.from('whatsapp_queue').delete().eq('status', 'PENDING');
        if (error) throw error;
        res.json({ success: true, message: 'Unsent messages cleared.' });
    } catch (e) {
        console.error("Failed to clear queue:", e);
        res.status(500).json({ success: false, error: e.message });
    }
});

// Endpoint to delete a specific message
app.delete('/api/whatsapp/queue/:id', requireAuth, async (req, res) => {
    try {
        const { id } = req.params;
        const { error } = await supabase.from('whatsapp_queue').delete().eq('id', id);
        if (error) throw error;
        res.json({ success: true, message: 'Message deleted.' });
    } catch (e) {
        console.error("Failed to delete message:", e);
        res.status(500).json({ success: false, error: e.message });
    }
});

// Optional built-in poller (disabled by default when autonomous_queue_worker manages safe pacing)
if (process.env.WA_ENABLE_QUEUE_POLLER === 'true') {
    setInterval(processQueue, 5000);
}

// Reaper: rows stuck PROCESSING (crash mid-send) go back to PENDING.
// Runs on boot and every 60s — nothing is ever silently lost.
async function reapStuckQueue() {
    try {
        const cutoff = new Date(Date.now() - 10 * 60 * 1000).toISOString();
        const { data } = await supabase.from('whatsapp_queue')
            .select('id')
            .eq('status', 'PROCESSING')
            .lt('created_at', cutoff);
        if (data && data.length > 0) {
            await supabase.from('whatsapp_queue')
                .update({ status: 'PENDING', error_log: 'Recovered by reaper after stall' })
                .in('id', data.map(r => r.id));
            console.log(`[WA] Reaper recovered ${data.length} stalled message(s).`);
        }
    } catch (e) {
        console.log('[WA] Reaper check failed (non-fatal):', e.message);
    }
}
reapStuckQueue();
setInterval(reapStuckQueue, 60 * 1000);

const PORT = process.env.PORT || process.env.WA_PORT || 3005;
app.listen(PORT, () => {
    console.log(`[WA] Backend WhatsApp Engine listening on port ${PORT}`);
});

// ==========================================
// BACKGROUND CRON JOBS (Runs on Render 24/7)
// ==========================================
const cron = require('node-cron');

// Run every day at 17:00 (5 PM) to check for tomorrow's events
cron.schedule('0 17 * * *', async () => {
    console.log('[CRON] Running daily check for upcoming campus leaves/events...');
    try {
        const tomorrow = new Date();
        tomorrow.setDate(tomorrow.getDate() + 1);
        const tomorrowStr = tomorrow.toISOString().split('T')[0];

        // Fetch events for tomorrow
        const { data: events, error } = await supabase
            .from('academic_calendar')
            .select('*')
            .eq('start_date', tomorrowStr)
            .in('type', ['holiday', 'campus_leave']);
            
        if (error || !events || events.length === 0) {
            console.log('[CRON] No holidays or campus leaves found for tomorrow.');
            return;
        }

        for (const event of events) {
            console.log(`[CRON] Processing event: ${event.title}`);
            
            // 1. WhatsApp Global Broadcast (using templates)
            const { data: globalSet } = await supabase.from('system_settings').select('value').eq('key', 'global_whatsapp_groups').single();
            if (globalSet && globalSet.value && Array.isArray(globalSet.value)) {
                const message = MESSAGE_TEMPLATES.HOLIDAY_REMINDER({
                    event_type: event.type,
                    title: event.title,
                    date: new Date(event.start_date).toLocaleDateString('en-IN'),
                    description: event.description || '',
                });
                const groupNotifs = globalSet.value.map(groupId => ({
                    phone: groupId,
                    message,
                    status: 'PENDING',
                    template_id: 'HOLIDAY_REMINDER',
                    recipient_name: 'Global Broadcast'
                }));
                if (groupNotifs.length > 0) {
                    await supabase.from('whatsapp_queue').insert(groupNotifs);
                }
            }
            
            // 2. Bell Notifications (for all users)
            const { data: users } = await supabase.from('profiles').select('id');
            if (users && users.length > 0) {
                // Batch insert notifications in chunks of 500 to avoid request limits
                const chunkSize = 500;
                for (let i = 0; i < users.length; i += chunkSize) {
                    const chunk = users.slice(i, i + chunkSize);
                    const notifs = chunk.map(u => ({
                        recipient_id: u.id,
                        title: `Tomorrow: ${event.title}`,
                        message: `Reminder: Tomorrow is a scheduled ${event.type === 'holiday' ? 'holiday' : 'campus leave'}.`,
                        type: 'notice',
                        action_link: 'notices'
                    }));
                    await supabase.from('notifications').insert(notifs);
                }
            }
        }
        console.log('[CRON] Daily check completed successfully.');
    } catch (e) {
        console.error('[CRON] Failed to run daily check:', e);
    }
}, {
    timezone: "Asia/Kolkata"
});

// ==========================================
// WEEKLY ATTENDANCE SUMMARY CRON (DISABLED BY POLICY)
// Parents/Guardians receive absence alerts only; full attendance logs
// are available directly in the Parent ERP Portal.
// ==========================================
async function runWeeklyAttendanceReport(triggerType = 'CRON') {
    console.log(`[WA] Weekly Attendance Report skipped (${triggerType}): parents receive absence alerts only.`);
    return { processed: 0, queued: 0, disabled: true, reason: 'Parents receive absence alerts only; full attendance is in Parent Portal.' };
}

// Endpoint retained for backwards compatibility (returns disabled status)
app.post('/api/whatsapp/cron/weekly-attendance', requireAuth, async (req, res) => {
    const result = await runWeeklyAttendanceReport('MANUAL_API_TRIGGER');
    res.json({ success: true, ...result });
});
// ==========================================
