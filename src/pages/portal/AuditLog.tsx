import { useCallback, useEffect, useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2, RefreshCw, Search, ShieldCheck } from 'lucide-react';
import { apiGet } from '../../lib/api';
import { fmtDateTime } from '../../lib/format';
import type { AuditEntry } from '../../lib/types';
import { Badge, Button, Card, Input, PageHeader, Select, Skeleton } from '../../components/ui';
import { cx } from '../../lib/cx';

interface AuditResponse {
  entries: AuditEntry[];
  verification: { ok: boolean; brokenAt?: number; entries?: number; reason?: string };
  total: number;
  actionCounts: Record<string, number>;
}

export default function AuditLog() {
  const [data, setData] = useState<AuditResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [verifying, setVerifying] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [action, setAction] = useState('all');

  const load = useCallback(async (verify = false) => {
    if (verify) setVerifying(true);
    else setLoading(true);
    try {
      const response = await apiGet<AuditResponse>('/api/audit');
      setData(response);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load the audit log.');
    } finally {
      setLoading(false);
      setVerifying(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const actions = useMemo(() => Object.keys(data?.actionCounts || {}).sort(), [data]);

  const entries = useMemo(() => {
    if (!data) return [];
    return data.entries.filter((entry) => {
      if (action !== 'all' && entry.action !== action) return false;
      if (search.trim()) {
        const needle = search.toLowerCase();
        return (
          entry.actor_email.toLowerCase().includes(needle) ||
          entry.target_ref.toLowerCase().includes(needle) ||
          entry.action.toLowerCase().includes(needle) ||
          entry.hash.toLowerCase().includes(needle)
        );
      }
      return true;
    });
  }, [data, action, search]);

  return (
    <div>
      <PageHeader
        eyebrow="Governance"
        title="Audit log"
        subtitle="Every action is hash-chained to the previous entry. Verification recomputes the entire chain."
        actions={
          <Button
            variant="outline"
            loading={verifying}
            onClick={() => load(true)}
            icon={<RefreshCw className="h-4 w-4" />}
          >
            Verify chain
          </Button>
        }
      />

      {data ? (
        <div
          className={cx(
            'mb-5 flex flex-wrap items-center gap-3 rounded-2xl border px-5 py-4',
            data.verification.ok
              ? 'border-emerald-200 bg-emerald-50/70 dark:border-emerald-500/20 dark:bg-emerald-500/10'
              : 'border-rose-200 bg-rose-50/70 dark:border-rose-500/20 dark:bg-rose-500/10',
          )}
        >
          {data.verification.ok ? (
            <CheckCircle2 className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
          ) : (
            <AlertTriangle className="h-5 w-5 text-rose-600 dark:text-rose-400" />
          )}
          <div>
            <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              {data.verification.ok
                ? `Chain verified — ${data.total} entries intact`
                : `Chain broken at entry #${data.verification.brokenAt}`}
            </p>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              {data.verification.ok
                ? 'Each hash matches its recorded payload and links to the previous entry.'
                : 'A recorded entry no longer matches its hash or its position in the chain.'}
            </p>
          </div>
          <Badge tone={data.verification.ok ? 'success' : 'danger'} className="ml-auto">
            <ShieldCheck className="h-3.5 w-3.5" />
            {data.verification.ok ? 'Intact' : 'Compromised'}
          </Badge>
        </div>
      ) : null}

      <Card className="mb-5 p-4">
        <div className="grid gap-3 sm:grid-cols-3">
          <div className="relative sm:col-span-2">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <Input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search actor, target or hash"
              className="pl-9"
            />
          </div>
          <Select value={action} onChange={(event) => setAction(event.target.value)}>
            <option value="all">All actions</option>
            {actions.map((item) => (
              <option key={item} value={item}>
                {item} ({data?.actionCounts[item]})
              </option>
            ))}
          </Select>
        </div>
      </Card>

      <Card className="overflow-hidden">
        {loading ? (
          <div className="space-y-3 p-5">
            {[0, 1, 2, 3, 4].map((row) => (
              <Skeleton key={row} className="h-12 w-full" />
            ))}
          </div>
        ) : error ? (
          <p className="p-8 text-center text-sm text-rose-600">{error}</p>
        ) : (
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200/80 text-[11px] font-semibold tracking-wider text-slate-400 uppercase dark:border-slate-800">
                  <th className="px-5 py-3">#</th>
                  <th className="px-4 py-3">Timestamp</th>
                  <th className="px-4 py-3">Actor</th>
                  <th className="px-4 py-3">Action</th>
                  <th className="px-4 py-3">Target</th>
                  <th className="px-5 py-3 text-right">Hash</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                {entries.map((entry) => (
                  <tr key={entry.id} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40">
                    <td className="tabular px-5 py-3 text-xs text-slate-400">{entry.seq}</td>
                    <td className="px-4 py-3 text-xs text-slate-600 dark:text-slate-400">
                      {fmtDateTime(entry.created_at)}
                    </td>
                    <td className="px-4 py-3">
                      <p className="text-sm font-medium text-slate-800 dark:text-slate-200">{entry.actor_email}</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">{entry.actor_role}</p>
                    </td>
                    <td className="px-4 py-3">
                      <Badge tone="info">{entry.action}</Badge>
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-slate-600 dark:text-slate-400">
                      {entry.target_ref}
                    </td>
                    <td className="px-5 py-3 text-right">
                      <span
                        className="font-mono text-[11px] text-slate-400"
                        title={`${entry.hash}\nprev: ${entry.prev_hash}`}
                      >
                        {entry.hash.slice(0, 14)}…
                      </span>
                    </td>
                  </tr>
                ))}
                {!entries.length ? (
                  <tr>
                    <td colSpan={6} className="px-5 py-10 text-center text-sm text-slate-500">
                      {search || action !== 'all'
                        ? 'No audit entries match your filter.'
                        : 'No audit entries have been recorded yet.'}
                    </td>
                  </tr>
                ) : null}
              </tbody>
            </table>
          </div>
        )}

        {!loading && !error ? (
          <ul className="divide-y divide-slate-100 md:hidden dark:divide-slate-800">
            {entries.map((entry) => (
              <li key={entry.id} className="px-4 py-3.5">
                <div className="flex items-center justify-between gap-2">
                  <Badge tone="info">{entry.action}</Badge>
                  <span className="tabular text-[11px] text-slate-400">#{entry.seq}</span>
                </div>
                <p className="mt-2 text-sm font-medium break-words text-slate-800 dark:text-slate-200">
                  {entry.actor_email}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {entry.actor_role} · <span className="font-mono">{entry.target_ref}</span>
                </p>
                <p className="mt-1 text-[11px] text-slate-400">{fmtDateTime(entry.created_at)}</p>
                <p className="mt-1 truncate font-mono text-[10px] text-slate-400">{entry.hash}</p>
              </li>
            ))}
            {!entries.length ? (
              <li className="px-4 py-10 text-center text-sm text-slate-500">
                {search || action !== 'all'
                  ? 'No audit entries match your filter.'
                  : 'No audit entries have been recorded yet.'}
              </li>
            ) : null}
          </ul>
        ) : null}
      </Card>
    </div>
  );
}
