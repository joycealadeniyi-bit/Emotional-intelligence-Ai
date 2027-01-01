import { useCallback, useEffect, useMemo, useState } from 'react';
import { Plus, Search, Trash2, UserCheck } from 'lucide-react';
import { apiGet, apiSend } from '../../lib/api';
import { ROLE_META } from '../../lib/constants';
import { fmtDate } from '../../lib/format';
import type { Course, Profile, Role } from '../../lib/types';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { Badge, Button, Card, Field, Input, PageHeader, Select, Skeleton } from '../../components/ui';
import { cx } from '../../lib/cx';

const ROLES: Role[] = ['student', 'lecturer', 'adviser', 'hod', 'dean', 'records', 'admin'];

export default function Directory() {
  const { profile, refreshPortal } = useAuth();
  const { push } = useToast();
  const [tab, setTab] = useState<'users' | 'courses'>('users');
  const [users, setUsers] = useState<Profile[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [courseForm, setCourseForm] = useState({ code: '', title: '', units: '3', department: '', level: '' });
  const [savingCourse, setSavingCourse] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await apiGet<{ users: Profile[]; courses: Course[] }>('/api/admin');
      setUsers(data.users);
      setCourses(data.courses);
    } catch (err) {
      push(err instanceof Error ? err.message : 'Unable to load the directory.', 'error');
    } finally {
      setLoading(false);
    }
  }, [push]);

  useEffect(() => {
    load();
  }, [load]);

  const filteredUsers = useMemo(() => {
    const needle = search.trim().toLowerCase();
    if (!needle) return users;
    return users.filter(
      (user) =>
        user.full_name.toLowerCase().includes(needle) ||
        user.email.toLowerCase().includes(needle) ||
        (user.department || '').toLowerCase().includes(needle) ||
        (user.matric_no || '').toLowerCase().includes(needle),
    );
  }, [users, search]);

  const updateUser = async (id: string, changes: Record<string, unknown>) => {
    try {
      await apiSend('/api/admin', 'PUT', { kind: 'user', id, ...changes });
      push('Account updated.', 'success');
      load();
    } catch (err) {
      push(err instanceof Error ? err.message : 'Update failed.', 'error');
    }
  };

  const addCourse = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!courseForm.code.trim() || !courseForm.title.trim()) {
      push('Course code and title are required.', 'error');
      return;
    }
    setSavingCourse(true);
    try {
      await apiSend('/api/admin', 'POST', { kind: 'course', ...courseForm, units: Number(courseForm.units) });
      setCourseForm({ code: '', title: '', units: '3', department: '', level: '' });
      push('Course added to the catalogue.', 'success');
      await load();
      await refreshPortal();
    } catch (err) {
      push(err instanceof Error ? err.message : 'Unable to add the course.', 'error');
    } finally {
      setSavingCourse(false);
    }
  };

  const removeCourse = async (id: number) => {
    try {
      await apiSend('/api/admin', 'DELETE', { kind: 'course', id });
      push('Course removed.', 'success');
      await load();
      await refreshPortal();
    } catch (err) {
      push(err instanceof Error ? err.message : 'Unable to remove the course.', 'error');
    }
  };

  return (
    <div>
      <PageHeader
        eyebrow="Administration"
        title="Directory"
        subtitle="Manage portal accounts, roles and the course catalogue."
      />

      <div className="mb-5 flex flex-wrap items-center gap-3">
        <div className="flex rounded-xl border border-slate-200/80 bg-white p-1 dark:border-slate-800 dark:bg-slate-900">
          {(['users', 'courses'] as const).map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => setTab(item)}
              className={cx(
                'rounded-lg px-4 py-1.5 text-xs font-semibold capitalize transition',
                tab === item
                  ? 'bg-brand-700 text-white'
                  : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800',
              )}
            >
              {item}
            </button>
          ))}
        </div>

        {tab === 'users' ? (
          <div className="relative ml-auto w-full sm:w-72">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <Input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search name, email or department"
              className="pl-9"
            />
          </div>
        ) : null}
      </div>

      {loading ? (
        <Skeleton className="h-72 w-full" />
      ) : tab === 'users' ? (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200/80 text-[11px] font-semibold tracking-wider text-slate-400 uppercase dark:border-slate-800">
                  <th className="px-5 py-3">Person</th>
                  <th className="px-4 py-3">Department</th>
                  <th className="px-4 py-3">Role</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-5 py-3 text-right">Joined</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                {filteredUsers.map((user) => (
                  <tr key={user.id} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40">
                    <td className="px-5 py-3.5">
                      <p className="font-medium text-slate-900 dark:text-slate-100">{user.full_name}</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {user.email}
                        {user.matric_no ? ` · ${user.matric_no}` : ''}
                      </p>
                    </td>
                    <td className="px-4 py-3.5 text-slate-600 dark:text-slate-300">{user.department || '—'}</td>
                    <td className="px-4 py-3.5">
                      <Select
                        value={user.role}
                        disabled={user.id === profile?.id}
                        onChange={(event) => updateUser(user.id, { role: event.target.value })}
                        className="w-44 py-1.5 text-xs"
                      >
                        {ROLES.map((role) => (
                          <option key={role} value={role}>
                            {ROLE_META[role].label}
                          </option>
                        ))}
                      </Select>
                    </td>
                    <td className="px-4 py-3.5">
                      <button
                        type="button"
                        disabled={user.id === profile?.id}
                        onClick={() => updateUser(user.id, { active: !user.active })}
                        className="disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        <Badge tone={user.active ? 'success' : 'neutral'} dot>
                          {user.active ? 'Active' : 'Suspended'}
                        </Badge>
                      </button>
                    </td>
                    <td className="px-5 py-3.5 text-right text-xs text-slate-500 dark:text-slate-400">
                      {fmtDate(user.created_at)}
                    </td>
                  </tr>
                ))}
                {!filteredUsers.length ? (
                  <tr>
                    <td colSpan={5} className="px-5 py-10 text-center text-sm text-slate-500">
                      No accounts match that search.
                    </td>
                  </tr>
                ) : null}
              </tbody>
            </table>
          </div>

          <ul className="divide-y divide-slate-100 md:hidden dark:divide-slate-800">
            {filteredUsers.map((user) => (
              <li key={user.id} className="space-y-3 px-4 py-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-slate-900 dark:text-slate-100">{user.full_name}</p>
                    <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                      {user.email}
                      {user.matric_no ? ` · ${user.matric_no}` : ''}
                    </p>
                    <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{user.department || '—'}</p>
                  </div>
                  <button
                    type="button"
                    disabled={user.id === profile?.id}
                    onClick={() => updateUser(user.id, { active: !user.active })}
                    className="shrink-0 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <Badge tone={user.active ? 'success' : 'neutral'} dot>
                      {user.active ? 'Active' : 'Suspended'}
                    </Badge>
                  </button>
                </div>
                <Select
                  value={user.role}
                  disabled={user.id === profile?.id}
                  onChange={(event) => updateUser(user.id, { role: event.target.value })}
                >
                  {ROLES.map((role) => (
                    <option key={role} value={role}>
                      {ROLE_META[role].label}
                    </option>
                  ))}
                </Select>
              </li>
            ))}
            {!filteredUsers.length ? (
              <li className="px-4 py-10 text-center text-sm text-slate-500">No accounts match that search.</li>
            ) : null}
          </ul>
        </Card>
      ) : (
        <div className="grid gap-6 lg:grid-cols-3">
          <Card className="p-5 lg:col-span-1">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">Add a course</h3>
            <form onSubmit={addCourse} className="mt-4 space-y-3">
              <Field label="Course code" required>
                <Input
                  value={courseForm.code}
                  onChange={(event) => setCourseForm({ ...courseForm, code: event.target.value.toUpperCase() })}
                  placeholder="Course code"
                  required
                />
              </Field>
              <Field label="Title" required>
                <Input
                  value={courseForm.title}
                  onChange={(event) => setCourseForm({ ...courseForm, title: event.target.value })}
                  placeholder="Course title"
                  required
                />
              </Field>
              <div className="grid grid-cols-2 gap-3">
                <Field label="Units">
                  <Input
                    type="number"
                    min={1}
                    max={6}
                    value={courseForm.units}
                    onChange={(event) => setCourseForm({ ...courseForm, units: event.target.value })}
                  />
                </Field>
                <Field label="Level">
                  <Input
                    value={courseForm.level}
                    onChange={(event) => setCourseForm({ ...courseForm, level: event.target.value })}
                    placeholder="Level"
                  />
                </Field>
              </div>
              <Field label="Department">
                <Input
                  value={courseForm.department}
                  onChange={(event) => setCourseForm({ ...courseForm, department: event.target.value })}
                  placeholder="Department"
                />
              </Field>
              <Button type="submit" className="w-full" loading={savingCourse} icon={<Plus className="h-4 w-4" />}>
                Add course
              </Button>
            </form>
          </Card>

          <Card className="overflow-hidden lg:col-span-2">
            <div className="flex items-center justify-between border-b border-slate-200/70 px-5 py-4 dark:border-slate-800">
              <div>
                <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">Course catalogue</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">{courses.length} courses available to students</p>
              </div>
              <UserCheck className="h-4 w-4 text-slate-300" />
            </div>
            <div className="max-h-[32rem] overflow-y-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200/80 text-[11px] font-semibold tracking-wider text-slate-400 uppercase dark:border-slate-800">
                    <th className="px-5 py-3">Code</th>
                    <th className="px-4 py-3">Title</th>
                    <th className="px-4 py-3">Units</th>
                    <th className="px-4 py-3">Department</th>
                    <th className="px-5 py-3 text-right" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                  {courses.map((course) => (
                    <tr key={course.id} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40">
                      <td className="px-5 py-3 font-mono text-xs font-semibold text-slate-900 dark:text-slate-100">
                        {course.code}
                      </td>
                      <td className="px-4 py-3 text-slate-700 dark:text-slate-300">{course.title}</td>
                      <td className="tabular px-4 py-3 text-slate-600 dark:text-slate-400">{course.units}</td>
                      <td className="px-4 py-3 text-slate-600 dark:text-slate-400">{course.department || '—'}</td>
                      <td className="px-5 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => removeCourse(course.id)}
                          className="rounded-lg p-1.5 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/10"
                          aria-label={`Remove ${course.code}`}
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}
