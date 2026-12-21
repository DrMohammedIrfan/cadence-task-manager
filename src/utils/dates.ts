import type { Recurrence } from '../types';

/**
 * Parses a local YYYY-MM-DD string into a local Date at midnight (avoids UTC offset shifts).
 */
export function parseLocalDate(dateStr: string): Date {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(y, m - 1, d);
}

/**
 * Formats a Date object as local YYYY-MM-DD.
 */
export function toLocalDateStr(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getTodayStr(): string {
  return toLocalDateStr(new Date());
}

export function addDays(dateStr: string, days: number): string {
  const d = parseLocalDate(dateStr);
  d.setDate(d.getDate() + days);
  return toLocalDateStr(d);
}

export function isToday(dateStr: string | null): boolean {
  if (!dateStr) return false;
  return dateStr === getTodayStr();
}

export function isTomorrow(dateStr: string | null): boolean {
  if (!dateStr) return false;
  return dateStr === addDays(getTodayStr(), 1);
}

export function isOverdue(dateStr: string | null): boolean {
  if (!dateStr) return false;
  return dateStr < getTodayStr();
}

export function isThisWeek(dateStr: string | null): boolean {
  if (!dateStr) return false;
  const today = getTodayStr();
  const weekEnd = addDays(today, 7);
  return dateStr > addDays(today, 1) && dateStr <= weekEnd;
}

export function formatRelativeDate(dateStr: string | null): string {
  if (!dateStr) return '';
  const today = getTodayStr();
  if (dateStr === today) return 'Today';
  if (dateStr === addDays(today, 1)) return 'Tomorrow';
  if (dateStr === addDays(today, -1)) return 'Yesterday';

  const date = parseLocalDate(dateStr);
  const currentYear = new Date().getFullYear();
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: date.getFullYear() !== currentYear ? 'numeric' : undefined,
  });
}

export function getNextRecurrenceDate(currentDateStr: string | null, recurrence: Recurrence): string | null {
  if (recurrence === 'none') return null;
  const base = currentDateStr && currentDateStr >= getTodayStr() ? currentDateStr : getTodayStr();

  if (recurrence === 'daily') {
    return addDays(base, 1);
  }
  if (recurrence === 'weekly') {
    return addDays(base, 7);
  }
  if (recurrence === 'weekdays') {
    let next = addDays(base, 1);
    let day = parseLocalDate(next).getDay();
    while (day === 0 || day === 6) {
      next = addDays(next, 1);
      day = parseLocalDate(next).getDay();
    }
    return next;
  }
  return null;
}

export function getLastNDays(n: number): { dateStr: string; label: string; shortDay: string }[] {
  const today = getTodayStr();
  const result: { dateStr: string; label: string; shortDay: string }[] = [];
  for (let i = n - 1; i >= 0; i--) {
    const dateStr = addDays(today, -i);
    const d = parseLocalDate(dateStr);
    result.push({
      dateStr,
      label: d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
      shortDay: i === 0 ? 'Today' : d.toLocaleDateString('en-US', { weekday: 'short' }),
    });
  }
  return result;
}

export function formatTimerSeconds(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  if (hrs > 0) {
    return `${hrs}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function formatDuration(seconds: number): string {
  const mins = Math.round(seconds / 60);
  if (mins < 60) return `${mins}m`;
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return m > 0 ? `${h}h ${m}m` : `${h}h`;
}
