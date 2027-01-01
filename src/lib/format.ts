import type { CaseRecord, Stage } from './types';

export function fmtDate(iso?: string | null) {
  if (!iso) return '—';
  return new Date(iso).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function fmtDateTime(iso?: string | null) {
  if (!iso) return '—';
  const d = new Date(iso);
  return `${d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })} · ${d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}`;
}

export function timeAgo(iso?: string | null) {
  if (!iso) return '—';
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days}d ago`;
  return fmtDate(iso);
}

export function initials(name?: string | null) {
  if (!name) return 'RT';
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return 'RT';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function formatHours(hours: number) {
  const abs = Math.abs(hours);
  if (abs < 1) return `${Math.max(1, Math.round(abs * 60))}m`;
  if (abs < 48) return `${Math.round(abs)}h`;
  return `${Math.round(abs / 24)}d`;
}

export interface SlaInfo {
  pct: number;
  tone: 'success' | 'warning' | 'danger';
  label: string;
  overdue: boolean;
  hoursLeft: number;
}

export function slaInfo(record: CaseRecord): SlaInfo {
  if (record.status === 'Resolved') {
    return { pct: 100, tone: 'success', label: 'Resolved', overdue: false, hoursLeft: 0 };
  }
  if (record.status === 'Rejected') {
    return { pct: 100, tone: 'danger', label: 'Rejected', overdue: false, hoursLeft: 0 };
  }
  const created = new Date(record.created_at).getTime();
  const deadline = new Date(record.sla_deadline).getTime();
  const now = Date.now();
  const remaining = deadline - now;
  if (remaining < 0) {
    return {
      pct: 100,
      tone: 'danger',
      label: `Overdue by ${formatHours(-remaining / 3600000)}`,
      overdue: true,
      hoursLeft: remaining / 3600000,
    };
  }
  const total = Math.max(deadline - created, 1);
  const pct = Math.min(100, ((now - created) / total) * 100);
  return {
    pct,
    tone: pct > 75 ? 'warning' : 'success',
    label: `${formatHours(remaining / 3600000)} left`,
    overdue: false,
    hoursLeft: remaining / 3600000,
  };
}

export function stageFor(record: CaseRecord, stages: Stage[]) {
  return stages[record.stage_index] || null;
}

export function stageLabel(record: CaseRecord, stages: Stage[]) {
  if (record.status === 'Resolved') return 'Resolved';
  if (record.status === 'Rejected') return 'Rejected';
  return stages[record.stage_index]?.label || 'Under review';
}

export function canActOn(record: CaseRecord, stages: Stage[], role: string) {
  if (role === 'student') return false;
  if (record.status === 'Resolved' || record.status === 'Rejected') return false;
  if (role === 'admin') return true;
  return stages[record.stage_index]?.key === role;
}

export function csvEscape(value: unknown) {
  return `"${String(value ?? '').replace(/"/g, '""')}"`;
}

export function downloadCsv(filename: string, headers: string[], rows: unknown[][]) {
  const csv = [headers, ...rows].map((row) => row.map(csvEscape).join(',')).join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}
