import supabase from './db-client.js';
import { applyCors, getSettings, getStages, fail } from './helpers.js';

function hoursBetween(a, b) {
  return (new Date(b).getTime() - new Date(a).getTime()) / 3600000;
}

function median(values) {
  if (!values.length) return 0;
  const sorted = [...values].sort((x, y) => x - y);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

export default async function handler(req, res) {
  if (applyCors(req, res)) return;
  try {
    if (req.method !== 'GET') return fail(res, 405, 'Method not allowed');

    const { ref, matric } = req.query;
    const stages = await getStages();

    // ---- Public case tracking (case reference + matric number must both match) ----
    if (ref) {
      const caseRef = String(ref).trim().toUpperCase();
      const matricNo = String(matric || '').trim().toUpperCase();
      if (!matricNo) return fail(res, 400, 'Enter the matriculation number on the appeal.');

      const { data: found, error } = await supabase
        .from('cases')
        .select('*')
        .eq('case_ref', caseRef)
        .maybeSingle();
      if (error) throw error;
      if (!found || String(found.matric_no).toUpperCase() !== matricNo) {
        return fail(res, 404, 'No appeal matches that reference and matriculation number.');
      }

      const { data: events } = await supabase
        .from('case_events')
        .select('action, to_stage, from_stage, note, created_at')
        .eq('case_id', found.id)
        .eq('visibility', 'public')
        .order('created_at', { ascending: true });

      const timeline = stages.map((stage, index) => {
        const event = (events || []).find(
          (e) => e.action === 'advanced' && e.to_stage === stage.label,
        );
        let state = 'upcoming';
        if (found.status === 'Resolved' || index < found.stage_index) state = 'done';
        else if (index === found.stage_index && found.status !== 'Rejected') state = 'current';
        return {
          label: stage.label,
          description: stage.description,
          state,
          at: event ? event.created_at : null,
        };
      });

      return res.status(200).json({
        tracked: {
          case_ref: found.case_ref,
          course_code: found.course_code,
          course_title: found.course_title,
          session_term: found.session_term,
          issue_type: found.issue_type,
          status: found.status,
          department: found.department,
          created_at: found.created_at,
          updated_at: found.updated_at,
          resolved_at: found.resolved_at,
          sla_deadline: found.sla_deadline,
          resolution: found.resolution,
          stage_label:
            found.status === 'Resolved'
              ? 'Resolved'
              : stages[found.stage_index]?.label || 'Under review',
          timeline,
          updates: (events || []).map((e) => ({
            action: e.action,
            stage: e.to_stage,
            note: e.note,
            at: e.created_at,
          })),
        },
      });
    }

    // ---- Public service metrics (aggregates only, no personal data) ----
    const [settings, casesRes, coursesRes, departmentsRes] = await Promise.all([
      getSettings(),
      supabase
        .from('cases')
        .select('status, created_at, resolved_at, sla_deadline, department, issue_type'),
      supabase.from('courses').select('code', { count: 'exact', head: true }),
      supabase.from('departments').select('*').order('faculty', { ascending: true }),
    ]);
    if (casesRes.error) throw casesRes.error;
    if (departmentsRes.error) throw departmentsRes.error;

    const cases = casesRes.data || [];
    const now = Date.now();
    const resolved = cases.filter((c) => c.status === 'Resolved');
    const open = cases.filter((c) => c.status !== 'Resolved' && c.status !== 'Rejected');
    const overdue = open.filter((c) => new Date(c.sla_deadline).getTime() < now);
    const turnaround = resolved
      .filter((c) => c.resolved_at)
      .map((c) => hoursBetween(c.created_at, c.resolved_at));
    const onTime = resolved.filter(
      (c) => c.resolved_at && new Date(c.resolved_at).getTime() <= new Date(c.sla_deadline).getTime(),
    ).length;

    return res.status(200).json({
      metrics: {
        total: cases.length,
        resolved: resolved.length,
        open: open.length,
        overdue: overdue.length,
        resolutionRate: cases.length ? Math.round((resolved.length / cases.length) * 100) : 0,
        onTimeRate: resolved.length ? Math.round((onTime / resolved.length) * 100) : null,
        medianTurnaroundHours: Math.round(median(turnaround)),
        courses: coursesRes.count || 0,
      },
      stages,
      departments: departmentsRes.data || [],
      settings: {
        portal_name: settings.portal_name || 'ResultTrail',
        sla_hours: Number(settings.sla_hours) || 72,
        support_email: settings.support_email || 'records@lasu.edu.ng',
        support_phone: settings.support_phone || '',
        session_current: settings.session_current || '',
      },
    });
  } catch (err) {
    console.error('public error:', err);
    return res.status(500).json({ error: err.message || 'Unable to load portal information.' });
  }
}
