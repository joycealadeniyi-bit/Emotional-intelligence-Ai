import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  BellRing,
  CheckCircle2,
  ChevronDown,
  Clock,
  FileCheck2,
  FileSearch,
  Lock,
  Printer,
  ShieldCheck,
  Sparkles,
  Award,
  Layers,
  Timer,
  Building2,
} from 'lucide-react';
import { apiFallback, apiGet, query } from '../lib/api';
import type { PublicMetrics, Stage } from '../lib/types';
import { PublicLayout } from '../components/Layout';
import { Button, Input, Skeleton } from '../components/ui';
import { Crest } from '../components/Brand';
import { cx } from '../lib/cx';

interface PublicResponse {
  metrics: PublicMetrics;
  stages: Stage[];
  settings: { portal_name: string; sla_hours: number; support_email: string; session_current: string };
}

const FEATURES = [
  {
    icon: FileCheck2,
    title: 'Structured approval chain',
    body: 'Appeals move from course lecturer to the registry in a defined order, so nothing stalls silently.',
  },
  {
    icon: Clock,
    title: 'Published service targets',
    body: 'Every appeal carries a deadline. Students and staff can see the time remaining at a glance.',
  },
  {
    icon: ShieldCheck,
    title: 'Tamper-evident audit log',
    body: 'Each action is hash-chained. Any alteration to the record is detectable when the chain is verified.',
  },
  {
    icon: BellRing,
    title: 'Automatic notifications',
    body: 'The student and the next approver are notified the moment an appeal changes stage.',
  },
  {
    icon: Lock,
    title: 'Private evidence handling',
    body: 'Supporting documents are stored privately and served through short-lived signed links.',
  },
  {
    icon: Printer,
    title: 'Printable case packets',
    body: 'A complete, printable record of any appeal for departmental files and student copies.',
  },
];

const FAQ = [
  {
    q: 'Who can file a result appeal?',
    a: 'Any registered student of the university with a portal account. You will need your matriculation number and the course details for the result in question.',
  },
  {
    q: 'What supporting documents should I attach?',
    a: 'Attach whatever evidences the discrepancy: a course assessment slip, continuous assessment receipt, examination attendance proof or a screenshot of the published result. PDF and image files up to 4 MB are accepted.',
  },
  {
    q: 'How long does an appeal take?',
    a: 'Each appeal carries a service target published by the Exams & Records unit. The current target is shown on your appeal and in the service metrics on this page.',
  },
  {
    q: 'Can I follow my appeal without signing in?',
    a: 'Yes. Use the appeal reference and the matriculation number on the appeal to view its current stage and history on the tracking page.',
  },
  {
    q: 'What happens if an approver needs more information?',
    a: 'The appeal is returned to you with a note explaining what is required. Respond from your portal and the appeal resumes at the same stage.',
  },
  {
    q: 'Can an appeal be rejected?',
    a: 'Yes. If the record is confirmed to be correct, the appeal is closed with a written explanation that remains on the case file.',
  },
];

