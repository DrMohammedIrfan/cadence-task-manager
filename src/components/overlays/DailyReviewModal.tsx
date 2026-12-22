import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, CheckCircle2, Clock, MoonStar, X } from 'lucide-react';
import { useMemo } from 'react';
import { useApp } from '../../context/AppContext';
import { formatDuration, getTodayStr, isOverdue, isToday, toLocalDateStr } from '../../utils/dates';

export function DailyReviewModal() {
  const {
    tasks,
    sessions,
    dailyReviewOpen,
    setDailyReviewOpen,
    rolloverToTomorrow,
  } = useApp();

  const todayStr = getTodayStr();

  const summary = useMemo(() => {
    const completedToday = tasks.filter(
      (t) => t.completed && t.completedAt && toLocalDateStr(new Date(t.completedAt)) === todayStr
    );
    const remainingToday = tasks.filter(
      (t) => !t.completed && (isToday(t.dueDate) || isOverdue(t.dueDate))
    );
    const focusSeconds = sessions
      .filter((s) => toLocalDateStr(new Date(s.completedAt)) === todayStr)
      .reduce((acc, s) => acc + s.durationSeconds, 0);

    return { completedToday, remainingToday, focusSeconds };
  }, [tasks, sessions, todayStr]);

  return (
    <AnimatePresence>
      {dailyReviewOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16, ease: 'easeOut' }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4"
          onClick={() => setDailyReviewOpen(false)}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: 6 }}
            transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
            style={{ willChange: 'transform, opacity' }}
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-label="Evening Review"
            className="w-full max-w-md rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 shadow-2xl space-y-5"
          >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <MoonStar className="h-5 w-5 text-amber-500" />
            <h2 className="text-base font-bold text-[var(--ink-primary)]">Evening Shutdown</h2>
          </div>
          <button
            type="button"
            onClick={() => setDailyReviewOpen(false)}
            aria-label="Close evening review"
            className="rounded-lg p-1 text-[var(--ink-muted)] hover:bg-[var(--bg-surface-subtle)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-subtle)]/50 p-3.5">
            <div className="flex items-center gap-1.5 text-xs text-[var(--ink-muted)]">
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
              Completed Today
            </div>
            <p className="mt-1 font-mono-tabular text-2xl font-bold text-[var(--ink-primary)]">
              {summary.completedToday.length}
            </p>
          </div>
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-subtle)]/50 p-3.5">
            <div className="flex items-center gap-1.5 text-xs text-[var(--ink-muted)]">
              <Clock className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
              Focus Logged
            </div>
            <p className="mt-1 font-mono-tabular text-2xl font-bold text-[var(--ink-primary)]">
              {formatDuration(summary.focusSeconds)}
            </p>
          </div>
        </div>

        <div className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
            Remaining Today ({summary.remainingToday.length})
          </p>
          {summary.remainingToday.length === 0 ? (
            <p className="rounded-xl bg-emerald-500/10 px-3 py-3 text-xs font-medium text-emerald-600 dark:text-emerald-400">
              Everything scheduled for today is complete. Great work!
            </p>
          ) : (
            <div className="max-h-40 overflow-y-auto space-y-1.5 pr-1">
              {summary.remainingToday.map((t) => (
                <div
                  key={t.id}
                  className="rounded-xl border border-[var(--border-subtle)] px-3 py-2 text-xs font-medium text-[var(--ink-primary)] truncate"
                >
                  {t.title}
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="flex items-center justify-end gap-2 pt-1">
          <button
            type="button"
            onClick={() => setDailyReviewOpen(false)}
            className="rounded-xl px-3.5 py-2 text-xs font-semibold text-[var(--ink-secondary)] hover:bg-[var(--bg-surface-subtle)]"
          >
            Close
          </button>
          {summary.remainingToday.length > 0 && (
            <button
              type="button"
              onClick={() => {
                rolloverToTomorrow();
                setDailyReviewOpen(false);
              }}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent-primary)] px-4 py-2 text-xs font-semibold text-white hover:bg-[var(--accent-primary-hover)]"
            >
              Roll Over to Tomorrow
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
