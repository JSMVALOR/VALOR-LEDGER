/* PCL WhatsApp engine — Supabase-backed Baileys auth state.
 *
 * WHY THIS EXISTS: Render's disk is ephemeral, so session creds live in the
 * `whatsapp_auth` table and survive restarts/redeploys. The codec below is
 * the entire reason sessions persist: Baileys key material is binary
 * (Buffer/Uint8Array) and MUST round-trip as binary. A previous revision
 * flattened everything to plain base64 strings / {0:..} objects, which made
 * every restart fail the noise handshake and forced a fresh QR scan.
 *
 * Format (new rows): { __b64: "<base64>" } markers, revived to Buffer.
 * Legacy rows (plain base64 strings, {0..n} objects) are healed on read
 * for the known binary shapes so an upgrade never orphans a live session.
 */
const { proto, initAuthCreds } = require('@whiskeysockets/baileys');

const MARK = '__b64';

function encode(value) {
    if (Buffer.isBuffer(value)) return { [MARK]: value.toString('base64') };
    if (value instanceof Uint8Array) return { [MARK]: Buffer.from(value).toString('base64') };
    if (Array.isArray(value)) return value.map(encode);
    if (value && typeof value === 'object') {
        const out = {};
        for (const k of Object.keys(value)) out[k] = encode(value[k]);
        return out;
    }
    return value;
}

function decode(value) {
    if (value && typeof value === 'object' && typeof value[MARK] === 'string' && Object.keys(value).length === 1) {
        return Buffer.from(value[MARK], 'base64');
    }
    if (Array.isArray(value)) return value.map(decode);
    if (value && typeof value === 'object') {
        const out = {};
        for (const k of Object.keys(value)) out[k] = decode(value[k]);
        return out;
    }
    return value;
}

// Legacy healing: pre-codec rows stored binary as base64 strings or
// {0:byte,…} objects. Only applied to the `keys` rows (always binary or
// proto JSON) — never to the creds row, which mixes strings and numbers.
function healKeyValue(value) {
    if (typeof value === 'string' && value.length >= 8 && value.length % 4 === 0 && /^[A-Za-z0-9+/=]+$/.test(value)) {
        try { return Buffer.from(value, 'base64'); } catch { return value; }
    }
    if (value && typeof value === 'object' && !Array.isArray(value)) {
        const keys = Object.keys(value);
        if (keys.length > 0 && keys.every((k) => /^\d+$/.test(k))) {
            const bytes = keys.sort((a, b) => Number(a) - Number(b)).map((k) => value[k]);
            if (bytes.every((b) => Number.isInteger(b) && b >= 0 && b <= 255)) {
                return Buffer.from(bytes);
            }
        }
        return decode(value);
    }
    return decode(value);
}

// Legacy creds-row healing: convert the documented binary leaves back to
// Buffers. Plain strings (advSecretKey), numbers and objects stay as-is.
const CRED_BINARY_PATHS = [
    ['noiseKey', 'public'],
    ['noiseKey', 'private'],
    ['signedIdentityKey', 'public'],
    ['signedIdentityKey', 'private'],
    ['signedPreKey', 'keyPair', 'public'],
    ['signedPreKey', 'keyPair', 'private'],
];
function healCreds(creds) {
    if (!creds || typeof creds !== 'object') return creds;
    for (const path of CRED_BINARY_PATHS) {
        let node = creds;
        for (let i = 0; i < path.length - 1; i++) {
            node = node ? node[path[i]] : undefined;
        }
        if (!node || typeof node !== 'object') continue;
        const leaf = path[path.length - 1];
        const val = node[leaf];
        if (typeof val === 'string' && val.length % 4 === 0 && /^[A-Za-z0-9+/=]+$/.test(val)) {
            try { node[leaf] = Buffer.from(val, 'base64'); } catch { /* keep */ }
        } else if (val && typeof val === 'object' && !Buffer.isBuffer(val)) {
            const healed = healKeyValue(val);
            if (Buffer.isBuffer(healed)) node[leaf] = healed;
        }
    }
    if (Array.isArray(creds.signalIdentities)) {
        for (const entry of creds.signalIdentities) {
            if (entry && typeof entry.identifierKey === 'string') {
                try { entry.identifierKey = Buffer.from(entry.identifierKey, 'base64'); } catch { /* keep */ }
            }
        }
    }
    return creds;
}

module.exports = async (supabase, sessionName = 'baileys_session') => {
    const rowId = (id) => `${sessionName}:${id}`;

    const writeData = async (data, id) => {
        const serialized = JSON.stringify(encode(data));
        const { error } = await supabase
            .from('whatsapp_auth')
            .upsert({ id: rowId(id), data: serialized, updated_at: new Date().toISOString() });
        if (error) throw error;
    };

    const readData = async (id) => {
        const { data, error } = await supabase
            .from('whatsapp_auth')
            .select('data')
            .eq('id', rowId(id))
            .maybeSingle();
        if (error || !data || data.data == null) return null;
        let parsed;
        try {
            parsed = typeof data.data === 'string' ? JSON.parse(data.data) : data.data;
        } catch {
            return null;
        }
        const decoded = decode(parsed);
        // New codec stores markers; legacy rows need healing.
        const hasMarkers = JSON.stringify(parsed).includes(`"${MARK}"`);
        if (id === 'creds') return hasMarkers ? decoded : healCreds(decoded);
        if (!hasMarkers) return healKeyValue(decoded);
        return decoded;
    };

    const removeData = async (id) => {
        await supabase.from('whatsapp_auth').delete().eq('id', rowId(id));
    };

    const clearSession = async () => {
        await supabase.from('whatsapp_auth').delete().like('id', `${sessionName}:%`);
    };

    let creds = await readData('creds');
    if (!creds || Object.keys(creds).length === 0) {
        creds = initAuthCreds();
    }

    return {
        state: {
            creds,
            keys: {
                get: async (type, ids) => {
                    const data = {};
                    await Promise.all(
                        ids.map(async (id) => {
                            let val = await readData(`${type}-${id}`);
                            if (type === 'app-state-sync-key' && val) {
                                try {
                                    val = proto.Message.AppStateSyncKeyData.fromObject(val);
                                } catch { /* keep raw */ }
                            }
                            data[id] = val;
                        })
                    );
                    return data;
                },
                set: async (data) => {
                    const tasks = [];
                    for (const category in data) {
                        for (const id in data[category]) {
                            const value = data[category][id];
                            const key = `${category}-${id}`;
                            if (value) {
                                tasks.push(writeData(value, key));
                            } else {
                                tasks.push(removeData(key));
                            }
                        }
                    }
                    await Promise.all(tasks);
                },
            },
        },
        saveCreds: () => writeData(creds, 'creds'),
        clearSession,
    };
};
