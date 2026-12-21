import { Volume2, VolumeX, Waves } from 'lucide-react';
import { useTimer } from '../../context/TimerContext';
import type { AmbientSound } from '../../types';

const SOUNDS: { id: AmbientSound; label: string }[] = [
  { id: 'off', label: 'Off' },
  { id: 'brown', label: 'Brown Noise' },
  { id: 'rain', label: 'Rain' },
  { id: 'drone', label: 'Warm Drone' },
];

export function AmbientSoundPanel() {
  const { ambientSound, setAmbientSound, ambientVolume, setAmbientVolume } = useTimer();

  return (
    <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Waves className="h-4 w-4 text-[var(--accent-primary)]" />
          <span className="text-xs font-semibold uppercase tracking-wider text-[var(--ink-secondary)]">
            Ambient Soundscape
          </span>
        </div>

        <div className="flex items-center gap-2">
          {ambientSound === 'off' ? (
            <VolumeX className="h-3.5 w-3.5 text-[var(--ink-muted)]" />
          ) : (
            <Volume2 className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
          )}
          <input
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={ambientVolume}
            onChange={(e) => setAmbientVolume(Number(e.target.value))}
            aria-label="Ambient sound volume"
            className="w-24 accent-teal-600"
          />
        </div>
      </div>

      <div className="mt-3 grid grid-cols-2 sm:grid-cols-4 gap-1.5">
        {SOUNDS.map((s) => {
          const active = ambientSound === s.id;
          return (
            <button
              key={s.id}
              type="button"
              onClick={() => setAmbientSound(s.id)}
              className={`rounded-xl px-3 py-2 text-xs font-semibold transition-all ${
                active
                  ? 'bg-[var(--accent-primary-soft)] text-[var(--accent-primary)] ring-1 ring-[var(--accent-primary)]/40'
                  : 'bg-[var(--bg-surface-subtle)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
              }`}
            >
              {s.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
