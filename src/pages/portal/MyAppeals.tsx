import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { FilePlus2, Search } from 'lucide-react';
import { useCases } from '../../context/CasesContext';
import { Button, Card, Input, PageHeader } from '../../components/ui';
import { CaseDetailModal, CaseTable } from '../../components/cases';
import { cx } from '../../lib/cx';

const TABS = ['All', 'In Review', 'Returned', 'Resolved', 'Rejected'] as const;

export default function MyAppeals() {
  const { cases, loading, refresh } = useCases();
  const [params, setParams] = useSearchParams();
  const [tab, setTab] = useState<(typeof TABS)[number]>('All');
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<number | null>(null);
  const navigate = useNavigate();

  const refParam = params.get('ref');

  useEffect(() => {
    if (refParam) {
      const match = cases.find((c) => c.case_ref === refParam);
      if (match) setSelected(match.id);
    }
  }, [refParam, cases]);

  const filtered = useMemo(() => {
    return cases.filter((record) => {
      if (tab !== 'All' && record.status !== tab) return false;
      if (search.trim()) {
        const needle = search.toLowerCase();
        return (
          record.case_ref.toLowerCase().includes(needle) ||
          record.course_code.toLowerCase().includes(needle) ||
          record.issue_type.toLowerCase().includes(needle) ||
          (record.course_title || '').toLowerCase().includes(needle)
        );
      }
      return true;
    });
  }, [cases, tab, search]);

  return (
    <div>
      <PageHeader
        eyebrow="Appeals"
        title="My appeals"
        subtitle={`${cases.length} appeal${cases.length === 1 ? '' : 's'} on your record`}
        actions={
          <Button onClick={() => navigate('/portal/appeals/new')} icon={<FilePlus2 className="h-4 w-4" />}>
            New appeal
          </Button>
        }
      />

      <div className="mb-4 flex flex-wrap items-center gap-3">
        <div className="flex flex-wrap gap-1 rounded-xl border border-slate-200/80 bg-white p-1 dark:border-slate-800 dark:bg-slate-900">
          {TABS.map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => setTab(item)}
              className={cx(
                'rounded-lg px-3 py-1.5 text-xs font-semibold transition',
                tab === item
                  ? 'bg-brand-700 text-white'
                  : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800',
              )}
            >
              {item}
            </button>
          ))}
        </div>

        <div className="relative ml-auto w-full sm:w-64">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <Input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search appeals"
            className="pl-9"
          />
        </div>
      </div>

      <Card>
        <CaseTable
          records={filtered}
          loading={loading}
          onSelect={(record) => {
            setSelected(record.id);
            setParams({ ref: record.case_ref });
          }}
          emptyTitle={tab === 'All' ? 'No appeals yet' : `No ${tab.toLowerCase()} appeals`}
          emptyDescription={
            tab === 'All'
              ? 'File your first result appeal and follow it through every stage.'
              : 'Try another filter to see your other appeals.'
          }
          action={
            tab === 'All' ? (
              <Button size="sm" onClick={() => navigate('/portal/appeals/new')}>
                New appeal
              </Button>
            ) : undefined
          }
        />
      </Card>

      <CaseDetailModal
        caseId={selected}
        onClose={() => {
          setSelected(null);
          setParams({});
        }}
        onChanged={refresh}
      />
    </div>
  );
}
