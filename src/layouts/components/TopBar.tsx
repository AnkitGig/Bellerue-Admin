import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate } from 'react-router-dom';
import { paths } from '../../app/router/paths';
import { BellIcon, ChevronDownIcon, SearchIcon } from '../../components/common/Icons';
import { LanguageSwitcher } from '../../components/common/LanguageSwitcher';
import { useData } from '../../store';
import { useAuth } from '../../store/authStore';
import { useNotifications } from '../../store/notificationStore';

export function TopBar({ onMenuClick }: { onMenuClick: () => void }) {
  const { user, logout } = useAuth();
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  const operators = useData((s) => s.operators);
  const vehicles = useData((s) => s.vehicles);
  const drivers = useData((s) => s.drivers);
  const audience = user?.operatorId ?? 'admin';
  const unread = useNotifications((s) => s.notes.filter((n) => n.to === audience && !n.read).length);

  const isAdmin = user?.role === 'SUPER_ADMIN';
  const notifPath = isAdmin ? paths.admin.notifications : paths.operator.notifications;

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    const items: { id: string; type: 'Operator' | 'Vehicle' | 'Driver'; title: string; subtitle: string; to: string }[] = [];

    if (isAdmin) {
      operators
        .filter((o) => o.name.toLowerCase().includes(q) || o.city.toLowerCase().includes(q) || o.contact.toLowerCase().includes(q))
        .slice(0, 3)
        .forEach((o) =>
          items.push({
            id: `op-${o.id}`,
            type: 'Operator',
            title: o.name,
            subtitle: `${o.city} · ${o.contact}`,
            to: `/admin/operators/${o.id}`,
          })
        );
    }

    vehicles
      .filter((v) => (isAdmin || v.operatorId === user?.operatorId) && (v.plate.toLowerCase().includes(q) || v.model.toLowerCase().includes(q)))
      .slice(0, 3)
      .forEach((v) =>
        items.push({
          id: `v-${v.id}`,
          type: 'Vehicle',
          title: `${v.plate} — ${v.model}`,
          subtitle: `${v.fuel} · ${v.seats} seats`,
          to: isAdmin ? `/admin/vehicles/${v.id}` : `/operator/vehicles/${v.id}/edit`,
        })
      );

    drivers
      .filter((d) => d.name.toLowerCase().includes(q) || d.email.toLowerCase().includes(q))
      .slice(0, 3)
      .forEach((d) =>
        items.push({
          id: `d-${d.id}`,
          type: 'Driver',
          title: d.name,
          subtitle: d.phone,
          to: isAdmin ? `/admin/drivers/${d.id}` : `/operator/drivers/${d.id}`,
        })
      );

    return items;
  }, [query, isAdmin, operators, vehicles, drivers, user?.operatorId]);

  const initials = useMemo(() => {
    if (!user?.name) return 'SA';
    return user.name
      .split(' ')
      .map((part) => part[0])
      .join('')
      .slice(0, 2)
      .toUpperCase();
  }, [user?.name]);

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-slate-200/80 bg-white px-4 md:px-8">
      <div className="flex flex-1 items-center gap-3">
        <button
          type="button"
          onClick={onMenuClick}
          className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-50 md:hidden"
          aria-label="Open navigation"
        >
          <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth={2}>
            <path d="M4 6h16M4 12h16M4 18h16" strokeLinecap="round" />
          </svg>
        </button>

        <div className="relative w-full max-w-md">
          <SearchIcon className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={query}
            onFocus={() => setSearchOpen(true)}
            onBlur={() => setTimeout(() => setSearchOpen(false), 150)}
            onChange={(e) => {
              setQuery(e.target.value);
              setSearchOpen(true);
            }}
            placeholder="Search operators, vehicles, drivers..."
            aria-label="Search operators, vehicles, drivers"
            className="w-full rounded-xl border border-slate-200 bg-[#F7F9F8] py-2 pl-10 pr-4 text-sm text-slate-800 placeholder:text-slate-400 focus:border-[#133A28] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#133A28]/10"
          />

          {searchOpen && query.trim().length > 0 && (
            <div className="absolute left-0 right-0 top-full z-40 mt-1.5 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-lg">
              {results.length === 0 ? (
                <div className="px-4 py-3 text-xs text-slate-500">No matches found for &ldquo;{query}&rdquo;</div>
              ) : (
                <ul className="divide-y divide-slate-100">
                  {results.map((r) => (
                    <li key={r.id}>
                      <button
                        type="button"
                        onMouseDown={() => {
                          navigate(r.to);
                          setQuery('');
                          setSearchOpen(false);
                        }}
                        className="flex w-full items-center justify-between px-4 py-2.5 text-left hover:bg-[#F4F7F5]"
                      >
                        <div>
                          <div className="text-sm font-medium text-slate-800">{r.title}</div>
                          <div className="text-xs text-slate-500">{r.subtitle}</div>
                        </div>
                        <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-[#133A28]">
                          {r.type}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>
      </div>

      <div className="flex items-center gap-3">
        <LanguageSwitcher />

        <Link
          to={notifPath}
          aria-label="Notifications"
          className="relative rounded-lg border border-slate-200 bg-white p-2 text-slate-600 shadow-sm hover:bg-slate-50"
        >
          <BellIcon className="h-4 w-4" />
          {unread > 0 && (
            <span className="absolute -right-1 -top-1 inline-flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#E14D3D] px-1 text-[10px] font-bold text-white">
              {unread}
            </span>
          )}
        </Link>

        <div className="relative">
          <button
            type="button"
            onClick={() => setProfileOpen((p) => !p)}
            onBlur={() => setTimeout(() => setProfileOpen(false), 150)}
            className="flex items-center gap-2.5 rounded-xl px-1.5 py-1 text-left transition hover:bg-slate-100"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#133A28] text-xs font-bold text-white">
              {initials}
            </span>
            <span className="hidden text-sm font-medium text-slate-700 sm:inline">{user?.name}</span>
            <ChevronDownIcon className="h-3.5 w-3.5 text-slate-400" />
          </button>

          {profileOpen && (
            <div className="absolute right-0 top-full z-40 mt-1.5 w-48 rounded-xl border border-slate-200 bg-white p-1.5 shadow-lg">
              <div className="border-b border-slate-100 px-3 py-2">
                <div className="text-xs font-semibold text-slate-800">{user?.name}</div>
                <div className="truncate text-[11px] text-slate-500">{user?.email}</div>
              </div>
              <button
                type="button"
                onMouseDown={logout}
                className="mt-1 flex w-full items-center rounded-lg px-3 py-2 text-left text-xs font-medium text-red-600 hover:bg-red-50"
              >
                {t('auth.signOut')}
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
