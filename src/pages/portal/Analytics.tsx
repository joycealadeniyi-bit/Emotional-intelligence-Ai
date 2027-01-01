import { useCallback, useEffect, useState } from 'react';
import { AlertTriangle, CheckCircle2, Clock, Layers, RefreshCw, TrendingUp } from 'lucide-react';
import { apiGet } from '../../lib/api';
import type { AnalyticsData } from '../../lib/types';
import { Button, Card, CardHeader, PageHeader, Skeleton } from '../../components/ui';
import { BarList, DonutChart, StatTile, TrendChart } from '../../components/charts';
import { formatHours } from '../../lib/format';

export default function Analytics() {
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(() => {
    setLoading(true);
    apiGet<AnalyticsData>('/api/analytics')
      .then(setData)
      .catch((err) => setError(err instanceof Error ? err.message : 'Unable to load analytics.'))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  if (loading) {
    return (
      <div className="space-y-5">
        <Skeleton className="h-10 w-56" />
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[0, 1, 2, 3].map((item) => (
            <Skeleton key={item} className="h-28" />
          ))}
        </div>
        <Skeleton className="h-72 w-full" />
      </div>
    );
  }

  if (error || !data) {
    return (
      <Card className="p-8 text-center">
        <p className="text-sm text-rose-600 dark:text-rose-400">{error}</p>
        <Button className="mt-4" variant="outline" onClick={load}>
          Try again
        </Button>
      </Card>
    );
  }

  const { totals } = data;
  const statusSegments = [
    { label: 'Resolved', value: totals.resolved, color: '#10b981' },
    { label: 'In review', value: totals.open - totals.returned, color: '#0f4f99' },
    { label: 'Returned', value: totals.returned, color: '#f59e0b' },
    { label: 'Rejected', value: totals.rejected, color: '#f43f5e' },
  ].filter((segment) => segment.value > 0);

  return (
    <div>
      <PageHeader
        eyebrow="Insights"
        title="Analytics"
        subtitle="Performance of the appeal pipeline across departments and stages."
        actions={
          <Button variant="outline" onClick={load} icon={<RefreshCw className="h-4 w-4" />}>
            Refresh
          </Button>
        }
      />

      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <StatTile
          label="Appeals on record"
          value={totals.total}
          meta={`${totals.escalated} escalated`}
          icon={<Layers className="h-5 w-5" />}
        />
        <StatTile
          label="Resolution rate"
          value={`${totals.resolutionRate}%`}
          meta={`${totals.resolved} resolved`}
          icon={<TrendingUp className="h-5 w-5" />}
          tone="success"
        />
        <StatTile
          label="Within target"
          value={totals.onTimeRate == null ? '—' : `${totals.onTimeRate}%`}
          meta={totals.resolved ? `Median ${formatHours(totals.medianTurnaroundHours)} turnaround` : 'No resolved appeals yet'}
          icon={<CheckCircle2 className="h-5 w-5" />}
          tone="gold"
        />
        <StatTile
          label="Overdue"
          value={totals.overdue}
          meta={`${totals.open} open appeals`}
          icon={<AlertTriangle className="h-5 w-5" />}
          tone={totals.overdue ? 'danger' : 'brand'}
        />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <Card className="p-5 lg:col-span-1">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">Status distribution</h3>
          <div className="mt-5">
            <DonutChart
              segments={statusSegments}
              centerValue={totals.total}
              centerLabel="Appeals"
            />
          </div>
        </Card>

        <Card className="p-5 lg:col-span-2">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">Eight-week activity</h3>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">Appeals filed and resolved per week</p>
          <div className="mt-5">
            <TrendChart data={data.trend} />
          </div>
        </Card>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <Card className="p-5">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">By department</h3>
          <div className="mt-4">
            <BarList items={data.byDepartment} />
          </div>
        </Card>
        <Card className="p-5">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">By category</h3>
          <div className="mt-4">
            <BarList items={data.byIssueType} accent="bg-gold-500" />
          </div>
        </Card>
        <Card className="p-5">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">Open appeals by stage</h3>
          <div className="mt-4">
            <BarList items={data.openByStage} accent="bg-emerald-500" />
          </div>
        </Card>
      </div>

      <Card className="mt-6 overflow-hidden">
        <CardHeader
          title="Stage performance"
          subtitle="Time appeals spend at each stage before moving forward"
        />
        <div className="hidden overflow-x-auto md:block">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200/80 text-[11px] font-semibold tracking-wider text-slate-400 uppercase dark:border-slate-800">
                <th className="px-5 py-3">Stage</th>
                <th className="px-4 py-3">Handled</th>
                <th className="px-4 py-3">Average time</th>
                <th className="px-5 py-3 text-right">Median time</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
              {data.stagePerformance.map((stage) => (
                <tr key={stage.role}>
                  <td className="px-5 py-3.5 font-medium text-slate-800 dark:text-slate-200">{stage.label}</td>
                  <td className="tabular px-4 py-3.5 text-slate-600 dark:text-slate-400">{stage.cases}</td>
                  <td className="tabular px-4 py-3.5">
                    <span className="inline-flex items-center gap-1.5 text-slate-700 dark:text-slate-300">
                      <Clock className="h-3.5 w-3.5 text-slate-400" />
                      {stage.cases ? formatHours(stage.avgHours) : '—'}
                    </span>
                  </td>
                  <td className="tabular px-5 py-3.5 text-right text-slate-600 dark:text-slate-400">
                    {stage.cases ? formatHours(stage.medianHours) : '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <ul className="divide-y divide-slate-100 md:hidden dark:divide-slate-800">
          {data.stagePerformance.map((stage) => (
            <li key={stage.role} className="flex items-center justify-between gap-3 px-4 py-3.5">
              <div className="min-w-0">
                <p className="text-sm font-medium text-slate-800 dark:text-slate-200">{stage.label}</p>
                <p className="text-xs text-slate-500 dark:text-slate-400">{stage.cases} handled</p>
              </div>
              <div className="shrink-0 text-right">
                <p className="tabular text-sm font-semibold text-slate-900 dark:text-slate-100">
                  {stage.cases ? formatHours(stage.avgHours) : '—'}
                </p>
                <p className="text-[11px] text-slate-400">
                  median {stage.cases ? formatHours(stage.medianHours) : '—'}
                </p>
              </div>
            </li>
          ))}
        </ul>
      </Card>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Card className="p-5">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">Most appealed courses</h3>
          <div className="mt-4">
            <BarList items={data.byCourse} />
          </div>
        </Card>
        <Card className="p-5">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">Status breakdown</h3>
          <div className="mt-4">
            <BarList items={data.byStatus} accent="bg-slate-500" />
          </div>
        </Card>
      </div>
    </div>
  );
}
