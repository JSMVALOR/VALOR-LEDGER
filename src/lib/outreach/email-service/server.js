const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '.env') });
require('dotenv').config({ path: path.resolve(__dirname, '../../../../.env.local') });
require('dotenv').config({ path: path.resolve(__dirname, '../../../../../MAILER/.env.local') });

// Fallback to MAILER Gmail credentials if EMAIL_USER / EMAIL_PASS aren't explicitly set
if (!process.env.EMAIL_USER && process.env.JSM_EMAIL) {
  process.env.EMAIL_USER = process.env.JSM_EMAIL;
  process.env.EMAIL_PASS = process.env.JSM_APP_PASSWORD;
} else if (!process.env.EMAIL_USER && process.env.MARVELSWAROOP_EMAIL) {
  process.env.EMAIL_USER = process.env.MARVELSWAROOP_EMAIL;
  process.env.EMAIL_PASS = process.env.MARVELSWAROOP_APP_PASSWORD;
}

const express = require('express');
const cors = require('cors');
const nodemailer = require('nodemailer');
const multer = require('multer');
const fs = require('fs');
const { createClient } = require('@supabase/supabase-js');

const app = express();

const extraOrigins = (process.env.ALLOWED_ORIGINS || '')
  .split(',')
  .map((s) => s.trim())
  .filter(Boolean);

const allowedOrigins = [
  'http://localhost:5173',
  'http://localhost:3000',
  'http://localhost:10001',
  process.env.VITE_SITE_URL,
  process.env.SITE_URL,
  ...extraOrigins,
].filter(Boolean);

app.use(cors({
  origin: function(origin, callback) {
    if (!origin) return callback(null, true);
    if (
      allowedOrigins.includes(origin) ||
      /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin) ||
      /^https:\/\/[a-zA-Z0-9-]+\.vercel\.app$/.test(origin)
    ) {
      return callback(null, true);
    }
    return callback(new Error('CORS policy violation'), false);
  },
  credentials: true,
}));

app.use(express.json({ limit: '10mb' }));

const REQUIRE_AUTH = process.env.EMAIL_REQUIRE_AUTH !== 'false';
const STAFF_ROLES = new Set(['admin', 'superadmin', 'developer', 'faculty', 'staff']);
const ALLOWED_UPLOAD_EXTS = new Set(['jpg', 'jpeg', 'png', 'webp', 'pdf', 'doc', 'docx']);

async function requireStaffAuth(req, res, next) {
  try {
    if (!REQUIRE_AUTH) return next();
    const apiKey = process.env.EMAIL_SERVICE_API_KEY;
    if (apiKey && req.headers['x-api-key'] === apiKey) return next();
    const auth = req.headers.authorization || '';
    const token = auth.startsWith('Bearer ') ? auth.slice(7).trim() : null;
    if (!token) return res.status(401).json({ error: 'Authentication required' });
    if (!supabaseAdmin) return res.status(503).json({ error: 'Auth service not configured' });
    const { data, error } = await supabaseAdmin.auth.getUser(token);
    if (error || !data?.user) return res.status(401).json({ error: 'Invalid or expired session' });
    const { data: profile, error: profErr } = await supabaseAdmin
      .from('profiles')
      .select('id, role, status')
      .eq('id', data.user.id)
      .single();
    if (profErr || !profile || String(profile.status).toLowerCase() !== 'active' || !STAFF_ROLES.has(String(profile.role).toLowerCase())) {
      return res.status(403).json({ error: 'Staff or administrator access required' });
    }
    req.user = data.user;
    req.profile = profile;
    return next();
  } catch (err) {
    return res.status(401).json({ error: 'Authentication failed' });
  }
}

// Serve the same authenticated ERP handlers locally as Vercel does in production.
for (const name of ['submit-onboarding','submit-fee-payment','get-fee-receipt','manage-settings','upload-student-photo','update-student-email']) {
  app.all(`/api/${name}`, async (req,res,next)=>{
    try {
      const {pathToFileURL}=require('url');
      const module=await import(pathToFileURL(path.resolve(__dirname,'../../Frontend/api',`${name}.js`)).href);
      await module.default(req,res);
    } catch(error) { next(error); }
  });
}


