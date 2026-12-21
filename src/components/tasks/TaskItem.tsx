import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import {
  Calendar,
  CalendarPlus,
  Check,
  GripVertical,
  ListChecks,
  Pencil,
  Play,
  Repeat,
  Star,
  Timer,
  Trash2,
} from 'lucide-react';
import { useRef, useState } from 'react';
import { useApp } from '../../context/AppContext';
import { useTimer } from '../../context/TimerContext';
import type { Priority, Task } from '../../types';
import { addDays, formatRelativeDate, getTodayStr, isOverdue, isToday } from '../../utils/dates';

const PRIORITY_BADGE: Record<Priority, { label: string; dot: string } | null> = {
  none: null,
  low: { label: 'Low', dot: 'bg-sky-500' },
  medium: { label: 'Med', dot: 'bg-amber-500' },
  high: { label: 'High', dot: 'bg-orange-500' },
  urgent: { label: 'Urgent', dot: 'bg-red-500' },
};

interface TaskItemProps {
  task: Task;
  draggable?: boolean;
}

export function TaskItem({ task, draggable = false }: TaskItemProps) {
  const {
    projects,
    selectedTaskId,
    setSelectedTaskId,
    toggleTaskComplete,
    deleteTask,
    toggleMit,
    updateTask,
    addToast,
  } = useApp();
  const { focusOnTask, activeTaskId, status } = useTimer();

  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id: task.id,
    disabled: !draggable,
  });

  const sortableStyle = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  // Mobile swipe-left state
  const trayWidth = task.completed ? 96 : 176;
  const [swipeOffset, setSwipeOffset] = useState(0);
  const [isSwiping, setIsSwiping] = useState(false);
  const touchStartRef = useRef<{ x: number; y: number; baseOffset: number; locked: 'h' | 'v' | null } | null>(null);

  const closeSwipe = () => setSwipeOffset(0);

  const handleTouchStart = (e: React.TouchEvent) => {
    if (!e.touches || e.touches.length !== 1) return;
    const touch = e.touches[0];
    touchStartRef.current = {
      x: touch.clientX,
      y: touch.clientY,
      baseOffset: swipeOffset,
      locked: null,
    };
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    const start = touchStartRef.current;
    if (!start || !e.touches || e.touches.length !== 1) return;
    const touch = e.touches[0];
    const dx = touch.clientX - start.x;
    const dy = touch.clientY - start.y;

    if (!start.locked) {
      if (Math.abs(dx) > 10 && Math.abs(dx) > Math.abs(dy) * 1.2) {
        start.locked = 'h';
        setIsSwiping(true);
      } else if (Math.abs(dy) > 10) {
        start.locked = 'v';
        return;
      } else {
        return;
      }
    }

    if (start.locked === 'h') {
      const next = Math.max(-trayWidth, Math.min(0, start.baseOffset + dx));
      setSwipeOffset(next);
    }
  };

  const handleTouchEnd = () => {
    const start = touchStartRef.current;
    touchStartRef.current = null;
    setIsSwiping(false);
    if (!start || start.locked !== 'h') return;
    setSwipeOffset((curr) => (curr < -45 ? -trayWidth : 0));
  };

  const handleMoveToTomorrow = (e: React.MouseEvent) => {
    e.stopPropagation();
    const tomorrow = addDays(getTodayStr(), 1);
    updateTask(task.id, { dueDate: tomorrow, scheduledTime: null });
    addToast('Moved to tomorrow');
    closeSwipe();
  };

  const project = task.projectId ? projects.find((p) => p.id === task.projectId) : null;
  const priorityInfo = PRIORITY_BADGE[task.priority];
  const overdue = !task.completed && isOverdue(task.dueDate);
  const dueToday = !task.completed && isToday(task.dueDate);
  const completedSubtasks = task.subtasks.filter((s) => s.completed).length;
  const isSelected = selectedTaskId === task.id;
  const isFocusing = activeTaskId === task.id && status === 'running';

  return (
    <div
      ref={setNodeRef}
      style={sortableStyle}
      className={`group relative overflow-hidden rounded-2xl ${
        isDragging ? 'z-30 shadow-lg opacity-90 scale-[1.01]' : ''
      }`}
    >
      {/* Mobile Swipe-Left Action Tray */}
      <div
        className="sm:hidden absolute inset-y-0 right-0 flex items-stretch"
        aria-hidden={swipeOffset === 0}
      >
        {!task.completed && (
          <>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                closeSwipe();
                focusOnTask(task.id, true);
              }}
              aria-label={`Focus on "${task.title}"`}
              className="flex w-[44px] items-center justify-center bg-teal-600 text-white active:bg-teal-700"
            >
              <Play className="h-4 w-4" fill="currentColor" />
            </button>
            <button
              type="button"
              onClick={handleMoveToTomorrow}
              aria-label={`Move "${task.title}" to tomorrow`}
              className="flex w-[44px] items-center justify-center bg-sky-600 text-white active:bg-sky-700"
            >
              <CalendarPlus className="h-4 w-4" />
            </button>
          </>
        )}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            closeSwipe();
            setSelectedTaskId(task.id);
          }}
          aria-label={`Edit "${task.title}"`}
          className={`flex ${task.completed ? 'w-[48px]' : 'w-[44px]'} items-center justify-center bg-zinc-600 text-white active:bg-zinc-700`}
        >
          <Pencil className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            closeSwipe();
            deleteTask(task.id);
          }}
          aria-label={`Delete "${task.title}"`}
          className={`flex ${task.completed ? 'w-[48px]' : 'w-[44px]'} items-center justify-center bg-red-600 text-white active:bg-red-700`}
        >
          <Trash2 className="h-4 w-4" />
        </button>
      </div>

      {/* Foreground Task Card */}
      <div
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        style={{ transform: `translateX(${swipeOffset}px)` }}
        className={`relative z-10 touch-pan-y flex items-start gap-2.5 rounded-2xl border p-3.5 ${
          isSwiping ? '' : 'transition-transform duration-200 ease-out'
        } ${
          isSelected
            ? 'border-[var(--accent-primary)] bg-[var(--bg-surface)] shadow-xs'
            : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:border-[var(--border-strong)]'
        }`}
      >
        {/* Drag Handle */}
        {draggable && (
          <button
            type="button"
            {...attributes}
            {...listeners}
            aria-label="Drag to reorder"
            className="mt-0.5 -ml-1 hidden sm:flex h-5 w-4 items-center justify-center rounded text-[var(--ink-muted)] opacity-0 group-hover:opacity-100 hover:text-[var(--ink-primary)] cursor-grab active:cursor-grabbing transition-opacity"
          >
            <GripVertical className="h-3.5 w-3.5" />
          </button>
        )}

        {/* Checkbox */}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            toggleTaskComplete(task.id);
          }}
          aria-label={task.completed ? `Mark "${task.title}" incomplete` : `Complete "${task.title}"`}
          className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 transition-all ${
            task.completed
              ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)] text-white'
              : 'border-[var(--border-strong)] hover:border-[var(--accent-primary)]'
          }`}
        >
          {task.completed && <Check className="h-3 w-3" strokeWidth={3} />}
        </button>

        {/* Content */}
        <div
          role="button"
          tabIndex={0}
          onClick={() => {
            if (swipeOffset < 0) {
              closeSwipe();
              return;
            }
            setSelectedTaskId(task.id);
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              setSelectedTaskId(task.id);
            }
          }}
          className="flex-1 min-w-0 text-left cursor-pointer focus:outline-none"
        >
          <div className="flex items-start justify-between gap-2">
            <p
              className={`text-[14.5px] font-medium leading-snug break-words ${
                task.completed
                  ? 'line-through text-[var(--ink-muted)]'
                  : 'text-[var(--ink-primary)]'
              }`}
            >
              {task.title}
            </p>
          </div>

          {/* Metadata Pills */}
          <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[11.5px]">
            {task.dueDate && (
              <span
                className={`inline-flex items-center gap-1 font-medium ${
                  overdue
                    ? 'text-red-500'
                    : dueToday
                      ? 'text-[var(--accent-primary)]'
                      : 'text-[var(--ink-muted)]'
                }`}
              >
                <Calendar className="h-3 w-3" />
                {formatRelativeDate(task.dueDate)}
              </span>
            )}

            {task.recurrence !== 'none' && (
              <span className="inline-flex items-center gap-1 text-[var(--ink-muted)]">
                <Repeat className="h-3 w-3" />
                <span className="capitalize">{task.recurrence}</span>
              </span>
            )}

            {priorityInfo && (
              <span className="inline-flex items-center gap-1 font-medium text-[var(--ink-secondary)]">
                <span className={`h-1.5 w-1.5 rounded-full ${priorityInfo.dot}`} />
                {priorityInfo.label}
              </span>
            )}

            {project && (
              <span className="inline-flex items-center gap-1.5 rounded-md bg-[var(--bg-surface-subtle)] px-1.5 py-0.5 font-medium text-[var(--ink-secondary)]">
                <span
                  className="h-1.5 w-1.5 rounded-full"
                  style={{ backgroundColor: project.color }}
                />
                {project.name}
              </span>
            )}

            {task.subtasks.length > 0 && (
              <span className="inline-flex items-center gap-1 font-mono-tabular text-[var(--ink-muted)]">
                <ListChecks className="h-3 w-3" />
                {completedSubtasks}/{task.subtasks.length}
              </span>
            )}

            {(task.estimatedPomodoros > 0 || task.completedPomodoros > 0) && (
              <span className="inline-flex items-center gap-1 font-mono-tabular text-[var(--ink-muted)]">
                <Timer className="h-3 w-3" />
                {task.completedPomodoros}/{task.estimatedPomodoros}
              </span>
            )}

            {task.tags.slice(0, 2).map((tag) => (
              <span
                key={tag}
                className="rounded-md bg-[var(--bg-surface-subtle)] px-1.5 py-0.5 text-[11px] text-[var(--ink-muted)]"
              >
                #{tag}
              </span>
            ))}
          </div>
        </div>

        {/* Desktop Minimal Hover Actions */}
        <div
          className={`hidden sm:flex items-center gap-0.5 shrink-0 transition-opacity duration-150 ${
            isFocusing
              ? 'opacity-100'
              : 'opacity-0 group-hover:opacity-100 group-focus-within:opacity-100'
          }`}
        >
          {!task.completed && (
            <>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  focusOnTask(task.id, true);
                }}
                aria-label={`Start focus timer on "${task.title}"`}
                title="Start Focus Timer"
                className={`flex h-7 w-7 items-center justify-center rounded-lg transition-colors ${
                  isFocusing
                    ? 'bg-orange-500/15 text-[var(--accent-pulse)]'
                    : 'text-[var(--ink-muted)] hover:bg-[var(--accent-primary-soft)] hover:text-[var(--accent-primary)]'
                }`}
              >
                <Play className="h-3.5 w-3.5 ml-0.5" fill="currentColor" />
              </button>

              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  toggleMit(task.id);
                }}
                aria-label={task.isMit ? `Unpin "${task.title}" from Top 3` : `Pin "${task.title}" to Top 3`}
                title={task.isMit ? 'Unpin from Top 3' : 'Pin to Top 3 Focus'}
                className={`flex h-7 w-7 items-center justify-center rounded-lg transition-colors ${
                  task.isMit
                    ? 'text-amber-500 bg-amber-500/10'
                    : 'text-[var(--ink-muted)] hover:bg-[var(--bg-surface-subtle)] hover:text-amber-500'
                }`}
              >
                <Star className="h-3.5 w-3.5" fill={task.isMit ? 'currentColor' : 'none'} />
              </button>

              <button
                type="button"
                onClick={handleMoveToTomorrow}
                aria-label={`Move "${task.title}" to tomorrow`}
                title="Move to Tomorrow"
                className="flex h-7 w-7 items-center justify-center rounded-lg text-[var(--ink-muted)] transition-colors hover:bg-[var(--bg-surface-subtle)] hover:text-[var(--ink-primary)]"
              >
                <CalendarPlus className="h-3.5 w-3.5" />
              </button>
            </>
          )}

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setSelectedTaskId(task.id);
            }}
            aria-label={`Edit "${task.title}"`}
            title="Edit Task"
            className="flex h-7 w-7 items-center justify-center rounded-lg text-[var(--ink-muted)] transition-colors hover:bg-[var(--bg-surface-subtle)] hover:text-[var(--ink-primary)]"
          >
            <Pencil className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              deleteTask(task.id);
            }}
            aria-label={`Delete "${task.title}"`}
            title="Delete Task"
            className="flex h-7 w-7 items-center justify-center rounded-lg text-[var(--ink-muted)] transition-colors hover:bg-red-500/10 hover:text-red-500"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
