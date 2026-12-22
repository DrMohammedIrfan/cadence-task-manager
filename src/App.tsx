import { motion } from 'framer-motion';
import { Menu, Search } from 'lucide-react';
import { useCallback, useEffect, useRef } from 'react';
import { FocusStudio } from './components/focus/FocusStudio';
import { InsightsView } from './components/insights/InsightsView';
import { MiniTimerBar } from './components/layout/MiniTimerBar';
import { MobileNav } from './components/layout/MobileNav';
import { Sidebar } from './components/layout/Sidebar';
import { CommandPalette } from './components/overlays/CommandPalette';
import { DailyReviewModal } from './components/overlays/DailyReviewModal';
import { ProjectModal } from './components/overlays/ProjectModal';
import { SettingsModal } from './components/overlays/SettingsModal';
import { ShortcutsModal } from './components/overlays/ShortcutsModal';
import { TemplatesModal } from './components/overlays/TemplatesModal';
import { ToastContainer } from './components/overlays/ToastContainer';
import { DayPlannerView } from './components/planner/DayPlannerView';
import { TaskDetailDrawer } from './components/tasks/TaskDetailDrawer';
import { TaskWorkspace } from './components/tasks/TaskWorkspace';
import { AppProvider, useApp } from './context/AppContext';
import { TimerProvider, useTimer } from './context/TimerContext';

function AppShell() {
  const {
    activeView,
    setActiveView,
    setSelectedTaskId,
    setCommandPaletteOpen,
    setSettingsOpen,
    setShortcutsOpen,
    setDailyReviewOpen,
    setTemplatesOpen,
    closeProjectModal,
    setMobileSidebarOpen,
    cloudUser,
    cloudSyncStatus,
  } = useApp();
  const { toggle, setIsFullscreenFocus } = useTimer();

  const quickAddRef = useRef<HTMLInputElement>(null);

  const focusQuickAdd = useCallback(() => {
    if (
      activeView === 'focus' ||
      activeView === 'insights' ||
      activeView === 'completed' ||
      activeView === 'planner'
    ) {
      setActiveView('today');
    }
    window.setTimeout(() => {
      quickAddRef.current?.focus();
    }, 50);
  }, [activeView, setActiveView]);

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCommandPaletteOpen((open) => !open);
        return;
      }

      if (e.key === 'Escape') {
        setCommandPaletteOpen(false);
        setSettingsOpen(false);
        setShortcutsOpen(false);
        setDailyReviewOpen(false);
        setTemplatesOpen(false);
        closeProjectModal();
        setSelectedTaskId(null);
        setIsFullscreenFocus(false);
        return;
      }

      const target = e.target as HTMLElement | null;
      const isTyping =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);

      if (isTyping) return;

      if (e.key.toLowerCase() === 'n') {
        e.preventDefault();
        focusQuickAdd();
      } else if (e.key === '?') {
        e.preventDefault();
        setShortcutsOpen((o) => !o);
      } else if (e.key === ' ' && activeView === 'focus') {
        e.preventDefault();
        toggle();
      } else if (e.key === '1') {
        setActiveView('today');
      } else if (e.key === '2') {
        setActiveView('inbox');
      } else if (e.key === '3') {
        setActiveView('upcoming');
      } else if (e.key === '4') {
        setActiveView('all');
      } else if (e.key === '5') {
        setActiveView('focus');
      } else if (e.key === '6') {
        setActiveView('insights');
      } else if (e.key === '7') {
        setActiveView('planner');
      }
    };

    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [
    activeView,
    focusQuickAdd,
    setActiveView,
    setCommandPaletteOpen,
    setSettingsOpen,
    setShortcutsOpen,
    setDailyReviewOpen,
    setTemplatesOpen,
    closeProjectModal,
    setSelectedTaskId,
    setIsFullscreenFocus,
    toggle,
  ]);

  return (
    <div className="flex min-h-screen bg-[var(--bg-canvas)] text-[var(--ink-primary)]">
      <Sidebar />

      <div className="flex flex-1 flex-col min-w-0">
        <header className="sticky top-0 z-30 flex items-center justify-between gap-3 border-b border-[var(--border-subtle)] bg-[var(--bg-canvas)]/92 px-4 sm:px-8 pb-3 pt-[max(0.75rem,env(safe-area-inset-top))]">
          <div className="flex items-center gap-2.5 lg:hidden">
            <button
              type="button"
              onClick={() => setMobileSidebarOpen(true)}
              aria-label="Open menu"
              className="rounded-xl p-1.5 text-[var(--ink-secondary)] hover:bg-[var(--bg-surface-subtle)]"
            >
              <Menu className="h-5 w-5" />
            </button>
            <span className="text-sm font-bold tracking-tight">Cadence</span>
          </div>

          <button
            type="button"
            onClick={() => setSettingsOpen(true)}
            className="hidden lg:inline-flex items-center gap-2 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1 text-xs text-[var(--ink-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--ink-primary)]"
          >
            <span
              className={`inline-block h-2 w-2 rounded-full ${
                cloudUser
                  ? cloudSyncStatus === 'error'
                    ? 'bg-red-500'
                    : cloudSyncStatus === 'syncing'
                      ? 'bg-amber-400 animate-pulse'
                      : 'bg-emerald-500'
                  : 'bg-[var(--ink-muted)]'
              }`}
            />
            <span>
              {cloudUser
                ? cloudSyncStatus === 'syncing'
                  ? 'Cloud Syncing...'
                  : cloudSyncStatus === 'error'
                    ? 'Sync Error'
                    : 'Cloud Synced'
                : 'Local only • Sign in to sync'}
            </span>
          </button>

          <div className="flex items-center gap-2 ml-auto">
            <MiniTimerBar />
            <button
              type="button"
              onClick={() => setCommandPaletteOpen(true)}
              aria-label="Open quick assistant"
              className="lg:hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-2 text-[var(--ink-secondary)]"
            >
              <Search className="h-4 w-4" />
            </button>
          </div>
        </header>

        <main className="flex-1 px-4 sm:px-8 py-6 pb-28 lg:pb-12">
          <motion.div
            key={activeView}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
          >
            {activeView === 'focus' ? (
              <FocusStudio />
            ) : activeView === 'insights' ? (
              <InsightsView />
            ) : activeView === 'planner' ? (
              <DayPlannerView />
            ) : (
              <TaskWorkspace quickAddRef={quickAddRef} />
            )}
          </motion.div>
        </main>
      </div>

      <MobileNav />
      <TaskDetailDrawer />
      <CommandPalette onQuickAddFocus={focusQuickAdd} />
      <SettingsModal />
      <ProjectModal />
      <ShortcutsModal />
      <DailyReviewModal />
      <TemplatesModal />
      <ToastContainer />
    </div>
  );
}

export function App() {
  return (
    <AppProvider>
      <TimerProvider>
        <AppShell />
      </TimerProvider>
    </AppProvider>
  );
}

export default App;