// Multer Setup for Local Uploads (to bypass Supabase Storage)
const storage = multer.diskStorage({
    destination: function (req, file, cb) {
        let folder = req.body.type || 'CAMPUS';
        if (folder.toLowerCase() === 'event') folder = 'EVENTS';
        if (folder.toLowerCase() === 'events') folder = 'EVENTS';
        if (folder.toLowerCase() === 'gallery') folder = 'GALLERY';
        if (folder.toLowerCase() === 'faculty') folder = 'FACULTY';
        if (folder.toLowerCase() === 'students') folder = 'STUDENTS';
        if (folder.toLowerCase() === 'campus') folder = 'CAMPUS';
        if (folder.toLowerCase() === 'spot admission') folder = 'SPOT ADMISSION';
        
        const uploadPath = path.join(__dirname, '../../Frontend/public', folder.toUpperCase());
        if (!fs.existsSync(uploadPath)){
            fs.mkdirSync(uploadPath, { recursive: true });
        }
        cb(null, uploadPath);
    },
    filename: function (req, file, cb) {
        let folder = req.body.type || 'campus';
        if (folder.toLowerCase() === 'event') folder = 'event';
        
        const rawExt = (file.originalname.split('.').pop() || 'jpg').toLowerCase().replace(/[^a-z0-9]/g, '');
        const ext = ALLOWED_UPLOAD_EXTS.has(rawExt) ? rawExt : 'bin';
        const cleanName = `${folder.toLowerCase().replace(/[^a-z0-9_-]/g, '')}_${Date.now()}_${Math.floor(Math.random() * 1000)}.${ext}`;
        cb(null, cleanName);
    }
});
const upload = multer({
    storage: storage,
    limits: { fileSize: 15 * 1024 * 1024 },
    fileFilter: (req, file, cb) => {
        const ext = (file.originalname.split('.').pop() || '').toLowerCase();
        if (!ALLOWED_UPLOAD_EXTS.has(ext)) {
            return cb(new Error('File type not allowed'), false);
        }
        return cb(null, true);
    }
});

app.post('/api/upload', requireStaffAuth, upload.array('files', 50), (req, res) => {
    try {
        let folder = req.body.type || 'CAMPUS';
        if (folder.toLowerCase() === 'event') folder = 'EVENTS';
        if (folder.toLowerCase() === 'events') folder = 'EVENTS';
        if (folder.toLowerCase() === 'gallery') folder = 'GALLERY';
        if (folder.toLowerCase() === 'faculty') folder = 'FACULTY';
        if (folder.toLowerCase() === 'students') folder = 'STUDENTS';
        if (folder.toLowerCase() === 'campus') folder = 'CAMPUS';
        if (folder.toLowerCase() === 'spot admission') folder = 'SPOT ADMISSION';

        const uploadedFiles = req.files.map(f => `/${folder.toUpperCase()}/${f.filename}`);
        res.json({ success: true, urls: uploadedFiles });
    } catch (err) {
        console.error("Upload error:", err);
        res.status(500).json({ error: 'Upload failed' });
    }
});

let _gmailPool = null;
const createGmailTransporter = () => {
    if (!_gmailPool) {
        _gmailPool = nodemailer.createTransport({
            pool: true,
            maxConnections: 5,
            maxMessages: 100,
            service: 'gmail',
            auth: {
                user: process.env.EMAIL_USER,
                pass: process.env.EMAIL_PASS
            },
            connectionTimeout: 15000,
            greetingTimeout: 10000,
            socketTimeout: 20000
        });
    }
    return _gmailPool;
};

let emailStats = { sent: 0, failed: 0, pending: 0, lastFailureReason: null };
let emailLogs = [];

// Gmail accepts ~100 recipients per message; 50 stays safely inside the limit.
const MAX_RECIPIENTS_PER_MESSAGE = 50;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const sanitizeSubject = (s) => String(s || '').replace(/[\r\n]+/g, ' ').trim().slice(0, 200);
const sanitizeAttachments = (list) => {
    if (!Array.isArray(list)) return [];
    return list
        .slice(0, 5)
        .filter((a) => a && typeof a === 'object' && typeof a.filename === 'string' && a.content !== undefined)
        .map((a) => ({
            filename: String(a.filename).replace(/[/\\]/g, '_').slice(0, 120),
            content: a.content,
            ...(a.encoding ? { encoding: String(a.encoding) } : {}),
            ...(a.contentType ? { contentType: String(a.contentType) } : {}),
        }));
};

const normalizeRecipients = (value) => {
    if (!value) return [];
    const list = Array.isArray(value) ? value : String(value).split(/[,;]+/);
    const seen = new Set();
    const out = [];
    for (const raw of list) {
        const email = String(raw || '').trim();
        if (!email || email.length > 254 || !EMAIL_RE.test(email)) continue;
        const key = email.toLowerCase();
        if (seen.has(key)) continue;
        seen.add(key);
        out.push(email);
    }
    return out;
};

