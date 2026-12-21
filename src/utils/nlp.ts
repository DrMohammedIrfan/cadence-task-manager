import type { CalendarEvent, Priority, Project, Recurrence, Task } from '../types';
import { addDays, getTodayStr, isOverdue, isToday } from './dates';

export interface ParsedTaskInput {
  title: string;
  dueDate: string | null;
  scheduledTime: string | null;
  priority: Priority;
  estimatedPomodoros: number | null;
  recurrence: Recurrence;
  projectId: string | null;
  tags: string[];
  hasTokens: boolean;
}

const WEEKDAYS: Record<string, number> = {
  sun: 0,
  sunday: 0,
  mon: 1,
  monday: 1,
  tue: 2,
  tuesday: 2,
  wed: 3,
  wednesday: 3,
  thu: 4,
  thursday: 4,
  fri: 5,
  friday: 5,
  sat: 6,
  saturday: 6,
};

function nextWeekdayStr(targetDay: number): string {
  const now = new Date();
  const currentDay = now.getDay();
  let diff = (targetDay - currentDay + 7) % 7;
  if (diff === 0) diff = 7;
  return addDays(getTodayStr(), diff);
}

export function parseNaturalTask(raw: string, projects: Project[]): ParsedTaskInput {
  let text = ` ${raw} `;
  let dueDate: string | null = null;
  let scheduledTime: string | null = null;
  let priority: Priority = 'none';
  let estimatedPomodoros: number | null = null;
  let recurrence: Recurrence = 'none';
  let projectId: string | null = null;
  const tags: string[] = [];
  let hasTokens = false;

  const today = getTodayStr();

  // 1. Priority: !urgent, !high, !med, !medium, !low
  text = text.replace(/\s!(urgent|high|medium|med|low)\b/gi, (_, p: string) => {
    const norm = p.toLowerCase();
    priority = norm === 'med' ? 'medium' : (norm as Priority);
    hasTokens = true;
    return ' ';
  });

  // 2. Pomodoros: 2p, 3pomos, 1pomo
  text = text.replace(/\s(\d{1,2})(?:p|pomos?)\b/gi, (_, n: string) => {
    const num = Math.max(1, Math.min(12, Number(n)));
    estimatedPomodoros = num;
    hasTokens = true;
    return ' ';
  });

  // 3. Time: "at 3pm", "at 14:30", "9:30am", "3pm"
  text = text.replace(
    /\s(?:at\s+)?(\d{1,2})(?::(\d{2}))?\s*(am|pm)?\b/gi,
    (full, hStr: string, mStr: string | undefined, meridiem: string | undefined) => {
      // Avoid stripping plain numbers unless 'at' or am/pm or :mm is present
      if (!meridiem && !mStr && !full.toLowerCase().includes('at ')) {
        return full;
      }
      let h = Number(hStr);
      const m = mStr ? Number(mStr) : 0;
      if (m > 59 || h > 23) return full;
      if (meridiem) {
        const lower = meridiem.toLowerCase();
        if (lower === 'pm' && h < 12) h += 12;
        if (lower === 'am' && h === 12) h = 0;
      }
      scheduledTime = `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
      if (!dueDate) dueDate = today;
      hasTokens = true;
      return ' ';
    }
  );

  // 4. Recurrence
  text = text.replace(/\s(?:every\s+day|daily)\b/gi, () => {
    recurrence = 'daily';
    if (!dueDate) dueDate = today;
    hasTokens = true;
    return ' ';
  });
  text = text.replace(/\s(?:every\s+weekday|weekdays)\b/gi, () => {
    recurrence = 'weekdays';
    if (!dueDate) dueDate = today;
    hasTokens = true;
    return ' ';
  });
  text = text.replace(/\s(?:every\s+week|weekly)\b/gi, () => {
    recurrence = 'weekly';
    if (!dueDate) dueDate = today;
    hasTokens = true;
    return ' ';
  });

  // 5. Dates: today, tomorrow, next week, weekdays
  text = text.replace(/\stoday\b/gi, () => {
    dueDate = today;
    hasTokens = true;
    return ' ';
  });
  text = text.replace(/\s(?:tomorrow|tmr)\b/gi, () => {
    dueDate = addDays(today, 1);
    hasTokens = true;
    return ' ';
  });
  text = text.replace(/\snext\s+week\b/gi, () => {
    dueDate = addDays(today, 7);
    hasTokens = true;
    return ' ';
  });
  text = text.replace(
    /\s(?:next\s+|on\s+)?(sunday|sun|monday|mon|tuesday|tue|wednesday|wed|thursday|thu|friday|fri|saturday|sat)\b/gi,
    (_, dayName: string) => {
      const target = WEEKDAYS[dayName.toLowerCase()];
      if (target !== undefined) {
        dueDate = nextWeekdayStr(target);
        hasTokens = true;
        return ' ';
      }
      return _;
    }
  );

  // 6. Hashtags: #project or #tag
  text = text.replace(/\s#([a-zA-Z0-9_-]+)/g, (_, token: string) => {
    const matchedProj = projects.find(
      (p) => p.name.toLowerCase() === token.toLowerCase()
    );
    if (matchedProj && !projectId) {
      projectId = matchedProj.id;
    } else {
      const lowerTag = token.toLowerCase();
      if (!tags.includes(lowerTag)) tags.push(lowerTag);
    }
    hasTokens = true;
    return ' ';
  });

  const cleanedTitle = text.replace(/\s+/g, ' ').trim();

  return {
    title: cleanedTitle || raw.trim(),
    dueDate,
    scheduledTime,
    priority,
    estimatedPomodoros,
    recurrence,
    projectId,
    tags,
    hasTokens,
  };
}

const PRIORITY_SCORE: Record<Priority, number> = {
  urgent: 40,
  high: 30,
  medium: 18,
  low: 8,
  none: 0,
};

export function suggestNextTask(tasks: Task[]): { task: Task; reason: string } | null {
  const active = tasks.filter((t) => !t.completed);
  if (active.length === 0) return null;

  let best: Task = active[0];
  let bestScore = -1;
  let bestReason = 'Ready in your active list';

  for (const t of active) {
    let score = PRIORITY_SCORE[t.priority];
    const reasons: string[] = [];

    if (t.isMit) {
      score += 50;
      reasons.push('Top 3 Focus');
    }
    if (isOverdue(t.dueDate)) {
      score += 35;
      reasons.push('Overdue');
    } else if (isToday(t.dueDate)) {
      score += 25;
      reasons.push('Due today');
    }
    if (t.priority === 'urgent' || t.priority === 'high') {
      reasons.push(`${t.priority} priority`);
    }
    if (t.estimatedPomodoros === 1) {
      score += 5;
    }

    if (score > bestScore) {
      bestScore = score;
      best = t;
      bestReason = reasons.length > 0 ? reasons.join(' • ') : 'Highest leverage next step';
    }
  }

  return { task: best, reason: bestReason };
}

function toMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
}

function fromMinutes(total: number): string {
  const h = Math.floor(total / 60);
  const m = total % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function autoPlanTasks(
  tasks: Task[],
  events: CalendarEvent[],
  dateStr: string
): { id: string; scheduledTime: string; scheduledMinutes: number }[] {
  const dayEvents = events.filter((e) => e.dateStr === dateStr);
  const alreadyScheduled = tasks.filter(
    (t) => !t.completed && t.dueDate === dateStr && t.scheduledTime
  );

  // Build occupied intervals in minutes [start, end]
  const occupied: [number, number][] = [
    ...dayEvents.map((e): [number, number] => [toMinutes(e.startTime), toMinutes(e.endTime)]),
    ...alreadyScheduled.map((t): [number, number] => {
      const s = toMinutes(t.scheduledTime!);
      const dur = t.scheduledMinutes ?? Math.max(30, t.estimatedPomodoros * 30);
      return [s, s + dur];
    }),
  ];

  const unscheduled = tasks
    .filter((t) => !t.completed && (t.dueDate === dateStr || t.isMit) && !t.scheduledTime)
    .sort((a, b) => {
      if (Boolean(b.isMit) !== Boolean(a.isMit)) return b.isMit ? 1 : -1;
      return PRIORITY_SCORE[b.priority] - PRIORITY_SCORE[a.priority];
    });

  const assignments: { id: string; scheduledTime: string; scheduledMinutes: number }[] = [];

  for (const task of unscheduled) {
    const duration = task.scheduledMinutes ?? Math.max(30, Math.min(120, task.estimatedPomodoros * 30));
    let cursor = 9 * 60; // Start at 09:00
    const endOfDay = 20 * 60; // Until 20:00

    while (cursor + duration <= endOfDay) {
      const slotEnd = cursor + duration;
      const conflict = occupied.find(([s, e]) => cursor < e && slotEnd > s);
      if (!conflict) {
        assignments.push({
          id: task.id,
          scheduledTime: fromMinutes(cursor),
          scheduledMinutes: duration,
        });
        occupied.push([cursor, slotEnd]);
        break;
      }
      // Jump past conflict + 15 min buffer
      cursor = Math.ceil((conflict[1] + 15) / 15) * 15;
    }
  }

  return assignments;
}
