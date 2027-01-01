import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Download, Filter, LayoutGrid, List, Search, Zap } from 'lucide-react';
import { apiSend } from '../../lib/api';
import { canActOn, downloadCsv, slaInfo, stageLabel } from '../../lib/format';
import type { CaseRecord } from '../../lib/types';
import { useAuth } from '../../context/AuthContext';
import { useCases } from '../../context/CasesContext';
import { useToast } from '../../context/ToastContext';
import { Badge, Button, Card, Input, Modal, PageHeader, Select } from '../../components/ui';
import { CaseDetailModal, CaseTable } from '../../components/cases';
import { cx } from '../../lib/cx';

type StatusFilter = 'open' | 'resolved' | 'overdue' | 'all';

export default function Queue() {
  const { profile, stages, courses } = useAuth();
  const { cases, loading, refresh } = useCases();
  const { push } = useToast();
  const [params, setParams] = useSearchParams();

  const [search, setSearch] = useState('');
  const [status, setStatus] = useState<StatusFilter>('open');
  const [stage, setStage] = useState<string>('all');
  const [department, setDepartment] = useState('all');
  const [priority, setPriority] = useState('all');
  const [grouped, setGrouped] = useState(true);
  const [selected, setSelected] = useState<number | null>(null);
  const [bulkCourse, setBulkCourse] = useState<string | null>(null);
  const [bulkBusy, setBulkBusy] = useState(false);

  const role = profile?.role || 'lecturer';
  const refParam = params.get('ref');

  useEffect(() => {
    if (refParam) {
      const match = cases.find((c) => c.case_ref === refParam);
      if (match) setSelected(match.id);
    }
  }, [refParam, cases]);

  const departments = useMemo(
    () => Array.from(new Set(cases.map((c) => c.department).filter(Boolean))) as string[],
    [cases],
  );

  const filtered = useMemo(() => {
    return cases.filter((record) => {
      if (status === 'open') {
        if (record.status === 'Resolved' || record.status === 'Rejected') return false;
      } else if (status === 'resolved') {
        if (record.status !== 'Resolved') return false;
      } else if (status === 'overdue') {
        if (!slaInfo(record).overdue) return false;
      }

      if (stage !== 'all') {
        if (stage === 'mine') {
          if (!canActOn(record, stages, role)) return false;
        } else if (stages[record.stage_index]?.key !== stage || record.status === 'Resolved') {
          return false;
        }
      }

      if (department !== 'all' && record.department !== department) return false;
      if (priority !== 'all' && record.priority !== priority) return false;

      if (search.trim()) {
        const needle = search.toLowerCase();
        return (
          record.case_ref.toLowerCase().includes(needle) ||
          record.matric_no.toLowerCase().includes(needle) ||
          record.student_name.toLowerCase().includes(needle) ||
          record.course_code.toLowerCase().includes(needle) ||
          record.issue_type.toLowerCase().includes(needle)
        );
      }
      return true;
    });
  }, [cases, status, stage, department, priority, search, stages, role]);

  const groups = useMemo(() => {
    const map = new Map<string, CaseRecord[]>();
    filtered.forEach((record) => {
      const list = map.get(record.course_code) || [];
      list.push(record);
      map.set(record.course_code, list);
    });
    return Array.from(map.entries()).sort((a, b) => a[0].localeCompare(b[0]));
  }, [filtered]);

  const exportCsv = () => {
    downloadCsv(
      `resulttrail-queue-${new Date().toISOString().slice(0, 10)}.csv`,
      ['Reference', 'Matric', 'Student', 'Department', 'Course', 'Category', 'Stage', 'Status', 'Filed', 'Target'],
      filtered.map((record) => [
        record.case_ref,
        record.matric_no,
        record.student_name,
        record.department || '',
        record.course_code,
        record.issue_type,
        stageLabel(record, stages),
        record.status,
        record.created_at,
        record.sla_deadline,
      ]),
    );
    push(`Exported ${filtered.length} appeals.`, 'success');
  };

  const bulkTargets = useMemo(() => {
    if (!bulkCourse) return [];
    return filtered.filter(
      (record) => record.course_code === bulkCourse && canActOn(record, stages, role),
    );
  }, [bulkCourse, filtered, stages, role]);

  const runBulk = async () => {
    if (!bulkTargets.length) return;
    setBulkBusy(true);
    let done = 0;
    for (const record of bulkTargets) {
      try {
        await apiSend('/api/case', 'POST', { id: record.id, action: 'advance', note: 'Bulk advanced' });
        done += 1;
      } catch {
        /* continue with the rest */
      }
    }
    setBulkBusy(false);
    setBulkCourse(null);
    await refresh();
    push(`Advanced ${done} appeal${done === 1 ? '' : 's'}.`, 'success');
  };

  return (
    <div>
      <PageHeader
        eyebrow="Operations"
        title="Review queue"
        subtitle={`${filtered.length} appeal${filtered.length === 1 ? '' : 's'} match your filters`}
        actions={
          <>
            <div className="flex rounded-xl border border-slate-200/80 bg-white p-1 dark:border-slate-800 dark:bg-slate-900">
              <button
                type="button"
                onClick={() => setGrouped(true)}
                className={cx(
                  'rounded-lg p-1.5 transition',
                  grouped ? 'bg-brand-700 text-white' : 'text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800',
                )}
                aria-label="Group by course"
              >
                <LayoutGrid className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setGrouped(false)}
                className={cx(
                  'rounded-lg p-1.5 transition',
                  !grouped ? 'bg-brand-700 text-white' : 'text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800',
                )}
                aria-label="Flat list"
              >
                <List className="h-4 w-4" />
              </button>
            </div>
            <Button variant="outline" onClick={exportCsv} icon={<Download className="h-4 w-4" />}>
              Export CSV
            </Button>
          </>
        }
      />

      <Card className="mb-5 p-4">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <div className="relative lg:col-span-2">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <Input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Reference, matric, student or course"
              className="pl-9"
            />
          </div>
          <Select value={status} onChange={(event) => setStatus(event.target.value as StatusFilter)}>
            <option value="open">Open appeals</option>
            <option value="overdue">Overdue</option>
            <option value="resolved">Resolved</option>
            <option value="all">All statuses</option>
          </Select>
          <Select value={stage} onChange={(event) => setStage(event.target.value)}>
            <option value="all">All stages</option>
            <option value="mine">Awaiting my action</option>
            {stages.map((item) => (
              <option key={item.key} value={item.key}>
                {item.label}
              </option>
            ))}
          </Select>
          <div className="grid gap-3 sm:grid-cols-2">
            <Select value={department} onChange={(event) => setDepartment(event.target.value)}>
              <option value="all">All departments</option>
              {departments.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </Select>
            <Select value={priority} onChange={(event) => setPriority(event.target.value)}>
              <option value="all">Any priority</option>
              <option value="high">High</option>
              <option value="normal">Normal</option>
              <option value="low">Low</option>
            </Select>
          </div>
        </div>
        {search || status !== 'open' || stage !== 'all' || department !== 'all' || priority !== 'all' ? (
          <div className="mt-3 flex items-center gap-2">
            <Filter className="h-3.5 w-3.5 text-slate-400" />
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setStatus('open');
                setStage('all');
                setDepartment('all');
                setPriority('all');
              }}
              className="text-xs font-semibold text-brand-700 hover:underline dark:text-brand-300"
            >
              Reset filters
            </button>
          </div>
        ) : null}
      </Card>

      {grouped ? (
        <div className="space-y-5">
          {groups.map(([courseCode, records]) => {
            const course = courses.find((c) => c.code === courseCode);
            const actionable = records.filter((record) => canActOn(record, stages, role)).length;
            return (
              <Card key={courseCode} className="overflow-hidden">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200/70 px-5 py-4 dark:border-slate-800">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <h3 className="font-serif text-base font-semibold text-slate-900 dark:text-slate-100">
                        {courseCode}
                      </h3>
                      <Badge tone="info">{records.length}</Badge>
                    </div>
                    <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                      {course?.title || records[0]?.course_title || 'Course'}
                    </p>
                  </div>
                  {actionable > 1 ? (
                    <Button
                      size="sm"
                      variant="gold"
                      onClick={() => setBulkCourse(courseCode)}
                      icon={<Zap className="h-3.5 w-3.5" />}
                    >
                      Advance {actionable}
                    </Button>
                  ) : null}
                </div>
                <CaseTable records={records} onSelect={(record) => setSelected(record.id)} />
              </Card>
            );
          })}
          {!groups.length && !loading ? (
            <Card>
              <CaseTable
                records={[]}
                onSelect={() => {}}
                emptyTitle={cases.length ? 'No appeals match' : 'No appeals yet'}
                emptyDescription={
                  cases.length
                    ? 'Adjust the filters above to widen your search.'
                    : 'Appeals filed by students will appear here as soon as they are submitted.'
                }
              />
            </Card>
          ) : null}
        </div>
      ) : (
        <Card>
          <CaseTable
            records={filtered}
            loading={loading}
            onSelect={(record) => {
              setSelected(record.id);
              setParams({ ref: record.case_ref });
            }}
            emptyTitle={cases.length ? 'No appeals match' : 'No appeals yet'}
            emptyDescription={
              cases.length
                ? 'Adjust the filters above to widen your search.'
                : 'Appeals filed by students will appear here as soon as they are submitted.'
            }
          />
        </Card>
      )}

      <CaseDetailModal
        caseId={selected}
        onClose={() => {
          setSelected(null);
          setParams({});
        }}
        onChanged={refresh}
      />

      <Modal
        open={Boolean(bulkCourse)}
        onClose={() => setBulkCourse(null)}
        size="md"
        title="Advance appeals in bulk"
        subtitle={`${bulkCourse} · ${bulkTargets.length} appeal${bulkTargets.length === 1 ? '' : 's'} awaiting your action`}
        footer={
          <>
            <Button variant="ghost" onClick={() => setBulkCourse(null)}>
              Cancel
            </Button>
            <Button loading={bulkBusy} onClick={runBulk}>
              Confirm advance
            </Button>
          </>
        }
      >
        <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
          Each appeal will move to the next stage of the workflow and the student will be notified. This
          action is recorded in the audit log and cannot be undone.
        </p>
      </Modal>
    </div>
  );
}
