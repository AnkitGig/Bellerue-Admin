import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import {
  CarIcon,
  ChevronDownIcon,
  SearchIcon,
} from '../../../../components/common/Icons';
import { StatusBadge } from '../../../../components/common/StatusBadge';
import { useData } from '../../../../store';
import { useAuth } from '../../../../store/authStore';
import type { Vehicle } from '../../../../types/common.types';
import { vehicleService } from '../../../super-admin/vehicles/services/vehicleService';

function splitBrandModel(fullModel: string) {
  const parts = fullModel.trim().split(/\s+/);
  if (parts.length <= 1) return { brand: fullModel, model: '-' };
  return { brand: parts[0], model: parts.slice(1).join(' ') };
}

function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? '')
    .join('');
}

export function OperatorVehicles() {
  const user = useAuth((s) => s.user);
  const { vehicles, operators, assignments, drivers } = useData();

  const [search, setSearch] = useState('');
  const [fuelFilter, setFuelFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [opTab, setOpTab] = useState<'ALL' | 'ASSIGNED' | 'AVAILABLE' | 'PENDING'>('ALL');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);

  const baseRows = useMemo(
    () => vehicles.filter((v) => v.operatorId === user?.operatorId),
    [vehicles, user?.operatorId]
  );

  const myOperator = operators.find((o) => o.id === user?.operatorId);
  const fuelTypes = useMemo(() => Array.from(new Set(baseRows.map((v) => v.fuel))), [baseRows]);

  const assignedMap = useMemo(
    () =>
      new Map(
        assignments
          .filter((a) => a.operatorId === user?.operatorId)
          .map((a) => [a.vehicleId, drivers.find((d) => d.id === a.driverId)])
      ),
    [assignments, drivers, user?.operatorId]
  );

  const availabilityOf = (v: Vehicle) => {
    if (v.status !== 'APPROVED') return 'Unavailable' as const;
    return assignedMap.has(v.id) ? ('Assigned' as const) : ('Available' as const);
  };

  const opCounts = {
    ALL: baseRows.length,
    ASSIGNED: baseRows.filter((v) => availabilityOf(v) === 'Assigned').length,
    AVAILABLE: baseRows.filter((v) => availabilityOf(v) === 'Available').length,
    PENDING: baseRows.filter((v) => v.status === 'PENDING' || v.status === 'UNDER_REVIEW').length,
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return baseRows.filter((v) => {
      if (q && !`${v.plate} ${v.model}`.toLowerCase().includes(q)) return false;
      if (fuelFilter !== 'ALL' && v.fuel !== fuelFilter) return false;
      if (statusFilter !== 'ALL' && v.status !== statusFilter) return false;
      if (opTab === 'ASSIGNED' && availabilityOf(v) !== 'Assigned') return false;
      if (opTab === 'AVAILABLE' && availabilityOf(v) !== 'Available') return false;
      if (opTab === 'PENDING' && v.status !== 'PENDING' && v.status !== 'UNDER_REVIEW') return false;
      return true;
    });
  }, [baseRows, search, fuelFilter, statusFilter, opTab, assignedMap]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paged = useMemo(
    () => filtered.slice((safePage - 1) * pageSize, safePage * pageSize),
    [filtered, safePage, pageSize]
  );

  const remove = (v: Vehicle) => {
    setOpenMenuId(null);
    if (window.confirm(`Delete vehicle ${v.plate}?`)) {
      vehicleService.remove(v.id, v.operatorId).then(
        (r) => toast.success(r.message),
        (e: Error) => toast.error(e.message)
      );
    }
  };

  const exportCsv = () => {
    const header = ['Registration No.', 'Brand', 'Model', 'Year', 'Fuel Type', 'Seats', 'Status', 'Availability'];
    const lines = filtered.map((v) => {
      const { brand, model } = splitBrandModel(v.model);
      return [v.plate, brand, model, String(v.year ?? 2023), v.fuel, String(v.seats), v.status, availabilityOf(v)]
        .map((c) => `"${c.replace(/"/g, '""')}"`)
        .join(',');
    });
    const blob = new Blob([[header.join(','), ...lines].join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'my-vehicles.csv';
    a.click();
    URL.revokeObjectURL(url);
    toast.success('Vehicles report exported');
  };

  const opTabs: { key: typeof opTab; label: string; count: number }[] = [
    { key: 'ALL', label: 'All vehicles', count: opCounts.ALL },
    { key: 'ASSIGNED', label: 'Assigned', count: opCounts.ASSIGNED },
    { key: 'AVAILABLE', label: 'Available', count: opCounts.AVAILABLE },
    { key: 'PENDING', label: 'Pending approval', count: opCounts.PENDING },
  ];

  return (
    <div className="space-y-5">
      {/* Breadcrumb & Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-medium text-slate-500">
            {myOperator?.name ?? 'Operator'} / <span className="font-semibold text-slate-800">Vehicles</span>
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">Vehicles</h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={exportCsv}
            className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-[#133A28] px-4 text-xs font-semibold text-white shadow-xs transition hover:bg-[#0f2f20]"
          >
            ↓ Export Report
          </button>
          <Link
            to="/operator/vehicles/add"
            className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-[#A6E234] px-4 text-xs font-bold text-[#133A28] shadow-xs transition hover:bg-[#97d428]"
          >
            + Add vehicle
          </Link>
        </div>
      </div>

      {/* 4 Pill Tabs */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {opTabs.map((t) => {
          const active = opTab === t.key;
          return (
            <button
              key={t.key}
              type="button"
              onClick={() => {
                setOpTab(t.key);
                setPage(1);
              }}
              className={`flex items-center justify-center gap-2 rounded-2xl border px-4 py-3 text-sm font-semibold transition ${
                active
                  ? 'border-[#133A28] bg-[#133A28] text-white shadow-sm'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              <span>{t.label}</span>
              <span
                className={`inline-flex h-5 min-w-[22px] items-center justify-center rounded-full px-1.5 text-xs font-bold ${
                  active ? 'bg-white text-[#133A28]' : 'bg-[#A6E234] text-[#133A28]'
                }`}
              >
                {t.count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Search & Table Card */}
      <div className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-sm">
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
              placeholder="Search by vehicle or plate..."
              className="h-10 w-full rounded-xl border border-slate-200 bg-white pl-10 pr-4 text-sm text-slate-700 outline-none focus:border-[#133A28]"
            />
          </div>

          <div className="relative">
            <select
              aria-label="Fuel type"
              value={fuelFilter}
              onChange={(e) => {
                setFuelFilter(e.target.value);
                setPage(1);
              }}
              className="h-10 appearance-none rounded-xl border border-slate-200 bg-white pl-3.5 pr-8 text-xs font-medium text-slate-700 outline-none focus:border-[#133A28]"
            >
              <option value="ALL">Fuel type</option>
              {fuelTypes.map((fuel) => (
                <option key={fuel} value={fuel}>
                  {fuel}
                </option>
              ))}
            </select>
            <ChevronDownIcon className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
          </div>

          <div className="relative">
            <select
              aria-label="Verification"
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
              className="h-10 appearance-none rounded-xl border border-slate-200 bg-white pl-3.5 pr-8 text-xs font-medium text-slate-700 outline-none focus:border-[#133A28]"
            >
              <option value="ALL">Verification</option>
              <option value="APPROVED">Approved</option>
              <option value="PENDING">Pending</option>
              <option value="UNDER_REVIEW">Under Review</option>
              <option value="REJECTED">Rejected</option>
            </select>
            <ChevronDownIcon className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[920px] text-left text-sm">
            <thead className="bg-[#EEF5F0] text-xs font-semibold text-slate-700">
              <tr>
                <th className="px-4 py-3">Image</th>
                <th className="px-4 py-3">Registration No.</th>
                <th className="px-4 py-3">Brand</th>
                <th className="px-4 py-3">Model</th>
                <th className="px-4 py-3">Driver</th>
                <th className="px-4 py-3">Year</th>
                <th className="px-4 py-3">Fuel Type</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {paged.length === 0 ? (
                <tr>
                  <td colSpan={9} className="px-4 py-10 text-center text-sm text-slate-500">
                    No vehicles match the current filters.
                  </td>
                </tr>
              ) : (
                paged.map((v) => {
                  const { brand, model } = splitBrandModel(v.model);
                  const assignedDriver = assignedMap.get(v.id);
                  return (
                    <tr key={v.id} className="transition hover:bg-slate-50/70">
                      <td className="px-4 py-3">
                        {v.image ? (
                          <img
                            src={v.image}
                            alt={v.model}
                            className="h-10 w-16 rounded-lg border border-slate-200 object-cover"
                          />
                        ) : (
                          <div className="flex h-10 w-16 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-[#133A28]">
                            <CarIcon className="h-5 w-5" />
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3 font-semibold text-slate-900">{v.plate}</td>
                      <td className="px-4 py-3 font-medium text-slate-800">{brand}</td>
                      <td className="px-4 py-3 text-slate-700">{model}</td>
                      <td className="px-4 py-3">
                        {assignedDriver ? (
                          <div className="flex items-center gap-2">
                            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#133A28] text-[10px] font-bold text-white">
                              {initials(assignedDriver.name)}
                            </span>
                            <span className="text-xs font-semibold text-slate-900">{assignedDriver.name}</span>
                          </div>
                        ) : (
                          <span className="text-slate-400">—</span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-slate-600">{v.year ?? 2023}</td>
                      <td className="px-4 py-3 text-slate-700">{v.fuel}</td>
                      <td className="px-4 py-3">
                        <StatusBadge status={v.status} />
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end gap-2">
                          <Link
                            to={`/operator/vehicles/${v.id}`}
                            className="rounded-lg px-2 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100 hover:text-[#133A28]"
                          >
                            View
                          </Link>
                          <Link
                            to={`/operator/vehicles/${v.id}`}
                            className="rounded-lg px-2 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100 hover:text-[#133A28]"
                          >
                            Details
                          </Link>
                          <div className="relative">
                            <button
                              type="button"
                              aria-label={`Actions for ${v.plate}`}
                              onClick={() => setOpenMenuId(openMenuId === v.id ? null : v.id)}
                              className="flex h-7 w-7 items-center justify-center rounded-lg border border-slate-200 text-slate-500 hover:bg-slate-50"
                            >
                              ⋯
                            </button>
                            {openMenuId === v.id && (
                              <div className="absolute right-0 z-20 mt-1 w-40 rounded-xl border border-slate-200 bg-white p-1.5 text-left shadow-lg">
                                <Link
                                  to={`/operator/vehicles/${v.id}/edit`}
                                  onClick={() => setOpenMenuId(null)}
                                  className="block rounded-lg px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                                >
                                  Edit Vehicle
                                </Link>
                                <button
                                  type="button"
                                  onClick={() => remove(v)}
                                  className="block w-full rounded-lg px-3 py-1.5 text-left text-xs font-medium text-rose-700 hover:bg-rose-50"
                                >
                                  Delete Vehicle
                                </button>
                              </div>
                            )}
                          </div>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Footer */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 bg-white px-4 py-3 text-xs text-slate-500">
          <span>
            Showing {filtered.length === 0 ? 0 : (safePage - 1) * pageSize + 1} to{' '}
            {Math.min(safePage * pageSize, filtered.length)} of {filtered.length} vehicles
          </span>

          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1">
              {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setPage(p)}
                  className={`flex h-7 w-7 items-center justify-center rounded-lg text-xs font-semibold transition ${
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
                className="flex h-7 w-7 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 disabled:opacity-40"
              >
                ›
              </button>
            </div>

            <select
              aria-label="Rows per page"
              value={pageSize}
              onChange={(e) => {
                setPageSize(Number(e.target.value));
                setPage(1);
              }}
              className="h-7 rounded-lg border border-slate-200 bg-white px-2 text-xs font-medium text-slate-700 outline-none"
            >
              <option value={10}>10 / page</option>
              <option value={25}>25 / page</option>
              <option value={50}>50 / page</option>
            </select>
          </div>
        </div>
      </div>
    </div>
  );
}
