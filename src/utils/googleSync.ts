import type { CalendarEvent, Task } from '../types';
import { addDays, getTodayStr, toLocalDateStr } from './dates';
import { generateId } from './storage';

const GSI_SCRIPT_SRC = 'https://accounts.google.com/gsi/client';
const SCOPES =
  'https://www.googleapis.com/auth/calendar.events https://www.googleapis.com/auth/tasks';

interface TokenResponse {
  access_token?: string;
  error?: string;
}

interface TokenClient {
  requestAccessToken: (opts?: { prompt?: string }) => void;
}

declare global {
  interface Window {
    google?: {
      accounts?: {
        oauth2?: {
          initTokenClient: (config: {
            client_id: string;
            scope: string;
            callback: (resp: TokenResponse) => void;
          }) => TokenClient;
        };
      };
    };
  }
}

export function generateDemoCalendarEvents(todayStr: string): CalendarEvent[] {
  return [
    {
      id: 'demo-evt-1',
      title: 'Team Standup & Design Sync',
      dateStr: todayStr,
      startTime: '10:00',
      endTime: '10:45',
      source: 'demo',
      color: '#6366F1',
    },
    {
      id: 'demo-evt-2',
      title: 'Lunch & Walk',
      dateStr: todayStr,
      startTime: '12:30',
      endTime: '13:15',
      source: 'demo',
      color: '#0EA5E9',
    },
    {
      id: 'demo-evt-3',
      title: 'Architecture Review',
      dateStr: todayStr,
      startTime: '15:00',
      endTime: '16:00',
      source: 'demo',
      color: '#6366F1',
    },
  ];
}

function loadGsiScript(): Promise<void> {
  if (window.google?.accounts?.oauth2) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const existing = document.querySelector(`script[src="${GSI_SCRIPT_SRC}"]`);
    if (existing) {
      existing.addEventListener('load', () => resolve());
      existing.addEventListener('error', () => reject(new Error('Failed to load Google script')));
      return;
    }
    const script = document.createElement('script');
    script.src = GSI_SCRIPT_SRC;
    script.async = true;
    script.defer = true;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error('Failed to load Google Identity Services'));
    document.head.appendChild(script);
  });
}

export async function requestGoogleAccessToken(clientId: string): Promise<string> {
  await loadGsiScript();
  const oauth2 = window.google?.accounts?.oauth2;
  if (!oauth2) throw new Error('Google OAuth2 client unavailable');

  return new Promise((resolve, reject) => {
    const client = oauth2.initTokenClient({
      client_id: clientId,
      scope: SCOPES,
      callback: (resp) => {
        if (resp.error || !resp.access_token) {
          reject(new Error(resp.error || 'Google authentication cancelled'));
        } else {
          resolve(resp.access_token);
        }
      },
    });
    client.requestAccessToken({ prompt: '' });
  });
}

interface GCalApiEvent {
  id: string;
  summary?: string;
  start?: { dateTime?: string; date?: string };
  end?: { dateTime?: string; date?: string };
}

