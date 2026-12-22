import { AnimatePresence, motion } from 'framer-motion';
import {
  BarChart3,
  CalendarClock,
  CalendarDays,
  CheckCircle2,
  Download,
  Inbox,
  Layers,
  LayoutTemplate,
  Moon,
  MoonStar,
  Play,
  Plus,
  RefreshCw,
  Search,
  Settings,
  Sparkles,
  Sun,
  Timer,
  Wand2,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useApp } from '../../context/AppContext';
import { useTimer } from '../../context/TimerContext';
import { isOverdue } from '../../utils/dates';
import { parseNaturalTask, suggestNextTask } from '../../utils/nlp';
import { exportStateJson } from '../../utils/storage';

interface PaletteItem {
  id: string;
  group: 'Assistant' | 'Capture' | 'Views' | 'Actions' | 'Tasks';
  label: string;
  subtitle?: string;
  hint?: string;
  icon: React.ComponentType<{ className?: string }>;
  onSelect: () => void;
}

interface CommandPaletteProps {
  onQuickAddFocus: () => void;
}

export function CommandPalette({ onQuickAddFocus }: CommandPaletteProps) {
  const {
    tasks,
    projects,
    commandPaletteOpen,
    setCommandPaletteOpen,
    setActiveView,
    setSelectedTaskId,
    toggleTheme,
    setSettingsOpen,
    setDailyReviewOpen,
    setTemplatesOpen,
    addTask,
    autoPlanToday,
    syncGoogleNow,
    getFullState,
    addToast,
  } = useApp();
  const { toggle, status, focusOnTask } = useTimer();

  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [suggested, setSuggested] = useState<{ title: string; reason: string; id: string } | null>(
    null
  );
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (commandPaletteOpen) {
      setQuery('');
      setSelectedIndex(0);
      setSuggested(null);
      window.setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [commandPaletteOpen]);

  const items = useMemo<PaletteItem[]>(() => {
    const closeAnd = (fn: () => void) => () => {
      setCommandPaletteOpen(false);
      fn();
    };

    const qRaw = query.trim();
    const q = qRaw.toLowerCase();

    const assistantItems: PaletteItem[] = [
      {
        id: 'ast-suggest',
        group: 'Assistant',
        label: 'Suggest what to work on next',
        subtitle: 'Ranks Top 3 MITs, overdue & high-priority tasks',
        icon: Wand2,
        onSelect: () => {
          const res = suggestNextTask(tasks);
          if (!res) {
            addToast('No active tasks to suggest!');
            return;
          }
          setSuggested({
            id: res.task.id,
            title: res.task.title,
            reason: res.reason,
          });
        },
      },
      {
        id: 'ast-autoplan',
        group: 'Assistant',
        label: 'Auto-Plan Today around calendar',
        subtitle: 'Fills open 09:00–20:00 slots automatically',
        icon: Sparkles,
        onSelect: closeAnd(() => {
          autoPlanToday();
          setActiveView('planner');
        }),
      },
      {
        id: 'ast-review',
        group: 'Assistant',
        label: 'Open Evening Shutdown & Rollover',
        icon: MoonStar,
        onSelect: closeAnd(() => setDailyReviewOpen(true)),
      },
      {
        id: 'ast-templates',
        group: 'Assistant',
        label: 'Spawn from Task Template',
        icon: LayoutTemplate,
        onSelect: closeAnd(() => setTemplatesOpen(true)),
      },
    ];

    const base: PaletteItem[] = [
      ...assistantItems,
      {
        id: 'act-new-task',
        group: 'Actions',
        label: 'Focus Quick Add Bar',
        hint: 'N',
        icon: Plus,
        onSelect: closeAnd(() => {
          setActiveView('today');
          window.setTimeout(onQuickAddFocus, 40);
        }),
      },
      {
        id: 'act-toggle-timer',
        group: 'Actions',
        label: status === 'running' ? 'Pause Focus Timer' : 'Start Focus Timer',
        hint: 'Space',
        icon: Play,
        onSelect: closeAnd(() => {
          setActiveView('focus');
          toggle();
        }),
      },
      {
        id: 'act-google-sync',
        group: 'Actions',
        label: 'Sync Google Calendar & Tasks',
        icon: RefreshCw,
        onSelect: closeAnd(() => {
          void syncGoogleNow();
        }),
      },
      {
        id: 'act-theme',
        group: 'Actions',
        label: 'Toggle Light / Dark Theme',
        icon: Moon,
        onSelect: closeAnd(toggleTheme),
      },
      {
        id: 'act-settings',
        group: 'Actions',
        label: 'Open Settings & Google Sync',
        icon: Settings,
        onSelect: closeAnd(() => setSettingsOpen(true)),
      },
      {
        id: 'act-export',
        group: 'Actions',
        label: 'Export JSON Backup',
        icon: Download,
        onSelect: closeAnd(() => {
          const blob = new Blob([exportStateJson(getFullState())], {
            type: 'application/json',
          });
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = `cadence-backup-${new Date().toISOString().slice(0, 10)}.json`;
          a.click();
          URL.revokeObjectURL(url);
          addToast('Backup exported');
        }),
      },
      {
        id: 'view-today',
        group: 'Views',
        label: 'Go to Today',
        hint: '1',
        icon: Sun,
        onSelect: closeAnd(() => setActiveView('today')),
      },
      {
        id: 'view-inbox',
        group: 'Views',
        label: 'Go to Inbox',
        hint: '2',
        icon: Inbox,
        onSelect: closeAnd(() => setActiveView('inbox')),
      },
      {
        id: 'view-upcoming',
        group: 'Views',
        label: 'Go to Upcoming',
        hint: '3',
        icon: CalendarDays,
        onSelect: closeAnd(() => setActiveView('upcoming')),
      },
      {
        id: 'view-all',
        group: 'Views',
        label: 'Go to All Tasks',
        hint: '4',
        icon: Layers,
        onSelect: closeAnd(() => setActiveView('all')),
      },
      {
        id: 'view-focus',
        group: 'Views',
        label: 'Open Focus Timer',
        hint: '5',
        icon: Timer,
        onSelect: closeAnd(() => setActiveView('focus')),
      },
      {
        id: 'view-insights',
        group: 'Views',
        label: 'Open Insights',
        hint: '6',
        icon: BarChart3,
        onSelect: closeAnd(() => setActiveView('insights')),
      },
      {
        id: 'view-planner',
        group: 'Views',
        label: 'Open Day Planner',
        hint: '7',
        icon: CalendarClock,
        onSelect: closeAnd(() => setActiveView('planner')),
      },
    ];

    // Full-text & token search across all tasks (including notes, subtasks, tags, completed)
    let matchedTasks = tasks;
    if (q === 'is:overdue') {
      matchedTasks = tasks.filter((t) => !t.completed && isOverdue(t.dueDate));
    } else if (q === 'is:done') {
      matchedTasks = tasks.filter((t) => t.completed);
    } else if (q.startsWith('p:')) {
      const pVal = q.slice(2).trim();
      matchedTasks = tasks.filter((t) => t.priority === pVal);
    } else if (q) {
      matchedTasks = tasks.filter(
        (t) =>
          t.title.toLowerCase().includes(q) ||
          t.notes.toLowerCase().includes(q) ||
          t.tags.some((tag) => `#${tag}`.includes(q) || tag.includes(q)) ||
          t.subtasks.some((s) => s.title.toLowerCase().includes(q))
      );
    } else {
      matchedTasks = tasks.filter((t) => !t.completed);
    }

    const taskItems: PaletteItem[] = matchedTasks.slice(0, 20).map((t) => ({
      id: `task-${t.id}`,
      group: 'Tasks',
      label: t.title,
      subtitle: t.completed ? 'Completed' : t.priority !== 'none' ? `${t.priority} priority` : undefined,
      hint: 'Open',
      icon: CheckCircle2,
      onSelect: closeAnd(() => {
        setSelectedTaskId(t.id);
      }),
    }));

    if (!q) {
      return [...assistantItems, ...base.slice(assistantItems.length, 10), ...taskItems.slice(0, 6)];
    }

    const filteredBase = base.filter(
      (item) =>
        item.label.toLowerCase().includes(q) ||
        item.group.toLowerCase().includes(q) ||
        (item.subtitle && item.subtitle.toLowerCase().includes(q))
    );

    const captureItem: PaletteItem[] =
      !q.startsWith('is:') && !q.startsWith('p:')
        ? [
            {
              id: 'capture-nlp',
              group: 'Capture',
              label: `Quick Add: "${qRaw}"`,
              subtitle: 'Parses dates, times, !priority, #tags & pomodoros',
              icon: Plus,
              onSelect: closeAnd(() => {
                const parsed = parseNaturalTask(qRaw, projects);
                addTask({
                  title: parsed.title,
                  dueDate: parsed.dueDate,
                  scheduledTime: parsed.scheduledTime,
                  priority: parsed.priority,
                  estimatedPomodoros: parsed.estimatedPomodoros ?? 1,
                  recurrence: parsed.recurrence,
                  projectId: parsed.projectId,
                  tags: parsed.tags,
                });
                addToast(`Added "${parsed.title}"`);
              }),
            },
          ]
        : [];

    return [...filteredBase, ...taskItems, ...captureItem].slice(0, 14);
  }, [
    tasks,
    projects,
    query,
    status,
    setCommandPaletteOpen,
    setActiveView,
    setSelectedTaskId,
    toggleTheme,
    setSettingsOpen,
    setDailyReviewOpen,
    setTemplatesOpen,
    addTask,
    autoPlanToday,
    syncGoogleNow,
    getFullState,
    addToast,
    onQuickAddFocus,
    toggle,
  ]);

  useEffect(() => {
    setSelectedIndex(0);
  }, [query]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      setCommandPaletteOpen(false);
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex((i) => (items.length ? (i + 1) % items.length : 0));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex((i) => (items.length ? (i - 1 + items.length) % items.length : 0));
    } else if (e.key === 'Enter' && items[selectedIndex]) {
      e.preventDefault();
      items[selectedIndex].onSelect();
    }
  };

  return (
    <AnimatePresence>
      {commandPaletteOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16, ease: 'easeOut' }}
          className="fixed inset-0 z-50 flex items-start justify-center bg-black/45 pt-[12vh] px-4"
          onClick={() => setCommandPaletteOpen(false)}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: 6 }}
            transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
            style={{ willChange: 'transform, opacity' }}
            onClick={(e) => e.stopPropagation()}
            onKeyDown={handleKeyDown}
            role="dialog"
            aria-modal="true"
            aria-label="Quick Assistant and Command Palette"
            className="w-full max-w-lg overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-2xl"
          >
        <div className="flex items-center gap-2.5 border-b border-[var(--border-subtle)] px-4 py-3">
          <Search className="h-4 w-4 text-[var(--accent-primary)]" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search tasks, run assistant, or type a new task..."
            className="flex-1 bg-transparent text-sm font-medium text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:outline-none"
          />
          <kbd className="font-mono-tabular rounded border border-[var(--border-subtle)] px-1.5 py-0.5 text-[10px] text-[var(--ink-muted)]">
            ESC
          </kbd>
        </div>

        {/* Assistant Suggestion Banner */}
        {suggested && (
          <div className="flex items-center justify-between gap-3 border-b border-[var(--border-subtle)] bg-[var(--accent-primary-soft)] px-4 py-3">
            <div className="min-w-0">
              <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--accent-primary)]">
                Recommended Next • {suggested.reason}
              </p>
              <p className="truncate text-sm font-semibold text-[var(--ink-primary)]">
                {suggested.title}
              </p>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => {
                  setCommandPaletteOpen(false);
                  focusOnTask(suggested.id, true);
                }}
                className="rounded-lg bg-[var(--accent-primary)] px-2.5 py-1 text-xs font-semibold text-white hover:bg-[var(--accent-primary-hover)]"
              >
                Start Focus
              </button>
              <button
                type="button"
                onClick={() => {
                  setCommandPaletteOpen(false);
                  setSelectedTaskId(suggested.id);
                }}
                className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1 text-xs font-semibold text-[var(--ink-primary)]"
              >
                Open
              </button>
            </div>
          </div>
        )}

        <div className="max-h-80 overflow-y-auto p-2 space-y-0.5">
          {items.length === 0 ? (
            <p className="py-8 text-center text-xs text-[var(--ink-muted)]">
              No matching commands or tasks
            </p>
          ) : (
            items.map((item, idx) => {
              const Icon = item.icon;
              const active = idx === selectedIndex;
              return (
                <button
                  key={item.id}
                  type="button"
                  onMouseEnter={() => setSelectedIndex(idx)}
                  onClick={item.onSelect}
                  className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-sm transition-colors ${
                    active
                      ? 'bg-[var(--accent-primary-soft)] text-[var(--accent-primary)]'
                      : 'text-[var(--ink-primary)] hover:bg-[var(--bg-surface-subtle)]'
                  }`}
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <Icon className="h-4 w-4 shrink-0 opacity-80" />
                    <span className="min-w-0">
                      <span className="block truncate font-medium">{item.label}</span>
                      {item.subtitle && (
                        <span className="block truncate text-[11px] text-[var(--ink-muted)]">
                          {item.subtitle}
                        </span>
                      )}
                    </span>
                  </span>
                  <span className="ml-2 flex items-center gap-2 shrink-0">
                    <span className="text-[11px] text-[var(--ink-muted)]">{item.group}</span>
                    {item.hint && (
                      <kbd className="font-mono-tabular rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-1.5 py-0.5 text-[10px] text-[var(--ink-muted)]">
                        {item.hint}
                      </kbd>
                    )}
                  </span>
                </button>
              );
            })
          )}
        </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
