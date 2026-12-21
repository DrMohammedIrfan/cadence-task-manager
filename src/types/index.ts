export type Priority = 'none' | 'low' | 'medium' | 'high' | 'urgent';

export type Recurrence = 'none' | 'daily' | 'weekdays' | 'weekly';

export interface Subtask {
  id: string;
  title: string;
  completed: boolean;
}

export interface Task {
  id: string;
  title: string;
  notes: string;
  completed: boolean;
  completedAt: number | null;
  priority: Priority;
  dueDate: string | null; // YYYY-MM-DD local date
  projectId: string | null;
  tags: string[];
  subtasks: Subtask[];
  estimatedPomodoros: number;
  completedPomodoros: number;
  focusSeconds: number;
  recurrence: Recurrence;
  order: number;
  createdAt: number;
  scheduledTime?: string | null; // HH:MM (24h) for Day Planner time-blocking
  scheduledMinutes?: number;
  isMit?: boolean; // Top 3 Most Important Tasks
  googleTaskId?: string | null;
  googleEventId?: string | null;
}

export interface Project {
  id: string;
  name: string;
  color: string;
}

export interface Habit {
  id: string;
  title: string;
  color: string;
  completedDates: string[]; // YYYY-MM-DD[]
}

export interface TaskTemplate {
  id: string;
  name: string;
  title: string;
  notes: string;
  priority: Priority;
  estimatedPomodoros: number;
  subtasks: string[];
  tags: string[];
}

export interface CalendarEvent {
  id: string;
  title: string;
  dateStr: string; // YYYY-MM-DD
  startTime: string; // HH:MM
  endTime: string; // HH:MM
  source: 'google' | 'demo';
  color?: string;
}

export type TimerMode = 'pomodoro' | 'countdown' | 'stopwatch';

export type PomodoroPhase = 'focus' | 'shortBreak' | 'longBreak';

export interface FocusSession {
  id: string;
  taskId: string | null;
  projectId: string | null;
  mode: TimerMode;
  durationSeconds: number;
  completedAt: number;
}

export type AmbientSound = 'off' | 'brown' | 'rain' | 'drone';

export type ChimeSound = 'bell' | 'marimba' | 'pulse' | 'mute';

export type ThemePreference = 'light' | 'dark' | 'system';

export interface GoogleSyncSettings {
  clientId: string;
  syncCalendar: boolean;
  syncTasks: boolean;
  useDemoCalendar: boolean;
  lastSyncedAt: number | null;
}

export interface AppSettings {
  theme: ThemePreference;
  pomodoroMinutes: number;
  shortBreakMinutes: number;
  longBreakMinutes: number;
  longBreakInterval: number;
  autoStartBreaks: boolean;
  autoStartPomodoros: boolean;
  chimeSound: ChimeSound;
  notificationsEnabled: boolean;
  defaultCustomMinutes: number;
  googleSync: GoogleSyncSettings;
}

export type NavView =
  | 'today'
  | 'planner'
  | 'inbox'
  | 'upcoming'
  | 'all'
  | 'completed'
  | 'focus'
  | 'insights'
  | string;

export type SortOption = 'manual' | 'dueDate' | 'priority' | 'created';

export interface PersistedState {
  version: 1;
  tasks: Task[];
  projects: Project[];
  sessions: FocusSession[];
  habits: Habit[];
  templates: TaskTemplate[];
  calendarEvents: CalendarEvent[];
  settings: AppSettings;
}

export interface ToastMessage {
  id: string;
  message: string;
  actionLabel?: string;
  onAction?: () => void;
}
