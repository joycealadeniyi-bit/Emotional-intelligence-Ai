import { useEffect, useState } from 'react';
import type { MouseEvent, ReactNode } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  Bell,
  BookOpen,
  Download,
  FilePlus2,
  FileText,
  LayoutDashboard,
  LineChart,
  ListChecks,
  LogOut,
  Menu,
  Moon,
  Search,
  Settings2,
  ShieldCheck,
  Sun,
  UserCircle2,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCases } from '../context/CasesContext';
import { useTheme } from '../context/ThemeContext';
import { ROLE_META } from '../lib/constants';
import { initials } from '../lib/format';
import { cx } from '../lib/cx';
import { Wordmark } from './Brand';
import { Button } from './ui';
import { CommandSearch } from './CommandSearch';
import { NotificationsPanel } from './NotificationsPanel';

interface NavItem {
  to: string;
  label: string;
  icon: typeof LayoutDashboard;
  badge?: number;
  end?: boolean;
}

function navForRole(role: string, actionable: number): { section: string; items: NavItem[] }[] {
  if (role === 'student') {
    return [
      {
        section: 'Overview',
        items: [{ to: '/portal', label: 'Dashboard', icon: LayoutDashboard, end: true }],
      },
      {
        section: 'Appeals',
        items: [
          { to: '/portal/appeals/new', label: 'New appeal', icon: FilePlus2 },
          { to: '/portal/appeals', label: 'My appeals', icon: FileText, end: true },
        ],
      },
      {
        section: 'Academics',
        items: [
          { to: '/portal/results', label: 'My results', icon: BookOpen },
          { to: '/portal/profile', label: 'Profile', icon: UserCircle2 },
        ],
      },
    ];
  }

  const sections = [
    {
      section: 'Overview',
      items: [{ to: '/portal', label: 'Dashboard', icon: LayoutDashboard, end: true }],
    },
    {
      section: 'Operations',
      items: [
        { to: '/portal/queue', label: 'Review queue', icon: ListChecks, badge: actionable || undefined },
      ],
    },
    {
      section: 'Insights',
      items: [{ to: '/portal/analytics', label: 'Analytics', icon: LineChart }],
    },
    {
      section: 'Governance',
      items: [{ to: '/portal/audit', label: 'Audit log', icon: ShieldCheck }],
    },
  ];

  if (role === 'admin') {
    sections.push({
      section: 'Administration',
      items: [
        { to: '/portal/workflow', label: 'Workflow & SLA', icon: Settings2 },
        { to: '/portal/directory', label: 'Directory', icon: Users },
      ],
    });
  }

  return sections;
}

