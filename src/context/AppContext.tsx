import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type {
  AppSettings,
  CalendarEvent,
  FocusSession,
  Habit,
  NavView,
  PersistedState,
  Priority,
  Project,
  Recurrence,
  SortOption,
  Task,
  TaskTemplate,
  TimerMode,
  ToastMessage,
} from '../types';
import { addDays, getNextRecurrenceDate, getTodayStr } from '../utils/dates';
import {
  getDeviceId,
  pushWorkspace,
  signInWithEmail,
  signInWithGoogle,
  signOutCloud,
  signUpWithEmail,
  subscribeAuth,
  subscribeWorkspace,
} from '../utils/firebase';
import {
  createGoogleCalendarEvent,
  fetchGoogleCalendarEvents,
  generateDemoCalendarEvents,
  requestGoogleAccessToken,
  syncGoogleTasks,
} from '../utils/googleSync';
import { autoPlanTasks, parseNaturalTask } from '../utils/nlp';
import {
  createEmptyState,
  createStarterState,
  generateId,
  loadState,
  saveState,
} from '../utils/storage';

export interface NewTaskInput {
  title: string;
  notes?: string;
  priority?: Priority;
  dueDate?: string | null;
  projectId?: string | null;
  tags?: string[];
  estimatedPomodoros?: number;
  recurrence?: Recurrence;
  scheduledTime?: string | null;
  scheduledMinutes?: number;
  isMit?: boolean;
  subtasks?: { id: string; title: string; completed: boolean }[];
}

interface ProjectModalState {
  open: boolean;
  editingProject: Project | null;
}

