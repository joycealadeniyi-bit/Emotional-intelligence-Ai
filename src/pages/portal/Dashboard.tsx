import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  Award,
  CheckCircle2,
  Clock,
  FilePlus2,
  Layers,
  ListChecks,
  ArrowRight,
} from 'lucide-react';
import { apiGet } from '../../lib/api';
import { classify, calculateGpa, nextClassification } from '../../lib/academic';
import { canActOn, slaInfo, stageLabel } from '../../lib/format';
import { ROLE_META } from '../../lib/constants';
import type { ResultRow } from '../../lib/types';
import { useAuth } from '../../context/AuthContext';
import { useCases } from '../../context/CasesContext';
import { Button, Card, CardHeader, EmptyState, PageHeader, Skeleton } from '../../components/ui';
import { CaseDetailModal, CaseTable } from '../../components/cases';
import { ProgressRing, StatTile } from '../../components/charts';

export default function Dashboard() {
  const { profile } = useAuth();
  if (!profile) return null;
  return profile.role === 'student' ? <StudentDashboard /> : <StaffDashboard />;
}

function StudentDashboard() {
  const { profile, stages } = useAuth();
  const { cases, loading, refresh } = useCases();
  const [results, setResults] = useState<ResultRow[]>([]);
  const [resultsLoading, setResultsLoading] = useState(true);
  const [selected, setSelected] = useState<number | null>(null);
  const navigate = useNavigate();

  useEffect(() => {
    apiGet<{ results: ResultRow[] }>('/api/results')
      .then((data) => setResults(data.results))
      .catch(() => setResults([]))
      .finally(() => setResultsLoading(false));
  }, []);

  const open = cases.filter((c) => c.status === 'In Review');
  const returned = cases.filter((c) => c.status === 'Returned');
  const resolved = cases.filter((c) => c.status === 'Resolved');
  const cgpa = calculateGpa(results);
  const classification = classify(cgpa);
  const next = nextClassification(cgpa);

  return (
    <div>
      <PageHeader
        eyebrow="Student portal"
        title={`Welcome back, ${profile?.full_name?.split(' ')[0] || 'student'}`}
        subtitle="Track your result appeals and academic standing in one place."
        actions={
          <Button onClick={() => navigate('/portal/appeals/new')} icon={<FilePlus2 className="h-4 w-4" />}>
            New appeal
          </Button>
        }
      />

      {returned.length ? (
        <div className="mb-6 rounded-2xl border border-amber-200 bg-amber-50/70 p-4 dark:border-amber-500/20 dark:bg-amber-500/10">
          <p className="text-sm font-semibold text-amber-900 dark:text-amber-200">
            {returned.length} appeal{returned.length > 1 ? 's' : ''} need your response
          </p>
          <p className="mt-1 text-sm text-amber-800/90 dark:text-amber-200/80">
            Open the appeal to read what was requested and reply so it can continue.
          </p>
        </div>
      ) : null}

      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <StatTile
          label="Open appeals"
          value={loading ? '—' : open.length}
          meta="In the approval chain"
          icon={<Clock className="h-5 w-5" />}
          tone="brand"
        />
        <StatTile
          label="Awaiting response"
          value={loading ? '—' : returned.length}
          meta="Returned to you"
          icon={<AlertTriangle className="h-5 w-5" />}
          tone={returned.length ? 'warning' : 'brand'}
        />
        <StatTile
          label="Resolved"
          value={loading ? '—' : resolved.length}
          meta="Closed appeals"
          icon={<CheckCircle2 className="h-5 w-5" />}
          tone="success"
        />
        <StatTile
          label="Current CGPA"
          value={resultsLoading ? '—' : cgpa.toFixed(2)}
          meta={classification.short}
          icon={<Award className="h-5 w-5" />}
          tone="gold"
        />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader
            title="Recent appeals"
            subtitle="Select an appeal to see its full history"
            action={
              <Link
                to="/portal/appeals"
                className="inline-flex items-center gap-1 text-xs font-semibold text-brand-700 hover:underline dark:text-brand-300"
              >
                View all <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            }
          />
          <CaseTable
            records={cases.slice(0, 6)}
            loading={loading}
            onSelect={(record) => setSelected(record.id)}
            emptyTitle="No appeals yet"
            emptyDescription="File your first result appeal and follow it through every stage."
            action={
              <Button onClick={() => navigate('/portal/appeals/new')} size="sm">
                New appeal
              </Button>
            }
          />
        </Card>

        <div className="space-y-6">
          <Card className="p-5">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">Academic standing</h3>
            {resultsLoading ? (
              <Skeleton className="mt-4 h-32 w-full" />
            ) : results.length ? (
              <div className="mt-4 flex items-center gap-5">
                <ProgressRing
                  value={cgpa}
                  color={cgpa >= 4.5 ? '#c9a227' : '#0f4f99'}
                  caption="/ 5.00"
                />
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">{classification.label}</p>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    {results.length} recorded courses
                  </p>
                  {next ? (
                    <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">
                      <span className="font-semibold text-gold-600 dark:text-gold-400">
                        +{next.gap.toFixed(2)}
                      </span>{' '}
                      to reach {next.label}
                    </p>
                  ) : (
                    <p className="mt-3 text-xs text-slate-500">Highest classification attained.</p>
                  )}
                </div>
              </div>
            ) : (
              <p className="mt-4 text-sm text-slate-500">
                No results have been published to your record yet.
              </p>
            )}
          </Card>

          <Card className="p-5">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">How an appeal travels</h3>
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
          </Card>
        </div>
      </div>

      <CaseDetailModal caseId={selected} onClose={() => setSelected(null)} onChanged={refresh} />
    </div>
  );
}

