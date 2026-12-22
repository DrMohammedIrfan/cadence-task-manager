import { AnimatePresence, motion } from 'framer-motion';
import {
  Calendar,
  Check,
  Flag,
  Folder,
  Play,
  Plus,
  Repeat,
  Tag,
  Timer,
  Trash2,
  X,
} from 'lucide-react';
import { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { useTimer } from '../../context/TimerContext';
import type { Priority, Recurrence } from '../../types';
import { formatDuration } from '../../utils/dates';

export function TaskDetailDrawer() {
  const {
    tasks,
    projects,
    selectedTaskId,
    setSelectedTaskId,
    updateTask,
    deleteTask,
    toggleTaskComplete,
    addSubtask,
    toggleSubtask,
    deleteSubtask,
  } = useApp();
  const { focusOnTask } = useTimer();

  const [newSubtaskTitle, setNewSubtaskTitle] = useState('');
  const [newTag, setNewTag] = useState('');

  const task = selectedTaskId ? tasks.find((t) => t.id === selectedTaskId) : null;

  const handleAddSubtask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!task || !newSubtaskTitle.trim()) return;
    addSubtask(task.id, newSubtaskTitle);
    setNewSubtaskTitle('');
  };

  const handleAddTag = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!task) return;
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      const cleaned = newTag.trim().replace(/^#/, '').toLowerCase();
      if (cleaned && !task.tags.includes(cleaned)) {
        updateTask(task.id, { tags: [...task.tags, cleaned] });
      }
      setNewTag('');
    }
  };

  const completedSubtasks = task ? task.subtasks.filter((s) => s.completed).length : 0;
  const subtaskPct =
    task && task.subtasks.length > 0
      ? Math.round((completedSubtasks / task.subtasks.length) * 100)
      : 0;

  return (
    <AnimatePresence>
      {task && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18, ease: 'easeOut' }}
            onClick={() => setSelectedTaskId(null)}
            className="fixed inset-0 z-40 bg-black/35 lg:bg-black/20"
          />

          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            style={{ willChange: 'transform' }}
            aria-label="Task Details"
            className="fixed right-0 top-0 bottom-0 z-50 flex w-full max-w-md flex-col border-l border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-2xl pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)]"
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-5 py-3.5">
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => toggleTaskComplete(task.id)}
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold transition-colors ${
                    task.completed
                      ? 'border-[var(--accent-primary)] bg-[var(--accent-primary-soft)] text-[var(--accent-primary)]'
                      : 'border-[var(--border-subtle)] text-[var(--ink-secondary)] hover:border-[var(--accent-primary)] hover:text-[var(--ink-primary)]'
                  }`}
                >
                  <Check className="h-3.5 w-3.5" />
                  {task.completed ? 'Completed' : 'Mark Complete'}
                </button>
              </div>

              <div className="flex items-center gap-1">
                {!task.completed && (
                  <button
                    type="button"
                    onClick={() => {
                      focusOnTask(task.id, true);
                      setSelectedTaskId(null);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent-primary)] px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[var(--accent-primary-hover)]"
                  >
                    <Play className="h-3 w-3" fill="currentColor" />
                    Focus
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setSelectedTaskId(null)}
                  aria-label="Close task details"
                  className="rounded-lg p-1.5 text-[var(--ink-muted)] hover:bg-[var(--bg-surface-subtle)] hover:text-[var(--ink-primary)]"
                >
                  <X className="h-4.5 w-4.5" />
                </button>
              </div>
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto px-5 py-5 space-y-6">
              {/* Title & Notes */}
              <div className="space-y-3">
                <input
                  type="text"
                  value={task.title}
                  onChange={(e) => updateTask(task.id, { title: e.target.value })}
                  aria-label="Task title"
                  className="w-full bg-transparent text-lg font-bold text-[var(--ink-primary)] focus:outline-none"
                />
                <textarea
                  value={task.notes}
                  onChange={(e) => updateTask(task.id, { notes: e.target.value })}
                  placeholder="Add notes, links, or context..."
                  rows={3}
                  aria-label="Task notes"
                  className="w-full resize-none rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-subtle)]/50 p-3 text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:border-[var(--accent-primary)] focus:outline-none"
                />
              </div>

              {/* Subtasks */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
                    Subtasks {task.subtasks.length > 0 && `(${completedSubtasks}/${task.subtasks.length})`}
                  </span>
                  {task.subtasks.length > 0 && (
                    <span className="font-mono-tabular text-xs font-medium text-[var(--accent-primary)]">
                      {subtaskPct}%
                    </span>
                  )}
                </div>

                {task.subtasks.length > 0 && (
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-surface-subtle)]">
                    <div
                      className="h-full rounded-full bg-[var(--accent-primary)] transition-all duration-300"
                      style={{ width: `${subtaskPct}%` }}
                    />
                  </div>
                )}

                <div className="space-y-1">
                  {task.subtasks.map((sub) => (
                    <div
                      key={sub.id}
                      className="group flex items-center gap-2.5 rounded-xl px-2 py-1.5 hover:bg-[var(--bg-surface-subtle)]"
                    >
                      <button
                        type="button"
                        onClick={() => toggleSubtask(task.id, sub.id)}
                        aria-label={`Toggle subtask ${sub.title}`}
                        className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border transition-colors ${
                          sub.completed
                            ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)] text-white'
                            : 'border-[var(--border-strong)] hover:border-[var(--accent-primary)]'
                        }`}
                      >
                        {sub.completed && <Check className="h-2.5 w-2.5" strokeWidth={3} />}
                      </button>
                      <span
                        className={`flex-1 text-sm ${
                          sub.completed
                            ? 'line-through text-[var(--ink-muted)]'
                            : 'text-[var(--ink-primary)]'
                        }`}
                      >
                        {sub.title}
                      </span>
                      <button
                        type="button"
                        onClick={() => deleteSubtask(task.id, sub.id)}
                        aria-label={`Delete subtask ${sub.title}`}
                        className="opacity-0 group-hover:opacity-100 rounded p-1 text-[var(--ink-muted)] hover:text-red-500"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>

                <form onSubmit={handleAddSubtask} className="flex items-center gap-2">
                  <input
                    type="text"
                    value={newSubtaskTitle}
                    onChange={(e) => setNewSubtaskTitle(e.target.value)}
                    placeholder="Add a subtask..."
                    className="flex-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-subtle)]/40 px-3 py-1.5 text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:border-[var(--accent-primary)] focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={!newSubtaskTitle.trim()}
                    aria-label="Add subtask"
                    className="rounded-xl border border-[var(--border-subtle)] p-1.5 text-[var(--ink-secondary)] hover:bg-[var(--bg-surface-subtle)] hover:text-[var(--ink-primary)] disabled:opacity-40"
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </form>
              </div>

              {/* Attributes Grid */}
              <div className="space-y-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-subtle)]/40 p-4">
                {/* Due Date */}
                <div className="flex items-center justify-between gap-3">
                  <label className="flex items-center gap-2 text-xs font-medium text-[var(--ink-secondary)]">
                    <Calendar className="h-4 w-4 text-[var(--ink-muted)]" />
                    Due Date
                  </label>
                  <div className="flex items-center gap-1.5">
                    <input
                      type="date"
                      value={task.dueDate ?? ''}
                      onChange={(e) => updateTask(task.id, { dueDate: e.target.value || null })}
                      className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1 text-xs font-medium text-[var(--ink-primary)]"
                    />
                    {task.dueDate && (
                      <button
                        type="button"
                        onClick={() => updateTask(task.id, { dueDate: null })}
                        aria-label="Clear due date"
                        className="rounded p-1 text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                {/* Priority */}
                <div className="flex items-center justify-between gap-3">
                  <label className="flex items-center gap-2 text-xs font-medium text-[var(--ink-secondary)]">
                    <Flag className="h-4 w-4 text-[var(--ink-muted)]" />
                    Priority
                  </label>
                  <select
                    value={task.priority}
                    onChange={(e) => updateTask(task.id, { priority: e.target.value as Priority })}
                    className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1 text-xs font-medium text-[var(--ink-primary)]"
                  >
                    <option value="none">None</option>
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                    <option value="urgent">Urgent</option>
                  </select>
                </div>

                {/* Project */}
                <div className="flex items-center justify-between gap-3">
                  <label className="flex items-center gap-2 text-xs font-medium text-[var(--ink-secondary)]">
                    <Folder className="h-4 w-4 text-[var(--ink-muted)]" />
                    Project
                  </label>
                  <select
                    value={task.projectId ?? ''}
                    onChange={(e) => updateTask(task.id, { projectId: e.target.value || null })}
                    className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1 text-xs font-medium text-[var(--ink-primary)]"
                  >
                    <option value="">Inbox</option>
                    {projects.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Recurrence */}
                <div className="flex items-center justify-between gap-3">
                  <label className="flex items-center gap-2 text-xs font-medium text-[var(--ink-secondary)]">
                    <Repeat className="h-4 w-4 text-[var(--ink-muted)]" />
                    Repeat
                  </label>
                  <select
                    value={task.recurrence}
                    onChange={(e) =>
                      updateTask(task.id, { recurrence: e.target.value as Recurrence })
                    }
                    className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1 text-xs font-medium text-[var(--ink-primary)]"
                  >
                    <option value="none">Does not repeat</option>
                    <option value="daily">Daily</option>
                    <option value="weekdays">Weekdays</option>
                    <option value="weekly">Weekly</option>
                  </select>
                </div>

                {/* Pomodoro Estimate */}
                <div className="flex items-center justify-between gap-3">
                  <label className="flex items-center gap-2 text-xs font-medium text-[var(--ink-secondary)]">
                    <Timer className="h-4 w-4 text-[var(--ink-muted)]" />
                    Pomodoro Goal
                  </label>
                  <div className="flex items-center gap-2">
                    <span className="font-mono-tabular text-xs text-[var(--ink-muted)]">
                      {task.completedPomodoros} done /
                    </span>
                    <select
                      value={task.estimatedPomodoros}
                      onChange={(e) =>
                        updateTask(task.id, { estimatedPomodoros: Number(e.target.value) })
                      }
                      className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-1 font-mono-tabular text-xs font-medium text-[var(--ink-primary)]"
                    >
                      {[1, 2, 3, 4, 5, 6, 8, 10].map((n) => (
                        <option key={n} value={n}>
                          {n}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {task.focusSeconds > 0 && (
                  <div className="flex items-center justify-between pt-1 border-t border-[var(--border-subtle)] text-xs">
                    <span className="text-[var(--ink-muted)]">Total Focus Logged</span>
                    <span className="font-mono-tabular font-semibold text-[var(--accent-primary)]">
                      {formatDuration(task.focusSeconds)}
                    </span>
                  </div>
                )}
              </div>

              {/* Tags */}
              <div className="space-y-2">
                <label className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
                  <Tag className="h-3.5 w-3.5" />
                  Tags
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {task.tags.map((tag) => (
                    <span
                      key={tag}
                      className="inline-flex items-center gap-1 rounded-lg bg-[var(--bg-surface-subtle)] px-2 py-1 text-xs font-medium text-[var(--ink-secondary)]"
                    >
                      #{tag}
                      <button
                        type="button"
                        onClick={() =>
                          updateTask(task.id, {
                            tags: task.tags.filter((t) => t !== tag),
                          })
                        }
                        aria-label={`Remove tag ${tag}`}
                        className="text-[var(--ink-muted)] hover:text-red-500"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </span>
                  ))}
                </div>
                <input
                  type="text"
                  value={newTag}
                  onChange={(e) => setNewTag(e.target.value)}
                  onKeyDown={handleAddTag}
                  placeholder="Type tag and press Enter..."
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-subtle)]/40 px-3 py-1.5 text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:border-[var(--accent-primary)] focus:outline-none"
                />
              </div>
            </div>

            {/* Footer */}
            <div className="flex items-center justify-between border-t border-[var(--border-subtle)] px-5 py-3">
              <span className="text-xs text-[var(--ink-muted)]">
                Created {new Date(task.createdAt).toLocaleDateString()}
              </span>
              <button
                type="button"
                onClick={() => deleteTask(task.id)}
                className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-red-500 transition-colors hover:bg-red-500/10"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Delete Task
              </button>
            </div>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}
