import type {
  AppSettings,
  CalendarEvent,
  FocusSession,
  Habit,
  PersistedState,
  Project,
  Task,
  TaskTemplate,
} from '../types';
import { addDays, getTodayStr, parseLocalDate } from './dates';
import { mirrorStateToIdb } from './idb';

export const STORAGE_KEY = 'cadence_state_v1';

export const DEFAULT_SETTINGS: AppSettings = {
  theme: 'system',
  pomodoroMinutes: 25,
  shortBreakMinutes: 5,
  longBreakMinutes: 15,
  longBreakInterval: 4,
  autoStartBreaks: false,
  autoStartPomodoros: false,
  chimeSound: 'bell',
  notificationsEnabled: false,
  defaultCustomMinutes: 15,
  googleSync: {
    clientId: '',
    syncCalendar: true,
    syncTasks: true,
    useDemoCalendar: false,
    lastSyncedAt: null,
  },
};

export function createDefaultHabits(): Habit[] {
  const today = getTodayStr();
  return [
    {
      id: 'hab-1',
      title: 'Deep work block (no notifications)',
      color: '#0D9488',
      completedDates: [addDays(today, -2), addDays(today, -1)],
    },
    {
      id: 'hab-2',
      title: '20m reading or learning',
      color: '#6366F1',
      completedDates: [addDays(today, -1)],
    },
    {
      id: 'hab-3',
      title: 'Inbox zero & evening review',
      color: '#EA580C',
      completedDates: [],
    },
  ];
}

export function createDefaultTemplates(): TaskTemplate[] {
  return [
    {
      id: 'tpl-weekly-review',
      name: 'Weekly Review',
      title: 'Weekly Review & Next Week Plan',
      notes: 'Clear loose ends, review calendar, and pick top 3 goals.',
      priority: 'high',
      estimatedPomodoros: 2,
      subtasks: [
        'Process Inbox to zero',
        'Review upcoming 7 days of calendar events',
        'Archive completed tasks & celebrate wins',
        'Pick Top 3 priorities for next week',
      ],
      tags: ['review', 'planning'],
    },
    {
      id: 'tpl-deep-sprint',
      name: 'Deep Work Sprint',
      title: 'Focused Build Sprint',
      notes: 'Silence Slack/email and ship one clear deliverable.',
      priority: 'urgent',
      estimatedPomodoros: 3,
      subtasks: [
        'Define exact definition of done',
        'Run 2x Pomodoro blocks uninterrupted',
        'Verify & document result',
      ],
      tags: ['deep-work'],
    },
    {
      id: 'tpl-trip-packing',
      name: 'Travel Checklist',
      title: 'Pack for Upcoming Trip',
      notes: 'Double-check documents and chargers before zipping bag.',
      priority: 'medium',
      estimatedPomodoros: 1,
      subtasks: [
        'Passport / ID & boarding pass',
        'Laptop, phone, watch & power bank chargers',
        'Toiletries & medication',
        'Outfits & weather layer',
      ],
      tags: ['travel'],
    },
  ];
}

