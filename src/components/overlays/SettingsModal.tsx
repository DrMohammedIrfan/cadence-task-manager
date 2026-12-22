import { AnimatePresence, motion } from 'framer-motion';
import {
  Bell,
  CalendarSync,
  Cloud,
  Copy,
  Download,
  LogOut,
  RefreshCw,
  RotateCcw,
  Sparkles,
  Trash2,
  Upload,
  Volume2,
  X,
} from 'lucide-react';
import { useRef, useState } from 'react';
import { useApp } from '../../context/AppContext';
import type { ChimeSound, ThemePreference } from '../../types';
import { playChime } from '../../utils/audio';
import { exportStateJson, parseImportJson } from '../../utils/storage';

export function SettingsModal() {
  const {
    settings,
    updateSettings,
    settingsOpen,
    setSettingsOpen,
    getFullState,
    importState,
    loadSampleData,
    resetAllData,
    addToast,
    googleConnected,
    googleSyncing,
    connectGoogle,
    disconnectGoogle,
    syncGoogleNow,
    cloudUser,
    cloudSyncStatus,
    lastCloudSyncAt,
    cloudError,
    signInCloudEmail,
    signUpCloudEmail,
    signInCloudGoogle,
    signOutCloudAccount,
    forceCloudSync,
  } = useApp();

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [authMode, setAuthMode] = useState<'signin' | 'signup'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authBusy, setAuthBusy] = useState(false);

  const handleCloudAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password) return;
    setAuthBusy(true);
    try {
      if (authMode === 'signin') {
        await signInCloudEmail(email, password);
      } else {
        await signUpCloudEmail(email, password);
      }
      setPassword('');
    } catch {
      // cloudError is displayed in UI
    } finally {
      setAuthBusy(false);
    }
  };

  const handleExport = () => {
    const json = exportStateJson(getFullState());
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `cadence-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    addToast('Backup exported as JSON');
  };

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const parsed = parseImportJson(String(reader.result ?? ''));
      if (parsed) {
        importState(parsed);
      } else {
        addToast('Invalid backup file format');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleEnableNotifications = async () => {
    if (typeof Notification === 'undefined') {
      addToast('Browser notifications are not supported here');
      return;
    }
    const perm = await Notification.requestPermission();
    if (perm === 'granted') {
      updateSettings({ notificationsEnabled: true });
      addToast('Desktop notifications enabled');
    } else {
      updateSettings({ notificationsEnabled: false });
      addToast('Notification permission denied');
    }
  };

  const copyQuickAddUrl = async () => {
    const url = `${window.location.origin}/?quickadd=`;
    try {
      await navigator.clipboard.writeText(url);
      addToast('Copied Quick Capture URL');
    } catch {
      addToast(url);
    }
  };

  return (
    <AnimatePresence>
      {settingsOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16, ease: 'easeOut' }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4"
          onClick={() => setSettingsOpen(false)}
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
            aria-label="Settings"
            className="w-full max-w-lg max-h-[88vh] flex flex-col overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-2xl"
          >
        <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-5 py-4">
          <h2 className="text-base font-bold text-[var(--ink-primary)]">Settings</h2>
          <button
            type="button"
            onClick={() => setSettingsOpen(false)}
            aria-label="Close settings"
            className="rounded-lg p-1.5 text-[var(--ink-muted)] hover:bg-[var(--bg-surface-subtle)] hover:text-[var(--ink-primary)]"
          >
            <X className="h-4.5 w-4.5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-6">
          {/* Cloud Sync (Cross-Device) */}
          <section className="space-y-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--accent-primary-soft)]/35 p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Cloud className="h-4 w-4 text-[var(--accent-primary)]" />
                <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--ink-primary)]">
                  Cloud Sync (Cross-Device)
                </h3>
              </div>
              <span
                className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                  cloudUser
                    ? cloudSyncStatus === 'error'
                      ? 'bg-red-500/15 text-red-500'
                      : 'bg-emerald-500/15 text-emerald-500'
                    : 'bg-[var(--bg-surface)] text-[var(--ink-muted)]'
                }`}
              >
                {cloudUser
                  ? cloudSyncStatus === 'syncing'
                    ? 'Syncing...'
                    : cloudSyncStatus === 'error'
                      ? 'Sync Error'
                      : 'Live Sync Active'
                  : 'Not Signed In'}
              </span>
            </div>

            {cloudUser ? (
              <div className="space-y-3">
                <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2.5 text-xs">
                  <p className="font-semibold text-[var(--ink-primary)] truncate">
                    {cloudUser.email || 'Signed in'}
                  </p>
                  <p className="mt-0.5 text-[11px] text-[var(--ink-muted)]">
                    {lastCloudSyncAt
                      ? `Last synced ${new Date(lastCloudSyncAt).toLocaleTimeString([], {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}`
                      : 'Real-time Firestore sync enabled'}
                  </p>
                </div>

                {cloudError && (
                  <p className="text-[11px] font-medium text-red-500">{cloudError}</p>
                )}

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => void forceCloudSync()}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent-primary)] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[var(--accent-primary-hover)]"
                  >
                    <RefreshCw
                      className={`h-3.5 w-3.5 ${cloudSyncStatus === 'syncing' ? 'animate-spin' : ''}`}
                    />
                    Sync Now
                  </button>
                  <button
                    type="button"
                    onClick={() => void signOutCloudAccount()}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-semibold text-[var(--ink-secondary)] hover:text-red-500"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    Sign Out
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                <p className="text-[11px] text-[var(--ink-secondary)]">
                  Sign in with the same account on your Mac, Android APK, and Web PWA to sync
                  tasks, subtasks, habits, and focus sessions automatically.
                </p>

                <div className="inline-flex rounded-xl bg-[var(--bg-surface)] p-0.5 border border-[var(--border-subtle)] text-xs font-semibold">
                  <button
                    type="button"
                    onClick={() => setAuthMode('signin')}
                    className={`rounded-lg px-3 py-1 transition-colors ${
                      authMode === 'signin'
                        ? 'bg-[var(--accent-primary)] text-white'
                        : 'text-[var(--ink-secondary)]'
                    }`}
                  >
                    Sign In
                  </button>
                  <button
                    type="button"
                    onClick={() => setAuthMode('signup')}
                    className={`rounded-lg px-3 py-1 transition-colors ${
                      authMode === 'signup'
                        ? 'bg-[var(--accent-primary)] text-white'
                        : 'text-[var(--ink-secondary)]'
                    }`}
                  >
                    Create Account
                  </button>
                </div>

                <form onSubmit={handleCloudAuthSubmit} className="space-y-2">
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Email address"
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-xs text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:border-[var(--accent-primary)] focus:outline-none"
                  />
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Password (min 6 chars)"
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-xs text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:border-[var(--accent-primary)] focus:outline-none"
                  />
                  {cloudError && (
                    <p className="text-[11px] font-medium text-red-500">{cloudError}</p>
                  )}
                  <div className="flex flex-wrap items-center gap-2 pt-0.5">
                    <button
                      type="submit"
                      disabled={authBusy}
                      className="rounded-xl bg-[var(--accent-primary)] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[var(--accent-primary-hover)] disabled:opacity-50"
                    >
                      {authBusy
                        ? 'Please wait...'
                        : authMode === 'signin'
                          ? 'Sign In'
                          : 'Create Account'}
                    </button>
                    {!(typeof window !== 'undefined' && 'Capacitor' in window) && (
                      <button
                        type="button"
                        onClick={() => void signInCloudGoogle()}
                        className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-1.5 text-xs font-semibold text-[var(--ink-primary)] hover:bg-[var(--bg-surface-subtle)]"
                      >
                        Continue with Google
                      </button>
                    )}
                  </div>
                </form>
              </div>
            )}
          </section>

          {/* Appearance */}
          <section className="space-y-2.5">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
              Appearance
            </h3>
            <div className="grid grid-cols-3 gap-2">
              {(['light', 'dark', 'system'] as ThemePreference[]).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => updateSettings({ theme: t })}
                  className={`rounded-xl border px-3 py-2 text-xs font-semibold capitalize transition-colors ${
                    settings.theme === t
                      ? 'border-[var(--accent-primary)] bg-[var(--accent-primary-soft)] text-[var(--accent-primary)]'
                      : 'border-[var(--border-subtle)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
          </section>

          {/* Google Calendar & Tasks Sync */}
          <section className="space-y-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-subtle)]/35 p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <CalendarSync className="h-4 w-4 text-[var(--accent-primary)]" />
                <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--ink-primary)]">
                  Google Calendar &amp; Tasks Sync
                </h3>
              </div>
              <span
                className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                  googleConnected
                    ? 'bg-emerald-500/15 text-emerald-500'
                    : 'bg-[var(--bg-surface)] text-[var(--ink-muted)]'
                }`}
              >
                {googleConnected ? 'Connected' : 'Local Only'}
              </span>
            </div>

            <div className="space-y-1.5">
              <label className="block text-[11px] font-medium text-[var(--ink-secondary)]">
                Google OAuth 2.0 Client ID (Web Application)
              </label>
              <input
                type="text"
                value={settings.googleSync.clientId}
                onChange={(e) =>
                  updateSettings({
                    googleSync: { ...settings.googleSync, clientId: e.target.value },
                  })
                }
                placeholder="1234567890-abc...apps.googleusercontent.com"
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 font-mono-tabular text-xs text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:border-[var(--accent-primary)] focus:outline-none"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {!googleConnected ? (
                <button
                  type="button"
                  onClick={() => void connectGoogle()}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent-primary)] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[var(--accent-primary-hover)]"
                >
                  Connect Google Account
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => void syncGoogleNow()}
                    disabled={googleSyncing}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent-primary)] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[var(--accent-primary-hover)]"
                  >
                    <RefreshCw className={`h-3.5 w-3.5 ${googleSyncing ? 'animate-spin' : ''}`} />
                    Sync Now
                  </button>
                  <button
                    type="button"
                    onClick={disconnectGoogle}
                    className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-semibold text-[var(--ink-secondary)] hover:text-red-500"
                  >
                    Disconnect
                  </button>
                </>
              )}
            </div>

            <div className="space-y-1.5 pt-1 text-xs">
              <label className="flex items-center justify-between">
                <span className="text-[var(--ink-secondary)]">Sync Google Calendar events</span>
                <input
                  type="checkbox"
                  checked={settings.googleSync.syncCalendar}
                  onChange={(e) =>
                    updateSettings({
                      googleSync: { ...settings.googleSync, syncCalendar: e.target.checked },
                    })
                  }
                  className="h-4 w-4 accent-teal-600"
                />
              </label>
              <label className="flex items-center justify-between">
                <span className="text-[var(--ink-secondary)]">Two-way sync Google Tasks</span>
                <input
                  type="checkbox"
                  checked={settings.googleSync.syncTasks}
                  onChange={(e) =>
                    updateSettings({
                      googleSync: { ...settings.googleSync, syncTasks: e.target.checked },
                    })
                  }
                  className="h-4 w-4 accent-teal-600"
                />
              </label>
              <label className="flex items-center justify-between">
                <span className="text-[var(--ink-secondary)]">Show offline Demo Calendar events</span>
                <input
                  type="checkbox"
                  checked={settings.googleSync.useDemoCalendar}
                  onChange={(e) =>
                    updateSettings({
                      googleSync: { ...settings.googleSync, useDemoCalendar: e.target.checked },
                    })
                  }
                  className="h-4 w-4 accent-teal-600"
                />
              </label>
            </div>

            <p className="text-[11px] leading-relaxed text-[var(--ink-muted)]">
              Setup: Create a free OAuth Web Client ID in Google Cloud Console, enable Calendar &amp;
              Tasks APIs, and add <code className="font-mono-tabular">{window.location.origin}</code>{' '}
              to Authorized JavaScript Origins.
            </p>
          </section>

          {/* Pomodoro Durations */}
          <section className="space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
              Pomodoro Durations (Minutes)
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {[
                { label: 'Focus', key: 'pomodoroMinutes' as const, min: 1, max: 120 },
                { label: 'Short Break', key: 'shortBreakMinutes' as const, min: 1, max: 45 },
                { label: 'Long Break', key: 'longBreakMinutes' as const, min: 1, max: 60 },
                { label: 'Interval', key: 'longBreakInterval' as const, min: 2, max: 8 },
              ].map((item) => (
                <label
                  key={item.key}
                  className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-subtle)]/50 p-2.5"
                >
                  <span className="block text-[11px] font-medium text-[var(--ink-muted)]">
                    {item.label}
                  </span>
                  <input
                    type="number"
                    min={item.min}
                    max={item.max}
                    value={settings[item.key]}
                    onChange={(e) =>
                      updateSettings({
                        [item.key]: Math.max(item.min, Number(e.target.value) || item.min),
                      })
                    }
                    className="mt-1 w-full bg-transparent font-mono-tabular text-sm font-bold text-[var(--ink-primary)] focus:outline-none"
                  />
                </label>
              ))}
            </div>

            <div className="flex flex-col gap-2 pt-1">
              <label className="flex items-center justify-between rounded-xl border border-[var(--border-subtle)] px-3.5 py-2.5 text-xs font-medium text-[var(--ink-primary)]">
                <span>Auto-start breaks after focus</span>
                <input
                  type="checkbox"
                  checked={settings.autoStartBreaks}
                  onChange={(e) => updateSettings({ autoStartBreaks: e.target.checked })}
                  className="h-4 w-4 accent-teal-600"
                />
              </label>
              <label className="flex items-center justify-between rounded-xl border border-[var(--border-subtle)] px-3.5 py-2.5 text-xs font-medium text-[var(--ink-primary)]">
                <span>Auto-start next focus after break</span>
                <input
                  type="checkbox"
                  checked={settings.autoStartPomodoros}
                  onChange={(e) => updateSettings({ autoStartPomodoros: e.target.checked })}
                  className="h-4 w-4 accent-teal-600"
                />
              </label>
            </div>
          </section>

          {/* Sound, Alerts & OS Quick Capture */}
          <section className="space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
              Sound, Alerts &amp; Quick Capture
            </h3>
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--border-subtle)] px-3.5 py-2.5">
              <div className="flex items-center gap-2 text-xs font-medium text-[var(--ink-primary)]">
                <Volume2 className="h-4 w-4 text-[var(--ink-muted)]" />
                <span>Completion Chime</span>
              </div>
              <div className="flex items-center gap-2">
                <select
                  value={settings.chimeSound}
                  onChange={(e) => updateSettings({ chimeSound: e.target.value as ChimeSound })}
                  className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface-subtle)] px-2.5 py-1 text-xs font-medium text-[var(--ink-primary)]"
                >
                  <option value="bell">Soft Bell</option>
                  <option value="marimba">Warm Marimba</option>
                  <option value="pulse">Digital Pulse</option>
                  <option value="mute">Muted</option>
                </select>
                <button
                  type="button"
                  onClick={() => playChime(settings.chimeSound)}
                  className="rounded-lg bg-[var(--bg-surface-subtle)] px-2.5 py-1 text-xs font-semibold text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
                >
                  Test
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between rounded-xl border border-[var(--border-subtle)] px-3.5 py-2.5">
              <div className="flex items-center gap-2 text-xs font-medium text-[var(--ink-primary)]">
                <Bell className="h-4 w-4 text-[var(--ink-muted)]" />
                <span>Browser Notifications</span>
              </div>
              <button
                type="button"
                onClick={handleEnableNotifications}
                className="rounded-lg bg-[var(--bg-surface-subtle)] px-3 py-1 text-xs font-semibold text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
              >
                {settings.notificationsEnabled ? 'Enabled' : 'Enable'}
              </button>
            </div>

            <div className="flex items-center justify-between rounded-xl border border-[var(--border-subtle)] px-3.5 py-2.5">
              <div className="min-w-0 pr-2">
                <p className="text-xs font-medium text-[var(--ink-primary)]">
                  OS / Raycast Quick Capture URL
                </p>
                <p className="truncate font-mono-tabular text-[11px] text-[var(--ink-muted)]">
                  {window.location.origin}/?quickadd=...
                </p>
              </div>
              <button
                type="button"
                onClick={() => void copyQuickAddUrl()}
                className="inline-flex items-center gap-1 rounded-lg bg-[var(--bg-surface-subtle)] px-3 py-1 text-xs font-semibold text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] shrink-0"
              >
                <Copy className="h-3 w-3" />
                Copy
              </button>
            </div>
          </section>

          {/* Local Data & Backup */}
          <section className="space-y-2.5">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
              Offline Data &amp; Backup
            </h3>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={handleExport}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-subtle)]/50 px-3 py-2 text-xs font-semibold text-[var(--ink-primary)] hover:bg-[var(--bg-surface-subtle)]"
              >
                <Download className="h-3.5 w-3.5" />
                Export JSON
              </button>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-subtle)]/50 px-3 py-2 text-xs font-semibold text-[var(--ink-primary)] hover:bg-[var(--bg-surface-subtle)]"
              >
                <Upload className="h-3.5 w-3.5" />
                Import JSON
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept=".json,application/json"
                onChange={handleImportFile}
                className="hidden"
              />
              <button
                type="button"
                onClick={loadSampleData}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-subtle)]/50 px-3 py-2 text-xs font-semibold text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
              >
                <Sparkles className="h-3.5 w-3.5" />
                Load Sample Data
              </button>
              <button
                type="button"
                onClick={() => {
                  resetAllData();
                  setSettingsOpen(false);
                }}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-red-500/30 bg-red-500/5 px-3 py-2 text-xs font-semibold text-red-500 hover:bg-red-500/15"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Reset All Data
              </button>
            </div>
            <p className="flex items-center gap-1.5 text-[11px] text-[var(--ink-muted)] pt-1">
              <RotateCcw className="h-3 w-3 shrink-0" />
              All tasks and sessions stay offline in localStorage + IndexedDB unless synced.
            </p>
          </section>
        </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