function SidebarContent({ onNavigate }: { onNavigate?: () => void }) {
  const { profile, signOut } = useAuth();
  const { actionableCount } = useCases();
  const sections = navForRole(profile?.role || 'student', actionableCount);

  return (
    <div className="flex h-full flex-col bg-ledger text-white">
      <div className="flex h-16 items-center px-5">
        <Link to="/" onClick={onNavigate} className="rounded-lg">
          <Wordmark inverted />
        </Link>
      </div>

      <nav className="flex-1 space-y-5 overflow-y-auto px-3 py-4">
        {sections.map((section) => (
          <div key={section.section}>
            <p className="mb-1.5 px-3 text-[11px] font-semibold tracking-widest text-white/45 uppercase">
              {section.section}
            </p>
            <div className="space-y-0.5">
              {section.items.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.end}
                    onClick={onNavigate}
                    className={({ isActive }) =>
                      cx(
                        'group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition',
                        isActive
                          ? 'bg-white/12 text-white shadow-inner ring-1 ring-white/15'
                          : 'text-white/70 hover:bg-white/8 hover:text-white',
                      )
                    }
                  >
                    {({ isActive }) => (
                      <>
                        <Icon
                          className={cx(
                            'h-4 w-4 shrink-0 transition',
                            isActive ? 'text-gold-300' : 'text-white/55 group-hover:text-white',
                          )}
                        />
                        <span className="truncate">{item.label}</span>
                        {item.badge ? (
                          <span className="ml-auto rounded-full bg-gold-400 px-2 py-0.5 text-[11px] font-bold text-brand-950">
                            {item.badge}
                          </span>
                        ) : null}
                      </>
                    )}
                  </NavLink>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      <div className="border-t border-white/10 p-3 pb-safe">
        <div className="flex items-center gap-3 rounded-xl bg-white/8 px-3 py-2.5">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gold-400 text-xs font-bold text-brand-950">
            {initials(profile?.full_name)}
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-white">{profile?.full_name || 'Portal user'}</p>
            <p className="truncate text-[11px] text-white/60">
              {profile ? ROLE_META[profile.role].label : ''}
            </p>
          </div>
          <button
            type="button"
            onClick={signOut}
            className="rounded-lg p-1.5 text-white/60 transition hover:bg-white/10 hover:text-white"
            title="Sign out"
            aria-label="Sign out"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const { profile } = useAuth();
  const { theme, toggle } = useTheme();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const location = useLocation();

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setSearchOpen((prev) => !prev);
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, []);

  return (
    <div className="min-h-[100dvh]">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 lg:block no-print">
        <SidebarContent />
      </aside>

      {mobileOpen ? (
        <div className="fixed inset-0 z-50 lg:hidden no-print">
          <div
            className="absolute inset-0 bg-slate-950/60 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
          />
          <div className="relative h-full w-72 max-w-[85vw] shadow-2xl">
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              className="absolute top-4 right-3 z-10 rounded-lg p-1.5 text-white/70 hover:bg-white/10 hover:text-white"
              aria-label="Close navigation"
            >
              <X className="h-5 w-5" />
            </button>
            <SidebarContent onNavigate={() => setMobileOpen(false)} />
          </div>
        </div>
      ) : null}

      <div className="lg:pl-64">
        <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-slate-200/80 bg-white/85 px-4 backdrop-blur-md sm:px-6 lg:px-8 no-print dark:border-slate-800 dark:bg-slate-900/85">
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            className="-ml-1.5 rounded-xl p-2.5 text-slate-600 hover:bg-slate-100 lg:hidden dark:text-slate-300 dark:hover:bg-slate-800"
            aria-label="Open navigation"
          >
            <Menu className="h-5 w-5" />
          </button>

          {/* Compact search trigger on phones */}
          <button
            type="button"
            onClick={() => setSearchOpen(true)}
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-slate-50/80 text-slate-500 transition hover:border-slate-300 hover:bg-white sm:hidden dark:border-slate-700 dark:bg-slate-800/60 dark:text-slate-400"
            aria-label="Search appeals"
          >
            <Search className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={() => setSearchOpen(true)}
            className="hidden h-10 flex-1 items-center gap-2.5 rounded-xl border border-slate-200 bg-slate-50/80 px-3 text-sm text-slate-500 transition hover:border-slate-300 hover:bg-white sm:flex sm:max-w-md dark:border-slate-700 dark:bg-slate-800/60 dark:text-slate-400 dark:hover:border-slate-600"
          >
            <Search className="h-4 w-4 shrink-0" />
            <span className="truncate">Search appeals, courses, matric numbers…</span>
            <kbd className="ml-auto hidden rounded-md border border-slate-200 bg-white px-1.5 py-0.5 font-mono text-[10px] text-slate-400 md:inline-block dark:border-slate-700 dark:bg-slate-900">
              ⌘K
            </kbd>
          </button>

          <div className="ml-auto flex items-center gap-0.5 sm:gap-1">
            <div className="relative">
              <button
                type="button"
                onClick={() => setNotifOpen((prev) => !prev)}
                className="relative rounded-xl p-2.5 text-slate-600 transition hover:bg-slate-100 sm:p-2 dark:text-slate-300 dark:hover:bg-slate-800"
                aria-label="Notifications"
              >
                <Bell className="h-5 w-5" />
              </button>
              <NotificationsPanel open={notifOpen} onClose={() => setNotifOpen(false)} />
            </div>
            <button
              type="button"
              onClick={toggle}
              className="rounded-xl p-2.5 text-slate-600 transition hover:bg-slate-100 sm:p-2 dark:text-slate-300 dark:hover:bg-slate-800"
              aria-label="Toggle colour theme"
            >
              {theme === 'dark' ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
            </button>
            <Link
              to="/portal/profile"
              className="ml-1 flex items-center gap-2 rounded-full border border-slate-200 p-1 transition hover:border-brand-300 sm:py-1 sm:pr-3 sm:pl-1 dark:border-slate-700 dark:hover:border-brand-500"
            >
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-brand-700 text-[11px] font-bold text-white sm:h-7 sm:w-7">
                {initials(profile?.full_name)}
              </span>
              <span className="hidden text-xs font-semibold text-slate-700 sm:inline dark:text-slate-200">
                {profile?.full_name?.split(' ')[0] || 'Account'}
              </span>
            </Link>
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl px-4 py-5 pb-safe sm:px-6 sm:py-7 lg:px-8">{children}</main>
      </div>

      <CommandSearch open={searchOpen} onClose={() => setSearchOpen(false)} />
    </div>
  );
}

/* ------------------------------ Public shell ------------------------------ */

export function PublicLayout({ children }: { children: ReactNode }) {
  const { session } = useAuth();
  const { theme, toggle } = useTheme();
  const [menuOpen, setMenuOpen] = useState(false);
  const navigate = useNavigate();

  // Section links scroll smoothly instead of reloading the document, which
  // keeps them working under both history and hash routing.
  const sectionClick = (href: string) => (event: MouseEvent<HTMLAnchorElement>) => {
    const id = href.split('#')[1];
    if (!id) return;
    event.preventDefault();
    setMenuOpen(false);
    const target = document.getElementById(id);
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      return;
    }
    navigate('/');
    setTimeout(() => {
      document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 150);
  };

  return (
    <div className="flex min-h-[100dvh] flex-col">
      <header className="sticky top-0 z-40 border-b border-slate-200/70 bg-white/85 backdrop-blur-md dark:border-slate-800 dark:bg-slate-950/85">
        <div className="mx-auto flex h-16 max-w-7xl items-center gap-3 px-4 sm:gap-4 sm:px-6 lg:px-8">
          <Link to="/" className="rounded-lg">
            <Wordmark />
          </Link>

          <nav className="ml-8 hidden items-center gap-6 md:flex">
            {[
              { href: '/#how-it-works', label: 'How it works' },
              { href: '/track', label: 'Track an appeal' },
              { href: '/#metrics', label: 'Service metrics' },
              { href: '/#faq', label: 'FAQ' },
            ].map((item) => (
              <a
                key={item.href}
                href={item.href}
                onClick={item.href.includes('#') ? sectionClick(item.href) : undefined}
                className="text-sm font-medium text-slate-600 transition hover:text-brand-700 dark:text-slate-300 dark:hover:text-white"
              >
                {item.label}
              </a>
            ))}
          </nav>

          <div className="ml-auto flex items-center gap-1.5 sm:gap-2">
            <span className="hidden sm:block">
              <button
                type="button"
                onClick={toggle}
                className="rounded-xl p-2 text-slate-600 transition hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
                aria-label="Toggle colour theme"
              >
                {theme === 'dark' ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
              </button>
            </span>
            {session ? (
              <Button onClick={() => navigate('/portal')} size="sm">
                Open portal
              </Button>
            ) : (
              <>
                <span className="hidden sm:block">
                  <Button variant="ghost" size="sm" onClick={() => navigate('/signin')}>
                    Sign in
                  </Button>
                </span>
                <Button size="sm" onClick={() => navigate('/register')}>
                  Create account
                </Button>
              </>
            )}
            <button
              type="button"
              onClick={() => setMenuOpen((prev) => !prev)}
              className="rounded-xl p-2.5 text-slate-600 md:hidden dark:text-slate-300"
              aria-label="Toggle menu"
            >
              {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {menuOpen ? (
          <div className="border-t border-slate-200 bg-white px-4 pt-3 pb-safe md:hidden dark:border-slate-800 dark:bg-slate-950">
            <div className="flex flex-col gap-1">
              {[
                { href: '/#how-it-works', label: 'How it works' },
                { href: '/track', label: 'Track an appeal' },
                { href: '/#metrics', label: 'Service metrics' },
                { href: '/#faq', label: 'FAQ' },
              ].map((item) => (
                <a
                  key={item.href}
                  href={item.href}
                  onClick={(event) => {
                    setMenuOpen(false);
                    if (item.href.includes('#')) sectionClick(item.href)(event);
                  }}
                  className="rounded-xl px-2 py-2.5 text-base font-medium text-slate-700 transition hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-900"
                >
                  {item.label}
                </a>
              ))}
              <div className="mt-2 flex items-center gap-2 border-t border-slate-100 pt-3 dark:border-slate-800">
                {!session ? (
                  <Button variant="outline" size="md" className="flex-1" onClick={() => navigate('/signin')}>
                    Sign in
                  </Button>
                ) : null}
                <Button
                  variant="subtle"
                  size="md"
                  onClick={toggle}
                  className="flex-1"
                  icon={theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
                >
                  {theme === 'dark' ? 'Light' : 'Dark'}
                </Button>
              </div>
            </div>
          </div>
        ) : null}
      </header>

      <div className="flex-1">{children}</div>

      <footer className="border-t border-slate-200/80 bg-white dark:border-slate-800 dark:bg-slate-950">
        <div className="mx-auto grid max-w-7xl gap-8 px-4 py-12 sm:px-6 md:grid-cols-4 lg:px-8">
          <div className="md:col-span-2">
            <Wordmark />
            <p className="mt-4 max-w-md text-sm leading-relaxed text-slate-500 dark:text-slate-400">
              The official result appeal and tracking portal of Lagos State University. Every appeal is
              routed through a defined approval chain and recorded in a tamper-evident audit log.
            </p>
            <p className="mt-4 text-xs text-slate-400">
              Ojo (Main), Epe and Ikeja campuses · ICT Directorate
            </p>
          </div>
          <div>
            <h3 className="text-xs font-semibold tracking-widest text-slate-400 uppercase">Portal</h3>
            <ul className="mt-3 space-y-2 text-sm text-slate-600 dark:text-slate-300">
              <li>
                <Link to="/track" className="hover:text-brand-700 dark:hover:text-white">
                  Track an appeal
                </Link>
              </li>
              <li>
                <Link to="/signin" className="hover:text-brand-700 dark:hover:text-white">
                  Sign in
                </Link>
              </li>
              <li>
                <Link to="/register" className="hover:text-brand-700 dark:hover:text-white">
                  Create a student account
                </Link>
              </li>
              <li>
                <a href="/resulttrail.html" className="hover:text-brand-700 dark:hover:text-white">
                  Single-file build
                </a>
              </li>
            </ul>
          </div>
          <div>
            <h3 className="text-xs font-semibold tracking-widest text-slate-400 uppercase">Support</h3>
            <ul className="mt-3 space-y-2 text-sm text-slate-600 dark:text-slate-300">
              <li>Exams &amp; Records Unit</li>
              <li>records@lasu.edu.ng</li>
              <li>Monday – Friday, 8:00 – 16:00</li>
            </ul>
          </div>
        </div>
        <div className="mx-auto max-w-7xl px-4 pb-8 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-3 rounded-2xl border border-slate-200/80 bg-slate-50/70 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-5 dark:border-slate-800 dark:bg-slate-900">
            <div className="min-w-0">
              <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Single-file build
              </p>
              <p className="mt-0.5 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                The whole site packaged as one self-contained HTML file. Accounts, appeals, uploads and the
                audit log still require the hosted backend.
              </p>
            </div>
            <a
              href="/resulttrail.html"
              download="resulttrail-single-file.html"
              className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-brand-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-600"
            >
              <Download className="h-4 w-4" />
              Download resulttrail.html
            </a>
          </div>
        </div>
        <div className="border-t border-slate-200/70 py-5 text-center text-xs text-slate-400 dark:border-slate-800">
          © {new Date().getFullYear()} Lagos State University · ResultTrail
        </div>
      </footer>
    </div>
  );
}
