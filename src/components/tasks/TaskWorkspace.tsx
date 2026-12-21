import {
  DndContext,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core';
import { SortableContext, arrayMove, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { ArrowUpDown, CheckCircle2, Filter, Search, Sparkles, Trash2 } from 'lucide-react';
import { useMemo } from 'react';
import { useApp } from '../../context/AppContext';
import type { Priority, SortOption, Task } from '../../types';
import { isOverdue, isThisWeek, isToday, isTomorrow } from '../../utils/dates';
import { QuickAddTask } from './QuickAddTask';
import { TaskItem } from './TaskItem';

const PRIORITY_RANK: Record<Priority, number> = {
  urgent: 4,
  high: 3,
  medium: 2,
  low: 1,
  none: 0,
};

interface TaskWorkspaceProps {
  quickAddRef: React.RefObject<HTMLInputElement | null>;
}

export function TaskWorkspace({ quickAddRef }: TaskWorkspaceProps) {
  const {
    tasks,
    projects,
    activeView,
    searchQuery,
    setSearchQuery,
    filterPriority,
    setFilterPriority,
    sortBy,
    setSortBy,
    reorderTasks,
    clearCompletedTasks,
  } = useApp();

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: 6 },
    })
  );

  const activeProject = projects.find((p) => p.id === activeView);

  const viewMeta = useMemo(() => {
    const todayFormatted = new Date().toLocaleDateString('en-US', {
      weekday: 'long',
      month: 'short',
      day: 'numeric',
    });

    if (activeView === 'today') {
      return { title: 'Today', subtitle: todayFormatted };
    }
    if (activeView === 'inbox') {
      return { title: 'Inbox', subtitle: 'Unassigned tasks & quick captures' };
    }
    if (activeView === 'upcoming') {
      return { title: 'Upcoming', subtitle: 'Scheduled tasks by timeline' };
    }
    if (activeView === 'all') {
      return { title: 'All Tasks', subtitle: 'Every active task across your workspace' };
    }
    if (activeView === 'completed') {
      return { title: 'Completed', subtitle: 'Finished work & accomplishments' };
    }
    if (activeProject) {
      return { title: activeProject.name, subtitle: 'Project tasks', color: activeProject.color };
    }
    return { title: 'Tasks', subtitle: '' };
  }, [activeView, activeProject]);

  const filteredTasks = useMemo(() => {
    let list = tasks.filter((t) => {
      if (activeView === 'completed') return t.completed;
      if (t.completed) return false;

      if (activeView === 'today') return isToday(t.dueDate) || isOverdue(t.dueDate);
      if (activeView === 'inbox') return !t.projectId;
      if (activeView === 'upcoming') return Boolean(t.dueDate);
      if (activeView === 'all') return true;
      return t.projectId === activeView;
    });

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      list = list.filter(
        (t) =>
          t.title.toLowerCase().includes(q) ||
          t.notes.toLowerCase().includes(q) ||
          t.tags.some((tag) => tag.toLowerCase().includes(q))
      );
    }

    if (filterPriority !== 'all') {
      list = list.filter((t) => t.priority === filterPriority);
    }

    const sorted = [...list];
    if (sortBy === 'manual') {
      sorted.sort((a, b) => a.order - b.order);
    } else if (sortBy === 'priority') {
      sorted.sort((a, b) => PRIORITY_RANK[b.priority] - PRIORITY_RANK[a.priority]);
    } else if (sortBy === 'dueDate') {
      sorted.sort((a, b) => {
        if (!a.dueDate && !b.dueDate) return 0;
        if (!a.dueDate) return 1;
        if (!b.dueDate) return -1;
        return a.dueDate.localeCompare(b.dueDate);
      });
    } else if (sortBy === 'created') {
      sorted.sort((a, b) => b.createdAt - a.createdAt);
    }

    return sorted;
  }, [tasks, activeView, searchQuery, filterPriority, sortBy]);

  const upcomingGroups = useMemo(() => {
    if (activeView !== 'upcoming') return null;
    const groups: { label: string; items: Task[]; accent?: boolean }[] = [
      { label: 'Overdue', items: [], accent: true },
      { label: 'Today', items: [] },
      { label: 'Tomorrow', items: [] },
      { label: 'This Week', items: [] },
      { label: 'Later', items: [] },
    ];
    for (const t of filteredTasks) {
      if (isOverdue(t.dueDate)) groups[0].items.push(t);
      else if (isToday(t.dueDate)) groups[1].items.push(t);
      else if (isTomorrow(t.dueDate)) groups[2].items.push(t);
      else if (isThisWeek(t.dueDate)) groups[3].items.push(t);
      else groups[4].items.push(t);
    }
    return groups.filter((g) => g.items.length > 0);
  }, [activeView, filteredTasks]);

  const canDrag =
    sortBy === 'manual' &&
    activeView !== 'upcoming' &&
    activeView !== 'completed' &&
    !searchQuery.trim() &&
    filterPriority === 'all';

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const oldIndex = filteredTasks.findIndex((t) => t.id === active.id);
    const newIndex = filteredTasks.findIndex((t) => t.id === over.id);
    if (oldIndex === -1 || newIndex === -1) return;
    const reordered = arrayMove(filteredTasks, oldIndex, newIndex);
    reorderTasks(reordered.map((t) => t.id));
  };

  return (
    <div className="mx-auto w-full max-w-3xl space-y-5">
      {/* View Header */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="flex items-center gap-2.5">
            {viewMeta.color && (
              <span
                className="h-3.5 w-3.5 rounded-full"
                style={{ backgroundColor: viewMeta.color }}
              />
            )}
            <h1 className="text-2xl font-bold tracking-tight text-[var(--ink-primary)]">
              {viewMeta.title}
            </h1>
            <span className="font-mono-tabular rounded-full bg-[var(--bg-surface-subtle)] px-2.5 py-0.5 text-xs font-semibold text-[var(--ink-secondary)]">
              {filteredTasks.length}
            </span>
          </div>
          {viewMeta.subtitle && (
            <p className="mt-0.5 text-sm text-[var(--ink-muted)]">{viewMeta.subtitle}</p>
          )}
        </div>

        {activeView === 'completed' && filteredTasks.length > 0 && (
          <button
            type="button"
            onClick={clearCompletedTasks}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-semibold text-red-500 transition-colors hover:bg-red-500/10"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Clear Completed
          </button>
        )}
      </div>

      {/* Quick Add (hidden on Completed view) */}
      {activeView !== 'completed' && <QuickAddTask ref={quickAddRef} />}

      {/* Search, Filter & Sort Toolbar */}
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative flex-1 min-w-[180px]">
          <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[var(--ink-muted)]" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Filter tasks..."
            aria-label="Filter tasks"
            className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] pl-8 pr-3 py-1.5 text-xs font-medium text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:border-[var(--accent-primary)] focus:outline-none"
          />
        </div>

        <div className="flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs">
          <Filter className="h-3.5 w-3.5 text-[var(--ink-muted)]" />
          <select
            value={filterPriority}
            onChange={(e) => setFilterPriority(e.target.value as Priority | 'all')}
            aria-label="Filter by priority"
            className="bg-transparent font-medium text-[var(--ink-secondary)] focus:outline-none"
          >
            <option value="all">All priorities</option>
            <option value="urgent">Urgent</option>
            <option value="high">High</option>
            <option value="medium">Medium</option>
            <option value="low">Low</option>
          </select>
        </div>

        <div className="flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs">
          <ArrowUpDown className="h-3.5 w-3.5 text-[var(--ink-muted)]" />
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SortOption)}
            aria-label="Sort tasks"
            className="bg-transparent font-medium text-[var(--ink-secondary)] focus:outline-none"
          >
            <option value="manual">Manual order</option>
            <option value="priority">Priority</option>
            <option value="dueDate">Due date</option>
            <option value="created">Newest</option>
          </select>
        </div>
      </div>

      {/* Task List */}
      {filteredTasks.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-surface)]/50 px-6 py-14 text-center">
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--accent-primary-soft)] text-[var(--accent-primary)]">
            {activeView === 'completed' ? (
              <CheckCircle2 className="h-6 w-6" />
            ) : (
              <Sparkles className="h-6 w-6" />
            )}
          </span>
          <h3 className="mt-3 text-base font-semibold text-[var(--ink-primary)]">
            {searchQuery || filterPriority !== 'all'
              ? 'No matching tasks'
              : activeView === 'completed'
                ? 'No completed tasks yet'
                : 'Clear slate'}
          </h3>
          <p className="mt-1 max-w-xs text-sm text-[var(--ink-muted)]">
            {searchQuery || filterPriority !== 'all'
              ? 'Try clearing your search or priority filter.'
              : activeView === 'completed'
                ? 'Finish a task and it will appear here for your record.'
                : 'Add a task above or press N anytime to capture what matters.'}
          </p>
        </div>
      ) : upcomingGroups ? (
        <div className="space-y-6">
          {upcomingGroups.map((group) => (
            <section key={group.label} className="space-y-2">
              <h2
                className={`text-xs font-bold uppercase tracking-wider px-1 ${
                  group.accent ? 'text-red-500' : 'text-[var(--ink-muted)]'
                }`}
              >
                {group.label} ({group.items.length})
              </h2>
              <div className="space-y-2">
                {group.items.map((task) => (
                  <TaskItem key={task.id} task={task} />
                ))}
              </div>
            </section>
          ))}
        </div>
      ) : (
        <DndContext
          sensors={sensors}
          collisionDetection={closestCenter}
          onDragEnd={handleDragEnd}
        >
          <SortableContext
            items={filteredTasks.map((t) => t.id)}
            strategy={verticalListSortingStrategy}
          >
            <div className="space-y-2">
              {filteredTasks.map((task) => (
                <TaskItem key={task.id} task={task} draggable={canDrag} />
              ))}
            </div>
          </SortableContext>
        </DndContext>
      )}
    </div>
  );
}
