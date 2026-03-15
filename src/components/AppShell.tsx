import { NavLink, Outlet } from 'react-router-dom';
import {
  LayoutDashboard, Map, MessageSquare,
  BarChart3, Zap, Users,
} from 'lucide-react';
import { useAppState } from '../hooks/useAppState';
import aetnaLogo from '../assets/aetna-logo.svg';
import ChatBot from './ChatBot';

const BM_NAV = [
  { to: '/daily-directive', icon: Zap,             label: 'Daily Directive' },
  { to: '/my-brokers',     icon: Users,            label: 'My Brokers' },
  { to: '/dashboard',      icon: LayoutDashboard,  label: 'Portfolio' },
  { to: '/coaching',       icon: MessageSquare,     label: 'Coaching' },
  { to: '/trips',          icon: Map,               label: 'Trip Planner' },
];

const SL_NAV = [
  { to: '/leadership',   icon: BarChart3,        label: 'Leadership' },
  { to: '/dashboard',    icon: LayoutDashboard,  label: 'Portfolio' },
];

export default function AppShell() {
  const { role, setRole } = useAppState();
  const nav = role === 'bm' ? BM_NAV : SL_NAV;

  return (
    <div className="flex flex-col h-screen overflow-hidden bg-surface-secondary">
      {/* ── role toggle bar (above header) ── */}
      <div className="flex items-center justify-end h-[28px] px-5 bg-surface-tertiary border-b border-line-subtle shrink-0">
        <div className="flex items-center gap-1 bg-surface-primary rounded-md p-0.5">
          {(['bm', 'sl'] as const).map(r => (
            <button
              key={r}
              onClick={() => setRole(r)}
              aria-pressed={role === r}
              className={`focus-ring px-2.5 py-[2px] text-[10px] font-semibold uppercase tracking-wide rounded transition-colors
                ${role === r
                  ? 'bg-cvs-purple-600 text-white shadow-xs'
                  : 'text-ink-tertiary hover:text-ink-secondary'
                }`}
            >
              {r === 'bm' ? 'Broker Manager' : 'Sales Leader'}
            </button>
          ))}
        </div>
      </div>

      {/* ── header ── */}
      <header className="bg-surface-primary border-b border-line-subtle shrink-0">
        <div className="flex items-center justify-between h-[52px] px-5">
          {/* Left: logo + health score */}
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2.5">
              <img src={aetnaLogo} alt="Aetna" className="h-[18px] w-auto" />
              <span className="text-line-default text-xs select-none">|</span>
              <span className="font-semibold text-[13px] text-ink-primary tracking-tight">Broker OS</span>
            </div>

            {/* Health score badge */}
            <div className="flex items-center gap-2.5 px-3 py-1.5 bg-status-warning-bg border border-status-warning/25 rounded-lg">
              <div className="flex items-baseline gap-0.5">
                <span className="text-[20px] font-extrabold leading-none text-status-warning">76</span>
                <span className="text-[13px] text-status-warning">▼</span>
              </div>
              <div className="text-[10px] leading-tight text-ink-tertiary">
                <div>Portfolio</div>
                <div>Health Score</div>
              </div>
            </div>
          </div>

          {/* Right: sync + user */}
          <div className="flex items-center gap-4 text-[12px]">
            <span className="text-ink-placeholder hidden sm:inline">Last sync: Today 10:23 AM</span>
            <span className="font-semibold text-[13px] text-ink-primary">Sarah Chen</span>
            <div className="w-8 h-8 rounded-full bg-cvs-purple-600 text-white flex items-center justify-center text-[12px] font-bold shrink-0">
              SC
            </div>
          </div>
        </div>

        {/* tab navigation */}
        <nav
          className="flex items-center gap-0.5 px-5 -mb-px overflow-x-auto"
          role="tablist"
          aria-label="Main navigation"
        >
          {nav.map(item => (
            <NavLink
              key={item.to}
              to={item.to}
              role="tab"
              className={({ isActive }) =>
                `focus-ring inline-flex items-center gap-1.5 px-3.5 py-2 text-[12px] font-medium whitespace-nowrap border-b-2 transition-colors
                ${isActive
                  ? 'border-cvs-purple-600 text-cvs-purple-700'
                  : 'border-transparent text-ink-tertiary hover:text-ink-primary hover:border-line-default'
                }`
              }
            >
              <item.icon className="w-[15px] h-[15px] shrink-0" strokeWidth={1.8} />
              <span>{item.label}</span>
            </NavLink>
          ))}
        </nav>
      </header>

      {/* ── main ── */}
      <main className="flex-1 overflow-y-auto" role="main">
        <a href="#main-content" className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:p-2 focus:bg-white focus:text-cvs-purple-700 focus:rounded">
          Skip to content
        </a>
        <div id="main-content" className="min-h-full">
          <Outlet />
        </div>
      </main>

      <ChatBot />
    </div>
  );
}
