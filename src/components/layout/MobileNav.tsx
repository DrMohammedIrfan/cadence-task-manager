import { BarChart3, CalendarClock, Menu, Sun, Timer } from 'lucide-react';
import { useApp } from '../../context/AppContext';

export function MobileNav() {
  const { activeView, setActiveView, setMobileSidebarOpen } = useApp();

  const items = [
    { id: 'today', label: 'Today', icon: Sun },
    { id: 'planner', label: 'Planner', icon: CalendarClock },
    { id: 'focus', label: 'Focus', icon: Timer },
    { id: 'insights', label: 'Insights', icon: BarChart3 },
  ];

  return (
    <nav
      aria-label="Mobile Navigation"
      className="lg:hidden fixed bottom-0 inset-x-0 z-40 border-t border-[var(--border-subtle)] bg-[var(--bg-surface)]/95 px-2 pt-1.5 pb-[max(0.375rem,env(safe-area-inset-bottom))] flex items-center justify-around"
    >
      {items.map((item) => {
        const Icon = item.icon;
        const active = activeView === item.id;
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => setActiveView(item.id)}
            className={`flex flex-col items-center justify-center gap-0.5 rounded-xl px-3 py-1.5 min-w-[56px] text-[11px] font-medium transition-colors ${
              active ? 'text-[var(--accent-primary)]' : 'text-[var(--ink-muted)]'
            }`}
          >
            <Icon className="h-5 w-5" strokeWidth={active ? 2.2 : 1.8} />
            <span>{item.label}</span>
          </button>
        );
      })}
      <button
        type="button"
        onClick={() => setMobileSidebarOpen(true)}
        className="flex flex-col items-center justify-center gap-0.5 rounded-xl px-3 py-1.5 min-w-[56px] text-[11px] font-medium text-[var(--ink-muted)]"
      >
        <Menu className="h-5 w-5" strokeWidth={1.8} />
        <span>Menu</span>
      </button>
    </nav>
  );
}
