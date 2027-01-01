import { useCallback, useEffect, useState } from 'react';
import { ArrowDown, ArrowUp, Plus, Save, Trash2 } from 'lucide-react';
import { apiGet, apiSend } from '../../lib/api';
import { ROLE_META } from '../../lib/constants';
import type { Role, Settings, Stage } from '../../lib/types';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { Alert, Button, Card, CardHeader, Field, Input, PageHeader, Skeleton } from '../../components/ui';

const STAGE_ROLES: Role[] = ['lecturer', 'adviser', 'hod', 'dean', 'records'];

interface DraftStage {
  key: Role;
  label: string;
  description: string;
  sla_share: number;
}

export default function WorkflowAdmin() {
  const { refreshPortal } = useAuth();
  const { push } = useToast();
  const [stages, setStages] = useState<DraftStage[]>([]);
  const [settings, setSettings] = useState<Settings>({});
  const [loading, setLoading] = useState(true);
  const [savingStages, setSavingStages] = useState(false);
  const [savingSettings, setSavingSettings] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await apiGet<{ stages: Stage[]; settings: Settings }>('/api/admin');
      setStages(
        data.stages.map((stage) => ({
          key: stage.key,
          label: stage.label,
          description: stage.description || '',
          sla_share: Number(stage.sla_share) || 0,
        })),
      );
      setSettings(data.settings);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load configuration.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const move = (index: number, direction: number) => {
    const target = index + direction;
    if (target < 0 || target >= stages.length) return;
    const next = [...stages];
    const [item] = next.splice(index, 1);
    next.splice(target, 0, item);
    setStages(next);
  };

  const available = STAGE_ROLES.filter((role) => !stages.some((stage) => stage.key === role));

  const addStage = (role: Role) => {
    setStages((prev) => [
      ...prev,
      {
        key: role,
        label: ROLE_META[role].label,
        description: ROLE_META[role].description,
        sla_share: 0.2,
      },
    ]);
  };

  const normaliseShares = () => {
    const share = Number((1 / stages.length).toFixed(2));
    setStages((prev) => prev.map((stage) => ({ ...stage, sla_share: share })));
  };

  const saveStages = async () => {
    setSavingStages(true);
    try {
      await apiSend('/api/admin', 'PUT', { kind: 'stages', stages });
      await refreshPortal();
      push('Workflow updated.', 'success');
      load();
    } catch (err) {
      push(err instanceof Error ? err.message : 'Unable to save the workflow.', 'error');
    } finally {
      setSavingStages(false);
    }
  };

  const saveSettings = async (event: React.FormEvent) => {
    event.preventDefault();
    setSavingSettings(true);
    try {
      await apiSend('/api/admin', 'PUT', { kind: 'settings', values: settings });
      await refreshPortal();
      push('Settings saved.', 'success');
    } catch (err) {
      push(err instanceof Error ? err.message : 'Unable to save settings.', 'error');
    } finally {
      setSavingSettings(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-5">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-72 w-full" />
        <Skeleton className="h-56 w-full" />
      </div>
    );
  }

  const totalShare = stages.reduce((sum, stage) => sum + Number(stage.sla_share || 0), 0);

  return (
    <div>
      <PageHeader
        eyebrow="Administration"
        title="Workflow & service targets"
        subtitle="Define the approval chain and the service level the portal commits to."
      />

      {error ? (
        <div className="mb-5">
          <Alert tone="danger">{error}</Alert>
        </div>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader
            title="Approval chain"
            subtitle="Appeals move through these stages in order"
            action={
              <div className="flex items-center gap-2">
                <Button size="sm" variant="ghost" onClick={normaliseShares}>
                  Balance shares
                </Button>
                <Button size="sm" loading={savingStages} onClick={saveStages} icon={<Save className="h-4 w-4" />}>
                  Save chain
                </Button>
              </div>
            }
          />
          <div className="space-y-3 p-5">
            {stages.map((stage, index) => (
              <div
                key={stage.key}
                className="rounded-xl border border-slate-200/80 bg-slate-50/60 p-4 dark:border-slate-800 dark:bg-slate-800/40"
              >
                <div className="flex items-start gap-3">
                  <span className="mt-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-brand-700 text-xs font-bold text-white">
                    {index + 1}
                  </span>
                  <div className="grid flex-1 gap-3 sm:grid-cols-2">
                    <Field label="Stage label">
                      <Input
                        value={stage.label}
                        onChange={(event) => {
                          const next = [...stages];
                          next[index] = { ...stage, label: event.target.value };
                          setStages(next);
                        }}
                      />
                    </Field>
                    <Field label={`Share of target (${Math.round(Number(stage.sla_share) * 100)}%)`}>
                      <Input
                        type="number"
                        min={0.05}
                        max={1}
                        step={0.05}
                        value={stage.sla_share}
                        onChange={(event) => {
                          const next = [...stages];
                          next[index] = { ...stage, sla_share: Number(event.target.value) };
                          setStages(next);
                        }}
                      />
                    </Field>
                    <Field label="Description" className="sm:col-span-2">
                      <Input
                        value={stage.description}
                        onChange={(event) => {
                          const next = [...stages];
                          next[index] = { ...stage, description: event.target.value };
                          setStages(next);
                        }}
                      />
                    </Field>
                  </div>
                  <div className="flex flex-col gap-1">
                    <button
                      type="button"
                      onClick={() => move(index, -1)}
                      disabled={index === 0}
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-200 hover:text-slate-700 disabled:opacity-30 dark:hover:bg-slate-700"
                      aria-label="Move up"
                    >
                      <ArrowUp className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => move(index, 1)}
                      disabled={index === stages.length - 1}
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-200 hover:text-slate-700 disabled:opacity-30 dark:hover:bg-slate-700"
                      aria-label="Move down"
                    >
                      <ArrowDown className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setStages(stages.filter((_, i) => i !== index))}
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/10"
                      aria-label="Remove stage"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>
            ))}

            {available.length ? (
              <div className="flex flex-wrap items-center gap-2 pt-2">
                <span className="text-xs font-semibold tracking-wide text-slate-500 uppercase">Add stage</span>
                {available.map((role) => (
                  <Button
                    key={role}
                    size="sm"
                    variant="outline"
                    onClick={() => addStage(role)}
                    icon={<Plus className="h-3.5 w-3.5" />}
                  >
                    {ROLE_META[role].label}
                  </Button>
                ))}
              </div>
            ) : null}

            <p className="text-xs text-slate-500">
              Shares currently total {Math.round(totalShare * 100)}% of the service target. Appeals already in
              flight keep the stage they were assigned.
            </p>
          </div>
        </Card>

        <Card>
          <CardHeader title="Portal settings" subtitle="Applied to new appeals" />
          <form onSubmit={saveSettings} className="space-y-4 p-5">
            <Field label="Service target (hours)" hint="Deadline applied when an appeal is filed.">
              <Input
                type="number"
                min={1}
                max={720}
                value={Number(settings.sla_hours) || 72}
                onChange={(event) => setSettings({ ...settings, sla_hours: Number(event.target.value) })}
              />
            </Field>
            <Field label="Current session">
              <Input
                value={String(settings.session_current || '')}
                onChange={(event) => setSettings({ ...settings, session_current: event.target.value })}
              />
            </Field>
            <Field label="Escalation email">
              <Input
                type="email"
                value={String(settings.escalation_email || '')}
                onChange={(event) => setSettings({ ...settings, escalation_email: event.target.value })}
              />
            </Field>
            <Field label="Support email">
              <Input
                type="email"
                value={String(settings.support_email || '')}
                onChange={(event) => setSettings({ ...settings, support_email: event.target.value })}
              />
            </Field>
            <Field label="Support phone">
              <Input
                value={String(settings.support_phone || '')}
                onChange={(event) => setSettings({ ...settings, support_phone: event.target.value })}
              />
            </Field>
            <Button type="submit" className="w-full" loading={savingSettings} icon={<Save className="h-4 w-4" />}>
              Save settings
            </Button>
          </form>
        </Card>
      </div>
    </div>
  );
}
