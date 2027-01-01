import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { apiGet } from '../lib/api';
import { canActOn } from '../lib/format';
import type { CaseRecord } from '../lib/types';
import { useAuth } from './AuthContext';

interface CasesValue {
  cases: CaseRecord[];
  loading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
  actionableCount: number;
}

const CasesContext = createContext<CasesValue>({
  cases: [],
  loading: true,
  error: null,
  refresh: async () => {},
  actionableCount: 0,
});

export function CasesProvider({ children }: { children: ReactNode }) {
  const { profile, stages, session } = useAuth();
  const [cases, setCases] = useState<CaseRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    if (!profile) return;
    setLoading(true);
    setError(null);
    try {
      const scope = profile.role === 'student' ? 'mine' : 'all';
      const data = await apiGet<{ cases: CaseRecord[] }>(`/api/cases?scope=${scope}`);
      setCases(data.cases);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load appeals.');
    } finally {
      setLoading(false);
    }
  }, [profile]);

  useEffect(() => {
    if (session && profile) {
      refresh();
    } else {
      setCases([]);
      setLoading(false);
    }
  }, [session, profile, refresh]);

  const actionableCount = useMemo(() => {
    if (!profile || profile.role === 'student') return 0;
    return cases.filter((c) => canActOn(c, stages, profile.role)).length;
  }, [cases, stages, profile]);

  const value = useMemo(
    () => ({ cases, loading, error, refresh, actionableCount }),
    [cases, loading, error, refresh, actionableCount],
  );

  return <CasesContext.Provider value={value}>{children}</CasesContext.Provider>;
}

export const useCases = () => useContext(CasesContext);
