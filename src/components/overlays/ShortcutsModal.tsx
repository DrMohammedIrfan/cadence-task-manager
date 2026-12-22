import { AnimatePresence, motion } from 'framer-motion';
import { X } from 'lucide-react';
import { useApp } from '../../context/AppContext';

const SHORTCUTS = [
  { keys: ['⌘', 'K'], desc: 'Open Quick Assistant & Search' },
  { keys: ['N'], desc: 'Quick-add a new task' },
  { keys: ['Space'], desc: 'Start / Pause timer (in Focus Studio)' },
  { keys: ['1 – 4'], desc: 'Switch Today / Inbox / Upcoming / All' },
  { keys: ['5'], desc: 'Open Focus Timer' },
  { keys: ['6'], desc: 'Open Insights' },
  { keys: ['7'], desc: 'Open Day Planner' },
  { keys: ['?'], desc: 'Show keyboard shortcuts' },
  { keys: ['Esc'], desc: 'Close drawer or modal' },
];

export function ShortcutsModal() {
  const { shortcutsOpen, setShortcutsOpen } = useApp();

  return (
    <AnimatePresence>
      {shortcutsOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16, ease: 'easeOut' }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4"
          onClick={() => setShortcutsOpen(false)}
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
            aria-label="Keyboard Shortcuts"
            className="w-full max-w-md rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 shadow-2xl space-y-4"
          >
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-[var(--ink-primary)]">Keyboard Shortcuts</h2>
          <button
            type="button"
            onClick={() => setShortcutsOpen(false)}
            aria-label="Close shortcuts"
            className="rounded-lg p-1 text-[var(--ink-muted)] hover:bg-[var(--bg-surface-subtle)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="divide-y divide-[var(--border-subtle)]">
          {SHORTCUTS.map((s) => (
            <div key={s.desc} className="flex items-center justify-between py-2.5 text-sm">
              <span className="text-[var(--ink-secondary)]">{s.desc}</span>
              <div className="flex items-center gap-1">
                {s.keys.map((k) => (
                  <kbd
                    key={k}
                    className="font-mono-tabular rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface-subtle)] px-2 py-0.5 text-xs font-semibold text-[var(--ink-primary)]"
                  >
                    {k}
                  </kbd>
                ))}
              </div>
            </div>
          ))}
        </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