const chunkList = (list, size) => {
    const out = [];
    for (let i = 0; i < list.length; i += size) out.push(list.slice(i, i + size));
    return out;
};

let _studentEmailsSet = null;
let _studentEmailsFetchTime = 0;
const getStudentEmails = async () => {
    if (_studentEmailsSet && (Date.now() - _studentEmailsFetchTime < 120000)) {
        return _studentEmailsSet;
    }
    if (!supabaseAdmin) return _studentEmailsSet || new Set();
    try {
        const { data } = await supabaseAdmin.from('profiles').select('email').eq('role', 'student');
        _studentEmailsSet = new Set((data || []).map(p => p.email?.toLowerCase().trim()).filter(Boolean));
        _studentEmailsFetchTime = Date.now();
        return _studentEmailsSet;
    } catch (err) {
        console.warn('[email-service] Failed to query student emails:', err.message);
        return _studentEmailsSet || new Set();
    }
};

// Emulate the Vercel API endpoint for local development
app.post('/api/send-email', requireStaffAuth, async (req, res) => {
    try {
        const {
            to_email,
            subject,
            message_body,
            attachments,
            cc,
            bcc,
            recipient_mode,
            max_recipients,
        } = req.body;

        const cleanSubject = sanitizeSubject(subject);
        const recipients = normalizeRecipients(to_email);
        if (recipients.length === 0 || !cleanSubject || !message_body) {
            return res.status(400).json({ error: 'Missing required fields' });
        }

        const targetRecipients = recipients;

        if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) {
            return res.status(500).json({ error: 'Email sender not configured (EMAIL_USER / EMAIL_PASS missing).' });
        }

        const transporter = createGmailTransporter();
        const fromEmail = process.env.EMAIL_USER;
        const ccList = normalizeRecipients(cc);
        const bccList = normalizeRecipients(bcc);

        const requested = Number(max_recipients);
        const chunkSize = Math.max(
            1,
            Math.min(
                Number.isFinite(requested) && requested > 0 ? requested : MAX_RECIPIENTS_PER_MESSAGE,
                MAX_RECIPIENTS_PER_MESSAGE
            )
        );
        // Default to BCC so a broadcast never leaks the recipient list.
        const visibleRecipients = String(recipient_mode || '').toLowerCase() === 'to';
        const batches = chunkList(targetRecipients, chunkSize);
        let sent = 0;

        for (const batch of batches) {
            const mailOptions = {
                from: `"Swaroop | VALOR Digital" <${fromEmail}>`,
                to: visibleRecipients ? batch : fromEmail,
                subject: cleanSubject,
                html: message_body
            };

            if (!visibleRecipients) mailOptions.bcc = batch;
            if (ccList.length > 0) mailOptions.cc = ccList;
            if (bccList.length > 0) {
                mailOptions.bcc = [...(mailOptions.bcc || []), ...bccList];
            }
            const safeAttachments = sanitizeAttachments(attachments);
            if (safeAttachments.length > 0) {
                mailOptions.attachments = safeAttachments;
            }

            await transporter.sendMail(mailOptions);
            sent += batch.length;
        }

        emailStats.sent += batches.length;
        emailLogs.unshift({
            id: Date.now(),
            to: `${sent} recipient(s)`,
            subject,
            status: 'SENT',
            time: new Date()
        });
        if (emailLogs.length > 50) emailLogs.pop();

        res.status(200).json({
            success: true,
            sent,
            messages: batches.length,
            message: `${sent} recipient(s) reached in ${batches.length} email(s).`
        });
    } catch (error) {
        emailStats.failed++;
        emailStats.lastFailureReason = error.message;
        emailLogs.unshift({ id: Date.now(), to: req.body?.to_email || 'Unknown', subject: req.body?.subject || 'Unknown', status: 'FAILED', error: error.message, time: new Date() });
        if (emailLogs.length > 50) emailLogs.pop();
        console.error('Email send failed:', error);
        res.status(500).json({ success: false, error: `Internal server error: ${error.message}` });
    }
});

app.get('/api/email/stats', requireStaffAuth, async (req, res) => {
    try {
        res.json({
            health: 'ONLINE',
            stats: emailStats,
            queue: queueStats,
            logs: emailLogs,
            gmailConfigured: Boolean(process.env.EMAIL_USER && process.env.EMAIL_PASS)
        });
    } catch (e) {
        res.json({ health: 'OFFLINE', stats: emailStats, logs: emailLogs, error: e.message });
    }
});

