import {
  Calendar,
  Check,
  Clock,
  Flame,
  MoonStar,
  Play,
  Plus,
  RefreshCw,
  Sparkles,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { useApp } from '../../context/AppContext';
import { useTimer } from '../../context/TimerContext';
import { addDays, getTodayStr, isOverdue, isToday } from '../../utils/dates';

const HOURS = Array.from({ length: 16 }, (_, i) => i + 6); // 06:00 .. 21:00
const HOUR_HEIGHT = 54;

function toMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
}

function getHabitStreak(completedDates: string[], todayStr: string): number {
  const set = new Set(completedDates);
  let streak = 0;
  let cursor = set.has(todayStr) ? todayStr : addDays(todayStr, -1);
  while (set.has(cursor)) {
    streak += 1;
    cursor = addDays(cursor, -1);
  }
  return streak;
}

export function DayPlannerView() {
  const {
    tasks,
    habits,
    calendarEvents,
    settings,
    updateSettings,
    toggleTaskComplete,
    toggleMit,
    scheduleTask,
    autoPlanToday,
    addHabit,
    toggleHabitToday,
    deleteHabit,
    setDailyReviewOpen,
    setSelectedTaskId,
    googleConnected,
    googleSyncing,
    syncGoogleNow,
  } = useApp();
  const { focusOnTask } = useTimer();

  const [newHabitTitle, setNewHabitTitle] = useState('');
  const todayStr = getTodayStr();

  const todayTasks = useMemo(
    () =>
      tasks.filter(
        (t) => !t.completed && (isToday(t.dueDate) || isOverdue(t.dueDate) || t.isMit)
      ),
    [tasks]
  );

  const mitTasks = useMemo(() => todayTasks.filter((t) => t.isMit), [todayTasks]);

  const unscheduledTasks = useMemo(
    () => todayTasks.filter((t) => !t.scheduledTime),
    [todayTasks]
  );

  const scheduledTasks = useMemo(
    () => todayTasks.filter((t) => Boolean(t.scheduledTime)),
    [todayTasks]
  );

  const todayEvents = useMemo(
    () => calendarEvents.filter((e) => e.dateStr === todayStr),
    [calendarEvents, todayStr]
  );

  const handleAddHabit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newHabitTitle.trim()) return;
    addHabit(newHabitTitle);
    setNewHabitTitle('');
  };

  return (
    <div className="mx-auto w-full max-w-6xl space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[var(--ink-primary)]">
            Day Planner
          </h1>
          <p className="mt-0.5 text-sm text-[var(--ink-muted)]">
            Pick your Top 3 Focus tasks, check daily habits, and time-block around your calendar
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() =>
              updateSettings({
                googleSync: {
                  ...settings.googleSync,
                  useDemoCalendar: !settings.googleSync.useDemoCalendar,
                },
              })
            }
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors ${
              settings.googleSync.useDemoCalendar
                ? 'border-[var(--accent-primary)] bg-[var(--accent-primary-soft)] text-[var(--accent-primary)]'
                : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
            }`}
          >
            <Calendar className="h-3.5 w-3.5" />
            {settings.googleSync.useDemoCalendar ? 'Demo Events On' : 'Preview Calendar'}
          </button>

          {googleConnected && (
            <button
              type="button"
              onClick={() => void syncGoogleNow()}
              disabled={googleSyncing}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-semibold text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${googleSyncing ? 'animate-spin' : ''}`} />
              Sync Google
            </button>
          )}

          <button
            type="button"
            onClick={() => autoPlanToday()}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent-primary)] px-3.5 py-1.5 text-xs font-semibold text-white shadow-2xs transition-colors hover:bg-[var(--accent-primary-hover)]"
          >
            <Sparkles className="h-3.5 w-3.5" />
            Auto-Plan Day
          </button>

          <button
            type="button"
            onClick={() => setDailyReviewOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-semibold text-[var(--ink-primary)] hover:bg-[var(--bg-surface-subtle)]"
          >
            <MoonStar className="h-3.5 w-3.5 text-amber-500" />
            Evening Review
          </button>
        </div>
      </div>

      {/* Split Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* Left Column: MITs + Habits + Unscheduled */}
        <div className="xl:col-span-5 space-y-5">
          {/* Top 3 Focus (MITs) */}
          <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Star className="h-4 w-4 text-amber-500" fill="currentColor" />
                <h2 className="text-xs font-bold uppercase tracking-wider text-[var(--ink-secondary)]">
                  Top 3 Focus ({mitTasks.length}/3)
                </h2>
              </div>
              <span className="text-[11px] text-[var(--ink-muted)]">High-leverage MITs</span>
            </div>

            {mitTasks.length === 0 ? (
              <p className="rounded-xl bg-[var(--bg-surface-subtle)]/50 px-3 py-4 text-center text-xs text-[var(--ink-muted)]">
                Star up to 3 tasks below to lock in today&apos;s main priorities.
              </p>
            ) : (
              <div className="space-y-2">
                {mitTasks.map((t) => (
                  <div
                    key={t.id}
                    className="flex items-center justify-between gap-2 rounded-xl border border-amber-500/25 bg-amber-500/5 px-3 py-2"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <button
                        type="button"
                        onClick={() => toggleTaskComplete(t.id)}
                        aria-label={`Complete ${t.title}`}
                        className="flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded-full border-2 border-amber-500 hover:bg-amber-500 hover:text-white"
                      />
                      <button
                        type="button"
                        onClick={() => setSelectedTaskId(t.id)}
                        className="truncate text-left text-xs font-semibold text-[var(--ink-primary)]"
                      >
                        {t.title}
                      </button>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => focusOnTask(t.id, true)}
                        aria-label={`Focus on ${t.title}`}
                        className="rounded-lg p-1 text-[var(--accent-primary)] hover:bg-[var(--accent-primary-soft)]"
                      >
                        <Play className="h-3.5 w-3.5" fill="currentColor" />
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleMit(t.id)}
                        aria-label={`Unpin ${t.title}`}
                        className="rounded-lg p-1 text-amber-500 hover:bg-amber-500/10"
                      >
                        <Star className="h-3.5 w-3.5" fill="currentColor" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Daily Habits */}
          <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Flame className="h-4 w-4 text-[var(--accent-pulse)]" />
                <h2 className="text-xs font-bold uppercase tracking-wider text-[var(--ink-secondary)]">
                  Daily Habits
                </h2>
              </div>
              <span className="font-mono-tabular text-[11px] text-[var(--ink-muted)]">
                {habits.filter((h) => h.completedDates.includes(todayStr)).length}/{habits.length}
              </span>
            </div>

            <div className="space-y-1.5">
              {habits.map((habit) => {
                const done = habit.completedDates.includes(todayStr);
                const streak = getHabitStreak(habit.completedDates, todayStr);
                return (
                  <div
                    key={habit.id}
                    className="group flex items-center justify-between gap-2 rounded-xl px-2.5 py-2 hover:bg-[var(--bg-surface-subtle)]/70"
                  >
                    <button
                      type="button"
                      onClick={() => toggleHabitToday(habit.id)}
                      className="flex flex-1 items-center gap-2.5 text-left min-w-0"
                    >
                      <span
                        className={`flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded-md border transition-colors ${
                          done
                            ? 'border-transparent text-white'
                            : 'border-[var(--border-strong)]'
                        }`}
                        style={done ? { backgroundColor: habit.color } : undefined}
                      >
                        {done && <Check className="h-3 w-3" strokeWidth={3} />}
                      </span>
                      <span
                        className={`truncate text-xs font-medium ${
                          done
                            ? 'line-through text-[var(--ink-muted)]'
                            : 'text-[var(--ink-primary)]'
                        }`}
                      >
                        {habit.title}
                      </span>
                    </button>

                    <div className="flex items-center gap-1.5 shrink-0">
                      {streak > 0 && (
                        <span className="font-mono-tabular text-[11px] font-semibold text-[var(--accent-pulse)]">
                          {streak}d
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={() => deleteHabit(habit.id)}
                        aria-label={`Delete habit ${habit.title}`}
                        className="opacity-0 group-hover:opacity-100 rounded p-1 text-[var(--ink-muted)] hover:text-red-500"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            <form onSubmit={handleAddHabit} className="flex items-center gap-2 pt-1">
              <input
                type="text"
                value={newHabitTitle}
                onChange={(e) => setNewHabitTitle(e.target.value)}
                placeholder="Add daily habit..."
                className="flex-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-subtle)]/50 px-3 py-1.5 text-xs text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:border-[var(--accent-primary)] focus:outline-none"
              />
              <button
                type="submit"
                disabled={!newHabitTitle.trim()}
                aria-label="Add habit"
                className="rounded-xl border border-[var(--border-subtle)] p-1.5 text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] disabled:opacity-40"
              >
                <Plus className="h-4 w-4" />
              </button>
            </form>
          </section>

          {/* Unscheduled Today Tasks */}
          <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 space-y-3">
            <h2 className="text-xs font-bold uppercase tracking-wider text-[var(--ink-secondary)]">
              Unscheduled Today ({unscheduledTasks.length})
            </h2>
            {unscheduledTasks.length === 0 ? (
              <p className="text-xs text-[var(--ink-muted)] py-2">
                All Today tasks are scheduled on your timeline.
              </p>
            ) : (
              <div className="space-y-1.5">
                {unscheduledTasks.map((t) => (
                  <div
                    key={t.id}
                    className="flex items-center justify-between gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-subtle)]/35 px-3 py-2"
                  >
                    <button
                      type="button"
                      onClick={() => setSelectedTaskId(t.id)}
                      className="flex-1 truncate text-left text-xs font-medium text-[var(--ink-primary)]"
                    >
                      {t.title}
                    </button>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => toggleMit(t.id)}
                        aria-label={`Star ${t.title} as Top 3`}
                        className={`rounded-lg p-1 transition-colors ${
                          t.isMit
                            ? 'text-amber-500'
                            : 'text-[var(--ink-muted)] hover:text-amber-500'
                        }`}
                      >
                        <Star className="h-3.5 w-3.5" fill={t.isMit ? 'currentColor' : 'none'} />
                      </button>
                      <button
                        type="button"
                        onClick={() => scheduleTask(t.id, '09:00', t.estimatedPomodoros * 30)}
                        className="rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] px-2 py-0.5 text-[11px] font-semibold text-[var(--ink-secondary)] hover:text-[var(--accent-primary)]"
                      >
                        + Block
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>

        {/* Right Column: Hourly Timeline */}
        <section className="xl:col-span-7 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 sm:p-5">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Clock className="h-4 w-4 text-[var(--accent-primary)]" />
              <h2 className="text-xs font-bold uppercase tracking-wider text-[var(--ink-secondary)]">
                Today&apos;s Timeline
              </h2>
            </div>
            <div className="flex items-center gap-3 text-[11px] text-[var(--ink-muted)]">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-indigo-500" />
                Calendar
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-[var(--accent-primary)]" />
                Task Block
              </span>
            </div>
          </div>

          <div className="overflow-y-auto max-h-[680px] pr-1 pt-2.5">
            <div
              className="relative"
              style={{ height: HOURS.length * HOUR_HEIGHT }}
            >
            {/* Hour Grid Lines */}
            {HOURS.map((hour, idx) => (
              <div
                key={hour}
                style={{ top: idx * HOUR_HEIGHT, height: HOUR_HEIGHT }}
                className="absolute inset-x-0 flex items-start border-t border-[var(--border-subtle)]/70"
              >
                <span className="w-12 -mt-2 pr-2 text-right font-mono-tabular text-[11px] text-[var(--ink-muted)]">
                  {String(hour).padStart(2, '0')}:00
                </span>
                <div className="flex-1 h-full" />
              </div>
            ))}

            {/* Calendar Events */}
            {todayEvents.map((evt) => {
              const startM = toMinutes(evt.startTime) - 6 * 60;
              const endM = toMinutes(evt.endTime) - 6 * 60;
              if (endM <= 0 || startM >= HOURS.length * 60) return null;
              const top = Math.max(0, (startM / 60) * HOUR_HEIGHT);
              const height = Math.max(26, ((endM - startM) / 60) * HOUR_HEIGHT);

              return (
                <div
                  key={evt.id}
                  style={{ top, height }}
                  className="absolute left-14 right-2 z-10 rounded-xl border border-indigo-500/30 bg-indigo-500/12 px-3 py-1.5 overflow-hidden"
                >
                  <p className="truncate text-xs font-semibold text-indigo-700 dark:text-indigo-300">
                    {evt.title}
                  </p>
                  <p className="font-mono-tabular text-[10px] text-indigo-600/80 dark:text-indigo-300/80">
                    {evt.startTime} – {evt.endTime}
                  </p>
                </div>
              );
            })}

            {/* Scheduled Task Blocks */}
            {scheduledTasks.map((t) => {
              if (!t.scheduledTime) return null;
              const startM = toMinutes(t.scheduledTime) - 6 * 60;
              const dur = t.scheduledMinutes ?? Math.max(30, t.estimatedPomodoros * 30);
              if (startM < 0 || startM >= HOURS.length * 60) return null;
              const top = (startM / 60) * HOUR_HEIGHT;
              const height = Math.max(30, (dur / 60) * HOUR_HEIGHT);

              return (
                <div
                  key={t.id}
                  style={{ top, height }}
                  className="absolute left-14 right-2 z-20 flex items-center justify-between gap-2 rounded-xl border border-teal-500/40 bg-[var(--accent-primary-soft)] backdrop-blur-xs px-3 py-1.5 shadow-2xs"
                >
                  <button
                    type="button"
                    onClick={() => setSelectedTaskId(t.id)}
                    className="min-w-0 flex-1 text-left"
                  >
                    <p className="truncate text-xs font-semibold text-[var(--ink-primary)]">
                      {t.title}
                    </p>
                    <p className="font-mono-tabular text-[10px] text-[var(--accent-primary)]">
                      {t.scheduledTime} ({dur}m)
                    </p>
                  </button>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => focusOnTask(t.id, true)}
                      aria-label={`Start focus on ${t.title}`}
                      className="rounded-lg bg-[var(--accent-primary)] p-1 text-white hover:bg-[var(--accent-primary-hover)]"
                    >
                      <Play className="h-3 w-3" fill="currentColor" />
                    </button>
                    <button
                      type="button"
                      onClick={() => scheduleTask(t.id, null)}
                      aria-label={`Unschedule ${t.title}`}
                      className="rounded-lg p-1 text-[var(--ink-muted)] hover:text-red-500"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
