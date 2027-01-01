import supabase from './db-client.js';
import {
  applyCors,
  requireProfile,
  getStages,
  appendAudit,
  notify,
  notifyRole,
  readBody,
  fail,
  isStaff,
} from './helpers.js';

const EVIDENCE_BUCKET = 'case-evidence';

async function loadCase(idOrRef) {
  const value = String(idOrRef || '').trim();
  if (!value) return null;
  const column = /^\d+$/.test(value) ? 'id' : 'case_ref';
  const { data } = await supabase.from('cases').select('*').eq(column, value).maybeSingle();
  return data || null;
}

export default async function handler(req, res) {
  if (applyCors(req, res)) return;
  try {
    const profile = await requireProfile(req, res);
    if (!profile) return;

    const stages = await getStages();
    const idParam = req.query.id || req.query.ref || readBody(req).id;
    const found = await loadCase(idParam);
    if (!found) return fail(res, 404, 'Appeal not found.');

    const isOwner = found.student_id === profile.id;
    if (!isOwner && !isStaff(profile)) return fail(res, 403, 'You do not have access to this appeal.');

    if (req.method === 'GET') {
      let eventQuery = supabase
        .from('case_events')
        .select('*')
        .eq('case_id', found.id)
        .order('created_at', { ascending: true });
      if (!isStaff(profile)) eventQuery = eventQuery.eq('visibility', 'public');

      const { data: events, error } = await eventQuery;
      if (error) throw error;

      let evidenceUrl = null;
      if (found.evidence_path) {
        const { data: signed } = await supabase.storage
          .from(EVIDENCE_BUCKET)
          .createSignedUrl(found.evidence_path, 3600);
        evidenceUrl = signed?.signedUrl || null;
      }

      return res.status(200).json({ case: found, events: events || [], evidenceUrl, stages });
    }

    if (req.method !== 'POST') return fail(res, 405, 'Method not allowed');

    const body = readBody(req);
    const action = String(body.action || '').trim();
    const note = String(body.note || '').trim();
    const nowIso = new Date().toISOString();
    const currentStage = stages[found.stage_index] || null;
    const canAct =
      isStaff(profile) &&
      found.status !== 'Resolved' &&
      found.status !== 'Rejected' &&
      (profile.role === 'admin' || currentStage?.key === profile.role);

    const recordEvent = async (payload) => {
      await supabase.from('case_events').insert({
        case_id: found.id,
        actor_id: profile.id,
        actor_name: profile.full_name,
        actor_role: profile.role,
        created_at: nowIso,
        visibility: 'public',
        ...payload,
      });
    };

    const audit = async (name, meta) =>
      appendAudit({
        actorEmail: profile.email,
        actorRole: profile.role,
        action: name,
        targetRef: found.case_ref,
        meta,
      });

    const touch = async (changes) => {
      const { data, error } = await supabase
        .from('cases')
        .update({ ...changes, updated_at: nowIso })
        .eq('id', found.id)
        .select()
        .single();
      if (error) throw error;
      return data;
    };

    // ---------- Student actions ----------
    if (action === 'comment') {
      if (!note) return fail(res, 400, 'Write a message before sending.');
      const visibility = isStaff(profile) && body.visibility === 'internal' ? 'internal' : 'public';
      await recordEvent({ action: 'comment', note, visibility, to_stage: currentStage?.label || null });
      await audit('ADD_NOTE', { visibility });

      if (isStaff(profile)) {
        if (visibility === 'public') {
          await notify(found.student_id, {
            title: 'New message on your appeal',
            body: `${found.case_ref}: ${note.slice(0, 90)}`,
            caseRef: found.case_ref,
          });
        }
      } else if (currentStage?.key) {
        await notifyRole(currentStage.key, {
          title: 'Student replied',
          body: `${found.case_ref}: ${note.slice(0, 90)}`,
          caseRef: found.case_ref,
        });
      }
      return res.status(200).json({ ok: true });
    }

    if (action === 'resubmit') {
      if (!isOwner && profile.role !== 'admin') return fail(res, 403, 'Only the student can respond.');
      if (found.status !== 'Returned') return fail(res, 400, 'This appeal is not awaiting a response.');
      if (!note) return fail(res, 400, 'Add the requested information before resubmitting.');
      const updated = await touch({ status: 'In Review' });
      await recordEvent({
        action: 'resubmitted',
        from_stage: 'Returned to student',
        to_stage: currentStage?.label || 'In Review',
        note,
      });
      await audit('RESUBMIT_APPEAL', { stage: currentStage?.key });
      if (currentStage?.key) {
        await notifyRole(currentStage.key, {
          title: 'Appeal resubmitted',
          body: `${found.case_ref} has been returned for review.`,
          caseRef: found.case_ref,
        });
      }
      return res.status(200).json({ case: updated });
    }

    if (action === 'evidence') {
      if (!isOwner && !isStaff(profile)) return fail(res, 403, 'Not permitted.');
      if (!body.evidence_path) return fail(res, 400, 'No file received.');
      const updated = await touch({
        evidence_path: body.evidence_path,
        evidence_name: body.evidence_name || 'Supporting document',
        evidence_type: body.evidence_type || null,
      });
      await recordEvent({
        action: 'evidence',
        to_stage: currentStage?.label || null,
        note: `Supporting document attached: ${body.evidence_name || 'file'}`,
      });
      await audit('ATTACH_EVIDENCE', { file: body.evidence_name || null });
      return res.status(200).json({ case: updated });
    }

    // ---------- Staff actions ----------
    if (!canAct) {
      return fail(res, 403, 'This appeal is not at your stage of the workflow.');
    }

    if (action === 'advance') {
      const nextIndex = found.stage_index + 1;
      const nextStage = stages[nextIndex] || null;
      const resolved = !nextStage;
      const updated = await touch(
        resolved
          ? {
              status: 'Resolved',
              stage_index: stages.length,
              resolved_at: nowIso,
              resolution: note || found.resolution || 'Resolved by the Exams & Records unit.',
            }
          : { status: 'In Review', stage_index: nextIndex },
      );
      await recordEvent({
        action: resolved ? 'resolved' : 'advanced',
        from_stage: currentStage?.label || null,
        to_stage: resolved ? 'Resolved' : nextStage.label,
        note: note || null,
      });
      await audit(resolved ? 'RESOLVE_CASE' : 'ADVANCE_CASE', {
        from: currentStage?.key || null,
        to: nextStage?.key || 'resolved',
      });
      await notify(found.student_id, {
        title: resolved ? 'Appeal resolved' : 'Appeal moved forward',
        body: resolved
          ? `${found.case_ref} has been resolved.`
          : `${found.case_ref} is now with the ${nextStage.label}.`,
        caseRef: found.case_ref,
      });
      if (nextStage?.key) {
        await notifyRole(nextStage.key, {
          title: 'Case awaiting your action',
          body: `${found.case_ref} · ${found.course_code} · ${found.matric_no}`,
          caseRef: found.case_ref,
        });
      }
      return res.status(200).json({ case: updated });
    }

    if (action === 'return') {
      if (!note) return fail(res, 400, 'Explain what the student needs to provide.');
      const updated = await touch({ status: 'Returned' });
      await recordEvent({
        action: 'returned',
        from_stage: currentStage?.label || null,
        to_stage: 'Returned to student',
        note,
      });
      await audit('RETURN_CASE', { from: currentStage?.key || null });
      await notify(found.student_id, {
        title: 'Action needed on your appeal',
        body: `${found.case_ref}: ${note.slice(0, 90)}`,
        caseRef: found.case_ref,
      });
      return res.status(200).json({ case: updated });
    }

    if (action === 'reject') {
      if (!note) return fail(res, 400, 'Provide the reason for rejecting this appeal.');
      const updated = await touch({ status: 'Rejected', resolution: note, resolved_at: nowIso });
      await recordEvent({
        action: 'rejected',
        from_stage: currentStage?.label || null,
        to_stage: 'Rejected',
        note,
      });
      await audit('REJECT_CASE', { from: currentStage?.key || null });
      await notify(found.student_id, {
        title: 'Appeal rejected',
        body: `${found.case_ref}: ${note.slice(0, 90)}`,
        caseRef: found.case_ref,
      });
      return res.status(200).json({ case: updated });
    }

    if (action === 'escalate') {
      const updated = await touch({ escalated: true, priority: 'high' });
      await recordEvent({
        action: 'escalated',
        from_stage: currentStage?.label || null,
        to_stage: currentStage?.label || null,
        note: note || 'Escalated for urgent attention.',
      });
      await audit('ESCALATE_CASE', { from: currentStage?.key || null });
      await notifyRole('records', {
        title: 'Escalated appeal',
        body: `${found.case_ref} · ${found.course_code} · ${found.matric_no}`,
        caseRef: found.case_ref,
      });
      await notifyRole('admin', {
        title: 'Escalated appeal',
        body: `${found.case_ref} · ${found.course_code} · ${found.matric_no}`,
        caseRef: found.case_ref,
      });
      return res.status(200).json({ case: updated });
    }

    if (action === 'priority') {
      const priority = ['low', 'normal', 'high'].includes(body.priority) ? body.priority : 'normal';
      const updated = await touch({ priority });
      await audit('SET_PRIORITY', { priority });
      return res.status(200).json({ case: updated });
    }

    if (action === 'reopen') {
      if (profile.role !== 'admin') return fail(res, 403, 'Only administrators can reopen appeals.');
      const updated = await touch({
        status: 'In Review',
        stage_index: Math.max(0, Math.min(found.stage_index, stages.length - 1)),
        resolved_at: null,
      });
      await recordEvent({
        action: 'reopened',
        to_stage: stages[updated.stage_index]?.label || null,
        note: note || 'Reopened for further review.',
      });
      await audit('REOPEN_CASE', {});
      await notify(found.student_id, {
        title: 'Appeal reopened',
        body: `${found.case_ref} has been reopened for further review.`,
        caseRef: found.case_ref,
      });
      return res.status(200).json({ case: updated });
    }

    return fail(res, 400, 'Unsupported action.');
  } catch (err) {
    console.error('case error:', err);
    return res.status(500).json({ error: err.message || 'Unable to update this appeal.' });
  }
}
