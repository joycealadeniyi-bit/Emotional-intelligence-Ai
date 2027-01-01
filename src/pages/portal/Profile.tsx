import { useEffect, useState } from 'react';
import { KeyRound, LogOut, Save, UserCircle2 } from 'lucide-react';
import supabase from '../../lib/supabase';
import { apiSend } from '../../lib/api';
import { LEVELS } from '../../lib/constants';
import { ROLE_META } from '../../lib/constants';
import { fmtDate } from '../../lib/format';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { Alert, Badge, Button, Card, CardHeader, Field, Input, PageHeader, Select } from '../../components/ui';
import { Crest } from '../../components/Brand';
import { initials } from '../../lib/format';

export default function Profile() {
  const { profile, departments, refreshPortal, signOut } = useAuth();
  const { push } = useToast();
  const [form, setForm] = useState({
    full_name: '',
    phone: '',
    matric_no: '',
    department: '',
    level: '',
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [passwordLoading, setPasswordLoading] = useState(false);

  useEffect(() => {
    if (profile) {
      setForm({
        full_name: profile.full_name || '',
        phone: profile.phone || '',
        matric_no: profile.matric_no || '',
        department: profile.department || '',
        level: profile.level || '',
      });
    }
  }, [profile]);

  if (!profile) return null;

  const isStudent = profile.role === 'student';
  const faculties = Array.from(new Set(departments.map((d) => d.faculty)));

  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);
    setSaving(true);
    try {
      await apiSend('/api/profile', 'PUT', form);
      await refreshPortal();
      push('Profile updated.', 'success');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save changes.');
    } finally {
      setSaving(false);
    }
  };

  const changePassword = async (event: React.FormEvent) => {
    event.preventDefault();
    if (password.length < 8) {
      push('Choose a password of at least 8 characters.', 'error');
      return;
    }
    if (password !== confirm) {
      push('The two passwords do not match.', 'error');
      return;
    }
    setPasswordLoading(true);
    const { error: authError } = await supabase.auth.updateUser({ password });
    setPasswordLoading(false);
    if (authError) {
      push(authError.message, 'error');
      return;
    }
    setPassword('');
    setConfirm('');
    push('Password updated.', 'success');
  };

  return (
    <div>
      <PageHeader eyebrow="Account" title="Profile" subtitle="Your portal identity and security settings." />

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="p-6 text-center">
          <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-ledger text-xl font-bold text-white">
            {initials(profile.full_name)}
          </div>
          <h2 className="mt-4 font-serif text-xl font-semibold text-slate-900 dark:text-white">
            {profile.full_name}
          </h2>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{profile.email}</p>
          <div className="mt-3 flex justify-center">
            <Badge tone="info">{ROLE_META[profile.role].label}</Badge>
          </div>
          <p className="mt-4 text-xs text-slate-400">Member since {fmtDate(profile.created_at)}</p>
          <Button
            variant="outline"
            className="mt-6 w-full"
            onClick={signOut}
            icon={<LogOut className="h-4 w-4" />}
          >
            Sign out
          </Button>
        </Card>

        <div className="space-y-6 lg:col-span-2">
          <Card>
            <CardHeader title="Details" subtitle="Keep your record accurate — it appears on every appeal." />
            <form onSubmit={save} className="space-y-4 p-5">
              {error ? <Alert tone="danger">{error}</Alert> : null}

              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Full name" required>
                  <Input
                    value={form.full_name}
                    onChange={(event) => setForm({ ...form, full_name: event.target.value })}
                    required
                  />
                </Field>
                <Field label="Phone number">
                  <Input
                    value={form.phone}
                    onChange={(event) => setForm({ ...form, phone: event.target.value })}
                    placeholder="Your phone number"
                  />
                </Field>
              </div>

              {isStudent ? (
                <>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <Field label="Matriculation number" required>
                      <Input
                        value={form.matric_no}
                        onChange={(event) => setForm({ ...form, matric_no: event.target.value.toUpperCase() })}
                        required
                      />
                    </Field>
                    <Field label="Level">
                      <Select value={form.level} onChange={(event) => setForm({ ...form, level: event.target.value })}>
                        <option value="">Select level</option>
                        {LEVELS.map((level) => (
                          <option key={level} value={level}>
                            {level} Level
                          </option>
                        ))}
                      </Select>
                    </Field>
                  </div>
                  <Field label="Department">
                    <Select
                      value={form.department}
                      onChange={(event) => setForm({ ...form, department: event.target.value })}
                    >
                      <option value="">Select department</option>
                      {faculties.map((faculty) => (
                        <optgroup key={faculty} label={faculty}>
                          {departments
                            .filter((d) => d.faculty === faculty)
                            .map((d) => (
                              <option key={d.id} value={d.name}>
                                {d.name}
                              </option>
                            ))}
                        </optgroup>
                      ))}
                    </Select>
                  </Field>
                </>
              ) : (
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="Department">
                    <Input value={profile.department || ''} disabled />
                  </Field>
                  <Field label="Title">
                    <Input value={profile.staff_title || ROLE_META[profile.role].label} disabled />
                  </Field>
                </div>
              )}

              <div className="flex justify-end">
                <Button type="submit" loading={saving} icon={<Save className="h-4 w-4" />}>
                  Save changes
                </Button>
              </div>
            </form>
          </Card>

          <Card>
            <CardHeader title="Password" subtitle="Update the password used to sign in." />
            <form onSubmit={changePassword} className="space-y-4 p-5">
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="New password" hint="At least 8 characters.">
                  <Input
                    type="password"
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    autoComplete="new-password"
                  />
                </Field>
                <Field label="Confirm password">
                  <Input
                    type="password"
                    value={confirm}
                    onChange={(event) => setConfirm(event.target.value)}
                    autoComplete="new-password"
                  />
                </Field>
              </div>
              <div className="flex justify-end">
                <Button
                  type="submit"
                  variant="outline"
                  loading={passwordLoading}
                  icon={<KeyRound className="h-4 w-4" />}
                >
                  Update password
                </Button>
              </div>
            </form>
          </Card>

          <Card className="flex items-center gap-4 p-5">
            <Crest className="h-12 w-12 shrink-0" id="crest-profile" />
            <div className="min-w-0">
              <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Lagos State University · ResultTrail
              </p>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                Role changes and account activation are handled by the portal administrator.
              </p>
            </div>
            <UserCircle2 className="ml-auto hidden h-6 w-6 text-slate-300 sm:block dark:text-slate-700" />
          </Card>
        </div>
      </div>
    </div>
  );
}
