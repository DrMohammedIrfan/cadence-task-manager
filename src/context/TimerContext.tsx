import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import type { AmbientSound, PomodoroPhase, TimerMode } from '../types';
import { ambientEngine, playChime } from '../utils/audio';
import { formatTimerSeconds } from '../utils/dates';
import { useApp } from './AppContext';

type TimerStatus = 'idle' | 'running' | 'paused';

interface TimerContextValue {
  mode: TimerMode;
  setMode: (mode: TimerMode) => void;
  phase: PomodoroPhase;
  setPhase: (phase: PomodoroPhase) => void;
  status: TimerStatus;
  completedCycles: number;
  displaySeconds: number;
  totalDurationSeconds: number;
  customMinutes: number;
  setCustomMinutes: (minutes: number) => void;
  activeTaskId: string | null;
  setActiveTaskId: (id: string | null) => void;
  ambientSound: AmbientSound;
  setAmbientSound: (sound: AmbientSound) => void;
  ambientVolume: number;
  setAmbientVolume: (volume: number) => void;
  isFullscreenFocus: boolean;
  setIsFullscreenFocus: React.Dispatch<React.SetStateAction<boolean>>;
  start: () => void;
  pause: () => void;
  toggle: () => void;
  reset: () => void;
  skipPhase: () => void;
  saveStopwatchSession: () => void;
  focusOnTask: (taskId: string, autoStart?: boolean) => void;
}

const TimerContext = createContext<TimerContextValue | null>(null);

const BASE_TITLE = 'Cadence — Personal Task Manager & Focus Studio';

