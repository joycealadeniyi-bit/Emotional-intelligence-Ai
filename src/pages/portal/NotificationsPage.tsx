import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { BellOff, CheckCheck } from 'lucide-react';
import { apiGet, apiSend } from '../../lib/api';
import { fmtDateTime } from '../../lib/format';
import type { NotificationItem } from '../../lib/types';
import { useAuth } from '../../context/AuthContext';
import { Button, Card, EmptyState, PageHeader, Skeleton } from '../../components/ui';
import { cx } from '../../lib/cx';

export default function NotificationsPage() {
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const { profile, refreshPortal } = useAuth();

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await apiGet<{ notifications: NotificationItem[] }>('/api/notifications');
      setItems(data.notifications);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const markAll = async () => {
    await apiSend('/api/notifications', 'PATCH', {});
    await load();
    await refreshPortal();
  };

  const unread = items.filter((item) => !item.read).length;

  return (
    <div>
      <PageHeader
        eyebrow="Account"
        title="Notifications"
        subtitle={unread ? `${unread} unread` : 'You are up to date'}
        actions={
          unread ? (
            <Button variant="outline" onClick={markAll} icon={<CheckCheck className="h-4 w-4" />}>
              Mark all read
            </Button>
          ) : undefined
        }
      />

      <Card>
        {loading ? (
          <div className="space-y-3 p-5">
            {[0, 1, 2, 3].map((row) => (
              <Skeleton key={row} className="h-16 w-full" />
            ))}
          </div>
        ) : items.length ? (
          <ul className="divide-y divide-slate-100 dark:divide-slate-800">
            {items.map((item) => (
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
                    if (!item.read) {
                      await apiSend('/api/notifications', 'PATCH', { id: item.id });
                      load();
                      refreshPortal();
                    }
                  }}
                  className={cx(
                    'block px-5 py-4 transition hover:bg-slate-50 dark:hover:bg-slate-800/50',
                    !item.read && 'bg-brand-50/40 dark:bg-brand-500/5',
                  )}
                >
                  <div className="flex items-start gap-3">
                    <span
                      className={cx(
                        'mt-1.5 h-2 w-2 shrink-0 rounded-full',
                        item.read ? 'bg-slate-300 dark:bg-slate-600' : 'bg-brand-600',
                      )}
                    />
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">{item.title}</p>
                      <p className="mt-0.5 text-sm text-slate-600 dark:text-slate-400">{item.body}</p>
                      <p className="mt-1 text-xs text-slate-400">{fmtDateTime(item.created_at)}</p>
                    </div>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState
            icon={<BellOff className="h-6 w-6" />}
            title="No notifications"
            description="You will be notified when an appeal you are involved in changes stage."
          />
        )}
      </Card>
    </div>
  );
}
