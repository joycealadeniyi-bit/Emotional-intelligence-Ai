import supabase from './db-client.js';
import {
  applyCors,
  requireProfile,
  getSettings,
  getStages,
  appendAudit,
  notify,
  notifyRole,
  makeCaseRef,
  readBody,
  fail,
  ISSUE_TYPES,
} from './helpers.js';

export default async function handler(req, res) {
  if (applyCors(req, res)) return;
  try {
    const profile = await requireProfile(req, res);
    if (!profile) return;

    if (req.method === 'GET') {
      const { scope = 'mine', status, stage, q, department, priority, course } = req.query;
      const stages = await getStages();

      let query = supabase.from('cases').select('*').order('created_at', { ascending: false });
      if (profile.role === 'student' || scope === 'mine') {
        query = query.eq('student_id', profile.id);
      }
      if (status && status !== 'all') query = query.eq('status', status);
      if (department && department !== 'all') query = query.eq('department', department);
      if (priority && priority !== 'all') query = query.eq('priority', priority);
      if (course && course !== 'all') query = query.eq('course_code', course);

      const { data, error } = await query;
      if (error) throw error;

      let rows = data || [];

      if (stage && stage !== 'all') {
        if (stage === 'mine') {
          rows = rows.filter(
            (c) =>
              c.status !== 'Resolved' &&
              c.status !== 'Rejected' &&
              (profile.role === 'admin' || stages[c.stage_index]?.key === profile.role),
          );
        } else {
          rows = rows.filter(
            (c) => c.status !== 'Resolved' && c.status !== 'Rejected' && stages[c.stage_index]?.key === stage,
          );
        }
      }

      if (q) {
        const needle = String(q).toLowerCase().trim();
        rows = rows.filter(
          (c) =>
            String(c.case_ref).toLowerCase().includes(needle) ||
            String(c.matric_no).toLowerCase().includes(needle) ||
            String(c.student_name || '').toLowerCase().includes(needle) ||
            String(c.course_code).toLowerCase().includes(needle) ||
            String(c.issue_type).toLowerCase().includes(needle) ||
            String(c.department || '').toLowerCase().includes(needle),
        );
      }

      return res.status(200).json({ cases: rows });
    }

    if (req.method === 'POST') {
      if (profile.role !== 'student') {
        return fail(res, 403, 'Only students can file result appeals.');
      }
      if (!profile.matric_no) {
        return fail(res, 400, 'Add your matriculation number in Profile before filing an appeal.');
      }

      const body = readBody(req);
      const courseCode = String(body.course_code || '').trim().toUpperCase();
      const sessionTerm = String(body.session_term || '').trim();
      const issueType = String(body.issue_type || '').trim();
      const details = String(body.details || '').trim();

      if (!courseCode) return fail(res, 400, 'Select the course the appeal relates to.');
      if (!sessionTerm) return fail(res, 400, 'Select the session and semester.');
      if (!ISSUE_TYPES.includes(issueType)) return fail(res, 400, 'Choose a valid appeal category.');
      if (details.length < 20) {
        return fail(res, 400, 'Describe the discrepancy in at least 20 characters.');
      }
      if (details.length > 4000) return fail(res, 400, 'Description must be under 4000 characters.');

      const { data: duplicate } = await supabase
        .from('cases')
        .select('case_ref')
        .eq('student_id', profile.id)
        .eq('course_code', courseCode)
        .eq('session_term', sessionTerm)
        .in('status', ['In Review', 'Returned'])
        .maybeSingle();
      if (duplicate) {
        return fail(
          res,
          409,
          `You already have an open appeal (${duplicate.case_ref}) for ${courseCode} in ${sessionTerm}.`,
        );
      }

      const { data: course } = await supabase
        .from('courses')
        .select('*')
        .eq('code', courseCode)
        .maybeSingle();

      const [settings, stages] = await Promise.all([getSettings(), getStages()]);
      const slaHours = Number(settings.sla_hours) || 72;
      const now = new Date();
      const nowIso = now.toISOString();

      const insert = {
        case_ref: makeCaseRef(),
        student_id: profile.id,
        owner_email: profile.email,
        matric_no: profile.matric_no,
        student_name: profile.full_name,
        faculty: profile.faculty,
        department: profile.department,
        level: profile.level,
        course_code: courseCode,
        course_title: course?.title || String(body.course_title || ''),
        session_term: sessionTerm,
        issue_type: issueType,
        details,
        status: 'In Review',
        stage_index: 0,
        priority: 'normal',
        evidence_path: body.evidence_path || null,
        evidence_name: body.evidence_name || null,
        evidence_type: body.evidence_type || null,
        sla_deadline: new Date(now.getTime() + slaHours * 3600000).toISOString(),
        created_at: nowIso,
        updated_at: nowIso,
      };

      const { data: created, error } = await supabase.from('cases').insert(insert).select().single();
      if (error) throw error;

      await supabase.from('case_events').insert({
        case_id: created.id,
        actor_id: profile.id,
        actor_name: profile.full_name,
        actor_role: profile.role,
        action: 'submitted',
        to_stage: stages[0]?.label || 'Course Lecturer',
        note: 'Appeal submitted',
        visibility: 'public',
        created_at: nowIso,
      });

      await appendAudit({
        actorEmail: profile.email,
        actorRole: profile.role,
        action: 'SUBMIT_APPEAL',
        targetRef: created.case_ref,
        meta: { course: courseCode, session: sessionTerm, category: issueType },
      });

      await notify(profile.id, {
        title: 'Appeal submitted',
        body: `${created.case_ref} for ${courseCode} is now with the ${stages[0]?.label || 'course lecturer'}.`,
        caseRef: created.case_ref,
      });
      if (stages[0]?.key) {
        await notifyRole(stages[0].key, {
          title: 'New appeal assigned',
          body: `${created.case_ref} · ${courseCode} · ${profile.department || 'Department'}`,
          caseRef: created.case_ref,
        });
      }

      return res.status(201).json({ case: created });
    }

    return fail(res, 405, 'Method not allowed');
  } catch (err) {
    console.error('cases error:', err);
    return res.status(500).json({ error: err.message || 'Unable to process appeals.' });
  }
}