// Diagnostics twin of the Vercel /api/email-health endpoint (no secrets).
// Lets the Communications Hub verify sender configuration in local dev.
app.get('/api/email-health', (req, res) => {
    res.json({
        ok: true,
        sender: process.env.EMAIL_USER || null,
        configured: Boolean(process.env.EMAIL_USER && process.env.EMAIL_PASS),
        time: new Date().toISOString(),
        providers: {
            gmail: {
                configured: Boolean(process.env.EMAIL_USER && process.env.EMAIL_PASS),
                userSet: Boolean(process.env.EMAIL_USER),
            },
        },
    });
});

// ── Email queue worker ──────────────────────────────────────────────────────
// Privileged workflows (mentor transfers, admissions, etc.) write to
// public.email_queue from SECURITY DEFINER functions.  The queue is server-only;
// this worker drains it with the service role and keeps the audit trail.
const supabaseUrl = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
let supabaseAdmin = null;
if (supabaseUrl && serviceRoleKey) {
    supabaseAdmin = createClient(supabaseUrl, serviceRoleKey, {
        auth: { persistSession: false, autoRefreshToken: false }
    });
} else {
    console.warn('Email queue worker disabled: SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY missing.');
}

let queueBusy = false;
let queueStats = { processed: 0, sent: 0, failed: 0, lastRunAt: null, lastFailureReason: null };

async function sendQueuedMail(row) {
    if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) {
        throw new Error('Email sender not configured (EMAIL_USER / EMAIL_PASS missing).');
    }
    const recipients = normalizeRecipients(row.to_email);
    if (!recipients.length) throw new Error('Queued email has no valid recipient.');

    const transporter = createGmailTransporter();
    const fromEmail = process.env.EMAIL_USER;
    const attachments = Array.isArray(row.attachments)
        ? row.attachments
        : (row.attachments ? [row.attachments] : undefined);

    // Queue rows are normally one recipient.  BCC keeps the address private if
    // a caller inserted several; the visible To is the sender mailbox.
    await transporter.sendMail({
        from: `"Swaroop | VALOR Digital" <${fromEmail}>`,
        to: recipients.length === 1 ? recipients[0] : fromEmail,
        bcc: recipients.length > 1 ? recipients : undefined,
        subject: row.subject,
        html: row.message_body,
        attachments
    });
}

async function processEmailQueue() {
    if (!supabaseAdmin || queueBusy) return;
    queueBusy = true;
    queueStats.lastRunAt = new Date().toISOString();
    try {
        const { data: rows, error } = await supabaseAdmin
            .from('email_queue')
            .select('id, to_email, subject, message_body, attachments, created_at')
            .eq('status', 'PENDING')
            .order('created_at', { ascending: true })
            .limit(10);
        if (error) throw error;

        for (const row of rows || []) {
            queueStats.processed++;
            try {
                await sendQueuedMail(row);
                const { error: updateError } = await supabaseAdmin
                    .from('email_queue')
                    .update({ status: 'SENT', sent_at: new Date().toISOString(), error_log: null })
                    .eq('id', row.id)
                    .eq('status', 'PENDING');
                if (updateError) throw updateError;
                queueStats.sent++;
                emailStats.sent++;
                emailLogs.unshift({
                    id: row.id,
                    to: row.to_email,
                    subject: row.subject,
                    status: 'SENT',
                    time: new Date()
                });
            } catch (sendError) {
                queueStats.failed++;
                queueStats.lastFailureReason = sendError.message;
                emailStats.failed++;
                emailStats.lastFailureReason = sendError.message;
                await supabaseAdmin
                    .from('email_queue')
                    .update({ status: 'FAILED', error_log: sendError.message.slice(0, 2000) })
                    .eq('id', row.id)
                    .eq('status', 'PENDING');
                emailLogs.unshift({
                    id: row.id,
                    to: row.to_email,
                    subject: row.subject,
                    status: 'FAILED',
                    error: sendError.message,
                    time: new Date()
                });
            }
        }
        if (emailLogs.length > 50) emailLogs.length = 50;
    } catch (error) {
        queueStats.lastFailureReason = error.message;
        console.error('Email queue poll failed:', error.message);
    } finally {
        queueBusy = false;
    }
}

// Manual drain for QA and for hosts that disable background timers.
app.post('/api/email/queue/process', requireStaffAuth, async (req, res) => {
    await processEmailQueue();
    res.json({ ok: true, queue: queueStats });
});

if (supabaseAdmin) {
    setInterval(processEmailQueue, 15000);
    processEmailQueue();
}

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => {
    console.log(`Backend Email Server listening on port ${PORT}`);
    console.log(`Email queue worker: ${supabaseAdmin ? 'active (15s)' : 'disabled'}`);
});
