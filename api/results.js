import supabase from './db-client.js';
import { applyCors, requireProfile, readBody, fail, gradeForScore, isStaff } from './helpers.js';

export default async function handler(req, res) {
  if (applyCors(req, res)) return;
  try {
    const profile = await requireProfile(req, res);
    if (!profile) return;

    if (req.method === 'GET') {
      const matric = String(req.query.matric || '').trim().toUpperCase();
      if (matric && !isStaff(profile) && matric !== String(profile.matric_no || '').toUpperCase()) {
        return fail(res, 403, 'You can only view your own results.');
      }

      const targetMatric = matric || profile.matric_no;
      if (!targetMatric) return res.status(200).json({ results: [], student: null });

      const { data: results, error } = await supabase
        .from('results')
        .select('*')
        .eq('matric_no', targetMatric)
        .order('session', { ascending: false })
        .order('course_code', { ascending: true });
      if (error) throw error;

      let student = null;
      if (isStaff(profile)) {
        const { data } = await supabase
          .from('profiles')
          .select('id, full_name, matric_no, department, faculty, level, email')
          .eq('matric_no', targetMatric)
          .maybeSingle();
        student = data || null;
      }

      return res.status(200).json({ results: results || [], student, matric: targetMatric });
    }

    if (!['records', 'admin'].includes(profile.role)) {
      return fail(res, 403, 'Only the Exams & Records unit can amend result records.');
    }

    if (req.method === 'POST') {
      const body = readBody(req);
      const matricNo = String(body.matric_no || '').trim().toUpperCase();
      const courseCode = String(body.course_code || '').trim().toUpperCase();
      const session = String(body.session || '').trim();
      const semester = String(body.semester || '').trim();
      const score = Number(body.score);

      if (!matricNo || !courseCode || !session || !semester) {
        return fail(res, 400, 'Matric number, course, session and semester are required.');
      }
      if (!Number.isFinite(score) || score < 0 || score > 100) {
        return fail(res, 400, 'Score must be between 0 and 100.');
      }

      const { data: course } = await supabase
        .from('courses')
        .select('*')
        .eq('code', courseCode)
        .maybeSingle();

      const { grade, point } = gradeForScore(score);
      const { data: student } = await supabase
        .from('profiles')
        .select('id')
        .eq('matric_no', matricNo)
        .maybeSingle();

      const { data: created, error } = await supabase
        .from('results')
        .insert({
          student_id: student?.id || null,
          matric_no: matricNo,
          course_code: courseCode,
          course_title: course?.title || String(body.course_title || ''),
          units: Number(body.units) || course?.units || 3,
          score,
          grade,
          point,
          session,
          semester,
        })
        .select()
        .single();
      if (error) throw error;
      return res.status(201).json({ result: created });
    }

    if (req.method === 'PUT') {
      const body = readBody(req);
      const id = Number(body.id);
      const score = Number(body.score);
      if (!id) return fail(res, 400, 'Result id is required.');
      if (!Number.isFinite(score) || score < 0 || score > 100) {
        return fail(res, 400, 'Score must be between 0 and 100.');
      }
      const { grade, point } = gradeForScore(score);
      const { data: updated, error } = await supabase
        .from('results')
        .update({ score, grade, point })
        .eq('id', id)
        .select()
        .single();
      if (error) throw error;
      return res.status(200).json({ result: updated });
    }

    if (req.method === 'DELETE') {
      const body = readBody(req);
      const id = Number(body.id);
      if (!id) return fail(res, 400, 'Result id is required.');
      const { error } = await supabase.from('results').delete().eq('id', id);
      if (error) throw error;
      return res.status(200).json({ ok: true });
    }

    return fail(res, 405, 'Method not allowed');
  } catch (err) {
    console.error('results error:', err);
    return res.status(500).json({ error: err.message || 'Unable to load results.' });
  }
}
