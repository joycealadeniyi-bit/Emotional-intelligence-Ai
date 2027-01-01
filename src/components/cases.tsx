import { useCallback, useEffect, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  CornerUpLeft,
  FilePlus2,
  Flame,
  MessageSquare,
  Paperclip,
  Printer,
  RefreshCw,
  RotateCcw,
  ShieldAlert,
  Upload,
  XCircle,
  ZoomIn,
  ZoomOut,
  ExternalLink,
} from 'lucide-react';
import { apiGet, apiSend } from '../lib/api';
import { PRIORITY_TONE, STATUS_TONE } from '../lib/constants';
import { canActOn, fmtDate, fmtDateTime, slaInfo, stageLabel, timeAgo } from '../lib/format';
import { cx } from '../lib/cx';
import type { CaseEvent, CaseRecord, Stage } from '../lib/types';
import { useAuth } from '../context/AuthContext';
import { useCases } from '../context/CasesContext';
import { useToast } from '../context/ToastContext';
import { Badge, Button, EmptyState, Field, Modal, Skeleton, Textarea } from './ui';

/* -------------------------------- Badges ------------------------------- */

export function StatusBadge({ status }: { status: CaseRecord['status'] }) {
  return (
    <Badge tone={STATUS_TONE[status]} dot>
      {status}
    </Badge>
  );
}

export function PriorityBadge({ priority }: { priority: CaseRecord['priority'] }) {
  if (priority === 'normal') return null;
  return <Badge tone={PRIORITY_TONE[priority]}>{priority === 'high' ? 'High priority' : 'Low priority'}</Badge>;
}

export function SlaBar({ record, className }: { record: CaseRecord; className?: string }) {
  const sla = slaInfo(record);
  const tone =
    sla.tone === 'success'
      ? 'bg-emerald-500'
      : sla.tone === 'warning'
        ? 'bg-amber-500'
        : 'bg-rose-500';
  return (
    <div className={cx('min-w-[7rem]', className)}>
      <div className="h-1.5 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
        <div className={cx('h-full rounded-full transition-all duration-500', tone)} style={{ width: `${sla.pct}%` }} />
      </div>
      <p
        className={cx(
          'mt-1 text-[11px] font-medium',
          sla.tone === 'danger' ? 'text-rose-600 dark:text-rose-400' : 'text-slate-500 dark:text-slate-400',
        )}
      >
        {sla.label}
      </p>
    </div>
  );
}

/* ------------------------------ Timeline ------------------------------- */

export function WorkflowTimeline({
  record,
  stages,
  events,
}: {
  record: CaseRecord;
  stages: Stage[];
  events?: CaseEvent[];
}) {
  return (
    <ol className="flex flex-col gap-3 sm:flex-row sm:items-start sm:gap-0">
      {stages.map((stage, index) => {
        const done =
          record.status === 'Resolved' || index < record.stage_index;
        const current =
          index === record.stage_index && record.status !== 'Resolved' && record.status !== 'Rejected';
        const event = events?.find((e) => e.action === 'advanced' && e.to_stage === stage.label);
        return (
          <li key={stage.key} className="relative flex flex-1 gap-3 sm:flex-col sm:items-center sm:text-center">
            {index > 0 ? (
              <span
                className={cx(
                  'absolute top-4 -left-1/2 hidden h-0.5 w-full sm:block',
                  done || current ? 'bg-emerald-500' : 'bg-slate-200 dark:bg-slate-700',
                )}
              />
            ) : null}
            {index < stages.length - 1 ? (
              <span
                className={cx(
                  'absolute top-9 bottom-[-12px] left-4 w-0.5 -translate-x-1/2 sm:hidden',
                  done ? 'bg-emerald-500' : 'bg-slate-200 dark:bg-slate-700',
                )}
              />
            ) : null}
            <span
              className={cx(
                'relative z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-2 text-xs font-bold transition',
                done
                  ? 'border-emerald-500 bg-emerald-500 text-white'
                  : current
                    ? 'border-brand-600 bg-brand-600 text-white ring-4 ring-brand-500/15'
                    : 'border-slate-300 bg-white text-slate-400 dark:border-slate-700 dark:bg-slate-900',
              )}
            >
              {done ? <CheckCircle2 className="h-4 w-4" /> : index + 1}
            </span>
            <div className="sm:mt-2">
              <p
                className={cx(
                  'text-xs font-semibold',
                  current
                    ? 'text-brand-700 dark:text-brand-300'
                    : done
                      ? 'text-emerald-700 dark:text-emerald-400'
                      : 'text-slate-500 dark:text-slate-400',
                )}
              >
                {stage.label}
              </p>
              <p className="text-[11px] text-slate-400">{event ? fmtDate(event.created_at) : stage.description}</p>
            </div>
          </li>
        );
      })}
    </ol>
  );
}

