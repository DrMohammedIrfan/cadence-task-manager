import { ArrowUpRight, Pause, Play } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { useTimer } from '../../context/TimerContext';
import { formatTimerSeconds } from '../../utils/dates';

export function MiniTimerBar() {
  const { activeView, setActiveView, tasks } = useApp();
  const { status, mode, phase, displaySeconds, activeTaskId, toggle } = useTimer();

  if (status === 'idle' || activeView === 'focus') {
    return null;
  }

  const activeTask = activeTaskId ? tasks.find((t) => t.id === activeTaskId) : null;
  const phaseLabel =
    mode === 'pomodoro'
      ? phase === 'focus'
        ? 'Focus'
        : phase === 'shortBreak'
          ? 'Short Break'
          : 'Long Break'
      : mode === 'countdown'
        ? 'Timer'
        : 'Stopwatch';

  return (
    <div className="flex items-center gap-2 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] pl-3 pr-1.5 py-1 shadow-xs">
      <button
        type="button"
        onClick={() => setActiveView('focus')}
        className="flex items-center gap-2 text-left min-w-0 group"
      >
        <span
          className={`h-2 w-2 rounded-full shrink-0 ${
            status === 'running'
              ? 'bg-[var(--accent-pulse)] animate-pulse'
              : 'bg-[var(--ink-muted)]'
          }`}
        />
        <span className="font-mono-tabular text-xs font-semibold text-[var(--ink-primary)]">
          {formatTimerSeconds(displaySeconds)}
        </span>
        <span className="hidden sm:inline text-xs text-[var(--ink-muted)]">• {phaseLabel}</span>
        {activeTask && (
          <span className="hidden md:inline max-w-[160px] truncate text-xs font-medium text-[var(--ink-secondary)] group-hover:text-[var(--ink-primary)]">
            — {activeTask.title}
          </span>
        )}
        <ArrowUpRight className="h-3.5 w-3.5 text-[var(--ink-muted)] group-hover:text-[var(--accent-primary)] transition-colors" />
      </button>

      <button
        type="button"
        onClick={toggle}
        aria-label={status === 'running' ? 'Pause timer' : 'Resume timer'}
        className="flex h-6 w-6 items-center justify-center rounded-full bg-[var(--accent-primary)] text-white transition-colors hover:bg-[var(--accent-primary-hover)]"
      >
        {status === 'running' ? (
          <Pause className="h-3 w-3" fill="currentColor" />
        ) : (
          <Play className="h-3 w-3 ml-0.5" fill="currentColor" />
        )}
      </button>
    </div>
  );
}
