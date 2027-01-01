import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, FileText, Search, X } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { useAuth } from '../context/AuthContext';
import { useCases } from '../context/CasesContext';
import { stageLabel } from '../lib/format';
import { cx } from '../lib/cx';
import { Badge } from './ui';

export function CommandSearch({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [queryText, setQueryText] = useState('');
  const { cases, refresh } = useCases();
  const { stages, profile } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (open) {
      setQueryText('');
      refresh();
    }
  }, [open, refresh]);

  const results = useMemo(() => {
    const needle = queryText.trim().toLowerCase();
    if (!needle) return cases.slice(0, 5);
    return cases
      .filter(
        (c) =>
          c.case_ref.toLowerCase().includes(needle) ||
          c.matric_no.toLowerCase().includes(needle) ||
          c.course_code.toLowerCase().includes(needle) ||
          (c.student_name || '').toLowerCase().includes(needle) ||
          c.issue_type.toLowerCase().includes(needle),
      )
      .slice(0, 8);
  }, [cases, queryText]);

  const shortcuts = useMemo(() => {
    const base = [
      { label: 'Dashboard', to: '/portal' },
      { label: profile?.role === 'student' ? 'New appeal' : 'Review queue', to: profile?.role === 'student' ? '/portal/appeals/new' : '/portal/queue' },
      { label: 'Notifications', to: '/portal/notifications' },
      { label: 'Profile', to: '/portal/profile' },
    ];
    if (profile?.role !== 'student') base.push({ label: 'Audit log', to: '/portal/audit' });
    return base;
  }, [profile]);

  return (
    <AnimatePresence>
      {open ? (
        <div className="fixed inset-0 z-50 flex items-start justify-center px-4 pt-[12vh]">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-slate-950/55 backdrop-blur-xs"
          />
          <motion.div
            initial={{ opacity: 0, y: -12, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.98 }}
            transition={{ duration: 0.16 }}
            className="relative z-10 w-full max-w-xl overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-700 dark:bg-slate-900"
          >
            <div className="flex items-center gap-3 border-b border-slate-200/80 px-4 dark:border-slate-800">
              <Search className="h-4 w-4 text-slate-400" />
              <input
                autoFocus
                value={queryText}
                onChange={(event) => setQueryText(event.target.value)}
                placeholder="Search by reference, matric number, course or student…"
                className="h-12 flex-1 bg-transparent text-base text-slate-900 outline-none placeholder:text-slate-400 sm:text-sm dark:text-slate-100"
              />
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800"
                aria-label="Close search"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="max-h-[60vh] overflow-y-auto p-2">
              <p className="px-3 py-2 text-[11px] font-semibold tracking-widest text-slate-400 uppercase">
                {queryText ? 'Appeals' : 'Recent appeals'}
              </p>
              {results.length ? (
                <div className="space-y-1">
                  {results.map((record) => (
                    <button
                      key={record.id}
                      type="button"
                      onClick={() => {
                        onClose();
                        navigate(
                          profile?.role === 'student'
                            ? `/portal/appeals?ref=${record.case_ref}`
                            : `/portal/queue?ref=${record.case_ref}`,
                        );
                      }}
                      className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition hover:bg-slate-100 dark:hover:bg-slate-800"
                    >
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-700 dark:bg-brand-500/10 dark:text-brand-300">
                        <FileText className="h-4 w-4" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-slate-900 dark:text-slate-100">
                          {record.case_ref} · {record.course_code}
                        </p>
                        <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                          {record.matric_no} · {record.student_name} · {stageLabel(record, stages)}
                        </p>
                      </div>
                      <Badge tone={record.status === 'Resolved' ? 'success' : record.status === 'Rejected' ? 'danger' : 'info'}>
                        {record.status}
                      </Badge>
                    </button>
                  ))}
                </div>
              ) : (
                <p className="px-3 py-6 text-center text-sm text-slate-500">No appeals match that search.</p>
              )}

              <p className="mt-2 px-3 py-2 text-[11px] font-semibold tracking-widest text-slate-400 uppercase">
                Jump to
              </p>
              <div className="grid gap-1 sm:grid-cols-2">
                {shortcuts.map((item) => (
                  <button
                    key={item.to}
                    type="button"
                    onClick={() => {
                      onClose();
                      navigate(item.to);
                    }}
                    className={cx(
                      'flex items-center justify-between rounded-xl px-3 py-2 text-sm text-slate-600 transition hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800',
                    )}
                  >
                    {item.label}
                    <ArrowRight className="h-3.5 w-3.5 text-slate-400" />
                  </button>
                ))}
              </div>
            </div>
          </motion.div>
        </div>
      ) : null}
    </AnimatePresence>
  );
}