export function TimerProvider({ children }: { children: React.ReactNode }) {
  const { settings, logFocusSession, addToast, setActiveView, updateSettings } = useApp();

  const [mode, setModeState] = useState<TimerMode>('pomodoro');
  const [phase, setPhaseState] = useState<PomodoroPhase>('focus');
  const [status, setStatus] = useState<TimerStatus>('idle');
  const [completedCycles, setCompletedCycles] = useState(0);
  const [customMinutes, setCustomMinutesState] = useState(settings.defaultCustomMinutes || 15);
  const [activeTaskId, setActiveTaskId] = useState<string | null>(null);
  const [ambientSound, setAmbientSoundState] = useState<AmbientSound>('off');
  const [ambientVolume, setAmbientVolumeState] = useState(0.35);
  const [isFullscreenFocus, setIsFullscreenFocus] = useState(false);

  const getPhaseDuration = useCallback(
    (m: TimerMode, p: PomodoroPhase, customMins: number): number => {
      if (m === 'countdown') return Math.max(1, customMins) * 60;
      if (m === 'stopwatch') return 0;
      if (p === 'focus') return Math.max(1, settings.pomodoroMinutes) * 60;
      if (p === 'shortBreak') return Math.max(1, settings.shortBreakMinutes) * 60;
      return Math.max(1, settings.longBreakMinutes) * 60;
    },
    [settings.pomodoroMinutes, settings.shortBreakMinutes, settings.longBreakMinutes]
  );

  const [displaySeconds, setDisplaySeconds] = useState<number>(() =>
    getPhaseDuration('pomodoro', 'focus', settings.defaultCustomMinutes || 15)
  );

  // Refs for drift-free timing
  const targetEndRef = useRef<number | null>(null);
  const remainingMsRef = useRef<number>(displaySeconds * 1000);
  const stopwatchStartRef = useRef<number | null>(null);
  const stopwatchAccumRef = useRef<number>(0);

  const totalDurationSeconds =
    mode === 'stopwatch' ? 0 : getPhaseDuration(mode, phase, customMinutes);

  // Keep idle timer synced if settings change while idle
  useEffect(() => {
    if (status === 'idle') {
      const nextSecs = getPhaseDuration(mode, phase, customMinutes);
      setDisplaySeconds(nextSecs);
      remainingMsRef.current = nextSecs * 1000;
      stopwatchAccumRef.current = 0;
    }
  }, [mode, phase, customMinutes, status, getPhaseDuration]);

  const sendNotification = useCallback(
    (title: string, body: string) => {
      if (!settings.notificationsEnabled) return;
      if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
        try {
          new Notification(title, { body, icon: '/favicon.svg' });
        } catch {
          // Ignore notification errors
        }
      }
    },
    [settings.notificationsEnabled]
  );

  const handleTimerComplete = useCallback(() => {
    playChime(settings.chimeSound);

    if (mode === 'pomodoro') {
      if (phase === 'focus') {
        const focusDuration = getPhaseDuration('pomodoro', 'focus', customMinutes);
        logFocusSession({
          taskId: activeTaskId,
          mode: 'pomodoro',
          durationSeconds: focusDuration,
          incrementPomodoro: true,
        });

        const nextCycles = completedCycles + 1;
        setCompletedCycles(nextCycles);
        const isLong = nextCycles % Math.max(1, settings.longBreakInterval) === 0;
        const nextPhase: PomodoroPhase = isLong ? 'longBreak' : 'shortBreak';
        const nextSecs = getPhaseDuration('pomodoro', nextPhase, customMinutes);

        setPhaseState(nextPhase);
        setDisplaySeconds(nextSecs);
        remainingMsRef.current = nextSecs * 1000;

        addToast(
          isLong ? 'Focus complete! Time for a long break.' : 'Focus complete! Take a short break.'
        );
        sendNotification(
          'Focus session complete',
          isLong ? 'Time for a well-earned long break.' : 'Take a short breather.'
        );

        if (settings.autoStartBreaks) {
          targetEndRef.current = Date.now() + nextSecs * 1000;
          setStatus('running');
        } else {
          targetEndRef.current = null;
          setStatus('idle');
        }
      } else {
        const nextSecs = getPhaseDuration('pomodoro', 'focus', customMinutes);
        setPhaseState('focus');
        setDisplaySeconds(nextSecs);
        remainingMsRef.current = nextSecs * 1000;

        addToast('Break finished! Ready to focus.');
        sendNotification('Break finished', 'Ready to start your next focus session.');

        if (settings.autoStartPomodoros) {
          targetEndRef.current = Date.now() + nextSecs * 1000;
          setStatus('running');
        } else {
          targetEndRef.current = null;
          setStatus('idle');
        }
      }
    } else if (mode === 'countdown') {
      const duration = getPhaseDuration('countdown', phase, customMinutes);
      logFocusSession({
        taskId: activeTaskId,
        mode: 'countdown',
        durationSeconds: duration,
        incrementPomodoro: false,
      });
      targetEndRef.current = null;
      setStatus('idle');
      setDisplaySeconds(duration);
      remainingMsRef.current = duration * 1000;
      addToast('Countdown finished & logged!');
      sendNotification('Timer complete', `Finished ${customMinutes} minute session.`);
    }
  }, [
    mode,
    phase,
    customMinutes,
    completedCycles,
    activeTaskId,
    settings,
    getPhaseDuration,
    logFocusSession,
    addToast,
    sendNotification,
  ]);

  // 250ms polling loop for drift-free timer
  useEffect(() => {
    if (status !== 'running') return;

    const interval = window.setInterval(() => {
      if (mode === 'stopwatch') {
        if (stopwatchStartRef.current !== null) {
          const elapsedMs = stopwatchAccumRef.current + (Date.now() - stopwatchStartRef.current);
          setDisplaySeconds(Math.floor(elapsedMs / 1000));
        }
      } else {
        if (targetEndRef.current !== null) {
          const remMs = Math.max(0, targetEndRef.current - Date.now());
          remainingMsRef.current = remMs;
          const remSecs = Math.ceil(remMs / 1000);
          setDisplaySeconds(remSecs);
          if (remMs <= 0) {
            window.clearInterval(interval);
            handleTimerComplete();
          }
        }
      }
    }, 250);

    return () => window.clearInterval(interval);
  }, [status, mode, handleTimerComplete]);

  // Sync document.title
  useEffect(() => {
    if (status === 'idle') {
      document.title = BASE_TITLE;
      return;
    }
    const label =
      mode === 'pomodoro'
        ? phase === 'focus'
          ? 'Focus'
          : phase === 'shortBreak'
            ? 'Short Break'
            : 'Long Break'
        : mode === 'countdown'
          ? 'Timer'
          : 'Stopwatch';
    document.title = `${formatTimerSeconds(displaySeconds)} • ${label} — Cadence`;
  }, [status, mode, phase, displaySeconds]);

  const start = useCallback(() => {
    if (mode === 'stopwatch') {
      stopwatchStartRef.current = Date.now();
    } else {
      const ms = remainingMsRef.current > 0 ? remainingMsRef.current : totalDurationSeconds * 1000;
      targetEndRef.current = Date.now() + ms;
    }
    setStatus('running');
  }, [mode, totalDurationSeconds]);

  const pause = useCallback(() => {
    if (status !== 'running') return;
    if (mode === 'stopwatch') {
      if (stopwatchStartRef.current !== null) {
        stopwatchAccumRef.current += Date.now() - stopwatchStartRef.current;
        stopwatchStartRef.current = null;
      }
    } else if (targetEndRef.current !== null) {
      remainingMsRef.current = Math.max(0, targetEndRef.current - Date.now());
      targetEndRef.current = null;
    }
    setStatus('paused');
  }, [status, mode]);

  const toggle = useCallback(() => {
    if (status === 'running') pause();
    else start();
  }, [status, start, pause]);

  const reset = useCallback(() => {
    targetEndRef.current = null;
    stopwatchStartRef.current = null;
    stopwatchAccumRef.current = 0;
    setStatus('idle');
    const nextSecs = getPhaseDuration(mode, phase, customMinutes);
    remainingMsRef.current = nextSecs * 1000;
    setDisplaySeconds(nextSecs);
  }, [mode, phase, customMinutes, getPhaseDuration]);

  const setMode = useCallback(
    (nextMode: TimerMode) => {
      targetEndRef.current = null;
      stopwatchStartRef.current = null;
      stopwatchAccumRef.current = 0;
      setStatus('idle');
      setModeState(nextMode);
      const nextSecs = getPhaseDuration(nextMode, phase, customMinutes);
      remainingMsRef.current = nextSecs * 1000;
      setDisplaySeconds(nextSecs);
    },
    [phase, customMinutes, getPhaseDuration]
  );

  const setPhase = useCallback(
    (nextPhase: PomodoroPhase) => {
      targetEndRef.current = null;
      setStatus('idle');
      setPhaseState(nextPhase);
      const nextSecs = getPhaseDuration('pomodoro', nextPhase, customMinutes);
      remainingMsRef.current = nextSecs * 1000;
      setDisplaySeconds(nextSecs);
    },
    [customMinutes, getPhaseDuration]
  );

  const setCustomMinutes = useCallback(
    (mins: number) => {
      const clamped = Math.max(1, Math.min(240, Math.round(mins)));
      setCustomMinutesState(clamped);
      updateSettings({ defaultCustomMinutes: clamped });
      if (mode === 'countdown') {
        targetEndRef.current = null;
        setStatus('idle');
        remainingMsRef.current = clamped * 60 * 1000;
        setDisplaySeconds(clamped * 60);
      }
    },
    [mode, updateSettings]
  );

  const skipPhase = useCallback(() => {
    if (mode !== 'pomodoro') return;
    targetEndRef.current = null;
    setStatus('idle');
    const nextPhase: PomodoroPhase = phase === 'focus' ? 'shortBreak' : 'focus';
    setPhaseState(nextPhase);
    const nextSecs = getPhaseDuration('pomodoro', nextPhase, customMinutes);
    remainingMsRef.current = nextSecs * 1000;
    setDisplaySeconds(nextSecs);
  }, [mode, phase, customMinutes, getPhaseDuration]);

  const saveStopwatchSession = useCallback(() => {
    if (mode !== 'stopwatch') return;
    const totalMs =
      stopwatchAccumRef.current +
      (status === 'running' && stopwatchStartRef.current !== null
        ? Date.now() - stopwatchStartRef.current
        : 0);
    const secs = Math.floor(totalMs / 1000);
    if (secs < 10) {
      addToast('Run the stopwatch for at least 10 seconds to log a session.');
      return;
    }
    logFocusSession({
      taskId: activeTaskId,
      mode: 'stopwatch',
      durationSeconds: secs,
      incrementPomodoro: false,
    });
    stopwatchStartRef.current = null;
    stopwatchAccumRef.current = 0;
    setStatus('idle');
    setDisplaySeconds(0);
    addToast(`Logged ${formatTimerSeconds(secs)} focus session!`);
  }, [mode, status, activeTaskId, logFocusSession, addToast]);

  const focusOnTask = useCallback(
    (taskId: string, autoStart = false) => {
      setActiveTaskId(taskId);
      setActiveView('focus');
      if (autoStart) {
        if (mode !== 'pomodoro') {
          setModeState('pomodoro');
        }
        setPhaseState('focus');
        const secs = getPhaseDuration('pomodoro', 'focus', customMinutes);
        remainingMsRef.current = secs * 1000;
        setDisplaySeconds(secs);
        targetEndRef.current = Date.now() + secs * 1000;
        setStatus('running');
      }
    },
    [mode, customMinutes, getPhaseDuration, setActiveView]
  );

  const setAmbientSound = useCallback((sound: AmbientSound) => {
    setAmbientSoundState(sound);
    ambientEngine.setSound(sound);
  }, []);

  const setAmbientVolume = useCallback((vol: number) => {
    setAmbientVolumeState(vol);
    ambientEngine.setVolume(vol);
  }, []);

  useEffect(() => {
    return () => {
      ambientEngine.stop();
    };
  }, []);

  const value: TimerContextValue = {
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
    ambientSound,
    setAmbientSound,
    ambientVolume,
    setAmbientVolume,
    isFullscreenFocus,
    setIsFullscreenFocus,
    start,
    pause,
    toggle,
    reset,
    skipPhase,
    saveStopwatchSession,
    focusOnTask,
  };

  return <TimerContext.Provider value={value}>{children}</TimerContext.Provider>;
}

export function useTimer() {
  const ctx = useContext(TimerContext);
  if (!ctx) throw new Error('useTimer must be used within TimerProvider');
  return ctx;
}
