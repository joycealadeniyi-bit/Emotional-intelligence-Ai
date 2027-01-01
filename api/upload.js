import supabase from './db-client.js';
import { applyCors, requireProfile, readBody, fail } from './helpers.js';

const BUCKET = 'case-evidence';
const MAX_BYTES = 4 * 1024 * 1024;

export default async function handler(req, res) {
  if (applyCors(req, res)) return;
  try {
    const profile = await requireProfile(req, res);
    if (!profile) return;

    if (req.method === 'POST') {
      const body = readBody(req);
      const fileName = String(body.fileName || 'evidence');
      const base64 = String(body.fileBase64 || '');
      const contentType = String(body.contentType || 'application/octet-stream');

      if (!base64) return fail(res, 400, 'No file received.');
      const buffer = Buffer.from(base64, 'base64');
      if (buffer.length > MAX_BYTES) return fail(res, 400, 'Files must be 4 MB or smaller.');

      const safeName = fileName.replace(/[^a-zA-Z0-9._-]/g, '-').slice(-60);
      const path = `${profile.id}/${Date.now()}-${safeName}`;

      const { error } = await supabase.storage.from(BUCKET).upload(path, buffer, {
        contentType,
        upsert: false,
      });
      if (error) throw error;

      return res.status(200).json({ path, name: fileName, type: contentType });
    }

    if (req.method === 'GET') {
      const path = String(req.query.path || '');
      if (!path) return fail(res, 400, 'File path is required.');
      const { data, error } = await supabase.storage.from(BUCKET).createSignedUrl(path, 3600);
      if (error) throw error;
      return res.status(200).json({ url: data.signedUrl });
    }

    return fail(res, 405, 'Method not allowed');
  } catch (err) {
    console.error('upload error:', err);
    return res.status(500).json({ error: err.message || 'Upload failed.' });
  }
}
