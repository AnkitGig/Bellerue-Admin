import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { NavLink, useLocation } from 'react-router-dom';
import { paths } from '../../app/router/paths';
import { useData } from '../../store';
import { useAuth } from '../../store/authStore';
import { useNotifications } from '../../store/notificationStore';
import { useUi } from '../../store/uiStore';
import type { Role } from '../../types/common.types';
import {
  BarChartIcon,
  BelgiumFlagIcon,
  BellIcon,
  BrusselsSkyline,
  BuildingIcon,
  CarIcon,
  CheckCircleIcon,
  ChevronDownIcon,
  ClockIcon,
  FileTextIcon,
  FleetOpsLogo,
  HomeIcon,
  MapPinIcon,
  SettingsIcon,
  UsersIcon,
} from '../../components/common/Icons';

interface NavItem {
  to: string;
  label: string;
  icon: ReactNode;
  badge?: number;
  matchExact?: boolean;
}

export function Sidebar({
  role,
  mobileOpen = false,
  onClose,
}: {
  role: Role;
  mobileOpen?: boolean;
  onClose?: () => void;
}) {
  const audience = useAuth((s) => s.user?.operatorId) ?? 'admin';
  const unread = useNotifications((s) => s.notes.filter((n) => n.to === audience && !n.read).length);
  const showBadge = useUi((s) => s.showBadge);
  const operators = useData((s) => s.operators);
  const vehicles = useData((s) => s.vehicles);
  const memberships = useData((s) => s.memberships);
  const { t } = useTranslation();
  const location = useLocation();

  const pendingOperators = operators.filter((o) => o.status === 'PENDING' || o.status === 'UNDER_REVIEW').length;
  const pendingVehicles = vehicles.filter((v) => v.status === 'PENDING' || v.status === 'UNDER_REVIEW').length;
  const pendingDriverReqs = memberships.filter((m) => m.operatorId === audience && m.status === 'PENDING').length;

  const adminItems: NavItem[] = [
    { to: paths.admin.dashboard, label: t('nav.dashboard'), icon: <HomeIcon className="h-4 w-4" />, matchExact: true },
    { to: paths.admin.operators, label: t('nav.operators'), icon: <UsersIcon className="h-4 w-4" />, matchExact: true },
    {
      to: `${paths.admin.operators}?status=PENDING`,
      label: 'Operator Requests',
      icon: <ClockIcon className="h-4 w-4" />,
      badge: pendingOperators,
    },
    { to: paths.admin.vehicles, label: t('nav.vehicles'), icon: <CarIcon className="h-4 w-4" />, matchExact: true },
    {
      to: `${paths.admin.vehicles}?status=PENDING`,
      label: 'Vehicle Verification',
      icon: <CheckCircleIcon className="h-4 w-4" />,
      badge: pendingVehicles,
    },
    { to: paths.admin.drivers, label: t('nav.drivers'), icon: <UsersIcon className="h-4 w-4" /> },
    { to: paths.admin.trips, label: t('nav.trips'), icon: <MapPinIcon className="h-4 w-4" /> },
    { to: paths.admin.revenue, label: 'Revenue & Finance', icon: <BarChartIcon className="h-4 w-4" /> },
    { to: paths.admin.reports, label: t('nav.reports'), icon: <FileTextIcon className="h-4 w-4" /> },
    {
      to: paths.admin.notifications,
      label: t('nav.notifications'),
      icon: <BellIcon className="h-4 w-4" />,
      badge: showBadge ? unread : 0,
    },
    { to: paths.admin.settings, label: t('nav.settings'), icon: <SettingsIcon className="h-4 w-4" /> },
  ];

  const operatorItems: NavItem[] = [
    { to: paths.operator.dashboard, label: t('nav.dashboard'), icon: <HomeIcon className="h-4 w-4" />, matchExact: true },
    { to: paths.operator.company, label: t('nav.company'), icon: <BuildingIcon className="h-4 w-4" /> },
    { to: paths.operator.vehicles, label: t('nav.vehicles'), icon: <CarIcon className="h-4 w-4" /> },
    {
      to: paths.operator.requests,
      label: t('nav.driver-requests'),
      icon: <ClockIcon className="h-4 w-4" />,
      badge: pendingDriverReqs,
    },
    { to: paths.operator.drivers, label: t('nav.drivers'), icon: <UsersIcon className="h-4 w-4" /> },
    { to: paths.operator.assignments, label: t('nav.assignments'), icon: <CheckCircleIcon className="h-4 w-4" /> },
    { to: paths.operator.trips, label: t('nav.trips'), icon: <MapPinIcon className="h-4 w-4" /> },
    { to: paths.operator.earnings, label: t('nav.earnings'), icon: <BarChartIcon className="h-4 w-4" /> },
    { to: paths.operator.reports, label: t('nav.reports'), icon: <FileTextIcon className="h-4 w-4" /> },
    {
      to: paths.operator.notifications,
      label: t('nav.notifications'),
      icon: <BellIcon className="h-4 w-4" />,
      badge: showBadge ? unread : 0,
    },
    { to: paths.operator.settings, label: t('nav.settings'), icon: <SettingsIcon className="h-4 w-4" /> },
  ];

  const items = role === 'SUPER_ADMIN' ? adminItems : operatorItems;

  const isItemActive = (item: NavItem) => {
    const [itemPath, itemQuery] = item.to.split('?');
    if (itemQuery) {
      return location.pathname === itemPath && location.search === `?${itemQuery}`;
    }
    if (item.matchExact) {
      return location.pathname === itemPath && !location.search;
    }
    return location.pathname === itemPath || location.pathname.startsWith(`${itemPath}/`);
  };

  const navContent = (
    <aside className="flex h-full w-64 flex-col justify-between bg-[#133A28] px-4 py-5 text-white select-none">
      <div>
        <div className="mb-6 flex items-center justify-between px-2">
          <FleetOpsLogo />
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg p-1 text-emerald-200 hover:bg-white/10 md:hidden"
              aria-label="Close navigation"
            >
              ✕
            </button>
          )}
        </div>

        <nav className="space-y-1" aria-label="Main navigation">
          {items.map((item) => {
            const active = isItemActive(item);
            return (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={onClose}
                className={`group flex items-center justify-between rounded-xl px-3 py-2.5 text-[13.5px] font-medium transition ${
                  active
                    ? 'bg-[#A6E234] text-[#133A28] font-semibold shadow-sm'
                    : 'text-emerald-100/80 hover:bg-white/10 hover:text-white'
                }`}
              >
                <span className="flex items-center gap-3">
                  <span className={active ? 'text-[#133A28]' : 'text-emerald-200/75 group-hover:text-white'}>
                    {item.icon}
                  </span>
                  <span>{item.label}</span>
                </span>
                {typeof item.badge === 'number' && item.badge > 0 && (
                  <span className="inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-[#E14D3D] px-1.5 text-[11px] font-bold text-white">
                    {item.badge}
                  </span>
                )}
              </NavLink>
            );
          })}
        </nav>
      </div>

      <div className="mt-6 space-y-3 border-t border-white/10 pt-4">
        <div className="flex items-center justify-between rounded-xl border border-white/10 bg-[#0E2D1F] px-3 py-2.5">
          <div className="flex items-center gap-2.5">
            <BelgiumFlagIcon className="h-4 w-6 rounded-[2px]" />
            <div className="leading-tight">
              <div className="text-xs font-semibold text-white">Belgium</div>
              <div className="text-[11px] text-emerald-200/60">Europe/Brussels</div>
            </div>
          </div>
          <ChevronDownIcon className="h-4 w-4 text-emerald-200/60" />
        </div>

        <div className="pt-1">
          <BrusselsSkyline />
          <p className="mt-1 text-center text-[11px] leading-snug text-emerald-100/60">
            Smart Fleet Management
            <br />
            for a Connected Belgium
          </p>
        </div>
      </div>
    </aside>
  );

  return (
    <>
      <div className="hidden md:block md:shrink-0">{navContent}</div>
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex md:hidden">
          <div className="fixed inset-0 bg-black/50" onClick={onClose} />
          <div className="relative z-10 h-full">{navContent}</div>
        </div>
      )}
    </>
  );
}