interface AppContextValue {
  tasks: Task[];
  projects: Project[];
  sessions: FocusSession[];
  habits: Habit[];
  templates: TaskTemplate[];
  calendarEvents: CalendarEvent[];
  settings: AppSettings;
  resolvedTheme: 'light' | 'dark';
  activeView: NavView;
  setActiveView: (view: NavView) => void;
  selectedTaskId: string | null;
  setSelectedTaskId: (id: string | null) => void;
  searchQuery: string;
  setSearchQuery: (q: string) => void;
  filterPriority: Priority | 'all';
  setFilterPriority: (p: Priority | 'all') => void;
  sortBy: SortOption;
  setSortBy: (s: SortOption) => void;
  toasts: ToastMessage[];
  addToast: (message: string, actionLabel?: string, onAction?: () => void) => void;
  dismissToast: (id: string) => void;
  commandPaletteOpen: boolean;
  setCommandPaletteOpen: React.Dispatch<React.SetStateAction<boolean>>;
  settingsOpen: boolean;
  setSettingsOpen: React.Dispatch<React.SetStateAction<boolean>>;
  shortcutsOpen: boolean;
  setShortcutsOpen: React.Dispatch<React.SetStateAction<boolean>>;
  dailyReviewOpen: boolean;
  setDailyReviewOpen: React.Dispatch<React.SetStateAction<boolean>>;
  templatesOpen: boolean;
  setTemplatesOpen: React.Dispatch<React.SetStateAction<boolean>>;
  projectModal: ProjectModalState;
  openProjectModal: (project?: Project | null) => void;
  closeProjectModal: () => void;
  mobileSidebarOpen: boolean;
  setMobileSidebarOpen: React.Dispatch<React.SetStateAction<boolean>>;
  // Task actions
  addTask: (input: NewTaskInput) => Task;
  updateTask: (id: string, patch: Partial<Task>) => void;
  deleteTask: (id: string) => void;
  toggleTaskComplete: (id: string) => void;
  reorderTasks: (orderedIds: string[]) => void;
  addSubtask: (taskId: string, title: string) => void;
  toggleSubtask: (taskId: string, subtaskId: string) => void;
  deleteSubtask: (taskId: string, subtaskId: string) => void;
  logFocusSession: (params: {
    taskId: string | null;
    mode: TimerMode;
    durationSeconds: number;
    incrementPomodoro: boolean;
  }) => void;
  // Planner & MITs
  toggleMit: (taskId: string) => void;
  scheduleTask: (taskId: string, scheduledTime: string | null, scheduledMinutes?: number) => void;
  autoPlanToday: () => number;
  rolloverToTomorrow: () => number;
  // Habits
  addHabit: (title: string, color?: string) => void;
  toggleHabitToday: (habitId: string) => void;
  deleteHabit: (habitId: string) => void;
  // Templates
  addTemplate: (tpl: Omit<TaskTemplate, 'id'>) => void;
  deleteTemplate: (id: string) => void;
  applyTemplate: (id: string) => void;
  // Google Sync
  googleConnected: boolean;
  googleSyncing: boolean;
  connectGoogle: () => Promise<void>;
  disconnectGoogle: () => void;
  syncGoogleNow: () => Promise<void>;
  pushTaskToGoogleCalendar: (taskId: string) => Promise<void>;
  // Cloud Sync (Firebase)
  cloudUser: { uid: string; email: string | null } | null;
  cloudSyncStatus: 'offline' | 'syncing' | 'synced' | 'error';
  lastCloudSyncAt: number | null;
  cloudError: string | null;
  signInCloudEmail: (email: string, password: string) => Promise<void>;
  signUpCloudEmail: (email: string, password: string) => Promise<void>;
  signInCloudGoogle: () => Promise<void>;
  signOutCloudAccount: () => Promise<void>;
  forceCloudSync: () => Promise<void>;
  // Project actions
  addProject: (name: string, color: string) => Project;
  updateProject: (id: string, patch: Partial<Project>) => void;
  deleteProject: (id: string) => void;
  // Settings & backup
  updateSettings: (patch: Partial<AppSettings>) => void;
  toggleTheme: () => void;
  importState: (next: PersistedState) => void;
  loadSampleData: () => void;
  resetAllData: () => void;
  clearCompletedTasks: () => void;
  getFullState: () => PersistedState;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<PersistedState>(() => loadState());
  const [activeView, setActiveView] = useState<NavView>('today');
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterPriority, setFilterPriority] = useState<Priority | 'all'>('all');
  const [sortBy, setSortBy] = useState<SortOption>('manual');
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [commandPaletteOpen, setCommandPaletteOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [dailyReviewOpen, setDailyReviewOpen] = useState(false);
  const [templatesOpen, setTemplatesOpen] = useState(false);
  const [projectModal, setProjectModal] = useState<ProjectModalState>({
    open: false,
    editingProject: null,
  });
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [googleToken, setGoogleToken] = useState<string | null>(null);
  const [googleSyncing, setGoogleSyncing] = useState(false);
  const deepLinkHandledRef = useRef(false);

  // Firebase Cloud Sync state
  const [cloudUser, setCloudUser] = useState<{ uid: string; email: string | null } | null>(null);
  const [cloudSyncStatus, setCloudSyncStatus] = useState<
    'offline' | 'syncing' | 'synced' | 'error'
  >('offline');
  const [lastCloudSyncAt, setLastCloudSyncAt] = useState<number | null>(null);
  const [cloudError, setCloudError] = useState<string | null>(null);
  const skipNextCloudPushRef = useRef(false);
  const stateRef = useRef<PersistedState>(state);
  stateRef.current = state;

  const [systemDark, setSystemDark] = useState<boolean>(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(prefers-color-scheme: dark)').matches
      : false
  );

  // Persist to localStorage (+ IndexedDB mirror) on every state update
  useEffect(() => {
    saveState(state);
  }, [state]);

  // Subscribe to Firebase Auth
  useEffect(() => {
    const unsub = subscribeAuth((user) => {
      if (user) {
        setCloudUser({ uid: user.uid, email: user.email });
        setCloudError(null);
      } else {
        setCloudUser(null);
        setCloudSyncStatus('offline');
      }
    });
    return () => unsub();
  }, []);

  // Subscribe to Firestore workspace when signed in
  useEffect(() => {
    if (!cloudUser) return;
    setCloudSyncStatus('syncing');
    const localDeviceId = getDeviceId();

    const unsub = subscribeWorkspace(
      cloudUser.uid,
      (remote) => {
        if (!remote) {
          // First time signing in on any device: upload current local state
          void pushWorkspace(cloudUser.uid, stateRef.current)
            .then(() => {
              setCloudSyncStatus('synced');
              setLastCloudSyncAt(Date.now());
              setCloudError(null);
            })
            .catch((err) => {
              setCloudSyncStatus('error');
              setCloudError(err instanceof Error ? err.message : 'Cloud upload failed');
            });
          return;
        }

        if (remote.deviceId !== localDeviceId) {
          skipNextCloudPushRef.current = true;
          setState({
            version: 1,
            tasks: remote.tasks,
            projects: remote.projects,
            sessions: remote.sessions,
            habits: remote.habits,
            templates: remote.templates,
            calendarEvents: remote.calendarEvents,
            settings: remote.settings,
          });
        }
        setCloudSyncStatus('synced');
        setLastCloudSyncAt(remote.updatedAt || Date.now());
        setCloudError(null);
      },
      (err) => {
        setCloudSyncStatus('error');
        setCloudError(err.message);
      }
    );

    return () => unsub();
  }, [cloudUser]);

  // Debounced push to Firestore on local state changes
  useEffect(() => {
    if (!cloudUser) return;
    if (skipNextCloudPushRef.current) {
      skipNextCloudPushRef.current = false;
      return;
    }

    setCloudSyncStatus('syncing');
    const timer = window.setTimeout(() => {
      void pushWorkspace(cloudUser.uid, state)
        .then(() => {
          setCloudSyncStatus('synced');
          setLastCloudSyncAt(Date.now());
          setCloudError(null);
        })
        .catch((err) => {
          setCloudSyncStatus('error');
          setCloudError(err instanceof Error ? err.message : 'Sync failed');
        });
    }, 450);

    return () => window.clearTimeout(timer);
  }, [state, cloudUser]);

  // Listen to OS theme preference
  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const handler = (e: MediaQueryListEvent) => setSystemDark(e.matches);
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, []);

  const resolvedTheme: 'light' | 'dark' = useMemo(() => {
    if (state.settings.theme === 'system') {
      return systemDark ? 'dark' : 'light';
    }
    return state.settings.theme;
  }, [state.settings.theme, systemDark]);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', resolvedTheme === 'dark');
  }, [resolvedTheme]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const addToast = useCallback(
    (message: string, actionLabel?: string, onAction?: () => void) => {
      const id = generateId();
      setToasts((prev) => [...prev.slice(-3), { id, message, actionLabel, onAction }]);
      window.setTimeout(() => {
        dismissToast(id);
      }, 4500);
    },
    [dismissToast]
  );

  const addTask = useCallback((input: NewTaskInput): Task => {
    const newTask: Task = {
      id: generateId(),
      title: input.title.trim(),
      notes: input.notes ?? '',
      completed: false,
      completedAt: null,
      priority: input.priority ?? 'none',
      dueDate: input.dueDate ?? null,
      projectId: input.projectId ?? null,
      tags: input.tags ?? [],
      subtasks: input.subtasks ?? [],
      estimatedPomodoros: input.estimatedPomodoros ?? 1,
      completedPomodoros: 0,
      focusSeconds: 0,
      recurrence: input.recurrence ?? 'none',
      order: -Date.now(),
      createdAt: Date.now(),
      scheduledTime: input.scheduledTime ?? null,
      scheduledMinutes: input.scheduledMinutes,
      isMit: input.isMit ?? false,
    };

    setState((prev) => ({
      ...prev,
      tasks: [newTask, ...prev.tasks],
    }));
    return newTask;
  }, []);

  // Handle URL deep links (?quickadd=... or ?view=focus|planner)
  useEffect(() => {
    if (deepLinkHandledRef.current) return;
    deepLinkHandledRef.current = true;
    const params = new URLSearchParams(window.location.search);
    const quick = params.get('quickadd');
    const view = params.get('view');

    if (quick && quick.trim()) {
      const parsed = parseNaturalTask(quick, state.projects);
      addTask({
        title: parsed.title,
        dueDate: parsed.dueDate ?? getTodayStr(),
        scheduledTime: parsed.scheduledTime,
        priority: parsed.priority,
        estimatedPomodoros: parsed.estimatedPomodoros ?? 1,
        recurrence: parsed.recurrence,
        projectId: parsed.projectId,
        tags: parsed.tags,
      });
      addToast(`Captured: "${parsed.title}"`);
    }
    if (view === 'focus' || view === 'planner' || view === 'insights') {
      setActiveView(view);
    }
    if (quick !== null || view !== null) {
      window.history.replaceState({}, '', window.location.pathname);
    }
  }, [addTask, addToast, state.projects]);

  const updateTask = useCallback((id: string, patch: Partial<Task>) => {
    setState((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) => (t.id === id ? { ...t, ...patch } : t)),
    }));
  }, []);

  const deleteTask = useCallback(
    (id: string) => {
      let deletedTask: Task | undefined;
      setState((prev) => {
        deletedTask = prev.tasks.find((t) => t.id === id);
        return {
          ...prev,
          tasks: prev.tasks.filter((t) => t.id !== id),
        };
      });
      setSelectedTaskId((curr) => (curr === id ? null : curr));

      if (deletedTask) {
        const snapshot = deletedTask;
        addToast(`Deleted "${snapshot.title}"`, 'Undo', () => {
          setState((prev) => ({
            ...prev,
            tasks: [snapshot, ...prev.tasks],
          }));
        });
      }
    },
    [addToast]
  );

  const toggleTaskComplete = useCallback(
    (id: string) => {
      const target = state.tasks.find((t) => t.id === id);
      if (!target) return;

      const nowCompleted = !target.completed;
      const now = Date.now();
      let spawnedId: string | null = null;

      setState((prev) => {
        const updatedTasks = prev.tasks.map((t) =>
          t.id === id
            ? {
                ...t,
                completed: nowCompleted,
                completedAt: nowCompleted ? now : null,
              }
            : t
        );

        if (nowCompleted && target.recurrence !== 'none') {
          const nextDate = getNextRecurrenceDate(target.dueDate, target.recurrence);
          spawnedId = generateId();
          const nextTask: Task = {
            ...target,
            id: spawnedId,
            completed: false,
            completedAt: null,
            dueDate: nextDate,
            completedPomodoros: 0,
            focusSeconds: 0,
            isMit: false,
            subtasks: target.subtasks.map((s) => ({
              ...s,
              id: generateId(),
              completed: false,
            })),
            order: -now,
            createdAt: now,
          };
          return { ...prev, tasks: [nextTask, ...updatedTasks] };
        }

        return { ...prev, tasks: updatedTasks };
      });

      if (nowCompleted) {
        const label =
          target.recurrence !== 'none'
            ? 'Completed! Next occurrence scheduled.'
            : 'Task completed';
        addToast(label, 'Undo', () => {
          setState((prev) => ({
            ...prev,
            tasks: prev.tasks
              .filter((t) => (spawnedId ? t.id !== spawnedId : true))
              .map((t) =>
                t.id === id ? { ...t, completed: false, completedAt: null } : t
              ),
          }));
        });
      }
    },
    [state.tasks, addToast]
  );

  const reorderTasks = useCallback((orderedIds: string[]) => {
    setState((prev) => {
      const orderMap = new Map<string, number>();
      orderedIds.forEach((id, idx) => orderMap.set(id, idx));
      const baseOffset = orderedIds.length;
      return {
        ...prev,
        tasks: prev.tasks.map((t) => {
          const newIdx = orderMap.get(t.id);
          if (newIdx !== undefined) {
            return { ...t, order: newIdx };
          }
          return { ...t, order: t.order + baseOffset };
        }),
      };
    });
  }, []);

  const addSubtask = useCallback((taskId: string, title: string) => {
    const trimmed = title.trim();
    if (!trimmed) return;
    setState((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) =>
        t.id === taskId
          ? {
              ...t,
              subtasks: [
                ...t.subtasks,
                { id: generateId(), title: trimmed, completed: false },
              ],
            }
          : t
      ),
    }));
  }, []);

  const toggleSubtask = useCallback((taskId: string, subtaskId: string) => {
    setState((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) =>
        t.id === taskId
          ? {
              ...t,
              subtasks: t.subtasks.map((s) =>
                s.id === subtaskId ? { ...s, completed: !s.completed } : s
              ),
            }
          : t
      ),
    }));
  }, []);

  const deleteSubtask = useCallback((taskId: string, subtaskId: string) => {
    setState((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) =>
        t.id === taskId
          ? {
              ...t,
              subtasks: t.subtasks.filter((s) => s.id !== subtaskId),
            }
          : t
      ),
    }));
  }, []);

  const logFocusSession = useCallback(
    ({
      taskId,
      mode,
      durationSeconds,
      incrementPomodoro,
    }: {
      taskId: string | null;
      mode: TimerMode;
      durationSeconds: number;
      incrementPomodoro: boolean;
    }) => {
      if (durationSeconds < 10) return;
      setState((prev) => {
        const task = taskId ? prev.tasks.find((t) => t.id === taskId) : undefined;
        const session: FocusSession = {
          id: generateId(),
          taskId,
          projectId: task?.projectId ?? null,
          mode,
          durationSeconds,
          completedAt: Date.now(),
        };

        const tasks = taskId
          ? prev.tasks.map((t) =>
              t.id === taskId
                ? {
                    ...t,
                    focusSeconds: t.focusSeconds + durationSeconds,
                    completedPomodoros:
                      t.completedPomodoros + (incrementPomodoro ? 1 : 0),
                  }
                : t
            )
          : prev.tasks;

        return {
          ...prev,
          tasks,
          sessions: [session, ...prev.sessions],
        };
      });
    },
    []
  );

  // Planner & MITs
  const toggleMit = useCallback(
    (taskId: string) => {
      const target = state.tasks.find((t) => t.id === taskId);
      if (!target) return;
      if (!target.isMit) {
        const currentMitCount = state.tasks.filter((t) => !t.completed && t.isMit).length;
        if (currentMitCount >= 3) {
          addToast('Top 3 Focus already has 3 tasks. Unpin one first.');
          return;
        }
      }
      setState((prev) => ({
        ...prev,
        tasks: prev.tasks.map((t) =>
          t.id === taskId
            ? {
                ...t,
                isMit: !t.isMit,
                dueDate: !t.isMit && !t.dueDate ? getTodayStr() : t.dueDate,
              }
            : t
        ),
      }));
    },
    [state.tasks, addToast]
  );

  const scheduleTask = useCallback(
    (taskId: string, scheduledTime: string | null, scheduledMinutes?: number) => {
      setState((prev) => ({
        ...prev,
        tasks: prev.tasks.map((t) =>
          t.id === taskId
            ? {
                ...t,
                dueDate: scheduledTime && !t.dueDate ? getTodayStr() : t.dueDate,
                scheduledTime,
                scheduledMinutes: scheduledMinutes ?? t.scheduledMinutes,
              }
            : t
        ),
      }));
    },
    []
  );

  const effectiveCalendarEvents = useMemo(() => {
    if (state.settings.googleSync.useDemoCalendar) {
      const demo = generateDemoCalendarEvents(getTodayStr());
      const nonDemo = state.calendarEvents.filter((e) => e.source !== 'demo');
      return [...nonDemo, ...demo];
    }
    return state.calendarEvents.filter((e) => e.source !== 'demo');
  }, [state.calendarEvents, state.settings.googleSync.useDemoCalendar]);

  const autoPlanToday = useCallback(() => {
    const today = getTodayStr();
    const assignments = autoPlanTasks(state.tasks, effectiveCalendarEvents, today);
    if (assignments.length === 0) {
      addToast('No unscheduled Today tasks to place');
      return 0;
    }
    const assignMap = new Map(assignments.map((a) => [a.id, a]));
    setState((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) => {
        const a = assignMap.get(t.id);
        if (!a) return t;
        return {
          ...t,
          dueDate: t.dueDate ?? today,
          scheduledTime: a.scheduledTime,
          scheduledMinutes: a.scheduledMinutes,
        };
      }),
    }));
    addToast(`Scheduled ${assignments.length} task${assignments.length > 1 ? 's' : ''} into open slots`);
    return assignments.length;
  }, [state.tasks, effectiveCalendarEvents, addToast]);

  const rolloverToTomorrow = useCallback(() => {
    const today = getTodayStr();
    const tomorrow = addDays(today, 1);
    let count = 0;
    setState((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) => {
        if (!t.completed && t.dueDate && t.dueDate <= today) {
          count += 1;
          return { ...t, dueDate: tomorrow, scheduledTime: null, isMit: false };
        }
        return t;
      }),
    }));
    addToast(`Rolled over ${count} task${count === 1 ? '' : 's'} to tomorrow`);
    return count;
  }, [addToast]);

  // Habits
  const addHabit = useCallback((title: string, color = '#0D9488') => {
    const trimmed = title.trim();
    if (!trimmed) return;
    setState((prev) => ({
      ...prev,
      habits: [
        ...prev.habits,
        { id: generateId(), title: trimmed, color, completedDates: [] },
      ],
    }));
  }, []);

  const toggleHabitToday = useCallback((habitId: string) => {
    const today = getTodayStr();
    setState((prev) => ({
      ...prev,
      habits: prev.habits.map((h) => {
        if (h.id !== habitId) return h;
        const exists = h.completedDates.includes(today);
        return {
          ...h,
          completedDates: exists
            ? h.completedDates.filter((d) => d !== today)
            : [...h.completedDates, today],
        };
      }),
    }));
  }, []);

  const deleteHabit = useCallback((habitId: string) => {
    setState((prev) => ({
      ...prev,
      habits: prev.habits.filter((h) => h.id !== habitId),
    }));
  }, []);

  // Templates
  const addTemplate = useCallback((tpl: Omit<TaskTemplate, 'id'>) => {
    setState((prev) => ({
      ...prev,
      templates: [{ ...tpl, id: generateId() }, ...prev.templates],
    }));
  }, []);

  const deleteTemplate = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      templates: prev.templates.filter((t) => t.id !== id),
    }));
  }, []);

  const applyTemplate = useCallback(
    (id: string) => {
      const tpl = state.templates.find((t) => t.id === id);
      if (!tpl) return;
      addTask({
        title: tpl.title,
        notes: tpl.notes,
        priority: tpl.priority,
        dueDate: getTodayStr(),
        estimatedPomodoros: tpl.estimatedPomodoros,
        tags: tpl.tags,
        subtasks: tpl.subtasks.map((st) => ({
          id: generateId(),
          title: st,
          completed: false,
        })),
      });
      addToast(`Created "${tpl.title}" from template`);
    },
    [state.templates, addTask, addToast]
  );

  // Google Sync
  const runSyncWithToken = useCallback(
    async (token: string) => {
      setGoogleSyncing(true);
      try {
        let nextEvents = state.calendarEvents.filter((e) => e.source !== 'google');
        let nextTasks = state.tasks;

        if (state.settings.googleSync.syncCalendar) {
          const fetched = await fetchGoogleCalendarEvents(token);
          nextEvents = [...nextEvents, ...fetched];
        }
        if (state.settings.googleSync.syncTasks) {
          nextTasks = await syncGoogleTasks(token, state.tasks);
        }

        setState((prev) => ({
          ...prev,
          tasks: nextTasks,
          calendarEvents: nextEvents,
          settings: {
            ...prev.settings,
            googleSync: {
              ...prev.settings.googleSync,
              lastSyncedAt: Date.now(),
            },
          },
        }));
        addToast('Google Calendar & Tasks synced');
      } catch (err) {
        addToast(err instanceof Error ? err.message : 'Google sync failed');
      } finally {
        setGoogleSyncing(false);
      }
    },
    [state.calendarEvents, state.tasks, state.settings.googleSync, addToast]
  );

  const connectGoogle = useCallback(async () => {
    const clientId = state.settings.googleSync.clientId.trim();
    if (!clientId) {
      addToast('Add your Google OAuth Client ID in Settings first');
      setSettingsOpen(true);
      return;
    }
    try {
      const token = await requestGoogleAccessToken(clientId);
      setGoogleToken(token);
      await runSyncWithToken(token);
    } catch (err) {
      addToast(err instanceof Error ? err.message : 'Google sign-in failed');
    }
  }, [state.settings.googleSync.clientId, addToast, runSyncWithToken]);

  const disconnectGoogle = useCallback(() => {
    setGoogleToken(null);
    setState((prev) => ({
      ...prev,
      calendarEvents: prev.calendarEvents.filter((e) => e.source !== 'google'),
    }));
    addToast('Disconnected Google account');
  }, [addToast]);

  const syncGoogleNow = useCallback(async () => {
    if (!googleToken) {
      await connectGoogle();
      return;
    }
    await runSyncWithToken(googleToken);
  }, [googleToken, connectGoogle, runSyncWithToken]);

  const pushTaskToGoogleCalendar = useCallback(
    async (taskId: string) => {
      const task = state.tasks.find((t) => t.id === taskId);
      if (!task || !task.scheduledTime) return;
      if (!googleToken) {
        addToast('Connect Google Account in Settings to push events');
        return;
      }
      const eventId = await createGoogleCalendarEvent(googleToken, task);
      if (eventId) {
        updateTask(taskId, { googleEventId: eventId });
        addToast('Added to Google Calendar');
      } else {
        addToast('Could not push event to Google Calendar');
      }
    },
    [state.tasks, googleToken, updateTask, addToast]
  );

  // Projects
  const addProject = useCallback((name: string, color: string): Project => {
    const proj: Project = {
      id: `proj-${generateId()}`,
      name: name.trim(),
      color,
    };
    setState((prev) => ({
      ...prev,
      projects: [...prev.projects, proj],
    }));
    return proj;
  }, []);

  const updateProject = useCallback((id: string, patch: Partial<Project>) => {
    setState((prev) => ({
      ...prev,
      projects: prev.projects.map((p) => (p.id === id ? { ...p, ...patch } : p)),
    }));
  }, []);

  const deleteProject = useCallback(
    (id: string) => {
      setState((prev) => ({
        ...prev,
        projects: prev.projects.filter((p) => p.id !== id),
        tasks: prev.tasks.map((t) =>
          t.projectId === id ? { ...t, projectId: null } : t
        ),
      }));
      setActiveView((curr) => (curr === id ? 'today' : curr));
      addToast('Project deleted. Tasks moved to Inbox.');
    },
    [addToast]
  );

  const updateSettings = useCallback((patch: Partial<AppSettings>) => {
    setState((prev) => ({
      ...prev,
      settings: { ...prev.settings, ...patch },
    }));
  }, []);

  const toggleTheme = useCallback(() => {
    const nextTheme = resolvedTheme === 'dark' ? 'light' : 'dark';
    updateSettings({ theme: nextTheme });
  }, [resolvedTheme, updateSettings]);

  const importState = useCallback(
    (next: PersistedState) => {
      setState(next);
      setSelectedTaskId(null);
      addToast('Workspace backup imported');
    },
    [addToast]
  );

  const loadSampleData = useCallback(() => {
    setState(createStarterState());
    setSelectedTaskId(null);
    addToast('Sample tasks & history loaded');
  }, [addToast]);

  const resetAllData = useCallback(() => {
    setState(createEmptyState());
    setSelectedTaskId(null);
    addToast('All workspace data cleared');
  }, [addToast]);

  const clearCompletedTasks = useCallback(() => {
    setState((prev) => ({
      ...prev,
      tasks: prev.tasks.filter((t) => !t.completed),
    }));
    addToast('Completed tasks cleared');
  }, [addToast]);

  const getFullState = useCallback(() => state, [state]);

  const openProjectModal = useCallback((project: Project | null = null) => {
    setProjectModal({ open: true, editingProject: project });
  }, []);

  const closeProjectModal = useCallback(() => {
    setProjectModal({ open: false, editingProject: null });
  }, []);

  // Cloud Sync (Firebase Auth + Firestore)
  const formatAuthError = (err: unknown, fallback: string) => {
    const raw = err instanceof Error ? err.message : fallback;
    if (raw.includes('auth/unauthorized-domain')) {
      return 'Add this domain in Firebase Console → Authentication → Settings → Authorized domains, or sign in with Email & Password above.';
    }
    if (raw.includes('auth/invalid-credential') || raw.includes('auth/wrong-password')) {
      return 'Invalid email or password.';
    }
    if (raw.includes('auth/email-already-in-use')) {
      return 'Account already exists — switch to Sign In.';
    }
    return raw;
  };

  const signInCloudEmail = useCallback(
    async (email: string, password: string) => {
      setCloudError(null);
      try {
        await signInWithEmail(email, password);
        addToast('Signed in to Cloud Sync');
      } catch (err) {
        const msg = formatAuthError(err, 'Sign-in failed');
        setCloudError(msg);
        throw err;
      }
    },
    [addToast]
  );

  const signUpCloudEmail = useCallback(
    async (email: string, password: string) => {
      setCloudError(null);
      try {
        await signUpWithEmail(email, password);
        addToast('Cloud account created & synced');
      } catch (err) {
        const msg = formatAuthError(err, 'Sign-up failed');
        setCloudError(msg);
        throw err;
      }
    },
    [addToast]
  );

  const signInCloudGoogle = useCallback(async () => {
    setCloudError(null);
    try {
      await signInWithGoogle();
      addToast('Signed in with Google');
    } catch (err) {
      const msg = formatAuthError(err, 'Google sign-in failed');
      setCloudError(msg);
    }
  }, [addToast]);

  const signOutCloudAccount = useCallback(async () => {
    await signOutCloud();
    addToast('Signed out of Cloud Sync');
  }, [addToast]);

  const forceCloudSync = useCallback(async () => {
    if (!cloudUser) return;
    setCloudSyncStatus('syncing');
    try {
      await pushWorkspace(cloudUser.uid, stateRef.current);
      setCloudSyncStatus('synced');
      setLastCloudSyncAt(Date.now());
      setCloudError(null);
      addToast('Cloud workspace synced');
    } catch (err) {
      setCloudSyncStatus('error');
      setCloudError(err instanceof Error ? err.message : 'Sync failed');
    }
  }, [cloudUser, addToast]);

  const value: AppContextValue = {
    tasks: state.tasks,
    projects: state.projects,
    sessions: state.sessions,
    habits: state.habits,
    templates: state.templates,
    calendarEvents: effectiveCalendarEvents,
    settings: state.settings,
    resolvedTheme,
    activeView,
    setActiveView,
    selectedTaskId,
    setSelectedTaskId,
    searchQuery,
    setSearchQuery,
    filterPriority,
    setFilterPriority,
    sortBy,
    setSortBy,
    toasts,
    addToast,
    dismissToast,
    commandPaletteOpen,
    setCommandPaletteOpen,
    settingsOpen,
    setSettingsOpen,
    shortcutsOpen,
    setShortcutsOpen,
    dailyReviewOpen,
    setDailyReviewOpen,
    templatesOpen,
    setTemplatesOpen,
    projectModal,
    openProjectModal,
    closeProjectModal,
    mobileSidebarOpen,
    setMobileSidebarOpen,
    addTask,
    updateTask,
    deleteTask,
    toggleTaskComplete,
    reorderTasks,
    addSubtask,
    toggleSubtask,
    deleteSubtask,
    logFocusSession,
    toggleMit,
    scheduleTask,
    autoPlanToday,
    rolloverToTomorrow,
    addHabit,
    toggleHabitToday,
    deleteHabit,
    addTemplate,
    deleteTemplate,
    applyTemplate,
    googleConnected: Boolean(googleToken),
    googleSyncing,
    connectGoogle,
    disconnectGoogle,
    syncGoogleNow,
    pushTaskToGoogleCalendar,
    cloudUser,
    cloudSyncStatus,
    lastCloudSyncAt,
    cloudError,
    signInCloudEmail,
    signUpCloudEmail,
    signInCloudGoogle,
    signOutCloudAccount,
    forceCloudSync,
    addProject,
    updateProject,
    deleteProject,
    updateSettings,
    toggleTheme,
    importState,
    loadSampleData,
    resetAllData,
    clearCompletedTasks,
    getFullState,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used within AppProvider');
  return ctx;
}
