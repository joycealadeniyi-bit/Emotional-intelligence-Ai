import supabase from './db-client.js';
import { applyCors, requireProfile, appendAudit, readBody, fail, getSettings, getStages } from './helpers.js';

export default async function handler(req, res) {
  if (applyCors(req, res)) return;
  try {
    const profile = await requireProfile(req, res);
    if (!profile) return;
    if (profile.role !== 'admin') return fail(res, 403, 'Administrator access required.');

    if (req.method === 'GET') {
      const [usersRes, coursesRes, settings, stages] = await Promise.all([
        supabase.from('profiles').select('*').order('role', { ascending: true }).order('full_name', { ascending: true }),
        supabase.from('courses').select('*').order('code', { ascending: true }),
        getSettings(),
        getStages(),
      ]);
      if (usersRes.error) throw usersRes.error;
      if (coursesRes.error) throw coursesRes.error;
      return res.status(200).json({
        users: usersRes.data || [],
        courses: coursesRes.data || [],
        settings,
        stages,
      });
    }

    const body = readBody(req);
    const kind = String(body.kind || '');

    if (req.method === 'PUT' && kind === 'settings') {
      const values = body.values || {};
      const allowed = ['sla_hours', 'escalation_email', 'support_email', 'support_phone', 'portal_name', 'session_current'];
      for (const key of allowed) {
        if (!(key in values)) continue;
        const value = key === 'sla_hours' ? Math.max(1, Math.min(720, Number(values[key]) || 72)) : values[key];
        const { error } = await supabase
          .from('settings')
          .upsert({ key, value, updated_at: new Date().toISOString() }, { onConflict: 'key' });
        if (error) throw error;
      }
      await appendAudit({
        actorEmail: profile.email,
        actorRole: profile.role,
        action: 'UPDATE_SETTINGS',
        targetRef: 'CONFIG',
        meta: values,
      });
      return res.status(200).json({ ok: true });
    }

    if (req.method === 'PUT' && kind === 'stages') {
      const stages = Array.isArray(body.stages) ? body.stages : [];
      if (!stages.length) return fail(res, 400, 'The workflow needs at least one stage.');
      if (stages.length > 8) return fail(res, 400, 'A workflow can have at most eight stages.');

      const validRoles = ['lecturer', 'adviser', 'hod', 'dean', 'records', 'admin'];
      const seen = new Set();
      for (const stage of stages) {
        if (!validRoles.includes(stage.key)) return fail(res, 400, `Unknown stage role: ${stage.key}`);
        if (seen.has(stage.key)) return fail(res, 400, 'Each role can appear only once in the workflow.');
        seen.add(stage.key);
      }

      const { error: deleteError } = await supabase.from('workflow_stages').delete().gt('id', 0);
      if (deleteError) throw deleteError;

      const rows = stages.map((stage, index) => ({
        position: index + 1,
        key: stage.key,
        label: String(stage.label || stage.key).slice(0, 80),
        description: String(stage.description || '').slice(0, 200),
        sla_share: Number(stage.sla_share) || 0,
      }));
      const { error } = await supabase.from('workflow_stages').insert(rows);
      if (error) throw error;

      await appendAudit({
        actorEmail: profile.email,
        actorRole: profile.role,
        action: 'UPDATE_WORKFLOW',
        targetRef: 'CONFIG',
        meta: { stages: rows.map((r) => r.key) },
      });
      return res.status(200).json({ ok: true });
    }

    if (req.method === 'PUT' && kind === 'user') {
      const id = body.id;
      if (!id) return fail(res, 400, 'User id is required.');
      const changes = {};
      if (body.role) changes.role = body.role;
      if (typeof body.active === 'boolean') changes.active = body.active;
      if (typeof body.staff_title === 'string') changes.staff_title = body.staff_title;
      if (typeof body.department === 'string') changes.department = body.department;
      if (typeof body.faculty === 'string') changes.faculty = body.faculty;
      const { data, error } = await supabase.from('profiles').update(changes).eq('id', id).select().single();
      if (error) throw error;
      await appendAudit({
        actorEmail: profile.email,
        actorRole: profile.role,
        action: 'UPDATE_USER',
        targetRef: data.email,
        meta: changes,
      });
      return res.status(200).json({ user: data });
    }

    if (req.method === 'POST' && kind === 'course') {
      const code = String(body.code || '').trim().toUpperCase();
      if (!code || !body.title) return fail(res, 400, 'Course code and title are required.');
      const { data, error } = await supabase
        .from('courses')
        .insert({
          code,
          title: String(body.title).trim(),
          units: Number(body.units) || 3,
          department: body.department || null,
          level: body.level || null,
          lecturer_name: body.lecturer_name || null,
        })
        .select()
        .single();
      if (error) throw error;
      await appendAudit({
        actorEmail: profile.email,
        actorRole: profile.role,
        action: 'CREATE_COURSE',
        targetRef: code,
        meta: { title: data.title },
      });
      return res.status(201).json({ course: data });
    }

    if (req.method === 'PUT' && kind === 'course') {
      const id = Number(body.id);
      if (!id) return fail(res, 400, 'Course id is required.');
      const { data, error } = await supabase
        .from('courses')
        .update({
          title: body.title,
          units: Number(body.units) || 3,
          department: body.department,
          level: body.level,
          lecturer_name: body.lecturer_name,
        })
        .eq('id', id)
        .select()
        .single();
      if (error) throw error;
      return res.status(200).json({ course: data });
    }

    if (req.method === 'DELETE' && kind === 'course') {
      const id = Number(body.id);
      if (!id) return fail(res, 400, 'Course id is required.');
      const { error } = await supabase.from('courses').delete().eq('id', id);
      if (error) throw error;
      return res.status(200).json({ ok: true });
    }

    return fail(res, 400, 'Unsupported administration request.');
  } catch (err) {
    console.error('admin error:', err);
    return res.status(500).json({ error: err.message || 'Administration request failed.' });
  }
}
