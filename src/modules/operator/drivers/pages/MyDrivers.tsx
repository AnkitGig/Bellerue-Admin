import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import { paths } from '../../../../app/router/paths';
import { SearchIcon } from '../../../../components/common/Icons';
import { StatusBadge } from '../../../../components/common/StatusBadge';
import { useData } from '../../../../store';
import { useAuth } from '../../../../store/authStore';
import type { Membership, Status } from '../../../../types/common.types';
import { eur } from '../../../../utils/currency';
import { driverRequestService } from '../../driver-requests/services/driverRequestService';

function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? '')
    .join('');
}

const TABS: { key: string; label: string }[] = [
  { key: 'ALL', label: 'All' },
  { key: 'PENDING', label: 'Pending' },
  { key: 'UNDER_REVIEW', label: 'Under review' },
  { key: 'APPROVED', label: 'Approved' },
  { key: 'REJECTED', label: 'Rejected' },
];

export function MyDrivers({ requests = false }: { requests?: boolean }) {
  const operatorId = useAuth((s) => s.user?.operatorId);
  const d = useData();
  const [tab, setTab] = useState('ALL');
  const [search, setSearch] = useState('');
  const [sortAsc, setSortAsc] = useState(true);
  const [page, setPage] = useState(1);
  const [reasonModal, setReasonModal] = useState<{ membership: Membership; status: Status; title: string } | null>(null);
  const [reasonText, setReasonText] = useState('');
  const pageSize = 10;

  // Only this operator's memberships and trips are read.
  const operatorMemberships = useMemo(
    () => d.memberships.filter((m) => m.operatorId === operatorId),
    [d.memberships, operatorId]
  );

  const driverOf = (driverId: string) => d.drivers.find((x) => x.id === driverId);
  const tripsOf = (driverId: string) =>
    d.trips.filter((t) => t.operatorId === operatorId && t.driverId === driverId && t.status === 'COMPLETED');

  const counts = useMemo(
    () => ({
      ALL: operatorMemberships.length,
      PENDING: operatorMemberships.filter((m) => m.status === 'PENDING').length,
      UNDER_REVIEW: operatorMemberships.filter((m) => m.status === 'UNDER_REVIEW').length,
      APPROVED: operatorMemberships.filter((m) => m.status === 'APPROVED').length,
      REJECTED: operatorMemberships.filter((m) => m.status === 'REJECTED').length,
    }),
    [operatorMemberships]
  );

  const rows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return operatorMemberships
      .filter((m) => (requests ? tab === 'ALL' || m.status === tab : m.status === 'APPROVED'))
      .filter((m) => {
        if (!q) return true;
        const drv = driverOf(m.driverId);
        return `${drv?.name ?? ''} ${drv?.phone ?? ''}`.toLowerCase().includes(q);
      })
      .sort((a, b) => {
        const na = driverOf(a.driverId)?.name ?? '';
        const nb = driverOf(b.driverId)?.name ?? '';
        return sortAsc ? na.localeCompare(nb) : nb.localeCompare(na);
      });
  }, [operatorMemberships, requests, tab, search, sortAsc, d.drivers]);

  const totalPages = Math.max(1, Math.ceil(rows.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paged = useMemo(
    () => rows.slice((safePage - 1) * pageSize, safePage * pageSize),
    [rows, safePage]
  );

  const updateStatus = async (m: Membership, status: Status, reason?: string) => {
    const res = await driverRequestService.setStatus(m.id, status, reason);
    toast.success(res.message);
  };

  const submitReason = () => {
    if (!reasonModal) return;
    const reason =
      reasonText.trim() ||
      (reasonModal.status === 'SUSPENDED' ? 'Suspended by operator.' : 'Request rejected by operator.');
    void updateStatus(reasonModal.membership, reasonModal.status, reason);
    setReasonModal(null);
    setReasonText('');
  };

  const exportCsv = () => {
    const header = ['Name', 'Phone', 'Licence expiry', 'Completed trips', 'Earnings', 'Status'];
    const lines = rows.map((m) => {
      const drv = driverOf(m.driverId);
      const t = tripsOf(m.driverId);
      return [
        drv?.name ?? '',
        drv?.phone ?? '',
        drv?.licenceExpiry ?? '',
        String(t.length),
        eur(t.reduce((s, x) => s + x.driverEarning, 0)),
        m.status,
      ]
        .map((c) => `"${c.replace(/"/g, '""')}"`)
        .join(',');
    });
    const blob = new Blob([[header.join(','), ...lines].join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = requests ? 'driver-requests.csv' : 'my-drivers.csv';
    a.click();
    URL.revokeObjectURL(url);
    toast.success('CSV exported');
  };

  const title = requests ? 'Driver requests' : 'My drivers';

  return (
    <div className="space-y-5">
      {/* Breadcrumb & Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-medium text-slate-500">
            <Link to={paths.operator.dashboard} className="text-[#15803D] hover:underline">
              Overview
            </Link>{' '}
            / <span className="text-slate-600">{title}</span>
          </p>
          <div className="mt-1 flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-bold tracking-tight text-[#133A28]">{title}</h1>
            <span className="rounded-full bg-[#E6F1E9] px-3 py-0.5 text-xs font-semibold text-[#133A28]">
              {rows.length} {rows.length === 1 ? 'record' : 'records'}
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={exportCsv}
          className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-[#A6E234] px-4 text-xs font-bold text-[#133A28] shadow-xs transition hover:bg-[#97d428]"
        >
          ↓ Export CSV
        </button>
      </div>

      {/* Main Table Card */}
      <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-sm">
        {/* Tabs & Search */}
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          {requests ? (
            <div className="flex flex-wrap items-center gap-2">
              {TABS.map((t) => {
                const count = counts[t.key as keyof typeof counts];
                const active = tab === t.key;
                return (
                  <button
                    key={t.key}
                    type="button"
                    aria-pressed={active}
                    onClick={() => {
                      setTab(t.key);
                      setPage(1);
                    }}
                    className={`rounded-xl px-3.5 py-1.5 text-xs font-semibold transition ${
                      active
                        ? 'bg-[#133A28] text-white shadow-xs'
                        : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    {t.label}
                    {count > 0 ? ` (${count})` : ''}
                  </button>
                );
              })}
            </div>
          ) : (
            <div />
          )}

          <div className="relative w-full sm:w-64">
            <SearchIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search by name or phone"
              className="h-9 w-full rounded-xl border border-slate-200 bg-white pl-9 pr-3 text-xs text-slate-700 outline-none focus:border-[#133A28]"
            />
          </div>
        </div>

        {/* Table */}
        <div className="overflow-x-auto rounded-xl border border-slate-100">
          <table className="w-full min-w-[820px] text-left text-sm">
            <thead className="bg-[#EEF5F0] text-xs font-semibold text-slate-700">
              <tr>
                <th className="px-4 py-3">#</th>
                <th className="px-4 py-3">
                  <button
                    type="button"
                    onClick={() => setSortAsc((v) => !v)}
                    className="inline-flex items-center gap-1 hover:text-[#133A28]"
                  >
                    Name <span className="text-[11px]">{sortAsc ? '↑' : '↓'}</span>
                  </button>
                </th>
                <th className="px-4 py-3">Phone</th>
                <th className="px-4 py-3">Licence expiry</th>
                <th className="px-4 py-3">Completed trips</th>
                <th className="px-4 py-3">Earnings</th>
                <th className="px-4 py-3">Status</th>
                {requests && <th className="px-4 py-3 text-right">Actions</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {paged.length === 0 ? (
                <tr>
                  <td colSpan={requests ? 8 : 7} className="px-4 py-10 text-center text-sm text-slate-500">
                    No records found.
                  </td>
                </tr>
              ) : (
                paged.map((m, idx) => {
                  const drv = driverOf(m.driverId);
                  const doneTrips = tripsOf(m.driverId);
                  const earnings = doneTrips.reduce((s, t) => s + t.driverEarning, 0);
                  const detailUrl = requests
                    ? `/operator/driver-requests/${m.id}`
                    : `/operator/drivers/${m.driverId}`;

                  return (
                    <tr key={m.id} className="transition hover:bg-slate-50/70">
                      <td className="px-4 py-3.5 text-xs font-medium text-slate-500">
                        {(safePage - 1) * pageSize + idx + 1}
                      </td>
                      <td className="px-4 py-3.5">
                        <Link
                          to={detailUrl}
                          className="flex items-center gap-2.5 font-semibold text-[#133A28] underline-offset-2 hover:underline"
                        >
                          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#E3F1E8] text-xs font-bold text-[#133A28]">
                            {initials(drv?.name ?? m.driverId)}
                          </span>
                          <span>{drv?.name ?? m.driverId}</span>
                        </Link>
                      </td>
                      <td className="px-4 py-3.5 text-xs text-slate-700">{drv?.phone ?? '—'}</td>
                      <td className="px-4 py-3.5 text-xs text-slate-700">{drv?.licenceExpiry ?? '—'}</td>
                      <td className="px-4 py-3.5 text-xs font-semibold text-slate-800">{doneTrips.length}</td>
                      <td className="px-4 py-3.5 text-xs font-semibold text-slate-900">{eur(earnings)}</td>
                      <td className="px-4 py-3.5">
                        <StatusBadge status={m.status} />
                      </td>
                      {requests && (
                        <td className="px-4 py-3.5">
                          <div className="flex items-center justify-end gap-2">
                            <Link
                              to={detailUrl}
                              aria-label={`View ${drv?.name ?? 'request'}`}
                              className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:text-[#133A28]"
                            >
                              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-4 w-4">
                                <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z" />
                                <circle cx="12" cy="12" r="3" />
                              </svg>
                            </Link>
                            {m.status === 'APPROVED' ? (
                              <button
                                type="button"
                                onClick={() =>
                                  setReasonModal({
                                    membership: m,
                                    status: 'SUSPENDED',
                                    title: `Suspend ${drv?.name ?? 'driver'}`,
                                  })
                                }
                                className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                              >
                                Suspend
                              </button>
                            ) : (
                              <>
                                <button
                                  type="button"
                                  onClick={() => void updateStatus(m, 'APPROVED')}
                                  className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-100"
                                >
                                  Approve
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    setReasonModal({
                                      membership: m,
                                      status: 'REJECTED',
                                      title: `Reject ${drv?.name ?? 'driver'}`,
                                    })
                                  }
                                  className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                                >
                                  Reject
                                </button>
                              </>
                            )}
                          </div>
                        </td>
                      )}
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="mt-4 flex items-center justify-between text-xs text-slate-500">
          <span>
            Page {safePage} / {totalPages}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40"
            >
              Previous
            </button>
            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40"
            >
              Next
            </button>
          </div>
        </div>
      </div>

      {/* Reason Modal */}
      {reasonModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-5 shadow-xl">
            <h3 className="text-base font-bold text-slate-900">{reasonModal.title}</h3>
            <p className="mt-1 text-xs text-slate-500">Provide a brief note explaining this action.</p>
            <textarea
              rows={3}
              value={reasonText}
              onChange={(e) => setReasonText(e.target.value)}
              placeholder="Enter reason..."
              className="mt-3 w-full rounded-xl border border-slate-200 p-3 text-sm outline-none focus:border-[#133A28]"
            />
            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setReasonModal(null)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={submitReason}
                className="rounded-xl bg-[#133A28] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0f2f20]"
              >
                Confirm
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
