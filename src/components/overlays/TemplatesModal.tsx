import { AnimatePresence, motion } from 'framer-motion';
import { LayoutTemplate, Plus, Trash2, X } from 'lucide-react';
import { useState } from 'react';
import { useApp } from '../../context/AppContext';

export function TemplatesModal() {
  const {
    templates,
    templatesOpen,
    setTemplatesOpen,
    applyTemplate,
    addTemplate,
    deleteTemplate,
  } = useApp();

  const [name, setName] = useState('');
  const [title, setTitle] = useState('');
  const [subtasksText, setSubtasksText] = useState('');

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !title.trim()) return;
    const subtasks = subtasksText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    addTemplate({
      name: name.trim(),
      title: title.trim(),
      notes: '',
      priority: 'medium',
      estimatedPomodoros: 1,
      subtasks,
      tags: ['template'],
    });
    setName('');
    setTitle('');
    setSubtasksText('');
  };

  return (
    <AnimatePresence>
      {templatesOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16, ease: 'easeOut' }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4"
          onClick={() => setTemplatesOpen(false)}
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
            aria-label="Task Templates"
            className="w-full max-w-lg max-h-[85vh] flex flex-col overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-2xl"
          >
        <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-5 py-4">
          <div className="flex items-center gap-2">
            <LayoutTemplate className="h-4.5 w-4.5 text-[var(--accent-primary)]" />
            <h2 className="text-base font-bold text-[var(--ink-primary)]">Task Templates</h2>
          </div>
          <button
            type="button"
            onClick={() => setTemplatesOpen(false)}
            aria-label="Close templates"
            className="rounded-lg p-1 text-[var(--ink-muted)] hover:bg-[var(--bg-surface-subtle)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          <div className="space-y-2.5">
            {templates.map((tpl) => (
              <div
                key={tpl.id}
                className="flex items-start justify-between gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-subtle)]/40 p-3.5"
              >
                <div className="min-w-0 space-y-1">
                  <p className="text-sm font-bold text-[var(--ink-primary)]">{tpl.name}</p>
                  <p className="text-xs text-[var(--ink-secondary)] truncate">{tpl.title}</p>
                  {tpl.subtasks.length > 0 && (
                    <p className="font-mono-tabular text-[11px] text-[var(--ink-muted)]">
                      {tpl.subtasks.length} checklist items • {tpl.estimatedPomodoros} pomos
                    </p>
                  )}
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      applyTemplate(tpl.id);
                      setTemplatesOpen(false);
                    }}
                    className="rounded-xl bg-[var(--accent-primary)] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[var(--accent-primary-hover)]"
                  >
                    Use
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteTemplate(tpl.id)}
                    aria-label={`Delete ${tpl.name}`}
                    className="rounded-lg p-1.5 text-[var(--ink-muted)] hover:text-red-500"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          <form
            onSubmit={handleCreate}
            className="rounded-xl border border-[var(--border-subtle)] p-3.5 space-y-2.5"
          >
            <p className="text-xs font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
              Create New Template
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Template name (e.g. Sprint Prep)"
                className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-subtle)]/50 px-3 py-1.5 text-xs text-[var(--ink-primary)] focus:border-[var(--accent-primary)] focus:outline-none"
              />
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Task title"
                className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-subtle)]/50 px-3 py-1.5 text-xs text-[var(--ink-primary)] focus:border-[var(--accent-primary)] focus:outline-none"
              />
            </div>
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={subtasksText}
                onChange={(e) => setSubtasksText(e.target.value)}
                placeholder="Subtasks (comma-separated)..."
                className="flex-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-subtle)]/50 px-3 py-1.5 text-xs text-[var(--ink-primary)] focus:border-[var(--accent-primary)] focus:outline-none"
              />
              <button
                type="submit"
                disabled={!name.trim() || !title.trim()}
                className="inline-flex items-center gap-1 rounded-xl bg-[var(--ink-primary)] px-3 py-1.5 text-xs font-semibold text-[var(--bg-surface)] disabled:opacity-40"
              >
                <Plus className="h-3.5 w-3.5" />
                Save
              </button>
            </div>
          </form>
        </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
