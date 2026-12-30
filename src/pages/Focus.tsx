import { useState, type FormEvent } from 'react';
import { Check, Plus, Trash2 } from 'lucide-react';
import { Button, Card, Chip, EmptyState, Field, SectionTitle, Select, TextInput, cx } from '@/components/ui';
import { FocusTimer } from '@/components/dashboard/FocusTimer';
import { FOCUS_PROFILES } from '@/config/defaults';
import { createTimer } from '@/lib/focus';
import { useApp } from '@/state/AppStore';
import type { Priority, Task } from '@/types';

const PRIORITY_LABEL: Record<Priority, string> = { high: 'Haute', medium: 'Moyenne', low: 'Basse' };
const PRIORITY_TONE: Record<Priority, 'blush' | 'peach' | 'neutral'> = { high: 'blush', medium: 'peach', low: 'neutral' };
const PRIORITY_ORDER: Record<Priority, number> = { high: 0, medium: 1, low: 2 };

export function Focus() {
  const { settings, updateSettings, tasks, addTask, updateTask, removeTask, timer, setTimer } = useApp();
  const [title, setTitle] = useState('');
  const [priority, setPriority] = useState<Priority>('medium');
  const [sessions, setSessions] = useState(1);

  const sorted = [...tasks].sort(
    (a, b) => Number(a.completed) - Number(b.completed) || PRIORITY_ORDER[a.priority] - PRIORITY_ORDER[b.priority],
  );

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    const trimmed = title.trim();
    if (!trimmed) return;
    addTask(trimmed, priority, sessions);
    setTitle('');
    setSessions(1);
    setPriority('medium');
  };

  const applyProfile = (profileId: string) => {
    const profile = FOCUS_PROFILES.find((item) => item.id === profileId);
    if (!profile) {
      updateSettings({ focusProfile: 'custom' });
      return;
    }
    updateSettings({
      focusProfile: profile.id,
      focusMinutes: profile.focusMinutes,
      shortBreakMinutes: profile.shortBreakMinutes,
      longBreakMinutes: profile.longBreakMinutes,
      sessionsBeforeLongBreak: profile.sessionsBeforeLongBreak,
    });
    setTimer(createTimer({ ...settings, ...profile }, 'focus', { taskId: timer.taskId, completedSessions: timer.completedSessions }));
  };

  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <Card>
        <SectionTitle eyebrow="Concentration" title="Minuteur de session" />
        <FocusTimer />
        <div className="mt-5 flex flex-wrap gap-2">
          {FOCUS_PROFILES.map((profile) => (
            <Button
              key={profile.id}
              size="sm"
              variant={settings.focusProfile === profile.id ? 'primary' : 'secondary'}
              onClick={() => applyProfile(profile.id)}
            >
              {profile.label}
            </Button>
          ))}
          <Button
            size="sm"
            variant={settings.focusProfile === 'custom' ? 'primary' : 'secondary'}
            onClick={() => applyProfile('custom')}
          >
            Libre
          </Button>
        </div>
        {settings.focusProfile === 'custom' ? (
          <div className="mt-4 grid gap-3 sm:grid-cols-3">
            <Field label="Concentration (min)">
              {(id) => (
                <TextInput
                  id={id}
                  type="number"
                  min={5}
                  max={120}
                  value={settings.focusMinutes}
                  onChange={(event) => updateSettings({ focusMinutes: Number(event.target.value) })}
                />
              )}
            </Field>
            <Field label="Pause courte (min)">
              {(id) => (
                <TextInput
                  id={id}
                  type="number"
                  min={1}
                  max={30}
                  value={settings.shortBreakMinutes}
                  onChange={(event) => updateSettings({ shortBreakMinutes: Number(event.target.value) })}
                />
              )}
            </Field>
            <Field label="Pause longue (min)">
              {(id) => (
                <TextInput
                  id={id}
                  type="number"
                  min={5}
                  max={60}
                  value={settings.longBreakMinutes}
                  onChange={(event) => updateSettings({ longBreakMinutes: Number(event.target.value) })}
                />
              )}
            </Field>
          </div>
        ) : null}
      </Card>

      <Card>
        <SectionTitle eyebrow="Tâches" title="À accomplir aujourd’hui" />
        <form onSubmit={handleSubmit} className="grid gap-3 sm:grid-cols-[1fr_auto_auto_auto] sm:items-end">
          <Field label="Nouvelle tâche">
            {(id) => (
              <TextInput
                id={id}
                value={title}
                placeholder="Relire le dossier client"
                onChange={(event) => setTitle(event.target.value)}
              />
            )}
          </Field>
          <Field label="Priorité">
            {(id) => (
              <Select id={id} value={priority} onChange={(event) => setPriority(event.target.value as Priority)}>
                <option value="high">Haute</option>
                <option value="medium">Moyenne</option>
                <option value="low">Basse</option>
              </Select>
            )}
          </Field>
          <Field label="Sessions">
            {(id) => (
              <TextInput
                id={id}
                type="number"
                min={1}
                max={8}
                value={sessions}
                onChange={(event) => setSessions(Number(event.target.value))}
                className="w-24"
              />
            )}
          </Field>
          <Button type="submit" variant="primary" icon={<Plus size={16} aria-hidden="true" />}>
            Ajouter
          </Button>
        </form>

        <ul className="mt-5 space-y-2">
          {sorted.length === 0 ? (
            <EmptyState title="Aucune tâche pour l’instant" description="Ajoutez ce que vous voulez accomplir, puis reliez une tâche à votre minuteur." />
          ) : null}
          {sorted.map((task: Task) => (
            <li
              key={task.id}
              className={cx(
                'flex flex-wrap items-center gap-3 rounded-xl2 border border-cream-300/70 bg-white/70 px-4 py-3 dark:border-white/5 dark:bg-plum-800/50',
                task.completed && 'opacity-60',
              )}
            >
              <Button
                size="sm"
                variant={task.completed ? 'primary' : 'secondary'}
                aria-label={task.completed ? 'Marquer comme à faire' : 'Marquer comme terminée'}
                onClick={() => updateTask({ ...task, completed: !task.completed })}
              >
                <Check size={15} aria-hidden="true" />
              </Button>
              <span className={cx('min-w-0 flex-1 text-sm', task.completed && 'line-through')}>{task.title}</span>
              <Chip tone={PRIORITY_TONE[task.priority]}>{PRIORITY_LABEL[task.priority]}</Chip>
              <span className="text-xs tabular-nums text-plum-400 dark:text-blush-200/70">
                {task.doneSessions} / {task.plannedSessions}
              </span>
              <Button
                size="sm"
                variant="ghost"
                onClick={() => setTimer({ ...timer, taskId: task.id })}
                disabled={task.completed}
              >
                Associer
              </Button>
              <Button size="sm" variant="ghost" aria-label={`Supprimer ${task.title}`} onClick={() => removeTask(task.id)}>
                <Trash2 size={15} aria-hidden="true" />
              </Button>
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}
