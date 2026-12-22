import { AnimatePresence, motion } from 'framer-motion';
import {
  BarChart3,
  CalendarClock,
  CalendarDays,
  CheckCircle2,
  Clock,
  Inbox,
  Keyboard,
  Layers,
  Moon,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Settings,
  Sun,
  Timer,
  Trash2,
  X,
} from 'lucide-react';
import { useMemo } from 'react';
import { useApp } from '../../context/AppContext';
import { useTimer } from '../../context/TimerContext';
import { formatTimerSeconds, isOverdue, isToday } from '../../utils/dates';

export function Sidebar() {
  const {
    tasks,
    projects,
    activeView,
    setActiveView,
    resolvedTheme,
    toggleTheme,
    setCommandPaletteOpen,
    setSettingsOpen,
    setShortcutsOpen,
    openProjectModal,
    deleteProject,
    mobileSidebarOpen,
    setMobileSidebarOpen,
    googleConnected,
    googleSyncing,
    syncGoogleNow,
  } = useApp();

  const { status, displaySeconds } = useTimer();

  const counts = useMemo(() => {
    const active = tasks.filter((t) => !t.completed);
    return {
      today: active.filter((t) => isToday(t.dueDate) || isOverdue(t.dueDate)).length,
      inbox: active.filter((t) => !t.projectId).length,
      upcoming: active.filter((t) => Boolean(t.dueDate)).length,
      all: active.length,
      completed: tasks.filter((t) => t.completed).length,
    };
  }, [tasks]);

  const projectCounts = useMemo(() => {
    const map = new Map<string, number>();
    for (const t of tasks) {
      if (!t.completed && t.projectId) {
        map.set(t.projectId, (map.get(t.projectId) ?? 0) + 1);
      }
    }
    return map;
  }, [tasks]);

  const handleNav = (view: string) => {
    setActiveView(view);
    setMobileSidebarOpen(false);
  };

  const navItems = [
    { id: 'today', label: 'Today', icon: Sun, count: counts.today },
    { id: 'planner', label: 'Day Planner', icon: CalendarClock, count: 0 },
    { id: 'inbox', label: 'Inbox', icon: Inbox, count: counts.inbox },
    { id: 'upcoming', label: 'Upcoming', icon: CalendarDays, count: counts.upcoming },
    { id: 'all', label: 'All Tasks', icon: Layers, count: counts.all },
    { id: 'completed', label: 'Completed', icon: CheckCircle2, count: counts.completed },
  ];

  const sidebarContent = (
    <div className="flex h-full flex-col bg-[var(--bg-surface)] border-r border-[var(--border-subtle)] select-none">
      {/* Brand Header */}
      <div className="flex items-center justify-between px-4 pt-5 pb-3">
        <button
          type="button"
          onClick={() => handleNav('today')}
          className="flex items-center gap-2.5 text-left group"
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-teal-600 text-white shadow-xs transition-transform group-hover:scale-105">
            <Clock className="h-4.5 w-4.5" strokeWidth={2.2} />
          </span>
          <div>
            <span className="block text-[15px] font-bold tracking-tight text-[var(--ink-primary)] leading-none">
              Cadence
            </span>
            <span className="block text-[11px] font-medium text-[var(--ink-muted)] mt-0.5">
              PWA &amp; Focus Studio
            </span>
          </div>
        </button>

        <button
          type="button"
          onClick={() => setMobileSidebarOpen(false)}
          aria-label="Close navigation menu"
          className="lg:hidden rounded-lg p-1.5 text-[var(--ink-muted)] hover:bg-[var(--bg-surface-subtle)] hover:text-[var(--ink-primary)]"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Quick Assistant Trigger */}
      <div className="px-3 pb-3">
        <button
          type="button"
          onClick={() => {
            setMobileSidebarOpen(false);
            setCommandPaletteOpen(true);
          }}
          className="flex w-full items-center justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-subtle)]/70 px-3 py-2 text-xs text-[var(--ink-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--ink-primary)]"
        >
          <span className="flex items-center gap-2">
            <Search className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
            <span>Quick Assistant...</span>
          </span>
          <kbd className="font-mono-tabular rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-1.5 py-0.5 text-[10px] font-medium text-[var(--ink-muted)]">
            ⌘K
          </kbd>
        </button>
      </div>

      {/* Scrollable Nav */}
      <div className="flex-1 overflow-y-auto px-3 space-y-5 pb-4">
        <nav aria-label="Task Views" className="space-y-0.5">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNav(item.id)}
                className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-[13.5px] font-medium transition-colors ${
                  active
                    ? 'bg-[var(--accent-primary-soft)] text-[var(--accent-primary)] font-semibold'
                    : 'text-[var(--ink-secondary)] hover:bg-[var(--bg-surface-subtle)] hover:text-[var(--ink-primary)]'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Icon className="h-4 w-4 shrink-0" strokeWidth={active ? 2.2 : 1.9} />
                  <span>{item.label}</span>
                </span>
                {item.count > 0 && (
                  <span
                    className={`font-mono-tabular text-[11px] px-1.5 py-0.5 rounded-md ${
                      active
                        ? 'bg-teal-600/15 text-[var(--accent-primary)] font-semibold'
                        : 'text-[var(--ink-muted)]'
                    }`}
                  >
                    {item.count}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Studio & Insights */}
        <div>
          <p className="px-3 pb-1.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
            Studio
          </p>
          <div className="space-y-0.5">
            <button
              type="button"
              onClick={() => handleNav('focus')}
              className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-[13.5px] font-medium transition-colors ${
                activeView === 'focus'
                  ? 'bg-[var(--accent-primary-soft)] text-[var(--accent-primary)] font-semibold'
                  : 'text-[var(--ink-secondary)] hover:bg-[var(--bg-surface-subtle)] hover:text-[var(--ink-primary)]'
              }`}
            >
              <span className="flex items-center gap-2.5">
                <Timer className="h-4 w-4 shrink-0" strokeWidth={activeView === 'focus' ? 2.2 : 1.9} />
                <span>Focus Timer</span>
              </span>
              {status !== 'idle' && (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-orange-500/12 px-2 py-0.5 font-mono-tabular text-[11px] font-semibold text-[var(--accent-pulse)]">
                  <span
                    className={`h-1.5 w-1.5 rounded-full bg-[var(--accent-pulse)] ${
                      status === 'running' ? 'animate-pulse' : ''
                    }`}
                  />
                  {formatTimerSeconds(displaySeconds)}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => handleNav('insights')}
              className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-[13.5px] font-medium transition-colors ${
                activeView === 'insights'
                  ? 'bg-[var(--accent-primary-soft)] text-[var(--accent-primary)] font-semibold'
                  : 'text-[var(--ink-secondary)] hover:bg-[var(--bg-surface-subtle)] hover:text-[var(--ink-primary)]'
              }`}
            >
              <span className="flex items-center gap-2.5">
                <BarChart3
                  className="h-4 w-4 shrink-0"
                  strokeWidth={activeView === 'insights' ? 2.2 : 1.9}
                />
                <span>Insights</span>
              </span>
            </button>
          </div>
        </div>

        {/* Projects */}
        <div>
          <div className="flex items-center justify-between px-3 pb-1.5">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
              Projects
            </p>
            <button
              type="button"
              onClick={() => openProjectModal(null)}
              aria-label="Create new project"
              className="rounded-md p-1 text-[var(--ink-muted)] transition-colors hover:bg-[var(--bg-surface-subtle)] hover:text-[var(--ink-primary)]"
            >
              <Plus className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="space-y-0.5">
            {projects.length === 0 ? (
              <p className="px-3 py-2 text-xs text-[var(--ink-muted)]">No projects yet</p>
            ) : (
              projects.map((proj) => {
                const active = activeView === proj.id;
                const count = projectCounts.get(proj.id) ?? 0;
                return (
                  <div
                    key={proj.id}
                    className={`group flex items-center justify-between rounded-xl px-3 py-2 text-[13.5px] font-medium transition-colors ${
                      active
                        ? 'bg-[var(--accent-primary-soft)] text-[var(--accent-primary)] font-semibold'
                        : 'text-[var(--ink-secondary)] hover:bg-[var(--bg-surface-subtle)] hover:text-[var(--ink-primary)]'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => handleNav(proj.id)}
                      className="flex flex-1 items-center gap-2.5 text-left min-w-0"
                    >
                      <span
                        className="h-2.5 w-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: proj.color }}
                      />
                      <span className="truncate">{proj.name}</span>
                    </button>

                    <div className="flex items-center gap-1 ml-2">
                      <div className="hidden group-hover:flex items-center gap-0.5">
                        <button
                          type="button"
                          onClick={() => openProjectModal(proj)}
                          aria-label={`Edit ${proj.name}`}
                          className="rounded p-1 text-[var(--ink-muted)] hover:bg-[var(--bg-surface)] hover:text-[var(--ink-primary)]"
                        >
                          <Pencil className="h-3 w-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteProject(proj.id)}
                          aria-label={`Delete ${proj.name}`}
                          className="rounded p-1 text-[var(--ink-muted)] hover:bg-red-500/10 hover:text-red-500"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </div>
                      {count > 0 && (
                        <span className="font-mono-tabular text-[11px] text-[var(--ink-muted)] group-hover:hidden">
                          {count}
                        </span>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>

      {/* Bottom Utility Bar */}
      <div className="flex items-center justify-between border-t border-[var(--border-subtle)] px-3 py-2.5">
        <button
          type="button"
          onClick={toggleTheme}
          aria-label={`Switch to ${resolvedTheme === 'dark' ? 'light' : 'dark'} mode`}
          className="flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs font-medium text-[var(--ink-secondary)] transition-colors hover:bg-[var(--bg-surface-subtle)] hover:text-[var(--ink-primary)]"
        >
          {resolvedTheme === 'dark' ? (
            <Sun className="h-4 w-4 text-amber-400" />
          ) : (
            <Moon className="h-4 w-4" />
          )}
          <span>{resolvedTheme === 'dark' ? 'Light' : 'Dark'}</span>
        </button>

        <div className="flex items-center gap-1">
          {googleConnected && (
            <button
              type="button"
              onClick={() => void syncGoogleNow()}
              aria-label="Sync Google Calendar and Tasks"
              title="Sync Google Now"
              className="rounded-lg p-1.5 text-emerald-500 transition-colors hover:bg-[var(--bg-surface-subtle)]"
            >
              <RefreshCw className={`h-4 w-4 ${googleSyncing ? 'animate-spin' : ''}`} />
            </button>
          )}
          <button
            type="button"
            onClick={() => setShortcutsOpen(true)}
            aria-label="Keyboard shortcuts"
            className="rounded-lg p-1.5 text-[var(--ink-muted)] transition-colors hover:bg-[var(--bg-surface-subtle)] hover:text-[var(--ink-primary)]"
          >
            <Keyboard className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => setSettingsOpen(true)}
            aria-label="Settings"
            className="rounded-lg p-1.5 text-[var(--ink-muted)] transition-colors hover:bg-[var(--bg-surface-subtle)] hover:text-[var(--ink-primary)]"
          >
            <Settings className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden lg:block w-64 shrink-0 h-screen sticky top-0">
        {sidebarContent}
      </aside>

      <AnimatePresence>
        {mobileSidebarOpen && (
          <div className="fixed inset-0 z-50 lg:hidden flex">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18, ease: 'easeOut' }}
              className="fixed inset-0 bg-black/45"
              onClick={() => setMobileSidebarOpen(false)}
            />
            <motion.aside
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
              style={{ willChange: 'transform' }}
              className="relative z-10 w-72 max-w-[82vw] h-full shadow-2xl pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)] bg-[var(--bg-surface)]"
            >
              {sidebarContent}
            </motion.aside>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
