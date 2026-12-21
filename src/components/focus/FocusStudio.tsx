import {
  Check,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  RotateCcw,
  Save,
  SkipForward,
  SunMedium,
  Target,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useApp } from '../../context/AppContext';
import { useTimer } from '../../context/TimerContext';
import type { PomodoroPhase, TimerMode } from '../../types';
import { formatTimerSeconds } from '../../utils/dates';
import { AmbientSoundPanel } from './AmbientSoundPanel';

const MODES: { id: TimerMode; label: string }[] = [
  { id: 'pomodoro', label: 'Pomodoro' },
  { id: 'countdown', label: 'Timer' },
  { id: 'stopwatch', label: 'Stopwatch' },
];

const PHASES: { id: PomodoroPhase; label: string }[] = [
  { id: 'focus', label: 'Focus' },
  { id: 'shortBreak', label: 'Short Break' },
  { id: 'longBreak', label: 'Long Break' },
];

const COUNTDOWN_PRESETS = [10, 15, 30, 45, 60];

export function FocusStudio() {
  const { tasks, settings, toggleSubtask } = useApp();
  const {
    mode,
    setMode,
    phase,
    setPhase,
    status,
    completedCycles,
    displaySeconds,
    totalDurationSeconds,
    customMinutes,
    setCustomMinutes,
    activeTaskId,
    setActiveTaskId,
    isFullscreenFocus,
    setIsFullscreenFocus,
    toggle,
    reset,
    skipPhase,
    saveStopwatchSession,
  } = useTimer();

  const [keepAwake, setKeepAwake] = useState(false);
  const wakeLockRef = useRef<{ release: () => Promise<void> } | null>(null);
  const wakeLockSupported = typeof navigator !== 'undefined' && 'wakeLock' in navigator;

  useEffect(() => {
    let active = true;
    async function syncWakeLock() {
      if (keepAwake && wakeLockSupported) {
        try {
          const sentinel = await (
            navigator as unknown as {
              wakeLock: { request: (type: 'screen') => Promise<{ release: () => Promise<void> }> };
            }
          ).wakeLock.request('screen');
          if (active) wakeLockRef.current = sentinel;
          else void sentinel.release();
        } catch {
          if (active) setKeepAwake(false);
        }
      } else if (wakeLockRef.current) {
        void wakeLockRef.current.release();
        wakeLockRef.current = null;
      }
    }
    void syncWakeLock();
    return () => {
      active = false;
      if (wakeLockRef.current) {
        void wakeLockRef.current.release();
        wakeLockRef.current = null;
      }
    };
  }, [keepAwake, wakeLockSupported]);

  const incompleteTasks = useMemo(() => tasks.filter((t) => !t.completed), [tasks]);
  const activeTask = activeTaskId ? tasks.find((t) => t.id === activeTaskId) : null;

  const size = 272;
  const strokeWidth = 9;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;

  const progress =
    mode === 'stopwatch'
      ? (displaySeconds % 60) / 60
      : totalDurationSeconds > 0
        ? Math.max(0, Math.min(1, displaySeconds / totalDurationSeconds))
        : 0;

  const strokeDashoffset = circumference * (1 - progress);

  const isBreak = mode === 'pomodoro' && phase !== 'focus';
  const ringColor = isBreak ? '#0EA5E9' : 'var(--accent-primary)';

  const cycleInterval = Math.max(1, settings.longBreakInterval);
  const currentCycleDot = completedCycles % cycleInterval;

  return (
    <div
      className={
        isFullscreenFocus
          ? 'fixed inset-0 z-50 flex flex-col items-center justify-center bg-[var(--bg-canvas)] p-6 overflow-y-auto'
          : 'mx-auto w-full max-w-2xl space-y-6'
      }
    >
      {/* Top Bar */}
      <div className="flex w-full max-w-2xl items-center justify-between gap-2">
        <div className="inline-flex rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1">
          {MODES.map((m) => {
            const active = mode === m.id;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => setMode(m.id)}
                className={`rounded-xl px-4 py-1.5 text-xs font-semibold transition-all ${
                  active
                    ? 'bg-[var(--accent-primary)] text-white shadow-2xs'
                    : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                }`}
              >
                {m.label}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-1.5">
          {wakeLockSupported && (
            <button
              type="button"
              onClick={() => setKeepAwake((k) => !k)}
              aria-label="Toggle keep screen awake"
              title="Keep screen awake during focus"
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors ${
                keepAwake
                  ? 'border-[var(--accent-primary)] bg-[var(--accent-primary-soft)] text-[var(--accent-primary)]'
                  : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
              }`}
            >
              <SunMedium className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">{keepAwake ? 'Awake On' : 'Keep Awake'}</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setIsFullscreenFocus((v) => !v)}
            aria-label={isFullscreenFocus ? 'Exit distraction-free mode' : 'Enter distraction-free mode'}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-semibold text-[var(--ink-secondary)] transition-colors hover:text-[var(--ink-primary)]"
          >
            {isFullscreenFocus ? (
              <>
                <Minimize2 className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Exit Focus</span>
              </>
            ) : (
              <>
                <Maximize2 className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Fullscreen</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Main Timer Card */}
      <div className="w-full max-w-2xl rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 sm:p-8 shadow-xs flex flex-col items-center">
        {mode === 'pomodoro' && (
          <div className="flex flex-wrap items-center justify-center gap-1.5 rounded-xl bg-[var(--bg-surface-subtle)] p-1">
            {PHASES.map((p) => {
              const active = phase === p.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setPhase(p.id)}
                  className={`rounded-lg px-3 py-1 text-xs font-semibold transition-colors ${
                    active
                      ? 'bg-[var(--bg-surface)] text-[var(--ink-primary)] shadow-2xs'
                      : 'text-[var(--ink-muted)] hover:text-[var(--ink-primary)]'
                  }`}
                >
                  {p.label}
                </button>
              );
            })}
          </div>
        )}

        {mode === 'countdown' && (
          <div className="flex flex-wrap items-center justify-center gap-1.5">
            {COUNTDOWN_PRESETS.map((mins) => (
              <button
                key={mins}
                type="button"
                onClick={() => setCustomMinutes(mins)}
                className={`rounded-lg px-2.5 py-1 font-mono-tabular text-xs font-semibold transition-colors ${
                  customMinutes === mins
                    ? 'bg-[var(--accent-primary-soft)] text-[var(--accent-primary)]'
                    : 'bg-[var(--bg-surface-subtle)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                }`}
              >
                {mins}m
              </button>
            ))}
            <div className="flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface-subtle)]/50 px-2 py-0.5">
              <input
                type="number"
                min={1}
                max={240}
                value={customMinutes}
                onChange={(e) => setCustomMinutes(Number(e.target.value) || 1)}
                aria-label="Custom timer minutes"
                className="w-11 bg-transparent text-center font-mono-tabular text-xs font-semibold text-[var(--ink-primary)] focus:outline-none"
              />
              <span className="text-[11px] text-[var(--ink-muted)]">min</span>
            </div>
          </div>
        )}

        {mode === 'stopwatch' && (
          <p className="text-xs font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
            Open-Ended Deep Work
          </p>
        )}

        {/* SVG Progress Ring */}
        <div className="relative my-7 flex items-center justify-center">
          <svg
            width={size}
            height={size}
            viewBox={`0 0 ${size} ${size}`}
            className="-rotate-90"
          >
            <circle
              cx={size / 2}
              cy={size / 2}
              r={radius}
              fill="none"
              stroke="var(--border-subtle)"
              strokeWidth={strokeWidth}
            />
            <circle
              cx={size / 2}
              cy={size / 2}
              r={radius}
              fill="none"
              stroke={ringColor}
              strokeWidth={strokeWidth}
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={strokeDashoffset}
              className="transition-[stroke-dashoffset] duration-300 ease-out"
            />
          </svg>

          <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
            <span className="font-mono-tabular text-5xl sm:text-6xl font-bold tracking-tight text-[var(--ink-primary)]">
              {formatTimerSeconds(displaySeconds)}
            </span>
            <span className="mt-2 text-xs font-medium uppercase tracking-widest text-[var(--ink-muted)]">
              {status === 'running' ? 'Running' : status === 'paused' ? 'Paused' : 'Ready'}
            </span>
          </div>
        </div>

        {/* Pomodoro Cycle Dots */}
        {mode === 'pomodoro' && (
          <div className="mb-6 flex items-center gap-2" title="Pomodoro cycle progress">
            {Array.from({ length: cycleInterval }).map((_, idx) => (
              <span
                key={idx}
                className={`h-2 w-2 rounded-full transition-colors ${
                  idx < currentCycleDot
                    ? 'bg-[var(--accent-primary)]'
                    : idx === currentCycleDot && phase === 'focus' && status === 'running'
                      ? 'bg-[var(--accent-pulse)] animate-pulse'
                      : 'bg-[var(--border-strong)]'
                }`}
              />
            ))}
            <span className="ml-1 font-mono-tabular text-xs text-[var(--ink-muted)]">
              {completedCycles} completed
            </span>
          </div>
        )}

        {/* Primary Controls */}
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={reset}
            aria-label="Reset timer"
            className="flex h-11 w-11 items-center justify-center rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-subtle)]/70 text-[var(--ink-secondary)] transition-colors hover:text-[var(--ink-primary)]"
          >
            <RotateCcw className="h-4.5 w-4.5" />
          </button>

          <button
            type="button"
            onClick={toggle}
            className="flex h-12 min-w-[148px] items-center justify-center gap-2 rounded-2xl bg-[var(--accent-primary)] px-6 text-sm font-bold text-white shadow-sm transition-all hover:bg-[var(--accent-primary-hover)] active:scale-[0.98]"
          >
            {status === 'running' ? (
              <>
                <Pause className="h-4.5 w-4.5" fill="currentColor" />
                Pause
              </>
            ) : (
              <>
                <Play className="h-4.5 w-4.5" fill="currentColor" />
                {status === 'paused' ? 'Resume' : 'Start'}
              </>
            )}
          </button>

          {mode === 'pomodoro' && (
            <button
              type="button"
              onClick={skipPhase}
              aria-label="Skip phase"
              title="Skip to next phase"
              className="flex h-11 w-11 items-center justify-center rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-subtle)]/70 text-[var(--ink-secondary)] transition-colors hover:text-[var(--ink-primary)]"
            >
              <SkipForward className="h-4.5 w-4.5" />
            </button>
          )}

          {mode === 'stopwatch' && (
            <button
              type="button"
              onClick={saveStopwatchSession}
              aria-label="Save stopwatch session"
              title="Log elapsed session"
              className="flex h-11 items-center gap-1.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-subtle)]/70 px-3.5 text-xs font-semibold text-[var(--ink-secondary)] transition-colors hover:text-[var(--ink-primary)]"
            >
              <Save className="h-4 w-4" />
              Log
            </button>
          )}
        </div>
      </div>

      {/* Active Task Binding & Live Subtasks */}
      <div className="w-full max-w-2xl rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Target className="h-4 w-4 text-[var(--accent-primary)]" />
            <span className="text-xs font-semibold uppercase tracking-wider text-[var(--ink-secondary)]">
              Working On
            </span>
          </div>

          <select
            value={activeTaskId ?? ''}
            onChange={(e) => setActiveTaskId(e.target.value || null)}
            aria-label="Select active task for focus session"
            className="max-w-xs truncate rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-subtle)] px-3 py-1.5 text-xs font-medium text-[var(--ink-primary)] focus:border-[var(--accent-primary)] focus:outline-none"
          >
            <option value="">No task linked (free focus)</option>
            {incompleteTasks.map((t) => (
              <option key={t.id} value={t.id}>
                {t.title}
              </option>
            ))}
          </select>
        </div>

        {activeTask && activeTask.subtasks.length > 0 && (
          <div className="border-t border-[var(--border-subtle)] pt-3 space-y-1">
            {activeTask.subtasks.map((sub) => (
              <button
                key={sub.id}
                type="button"
                onClick={() => toggleSubtask(activeTask.id, sub.id)}
                className="flex w-full items-center gap-2.5 rounded-xl px-2 py-1.5 text-left hover:bg-[var(--bg-surface-subtle)]"
              >
                <span
                  className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                    sub.completed
                      ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)] text-white'
                      : 'border-[var(--border-strong)]'
                  }`}
                >
                  {sub.completed && <Check className="h-2.5 w-2.5" strokeWidth={3} />}
                </span>
                <span
                  className={`text-sm ${
                    sub.completed ? 'line-through text-[var(--ink-muted)]' : 'text-[var(--ink-primary)]'
                  }`}
                >
                  {sub.title}
                </span>
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="w-full max-w-2xl">
        <AmbientSoundPanel />
      </div>
    </div>
  );
}
