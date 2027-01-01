import supabase from './db-client.js';
import { applyCors, requireProfile, readBody, fail } from './helpers.js';

export default async function handler(req, res) {
  if (applyCors(req, res)) return;
  try {
    const profile = await requireProfile(req, res);
    if (!profile) return;

    if (req.method === 'GET') {
      return res.status(200).json({ profile });
    }

    if (req.method === 'PUT') {
      const body = readBody(req);
      const changes = {};

      if (typeof body.full_name === 'string') {
        const name = body.full_name.trim();
        if (name.length < 3) return fail(res, 400, 'Enter your full name.');
        changes.full_name = name;
      }
      if (typeof body.phone === 'string') changes.phone = body.phone.trim() || null;

      if (profile.role === 'student') {
        if (typeof body.matric_no === 'string') {
          const matric = body.matric_no.trim().toUpperCase();
          if (!/^[A-Z0-9/]{6,15}$/.test(matric)) {
            return fail(res, 400, 'Enter a valid matriculation number.');
          }
          const { data: clash } = await supabase
            .from('profiles')
            .select('id')
            .eq('matric_no', matric)
            .neq('id', profile.id)
            .maybeSingle();
          if (clash) return fail(res, 409, 'That matriculation number is already registered.');
          changes.matric_no = matric;
        }
        if (typeof body.department === 'string') changes.department = body.department || null;
        if (typeof body.faculty === 'string') changes.faculty = body.faculty || null;
        if (typeof body.level === 'string') changes.level = body.level || null;
      }

      if (!Object.keys(changes).length) return fail(res, 400, 'Nothing to update.');

      const { data, error } = await supabase
        .from('profiles')
        .update(changes)
        .eq('id', profile.id)
        .select()
        .single();
      if (error) throw error;

      return res.status(200).json({ profile: data });
    }

    return fail(res, 405, 'Method not allowed');
  } catch (err) {
    console.error('profile error:', err);
    return res.status(500).json({ error: err.message || 'Unable to update your profile.' });
  }
}
