import { useEffect, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import supabase from '../lib/supabase';
import { apiFallback, apiGet } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { LEVELS } from '../lib/constants';
import type { Department } from '../lib/types';
import { Crest } from '../components/Brand';
import { Alert, Button, Field, Input, Select } from '../components/ui';

export default function Register() {
  const { session } = useAuth();
  const { push } = useToast();
  const navigate = useNavigate();
  const [departments, setDepartments] = useState<Department[]>([]);
  const [form, setForm] = useState({
    full_name: '',
    email: '',
    password: '',
    matric_no: '',
    department: '',
    level: '300',
  });
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    apiGet<{ departments: Department[] }>('/api/public')
      .then((data) => setDepartments(data.departments || []))
      .catch(() => setDepartments(apiFallback<{ departments: Department[] }>('public')?.departments || []));
  }, []);

  if (session) return <Navigate to="/portal" replace />;

  const faculties = Array.from(new Set(departments.map((d) => d.faculty)));
  const selectedFaculty = departments.find((d) => d.name === form.department)?.faculty || '';

  const update = (key: string, value: string) => setForm((prev) => ({ ...prev, [key]: value }));

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);
    setNotice(null);

    if (form.full_name.trim().length < 3) return setError('Enter your full name as it appears on your records.');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) return setError('Enter a valid email address.');
    if (form.password.length < 8) return setError('Choose a password of at least 8 characters.');
    if (!/^[A-Za-z0-9/]{6,15}$/.test(form.matric_no.trim())) {
      return setError('Enter a valid matriculation number (letters and digits only).');
    }
    if (!form.department) return setError('Select your department.');

    setLoading(true);
    const { data, error: authError } = await supabase.auth.signUp({
      email: form.email.trim().toLowerCase(),
      password: form.password,
      options: {
        data: {
          full_name: form.full_name.trim(),
          matric_no: form.matric_no.trim().toUpperCase(),
          department: form.department,
          faculty: selectedFaculty,
          level: form.level,
        },
      },
    });
    setLoading(false);

    if (authError) {
      setError(authError.message);
      return;
    }

    if (data.session) {
      push('Account created. Welcome to ResultTrail.', 'success');
      navigate('/portal');
      return;
    }

    setNotice(
      'Account created. Check your inbox for a confirmation link, then sign in to complete your registration.',
    );
  };

  return (
    <div className="grid min-h-[100dvh] lg:grid-cols-2">
      <div className="relative hidden overflow-hidden bg-ledger p-12 text-white lg:flex lg:flex-col lg:justify-between">
        <img
          src="/images/students.jpg"
          alt=""
          aria-hidden="true"
          className="absolute inset-0 h-full w-full object-cover opacity-20 mix-blend-luminosity"
        />
        <div className="bg-grid absolute inset-0 opacity-30" />
        <Link to="/" className="relative inline-flex items-center gap-3">
          <Crest className="h-11 w-11" id="crest-register" />
          <div>
            <p className="font-serif text-lg font-semibold">ResultTrail</p>
            <p className="text-xs text-white/65">LASU Result Tracking Portal</p>
          </div>
        </Link>

        <div className="relative max-w-md">
          <h1 className="font-serif text-4xl leading-tight font-semibold">
            Create your student account.
          </h1>
          <p className="mt-4 text-sm leading-relaxed text-white/75">
            Your account lets you file result appeals, attach supporting documents, follow each stage of the
            approval chain and keep a permanent record of every decision.
          </p>
        </div>

        <p className="relative text-xs text-white/50">
          Already registered?{' '}
          <Link to="/signin" className="font-semibold text-gold-300 hover:underline">
            Sign in instead
          </Link>
        </p>
      </div>

      <div className="flex items-center justify-center bg-white px-4 py-10 sm:px-8 sm:py-12 dark:bg-slate-950">
        <div className="w-full max-w-lg">
          <Link to="/" className="mb-7 inline-flex items-center gap-2.5 lg:hidden">
            <Crest className="h-10 w-10" id="crest-register-mobile" />
            <span className="font-serif text-lg font-semibold text-slate-900 dark:text-white">ResultTrail</span>
          </Link>
          <h2 className="font-serif text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl dark:text-white">
            Student registration
          </h2>
          <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
            Use your institutional email address where possible.
          </p>

          {error ? (
            <div className="mt-5">
              <Alert tone="danger">{error}</Alert>
            </div>
          ) : null}
          {notice ? (
            <div className="mt-5">
              <Alert tone="success" title="Almost there">
                {notice}
              </Alert>
            </div>
          ) : null}

          <form onSubmit={submit} className="mt-6 space-y-4" noValidate>
            <Field label="Full name" required>
              <Input
                value={form.full_name}
                onChange={(event) => update('full_name', event.target.value)}
                placeholder="Your full name"
                autoComplete="name"
                required
              />
            </Field>

            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Email address" required>
                <Input
                  type="email"
                  value={form.email}
                  onChange={(event) => update('email', event.target.value)}
                  placeholder="Your email address"
                  autoComplete="email"
                  required
                />
              </Field>
              <Field label="Matriculation number" required>
                <Input
                  value={form.matric_no}
                  onChange={(event) => update('matric_no', event.target.value.toUpperCase())}
                  placeholder="Your matriculation number"
                  required
                />
              </Field>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Department" required>
                <Select value={form.department} onChange={(event) => update('department', event.target.value)} required>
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
              <Field label="Level" required>
                <Select value={form.level} onChange={(event) => update('level', event.target.value)}>
                  {LEVELS.map((level) => (
                    <option key={level} value={level}>
                      {level} Level
                    </option>
                  ))}
                </Select>
              </Field>
            </div>

            <Field label="Password" hint="At least 8 characters." required>
              <Input
                type="password"
                value={form.password}
                onChange={(event) => update('password', event.target.value)}
                autoComplete="new-password"
                required
              />
            </Field>

            <Button type="submit" size="lg" className="w-full" loading={loading}>
              Create account
              <ArrowRight className="h-4 w-4" />
            </Button>
          </form>

          <p className="mt-6 text-center text-sm text-slate-500 dark:text-slate-400">
            Already have an account?{' '}
            <Link to="/signin" className="font-semibold text-brand-700 hover:underline dark:text-brand-300">
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
