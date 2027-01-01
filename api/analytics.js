import supabase from './db-client.js';
import { applyCors, requireProfile, getStages, fail, isStaff } from './helpers.js';

function hoursBetween(a, b) {
  return (new Date(b).getTime() - new Date(a).getTime()) / 3600000;
}

function median(values) {
  if (!values.length) return 0;
  const sorted = [...values].sort((x, y) => x - y);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

function countBy(rows, key) {
  const map = {};
  rows.forEach((row) => {
    const value = row[key] || 'Unspecified';
    map[value] = (map[value] || 0) + 1;
  });
  return Object.entries(map)
    .map(([label, count]) => ({ label, count }))
    .sort((a, b) => b.count - a.count);
}

export default async function handler(req, res) {
  if (applyCors(req, res)) return;
  try {
    const profile = await requireProfile(req, res);
    if (!profile) return;
    if (!isStaff(profile)) return fail(res, 403, 'Analytics are restricted to staff.');
    if (req.method !== 'GET') return fail(res, 405, 'Method not allowed');

    const [stages, casesRes, eventsRes] = await Promise.all([
      getStages(),
      supabase.from('cases').select('*'),
      supabase.from('case_events').select('*').order('created_at', { ascending: true }),
    ]);
    if (casesRes.error) throw casesRes.error;
    if (eventsRes.error) throw eventsRes.error;

    const cases = casesRes.data || [];
    const events = eventsRes.data || [];
    const now = Date.now();

    const resolved = cases.filter((c) => c.status === 'Resolved');
    const rejected = cases.filter((c) => c.status === 'Rejected');
    const returned = cases.filter((c) => c.status === 'Returned');
    const open = cases.filter((c) => c.status !== 'Resolved' && c.status !== 'Rejected');
    const overdue = open.filter((c) => new Date(c.sla_deadline).getTime() < now);

    const turnaround = resolved
      .filter((c) => c.resolved_at)
      .map((c) => hoursBetween(c.created_at, c.resolved_at));
    const onTime = resolved.filter(
      (c) => c.resolved_at && new Date(c.resolved_at).getTime() <= new Date(c.sla_deadline).getTime(),
    ).length;

    // Time spent at each stage (from consecutive events on the same case).
    const byCase = {};
    events.forEach((event) => {
      (byCase[event.case_id] = byCase[event.case_id] || []).push(event);
    });
    const stageDurations = {};
    Object.values(byCase).forEach((list) => {
      for (let i = 1; i < list.length; i += 1) {
        const previous = list[i - 1];
        const current = list[i];
        const stageLabel = previous.to_stage || previous.from_stage;
        if (!stageLabel) continue;
        if (!['advanced', 'resolved', 'rejected', 'returned'].includes(current.action)) continue;
        const hours = hoursBetween(previous.created_at, current.created_at);
        if (hours < 0) continue;
        (stageDurations[stageLabel] = stageDurations[stageLabel] || []).push(hours);
      }
    });
    const stagePerformance = stages.map((stage) => {
      const samples = stageDurations[stage.label] || [];
      return {
        label: stage.label,
        role: stage.key,
        cases: samples.length,
        avgHours: samples.length ? Math.round(samples.reduce((s, v) => s + v, 0) / samples.length) : 0,
        medianHours: Math.round(median(samples)),
      };
    });

    // Eight week trend.
    const weeks = [];
    for (let i = 7; i >= 0; i -= 1) {
      const end = new Date(now - i * 7 * 86400000);
      const start = new Date(end.getTime() - 7 * 86400000);
      weeks.push({
        label: end.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }),
        start: start.getTime(),
        end: end.getTime(),
        created: 0,
        resolved: 0,
      });
    }
    cases.forEach((c) => {
      const created = new Date(c.created_at).getTime();
      const resolvedAt = c.resolved_at ? new Date(c.resolved_at).getTime() : null;
      weeks.forEach((week) => {
        if (created > week.start && created <= week.end) week.created += 1;
        if (resolvedAt && resolvedAt > week.start && resolvedAt <= week.end) week.resolved += 1;
      });
    });

    const openByStage = stages.map((stage) => ({
      label: stage.label,
      count: open.filter((c) => stages[c.stage_index]?.key === stage.key).length,
    }));

    return res.status(200).json({
      totals: {
        total: cases.length,
        open: open.length,
        resolved: resolved.length,
        rejected: rejected.length,
        returned: returned.length,
        overdue: overdue.length,
        escalated: cases.filter((c) => c.escalated).length,
        resolutionRate: cases.length ? Math.round((resolved.length / cases.length) * 100) : 0,
        onTimeRate: resolved.length ? Math.round((onTime / resolved.length) * 100) : null,
        avgTurnaroundHours: turnaround.length
          ? Math.round(turnaround.reduce((s, v) => s + v, 0) / turnaround.length)
          : 0,
        medianTurnaroundHours: Math.round(median(turnaround)),
      },
      byDepartment: countBy(cases, 'department').slice(0, 8),
      byIssueType: countBy(cases, 'issue_type'),
      byCourse: countBy(cases, 'course_code').slice(0, 8),
      byStatus: countBy(cases, 'status'),
      openByStage,
      stagePerformance,
      trend: weeks.map(({ label, created, resolved: r }) => ({ label, created, resolved: r })),
    });
  } catch (err) {
    console.error('analytics error:', err);
    return res.status(500).json({ error: err.message || 'Unable to compute analytics.' });
  }
}
