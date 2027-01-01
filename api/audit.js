import supabase from './db-client.js';
import {
  applyCors,
  requireProfile,
  verifyAuditChain,
  hashPayload,
  GENESIS_HASH,
  fail,
  isStaff,
} from './helpers.js';

const ACTION_MAP = {
  submitted: 'SUBMIT_APPEAL',
  advanced: 'ADVANCE_CASE',
  resolved: 'RESOLVE_CASE',
  rejected: 'REJECT_CASE',
  returned: 'RETURN_CASE',
  escalated: 'ESCALATE_CASE',
  comment: 'ADD_NOTE',
  resubmitted: 'RESUBMIT_APPEAL',
  reopened: 'REOPEN_CASE',
  evidence: 'ATTACH_EVIDENCE',
};

/**
 * The first time the audit log is opened on a freshly provisioned portal the
 * chain is initialised from the recorded case history, so the log reflects
 * every action that has already taken place.
 */
async function initialiseChain() {
  const { count } = await supabase.from('audit_logs').select('id', { count: 'exact', head: true });
  if (count && count > 0) return false;

  const [casesRes, eventsRes, profilesRes] = await Promise.all([
    supabase.from('cases').select('id, case_ref, course_code, session_term, issue_type'),
    supabase.from('case_events').select('*').order('created_at', { ascending: true }),
    supabase.from('profiles').select('id, email, role'),
  ]);

  const cases = casesRes.data || [];
  const events = eventsRes.data || [];
  const profiles = profilesRes.data || [];
  if (!events.length) return false;

  const caseById = Object.fromEntries(cases.map((c) => [c.id, c]));
  const profileById = Object.fromEntries(profiles.map((p) => [p.id, p]));

  let prev = GENESIS_HASH;
  let seq = 0;
  const rows = [];

  for (const event of events) {
    const record = caseById[event.case_id];
    const actor = profileById[event.actor_id];
    const action = ACTION_MAP[event.action];
    if (!record || !action) continue;

    seq += 1;
    const timestamp = new Date(event.created_at).toISOString();
    const base = {
      seq,
      timestamp,
      actor: actor?.email || event.actor_name || 'system',
      role: actor?.role || event.actor_role || 'system',
      action,
      target: record.case_ref,
      meta:
        event.action === 'submitted'
          ? { course: record.course_code, session: record.session_term, category: record.issue_type }
          : { from: event.from_stage, to: event.to_stage },
      prevHash: prev,
    };
    const payload = JSON.stringify(base);
    const digest = hashPayload(payload);
    rows.push({
      seq,
      actor_email: base.actor,
      actor_role: base.role,
      action,
      target_ref: base.target,
      meta: base.meta,
      prev_hash: prev,
      hash: digest,
      payload,
      created_at: timestamp,
    });
    prev = digest;
  }

  if (!rows.length) return false;
  const { error } = await supabase.from('audit_logs').insert(rows);
  if (error) throw error;
  return true;
}

export default async function handler(req, res) {
  if (applyCors(req, res)) return;
  try {
    const profile = await requireProfile(req, res);
    if (!profile) return;
    if (!isStaff(profile)) return fail(res, 403, 'The audit log is restricted to staff.');
    if (req.method !== 'GET') return fail(res, 405, 'Method not allowed');

    await initialiseChain();

    const { data: all, error } = await supabase
      .from('audit_logs')
      .select('*')
      .order('seq', { ascending: true });
    if (error) throw error;

    const entries = all || [];
    const verification = verifyAuditChain(entries);

    const counts = {};
    entries.forEach((row) => {
      counts[row.action] = (counts[row.action] || 0) + 1;
    });

    return res.status(200).json({
      entries: [...entries].reverse().slice(0, 300),
      verification,
      total: entries.length,
      actionCounts: counts,
    });
  } catch (err) {
    console.error('audit error:', err);
    return res.status(500).json({ error: err.message || 'Unable to load the audit log.' });
  }
}
