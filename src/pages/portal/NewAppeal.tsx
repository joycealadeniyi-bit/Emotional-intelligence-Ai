import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CheckCircle2, FilePlus2, Paperclip, Upload, X } from 'lucide-react';
import { apiSend } from '../../lib/api';
import { ISSUE_TYPES, SESSION_TERMS } from '../../lib/constants';
import { useAuth } from '../../context/AuthContext';
import { useCases } from '../../context/CasesContext';
import { useToast } from '../../context/ToastContext';
import { Alert, Button, Card, Field, Input, PageHeader, Select, Textarea } from '../../components/ui';

export default function NewAppeal() {
  const { profile, courses, stages, settings } = useAuth();
  const { refresh } = useCases();
  const { push } = useToast();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    course_code: '',
    session_term: settings.session_current || SESSION_TERMS[0],
    issue_type: ISSUE_TYPES[0],
    details: '',
  });
  const [evidence, setEvidence] = useState<{ path: string; name: string; type: string } | null>(null);
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);

  const update = (key: string, value: string) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => ({ ...prev, [key]: '' }));
  };

  const handleFile = (file: File) => {
    if (file.size > 4 * 1024 * 1024) {
      push('Files must be 4 MB or smaller.', 'error');
      return;
    }
    setUploading(true);
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const base64 = String(reader.result).split(',')[1];
        const uploaded = await apiSend<{ path: string; name: string; type: string }>('/api/upload', 'POST', {
          fileName: file.name,
          fileBase64: base64,
          contentType: file.type,
        });
        setEvidence(uploaded);
        push('Document attached.', 'success');
      } catch (err) {
        push(err instanceof Error ? err.message : 'Upload failed.', 'error');
      } finally {
        setUploading(false);
      }
    };
    reader.readAsDataURL(file);
  };

  const validate = () => {
    const next: Record<string, string> = {};
    if (!form.course_code) next.course_code = 'Select the course this appeal relates to.';
    if (!form.session_term) next.session_term = 'Select the session and semester.';
    if (form.details.trim().length < 20) {
      next.details = 'Describe the discrepancy in at least 20 characters.';
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setFormError(null);
    if (!validate()) return;
    setSubmitting(true);
    try {
      const response = await apiSend<{ case: { case_ref: string } }>('/api/cases', 'POST', {
        ...form,
        evidence_path: evidence?.path,
        evidence_name: evidence?.name,
        evidence_type: evidence?.type,
      });
      await refresh();
      push(`Appeal ${response.case.case_ref} submitted.`, 'success');
      navigate(`/portal/appeals?ref=${response.case.case_ref}`);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to submit this appeal.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div>
      <PageHeader
        eyebrow="Appeals"
        title="File a result appeal"
        subtitle="Give the exact course, session and the scores involved so reviewers can verify quickly."
      />

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="p-5 sm:p-6 lg:col-span-2">
          {formError ? (
            <div className="mb-5">
              <Alert tone="danger">{formError}</Alert>
            </div>
          ) : null}

          <form onSubmit={submit} className="space-y-5" noValidate>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Course" required error={errors.course_code}>
                <Select
                  value={form.course_code}
                  onChange={(event) => update('course_code', event.target.value)}
                  required
                >
                  <option value="">Select course</option>
                  {courses.map((course) => (
                    <option key={course.id} value={course.code}>
                      {course.code} — {course.title}
                    </option>
                  ))}
                </Select>
              </Field>

              <Field label="Session and semester" required error={errors.session_term}>
                <Select value={form.session_term} onChange={(event) => update('session_term', event.target.value)}>
                  {SESSION_TERMS.map((term) => (
                    <option key={term} value={term}>
                      {term}
                    </option>
                  ))}
                </Select>
              </Field>
            </div>

            <Field label="Category" required>
              <Select value={form.issue_type} onChange={(event) => update('issue_type', event.target.value)}>
                {ISSUE_TYPES.map((type) => (
                  <option key={type} value={type}>
                    {type}
                  </option>
                ))}
              </Select>
            </Field>

            <Field
              label="Statement of complaint"
              required
              error={errors.details}
              hint={`${form.details.trim().length}/4000 characters — include what was published and what you expected.`}
            >
              <Textarea
                value={form.details}
                onChange={(event) => update('details', event.target.value)}
                maxLength={4000}
                placeholder="State what was published, what you believe is correct, and the scores involved."
                className="min-h-[160px]"
                required
              />
            </Field>

            <div>
              <p className="mb-1.5 text-xs font-semibold tracking-wide text-slate-600 uppercase dark:text-slate-300">
                Supporting document
              </p>
              {evidence ? (
                <div className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 dark:border-slate-700 dark:bg-slate-800/60">
                  <span className="flex min-w-0 items-center gap-2 text-sm text-slate-700 dark:text-slate-200">
                    <Paperclip className="h-4 w-4 shrink-0 text-brand-600" />
                    <span className="truncate">{evidence.name}</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => setEvidence(null)}
                    className="rounded-lg p-1 text-slate-400 hover:bg-slate-200 hover:text-slate-600 dark:hover:bg-slate-700"
                    aria-label="Remove attachment"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              ) : (
                <label className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-slate-300 px-4 py-8 text-center transition hover:border-brand-400 hover:bg-brand-50/40 dark:border-slate-700 dark:hover:border-brand-500">
                  <Upload className="h-5 w-5 text-slate-400" />
                  <span className="text-sm font-medium text-slate-700 dark:text-slate-200">
                    {uploading ? 'Uploading…' : 'Attach a PDF or image'}
                  </span>
                  <span className="text-xs text-slate-400">Maximum 4 MB</span>
                  <input
                    type="file"
                    accept="image/*,application/pdf"
                    className="hidden"
                    onChange={(event) => {
                      const file = event.target.files?.[0];
                      if (file) handleFile(file);
                      event.target.value = '';
                    }}
                  />
                </label>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-3 border-t border-slate-200/80 pt-5 dark:border-slate-800">
              <Button type="submit" size="lg" loading={submitting} icon={<FilePlus2 className="h-4 w-4" />}>
                Submit appeal
              </Button>
              <Button type="button" variant="ghost" size="lg" onClick={() => navigate('/portal/appeals')}>
                Cancel
              </Button>
              <span className="ml-auto text-xs text-slate-500">
                Filing as {profile?.full_name} · {profile?.matric_no}
              </span>
            </div>
          </form>
        </Card>

        <div className="space-y-5">
          <Card className="p-5">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">What happens next</h3>
            <ol className="mt-4 space-y-3">
              {stages.map((stage, index) => (
                <li key={stage.key} className="flex gap-3">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-brand-50 text-xs font-semibold text-brand-700 dark:bg-brand-500/10 dark:text-brand-300">
                    {index + 1}
                  </span>
                  <div>
                    <p className="text-sm font-medium text-slate-800 dark:text-slate-200">{stage.label}</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">{stage.description}</p>
                  </div>
                </li>
              ))}
            </ol>
            <p className="mt-4 rounded-xl bg-slate-50 p-3 text-xs leading-relaxed text-slate-600 dark:bg-slate-800/60 dark:text-slate-300">
              The whole chain is expected to conclude within{' '}
              <span className="font-semibold">{Number(settings.sla_hours) || 72} hours</span> of submission.
            </p>
          </Card>

          <Card className="p-5">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">Before you submit</h3>
            <ul className="mt-3 space-y-2.5 text-sm text-slate-600 dark:text-slate-300">
              {[
                'Check the published result once more for the exact course and session.',
                'Quote the scores involved — reviewers verify against the course record.',
                'Attach evidence if you have it. Appeals with evidence move faster.',
                'One open appeal per course and session is allowed at a time.',
              ].map((item) => (
                <li key={item} className="flex gap-2.5">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                  {item}
                </li>
              ))}
            </ul>
          </Card>

          <Card className="p-5">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">Your details</h3>
            <dl className="mt-3 space-y-2 text-sm">
              <div className="flex justify-between gap-3">
                <dt className="text-slate-500">Matric number</dt>
                <dd className="font-mono font-medium text-slate-800 dark:text-slate-200">{profile?.matric_no}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-slate-500">Department</dt>
                <dd className="text-right font-medium text-slate-800 dark:text-slate-200">
                  {profile?.department || '—'}
                </dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-slate-500">Level</dt>
                <dd className="font-medium text-slate-800 dark:text-slate-200">{profile?.level || '—'}</dd>
              </div>
            </dl>
            <p className="mt-3 text-xs text-slate-400">
              Wrong details? Update them in your profile before filing.
            </p>
          </Card>
        </div>
      </div>
    </div>
  );
}
