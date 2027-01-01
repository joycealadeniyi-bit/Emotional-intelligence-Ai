import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { BellOff, CheckCheck } from 'lucide-react';
import { apiGet, apiSend } from '../lib/api';
import { timeAgo } from '../lib/format';
import { cx } from '../lib/cx';
import type { NotificationItem } from '../lib/types';
import { useAuth } from '../context/AuthContext';
import { useCases } from '../context/CasesContext';

export function NotificationsPanel({ open, onClose }: { open: boolean; onClose: () => void }) {
  // Rendered as a sibling of the bell button, positioned against its wrapper.
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [loading, setLoading] = useState(false);
  const { refreshPortal, profile } = useAuth();
  const { refresh } = useCases();

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await apiGet<{ notifications: NotificationItem[] }>('/api/notifications');
      setItems(data.notifications);
    } catch {
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
    const timer = setInterval(load, 45000);
    return () => clearInterval(timer);
  }, [load]);

  const unread = items.filter((item) => !item.read).length;

  const markAll = async () => {
    await apiSend('/api/notifications', 'PATCH', {});
    await load();
    await refreshPortal();
  };

  return (
    <>
      {unread > 0 ? (
        <span className="pointer-events-none absolute top-1.5 right-1.5 flex h-2.5 w-2.5">
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-rose-400 opacity-75" />
          <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-rose-500" />
        </span>
      ) : null}

      <AnimatePresence>
        {open ? (
          <>
            <div className="fixed inset-0 z-40" onClick={onClose} />
            <motion.div
              initial={{ opacity: 0, y: -6, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -6, scale: 0.98 }}
              transition={{ duration: 0.14 }}
              className="absolute top-full right-0 z-50 mt-2 w-[min(22rem,calc(100vw-2rem))] overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl dark:border-slate-700 dark:bg-slate-900"
            >
              <div className="flex items-center justify-between border-b border-slate-200/80 px-4 py-3 dark:border-slate-800">
                <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">Notifications</p>
                {unread > 0 ? (
                  <button
                    type="button"
                    onClick={markAll}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-brand-700 hover:text-brand-600 dark:text-brand-300"
                  >
                    <CheckCheck className="h-3.5 w-3.5" />
                    Mark all read
                  </button>
                ) : null}
              </div>

              <div className="max-h-96 overflow-y-auto">
                {loading && !items.length ? (
                  <p className="px-4 py-8 text-center text-sm text-slate-500">Loading…</p>
                ) : items.length ? (
                  <ul className="divide-y divide-slate-100 dark:divide-slate-800">
                    {items.slice(0, 20).map((item) => (
                      <li key={item.id}>
                        <Link
                          to={
                            item.case_ref
                              ? profile?.role === 'student'
                                ? `/portal/appeals?ref=${item.case_ref}`
                                : `/portal/queue?ref=${item.case_ref}`
                              : '/portal'
                          }
                          onClick={async () => {
                            onClose();
                            if (!item.read) {
                              await apiSend('/api/notifications', 'PATCH', { id: item.id });
                              load();
                              refreshPortal();
                            }
                            refresh();
                          }}
                          className={cx(
                            'block px-4 py-3 transition hover:bg-slate-50 dark:hover:bg-slate-800/60',
                            !item.read && 'bg-brand-50/40 dark:bg-brand-500/5',
                          )}
                        >
                          <div className="flex items-start gap-2.5">
                            <span
                              className={cx(
                                'mt-1.5 h-2 w-2 shrink-0 rounded-full',
                                item.read ? 'bg-slate-300 dark:bg-slate-600' : 'bg-brand-600',
                              )}
                            />
                            <div className="min-w-0">
                              <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                                {item.title}
                              </p>
                              <p className="mt-0.5 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                                {item.body}
                              </p>
                              <p className="mt-1 text-[11px] text-slate-400">{timeAgo(item.created_at)}</p>
                            </div>
                          </div>
                        </Link>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <div className="flex flex-col items-center gap-2 px-4 py-10 text-center">
                    <BellOff className="h-6 w-6 text-slate-300 dark:text-slate-600" />
                    <p className="text-sm text-slate-500">You have no notifications yet.</p>
                  </div>
                )}
              </div>
            </motion.div>
          </>
        ) : null}
      </AnimatePresence>
    </>
  );
}
