import { Link, Navigate, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import { paths } from '../../../../app/router/paths';
import { CarIcon, ClockIcon } from '../../../../components/common/Icons';
import { useData } from '../../../../store';
import { useAuth } from '../../../../store/authStore';
import { useUi } from '../../../../store/uiStore';
import type { TripStatus } from '../../../../types/common.types';
import { eur } from '../../../../utils/currency';
import { beDate } from '../../../../utils/date';

function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? '')
    .join('');
}

function TripStatusPill({ status }: { status: TripStatus }) {
  const map: Record<TripStatus, { cls: string; label: string }> = {
    COMPLETED: { cls: 'bg-emerald-50 text-emerald-700', label: '✓ Completed' },
    IN_PROGRESS: { cls: 'bg-amber-50 text-amber-700', label: '⏱ In progress' },
    ACCEPTED: { cls: 'bg-sky-50 text-sky-700', label: 'Accepted' },
    REQUESTED: { cls: 'bg-slate-100 text-slate-700', label: 'Requested' },
    CANCELLED: { cls: 'bg-rose-50 text-rose-700', label: '✕ Cancelled' },
  };
  const { cls, label } = map[status];
  return (
    <span className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold ${cls}`}>
      {label}
    </span>
  );
}

export function TripDetails() {
  const { id } = useParams();
  const user = useAuth((s) => s.user);
  const feeRate = useUi((s) => s.feeRate);
  const d = useData();
  const isAdmin = user?.role === 'SUPER_ADMIN';

  const t = d.trips.find((x) => x.id === id && (isAdmin || x.operatorId === user?.operatorId));
  if (!t) return <Navigate to={isAdmin ? paths.admin.trips : paths.operator.trips} replace />;

  const backPath = isAdmin ? paths.admin.trips : paths.operator.trips;
  const driver = d.drivers.find((x) => x.id === t.driverId);
  const operator = d.operators.find((o) => o.id === t.operatorId);
  const vehicle = d.vehicles.find((v) => v.id === t.vehicleId);

  const done = t.status === 'COMPLETED';
  const fee = done ? Math.round(t.amount * feeRate * 100) / 100 : 0;
  const driverEarning = done ? t.driverEarning : 0;
  const operatorEarning = done ? Math.max(0, t.amount - driverEarning - fee) : 0;

  const baseFare = t.amount > 0 ? Math.min(5, Math.round(t.amount * 0.12 * 100) / 100) : 0;
  const distanceFare = t.amount > 0 ? Math.round((t.amount - baseFare) * 0.78 * 100) / 100 : 0;
  const timeFare = t.amount > 0 ? Math.max(0, Math.round((t.amount - baseFare - distanceFare) * 100) / 100) : 0;
  const estMinutes = Math.max(10, Math.round(t.km * 1.9));

  const stepOrder: TripStatus[] = ['REQUESTED', 'ACCEPTED', 'IN_PROGRESS', 'COMPLETED'];
  const currentIdx = t.status === 'CANCELLED' ? 1 : stepOrder.indexOf(t.status);
  const timeline = [
    { label: 'Requested', time: '09:06', done: currentIdx >= 0 },
    { label: 'Accepted', time: '09:08', done: currentIdx >= 1 },
    { label: 'Picked up', time: '09:15', done: currentIdx >= 2 },
    {
      label: t.status === 'CANCELLED' ? 'Cancelled' : 'Completed',
      time: t.status === 'CANCELLED' ? '09:12' : '09:48',
      done: currentIdx >= 3,
      cancelled: t.status === 'CANCELLED',
    },
  ];

  return (
    <div className="space-y-5">
      {/* Breadcrumb & Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-medium text-slate-500">
            Bellerue /{' '}
            <Link to={backPath} className="hover:text-[#133A28]">
              Trips
            </Link>{' '}
            / <span className="font-semibold text-slate-800">Trip Details</span>
          </p>
          <div className="mt-1.5 flex flex-wrap items-center gap-3">
            <Link
              to={backPath}
              aria-label="Back to trips"
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
            >
              ←
            </Link>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">Trip Details</h1>
            <span className="text-lg font-medium text-slate-500">#{t.id}</span>
            <TripStatusPill status={t.status} />
          </div>
        </div>

        <button
          type="button"
          onClick={() => toast.success(`PDF summary prepared for trip #${t.id}`)}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#A6E234] px-4 py-2 text-xs font-bold text-[#133A28] shadow-xs transition hover:bg-[#97d428]"
        >
          ↓ Export PDF
        </button>
      </div>

      {/* Main Grid */}
      <div className="grid gap-5 lg:grid-cols-12">
        {/* Left Column */}
        <div className="space-y-5 lg:col-span-7">
          {/* Trip Route Card */}
          <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-sm">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-900">Trip route</h2>
              <span className="text-xs font-medium text-slate-500">{beDate(t.date)}</span>
            </div>

            {/* Stylized Map */}
            <div className="relative overflow-hidden rounded-xl border border-slate-200 bg-[#EAF0EC]">
              <svg viewBox="0 0 600 240" className="h-52 w-full" aria-hidden="true">
                {/* Park & water shapes */}
                <path d="M0 175 Q90 120 130 0 L150 0 Q110 130 0 195 Z" fill="#D4E4ED" />
                <rect x="290" y="95" width="75" height="45" rx="12" fill="#D7E7D5" />
                <rect x="410" y="45" width="90" height="55" rx="14" fill="#D7E7D5" />
                {/* Road grid */}
                <g stroke="#FFFFFF" strokeWidth="3" opacity="0.85" fill="none">
                  <path d="M0 50 L600 35" />
                  <path d="M0 125 L600 105" />
                  <path d="M0 190 L600 170" />
                  <path d="M120 0 L160 240" />
                  <path d="M270 0 L310 240" />
                  <path d="M430 0 L470 240" />
                </g>
                {/* Route path */}
                <path
                  d="M95 178 C155 150, 210 135, 270 125 C340 115, 415 80, 490 52"
                  fill="none"
                  stroke="#133A28"
                  strokeWidth="5"
                  strokeLinecap="round"
                />
                {/* Pickup & Destination markers */}
                <circle cx="95" cy="178" r="8" fill="#FFFFFF" stroke="#133A28" strokeWidth="4" />
                <circle cx="490" cy="52" r="9" fill="#133A28" />
                <circle cx="490" cy="52" r="3.5" fill="#A6E234" />
                <text x="205" y="95" fill="#334155" fontSize="16" fontWeight="700">
                  Brussels
                </text>
              </svg>

              <div className="pointer-events-none absolute bottom-3 left-3 rounded-lg bg-white/95 px-2.5 py-1 text-[11px] font-semibold text-slate-800 shadow-sm">
                {t.pickup}
              </div>
              <div className="pointer-events-none absolute right-3 top-3 rounded-lg bg-white/95 px-2.5 py-1 text-[11px] font-semibold text-slate-800 shadow-sm">
                {t.destination}
              </div>
            </div>

            {/* Pickup / Destination rows */}
            <div className="mt-4 space-y-2.5 text-sm">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <span className="h-2.5 w-2.5 rounded-full border-2 border-[#133A28] bg-white" />
                  <span className="font-semibold text-slate-900">{t.pickup}</span>
                </div>
                <span className="text-xs font-medium text-slate-500">09:15</span>
              </div>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-[#133A28]" />
                  <span className="font-semibold text-slate-900">{t.destination}</span>
                </div>
                <span className="text-xs font-medium text-slate-500">09:48</span>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-2 divide-x divide-slate-200 border-t border-slate-100 pt-3 text-xs">
              <div className="flex items-center justify-center gap-2 text-slate-600">
                <span>Distance</span>
                <strong className="text-sm text-slate-900">{t.km} km</strong>
              </div>
              <div className="flex items-center justify-center gap-2 text-slate-600">
                <ClockIcon className="h-4 w-4 text-slate-400" />
                <span>Duration</span>
                <strong className="text-sm text-slate-900">{estMinutes} min</strong>
              </div>
            </div>
          </div>

          {/* Trip Timeline */}
          <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-sm">
            <h2 className="mb-4 text-base font-bold text-slate-900">Trip timeline</h2>
            <div className="grid grid-cols-4 gap-2">
              {timeline.map((step, idx) => (
                <div key={step.label} className="relative flex flex-col items-center text-center">
                  {idx < timeline.length - 1 && (
                    <div
                      aria-hidden="true"
                      className={`absolute left-1/2 top-3.5 h-0.5 w-full ${
                        step.done ? 'bg-[#A6E234]' : 'bg-slate-200'
                      }`}
                    />
                  )}
                  <span
                    className={`relative z-10 flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold ${
                      step.cancelled
                        ? 'bg-rose-100 text-rose-700'
                        : step.done
                          ? 'bg-[#A6E234] text-[#133A28]'
                          : 'bg-slate-100 text-slate-400'
                    }`}
                  >
                    {step.cancelled ? '✕' : '✓'}
                  </span>
                  <p className="mt-2 text-xs font-semibold text-slate-900">{step.label}</p>
                  <p className="text-[11px] text-slate-500">{step.time}</p>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right Column */}
        <div className="space-y-5 lg:col-span-5">
          {/* Driver & Vehicle */}
          <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-sm">
            <h2 className="mb-4 text-base font-bold text-slate-900">Driver & vehicle</h2>

            <Link
              to={`${isAdmin ? '/admin' : '/operator'}/drivers/${t.driverId}`}
              className="flex items-center justify-between rounded-xl border border-slate-100 p-2.5 transition hover:bg-slate-50"
            >
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#133A28] text-xs font-bold text-white">
                  {initials(driver?.name ?? 'DR')}
                </div>
                <div>
                  <p className="text-sm font-bold text-slate-900">{driver?.name ?? t.driverId}</p>
                  <p className="text-xs text-slate-500">{operator?.name ?? t.operatorId}</p>
                </div>
              </div>
              <span className="text-base font-bold text-slate-400">›</span>
            </Link>

            <div className="mt-3 flex items-center gap-3 border-t border-slate-100 pt-3">
              {vehicle?.image ? (
                <img
                  src={vehicle.image}
                  alt={vehicle.plate}
                  className="h-12 w-16 rounded-lg border border-slate-200 object-cover"
                />
              ) : (
                <div className="flex h-12 w-16 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-[#133A28]">
                  <CarIcon className="h-6 w-6" />
                </div>
              )}
              <div>
                <p className="text-sm font-bold text-slate-900">{vehicle?.model ?? 'Fleet Vehicle'}</p>
                <p className="text-xs text-slate-500">{vehicle?.plate ?? t.vehicleId}</p>
              </div>
            </div>
          </div>

          {/* Fare Breakdown */}
          <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-sm">
            <h2 className="mb-4 text-base font-bold text-slate-900">Fare breakdown</h2>

            <div className="space-y-2.5 text-sm">
              <div className="flex items-center justify-between text-slate-600">
                <span>Base fare</span>
                <span className="font-medium text-slate-900">{eur(baseFare)}</span>
              </div>
              <div className="flex items-center justify-between text-slate-600">
                <span>Distance fare</span>
                <span className="font-medium text-slate-900">{eur(distanceFare)}</span>
              </div>
              <div className="flex items-center justify-between text-slate-600">
                <span>Time fare</span>
                <span className="font-medium text-slate-900">{eur(timeFare)}</span>
              </div>
            </div>

            <div className="mt-4 flex items-center justify-between border-t border-slate-200 pt-3.5">
              <span className="text-base font-bold text-slate-900">Total fare</span>
              <span className="text-xl font-bold text-slate-900">{eur(t.amount)}</span>
            </div>

            <div className="mt-4 space-y-2 rounded-xl bg-[#EEF7F1] p-4 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-slate-600">Driver earnings</span>
                <span className="font-semibold text-slate-900">{eur(driverEarning)}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-600">Platform fee</span>
                <span className="font-semibold text-slate-900">{eur(fee)}</span>
              </div>
              <div className="flex items-center justify-between border-t border-emerald-200/70 pt-2">
                <span className="text-slate-700">Operator earnings</span>
                <span className="font-bold text-slate-900">{eur(operatorEarning)}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