/* ------------------------------ Case table ----------------------------- */

export function CaseTable({
  records,
  loading,
  onSelect,
  emptyTitle = 'No appeals found',
  emptyDescription = 'Adjust your filters or search to see more appeals.',
  action,
}: {
  records: CaseRecord[];
  loading?: boolean;
  onSelect: (record: CaseRecord) => void;
  emptyTitle?: string;
  emptyDescription?: string;
  action?: React.ReactNode;
}) {
  const { stages, profile } = useAuth();

  if (loading) {
    return (
      <div className="space-y-3 p-5">
        {[0, 1, 2, 3].map((row) => (
          <Skeleton key={row} className="h-14 w-full" />
        ))}
      </div>
    );
  }

  if (!records.length) {
    return <EmptyState icon={<FilePlus2 className="h-6 w-6" />} title={emptyTitle} description={emptyDescription} action={action} />;
  }

  return (
    <div>
      <div className="hidden overflow-x-auto md:block">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-slate-200/80 text-[11px] font-semibold tracking-wider text-slate-400 uppercase dark:border-slate-800">
              <th className="px-5 py-3">Reference</th>
              {profile?.role !== 'student' ? <th className="px-4 py-3">Student</th> : null}
              <th className="px-4 py-3">Course</th>
              <th className="px-4 py-3">Stage</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Service target</th>
              <th className="px-5 py-3 text-right">Filed</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
            {records.map((record) => (
              <tr
                key={record.id}
                onClick={() => onSelect(record)}
                className="cursor-pointer transition hover:bg-slate-50/90 dark:hover:bg-slate-800/50"
              >
                <td className="px-5 py-3.5">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-semibold text-slate-900 dark:text-slate-100">
                      {record.case_ref}
                    </span>
                    {record.escalated ? <Flame className="h-3.5 w-3.5 text-rose-500" /> : null}
                  </div>
                  <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{record.issue_type}</p>
                </td>
                {profile?.role !== 'student' ? (
                  <td className="px-4 py-3.5">
                    <p className="font-medium text-slate-800 dark:text-slate-200">{record.student_name}</p>
                    <p className="font-mono text-xs text-slate-500 dark:text-slate-400">{record.matric_no}</p>
                  </td>
                ) : null}
                <td className="px-4 py-3.5">
                  <p className="font-semibold text-slate-800 dark:text-slate-200">{record.course_code}</p>
                  <p className="max-w-[14rem] truncate text-xs text-slate-500 dark:text-slate-400">
                    {record.course_title}
                  </p>
                </td>
                <td className="px-4 py-3.5">
                  <Badge tone="info">{stageLabel(record, stages)}</Badge>
                </td>
                <td className="px-4 py-3.5">
                  <StatusBadge status={record.status} />
                </td>
                <td className="px-4 py-3.5">
                  <SlaBar record={record} />
                </td>
                <td className="px-5 py-3.5 text-right text-xs text-slate-500 dark:text-slate-400">
                  {timeAgo(record.created_at)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="divide-y divide-slate-100 md:hidden dark:divide-slate-800">
        {records.map((record) => (
          <button
            key={record.id}
            type="button"
            onClick={() => onSelect(record)}
            className="block w-full px-4 py-4 text-left transition hover:bg-slate-50 dark:hover:bg-slate-800/50"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-xs font-semibold text-slate-900 dark:text-slate-100">
                {record.case_ref}
              </span>
              <StatusBadge status={record.status} />
            </div>
            <p className="mt-1.5 text-sm font-semibold text-slate-800 dark:text-slate-200">
              {record.course_code} · {record.course_title}
            </p>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              {record.issue_type} · {stageLabel(record, stages)}
            </p>
            <div className="mt-3">
              <SlaBar record={record} />
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}

/* ---------------------------- Evidence viewer -------------------------- */

export function EvidenceViewer({
  url,
  name,
  type,
}: {
  url: string | null;
  name: string | null;
  type: string | null;
}) {
  const [zoom, setZoom] = useState(1);
  if (!url) {
    return (
      <p className="rounded-xl border border-dashed border-slate-300 px-4 py-6 text-center text-sm text-slate-500 dark:border-slate-700">
        No supporting document attached.
      </p>
    );
  }

  const isImage = (type || '').startsWith('image/');

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <span className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
          <Paperclip className="h-3.5 w-3.5" />
          {name || 'Supporting document'}
        </span>
        {isImage ? (
          <>
            <button
              type="button"
              onClick={() => setZoom((z) => Math.max(0.6, +(z - 0.2).toFixed(2)))}
              className="rounded-lg border border-slate-200 p-1.5 text-slate-500 hover:bg-slate-100 dark:border-slate-700 dark:hover:bg-slate-800"
              aria-label="Zoom out"
            >
              <ZoomOut className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setZoom((z) => Math.min(2.4, +(z + 0.2).toFixed(2)))}
              className="rounded-lg border border-slate-200 p-1.5 text-slate-500 hover:bg-slate-100 dark:border-slate-700 dark:hover:bg-slate-800"
              aria-label="Zoom in"
            >
              <ZoomIn className="h-4 w-4" />
            </button>
            <span className="text-xs text-slate-400">{Math.round(zoom * 100)}%</span>
          </>
        ) : null}
        <a
          href={url}
          target="_blank"
          rel="noreferrer"
          className="ml-auto inline-flex items-center gap-1 text-xs font-semibold text-brand-700 hover:underline dark:text-brand-300"
        >
          Open original <ExternalLink className="h-3.5 w-3.5" />
        </a>
      </div>
      {isImage ? (
        <div className="overflow-auto rounded-xl border border-slate-200 bg-slate-950/90 p-4 dark:border-slate-700">
          <img
            src={url}
            alt={name || 'Supporting evidence'}
            style={{ transform: `scale(${zoom})`, transformOrigin: 'top center' }}
            className="mx-auto max-h-96 w-auto rounded-lg transition-transform"
          />
        </div>
      ) : (
        <iframe
          title={name || 'Supporting document'}
          src={url}
          className="h-96 w-full rounded-xl border border-slate-200 dark:border-slate-700"
        />
      )}
    </div>
  );
}

/* ----------------------------- Case detail ----------------------------- */

const EVENT_ICON: Record<string, typeof FilePlus2> = {
  submitted: FilePlus2,
  advanced: ArrowRight,
  resolved: CheckCircle2,
  rejected: XCircle,
  returned: CornerUpLeft,
  comment: MessageSquare,
  evidence: Paperclip,
  escalated: Flame,
  resubmitted: RefreshCw,
  reopened: RotateCcw,
};

interface CaseDetailResponse {
  case: CaseRecord;
  events: CaseEvent[];
  evidenceUrl: string | null;
  stages: Stage[];
}

export function CaseDetailModal({
  caseId,
  onClose,
  onChanged,
}: {
  caseId: number | null;
  onClose: () => void;
  onChanged?: () => void;
}) {
  const { profile } = useAuth();
  const { refresh } = useCases();
  const { push } = useToast();
  const [data, setData] = useState<CaseDetailResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [note, setNote] = useState('');
  const [internal, setInternal] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [packetOpen, setPacketOpen] = useState(false);
  const [uploading, setUploading] = useState(false);

  const load = useCallback(async () => {
    if (!caseId) return;
    setLoading(true);
    setError(null);
    try {
      const response = await apiGet<CaseDetailResponse>(`/api/case?id=${caseId}`);
      setData(response);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load this appeal.');
    } finally {
      setLoading(false);
    }
  }, [caseId]);

  useEffect(() => {
    if (caseId) {
      setNote('');
      setInternal(false);
      setPacketOpen(false);
      load();
    } else {
      setData(null);
    }
  }, [caseId, load]);

  const record = data?.case;
  const stages = data?.stages || [];
  const isStaff = profile && profile.role !== 'student';
  const isOwner = record && profile && record.student_id === profile.id;
  const canAct = record && profile ? canActOn(record, stages, profile.role) : false;

  const act = async (action: string, extra: Record<string, unknown> = {}) => {
    if (!record) return;
    setBusy(action);
    try {
      await apiSend('/api/case', 'POST', { id: record.id, action, note, ...extra });
      setNote('');
      await load();
      await refresh();
      onChanged?.();
      const messages: Record<string, string> = {
        advance: 'Appeal moved to the next stage.',
        return: 'Appeal returned to the student.',
        reject: 'Appeal rejected.',
        comment: 'Message posted.',
        escalate: 'Appeal escalated.',
        resubmit: 'Response submitted.',
        priority: 'Priority updated.',
        reopen: 'Appeal reopened.',
      };
      push(messages[action] || 'Updated.', 'success');
    } catch (err) {
      push(err instanceof Error ? err.message : 'Action failed.', 'error');
    } finally {
      setBusy(null);
    }
  };

  const uploadEvidence = async (file: File) => {
    if (!record) return;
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
        await apiSend('/api/case', 'POST', {
          id: record.id,
          action: 'evidence',
          evidence_path: uploaded.path,
          evidence_name: uploaded.name,
          evidence_type: uploaded.type,
        });
        push('Supporting document attached.', 'success');
        await load();
        await refresh();
      } catch (err) {
        push(err instanceof Error ? err.message : 'Upload failed.', 'error');
      } finally {
        setUploading(false);
      }
    };
    reader.readAsDataURL(file);
  };

  return (
    <Modal
      open={Boolean(caseId)}
      onClose={onClose}
      size="2xl"
      title={record ? `${record.case_ref} · ${record.course_code}` : 'Appeal'}
      subtitle={record ? `${record.course_title || ''} — ${record.session_term}` : undefined}
      bodyClassName="p-0"
      footer={
        record ? (
          <>
            <Button variant="ghost" onClick={onClose}>
              Close
            </Button>
            <Button variant="outline" icon={<Printer className="h-4 w-4" />} onClick={() => setPacketOpen(true)}>
              Case packet
            </Button>
          </>
        ) : null
      }
    >
      {loading && !record ? (
        <div className="space-y-4 p-6">
          <Skeleton className="h-8 w-1/3" />
          <Skeleton className="h-32 w-full" />
          <Skeleton className="h-40 w-full" />
        </div>
      ) : error ? (
        <div className="p-8 text-center">
          <p className="text-sm text-rose-600 dark:text-rose-400">{error}</p>
          <Button className="mt-4" variant="outline" onClick={load}>
            Try again
          </Button>
        </div>
      ) : record ? (
        <div className="grid gap-0 lg:grid-cols-3">
          {/* Main column */}
          <div className="space-y-5 p-4 sm:space-y-6 sm:p-6 lg:col-span-2 lg:border-r lg:border-slate-200/80 dark:lg:border-slate-800">
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge status={record.status} />
              <Badge tone="info">{stageLabel(record, stages)}</Badge>
              <PriorityBadge priority={record.priority} />
              {record.escalated ? (
                <Badge tone="danger">
                  <Flame className="h-3 w-3" /> Escalated
                </Badge>
              ) : null}
              <span className="ml-auto text-xs text-slate-500 dark:text-slate-400">
                Filed {fmtDateTime(record.created_at)}
              </span>
            </div>

            <dl className="grid gap-3 rounded-2xl bg-slate-50 p-4 sm:grid-cols-3 sm:gap-4 dark:bg-slate-800/50">
              <div>
                <dt className="text-[11px] font-semibold tracking-wider text-slate-400 uppercase">Student</dt>
                <dd className="mt-1 text-sm font-semibold text-slate-900 dark:text-slate-100">{record.student_name}</dd>
                <dd className="font-mono text-xs text-slate-500 dark:text-slate-400">{record.matric_no}</dd>
              </div>
              <div>
                <dt className="text-[11px] font-semibold tracking-wider text-slate-400 uppercase">Department</dt>
                <dd className="mt-1 text-sm font-semibold text-slate-900 dark:text-slate-100">
                  {record.department || '—'}
                </dd>
                <dd className="text-xs text-slate-500 dark:text-slate-400">{record.faculty || ''}</dd>
              </div>
              <div>
                <dt className="text-[11px] font-semibold tracking-wider text-slate-400 uppercase">Category</dt>
                <dd className="mt-1 text-sm font-semibold text-slate-900 dark:text-slate-100">{record.issue_type}</dd>
                <dd className="text-xs text-slate-500 dark:text-slate-400">{record.session_term}</dd>
              </div>
            </dl>

            <div>
              <h3 className="mb-3 text-xs font-semibold tracking-widest text-slate-400 uppercase">
                Workflow progress
              </h3>
              <WorkflowTimeline record={record} stages={stages} events={data?.events} />
            </div>

            <div>
              <h3 className="mb-2 text-xs font-semibold tracking-widest text-slate-400 uppercase">
                Statement of complaint
              </h3>
              <p className="rounded-2xl border border-slate-200/80 bg-white p-4 text-sm leading-relaxed whitespace-pre-line text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300">
                {record.details}
              </p>
            </div>

            {record.resolution ? (
              <div>
                <h3 className="mb-2 text-xs font-semibold tracking-widest text-slate-400 uppercase">Outcome</h3>
                <p className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4 text-sm leading-relaxed text-emerald-900 dark:border-emerald-500/20 dark:bg-emerald-500/10 dark:text-emerald-200">
                  {record.resolution}
                </p>
              </div>
            ) : null}

            <div>
              <div className="mb-3 flex items-center justify-between">
                <h3 className="text-xs font-semibold tracking-widest text-slate-400 uppercase">Supporting evidence</h3>
                {isOwner || isStaff ? (
                  <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-semibold text-brand-700 hover:underline dark:text-brand-300">
                    <Upload className="h-3.5 w-3.5" />
                    {uploading ? 'Uploading…' : 'Attach document'}
                    <input
                      type="file"
                      accept="image/*,application/pdf"
                      className="hidden"
                      onChange={(event) => {
                        const file = event.target.files?.[0];
                        if (file) uploadEvidence(file);
                        event.target.value = '';
                      }}
                    />
                  </label>
                ) : null}
              </div>
              <EvidenceViewer url={data?.evidenceUrl || null} name={record.evidence_name} type={record.evidence_type} />
            </div>
          </div>

          {/* Side column */}
          <div className="flex flex-col border-t border-slate-200/80 lg:border-t-0 dark:border-slate-800">
            <div className="flex-1 space-y-4 p-4 sm:p-6">
              <h3 className="text-xs font-semibold tracking-widest text-slate-400 uppercase">Activity</h3>
              <ol className="space-y-4">
                {(data?.events || []).map((event) => {
                  const Icon = EVENT_ICON[event.action] || MessageSquare;
                  return (
                    <li key={event.id} className="flex gap-3">
                      <span
                        className={cx(
                          'mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg',
                          event.action === 'comment'
                            ? 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                            : event.action === 'rejected'
                              ? 'bg-rose-50 text-rose-600 dark:bg-rose-500/10 dark:text-rose-300'
                              : event.action === 'resolved'
                                ? 'bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-300'
                                : 'bg-brand-50 text-brand-700 dark:bg-brand-500/10 dark:text-brand-300',
                        )}
                      >
                        <Icon className="h-3.5 w-3.5" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                          {event.action === 'comment'
                            ? event.actor_name || 'Message'
                            : `${event.action.charAt(0).toUpperCase()}${event.action.slice(1)}${
                                event.to_stage ? ` · ${event.to_stage}` : ''
                              }`}
                          {event.visibility === 'internal' ? (
                            <span className="ml-2 rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800 dark:bg-amber-500/15 dark:text-amber-300">
                              Internal
                            </span>
                          ) : null}
                        </p>
                        {event.note ? (
                          <p className="mt-1 text-sm leading-relaxed text-slate-600 dark:text-slate-300">{event.note}</p>
                        ) : null}
                        <p className="mt-1 text-[11px] text-slate-400">
                          {event.actor_name ? `${event.actor_name} · ` : ''}
                          {timeAgo(event.created_at)}
                        </p>
                      </div>
                    </li>
                  );
                })}
              </ol>
            </div>

            <div className="border-t border-slate-200/80 bg-slate-50/70 p-4 pb-safe sm:p-5 dark:border-slate-800 dark:bg-slate-900/60">
              <Field
                label={record.status === 'Returned' && isOwner ? 'Your response' : 'Note'}
                hint={
                  canAct
                    ? 'Included with your decision and visible to the student.'
                    : isOwner
                      ? 'Staff handling your appeal will see this message.'
                      : undefined
                }
              >
                <Textarea
                  value={note}
                  onChange={(event) => setNote(event.target.value)}
                  placeholder={
                    canAct
                      ? 'Record what you verified and the basis for your decision…'
                      : 'Write a message…'
                  }
                  className="min-h-[90px] bg-white dark:bg-slate-900"
                />
              </Field>

              {isStaff ? (
                <label className="mb-3 flex items-center gap-2 text-xs text-slate-600 dark:text-slate-400">
                  <input
                    type="checkbox"
                    checked={internal}
                    onChange={(event) => setInternal(event.target.checked)}
                    className="h-4 w-4 rounded border-slate-300 text-brand-600"
                  />
                  Internal note (hidden from the student)
                </label>
              ) : null}

              <div className="flex flex-wrap gap-2 [&>*]:flex-1 sm:[&>*]:flex-none">
                {canAct ? (
                  <>
                    <Button
                      size="sm"
                      loading={busy === 'advance'}
                      onClick={() => act('advance')}
                      icon={<ArrowRight className="h-4 w-4" />}
                    >
                      {record.stage_index >= stages.length - 1 ? 'Resolve' : 'Advance'}
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      loading={busy === 'return'}
                      onClick={() => act('return')}
                      icon={<CornerUpLeft className="h-4 w-4" />}
                    >
                      Return
                    </Button>
                    <Button
                      size="sm"
                      variant="danger"
                      loading={busy === 'reject'}
                      onClick={() => act('reject')}
                      icon={<XCircle className="h-4 w-4" />}
                    >
                      Reject
                    </Button>
                    {!record.escalated ? (
                      <Button
                        size="sm"
                        variant="ghost"
                        loading={busy === 'escalate'}
                        onClick={() => act('escalate')}
                        icon={<ShieldAlert className="h-4 w-4" />}
                      >
                        Escalate
                      </Button>
                    ) : null}
                  </>
                ) : null}

                {isOwner && record.status === 'Returned' ? (
                  <Button size="sm" loading={busy === 'resubmit'} onClick={() => act('resubmit')}>
                    Submit response
                  </Button>
                ) : null}

                <Button
                  size="sm"
                  variant={canAct ? 'subtle' : 'primary'}
                  loading={busy === 'comment'}
                  onClick={() => act('comment', { visibility: internal ? 'internal' : 'public' })}
                  icon={<MessageSquare className="h-4 w-4" />}
                >
                  {internal ? 'Save internal note' : 'Send message'}
                </Button>

                {profile?.role === 'admin' && (record.status === 'Resolved' || record.status === 'Rejected') ? (
                  <Button size="sm" variant="ghost" loading={busy === 'reopen'} onClick={() => act('reopen')}>
                    Reopen
                  </Button>
                ) : null}
              </div>
            </div>
          </div>
        </div>
      ) : null}

      {/* Printable packet */}
      <Modal
        open={packetOpen}
        onClose={() => setPacketOpen(false)}
        size="lg"
        title="Case packet"
        subtitle="Printable record of this appeal"
        footer={
          <>
            <Button variant="ghost" onClick={() => setPacketOpen(false)}>
              Close
            </Button>
            <Button icon={<Printer className="h-4 w-4" />} onClick={() => window.print()}>
              Print
            </Button>
          </>
        }
      >
        {record ? (
          <div className="space-y-5 text-sm text-slate-700 dark:text-slate-200">
            <div className="border-b border-slate-200 pb-4 text-center dark:border-slate-700">
              <p className="font-serif text-lg font-semibold text-brand-800 dark:text-brand-200">
                LAGOS STATE UNIVERSITY
              </p>
              <p className="text-xs text-slate-500">ResultTrail case packet · {fmtDateTime(new Date().toISOString())}</p>
            </div>
            <table className="w-full text-sm">
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {[
                  ['Reference', record.case_ref],
                  ['Student', `${record.student_name} (${record.matric_no})`],
                  ['Department', record.department || '—'],
                  ['Course', `${record.course_code} — ${record.course_title || ''}`],
                  ['Session', record.session_term],
                  ['Category', record.issue_type],
                  ['Status', `${record.status} (${stageLabel(record, stages)})`],
                  ['Filed', fmtDateTime(record.created_at)],
                  ['Service target', fmtDateTime(record.sla_deadline)],
                ].map(([label, value]) => (
                  <tr key={label}>
                    <td className="w-40 py-2 text-slate-500">{label}</td>
                    <td className="py-2 font-medium">{value}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div>
              <p className="mb-1 text-xs font-semibold tracking-widest text-slate-400 uppercase">
                Statement of complaint
              </p>
              <p className="rounded-xl bg-slate-50 p-3 leading-relaxed dark:bg-slate-800">{record.details}</p>
            </div>
            <div>
              <p className="mb-2 text-xs font-semibold tracking-widest text-slate-400 uppercase">History</p>
              <ul className="space-y-1.5 text-xs">
                {(data?.events || []).map((event) => (
                  <li key={event.id}>
                    <span className="font-semibold">{fmtDateTime(event.created_at)}</span> — {event.action}
                    {event.to_stage ? ` → ${event.to_stage}` : ''} ({event.actor_name || 'system'})
                  </li>
                ))}
              </ul>
            </div>
          </div>
        ) : null}
      </Modal>
    </Modal>
  );
}
