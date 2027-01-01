import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Award, BookOpen, FilePlus2, Layers, Printer, Target } from 'lucide-react';
import { apiGet } from '../../lib/api';
import { calculateGpa, classify, groupByTerm } from '../../lib/academic';
import { GRADE_SCALE } from '../../lib/constants';
import type { ResultRow } from '../../lib/types';
import { useAuth } from '../../context/AuthContext';
import { Badge, Button, Card, CardHeader, EmptyState, PageHeader, Skeleton } from '../../components/ui';
import { ProgressRing, StatTile } from '../../components/charts';

export default function Results() {
  const { profile } = useAuth();
  const [rows, setRows] = useState<ResultRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const navigate = useNavigate();

  useEffect(() => {
    apiGet<{ results: ResultRow[] }>('/api/results')
      .then((data) => setRows(data.results))
      .catch((err) => setError(err instanceof Error ? err.message : 'Unable to load results.'))
      .finally(() => setLoading(false));
  }, []);

  const terms = useMemo(() => groupByTerm(rows), [rows]);
  const cgpa = calculateGpa(rows);
  const classification = classify(cgpa);
  const totalUnits = rows.reduce((sum, row) => sum + Number(row.units), 0);
  const distinctions = rows.filter((row) => row.grade === 'A').length;

  if (loading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-10 w-64" />
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[0, 1, 2, 3].map((item) => (
            <Skeleton key={item} className="h-28" />
          ))}
        </div>
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  return (
    <div>
      <PageHeader
        eyebrow="Academics"
        title="My results"
        subtitle={`${profile?.matric_no || ''} · ${profile?.department || ''}`}
        actions={
          <>
            <Button variant="outline" onClick={() => window.print()} icon={<Printer className="h-4 w-4" />}>
              Print
            </Button>
            <Button onClick={() => navigate('/portal/appeals/new')} icon={<FilePlus2 className="h-4 w-4" />}>
              Appeal a result
            </Button>
          </>
        }
      />

      {error ? <p className="mb-4 text-sm text-rose-600">{error}</p> : null}

      {rows.length ? (
        <>
          <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
            <StatTile
              label="CGPA"
              value={cgpa.toFixed(2)}
              meta={classification.label}
              icon={<Award className="h-5 w-5" />}
              tone="gold"
            />
            <StatTile
              label="Total units"
              value={totalUnits}
              meta="Recorded on your file"
              icon={<Layers className="h-5 w-5" />}
            />
            <StatTile
              label="Courses"
              value={rows.length}
              meta={`${terms.length} semester${terms.length === 1 ? '' : 's'}`}
              icon={<BookOpen className="h-5 w-5" />}
            />
            <StatTile
              label="Distinctions"
              value={distinctions}
              meta="Grade A"
              icon={<Target className="h-5 w-5" />}
              tone="success"
            />
          </div>

          <Card className="mt-6 p-5">
            <div className="flex flex-wrap items-center gap-6">
              <ProgressRing value={cgpa} color={cgpa >= 4.5 ? '#c9a227' : '#0f4f99'} caption="/ 5.00" />
              <div>
                <p className="text-xs font-semibold tracking-widest text-slate-400 uppercase">Classification</p>
                <p className="mt-1 font-serif text-xl font-semibold text-slate-900 dark:text-white">
                  {classification.label}
                </p>
                <p className="mt-2 max-w-md text-sm text-slate-500 dark:text-slate-400">
                  Computed from every course recorded on your file using the university’s five-point grading
                  system.
                </p>
              </div>
            </div>
          </Card>

          <div className="mt-6 space-y-5">
            {terms.map((term) => {
              const gpa = calculateGpa(term.rows);
              return (
                <Card key={term.term} className="overflow-hidden">
                  <CardHeader
                    title={term.term}
                    subtitle={`${term.rows.length} courses · ${term.rows.reduce((s, r) => s + Number(r.units), 0)} units`}
                    action={<Badge tone="gold">GPA {gpa.toFixed(2)}</Badge>}
                  />
                  <div className="hidden overflow-x-auto md:block">
                    <table className="w-full text-left text-sm">
                      <thead>
                        <tr className="border-b border-slate-200/80 text-[11px] font-semibold tracking-wider text-slate-400 uppercase dark:border-slate-800">
                          <th className="px-5 py-3">Code</th>
                          <th className="px-4 py-3">Course title</th>
                          <th className="px-4 py-3">Units</th>
                          <th className="px-4 py-3">Score</th>
                          <th className="px-4 py-3">Grade</th>
                          <th className="px-5 py-3 text-right">Points</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                        {term.rows.map((row) => (
                          <tr key={row.id}>
                            <td className="px-5 py-3 font-mono text-xs font-semibold text-slate-900 dark:text-slate-100">
                              {row.course_code}
                            </td>
                            <td className="px-4 py-3 text-slate-700 dark:text-slate-300">{row.course_title}</td>
                            <td className="tabular px-4 py-3 text-slate-600 dark:text-slate-400">{row.units}</td>
                            <td className="tabular px-4 py-3 font-medium text-slate-800 dark:text-slate-200">
                              {row.score}
                            </td>
                            <td className="px-4 py-3">
                              <Badge
                                tone={
                                  row.grade === 'A'
                                    ? 'success'
                                    : row.grade === 'B'
                                      ? 'info'
                                      : row.grade === 'C' || row.grade === 'D'
                                        ? 'warning'
                                        : 'danger'
                                }
                              >
                                {row.grade}
                              </Badge>
                            </td>
                            <td className="tabular px-5 py-3 text-right text-slate-600 dark:text-slate-400">
                              {row.point}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  <ul className="divide-y divide-slate-100 md:hidden dark:divide-slate-800">
                    {term.rows.map((row) => (
                      <li key={row.id} className="flex items-center justify-between gap-3 px-4 py-3.5">
                        <div className="min-w-0">
                          <p className="font-mono text-xs font-semibold text-slate-900 dark:text-slate-100">
                            {row.course_code}
                          </p>
                          <p className="truncate text-sm text-slate-600 dark:text-slate-300">{row.course_title}</p>
                          <p className="text-xs text-slate-400">{row.units} units</p>
                        </div>
                        <div className="flex shrink-0 items-center gap-3">
                          <div className="text-right">
                            <p className="tabular text-base font-semibold text-slate-900 dark:text-slate-100">
                              {row.score}
                            </p>
                            <p className="text-[11px] text-slate-400">{row.point} pts</p>
                          </div>
                          <Badge
                            tone={
                              row.grade === 'A'
                                ? 'success'
                                : row.grade === 'B'
                                  ? 'info'
                                  : row.grade === 'C' || row.grade === 'D'
                                    ? 'warning'
                                    : 'danger'
                            }
                          >
                            {row.grade}
                          </Badge>
                        </div>
                      </li>
                    ))}
                  </ul>
                </Card>
              );
            })}
          </div>

          <Card className="mt-6">
            <CardHeader title="Grading scale" subtitle="Five-point system" />
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200/80 text-[11px] font-semibold tracking-wider text-slate-400 uppercase dark:border-slate-800">
                    <th className="px-5 py-3">Score</th>
                    <th className="px-4 py-3">Grade</th>
                    <th className="px-5 py-3 text-right">Points</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                  {GRADE_SCALE.map((grade) => (
                    <tr key={grade.grade}>
                      <td className="tabular px-5 py-2.5 text-slate-600 dark:text-slate-400">
                        {grade.min} – {grade.max}
                      </td>
                      <td className="px-4 py-2.5 font-semibold text-slate-900 dark:text-slate-100">{grade.grade}</td>
                      <td className="tabular px-5 py-2.5 text-right text-slate-600 dark:text-slate-400">
                        {grade.point}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </>
      ) : (
        <Card>
          <EmptyState
            icon={<BookOpen className="h-6 w-6" />}
            title="No results published yet"
            description="Results appear here once the Exams & Records unit publishes them for your courses."
          />
        </Card>
      )}
    </div>
  );
}
