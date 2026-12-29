import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import {
  CalendarIcon,
  CheckCircleIcon,
  ChevronDownIcon,
  ClockIcon,
  FileTextIcon,
  MapPinIcon,
  UsersIcon,
  BuildingIcon,
} from '../../../../components/common/Icons';
import { useUiText } from '../../../../i18n/useUiText';
import { StatusBadge } from '../../../../components/common/StatusBadge';
import { useData } from '../../../../store';
import type { Operator, Status } from '../../../../types/common.types';
import { operatorService, type ApiOperator } from '../services/operatorService';

type TabKey = 'PENDING' | 'UNDER_REVIEW' | 'APPROVED' | 'REJECTED';

const AVATAR_BG = ['bg-[#133A28]', 'bg-[#2563EB]', 'bg-[#0F766E]', 'bg-[#E14D3D]', 'bg-amber-600'];

function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? '')
    .join('');
}

export function OperatorRequests() {
  const tr = useUiText();
  const { documents } = useData();
  const [operators, setOperators] = useState<ApiOperator[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [activeTab, setActiveTab] = useState<TabKey>('PENDING');
  const [rangeFilter, setRangeFilter] = useState<'30d' | '7d' | 'all'>('30d');
  const [selectedId, setSelectedId] = useState<string>('');
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const [rejectTarget, setRejectTarget] = useState<Operator | null>(null);
  const [rejectReason, setRejectReason] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    setLoadError('');
    operatorService
      .getOperators({ page: 1, limit: 100 })
      .then((res) => {
        if (active && Array.isArray(res.data)) {
          setOperators(res.data);
        }
      })
      .catch(() => {
        if (active) setLoadError('Failed to load operator requests from server.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const counts = useMemo(
    () => ({
      PENDING: operators.filter((o) => o.status === 'PENDING').length,
      UNDER_REVIEW: operators.filter((o) => o.status === 'UNDER_REVIEW').length,
      APPROVED: operators.filter((o) => o.status === 'APPROVED').length,
      REJECTED: operators.filter((o) => o.status === 'REJECTED').length,
      TOTAL: operators.length,
    }),
    [operators]
  );

  const filtered = useMemo(
    () => operators.filter((o) => o.status === activeTab),
    [operators, activeTab]
  );

  const selected = useMemo(
    () => filtered.find((o) => o.id === selectedId) ?? filtered[0] ?? operators[0] ?? null,
    [filtered, selectedId, operators]
  );

  const selectedDocs = useMemo(() => {
    if (!selected) return [];
    return documents.filter((d) => d.operatorId === selected.id && !d.vehicleId && !d.driverId);
  }, [documents, selected]);

  const handleStatusChange = async (op: Operator, status: Status, reason?: string) => {
    setOpenMenuId(null);
    try {
      await operatorService.updateOperatorStatus(op.id, status, reason);
      setOperators((prev) =>
        prev.map((x) => (x.id === op.id ? { ...x, status, reason } : x))
      );
      toast.success(`${op.name} marked as ${status.replace('_', ' ')}`);
    } catch {
      toast.error('Failed to update operator status.');
    }
  };

  const submitReject = async () => {
    if (!rejectTarget) return;
    const reason = rejectReason.trim() || 'Application did not meet verification requirements.';
    await handleStatusChange(rejectTarget, 'REJECTED', reason);
    setRejectTarget(null);
    setRejectReason('');
  };

  const tabs: { key: TabKey; label: string; count: number }[] = [
    { key: 'PENDING', label: 'Pending', count: counts.PENDING },
    { key: 'UNDER_REVIEW', label: 'Under Review', count: counts.UNDER_REVIEW },
    { key: 'APPROVED', label: 'Approved', count: counts.APPROVED },
    { key: 'REJECTED', label: 'Rejected', count: counts.REJECTED },
  ];

  return (
    <div className="space-y-5">
      {/* Page Header */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">{tr('Operator Requests')}</h1>
          <p className="mt-0.5 text-sm text-slate-500">Review and manage new operator registrations</p>
        </div>
        <div className="relative">
          <CalendarIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
          <select
            aria-label="Date range"
            value={rangeFilter}
            onChange={(e) => setRangeFilter(e.target.value as '30d' | '7d' | 'all')}
            className="h-10 appearance-none rounded-xl border border-slate-200 bg-white pl-9 pr-8 text-sm font-medium text-slate-700 shadow-sm outline-none transition hover:border-slate-300 focus:border-[#133A28]"
          >
            <option value="30d">Last 30 Days</option>
            <option value="7d">Last 7 Days</option>
            <option value="all">All Time</option>
          </select>
          <ChevronDownIcon className="pointer-events-none absolute right-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="flex items-center gap-4 rounded-2xl border border-slate-200/80 bg-[#F7FAF8] p-4 shadow-sm">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-emerald-100/80 text-[#133A28]">
            <UsersIcon className="h-5 w-5" />
          </div>
          <div>
            <p className="text-2xl font-bold text-slate-900">{counts.PENDING}</p>
            <p className="text-xs font-medium text-slate-500">Pending Requests</p>
          </div>
        </div>

        <div className="flex items-center gap-4 rounded-2xl border border-emerald-200/70 bg-[#EEF7F1] p-4 shadow-sm">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#15803D] text-white">
            <CheckCircleIcon className="h-5 w-5" />
          </div>
          <div>
            <p className="text-2xl font-bold text-slate-900">{counts.APPROVED}</p>
            <p className="text-xs font-medium text-slate-600">Approved Operators</p>
          </div>
        </div>

        <div className="flex items-center gap-4 rounded-2xl border border-rose-200/70 bg-[#FDF2F2] p-4 shadow-sm">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#E14D3D] text-white">
            <span className="text-base font-bold leading-none">✕</span>
          </div>
          <div>
            <p className="text-2xl font-bold text-slate-900">{counts.REJECTED}</p>
            <p className="text-xs font-medium text-slate-600">Rejected Requests</p>
          </div>
        </div>

        <div className="flex items-center gap-4 rounded-2xl border border-slate-200/80 bg-[#F3F8F5] p-4 shadow-sm">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#133A28] text-white">
            <BuildingIcon className="h-5 w-5" />
          </div>
          <div>
            <p className="text-2xl font-bold text-slate-900">{counts.TOTAL}</p>
            <p className="text-xs font-medium text-slate-500">Total Operators</p>
          </div>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex flex-wrap items-center gap-2">
        {tabs.map((tab) => {
          const active = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => setActiveTab(tab.key)}
              className={`rounded-xl px-4 py-2 text-sm font-semibold transition ${
                active
                  ? 'bg-[#133A28] text-white shadow-sm'
                  : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              {tr(tab.label)} ({tab.count})
            </button>
          );
        })}
      </div>

      {/* Requests Table */}
      <div className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[880px] text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50/80 text-xs font-semibold uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-4 py-3.5">#</th>
                <th className="px-4 py-3.5">Company Details</th>
                <th className="px-4 py-3.5">Contact Person</th>
                <th className="px-4 py-3.5">Documents</th>
                <th className="px-4 py-3.5">Applied On</th>
                <th className="px-4 py-3.5">Status</th>
                <th className="px-4 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={7} className="px-4 py-10 text-center text-sm text-slate-500">
                    Loading operator requests...
                  </td>
                </tr>
              ) : loadError ? (
                <tr>
                  <td colSpan={7} className="px-4 py-10 text-center text-sm text-rose-600">
                    {loadError}
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-10 text-center text-sm text-slate-500">
                    No operator requests in <span className="font-medium text-slate-700">{activeTab.replace('_', ' ')}</span>.
                  </td>
                </tr>
              ) : (
                filtered.map((op, idx) => {
                  const opDocs = documents.filter((d) => d.operatorId === op.id && !d.vehicleId && !d.driverId);
                  const docCount = op._count?.documents ?? opDocs.length;
                  const isSelected = selected?.id === op.id;
                  const docStatus = op.status === 'APPROVED'
                    ? 'Verified'
                    : op.status === 'REJECTED'
                      ? 'Rejected'
                      : 'Pending';

                  return (
                    <tr
                      key={op.id}
                      onClick={() => setSelectedId(op.id)}
                      className={`cursor-pointer transition ${
                        isSelected ? 'bg-[#F3F8F5]' : 'hover:bg-slate-50/70'
                      }`}
                    >
                      <td className="px-4 py-4 font-medium text-slate-600">
                        {String(idx + 1).padStart(3, '0')}
                      </td>
                      <td className="px-4 py-4">
                        <div className="flex items-center gap-3">
                          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-xs font-bold text-[#133A28] shadow-xs">
                            {initials(op.name)}
                          </div>
                          <div>
                            <p className="font-semibold text-slate-900">{op.name}</p>
                            <p className="text-xs text-slate-500">VAT: {op.vat}</p>
                            <p className="mt-0.5 flex items-center gap-1 text-xs text-slate-500">
                              <MapPinIcon className="h-3.5 w-3.5 text-slate-400" />
                              {op.city}, {op.country || 'Belgium'}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-4">
                        <div className="flex items-center gap-3">
                          <div
                            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-semibold text-white ${
                              AVATAR_BG[idx % AVATAR_BG.length]
                            }`}
                          >
                            {initials(op.contact)}
                          </div>
                          <div className="min-w-0">
                            <p className="font-medium text-slate-900">{op.contact}</p>
                            {op.phone && <p className="text-xs text-slate-500">{op.phone}</p>}
                            {op.email && <p className="truncate text-xs text-slate-500">{op.email}</p>}
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-4">
                        <div className="flex items-center gap-1.5 font-medium text-slate-800">
                          <FileTextIcon className="h-4 w-4 text-slate-400" />
                          <span>{docCount}</span>
                        </div>
                        <span
                          className={`mt-1 inline-block rounded-md px-2 py-0.5 text-[11px] font-medium ${
                            docStatus === 'Verified'
                              ? 'bg-emerald-50 text-emerald-700'
                              : docStatus === 'Rejected'
                                ? 'bg-rose-50 text-rose-700'
                                : 'bg-amber-50 text-amber-700'
                          }`}
                        >
                          {docStatus}
                        </span>
                      </td>
                      <td className="px-4 py-4 text-xs text-slate-600">
                        <p className="font-medium text-slate-800">24/12/2026</p>
                        <p className="text-slate-400">10:30 AM</p>
                      </td>
                      <td className="px-4 py-4">
                        <StatusBadge status={op.status} />
                      </td>
                      <td className="px-4 py-4" onClick={(e) => e.stopPropagation()}>
                        <div className="flex items-center justify-end gap-2">
                          <Link
                            to={`/admin/operators/${op.id}`}
                            className="rounded-lg bg-[#133A28] px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-[#0f2f20]"
                          >
                            View Details
                          </Link>
                          <div className="flex flex-col gap-1">
                            {op.status !== 'APPROVED' && (
                              <button
                                type="button"
                                onClick={() => handleStatusChange(op, 'APPROVED')}
                                className="rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 transition hover:bg-emerald-100"
                              >
                                ✓ Approve
                              </button>
                            )}
                            {op.status !== 'REJECTED' && (
                              <button
                                type="button"
                                onClick={() => {
                                  setRejectTarget(op);
                                  setRejectReason('');
                                }}
                                className="rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1 text-xs font-semibold text-rose-700 transition hover:bg-rose-100"
                              >
                                ✕ Reject
                              </button>
                            )}
                          </div>
                          <div className="relative">
                            <button
                              type="button"
                              aria-label={`More actions for ${op.name}`}
                              onClick={() => setOpenMenuId(openMenuId === op.id ? null : op.id)}
                              className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-500 hover:bg-slate-50"
                            >
                              ⋮
                            </button>
                            {openMenuId === op.id && (
                              <div className="absolute right-0 z-20 mt-1 w-44 rounded-xl border border-slate-200 bg-white p-1.5 text-left shadow-lg">
                                <button
                                  type="button"
                                  onClick={() => handleStatusChange(op, 'UNDER_REVIEW')}
                                  className="block w-full rounded-lg px-3 py-1.5 text-left text-xs font-medium text-slate-700 hover:bg-slate-50"
                                >
                                  Mark Under Review
                                </button>
                                <Link
                                  to={`/admin/operators/${op.id}`}
                                  className="block rounded-lg px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                                >
                                  Open Operator Profile
                                </Link>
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
      </div>

      {/* Bottom Split Panel: Request Details & Uploaded Documents */}
      {selected && (
        <div className="grid gap-4 lg:grid-cols-3">
          <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-sm lg:col-span-2">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-sm font-semibold text-slate-900">Request Details</h2>
              <StatusBadge status={selected.status} />
            </div>
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
              <div className="flex h-20 w-24 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-base font-bold text-[#133A28]">
                {initials(selected.name)}
              </div>
              <div className="min-w-0 flex-1 space-y-1.5">
                <h3 className="text-lg font-bold text-slate-900">{selected.name}</h3>
                <p className="text-sm text-slate-500">
                  {selected.description || `Registered fleet operator based in ${selected.city}, ${selected.country || 'Belgium'}.`}
                </p>
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 pt-1 text-xs text-slate-600">
                  <span className="inline-flex items-center gap-1">
                    <MapPinIcon className="h-3.5 w-3.5 text-[#133A28]" />
                    {selected.city}, {selected.country || 'Belgium'}
                  </span>
                  {selected.phone && <span>{selected.phone}</span>}
                  {selected.email && <span>{selected.email}</span>}
                  {selected.website && <span>{selected.website}</span>}
                </div>
              </div>
            </div>
          </div>

          <div className="flex flex-col justify-between rounded-2xl border border-slate-200/90 bg-white p-5 shadow-sm">
            <div>
              <h2 className="mb-3 text-sm font-semibold text-slate-900">Uploaded Documents</h2>
              {selectedDocs.length === 0 ? (
                <p className="text-xs text-slate-500">No company documents uploaded yet.</p>
              ) : (
                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                  {selectedDocs.slice(0, 3).map((doc) => (
                    <div
                      key={doc.id}
                      className="rounded-xl border border-slate-200 bg-slate-50/70 p-2.5 text-center"
                    >
                      <div className="mx-auto mb-1.5 flex h-10 w-10 items-center justify-center rounded-lg bg-white text-[#133A28] shadow-xs">
                        <FileTextIcon className="h-5 w-5" />
                      </div>
                      <p className="truncate text-[11px] font-medium text-slate-700">{doc.type}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
            <div className="mt-4 flex justify-end">
              <Link
                to={`/admin/operators/${selected.id}`}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#133A28] px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-[#0f2f20]"
              >
                View All Documents →
              </Link>
            </div>
          </div>
        </div>
      )}

      {/* Reject Reason Modal */}
      {rejectTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-5 shadow-xl">
            <h3 className="text-base font-bold text-slate-900">Reject {rejectTarget.name}</h3>
            <p className="mt-1 text-xs text-slate-500">
              Provide a reason for rejecting this operator request. This will be visible to the operator.
            </p>
            <textarea
              rows={3}
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              placeholder="e.g. Missing valid transport licence or unreadable VAT certificate"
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
