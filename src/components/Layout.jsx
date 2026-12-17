import { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { BarChart3, Bell, CalendarCheck, Dumbbell, LayoutDashboard, LogOut, Menu, Settings, Tags, Users, Wallet, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { api } from '../lib/api';
import { Avatar, cx } from './ui';

const NAV = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/members', label: 'Members', icon: Users },
  { to: '/fee-alerts', label: 'Fee Alerts', icon: Bell, alerts: true },
  { to: '/payments', label: 'Payments', icon: Wallet, roles: ['owner', 'manager'] },
  { to: '/analytics', label: 'Analytics', icon: BarChart3, roles: ['owner', 'manager'] },
  { to: '/attendance', label: 'Check-ins', icon: CalendarCheck },
  { to: '/plans', label: 'Plans', icon: Tags },
  { to: '/settings', label: 'Settings', icon: Settings, roles: ['owner'] },
];

const MOBILE_TABS = ['/', '/members', '/fee-alerts', '/attendance'];

export function Brand({ className }) {
  return (
    <div className={cx('flex items-center gap-2.5', className)}>
      <span className="grid size-9 place-items-center rounded-xl bg-volt text-ink shadow-[0_0_24px_-4px_rgba(198,255,0,.6)]">
        <Dumbbell className="size-5" strokeWidth={2.5} />
      </span>
      <span className="font-display text-2xl leading-none tracking-wider">
        IRON<span className="text-volt">DESK</span>
      </span>
    </div>
  );
}

function AlertCount({ counts }) {
  const urgent = (counts?.red || 0) + (counts?.orange || 0);
  const total = urgent + (counts?.yellow || 0);
  if (!total) return null;
  return (
    <span
      className={cx('ml-auto min-w-5 rounded-full px-1.5 text-center text-[11px] font-bold leading-5 tabular', urgent ? 'bg-critical text-white' : 'bg-warning text-ink')}
      aria-label={`${total} memberships need attention`}
    >
      {total}
    </span>
  );
}

export default function Layout() {
  const { user, tenant, logout, can } = useAuth();
  const [open, setOpen] = useState(false);
  const [counts, setCounts] = useState(null);
  const location = useLocation();
  const navigate = useNavigate();

  const items = NAV.filter((n) => !n.roles || can(...n.roles));

  useEffect(() => {
    setOpen(false);
    api
      .get('/subscriptions/expiring', { params: { days: 5, expiredWithin: 7 } })
      .then((r) => setCounts(r.data.counts))
      .catch(() => {});
  }, [location.pathname]);

  const onLogout = async () => {
    await logout();
    navigate('/login');
  };

  const NavItems = (
    <nav className="flex flex-col gap-1">
      {items.map(({ to, label, icon: Icon, end, alerts }) => (
        <NavLink
          key={to}
          to={to}
          end={end}
          className={({ isActive }) =>
            cx(
              'group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors',
              isActive ? 'bg-volt text-ink' : 'text-muted hover:bg-surface-2 hover:text-fg',
            )
          }
        >
          <Icon className="size-[18px]" />
          {label}
          {alerts && <AlertCount counts={counts} />}
        </NavLink>
      ))}
    </nav>
  );

  const UserBox = (
    <div className="rounded-xl border border-line bg-ink/50 p-3">
      <div className="flex items-center gap-3">
        <Avatar name={user.name} />
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold">{user.name}</p>
          <p className="truncate text-xs capitalize text-muted">
            {user.role} · {tenant.name}
          </p>
        </div>
        <button onClick={onLogout} className="rounded-lg p-2 text-muted hover:bg-surface-2 hover:text-critical" aria-label="Log out" title="Log out">
          <LogOut className="size-4" />
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-full lg:pl-64">
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col justify-between border-r border-line bg-surface/80 p-4 backdrop-blur lg:flex">
        <div>
          <Brand className="mb-8 px-2 pt-2" />
          {NavItems}
        </div>
        {UserBox}
      </aside>

      {/* Mobile top bar */}
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-line bg-ink/85 px-4 py-3 backdrop-blur lg:hidden">
        <Brand />
        <button onClick={() => setOpen(true)} className="rounded-lg p-2 text-fg hover:bg-surface-2" aria-label="Open menu">
          <Menu className="size-6" />
        </button>
      </header>

      {/* Mobile drawer */}
      {open && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true">
          <div className="absolute inset-0 bg-black/70" onClick={() => setOpen(false)} />
          <div className="absolute inset-y-0 right-0 flex w-72 max-w-[85vw] flex-col justify-between border-l border-line bg-surface p-4">
            <div>
              <div className="mb-6 flex items-center justify-between">
                <Brand />
                <button onClick={() => setOpen(false)} className="rounded-lg p-2 text-muted hover:text-fg" aria-label="Close menu">
                  <X className="size-5" />
                </button>
              </div>
              {NavItems}
            </div>
            {UserBox}
          </div>
        </div>
      )}

      <main className="mx-auto max-w-7xl px-4 pb-28 pt-6 sm:px-6 lg:px-8 lg:pb-10 lg:pt-8">
        <Outlet />
      </main>

      {/* Mobile bottom tabs */}
      <nav className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-4 border-t border-line bg-ink/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden">
        {items
          .filter((n) => MOBILE_TABS.includes(n.to))
          .map(({ to, label, icon: Icon, end, alerts }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) => cx('relative flex flex-col items-center gap-1 py-2.5 text-[11px] font-medium', isActive ? 'text-volt' : 'text-muted')}
            >
              <Icon className="size-5" />
              {label}
              {alerts && (counts?.red || counts?.orange) ? <span className="absolute right-[30%] top-2 size-2 rounded-full bg-critical" /> : null}
            </NavLink>
          ))}
      </nav>
    </div>
  );
}
