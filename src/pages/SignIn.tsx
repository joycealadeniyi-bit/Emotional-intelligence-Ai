import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { ArrowRight, KeyRound, Mail } from 'lucide-react';
import supabase from '../lib/supabase';
import { signInWithGoogle } from '../lib/googleAuth';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { Crest } from '../components/Brand';
import { Alert, Button, Field, Input } from '../components/ui';

export default function SignIn() {
  const { session } = useAuth();
  const { push } = useToast();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  if (session) return <Navigate to="/portal" replace />;

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);
    if (!email.trim() || !password) {
      setError('Enter your email address and password.');
      return;
    }
    setLoading(true);
    const { error: authError } = await supabase.auth.signInWithPassword({
      email: email.trim().toLowerCase(),
      password,
    });
    setLoading(false);
    if (authError) {
      setError(
        authError.message === 'Invalid login credentials'
          ? 'That email and password combination was not recognised.'
          : authError.message,
      );
      return;
    }
    push('Signed in successfully.', 'success');
    navigate('/portal');
  };

  return (
    <div className="grid min-h-[100dvh] lg:grid-cols-2">
      <div className="relative hidden overflow-hidden bg-ledger p-12 text-white lg:flex lg:flex-col lg:justify-between">
        <img
          src="/images/graduation.jpg"
          alt=""
          aria-hidden="true"
          className="absolute inset-0 h-full w-full object-cover opacity-20 mix-blend-luminosity"
        />
        <div className="bg-grid absolute inset-0 opacity-30" />
        <div className="relative">
          <Link to="/" className="inline-flex items-center gap-3">
            <Crest className="h-11 w-11" id="crest-signin" />
            <div>
              <p className="font-serif text-lg font-semibold">ResultTrail</p>
              <p className="text-xs text-white/65">LASU Result Tracking Portal</p>
            </div>
          </Link>
        </div>

        <div className="relative max-w-md">
          <h1 className="font-serif text-4xl leading-tight font-semibold">
            One place for every result appeal.
          </h1>
          <p className="mt-4 text-sm leading-relaxed text-white/75">
            Students file and follow appeals. Lecturers, advisers, heads of department, deans and the Exams
            &amp; Records unit act on them in a defined order — with every action recorded.
          </p>
          <ul className="mt-8 space-y-2.5 text-sm text-white/80">
            {[
              'Transparent approval chain with named owners',
              'Published service target on every appeal',
              'Tamper-evident audit trail',
            ].map((item) => (
              <li key={item} className="flex items-center gap-2.5">
                <span className="h-1.5 w-1.5 rounded-full bg-gold-400" />
                {item}
              </li>
            ))}
          </ul>
        </div>

        <p className="relative text-xs text-white/50">
          Lagos State University · Ojo, Epe and Ikeja campuses
        </p>
      </div>

      <div className="flex items-center justify-center bg-white px-4 py-10 sm:px-8 sm:py-12 dark:bg-slate-950">
        <div className="w-full max-w-md">
          <Link to="/" className="mb-7 inline-flex items-center gap-2.5 lg:hidden">
            <Crest className="h-10 w-10" id="crest-signin-mobile" />
            <span className="font-serif text-lg font-semibold text-slate-900 dark:text-white">ResultTrail</span>
          </Link>

          <h2 className="font-serif text-3xl font-semibold tracking-tight text-slate-900 dark:text-white">
            Sign in
          </h2>
          <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
            Use your institutional account to access the portal.
          </p>

          {error ? (
            <div className="mt-5">
              <Alert tone="danger">{error}</Alert>
            </div>
          ) : null}

          <form onSubmit={submit} className="mt-6 space-y-4" noValidate>
            <Field label="Email address" required>
              <div className="relative">
                <Mail className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <Input
                  type="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="Your email address"
                  autoComplete="username"
                  className="pl-10"
                  required
                />
              </div>
            </Field>

            <Field label="Password" required>
              <div className="relative">
                <KeyRound className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <Input
                  type="password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="Your password"
                  autoComplete="current-password"
                  className="pl-10"
                  required
                />
              </div>
            </Field>

            <Button type="submit" size="lg" className="w-full" loading={loading}>
              Sign in
              <ArrowRight className="h-4 w-4" />
            </Button>
          </form>

          <div className="my-6 flex items-center gap-3">
            <span className="h-px flex-1 bg-slate-200 dark:bg-slate-800" />
            <span className="text-xs text-slate-400">or</span>
            <span className="h-px flex-1 bg-slate-200 dark:bg-slate-800" />
          </div>

          <Button
            type="button"
            variant="outline"
            size="lg"
            className="w-full"
            onClick={() => signInWithGoogle('ResultTrail')}
          >
            <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="#4285F4"
                d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v2.98h3.86c2.26-2.09 3.56-5.17 3.56-8.8z"
              />
              <path
                fill="#34A853"
                d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-2.98c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"
              />
              <path
                fill="#FBBC05"
                d="M5.27 14.31c-.24-.72-.38-1.49-.38-2.31s.14-1.59.38-2.31V6.6H1.29C.47 8.23 0 10.06 0 12s.47 3.77 1.29 5.4l3.98-3.09z"
              />
              <path
                fill="#EA4335"
                d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.6l3.98 3.09c.95-2.85 3.6-4.94 6.73-4.94z"
              />
            </svg>
            Continue with Google
          </Button>

          <p className="mt-6 text-center text-sm text-slate-500 dark:text-slate-400">
            New student?{' '}
            <Link to="/register" className="font-semibold text-brand-700 hover:underline dark:text-brand-300">
              Create an account
            </Link>
          </p>
          <p className="mt-2 text-center text-xs text-slate-400">
            Staff accounts are provisioned by the portal administrator.
          </p>
        </div>
      </div>
    </div>
  );
}
