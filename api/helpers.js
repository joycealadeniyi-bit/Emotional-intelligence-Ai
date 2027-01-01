import crypto from 'node:crypto';
import supabase from './db-client.js';

export const GENESIS_HASH = 'GENESIS_RESULT_TRAIL_LASU';
export const STAFF_ROLES = ['lecturer', 'adviser', 'hod', 'dean', 'records', 'admin'];
export const ISSUE_TYPES = [
  'Missing Score',
  'Grade Discrepancy',
  'Unrecorded CA',
  'Carryover Error',
  'Transcript Error',
  'Other',
];

export function applyCors(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, PATCH, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  if (req.method === 'OPTIONS') {
    res.status(204).end();
    return true;
  }
  return false;
}

export function fail(res, status, message) {
  return res.status(status).json({ error: message });
}

export function readBody(req) {
  if (!req.body) return {};
  if (typeof req.body === 'string') {
    try {
      return JSON.parse(req.body);
    } catch {
      return {};
    }
  }
  return req.body;
}

export async function getSessionUser(req) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7).trim() : '';
  if (!token) return null;
  const { data, error } = await supabase.auth.getUser(token);
  if (error || !data?.user) return null;
  return data.user;
}

/** Resolve (or lazily provision) the portal profile that belongs to an auth user. */
export async function ensureProfile(user) {
  const email = String(user.email || '').toLowerCase();

  const { data: byAuth } = await supabase
    .from('profiles')
    .select('*')
    .eq('auth_id', user.id)
    .maybeSingle();
  if (byAuth) return byAuth;

  if (email) {
    const { data: byEmail } = await supabase
      .from('profiles')
      .select('*')
      .ilike('email', email)
      .maybeSingle();
    if (byEmail) {
      const { data: linked } = await supabase
        .from('profiles')
        .update({ auth_id: user.id })
        .eq('id', byEmail.id)
        .select()
        .single();
      return linked || byEmail;
    }
  }

  const meta = user.user_metadata || {};
  const insert = {
    auth_id: user.id,
    email,
    full_name: meta.full_name || meta.name || (email.split('@')[0] || 'Portal user'),
    role: 'student',
    matric_no: meta.matric_no || null,
    faculty: meta.faculty || null,
    department: meta.department || null,
    level: meta.level || null,
    active: true,
  };
  const { data: created, error } = await supabase.from('profiles').insert(insert).select().single();
  if (error) throw error;
  return created;
}

export async function requireProfile(req, res) {
  const user = await getSessionUser(req);
  if (!user) {
    fail(res, 401, 'Please sign in to continue.');
    return null;
  }
  const profile = await ensureProfile(user);
  if (!profile) {
    fail(res, 403, 'Your portal profile could not be loaded.');
    return null;
  }
  if (profile.active === false) {
    fail(res, 403, 'This account has been deactivated by the portal administrator.');
    return null;
  }
  return profile;
}

export async function getStages() {
  const { data, error } = await supabase
    .from('workflow_stages')
    .select('*')
    .order('position', { ascending: true });
  if (error) throw error;
  return data || [];
}

export async function getSettings() {
  const { data, error } = await supabase.from('settings').select('*');
  if (error) throw error;
  const out = {};
  (data || []).forEach((row) => {
    let value = row.value;
    // Values seeded as single-key JSON objects are unwrapped here.
    if (value && typeof value === 'object' && !Array.isArray(value)) {
      const values = Object.values(value);
      if (values.length === 1) value = values[0];
    }
    out[row.key] = value;
  });
  return out;
}

export function hashPayload(payload) {
  return crypto.createHash('sha256').update(payload).digest('hex');
}

/** Append a tamper-evident entry to the hash chain. */
export async function appendAudit({ actorEmail, actorRole, action, targetRef, meta }) {
  const { data: last } = await supabase
    .from('audit_logs')
    .select('seq, hash')
    .order('seq', { ascending: false })
    .limit(1)
    .maybeSingle();

  const seq = Number(last?.seq || 0) + 1;
  const prevHash = last?.hash || GENESIS_HASH;
  const timestamp = new Date().toISOString();
  const base = {
    seq,
    timestamp,
    actor: actorEmail || 'system',
    role: actorRole || 'system',
    action,
    target: targetRef || 'SYSTEM',
    meta: meta || null,
    prevHash,
  };
  const payload = JSON.stringify(base);
  const hash = hashPayload(payload);

  const { error } = await supabase.from('audit_logs').insert({
    seq,
    actor_email: base.actor,
    actor_role: base.role,
    action,
    target_ref: base.target,
    meta: base.meta,
    prev_hash: prevHash,
    hash,
    payload,
    created_at: timestamp,
  });
  if (error) throw error;
  return { seq, hash };
}

/** Recompute the whole chain and report the first inconsistency, if any. */
export function verifyAuditChain(entries) {
  const ordered = [...entries].sort((a, b) => Number(a.seq) - Number(b.seq));
  let prev = GENESIS_HASH;
  for (const entry of ordered) {
    if (entry.prev_hash !== prev) return { ok: false, brokenAt: Number(entry.seq), reason: 'link' };
    if (hashPayload(entry.payload) !== entry.hash) {
      return { ok: false, brokenAt: Number(entry.seq), reason: 'hash' };
    }
    prev = entry.hash;
  }
  return { ok: true, entries: ordered.length };
}

export async function notify(profileId, { title, body, caseRef }) {
  if (!profileId) return;
  await supabase.from('notifications').insert({
    user_id: profileId,
    title,
    body,
    case_ref: caseRef || null,
  });
}

export async function notifyRole(role, payload) {
  const { data } = await supabase
    .from('profiles')
    .select('id')
    .eq('role', role)
    .eq('active', true);
  if (!data || !data.length) return;
  await supabase.from('notifications').insert(
    data.map((p) => ({
      user_id: p.id,
      title: payload.title,
      body: payload.body,
      case_ref: payload.caseRef || null,
    })),
  );
}

export function makeCaseRef() {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 5; i += 1) {
    code += alphabet[Math.floor(Math.random() * alphabet.length)];
  }
  return `CMP-${code}`;
}

export function gradeForScore(score) {
  const s = Number(score);
  if (s >= 70) return { grade: 'A', point: 5 };
  if (s >= 60) return { grade: 'B', point: 4 };
  if (s >= 50) return { grade: 'C', point: 3 };
  if (s >= 45) return { grade: 'D', point: 2 };
  if (s >= 40) return { grade: 'E', point: 1 };
  return { grade: 'F', point: 0 };
}

export function isStaff(profile) {
  return profile && profile.role !== 'student';
}
