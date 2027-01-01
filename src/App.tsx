import { BrowserRouter, HashRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { CasesProvider } from './context/CasesContext';
import { ThemeProvider } from './context/ThemeContext';
import { ToastProvider } from './context/ToastContext';
import { AppShell } from './components/Layout';
import { Spinner } from './components/ui';
import Landing from './pages/Landing';
import TrackCase from './pages/TrackCase';
import SignIn from './pages/SignIn';
import Register from './pages/Register';
import Dashboard from './pages/portal/Dashboard';
import NewAppeal from './pages/portal/NewAppeal';
import MyAppeals from './pages/portal/MyAppeals';
import Results from './pages/portal/Results';
import Profile from './pages/portal/Profile';
import Queue from './pages/portal/Queue';
import Analytics from './pages/portal/Analytics';
import AuditLog from './pages/portal/AuditLog';
import WorkflowAdmin from './pages/portal/WorkflowAdmin';
import Directory from './pages/portal/Directory';
import NotificationsPage from './pages/portal/NotificationsPage';

function Protected({ children, roles }: { children: React.ReactNode; roles?: string[] }) {
  const { session, profile, loading, portalLoading, portalError, refreshPortal } = useAuth();

  if (loading) {
    return (
      <div className="grid min-h-screen place-items-center">
        <Spinner className="h-7 w-7" />
      </div>
    );
  }

  if (!session) return <Navigate to="/signin" replace />;

  if (!profile) {
    if (portalError) {
      return (
        <div className="grid min-h-screen place-items-center px-6 text-center">
          <div>
            <p className="text-sm text-rose-600 dark:text-rose-400">{portalError}</p>
            <button
              type="button"
              onClick={refreshPortal}
              className="mt-4 rounded-xl bg-brand-700 px-4 py-2 text-sm font-semibold text-white"
            >
              Retry
            </button>
          </div>
        </div>
      );
    }
    return (
      <div className="grid min-h-screen place-items-center">
        <div className="flex flex-col items-center gap-3">
          <Spinner className="h-7 w-7" />
          <p className="text-sm text-slate-500">{portalLoading ? 'Loading your portal…' : 'Preparing…'}</p>
        </div>
      </div>
    );
  }

  if (roles && !roles.includes(profile.role)) return <Navigate to="/portal" replace />;

  return <AppShell>{children}</AppShell>;
}

export default function App() {
  // The single-file build (and any file:// copy) cannot use history routing,
  // so it falls back to hash routing.
  const standalone =
    typeof window !== 'undefined' &&
    (Boolean((window as unknown as { __RT_SINGLE_FILE__?: boolean }).__RT_SINGLE_FILE__) ||
      window.location.protocol === 'file:');
  const Router = standalone ? HashRouter : BrowserRouter;

  return (
    <ThemeProvider>
      <ToastProvider>
        <AuthProvider>
          <CasesProvider>
            <Router>
              <Routes>
                <Route path="/" element={<Landing />} />
                <Route path="/track" element={<TrackCase />} />
                <Route path="/signin" element={<SignIn />} />
                <Route path="/register" element={<Register />} />

                <Route
                  path="/portal"
                  element={
                    <Protected>
                      <Dashboard />
                    </Protected>
                  }
                />
                <Route
                  path="/portal/appeals/new"
                  element={
                    <Protected roles={['student']}>
                      <NewAppeal />
                    </Protected>
                  }
                />
                <Route
                  path="/portal/appeals"
                  element={
                    <Protected roles={['student']}>
                      <MyAppeals />
                    </Protected>
                  }
                />
                <Route
                  path="/portal/results"
                  element={
                    <Protected roles={['student']}>
                      <Results />
                    </Protected>
                  }
                />
                <Route
                  path="/portal/profile"
                  element={
                    <Protected>
                      <Profile />
                    </Protected>
                  }
                />
                <Route
                  path="/portal/notifications"
                  element={
                    <Protected>
                      <NotificationsPage />
                    </Protected>
                  }
                />
                <Route
                  path="/portal/queue"
                  element={
                    <Protected roles={['lecturer', 'adviser', 'hod', 'dean', 'records', 'admin']}>
                      <Queue />
                    </Protected>
                  }
                />
                <Route
                  path="/portal/analytics"
                  element={
                    <Protected roles={['lecturer', 'adviser', 'hod', 'dean', 'records', 'admin']}>
                      <Analytics />
                    </Protected>
                  }
                />
                <Route
                  path="/portal/audit"
                  element={
                    <Protected roles={['lecturer', 'adviser', 'hod', 'dean', 'records', 'admin']}>
                      <AuditLog />
                    </Protected>
                  }
                />
                <Route
                  path="/portal/workflow"
                  element={
                    <Protected roles={['admin']}>
                      <WorkflowAdmin />
                    </Protected>
                  }
                />
                <Route
                  path="/portal/directory"
                  element={
                    <Protected roles={['admin']}>
                      <Directory />
                    </Protected>
                  }
                />

                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </Router>
          </CasesProvider>
        </AuthProvider>
      </ToastProvider>
    </ThemeProvider>
  );
}