export async function fetchGoogleCalendarEvents(accessToken: string): Promise<CalendarEvent[]> {
  const today = getTodayStr();
  const timeMin = new Date(`${today}T00:00:00`).toISOString();
  const timeMax = new Date(`${addDays(today, 7)}T23:59:59`).toISOString();

  const url = new URL('https://www.googleapis.com/calendar/v3/calendars/primary/events');
  url.searchParams.set('singleEvents', 'true');
  url.searchParams.set('orderBy', 'startTime');
  url.searchParams.set('timeMin', timeMin);
  url.searchParams.set('timeMax', timeMax);

  const res = await fetch(url.toString(), {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (!res.ok) throw new Error(`Calendar API error (${res.status})`);

  const data = (await res.json()) as { items?: GCalApiEvent[] };
  const events: CalendarEvent[] = [];

  for (const item of data.items ?? []) {
    if (!item.start?.dateTime || !item.end?.dateTime) continue;
    const startDt = new Date(item.start.dateTime);
    const endDt = new Date(item.end.dateTime);
    events.push({
      id: `gcal-${item.id}`,
      title: item.summary || '(Untitled Event)',
      dateStr: toLocalDateStr(startDt),
      startTime: `${String(startDt.getHours()).padStart(2, '0')}:${String(startDt.getMinutes()).padStart(2, '0')}`,
      endTime: `${String(endDt.getHours()).padStart(2, '0')}:${String(endDt.getMinutes()).padStart(2, '0')}`,
      source: 'google',
      color: '#4F46E5',
    });
  }
  return events;
}

export async function createGoogleCalendarEvent(
  accessToken: string,
  task: Task
): Promise<string | null> {
  if (!task.dueDate || !task.scheduledTime) return null;
  const start = new Date(`${task.dueDate}T${task.scheduledTime}:00`);
  const mins = task.scheduledMinutes ?? Math.max(30, task.estimatedPomodoros * 30);
  const end = new Date(start.getTime() + mins * 60000);

  const res = await fetch('https://www.googleapis.com/calendar/v3/calendars/primary/events', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      summary: `[Cadence] ${task.title}`,
      description: task.notes || undefined,
      start: { dateTime: start.toISOString() },
      end: { dateTime: end.toISOString() },
    }),
  });
  if (!res.ok) return null;
  const created = (await res.json()) as { id?: string };
  return created.id ?? null;
}

interface GTaskApiItem {
  id: string;
  title?: string;
  notes?: string;
  status?: 'needsAction' | 'completed';
  due?: string;
}

export async function syncGoogleTasks(
  accessToken: string,
  localTasks: Task[]
): Promise<Task[]> {
  const res = await fetch(
    'https://tasks.googleapis.com/tasks/v1/lists/@default/tasks?showCompleted=true&maxResults=100',
    { headers: { Authorization: `Bearer ${accessToken}` } }
  );
  if (!res.ok) throw new Error(`Google Tasks API error (${res.status})`);

  const data = (await res.json()) as { items?: GTaskApiItem[] };
  const remoteItems = data.items ?? [];
  const remoteById = new Map(remoteItems.map((r) => [r.id, r]));

  const updatedLocal: Task[] = [];
  for (const t of localTasks) {
    if (t.googleTaskId && remoteById.has(t.googleTaskId)) {
      const remote = remoteById.get(t.googleTaskId)!;
      const remoteDone = remote.status === 'completed';
      updatedLocal.push({
        ...t,
        title: remote.title || t.title,
        completed: remoteDone,
        completedAt: remoteDone ? t.completedAt ?? Date.now() : null,
      });
    } else if (!t.googleTaskId && !t.completed) {
      // Push local task to Google Tasks
      try {
        const pushRes = await fetch(
          'https://tasks.googleapis.com/tasks/v1/lists/@default/tasks',
          {
            method: 'POST',
            headers: {
              Authorization: `Bearer ${accessToken}`,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              title: t.title,
              notes: t.notes || undefined,
              due: t.dueDate ? `${t.dueDate}T00:00:00.000Z` : undefined,
            }),
          }
        );
        if (pushRes.ok) {
          const created = (await pushRes.json()) as { id?: string };
          updatedLocal.push({ ...t, googleTaskId: created.id ?? null });
          continue;
        }
      } catch {
        // Keep local task untouched on network issue
      }
      updatedLocal.push(t);
    } else {
      updatedLocal.push(t);
    }
  }

  // Pull new remote tasks not yet in local
  const knownGoogleIds = new Set(updatedLocal.map((t) => t.googleTaskId).filter(Boolean));
  for (const r of remoteItems) {
    if (!r.title || knownGoogleIds.has(r.id)) continue;
    const isDone = r.status === 'completed';
    updatedLocal.unshift({
      id: generateId(),
      title: r.title,
      notes: r.notes ?? '',
      completed: isDone,
      completedAt: isDone ? Date.now() : null,
      priority: 'none',
      dueDate: r.due ? r.due.slice(0, 10) : null,
      projectId: null,
      tags: ['google-tasks'],
      subtasks: [],
      estimatedPomodoros: 1,
      completedPomodoros: 0,
      focusSeconds: 0,
      recurrence: 'none',
      order: -Date.now(),
      createdAt: Date.now(),
      googleTaskId: r.id,
    });
  }

  return updatedLocal;
}
