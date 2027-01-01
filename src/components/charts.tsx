import type { ReactNode } from 'react';
import { cx } from '../lib/cx';

/* ------------------------------ Stat tile ------------------------------ */

const TILE_TONES = {
  brand: 'bg-brand-50 text-brand-700 dark:bg-brand-500/10 dark:text-brand-300',
  gold: 'bg-gold-50 text-gold-700 dark:bg-gold-500/10 dark:text-gold-300',
  success: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300',
  warning: 'bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-300',
  danger: 'bg-rose-50 text-rose-700 dark:bg-rose-500/10 dark:text-rose-300',
};

export function StatTile({
  label,
  value,
  meta,
  icon,
  tone = 'brand',
}: {
  label: string;
  value: ReactNode;
  meta?: ReactNode;
  icon?: ReactNode;
  tone?: keyof typeof TILE_TONES;
}) {
  return (
    <div className="group relative overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm shadow-slate-900/[0.03] transition hover:-translate-y-0.5 hover:shadow-md sm:p-5 dark:border-slate-800 dark:bg-slate-900">
      <div className="flex items-start justify-between gap-2 sm:gap-3">
        <div className="min-w-0">
          <p className="text-[11px] font-semibold tracking-wide text-slate-500 uppercase sm:text-xs dark:text-slate-400">
            {label}
          </p>
          <p className="tabular mt-1.5 font-serif text-2xl font-semibold tracking-tight text-slate-900 sm:mt-2 sm:text-3xl dark:text-white">
            {value}
          </p>
        </div>
        {icon ? (
          <span className={cx('hidden h-10 w-10 shrink-0 items-center justify-center rounded-xl sm:flex', TILE_TONES[tone])}>
            {icon}
          </span>
        ) : null}
      </div>
      {meta ? <p className="mt-1.5 text-[11px] text-slate-500 sm:mt-2 sm:text-xs dark:text-slate-400">{meta}</p> : null}
    </div>
  );
}

/* ------------------------------- Donut --------------------------------- */

export function DonutChart({
  segments,
  centerValue,
  centerLabel,
}: {
  segments: { label: string; value: number; color: string }[];
  centerValue: string | number;
  centerLabel: string;
}) {
  const total = segments.reduce((sum, s) => sum + s.value, 0) || 1;
  let cursor = 0;
  const stops = segments
    .map((segment) => {
      const start = (cursor / total) * 100;
      cursor += segment.value;
      const end = (cursor / total) * 100;
      return `${segment.color} ${start}% ${end}%`;
    })
    .join(', ');

  return (
    <div className="flex flex-wrap items-center gap-6">
      <div
        className="relative h-36 w-36 shrink-0 rounded-full"
        style={{ background: `conic-gradient(${stops || '#e2e8f0 0% 100%'})` }}
      >
        <div className="absolute inset-3.5 grid place-items-center rounded-full bg-white dark:bg-slate-900">
          <div className="text-center">
            <p className="tabular font-serif text-2xl font-semibold text-slate-900 dark:text-white">
              {centerValue}
            </p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">{centerLabel}</p>
          </div>
        </div>
      </div>
      <ul className="min-w-[10rem] flex-1 space-y-2.5">
        {segments.map((segment) => (
          <li key={segment.label} className="flex items-center gap-2.5 text-sm">
            <span className="h-2.5 w-2.5 shrink-0 rounded-sm" style={{ background: segment.color }} />
            <span className="flex-1 text-slate-600 dark:text-slate-300">{segment.label}</span>
            <span className="tabular font-semibold text-slate-900 dark:text-slate-100">{segment.value}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/* ------------------------------ Bar list ------------------------------- */

export function BarList({
  items,
  emptyLabel = 'No data yet',
  accent = 'bg-brand-600 dark:bg-brand-500',
}: {
  items: { label: string; count: number }[];
  emptyLabel?: string;
  accent?: string;
}) {
  if (!items.length) {
    return <p className="py-8 text-center text-sm text-slate-500">{emptyLabel}</p>;
  }
  const max = Math.max(...items.map((item) => item.count), 1);
  return (
    <ul className="space-y-3">
      {items.map((item) => (
        <li key={item.label}>
          <div className="mb-1.5 flex items-baseline justify-between gap-3 text-sm">
            <span className="truncate text-slate-600 dark:text-slate-300">{item.label}</span>
            <span className="tabular font-semibold text-slate-900 dark:text-slate-100">{item.count}</span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
            <div
              className={cx('h-full rounded-full transition-all duration-500', accent)}
              style={{ width: `${Math.max(4, (item.count / max) * 100)}%` }}
            />
          </div>
        </li>
      ))}
    </ul>
  );
}

/* ------------------------------ Trend chart ---------------------------- */

export function TrendChart({ data }: { data: { label: string; created: number; resolved: number }[] }) {
  const max = Math.max(...data.flatMap((d) => [d.created, d.resolved]), 1);
  return (
    <div>
      <div className="flex h-44 items-end gap-2">
        {data.map((point) => (
          <div key={point.label} className="flex flex-1 flex-col items-center gap-2">
            <div className="flex h-32 w-full items-end justify-center gap-1">
              <div
                className="w-2.5 rounded-t-md bg-brand-600 transition-all duration-500 dark:bg-brand-400"
                style={{ height: `${Math.max(4, (point.created / max) * 100)}%` }}
                title={`${point.created} filed`}
              />
              <div
                className="w-2.5 rounded-t-md bg-emerald-500 transition-all duration-500 dark:bg-emerald-400"
                style={{ height: `${Math.max(4, (point.resolved / max) * 100)}%` }}
                title={`${point.resolved} resolved`}
              />
            </div>
            <span className="text-[10px] text-slate-400">{point.label}</span>
          </div>
        ))}
      </div>
      <div className="mt-3 flex items-center justify-center gap-5 text-xs text-slate-500">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-xs bg-brand-600 dark:bg-brand-400" /> Filed
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-xs bg-emerald-500" /> Resolved
        </span>
      </div>
    </div>
  );
}

/* ----------------------------- Progress ring --------------------------- */

export function ProgressRing({
  value,
  max = 5,
  caption,
  color = '#0f4f99',
}: {
  value: number;
  max?: number;
  caption?: string;
  color?: string;
}) {
  const pct = Math.max(0, Math.min(100, (value / max) * 100));
  return (
    <div
      className="relative grid h-28 w-28 shrink-0 place-items-center rounded-full sm:h-32 sm:w-32"
      style={{ background: `conic-gradient(${color} 0% ${pct}%, rgba(148,163,184,0.25) ${pct}% 100%)` }}
    >
      <div className="grid h-21 w-21 place-items-center rounded-full bg-white sm:h-24 sm:w-24 dark:bg-slate-900">
        <div className="text-center">
          <p className="tabular font-serif text-2xl font-semibold text-slate-900 dark:text-white">
            {value.toFixed(2)}
          </p>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">{caption || `/ ${max.toFixed(2)}`}</p>
        </div>
      </div>
    </div>
  );
}
