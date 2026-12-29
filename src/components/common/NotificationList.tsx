import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import { paths } from '../../app/router/paths';
import {
  BellIcon,
  CalendarIcon,
  ChevronDownIcon,
  SettingsIcon,
} from './Icons';
import { useUiText } from '../../i18n/useUiText';
import { useAuth } from '../../store/authStore';
import { useNotifications } from '../../store/notificationStore';

type NoteTab = 'all' | 'unread' | 'archived';

export function NotificationList() {
  const tr = useUiText();
  const user = useAuth((s) => s.user);
  const audience = user?.operatorId ?? 'admin';
  const isAdmin = user?.role === 'SUPER_ADMIN';
  const { notes, markRead } = useNotifications();

  const [tab, setTab] = useState<NoteTab>('all');
  const [category, setCategory] = useState('ALL');
  const [range, setRange] = useState('7d');
  const [archivedIds, setArchivedIds] = useState<string[]>([]);

  const list = useMemo(() => notes.filter((n) => n.to === audience), [notes, audience]);
  const unreadCount = useMemo(
    () => list.filter((n) => !n.read && !archivedIds.includes(n.id)).length,
    [list, archivedIds]
  );

  const visible = useMemo(() => {
    return list.filter((n) => {
      const isArchived = archivedIds.includes(n.id);
      if (tab === 'archived') return isArchived;
      if (isArchived) return false;
      if (tab === 'unread' && n.read) return false;
      return true;
    });
  }, [list, tab, archivedIds]);

  return (
    <div className="space-y-5">
      {/* Breadcrumb & Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-medium text-slate-500">
            Bellerue / <span className="font-semibold text-slate-800">Notifications</span>
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">{tr('Notifications')}</h1>
        </div>

        <div className="flex items-center gap-2.5">
          <Link
            to={isAdmin ? paths.admin.settings : paths.operator.settings}
            className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 text-xs font-semibold text-slate-700 shadow-xs transition hover:bg-slate-50"
          >
            <SettingsIcon className="h-4 w-4 text-slate-500" />
            Preferences
          </Link>
          <button
            type="button"
            onClick={() => {
              markRead(audience);
              toast.success('All notifications marked as read');
            }}
            className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-[#A6E234] px-4 text-xs font-bold text-[#133A28] shadow-xs transition hover:bg-[#97d428]"
          >
            ✓✓ {tr('Mark all as read')}
          </button>
        </div>
      </div>

      {/* Main Card */}
      <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-sm">
        {/* Tabs & Filters */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-3">
          <div className="flex items-center gap-6">
            {(
              [
                { key: 'all', label: 'All' },
                { key: 'unread', label: 'Unread', badge: unreadCount },
                { key: 'archived', label: 'Archived' },
              ] as { key: NoteTab; label: string; badge?: number }[]
            ).map((t) => {
              const active = tab === t.key;
              return (
                <button
                  key={t.key}
                  type="button"
                  onClick={() => setTab(t.key)}
                  className={`relative flex items-center gap-2 pb-3 -mb-3.5 border-b-2 text-sm font-semibold transition ${
                    active
                      ? 'border-[#A6E234] text-slate-900'
                      : 'border-transparent text-slate-500 hover:text-slate-800'
                  }`}
                >
                  <span>{tr(t.label)}</span>
                  {typeof t.badge === 'number' && (
                    <span className="inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-[#A6E234] px-1.5 text-[11px] font-bold text-[#133A28]">
                      {t.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative">
              <select
                aria-label="Filter by category"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="h-9 appearance-none rounded-xl border border-slate-200 bg-white pl-3.5 pr-8 text-xs font-medium text-slate-700 outline-none focus:border-[#133A28]"
              >
                <option value="ALL">All categories</option>
                <option value="OPERATORS">Operators</option>
                <option value="VEHICLES">Vehicles</option>
                <option value="DOCUMENTS">Documents</option>
              </select>
              <ChevronDownIcon className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            </div>

            <div className="relative">
              <CalendarIcon className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-500" />
              <select
                aria-label="Filter by date range"
                value={range}
                onChange={(e) => setRange(e.target.value)}
                className="h-9 appearance-none rounded-xl border border-slate-200 bg-white pl-8 pr-8 text-xs font-medium text-slate-700 outline-none focus:border-[#133A28]"
              >
                <option value="7d">Last 7 days</option>
                <option value="30d">Last 30 days</option>
                <option value="all">All time</option>
              </select>
              <ChevronDownIcon className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            </div>
          </div>
        </div>

        {/* Today Section */}
        <div className="mt-4">
          <div className="rounded-lg bg-[#EEF5F0] px-3 py-1.5 text-xs font-semibold text-slate-600">
            {tr('Today')}
          </div>

          {visible.length === 0 ? (
            <p className="py-10 text-center text-sm text-slate-500">{tr('No notifications yet.')}</p>
          ) : (
            <ul className="mt-2 divide-y divide-slate-100 overflow-hidden rounded-xl border border-slate-100">
              {visible.map((n, idx) => (
                <li
                  key={n.id}
                  className={`flex items-center justify-between gap-4 px-4 py-3.5 transition ${
                    n.read ? 'bg-white' : 'bg-[#F2FAEC]'
                  }`}
                >
                  <div className="flex items-center gap-3.5">
                    <span
                      className={`h-2 w-2 shrink-0 rounded-full ${
                        n.read ? 'bg-transparent' : 'bg-[#133A28]'
                      }`}
                    />
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-emerald-200/70 bg-[#EEF7F1] text-[#133A28]">
                      <BellIcon className="h-4 w-4" />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-slate-900">{n.text}</p>
                      <p className="text-xs text-slate-500">
                        {n.read ? 'Reviewed' : 'Action required or new platform update'}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <span className="text-xs font-medium text-slate-500">
                      {`${String(10 - (idx % 3)).padStart(2, '0')}:3${idx % 6}`}
                    </span>
                    {tab !== 'archived' && (
                      <button
                        type="button"
                        onClick={() => setArchivedIds((prev) => [...prev, n.id])}
                        className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-600 hover:bg-slate-50"
                      >
                        Archive
                      </button>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