export function generateId(): string {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 9)}`;
}

export function createStarterState(): PersistedState {
  const today = getTodayStr();
  const now = Date.now();

  const projects: Project[] = [
    { id: 'proj-work', name: 'Work', color: '#0D9488' },
    { id: 'proj-personal', name: 'Personal', color: '#EA580C' },
    { id: 'proj-learning', name: 'Learning', color: '#6366F1' },
  ];

  const tasks: Task[] = [
    {
      id: 'task-1',
      title: 'Review quarterly product roadmap & key milestones',
      notes: 'Focus on Q1 deliverables and align engineering capacity.',
      completed: false,
      completedAt: null,
      priority: 'high',
      dueDate: today,
      projectId: 'proj-work',
      tags: ['planning', 'strategy'],
      subtasks: [
        { id: 'sub-1', title: 'Audit open engineering blockers', completed: true },
        { id: 'sub-2', title: 'Draft milestone timeline for design', completed: false },
        { id: 'sub-3', title: 'Send summary notes to team', completed: false },
      ],
      estimatedPomodoros: 2,
      completedPomodoros: 1,
      focusSeconds: 1500,
      recurrence: 'none',
      order: 0,
      createdAt: now - 86400000 * 2,
      isMit: true,
      scheduledTime: '09:00',
      scheduledMinutes: 60,
    },
    {
      id: 'task-2',
      title: 'Deep work: Ship offline sync & keyboard shortcuts',
      notes: 'Test Command Palette (⌘K) and verify all localStorage persistence.',
      completed: false,
      completedAt: null,
      priority: 'urgent',
      dueDate: today,
      projectId: 'proj-work',
      tags: ['engineering'],
      subtasks: [
        { id: 'sub-4', title: 'Verify keyboard navigation & focus rings', completed: false },
        { id: 'sub-5', title: 'Export JSON backup test', completed: false },
      ],
      estimatedPomodoros: 3,
      completedPomodoros: 0,
      focusSeconds: 0,
      recurrence: 'none',
      order: 1,
      createdAt: now - 86400000,
      isMit: true,
      scheduledTime: '11:00',
      scheduledMinutes: 90,
    },
    {
      id: 'task-3',
      title: 'Read 25 pages of Designing Data-Intensive Applications',
      notes: 'Chapter 5: Replication & consistency trade-offs.',
      completed: false,
      completedAt: null,
      priority: 'medium',
      dueDate: today,
      projectId: 'proj-learning',
      tags: ['reading'],
      subtasks: [],
      estimatedPomodoros: 1,
      completedPomodoros: 0,
      focusSeconds: 0,
      recurrence: 'daily',
      order: 2,
      createdAt: now - 3600000 * 12,
    },
    {
      id: 'task-4',
      title: 'Grocery run & weekly meal prep',
      notes: 'Olive oil, salmon, greens, espresso beans, sparkling water.',
      completed: false,
      completedAt: null,
      priority: 'low',
      dueDate: addDays(today, 1),
      projectId: 'proj-personal',
      tags: ['errands'],
      subtasks: [],
      estimatedPomodoros: 1,
      completedPomodoros: 0,
      focusSeconds: 0,
      recurrence: 'weekly',
      order: 3,
      createdAt: now - 3600000 * 8,
    },
    {
      id: 'task-5',
      title: 'Organize desktop notes & archive old folders',
      notes: '',
      completed: false,
      completedAt: null,
      priority: 'none',
      dueDate: null,
      projectId: null,
      tags: ['tidy'],
      subtasks: [],
      estimatedPomodoros: 1,
      completedPomodoros: 0,
      focusSeconds: 0,
      recurrence: 'none',
      order: 4,
      createdAt: now - 3600000 * 4,
    },
  ];

  const sessions: FocusSession[] = [
    {
      id: 'sess-1',
      taskId: 'task-1',
      projectId: 'proj-work',
      mode: 'pomodoro',
      durationSeconds: 1500,
      completedAt: parseLocalDate(addDays(today, -4)).getTime() + 3600000 * 10,
    },
    {
      id: 'sess-2',
      taskId: 'task-3',
      projectId: 'proj-learning',
      mode: 'pomodoro',
      durationSeconds: 1500,
      completedAt: parseLocalDate(addDays(today, -3)).getTime() + 3600000 * 15,
    },
    {
      id: 'sess-3',
      taskId: 'task-1',
      projectId: 'proj-work',
      mode: 'pomodoro',
      durationSeconds: 1500,
      completedAt: parseLocalDate(addDays(today, -2)).getTime() + 3600000 * 11,
    },
    {
      id: 'sess-4',
      taskId: 'task-2',
      projectId: 'proj-work',
      mode: 'countdown',
      durationSeconds: 1800,
      completedAt: parseLocalDate(addDays(today, -1)).getTime() + 3600000 * 14,
    },
    {
      id: 'sess-5',
      taskId: 'task-1',
      projectId: 'proj-work',
      mode: 'pomodoro',
      durationSeconds: 1500,
      completedAt: now - 3600000 * 2,
    },
  ];

  const calendarEvents: CalendarEvent[] = [];

  return {
    version: 1,
    tasks,
    projects,
    sessions,
    habits: createDefaultHabits(),
    templates: createDefaultTemplates(),
    calendarEvents,
    settings: { ...DEFAULT_SETTINGS },
  };
}

export function createEmptyState(): PersistedState {
  return {
    version: 1,
    tasks: [],
    projects: [],
    sessions: [],
    habits: [],
    templates: createDefaultTemplates(),
    calendarEvents: [],
    settings: { ...DEFAULT_SETTINGS },
  };
}

export function loadState(): PersistedState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const starter = createStarterState();
      saveState(starter);
      return starter;
    }
    const parsed = JSON.parse(raw) as Partial<PersistedState>;
    const mergedSettings: AppSettings = {
      ...DEFAULT_SETTINGS,
      ...(parsed.settings ?? {}),
      googleSync: {
        ...DEFAULT_SETTINGS.googleSync,
        ...(parsed.settings?.googleSync ?? {}),
      },
    };
    return {
      version: 1,
      tasks: Array.isArray(parsed.tasks) ? parsed.tasks : [],
      projects: Array.isArray(parsed.projects) ? parsed.projects : [],
      sessions: Array.isArray(parsed.sessions) ? parsed.sessions : [],
      habits: Array.isArray(parsed.habits) ? parsed.habits : createDefaultHabits(),
      templates: Array.isArray(parsed.templates) ? parsed.templates : createDefaultTemplates(),
      calendarEvents: Array.isArray(parsed.calendarEvents) ? parsed.calendarEvents : [],
      settings: mergedSettings,
    };
  } catch {
    return createStarterState();
  }
}

export function saveState(state: PersistedState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    void mirrorStateToIdb(state);
  } catch {
    // Ignore quota errors gracefully
  }
}

export function exportStateJson(state: PersistedState): string {
  return JSON.stringify(state, null, 2);
}

export function parseImportJson(jsonText: string): PersistedState | null {
  try {
    const parsed = JSON.parse(jsonText) as Partial<PersistedState>;
    if (!parsed || typeof parsed !== 'object') return null;
    if (!Array.isArray(parsed.tasks) || !Array.isArray(parsed.projects)) return null;
    return {
      version: 1,
      tasks: parsed.tasks,
      projects: parsed.projects,
      sessions: Array.isArray(parsed.sessions) ? parsed.sessions : [],
      habits: Array.isArray(parsed.habits) ? parsed.habits : [],
      templates: Array.isArray(parsed.templates) ? parsed.templates : createDefaultTemplates(),
      calendarEvents: Array.isArray(parsed.calendarEvents) ? parsed.calendarEvents : [],
      settings: {
        ...DEFAULT_SETTINGS,
        ...(parsed.settings ?? {}),
        googleSync: {
          ...DEFAULT_SETTINGS.googleSync,
          ...(parsed.settings?.googleSync ?? {}),
        },
      },
    };
  } catch {
    return null;
  }
}
