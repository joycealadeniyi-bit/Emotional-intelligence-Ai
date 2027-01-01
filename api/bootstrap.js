import supabase from './db-client.js';
import { applyCors, requireProfile, getSettings, getStages } from './helpers.js';

export default async function handler(req, res) {
  if (applyCors(req, res)) return;
  try {
    const profile = await requireProfile(req, res);
    if (!profile) return;

    const [stages, settings, coursesRes, departmentsRes, unreadRes] = await Promise.all([
      getStages(),
      getSettings(),
      supabase.from('courses').select('*').order('code', { ascending: true }),
      supabase.from('departments').select('*').order('faculty', { ascending: true }),
      supabase
        .from('notifications')
        .select('id', { count: 'exact', head: true })
        .eq('user_id', profile.id)
        .eq('read', false),
    ]);

    if (coursesRes.error) throw coursesRes.error;
    if (departmentsRes.error) throw departmentsRes.error;

    return res.status(200).json({
      profile,
      stages,
      settings,
      courses: coursesRes.data || [],
      departments: departmentsRes.data || [],
      unread: unreadRes.count || 0,
    });
  } catch (err) {
    console.error('bootstrap error:', err);
    return res.status(500).json({ error: err.message || 'Unable to load portal configuration.' });
  }
}
