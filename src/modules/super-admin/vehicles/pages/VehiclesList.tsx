import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';
import {
  CalendarIcon,
  CarIcon,
  CheckCircleIcon,
  ChevronDownIcon,
  ClockIcon,
  SearchIcon,
} from '../../../../components/common/Icons';
import { Pagination } from '../../../../components/data-table/Pagination';
import { useUiText } from '../../../../i18n/useUiText';
import { StatusBadge } from '../../../../components/common/StatusBadge';
import { useAuth } from '../../../../store/authStore';
import type { Status, Vehicle } from '../../../../types/common.types';
import { operatorService, type ApiOperator } from '../../operators/services/operatorService';
import { vehicleService, type ApiVehicle } from '../services/vehicleService';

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

export function VehiclesList() {
  const tr = useUiText();
  const user = useAuth((s) => s.user);
  const [vehicles, setVehicles] = useState<ApiVehicle[]>([]);
  const [operators, setOperators] = useState<ApiOperator[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [params] = useSearchParams();
  const isAdmin = user?.role === 'SUPER_ADMIN';
  const pendingOnly = isAdmin && params.get('status') === 'PENDING';

  useEffect(() => {
    let active = true;
    setLoading(true);
    setLoadError('');
    Promise.all([
      vehicleService.getVehicles({ page: 1, limit: 100 }),
      operatorService.getOperators({ page: 1, limit: 100 }).catch(() => ({ data: [] as ApiOperator[] })),
    ])
      .then(([vRes, oRes]) => {
        if (!active) return;
        setVehicles(Array.isArray(vRes.data) ? vRes.data : []);
        setOperators(Array.isArray(oRes.data) ? oRes.data : []);
      })
      .catch(() => {
        if (active) setLoadError('Failed to load vehicles from server.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const [search, setSearch] = useState('');
  const [operatorFilter, setOperatorFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState(pendingOnly ? 'PENDING_GROUP' : 'ALL');
  const [fuelFilter, setFuelFilter] = useState('ALL');
  const [rangeFilter, setRangeFilter] = useState('ALL');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const [rejectTarget, setRejectTarget] = useState<Vehicle | null>(null);
  const [rejectReason, setRejectReason] = useState('');

  useEffect(() => {
    setStatusFilter(pendingOnly ? 'PENDING_GROUP' : 'ALL');
    setPage(1);
  }, [pendingOnly]);

  const baseRows = useMemo(
    () => (isAdmin ? vehicles : vehicles.filter((v) => v.operatorId === user?.operatorId)),
    [isAdmin, vehicles, user?.operatorId]
  );

  const counts = useMemo(
    () => ({
      total: baseRows.length,
      pending: baseRows.filter((v) => v.status === 'PENDING' || v.status === 'UNDER_REVIEW').length,
      approved: baseRows.filter((v) => v.status === 'APPROVED').length,
      rejected: baseRows.filter((v) => v.status === 'REJECTED').length,
    }),
    [baseRows]
  );

  const fuelTypes = useMemo(() => Array.from(new Set(baseRows.map((v) => v.fuel))), [baseRows]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return baseRows.filter((v) => {
      const opName = v.operator?.name ?? operators.find((o) => o.id === v.operatorId)?.name ?? '';
      if (q && !`${v.plate} ${v.model} ${opName}`.toLowerCase().includes(q)) return false;
      if (operatorFilter !== 'ALL' && v.operatorId !== operatorFilter) return false;
      if (fuelFilter !== 'ALL' && v.fuel !== fuelFilter) return false;
      if (statusFilter === 'PENDING_GROUP') {
        if (v.status !== 'PENDING' && v.status !== 'UNDER_REVIEW') return false;
      } else if (statusFilter !== 'ALL' && v.status !== statusFilter) {
        return false;
      }
      return true;
    });
  }, [baseRows, operators, search, operatorFilter, fuelFilter, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paged = useMemo(
    () => filtered.slice((safePage - 1) * pageSize, safePage * pageSize),
    [filtered, safePage, pageSize]
  );

  const remove = (v: Vehicle) => {
    if (window.confirm(`Delete vehicle ${v.plate}?`)) {
      vehicleService.remove(v.id, v.operatorId).then(
        (r) => toast.success(r.message),
        (e: Error) => toast.error(e.message)
      );
    }
  };

  const handleStatus = async (v: Vehicle, status: Status, reason?: string) => {
    setOpenMenuId(null);
    try {
      await vehicleService.updateVehicleStatus(v.id, status, reason);
      setVehicles((prev) =>
        prev.map((x) => (x.id === v.id ? { ...x, status, reason } : x))
      );
      toast.success(`Vehicle marked as ${status.replace('_', ' ')}`);
    } catch {
      toast.error('Failed to update vehicle status.');
    }
  };

  const submitReject = async () => {
    if (!rejectTarget) return;
    const reason = rejectReason.trim() || 'Vehicle did not meet verification requirements.';
    await handleStatus(rejectTarget, 'REJECTED', reason);
    setRejectTarget(null);
    setRejectReason('');
  };

  const exportCsv = () => {
    const header = ['Registration No.', 'Brand', 'Model', 'Operator', 'Year', 'Fuel Type', 'Status'];
    const lines = filtered.map((v) => {
      const { brand, model } = splitBrandModel(v.model);
      const opName = v.operator?.name ?? operators.find((o) => o.id === v.operatorId)?.name ?? '';
      return [v.plate, brand, model, opName, String(v.year ?? 2023), v.fuel, v.status]
        .map((c) => `"${c.replace(/"/g, '""')}"`)
        .join(',');
    });
    const blob = new Blob([[header.join(','), ...lines].join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = pendingOnly ? 'vehicle-verification.csv' : 'vehicles-report.csv';
    a.click();
    URL.revokeObjectURL(url);
    toast.success('Vehicles report exported');
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            {pendingOnly ? tr('Vehicle Verification') : tr('Vehicles')}
          </h1>
          <p className="mt-0.5 text-sm text-slate-500">
            {pendingOnly
              ? 'Review and verify pending vehicle submissions from operators'
              : 'Manage and verify vehicles from all operators'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={exportCsv}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#133A28] px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-[#0f2f20]"
          >
            ↓ Export Report
          </button>
          {isAdmin ? (
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setOperatorFilter('ALL');
                setFuelFilter('ALL');
                setRangeFilter('ALL');
                setStatusFilter(pendingOnly ? 'PENDING_GROUP' : 'ALL');
              }}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#6CC24A] px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-[#5eb33d]"
            >
              + Add Filter
            </button>
          ) : (
            <Link
              to="/operator/vehicles/add"
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#6CC24A] px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-[#5eb33d]"
            >
              + Add Vehicle
            </Link>
          )}
        </div>
      </div>

      {/* 4 KPI Stat Cards */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="flex items-center gap-4 rounded-2xl border border-slate-200/80 bg-[#F7FAF8] p-4 shadow-sm">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-100/80 text-[#133A28]">
            <CarIcon className="h-5 w-5" />
          </div>
          <div>
            <p className="text-2xl font-bold text-slate-900">{counts.total}</p>
            <p className="text-xs font-medium text-slate-500">Total Vehicles</p>
          </div>
        </div>

        <div className="flex items-center gap-4 rounded-2xl border border-amber-200/70 bg-[#FFF8EE] p-4 shadow-sm">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-amber-100 text-amber-600">
            <ClockIcon className="h-5 w-5" />
          </div>
          <div>
            <p className="text-2xl font-bold text-slate-900">{counts.pending}</p>
            <p className="text-xs font-medium text-slate-600">Pending Verification</p>
          </div>
        </div>

        <div className="flex items-center gap-4 rounded-2xl border border-emerald-200/70 bg-[#EEF7F1] p-4 shadow-sm">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#15803D] text-white">
            <CheckCircleIcon className="h-5 w-5" />
          </div>
          <div>
            <p className="text-2xl font-bold text-slate-900">{counts.approved}</p>
            <p className="text-xs font-medium text-slate-600">Approved Vehicles</p>
          </div>
        </div>

        <div className="flex items-center gap-4 rounded-2xl border border-rose-200/70 bg-[#FDF2F2] p-4 shadow-sm">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#E14D3D] text-white">
            <span className="text-base font-bold leading-none">✕</span>
          </div>
          <div>
            <p className="text-2xl font-bold text-slate-900">{counts.rejected}</p>
            <p className="text-xs font-medium text-slate-600">Rejected Vehicles</p>
          </div>
        </div>
      </div>

      {/* Search & Filter Row */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative min-w-[260px] flex-1">
          <SearchIcon className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search by registration number, brand or operator..."
            className="h-10 w-full rounded-xl border border-slate-200 bg-white pl-10 pr-4 text-sm text-slate-700 outline-none transition focus:border-[#133A28]"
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
              <option value="ALL">All Operators</option>
              {operators.map((op) => (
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
            aria-label="Filter by status"
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            className="h-10 appearance-none rounded-xl border border-slate-200 bg-white pl-3.5 pr-8 text-xs font-medium text-slate-700 outline-none focus:border-[#133A28]"
          >
            <option value="ALL">All Status</option>
            <option value="PENDING_GROUP">Pending / Under Review</option>
            <option value="APPROVED">Approved</option>
            <option value="PENDING">Pending</option>
            <option value="UNDER_REVIEW">Under Review</option>
            <option value="REJECTED">Rejected</option>
          </select>
          <ChevronDownIcon className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
        </div>

        <div className="relative">
          <select
            aria-label="Filter by fuel type"
            value={fuelFilter}
            onChange={(e) => {
              setFuelFilter(e.target.value);
              setPage(1);
            }}
            className="h-10 appearance-none rounded-xl border border-slate-200 bg-white pl-3.5 pr-8 text-xs font-medium text-slate-700 outline-none focus:border-[#133A28]"
          >
            <option value="ALL">All Fuel Types</option>
            {fuelTypes.map((fuel) => (
              <option key={fuel} value={fuel}>
                {fuel}
              </option>
            ))}
          </select>
          <ChevronDownIcon className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
        </div>

        <div className="relative">
          <CalendarIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <select
            aria-label="Select date range"
            value={rangeFilter}
            onChange={(e) => setRangeFilter(e.target.value)}
            className="h-10 appearance-none rounded-xl border border-slate-200 bg-white pl-9 pr-8 text-xs font-medium text-slate-700 outline-none focus:border-[#133A28]"
          >
            <option value="ALL">Select Date Range</option>
            <option value="30d">Last 30 Days</option>
            <option value="7d">Last 7 Days</option>
          </select>
          <ChevronDownIcon className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
        </div>
      </div>

      {/* Vehicles Table */}
      <div className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[920px] text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50/80 text-xs font-semibold text-slate-600">
              <tr>
                <th className="px-4 py-3.5">{tr('Image')}</th>
                <th className="px-4 py-3.5">{tr('Registration No.')}</th>
                <th className="px-4 py-3.5">{tr('Brand')}</th>
                <th className="px-4 py-3.5">{tr('Model')}</th>
                <th className="px-4 py-3.5">{tr('Operator')}</th>
                <th className="px-4 py-3.5">{tr('Year')}</th>
                <th className="px-4 py-3.5">{tr('Fuel Type')}</th>
                <th className="px-4 py-3.5">{tr('Status')}</th>
                <th className="px-4 py-3.5 text-right">{tr('Actions')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={9} className="px-4 py-10 text-center text-sm text-slate-500">
                    Loading vehicles...
                  </td>
                </tr>
              ) : loadError ? (
                <tr>
                  <td colSpan={9} className="px-4 py-10 text-center text-sm text-rose-600">
                    {loadError}
                  </td>
                </tr>
              ) : paged.length === 0 ? (
                <tr>
                  <td colSpan={9} className="px-4 py-10 text-center text-sm text-slate-500">
                    No vehicles match the current filters.
                  </td>
                </tr>
              ) : (
                paged.map((v) => {
                  const { brand, model } = splitBrandModel(v.model);
                  const op = v.operator ?? operators.find((o) => o.id === v.operatorId);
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
                          <div className="flex h-10 w-16 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-[#133A28]">
                            <CarIcon className="h-5 w-5" />
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3 font-semibold text-slate-900">{v.plate}</td>
                      <td className="px-4 py-3 font-medium text-slate-800">{brand}</td>
                      <td className="px-4 py-3 text-slate-700">{model}</td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#EEF7F1] text-[10px] font-bold text-[#133A28]">
                            {initials(op?.name ?? 'OP')}
                          </span>
                          <span className="text-xs font-medium text-slate-800">{op?.name ?? '-'}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-slate-600">{v.year ?? 2023}</td>
                      <td className="px-4 py-3 text-slate-700">{v.fuel}</td>
                      <td className="px-4 py-3">
                        <StatusBadge status={v.status} />
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end gap-2">
                          {isAdmin ? (
                            <>
                              <Link
                                to={`/admin/vehicles/${v.id}`}
                                className="rounded-lg px-2 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100 hover:text-[#133A28]"
                              >
                                View
                              </Link>
                              <Link
                                to={`/admin/vehicles/${v.id}`}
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
                                  <div className="absolute right-0 z-20 mt-1 w-44 rounded-xl border border-slate-200 bg-white p-1.5 text-left shadow-lg">
                                    <button
                                      type="button"
                                      onClick={() => handleStatus(v, 'APPROVED')}
                                      className="block w-full rounded-lg px-3 py-1.5 text-left text-xs font-medium text-emerald-700 hover:bg-emerald-50"
                                    >
                                      ✓ Approve Vehicle
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => handleStatus(v, 'UNDER_REVIEW')}
                                      className="block w-full rounded-lg px-3 py-1.5 text-left text-xs font-medium text-slate-700 hover:bg-slate-50"
                                    >
                                      Mark Under Review
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setOpenMenuId(null);
                                        setRejectTarget(v);
                                        setRejectReason('');
                                      }}
                                      className="block w-full rounded-lg px-3 py-1.5 text-left text-xs font-medium text-rose-700 hover:bg-rose-50"
                                    >
                                      ✕ Reject Vehicle
                                    </button>
                                  </div>
                                )}
                              </div>
                            </>
                          ) : (
                            <>
                              <Link
                                to={`/operator/vehicles/${v.id}/edit`}
                                className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                              >
                                Edit
                              </Link>
                              <button
                                type="button"
                                onClick={() => remove(v)}
                                className="rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1 text-xs font-medium text-rose-700 hover:bg-rose-100"
                              >
                                Delete
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        <Pagination
          page={safePage}
          pageSize={pageSize}
          total={filtered.length}
          label="vehicles"
          onPageChange={setPage}
          onPageSizeChange={setPageSize}
        />
      </div>

      {/* Reject Reason Modal */}
      {rejectTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-5 shadow-xl">
            <h3 className="text-base font-bold text-slate-900">Reject Vehicle {rejectTarget.plate}</h3>
            <p className="mt-1 text-xs text-slate-500">
              Provide a reason for rejecting this vehicle submission.
            </p>
            <textarea
              rows={3}
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              placeholder="Enter rejection reason..."
              className="mt-3 w-full rounded-xl border border-slate-200 p-3 text-sm outline-none focus:border-[#133A28]"
            />
            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setRejectTarget(null)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={submitReject}
                className="rounded-xl bg-[#E14D3D] px-4 py-2 text-xs font-semibold text-white hover:bg-rose-700"
              >
                Confirm Reject
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