function StaffDashboard() {
  const { profile, stages } = useAuth();
  const { cases, loading, refresh } = useCases();
  const [selected, setSelected] = useState<number | null>(null);
  const navigate = useNavigate();

  const role = profile?.role || 'lecturer';
  const actionable = useMemo(() => cases.filter((c) => canActOn(c, stages, role)), [cases, stages, role]);
  const open = cases.filter((c) => c.status !== 'Resolved' && c.status !== 'Rejected');
  const overdue = open.filter((c) => slaInfo(c).overdue);
  const resolved = cases.filter((c) => c.status === 'Resolved');

  const health = [
    { label: 'Resolved', count: resolved.length, color: 'bg-emerald-500' },
    {
      label: 'On track',
      count: open.filter((c) => slaInfo(c).tone === 'success').length,
      color: 'bg-brand-500',
    },
    {
      label: 'Approaching target',
      count: open.filter((c) => slaInfo(c).tone === 'warning').length,
      color: 'bg-amber-500',
    },
    { label: 'Overdue', count: overdue.length, color: 'bg-rose-500' },
  ];
  const total = cases.length || 1;

  return (
    <div>
      <PageHeader
        eyebrow={ROLE_META[role].label}
        title={`${ROLE_META[role].label} dashboard`}
        subtitle={ROLE_META[role].description}
        actions={
          <Button onClick={() => navigate('/portal/queue')} icon={<ListChecks className="h-4 w-4" />}>
            Open review queue
          </Button>
        }
      />

      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <StatTile
          label="Awaiting your action"
          value={loading ? '—' : actionable.length}
          meta="At your stage"
          icon={<Clock className="h-5 w-5" />}
          tone={actionable.length ? 'warning' : 'brand'}
        />
        <StatTile
          label="Open appeals"
          value={loading ? '—' : open.length}
          meta="In the approval chain"
          icon={<Layers className="h-5 w-5" />}
          tone="brand"
        />
        <StatTile
          label="Overdue"
          value={loading ? '—' : overdue.length}
          meta="Past service target"
          icon={<AlertTriangle className="h-5 w-5" />}
          tone={overdue.length ? 'danger' : 'brand'}
        />
        <StatTile
          label="Resolved"
          value={loading ? '—' : resolved.length}
          meta="Closed appeals"
          icon={<CheckCircle2 className="h-5 w-5" />}
          tone="success"
        />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader
            title="Awaiting your action"
            subtitle={`Appeals currently at the ${ROLE_META[role].label} stage`}
            action={
              <Link
                to="/portal/queue"
                className="inline-flex items-center gap-1 text-xs font-semibold text-brand-700 hover:underline dark:text-brand-300"
              >
                Full queue <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            }
          />
          {actionable.length || loading ? (
            <CaseTable records={actionable.slice(0, 8)} loading={loading} onSelect={(r) => setSelected(r.id)} />
          ) : (
            <EmptyState
              icon={<CheckCircle2 className="h-6 w-6" />}
              title="Nothing is waiting on you"
              description="Appeals assigned to your stage will appear here as soon as they arrive."
            />
          )}
        </Card>

        <div className="space-y-6">
          <Card className="p-5">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">Service health</h3>
            <ul className="mt-4 space-y-3">
              {health.map((row) => (
                <li key={row.label}>
                  <div className="mb-1.5 flex items-center justify-between text-sm">
                    <span className="text-slate-600 dark:text-slate-300">{row.label}</span>
                    <span className="tabular font-semibold text-slate-900 dark:text-slate-100">{row.count}</span>
                  </div>
                  <div className="h-1.5 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${row.color}`}
                      style={{ width: `${Math.min(100, (row.count / total) * 100)}%` }}
                    />
                  </div>
                </li>
              ))}
            </ul>
          </Card>

          <Card className="p-5">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">Load by stage</h3>
            <ul className="mt-4 space-y-2.5">
              {stages.map((stage) => {
                const count = open.filter((c) => stageLabel(c, stages) === stage.label).length;
                return (
                  <li key={stage.key} className="flex items-center justify-between text-sm">
                    <span className="text-slate-600 dark:text-slate-300">{stage.label}</span>
                    <span className="tabular rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-200">
                      {count}
                    </span>
                  </li>
                );
              })}
            </ul>
          </Card>
        </div>
      </div>

      <CaseDetailModal caseId={selected} onClose={() => setSelected(null)} onChanged={refresh} />
    </div>
  );
}
