import { CheckCircle2, Clock, Flame, Timer } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useApp } from '../../context/AppContext';
import { addDays, formatDuration, getLastNDays, getTodayStr, toLocalDateStr } from '../../utils/dates';

export function InsightsView() {
  const { tasks, projects, sessions } = useApp();
  const [chartMetric, setChartMetric] = useState<'focus' | 'tasks'>('focus');
  const [hoveredDay, setHoveredDay] = useState<string | null>(null);

  const todayStr = getTodayStr();

  const stats = useMemo(() => {
    const focusTodaySeconds = sessions
      .filter((s) => toLocalDateStr(new Date(s.completedAt)) === todayStr)
      .reduce((acc, s) => acc + s.durationSeconds, 0);

    const tasksToday = tasks.filter(
      (t) => t.completed && t.completedAt && toLocalDateStr(new Date(t.completedAt)) === todayStr
    ).length;

    const totalPomodoros = sessions.filter((s) => s.mode === 'pomodoro').length;

    // Daily focus streak
    const activeDates = new Set(
      sessions.map((s) => toLocalDateStr(new Date(s.completedAt)))
    );
    let streak = 0;
    let cursor = activeDates.has(todayStr) ? todayStr : addDays(todayStr, -1);
    while (activeDates.has(cursor)) {
      streak += 1;
      cursor = addDays(cursor, -1);
    }

    return { focusTodaySeconds, tasksToday, totalPomodoros, streak };
  }, [sessions, tasks, todayStr]);

  const weeklyData = useMemo(() => {
    const days = getLastNDays(7);
    return days.map((d) => {
      const focusMinutes = Math.round(
        sessions
          .filter((s) => toLocalDateStr(new Date(s.completedAt)) === d.dateStr)
          .reduce((acc, s) => acc + s.durationSeconds, 0) / 60
      );
      const completedTasks = tasks.filter(
        (t) => t.completed && t.completedAt && toLocalDateStr(new Date(t.completedAt)) === d.dateStr
      ).length;
      return { ...d, focusMinutes, completedTasks };
    });
  }, [sessions, tasks]);

  const maxVal = Math.max(
    1,
    ...weeklyData.map((d) => (chartMetric === 'focus' ? d.focusMinutes : d.completedTasks))
  );

  const projectBreakdown = useMemo(() => {
    const map = new Map<string, number>();
    for (const s of sessions) {
      const key = s.projectId ?? 'inbox';
      map.set(key, (map.get(key) ?? 0) + s.durationSeconds);
    }
    const total = Array.from(map.values()).reduce((a, b) => a + b, 0) || 1;
    const rows = Array.from(map.entries()).map(([id, secs]) => {
      const proj = projects.find((p) => p.id === id);
      return {
        id,
        name: proj ? proj.name : 'Inbox / Free Focus',
        color: proj ? proj.color : '#71717A',
        seconds: secs,
        pct: Math.round((secs / total) * 100),
      };
    });
    return rows.sort((a, b) => b.seconds - a.seconds);
  }, [sessions, projects]);

  const kpis = [
    {
      label: 'Focus Today',
      value: formatDuration(stats.focusTodaySeconds),
      icon: Clock,
      accent: 'text-[var(--accent-primary)] bg-[var(--accent-primary-soft)]',
    },
    {
      label: 'Completed Today',
      value: String(stats.tasksToday),
      icon: CheckCircle2,
      accent: 'text-emerald-500 bg-emerald-500/12',
    },
    {
      label: 'Focus Streak',
      value: `${stats.streak}d`,
      icon: Flame,
      accent: 'text-[var(--accent-pulse)] bg-[var(--accent-pulse-soft)]',
    },
    {
      label: 'Total Pomodoros',
      value: String(stats.totalPomodoros),
      icon: Timer,
      accent: 'text-indigo-500 bg-indigo-500/12',
    },
  ];

  return (
    <div className="mx-auto w-full max-w-4xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[var(--ink-primary)]">Insights</h1>
        <p className="mt-0.5 text-sm text-[var(--ink-muted)]">
          Your offline focus rhythm and task momentum
        </p>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {kpis.map((k) => {
          const Icon = k.icon;
          return (
            <div
              key={k.label}
              className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-[var(--ink-muted)]">{k.label}</span>
                <span className={`flex h-7 w-7 items-center justify-center rounded-xl ${k.accent}`}>
                  <Icon className="h-3.5 w-3.5" />
                </span>
              </div>
              <p className="mt-2 font-mono-tabular text-2xl font-bold text-[var(--ink-primary)]">
                {k.value}
              </p>
            </div>
          );
        })}
      </div>

      {/* 7-Day Activity Chart */}
      <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
          <div>
            <h2 className="text-sm font-bold text-[var(--ink-primary)]">Last 7 Days</h2>
            <p className="text-xs text-[var(--ink-muted)]">
              {chartMetric === 'focus' ? 'Focus minutes per day' : 'Tasks completed per day'}
            </p>
          </div>
          <div className="inline-flex rounded-xl bg-[var(--bg-surface-subtle)] p-1 text-xs font-semibold">
            <button
              type="button"
              onClick={() => setChartMetric('focus')}
              className={`rounded-lg px-3 py-1 transition-colors ${
                chartMetric === 'focus'
                  ? 'bg-[var(--bg-surface)] text-[var(--ink-primary)] shadow-2xs'
                  : 'text-[var(--ink-muted)]'
              }`}
            >
              Focus Mins
            </button>
            <button
              type="button"
              onClick={() => setChartMetric('tasks')}
              className={`rounded-lg px-3 py-1 transition-colors ${
                chartMetric === 'tasks'
                  ? 'bg-[var(--bg-surface)] text-[var(--ink-primary)] shadow-2xs'
                  : 'text-[var(--ink-muted)]'
              }`}
            >
              Tasks Done
            </button>
          </div>
        </div>

        <div className="grid grid-cols-7 gap-2 sm:gap-4 items-end h-44 pt-4">
          {weeklyData.map((d) => {
            const val = chartMetric === 'focus' ? d.focusMinutes : d.completedTasks;
            const heightPct = Math.max(val > 0 ? 8 : 3, Math.round((val / maxVal) * 100));
            const isHovered = hoveredDay === d.dateStr;

            return (
              <div
                key={d.dateStr}
                onMouseEnter={() => setHoveredDay(d.dateStr)}
                onMouseLeave={() => setHoveredDay(null)}
                className="relative flex flex-col items-center justify-end h-full group"
              >
                {isHovered && (
                  <div className="absolute -top-6 z-10 whitespace-nowrap rounded-lg bg-[var(--ink-primary)] px-2 py-0.5 font-mono-tabular text-[11px] font-semibold text-[var(--bg-surface)] shadow-sm">
                    {val} {chartMetric === 'focus' ? 'm' : 'tasks'}
                  </div>
                )}
                <div className="w-full max-w-[38px] flex-1 flex items-end">
                  <div
                    className={`w-full rounded-t-xl transition-all duration-300 ${
                      val > 0
                        ? 'bg-[var(--accent-primary)] group-hover:bg-[var(--accent-primary-hover)]'
                        : 'bg-[var(--bg-surface-subtle)]'
                    }`}
                    style={{ height: `${heightPct}%` }}
                  />
                </div>
                <span className="mt-2 text-[11px] font-medium text-[var(--ink-muted)]">
                  {d.shortDay}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Bottom Grid: Project Breakdown & Recent Sessions */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Project Focus Distribution */}
        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 space-y-4">
          <h2 className="text-sm font-bold text-[var(--ink-primary)]">Focus by Project</h2>
          {projectBreakdown.length === 0 ? (
            <p className="text-xs text-[var(--ink-muted)] py-4">
              Complete a focus session to see project distribution.
            </p>
          ) : (
            <div className="space-y-3">
              {projectBreakdown.map((row) => (
                <div key={row.id} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="flex items-center gap-2 font-medium text-[var(--ink-primary)]">
                      <span
                        className="h-2.5 w-2.5 rounded-full"
                        style={{ backgroundColor: row.color }}
                      />
                      {row.name}
                    </span>
                    <span className="font-mono-tabular text-[var(--ink-muted)]">
                      {formatDuration(row.seconds)} ({row.pct}%)
                    </span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-surface-subtle)]">
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{ width: `${row.pct}%`, backgroundColor: row.color }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Recent Focus Sessions */}
        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 space-y-4">
          <h2 className="text-sm font-bold text-[var(--ink-primary)]">Recent Sessions</h2>
          {sessions.length === 0 ? (
            <p className="text-xs text-[var(--ink-muted)] py-4">No sessions logged yet.</p>
          ) : (
            <div className="space-y-2.5 max-h-60 overflow-y-auto pr-1">
              {sessions.slice(0, 8).map((s) => {
                const task = s.taskId ? tasks.find((t) => t.id === s.taskId) : null;
                return (
                  <div
                    key={s.id}
                    className="flex items-center justify-between gap-2 rounded-xl bg-[var(--bg-surface-subtle)]/50 px-3 py-2 text-xs"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-medium text-[var(--ink-primary)]">
                        {task ? task.title : 'Free Focus Session'}
                      </p>
                      <p className="text-[11px] text-[var(--ink-muted)] capitalize">
                        {s.mode} •{' '}
                        {new Date(s.completedAt).toLocaleDateString('en-US', {
                          month: 'short',
                          day: 'numeric',
                        })}
                      </p>
                    </div>
                    <span className="font-mono-tabular font-semibold text-[var(--accent-primary)] shrink-0">
                      {formatDuration(s.durationSeconds)}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