export default function Landing() {
  const [data, setData] = useState<PublicResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [ref, setRef] = useState('');
  const [matric, setMatric] = useState('');
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const navigate = useNavigate();

  useEffect(() => {
    apiGet<PublicResponse>('/api/public')
      .then(setData)
      .catch(() => setData(apiFallback<PublicResponse>('public')))
      .finally(() => setLoading(false));
  }, []);

  const metrics = data?.metrics;
  const stages = data?.stages || [];

  const track = (event: React.FormEvent) => {
    event.preventDefault();
    navigate(`/track${query({ ref: ref.trim().toUpperCase(), matric: matric.trim().toUpperCase() })}`);
  };

  const metricTiles = [
    {
      label: 'Appeals on record',
      value: metrics?.total ?? 0,
      meta: 'Since the portal opened',
      icon: Layers,
    },
    {
      label: 'Resolution rate',
      value: `${metrics?.resolutionRate ?? 0}%`,
      meta: `${metrics?.resolved ?? 0} closed`,
      icon: Award,
    },
    {
      label: 'Median turnaround',
      value: metrics?.medianTurnaroundHours ? `${Math.round(metrics.medianTurnaroundHours)}h` : '—',
      meta: 'Submission to decision',
      icon: Timer,
    },
    {
      label: 'Courses covered',
      value: metrics?.courses ?? 0,
      meta: 'In the portal catalogue',
      icon: Building2,
    },
  ];

  return (
    <PublicLayout>
      {/* Hero */}
      <section className="relative overflow-hidden bg-ledger text-white">
        <div className="bg-grid absolute inset-0 opacity-35" />
        <div className="relative mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8 lg:py-24">
          <div className="grid items-center gap-10 lg:grid-cols-12 lg:gap-12">
            <div className="lg:col-span-7">
              <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-[11px] font-semibold tracking-wide text-gold-300 sm:text-xs">
                <Sparkles className="h-3.5 w-3.5" />
                Lagos State University · Official portal
              </span>
              <h1 className="mt-5 font-serif text-[2.35rem] leading-[1.08] font-semibold tracking-tight sm:mt-6 sm:text-5xl lg:text-[3.5rem]">
                Every result appeal, tracked to resolution.
              </h1>
              <p className="mt-4 max-w-xl text-base leading-relaxed text-white/75 sm:mt-5 sm:text-lg">
                ResultTrail routes each appeal from your course lecturer to the Exams &amp; Records unit —
                with a published service target, a transparent approval chain and a tamper-evident audit
                trail.
              </p>

              <div className="mt-7 flex flex-col gap-3 sm:mt-8 sm:flex-row sm:flex-wrap sm:items-center">
                <Button
                  size="lg"
                  variant="gold"
                  className="w-full sm:w-auto"
                  onClick={() => navigate('/signin')}
                >
                  Sign in to the portal
                  <ArrowRight className="h-4 w-4" />
                </Button>
                <Button
                  size="lg"
                  variant="outline"
                  onClick={() => navigate('/register')}
                  className="w-full border-white/25 bg-white/5 text-white hover:border-white/40 hover:bg-white/10 hover:text-white sm:w-auto dark:border-white/25 dark:bg-white/5 dark:text-white"
                >
                  Create a student account
                </Button>
              </div>

              <dl className="mt-8 grid max-w-lg grid-cols-3 gap-4 border-t border-white/12 pt-5 sm:mt-10 sm:gap-6 sm:pt-6">
                <div>
                  <dt className="text-[11px] text-white/55 sm:text-xs">Approval stages</dt>
                  <dd className="tabular mt-1 font-serif text-2xl font-semibold text-gold-300 sm:text-3xl">
                    {loading ? '—' : stages.length}
                  </dd>
                </div>
                <div>
                  <dt className="text-[11px] text-white/55 sm:text-xs">Service target</dt>
                  <dd className="tabular mt-1 font-serif text-2xl font-semibold text-gold-300 sm:text-3xl">
                    {loading ? '—' : `${data?.settings.sla_hours ?? 72}h`}
                  </dd>
                </div>
                <div>
                  <dt className="text-[11px] text-white/55 sm:text-xs">Audit coverage</dt>
                  <dd className="tabular mt-1 font-serif text-2xl font-semibold text-gold-300 sm:text-3xl">100%</dd>
                </div>
              </dl>
            </div>

            <div className="lg:col-span-5">
              <div className="relative mx-auto max-w-md lg:max-w-none">
                <div className="relative overflow-hidden rounded-3xl border border-white/12 shadow-2xl">
                  <img
                    src="/images/students.jpg"
                    alt="Students reviewing academic records in the university library"
                    className="h-60 w-full object-cover sm:h-80 lg:h-96"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-brand-950/80 via-brand-950/10 to-transparent" />
                  {data?.settings.session_current ? (
                    <span className="absolute top-3 left-3 rounded-full bg-slate-950/65 px-3 py-1 text-[11px] font-semibold text-white backdrop-blur-sm">
                      Current session · {data.settings.session_current}
                    </span>
                  ) : null}
                </div>
                <div className="absolute right-3 bottom-3 w-52 rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-xl sm:-bottom-6 sm:right-auto sm:-left-6 sm:w-64 sm:p-4 dark:border-slate-700 dark:bg-slate-900">
                  <p className="text-[10px] font-semibold tracking-widest text-slate-400 uppercase sm:text-[11px]">
                    Resolved within target
                  </p>
                  <p className="tabular mt-1 font-serif text-2xl font-semibold text-slate-900 sm:text-3xl dark:text-white">
                    {loading ? '—' : metrics?.onTimeRate == null ? '—' : `${metrics.onTimeRate}%`}
                  </p>
                  <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                    <div
                      className="h-full rounded-full bg-emerald-500 transition-all duration-700"
                      style={{ width: `${metrics?.onTimeRate ?? 0}%` }}
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Trust strip */}
      <section className="border-b border-slate-200/80 bg-white dark:border-slate-800 dark:bg-slate-900">
        <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-4 sm:flex-row sm:flex-wrap sm:items-center sm:justify-center sm:gap-8 sm:px-6 lg:px-8">
          {[
            'NUC accredited institution',
            'Official university portal',
            'Tamper-evident audit trail',
            'Private document storage',
          ].map((item) => (
            <div key={item} className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-300">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
              {item}
            </div>
          ))}
        </div>
      </section>

      {/* Metrics */}
      <section id="metrics" className="mx-auto max-w-7xl px-4 pt-12 sm:px-6 sm:pt-16 lg:px-8 lg:pt-20">
        <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          {loading
            ? [0, 1, 2, 3].map((item) => <Skeleton key={item} className="h-28" />)
            : metricTiles.map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.label}
                    className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm sm:p-5 dark:border-slate-800 dark:bg-slate-900"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-[11px] font-semibold tracking-wide text-slate-500 uppercase sm:text-xs dark:text-slate-400">
                        {item.label}
                      </p>
                      <span className="hidden h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-700 sm:flex dark:bg-brand-500/10 dark:text-brand-300">
                        <Icon className="h-4 w-4" />
                      </span>
                    </div>
                    <p className="tabular mt-2 font-serif text-2xl font-semibold text-slate-900 sm:text-3xl dark:text-white">
                      {item.value}
                    </p>
                    <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{item.meta}</p>
                  </div>
                );
              })}
        </div>
      </section>

      {/* How it works */}
      <section id="how-it-works" className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-20 lg:px-8">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold tracking-widest text-gold-600 uppercase dark:text-gold-400">
            How it works
          </p>
          <h2 className="mt-2 font-serif text-2xl font-semibold tracking-tight text-slate-900 sm:text-4xl dark:text-white">
            One appeal, five checkpoints.
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-slate-600 sm:text-base dark:text-slate-400">
            Each stage has a named owner and a share of the service target. You always know who holds your
            appeal and how long they have.
          </p>
        </div>

        <ol className="mt-8 grid gap-3 sm:mt-10 sm:grid-cols-2 sm:gap-4 lg:grid-cols-5">
          {loading
            ? [0, 1, 2, 3, 4].map((item) => <Skeleton key={item} className="h-36" />)
            : stages.map((stage, index) => (
                <li
                  key={stage.key}
                  className="group relative flex gap-3 rounded-2xl border border-slate-200/80 bg-white p-4 transition hover:border-brand-300 hover:shadow-md sm:flex-col sm:gap-0 sm:p-5 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-brand-600"
                >
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand-50 font-serif text-sm font-semibold text-brand-700 dark:bg-brand-500/10 dark:text-brand-300">
                    {index + 1}
                  </span>
                  <div className="min-w-0 sm:mt-4">
                    <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">{stage.label}</h3>
                    <p className="mt-1 text-sm leading-relaxed text-slate-500 dark:text-slate-400">
                      {stage.description}
                    </p>
                    <p className="mt-3 text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
                      {Math.round(Number(stage.sla_share) * 100)}% of target
                    </p>
                  </div>
                </li>
              ))}
        </ol>
      </section>

      {/* Track */}
      <section className="bg-white py-12 sm:py-16 dark:bg-slate-950">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid items-center gap-8 rounded-3xl border border-slate-200/80 bg-slate-50/70 p-5 sm:gap-10 sm:p-10 lg:grid-cols-12 dark:border-slate-800 dark:bg-slate-900">
            <div className="lg:col-span-6">
              <p className="text-xs font-semibold tracking-widest text-gold-600 uppercase dark:text-gold-400">
                No sign-in required
              </p>
              <h2 className="mt-2 font-serif text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl dark:text-white">
                Track an appeal in seconds
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                Enter the reference issued when you filed the appeal together with the matriculation number
                on it. You will see the current stage, the service target and the full history.
              </p>
            </div>
            <form onSubmit={track} className="grid gap-3 sm:grid-cols-2 lg:col-span-6">
              <Input
                value={ref}
                onChange={(event) => setRef(event.target.value)}
                placeholder="Appeal reference"
                aria-label="Appeal reference"
                required
              />
              <Input
                value={matric}
                onChange={(event) => setMatric(event.target.value)}
                placeholder="Matriculation number"
                aria-label="Matriculation number"
                required
              />
              <Button
                type="submit"
                size="lg"
                className="sm:col-span-2"
                icon={<FileSearch className="h-4 w-4" />}
              >
                Check status
              </Button>
            </form>
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-20 lg:px-8">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold tracking-widest text-gold-600 uppercase dark:text-gold-400">
            Built for accountability
          </p>
          <h2 className="mt-2 font-serif text-2xl font-semibold tracking-tight text-slate-900 sm:text-4xl dark:text-white">
            Designed around the student, auditable for the institution.
          </h2>
        </div>
        <div className="mt-8 grid gap-3 sm:mt-10 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3">
          {FEATURES.map((feature) => {
            const Icon = feature.icon;
            return (
              <div
                key={feature.title}
                className="rounded-2xl border border-slate-200/80 bg-white p-5 transition hover:border-brand-300 hover:shadow-md sm:p-6 dark:border-slate-800 dark:bg-slate-900"
              >
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 text-brand-700 dark:bg-brand-500/10 dark:text-brand-300">
                  <Icon className="h-5 w-5" />
                </span>
                <h3 className="mt-4 text-base font-semibold text-slate-900 dark:text-slate-100">{feature.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-500 dark:text-slate-400">{feature.body}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Preparation band */}
      <section className="bg-white py-12 sm:py-16 dark:bg-slate-950">
        <div className="mx-auto grid max-w-7xl items-center gap-8 px-4 sm:px-6 lg:grid-cols-12 lg:gap-10 lg:px-8">
          <div className="lg:col-span-5">
            <div className="overflow-hidden rounded-3xl border border-slate-200/80 shadow-lg dark:border-slate-800">
              <img
                src="/images/lecture.jpg"
                alt="Students in a lecture hall"
                className="h-56 w-full object-cover sm:h-72 lg:h-96"
              />
            </div>
          </div>
          <div className="lg:col-span-7">
            <p className="text-xs font-semibold tracking-widest text-gold-600 uppercase dark:text-gold-400">
              Before you file
            </p>
            <h2 className="mt-2 font-serif text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl dark:text-white">
              What a complete appeal contains
            </h2>
            <ul className="mt-5 space-y-3 sm:mt-6">
              {[
                'The exact course code and the session/semester the result belongs to.',
                'The category of the problem — missing score, grade discrepancy, unrecorded assessment, carryover or transcript error.',
                'A clear statement of what was published and what you believe is correct, with the scores involved.',
                'Supporting evidence: assessment slip, attendance proof or a screenshot of the published result.',
              ].map((item) => (
                <li key={item} className="flex gap-3 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                  {item}
                </li>
              ))}
            </ul>
            <div className="mt-6 sm:mt-7">
              <Link
                to="/register"
                className="inline-flex items-center gap-2 text-sm font-semibold text-brand-700 hover:text-brand-600 dark:text-brand-300"
              >
                Create your student account
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="mx-auto max-w-4xl px-4 py-14 sm:px-6 sm:py-20 lg:px-8">
        <div className="text-center">
          <p className="text-xs font-semibold tracking-widest text-gold-600 uppercase dark:text-gold-400">FAQ</p>
          <h2 className="mt-2 font-serif text-2xl font-semibold tracking-tight text-slate-900 sm:text-4xl dark:text-white">
            Common questions
          </h2>
        </div>
        <div className="mt-8 divide-y divide-slate-200/80 overflow-hidden rounded-2xl border border-slate-200/80 bg-white sm:mt-10 dark:divide-slate-800 dark:border-slate-800 dark:bg-slate-900">
          {FAQ.map((item, index) => {
            const open = openFaq === index;
            return (
              <div key={item.q}>
                <button
                  type="button"
                  onClick={() => setOpenFaq(open ? null : index)}
                  className="flex w-full items-center justify-between gap-4 px-4 py-4 text-left sm:px-5"
                >
                  <span className="text-sm font-semibold text-slate-900 sm:text-base dark:text-slate-100">
                    {item.q}
                  </span>
                  <ChevronDown
                    className={cx('h-4 w-4 shrink-0 text-slate-400 transition-transform', open && 'rotate-180')}
                  />
                </button>
                {open ? (
                  <p className="px-4 pb-4 text-sm leading-relaxed text-slate-600 sm:px-5 sm:pb-5 dark:text-slate-400">
                    {item.a}
                  </p>
                ) : null}
              </div>
            );
          })}
        </div>
      </section>

      {/* CTA */}
      <section className="mx-auto max-w-7xl px-4 pb-16 sm:px-6 sm:pb-20 lg:px-8">
        <div className="relative overflow-hidden rounded-3xl bg-ledger px-5 py-12 text-center text-white sm:px-12 sm:py-14">
          <img
            src="/images/graduation.jpg"
            alt=""
            aria-hidden="true"
            className="absolute inset-0 h-full w-full object-cover opacity-20 mix-blend-luminosity"
          />
          <div className="bg-grid absolute inset-0 opacity-25" />
          <div className="relative mx-auto max-w-2xl">
            <Crest className="mx-auto h-14 w-14" id="crest-cta" />
            <h2 className="mt-5 font-serif text-2xl font-semibold tracking-tight sm:text-4xl">
              Ready to file or follow an appeal?
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-white/75 sm:text-base">
              Sign in with your institutional account, or create a student account in under a minute.
            </p>
            <div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row">
              <Button size="lg" variant="gold" className="w-full sm:w-auto" onClick={() => navigate('/signin')}>
                Sign in
              </Button>
              <Button
                size="lg"
                variant="outline"
                onClick={() => navigate('/track')}
                className="w-full border-white/25 bg-white/5 text-white hover:border-white/40 hover:bg-white/10 hover:text-white sm:w-auto dark:border-white/25 dark:bg-white/5 dark:text-white"
              >
                Track an appeal
              </Button>
            </div>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
}
