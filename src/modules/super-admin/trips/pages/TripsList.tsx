import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import {
  CalendarIcon,
  CarIcon,
  CheckCircleIcon,
  ChevronDownIcon,
  ClockIcon,
  SearchIcon,
} from '../../../../components/common/Icons';
import { useData } from '../../../../store';
import { useAuth } from '../../../../store/authStore';
import type { TripStatus } from '../../../../types/common.types';
import { eur } from '../../../../utils/currency';
import { beDate } from '../../../../utils/date';

const AVATAR_BG = ['bg-[#133A28]', 'bg-[#2563EB]', 'bg-[#0F766E]', 'bg-[#E14D3D]', 'bg-amber-600'];

function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? '')
    .join('');
}

function TripStatusPill({ status }: { status: TripStatus }) {
  const styles: Record<TripStatus, { cls: string; label: string }> = {
    COMPLETED: { cls: 'bg-emerald-50 text-emerald-700', label: '✓ Completed' },
    IN_PROGRESS: { cls: 'bg-amber-50 text-amber-700', label: '⏱ In progress' },
    ACCEPTED: { cls: 'bg-sky-50 text-sky-700', label: 'Accepted' },
    REQUESTED: { cls: 'bg-slate-100 text-slate-700', label: 'Requested' },
    CANCELLED: { cls: 'bg-rose-50 text-rose-700', label: '✕ Cancelled' },
  };
  const { cls, label } = styles[status];
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold ${cls}`}>
      {label}
    </span>
  );
}

export function TripsList() {
  const user = useAuth((s) => s.user);
  const d = useData();
  const isAdmin = user?.role === 'SUPER_ADMIN';

  const [search, setSearch] = useState('');
  const [operatorFilter, setOperatorFilter] = useState('ALL');
  const [driverFilter, setDriverFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [dateRange, setDateRange] = useState('dec2026');
  const [page, setPage] = useState(1);
  const pageSize = 7;

  const baseRows = useMemo(
    () => (isAdmin ? d.trips : d.trips.filter((t) => t.operatorId === user?.operatorId)),
    [isAdmin, d.trips, user?.operatorId]
  );

  const counts = useMemo(
    () => ({
      total: baseRows.length,
      completed: baseRows.filter((t) => t.status === 'COMPLETED').length,
      inProgress: baseRows.filter((t) => t.status === 'IN_PROGRESS' || t.status === 'ACCEPTED').length,
      cancelled: baseRows.filter((t) => t.status === 'CANCELLED').length,
    }),
    [baseRows]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return baseRows.filter((t) => {
      const driverName = d.drivers.find((x) => x.id === t.driverId)?.name ?? '';
      const opName = d.operators.find((x) => x.id === t.operatorId)?.name ?? '';
      if (q && !`${t.id} ${driverName} ${opName} ${t.pickup} ${t.destination}`.toLowerCase().includes(q)) {
        return false;
      }
      if (operatorFilter !== 'ALL' && t.operatorId !== operatorFilter) return false;
      if (driverFilter !== 'ALL' && t.driverId !== driverFilter) return false;
      if (statusFilter !== 'ALL' && t.status !== statusFilter) return false;
      return true;
    });
  }, [baseRows, d.drivers, d.operators, search, operatorFilter, driverFilter, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paged = useMemo(
    () => filtered.slice((safePage - 1) * pageSize, safePage * pageSize),
    [filtered, safePage]
  );

  const exportCsv = () => {
    const header = ['Trip ID', 'Date', 'Driver', 'Operator', 'Pickup', 'Destination', 'Vehicle', 'Fare', 'Driver Earnings', 'Status'];
    const lines = filtered.map((t) => {
      const driverName = d.drivers.find((x) => x.id === t.driverId)?.name ?? '';
      const opName = d.operators.find((x) => x.id === t.operatorId)?.name ?? '';
      const plate = d.vehicles.find((x) => x.id === t.vehicleId)?.plate ?? '';
      return [
        t.id,
        beDate(t.date),
        driverName,
        opName,
        t.pickup,
        t.destination,
        plate,
        eur(t.amount),
        t.driverEarning > 0 ? eur(t.driverEarning) : '-',
        t.status,
      ]
        .map((c) => `"${c.replace(/"/g, '""')}"`)
        .join(',');
    });
    const blob = new Blob([[header.join(','), ...lines].join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'trips-report.csv';
    a.click();
    URL.revokeObjectURL(url);
    toast.success('Trips CSV exported');
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Trips</h1>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative">
            <CalendarIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
            <select
              aria-label="Date range"
              value={dateRange}
              onChange={(e) => setDateRange(e.target.value)}
              className="h-10 appearance-none rounded-xl border border-slate-200 bg-white pl-9 pr-8 text-xs font-medium text-slate-700 shadow-xs outline-none focus:border-[#133A28]"
            >
              <option value="dec2026">01/12/2026 – 28/12/2026</option>
              <option value="30d">Last 30 days</option>
              <option value="all">All time</option>
            </select>
            <ChevronDownIcon className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
          </div>

          <button
            type="button"
            onClick={exportCsv}
            className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-[#A6E234] px-4 text-xs font-bold text-[#133A28] shadow-xs transition hover:bg-[#97d428]"
          >
            ↓ Export CSV
          </button>
        </div>
      </div>

      {/* 4 KPI Stat Cards */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="flex items-center gap-4 rounded-2xl border border-slate-200/90 bg-white p-4 shadow-sm">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#EEF7F1] text-[#133A28]">
            <CarIcon className="h-5 w-5" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500">Total trips</p>
            <p className="text-2xl font-bold text-slate-900">{counts.total}</p>
          </div>
        </div>

        <div className="flex items-center gap-4 rounded-2xl border border-slate-200/90 bg-white p-4 shadow-sm">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#EEF7F1] text-[#15803D]">
            <CheckCircleIcon className="h-5 w-5" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500">Completed</p>
            <p className="text-2xl font-bold text-slate-900">{counts.completed}</p>
          </div>
        </div>

        <div className="flex items-center gap-4 rounded-2xl border border-slate-200/90 bg-white p-4 shadow-sm">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#EEF7F1] text-[#133A28]">
            <ClockIcon className="h-5 w-5" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500">In progress</p>
            <p className="text-2xl font-bold text-slate-900">{counts.inProgress}</p>
          </div>
        </div>

        <div className="flex items-center gap-4 rounded-2xl border border-slate-200/90 bg-white p-4 shadow-sm">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#EEF7F1] text-slate-700">
            <span className="text-base font-bold leading-none">✕</span>
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500">Cancelled</p>
            <p className="text-2xl font-bold text-slate-900">{counts.cancelled}</p>
          </div>
        </div>
      </div>

      {/* Filters & Table Card */}
      <div className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-sm">
        {/* Filter Row */}
        <div className="flex flex-wrap items-center gap-3 border-b border-slate-100 p-4">
          <div className="relative min-w-[220px] flex-1">
            <SearchIcon className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search trip ID or driver"
              className="h-10 w-full rounded-xl border border-slate-200 bg-white pl-10 pr-4 text-sm text-slate-700 outline-none focus:border-[#133A28]"
            />
          </div>

          {isAdmin && (
            <div className="relative">
              <select
                aria-label="Filter by operator"
                value={operatorFilter}
                onChange={(e) => {
                  setOperatorFilter(e.target.value);
                  setPage(1);
                }}
                className="h-10 appearance-none rounded-xl border border-slate-200 bg-white pl-3.5 pr-8 text-xs font-medium text-slate-700 outline-none focus:border-[#133A28]"
              >
                <option value="ALL">All operators</option>
                {d.operators.map((op) => (
                  <option key={op.id} value={op.id}>
                    {op.name}
                  </option>
                ))}
              </select>
              <ChevronDownIcon className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            </div>
          )}

          <div className="relative">
            <select
              aria-label="Filter by driver"
              value={driverFilter}
              onChange={(e) => {
                setDriverFilter(e.target.value);
                setPage(1);
              }}
              className="h-10 appearance-none rounded-xl border border-slate-200 bg-white pl-3.5 pr-8 text-xs font-medium text-slate-700 outline-none focus:border-[#133A28]"
            >
              <option value="ALL">All drivers</option>
              {d.drivers.map((drv) => (
                <option key={drv.id} value={drv.id}>
                  {drv.name}
                </option>
              ))}
            </select>
            <ChevronDownIcon className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
          </div>

          <div className="relative">
            <select
              aria-label="Filter by status"
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
              className="h-10 appearance-none rounded-xl border border-slate-200 bg-white pl-3.5 pr-8 text-xs font-medium text-slate-700 outline-none focus:border-[#133A28]"
            >
              <option value="ALL">All statuses</option>
              <option value="COMPLETED">Completed</option>
              <option value="IN_PROGRESS">In progress</option>
              <option value="ACCEPTED">Accepted</option>
              <option value="REQUESTED">Requested</option>
              <option value="CANCELLED">Cancelled</option>
            </select>
            <ChevronDownIcon className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
          </div>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full min-w-[880px] text-left text-sm">
            <thead className="bg-[#EEF5F0] text-xs font-semibold text-slate-700">
              <tr>
                <th className="px-4 py-3">Trip ID</th>
                <th className="px-4 py-3">Driver / Operator</th>
                <th className="px-4 py-3">Route</th>
                <th className="px-4 py-3">Vehicle</th>
                <th className="px-4 py-3">Fare</th>
                <th className="px-4 py-3">Driver earnings</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right" />
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {paged.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-10 text-center text-sm text-slate-500">
                    No trips match the current filters.
                  </td>
                </tr>
              ) : (
                paged.map((t, idx) => {
                  const driver = d.drivers.find((x) => x.id === t.driverId);
                  const operator = d.operators.find((x) => x.id === t.operatorId);
                  const vehicle = d.vehicles.find((x) => x.id === t.vehicleId);
                  const detailPath = `${isAdmin ? '/admin' : '/operator'}/trips/${t.id}`;

                  return (
                    <tr key={t.id} className="transition hover:bg-slate-50/70">
                      <td className="px-4 py-3.5">
                        <Link to={detailPath} className="font-bold text-slate-900 hover:text-[#133A28]">
                          #{t.id}
                        </Link>
                        <p className="text-xs text-slate-500">{beDate(t.date)}</p>
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-2.5">
                          <span
                            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-semibold text-white ${
                              AVATAR_BG[idx % AVATAR_BG.length]
                            }`}
                          >
                            {initials(driver?.name ?? 'DR')}
                          </span>
                          <div>
                            <p className="font-semibold text-slate-900">{driver?.name ?? t.driverId}</p>
                            <p className="text-xs text-slate-500">{operator?.name ?? t.operatorId}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-xs">
                        <div className="flex items-start gap-2">
                          <div className="mt-1 flex flex-col items-center">
                            <span className="h-2 w-2 rounded-full border border-slate-500 bg-white" />
                            <span className="h-3.5 w-px bg-slate-300" />
                            <span className="h-2 w-2 rounded-full bg-[#133A28]" />
                          </div>
                          <div className="space-y-1">
                            <p className="font-medium text-slate-800">{t.pickup}</p>
                            <p className="text-slate-600">{t.destination}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-xs font-medium text-slate-800">
                        {vehicle?.plate ?? t.vehicleId}
                      </td>
                      <td className="px-4 py-3.5 font-semibold text-slate-900">{eur(t.amount)}</td>
                      <td className="px-4 py-3.5 font-semibold text-slate-900">
                        {t.driverEarning > 0 ? eur(t.driverEarning) : '—'}
                      </td>
                      <td className="px-4 py-3.5">
                        <TripStatusPill status={t.status} />
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        <Link
                          to={detailPath}
                          aria-label={`View trip ${t.id}`}
                          className="text-base font-bold text-slate-400 hover:text-[#133A28]"
                        >
                          ›
                        </Link>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 px-4 py-3 text-xs text-slate-500">
          <span>
            Showing {filtered.length === 0 ? 0 : (safePage - 1) * pageSize + 1}–
            {Math.min(safePage * pageSize, filtered.length)} of {filtered.length} trips
          </span>

          <div className="flex items-center gap-1">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="flex h-7 w-7 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 disabled:opacity-40"
            >
              ‹
            </button>
            {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setPage(p)}
                className={`flex h-7 w-7 items-center justify-center rounded-lg text-xs font-semibold ${
                  p === safePage
                    ? 'bg-[#133A28] text-white'
                    : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                {p}
              </button>
            ))}
            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="flex h-7 w-7 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 disabled:opacity-40"
            >
              ›
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
