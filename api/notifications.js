import supabase from './db-client.js';
import { applyCors, requireProfile, readBody, fail } from './helpers.js';

export default async function handler(req, res) {
  if (applyCors(req, res)) return;
  try {
    const profile = await requireProfile(req, res);
    if (!profile) return;

    if (req.method === 'GET') {
      const { data, error } = await supabase
        .from('notifications')
        .select('*')
        .eq('user_id', profile.id)
        .order('created_at', { ascending: false })
        .limit(60);
      if (error) throw error;
      const rows = data || [];
      return res.status(200).json({
        notifications: rows,
        unread: rows.filter((n) => !n.read).length,
      });
    }

    if (req.method === 'PATCH') {
      const body = readBody(req);
      let query = supabase.from('notifications').update({ read: true }).eq('user_id', profile.id);
      if (body.id) query = query.eq('id', Number(body.id));
      const { error } = await query;
      if (error) throw error;
      return res.status(200).json({ ok: true });
    }

    return fail(res, 405, 'Method not allowed');
  } catch (err) {
    console.error('notifications error:', err);
    return res.status(500).json({ error: err.message || 'Unable to load notifications.' });
  }
}
