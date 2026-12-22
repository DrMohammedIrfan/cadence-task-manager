import { AnimatePresence, motion } from 'framer-motion';
import { X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useApp } from '../../context/AppContext';

const SWATCHES = [
  '#0D9488',
  '#EA580C',
  '#6366F1',
  '#0EA5E9',
  '#EC4899',
  '#10B981',
  '#F59E0B',
  '#8B5CF6',
];

export function ProjectModal() {
  const { projectModal, closeProjectModal, addProject, updateProject } = useApp();
  const [name, setName] = useState('');
  const [color, setColor] = useState(SWATCHES[0]);

  useEffect(() => {
    if (projectModal.open) {
      setName(projectModal.editingProject?.name ?? '');
      setColor(projectModal.editingProject?.color ?? SWATCHES[0]);
    }
  }, [projectModal]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    if (projectModal.editingProject) {
      updateProject(projectModal.editingProject.id, { name: name.trim(), color });
    } else {
      addProject(name, color);
    }
    closeProjectModal();
  };

  return (
    <AnimatePresence>
      {projectModal.open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16, ease: 'easeOut' }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4"
          onClick={closeProjectModal}
        >
          <motion.form
            initial={{ opacity: 0, scale: 0.96, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: 6 }}
            transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
            style={{ willChange: 'transform, opacity' }}
            onSubmit={handleSubmit}
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-label={projectModal.editingProject ? 'Edit Project' : 'New Project'}
            className="w-full max-w-sm rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 shadow-2xl space-y-4"
          >
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-[var(--ink-primary)]">
            {projectModal.editingProject ? 'Edit Project' : 'New Project'}
          </h2>
          <button
            type="button"
            onClick={closeProjectModal}
            aria-label="Close project modal"
            className="rounded-lg p-1 text-[var(--ink-muted)] hover:bg-[var(--bg-surface-subtle)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-[var(--ink-secondary)]">Project Name</label>
          <input
            type="text"
            autoFocus
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Design System"
            className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-subtle)]/50 px-3 py-2 text-sm font-medium text-[var(--ink-primary)] focus:border-[var(--accent-primary)] focus:outline-none"
          />
        </div>

        <div className="space-y-2">
          <label className="text-xs font-semibold text-[var(--ink-secondary)]">Color</label>
          <div className="flex flex-wrap gap-2">
            {SWATCHES.map((swatch) => (
              <button
                key={swatch}
                type="button"
                onClick={() => setColor(swatch)}
                aria-label={`Select color ${swatch}`}
                className={`h-7 w-7 rounded-full transition-transform ${
                  color === swatch ? 'scale-110 ring-2 ring-offset-2 ring-[var(--ink-primary)]' : ''
                }`}
                style={{ backgroundColor: swatch }}
              />
            ))}
          </div>
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={closeProjectModal}
            className="rounded-xl px-3.5 py-2 text-xs font-semibold text-[var(--ink-secondary)] hover:bg-[var(--bg-surface-subtle)]"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={!name.trim()}
            className="rounded-xl bg-[var(--accent-primary)] px-4 py-2 text-xs font-semibold text-white hover:bg-[var(--accent-primary-hover)] disabled:opacity-40"
          >
            {projectModal.editingProject ? 'Save Changes' : 'Create Project'}
          </button>
        </div>
          </motion.form>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
