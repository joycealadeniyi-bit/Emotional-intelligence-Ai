import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import type { Session, User } from '@supabase/supabase-js';
import supabase from '../lib/supabase';
import { apiGet } from '../lib/api';
import type { Course, Department, Profile, Settings, Stage } from '../lib/types';

interface BootstrapResponse {
  profile: Profile;
  stages: Stage[];
  settings: Settings;
  courses: Course[];
  departments: Department[];
  unread: number;
}

interface AuthValue {
  session: Session | null;
  user: User | null;
  profile: Profile | null;
  stages: Stage[];
  settings: Settings;
  courses: Course[];
  departments: Department[];
  unread: number;
  loading: boolean;
  portalLoading: boolean;
  portalError: string | null;
  refreshPortal: () => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthValue>({
  session: null,
  user: null,
  profile: null,
  stages: [],
  settings: {},
  courses: [],
  departments: [],
  unread: 0,
  loading: true,
  portalLoading: false,
  portalError: null,
  refreshPortal: async () => {},
  signOut: async () => {},
});

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  const [profile, setProfile] = useState<Profile | null>(null);
  const [stages, setStages] = useState<Stage[]>([]);
  const [settings, setSettings] = useState<Settings>({});
  const [courses, setCourses] = useState<Course[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [unread, setUnread] = useState(0);
  const [portalLoading, setPortalLoading] = useState(false);
  const [portalError, setPortalError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    supabase.auth.getSession().then(({ data }) => {
      if (!active) return;
      setSession(data.session);
      setUser(data.session?.user ?? null);
      setLoading(false);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
      setUser(nextSession?.user ?? null);
      setLoading(false);
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  const refreshPortal = useCallback(async () => {
    if (!session) {
      setProfile(null);
      return;
    }
    setPortalLoading(true);
    setPortalError(null);
    try {
      const data = await apiGet<BootstrapResponse>('/api/bootstrap');
      setProfile(data.profile);
      setStages(data.stages);
      setSettings(data.settings);
      setCourses(data.courses);
      setDepartments(data.departments);
      setUnread(data.unread);
    } catch (err) {
      setPortalError(err instanceof Error ? err.message : 'Unable to load your portal.');
    } finally {
      setPortalLoading(false);
    }
  }, [session]);

  useEffect(() => {
    if (session) {
      refreshPortal();
    } else {
      setProfile(null);
      setStages([]);
      setCourses([]);
      setDepartments([]);
      setUnread(0);
    }
  }, [session, refreshPortal]);

  const signOut = useCallback(async () => {
    await supabase.auth.signOut();
    setProfile(null);
  }, []);

  const value = useMemo(
    () => ({
      session,
      user,
      profile,
      stages,
      settings,
      courses,
      departments,
      unread,
      loading,
      portalLoading,
      portalError,
      refreshPortal,
      signOut,
    }),
    [
      session,
      user,
      profile,
      stages,
      settings,
      courses,
      departments,
      unread,
      loading,
      portalLoading,
      portalError,
      refreshPortal,
      signOut,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
