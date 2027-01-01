import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { CheckCircle2, Circle, Clock, FileSearch, Search } from 'lucide-react';
import { apiGet, query } from '../lib/api';
import { fmtDate, fmtDateTime } from '../lib/format';
import type { TrackedCase } from '../lib/types';
import { PublicLayout } from '../components/Layout';
import { Alert, Badge, Button, Card, Input, Skeleton } from '../components/ui';
import { cx } from '../lib/cx';

export default function TrackCase() {
  const [params, setParams] = useSearchParams();
  const [ref, setRef] = useState(params.get('ref') || '');
  const [matric, setMatric] = useState(params.get('matric') || '');
  const [tracked, setTracked] = useState<TrackedCase | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const lookup = useCallback(async (caseRef: string, matricNo: string) => {
    if (!caseRef || !matricNo) return;
    setLoading(true);
    setError(null);
    setTracked(null);
    try {
      const data = await apiGet<{ tracked: TrackedCase }>(
        `/api/public${query({ ref: caseRef.toUpperCase(), matric: matricNo.toUpperCase() })}`,
      );
      setTracked(data.tracked);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to look up that appeal.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const caseRef = params.get('ref');
    const matricNo = params.get('matric');
    if (caseRef && matricNo) {
      setRef(caseRef);
      setMatric(matricNo);
      lookup(caseRef, matricNo);
    }
  }, [params, lookup]);

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    setParams({ ref: ref.trim().toUpperCase(), matric: matric.trim().toUpperCase() });
  };

  return (
    <PublicLayout>
      <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="text-center">
          <p className="text-xs font-semibold tracking-widest text-gold-600 uppercase dark:text-gold-400">
            Public tracking
          </p>
          <h1 className="mt-2 font-serif text-3xl font-semibold tracking-tight text-slate-900 sm:text-4xl dark:text-white">
            Track an appeal
          </h1>
          <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-slate-600 dark:text-slate-400">
            Enter the reference issued when the appeal was filed and the matriculation number on it. No
            sign-in is required.
          </p>
        </div>

        <Card className="mt-8 p-5 sm:p-6">
          <form onSubmit={submit} className="grid gap-3 sm:grid-cols-[1fr_1fr_auto]">
            <Input
              value={ref}
              onChange={(event) => setRef(event.target.value)}
              placeholder="Appeal reference"
              aria-label="Appeal reference"
              required
            />
            <Input
              value={matric}
              onChange={(event) => setMatric(event.target.value)}
              placeholder="Matriculation number"
              aria-label="Matriculation number"
              required
            />
            <Button type="submit" size="lg" loading={loading} icon={<Search className="h-4 w-4" />}>
              Search
            </Button>
          </form>
        </Card>

        {error ? (
          <div className="mt-6">
            <Alert tone="danger" title="Not found">
              {error}
            </Alert>
          </div>
        ) : null}

        {loading ? (
          <div className="mt-6 space-y-4">
            <Skeleton className="h-28 w-full" />
            <Skeleton className="h-56 w-full" />
          </div>
        ) : null}

        {tracked ? (
          <div className="mt-6 space-y-5">
            <Card className="p-5 sm:p-6">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <p className="font-mono text-sm font-semibold text-brand-700 dark:text-brand-300">
                    {tracked.case_ref}
                  </p>
                  <h2 className="mt-1 font-serif text-xl font-semibold text-slate-900 dark:text-white">
                    {tracked.course_code} — {tracked.course_title}
                  </h2>
                  <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                    {tracked.issue_type} · {tracked.session_term}
                    {tracked.department ? ` · ${tracked.department}` : ''}
                  </p>
                </div>
                <div className="flex flex-col items-start gap-2 sm:items-end">
                  <Badge
                    tone={
                      tracked.status === 'Resolved'
                        ? 'success'
                        : tracked.status === 'Rejected'
                          ? 'danger'
                          : tracked.status === 'Returned'
                            ? 'warning'
                            : 'info'
                    }
                    dot
                  >
                    {tracked.status}
                  </Badge>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Current stage: <span className="font-semibold">{tracked.stage_label}</span>
                  </p>
                </div>
              </div>

              <dl className="mt-5 grid gap-4 border-t border-slate-200/70 pt-5 sm:grid-cols-3 dark:border-slate-800">
                <div>
                  <dt className="text-[11px] font-semibold tracking-wider text-slate-400 uppercase">Filed</dt>
                  <dd className="mt-1 text-sm font-medium text-slate-700 dark:text-slate-200">
                    {fmtDate(tracked.created_at)}
                  </dd>
                </div>
                <div>
                  <dt className="text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
                    Service target
                  </dt>
                  <dd className="mt-1 text-sm font-medium text-slate-700 dark:text-slate-200">
                    {fmtDate(tracked.sla_deadline)}
                  </dd>
                </div>
                <div>
                  <dt className="text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
                    Last update
                  </dt>
                  <dd className="mt-1 text-sm font-medium text-slate-700 dark:text-slate-200">
                    {fmtDate(tracked.updated_at)}
                  </dd>
                </div>
              </dl>

              {tracked.resolution ? (
                <div className="mt-5 rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 text-sm text-emerald-900 dark:border-emerald-500/20 dark:bg-emerald-500/10 dark:text-emerald-200">
                  <p className="font-semibold">Outcome</p>
                  <p className="mt-1 leading-relaxed">{tracked.resolution}</p>
                </div>
              ) : null}
            </Card>

            <Card className="p-5 sm:p-6">
              <h3 className="text-xs font-semibold tracking-widest text-slate-400 uppercase">Approval chain</h3>
              <ol className="mt-5 space-y-4">
                {tracked.timeline.map((step, index) => (
                  <li key={step.label} className="flex gap-3">
                    <div className="flex flex-col items-center">
                      <span
                        className={cx(
                          'flex h-7 w-7 items-center justify-center rounded-full border-2',
                          step.state === 'done'
                            ? 'border-emerald-500 bg-emerald-500 text-white'
                            : step.state === 'current'
                              ? 'border-brand-600 bg-brand-600 text-white'
                              : 'border-slate-300 text-slate-400 dark:border-slate-700',
                        )}
                      >
                        {step.state === 'done' ? (
                          <CheckCircle2 className="h-4 w-4" />
                        ) : step.state === 'current' ? (
                          <Clock className="h-3.5 w-3.5" />
                        ) : (
                          <Circle className="h-3 w-3" />
                        )}
                      </span>
                      {index < tracked.timeline.length - 1 ? (
                        <span className="mt-1 h-8 w-0.5 bg-slate-200 dark:bg-slate-700" />
                      ) : null}
                    </div>
                    <div className="pb-2">
                      <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">{step.label}</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">{step.description}</p>
                      {step.at ? (
                        <p className="mt-1 text-[11px] text-slate-400">Reached {fmtDate(step.at)}</p>
                      ) : null}
                    </div>
                  </li>
                ))}
              </ol>
            </Card>

            <Card className="p-5 sm:p-6">
              <h3 className="text-xs font-semibold tracking-widest text-slate-400 uppercase">Updates</h3>
              <ul className="mt-4 space-y-3">
                {tracked.updates.map((update, index) => (
                  <li key={`${update.at}-${index}`} className="flex gap-3 text-sm">
                    <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-brand-500" />
                    <div>
                      <p className="font-medium text-slate-800 dark:text-slate-200">
                        {update.action.charAt(0).toUpperCase() + update.action.slice(1)}
                        {update.stage ? ` · ${update.stage}` : ''}
                      </p>
                      {update.note ? (
                        <p className="mt-0.5 text-slate-600 dark:text-slate-400">{update.note}</p>
                      ) : null}
                      <p className="mt-0.5 text-[11px] text-slate-400">{fmtDateTime(update.at)}</p>
                    </div>
                  </li>
                ))}
              </ul>
            </Card>
          </div>
        ) : null}

        {!tracked && !loading && !error ? (
          <div className="mt-10 text-center text-sm text-slate-500">
            <FileSearch className="mx-auto h-8 w-8 text-slate-300 dark:text-slate-700" />
            <p className="mt-3">Enter a reference above to see the status of an appeal.</p>
          </div>
        ) : null}
      </div>
    </PublicLayout>
  );
}
