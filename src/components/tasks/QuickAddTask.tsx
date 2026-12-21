import { Calendar, Flag, Folder, LayoutTemplate, Plus, Sparkles, Timer } from 'lucide-react';
import { forwardRef, useEffect, useMemo, useState } from 'react';
import { useApp } from '../../context/AppContext';
import type { Priority } from '../../types';
import { addDays, formatRelativeDate, getTodayStr } from '../../utils/dates';
import { parseNaturalTask } from '../../utils/nlp';

const PRIORITY_OPTIONS: { value: Priority; label: string; colorClass: string }[] = [
  { value: 'none', label: 'No priority', colorClass: 'text-[var(--ink-muted)]' },
  { value: 'low', label: 'Low', colorClass: 'text-sky-500' },
  { value: 'medium', label: 'Medium', colorClass: 'text-amber-500' },
  { value: 'high', label: 'High', colorClass: 'text-orange-500' },
  { value: 'urgent', label: 'Urgent', colorClass: 'text-red-500' },
];

export const QuickAddTask = forwardRef<HTMLInputElement>(function QuickAddTask(_, ref) {
  const { activeView, projects, addTask, setTemplatesOpen } = useApp();
  const today = getTodayStr();

  const defaultProject = projects.some((p) => p.id === activeView) ? activeView : null;
  const defaultDue = activeView === 'today' ? today : null;

  const [title, setTitle] = useState('');
  const [dueDate, setDueDate] = useState<string | null>(defaultDue);
  const [priority, setPriority] = useState<Priority>('none');
  const [projectId, setProjectId] = useState<string | null>(defaultProject);
  const [estimatedPomodoros, setEstimatedPomodoros] = useState(1);
  const [expanded, setExpanded] = useState(false);

  useEffect(() => {
    if (!title.trim()) {
      setDueDate(activeView === 'today' ? getTodayStr() : null);
      setProjectId(projects.some((p) => p.id === activeView) ? activeView : null);
    }
  }, [activeView, projects, title]);

  const parsedPreview = useMemo(() => {
    if (!title.trim()) return null;
    const res = parseNaturalTask(title, projects);
    return res.hasTokens ? res : null;
  }, [title, projects]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    const parsed = parseNaturalTask(title, projects);

    addTask({
      title: parsed.title,
      dueDate: parsed.dueDate ?? dueDate,
      scheduledTime: parsed.scheduledTime,
      priority: parsed.priority !== 'none' ? parsed.priority : priority,
      projectId: parsed.projectId ?? projectId,
      estimatedPomodoros: parsed.estimatedPomodoros ?? estimatedPomodoros,
      recurrence: parsed.recurrence,
      tags: parsed.tags,
    });
    setTitle('');
    setPriority('none');
    setEstimatedPomodoros(1);
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-2.5 shadow-2xs transition-colors focus-within:border-[var(--accent-primary)]"
    >
      <div className="flex items-center gap-2 px-1.5">
        <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[var(--accent-primary-soft)] text-[var(--accent-primary)]">
          <Plus className="h-4 w-4" strokeWidth={2.2} />
        </span>
        <input
          ref={ref}
          type="text"
          value={title}
          onFocus={() => setExpanded(true)}
          onChange={(e) => setTitle(e.target.value)}
          placeholder='Add task... e.g. "Ship deck tomorrow at 2pm !high 2p #work"'
          aria-label="New task title"
          className="flex-1 bg-transparent py-1.5 text-[14.5px] font-medium text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:outline-none min-w-0"
        />
        <button
          type="button"
          onClick={() => setTemplatesOpen(true)}
          title="Use Template"
          aria-label="Open task templates"
          className="rounded-xl p-1.5 text-[var(--ink-muted)] hover:bg-[var(--bg-surface-subtle)] hover:text-[var(--ink-primary)]"
        >
          <LayoutTemplate className="h-4 w-4" />
        </button>
        <button
          type="submit"
          disabled={!title.trim()}
          className="rounded-xl bg-[var(--accent-primary)] px-3.5 py-1.5 text-xs font-semibold text-white transition-all hover:bg-[var(--accent-primary-hover)] disabled:opacity-40 disabled:cursor-not-allowed"
        >
          Add
        </button>
      </div>

      {/* Live NLP Preview Chips */}
      {parsedPreview && (
        <div className="mt-2 flex flex-wrap items-center gap-1.5 px-2 text-[11px]">
          <span className="inline-flex items-center gap-1 text-[var(--accent-primary)] font-semibold">
            <Sparkles className="h-3 w-3" />
            Parsed:
          </span>
          {parsedPreview.dueDate && (
            <span className="rounded-md bg-[var(--accent-primary-soft)] px-2 py-0.5 font-medium text-[var(--accent-primary)]">
              {formatRelativeDate(parsedPreview.dueDate)}
            </span>
          )}
          {parsedPreview.scheduledTime && (
            <span className="rounded-md bg-indigo-500/12 px-2 py-0.5 font-mono-tabular font-medium text-indigo-600 dark:text-indigo-300">
              {parsedPreview.scheduledTime}
            </span>
          )}
          {parsedPreview.priority !== 'none' && (
            <span className="rounded-md bg-orange-500/12 px-2 py-0.5 font-semibold capitalize text-orange-600 dark:text-orange-300">
              {parsedPreview.priority}
            </span>
          )}
          {parsedPreview.estimatedPomodoros && (
            <span className="rounded-md bg-[var(--bg-surface-subtle)] px-2 py-0.5 font-mono-tabular text-[var(--ink-secondary)]">
              {parsedPreview.estimatedPomodoros}p
            </span>
          )}
          {parsedPreview.projectId && (
            <span className="rounded-md bg-[var(--bg-surface-subtle)] px-2 py-0.5 font-medium text-[var(--ink-secondary)]">
              #{projects.find((p) => p.id === parsedPreview.projectId)?.name}
            </span>
          )}
          {parsedPreview.tags.map((tag) => (
            <span
              key={tag}
              className="rounded-md bg-[var(--bg-surface-subtle)] px-2 py-0.5 text-[var(--ink-muted)]"
            >
              #{tag}
            </span>
          ))}
        </div>
      )}

      {(expanded || title.trim().length > 0) && (
        <div className="mt-2.5 flex flex-wrap items-center gap-1.5 border-t border-[var(--border-subtle)] pt-2.5 px-1">
          <div className="flex items-center gap-1 rounded-lg bg-[var(--bg-surface-subtle)] p-0.5 text-xs">
            <Calendar className="ml-1.5 h-3.5 w-3.5 text-[var(--ink-muted)]" />
            <button
              type="button"
              onClick={() => setDueDate(dueDate === today ? null : today)}
              className={`rounded-md px-2 py-1 font-medium transition-colors ${
                dueDate === today
                  ? 'bg-[var(--bg-surface)] text-[var(--accent-primary)] shadow-2xs'
                  : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
              }`}
            >
              Today
            </button>
            <button
              type="button"
              onClick={() => {
                const tmr = addDays(today, 1);
                setDueDate(dueDate === tmr ? null : tmr);
              }}
              className={`rounded-md px-2 py-1 font-medium transition-colors ${
                dueDate === addDays(today, 1)
                  ? 'bg-[var(--bg-surface)] text-[var(--accent-primary)] shadow-2xs'
                  : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
              }`}
            >
              Tomorrow
            </button>
            <input
              type="date"
              value={dueDate ?? ''}
              onChange={(e) => setDueDate(e.target.value || null)}
              aria-label="Pick due date"
              className="bg-transparent px-1.5 py-0.5 text-xs text-[var(--ink-secondary)] focus:outline-none"
            />
            {dueDate && (
              <span className="pr-1.5 text-[11px] font-medium text-[var(--accent-primary)]">
                {formatRelativeDate(dueDate)}
              </span>
            )}
          </div>

          <div className="flex items-center gap-1 rounded-lg bg-[var(--bg-surface-subtle)] px-2 py-1 text-xs">
            <Flag
              className={`h-3.5 w-3.5 ${
                PRIORITY_OPTIONS.find((p) => p.value === priority)?.colorClass ?? ''
              }`}
            />
            <select
              value={priority}
              onChange={(e) => setPriority(e.target.value as Priority)}
              aria-label="Task priority"
              className="bg-transparent text-xs font-medium text-[var(--ink-secondary)] focus:outline-none"
            >
              {PRIORITY_OPTIONS.map((p) => (
                <option key={p.value} value={p.value}>
                  {p.label}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-1 rounded-lg bg-[var(--bg-surface-subtle)] px-2 py-1 text-xs">
            <Folder className="h-3.5 w-3.5 text-[var(--ink-muted)]" />
            <select
              value={projectId ?? ''}
              onChange={(e) => setProjectId(e.target.value || null)}
              aria-label="Task project"
              className="bg-transparent text-xs font-medium text-[var(--ink-secondary)] focus:outline-none"
            >
              <option value="">Inbox</option>
              {projects.map((proj) => (
                <option key={proj.id} value={proj.id}>
                  {proj.name}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-1 rounded-lg bg-[var(--bg-surface-subtle)] px-2 py-1 text-xs">
            <Timer className="h-3.5 w-3.5 text-[var(--ink-muted)]" />
            <select
              value={estimatedPomodoros}
              onChange={(e) => setEstimatedPomodoros(Number(e.target.value))}
              aria-label="Estimated pomodoros"
              className="bg-transparent font-mono-tabular text-xs font-medium text-[var(--ink-secondary)] focus:outline-none"
            >
              {[1, 2, 3, 4, 5, 6, 8].map((n) => (
                <option key={n} value={n}>
                  {n} {n === 1 ? 'pomo' : 'pomos'}
                </option>
              ))}
            </select>
          </div>
        </div>
      )}
    </form>
  );
});
