import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import { paths } from '../../../../app/router/paths';
import { SearchIcon } from '../../../../components/common/Icons';
import { Pagination } from '../../../../components/data-table/Pagination';
import { StatusBadge } from '../../../../components/common/StatusBadge';
import { useUiText } from '../../../../i18n/useUiText';
import type { Status } from '../../../../types/common.types';
import { eur } from '../../../../utils/currency';
import { operatorApi, type ApiMembership } from '../../services/operatorApi';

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
  const tr = useUiText();
  const [operatorMemberships, setOperatorMemberships] = useState<ApiMembership[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [tab, setTab] = useState('ALL');
  const [search, setSearch] = useState('');
  const [sortAsc, setSortAsc] = useState(true);
  const [page, setPage] = useState(1);
  const [reasonModal, setReasonModal] = useState<{ membership: ApiMembership; status: Status; title: string } | null>(null);
  const [reasonText, setReasonText] = useState('');
  const [pageSize, setPageSize] = useState(10);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setLoadError('');
    operatorApi
      .getDriverRequests({ page: 1, limit: 100 })
      .then((res) => {
        if (active && Array.isArray(res.data)) {
          setOperatorMemberships(res.data);
        }
      })
      .catch(() => {
        if (active) setLoadError('Failed to load driver requests from server.');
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
        return `${m.driver.user.name} ${m.driver.user.phone ?? ''}`.toLowerCase().includes(q);
      })
      .sort((a, b) => {
        const na = a.driver.user.name;
        const nb = b.driver.user.name;
        return sortAsc ? na.localeCompare(nb) : nb.localeCompare(na);
      });
  }, [operatorMemberships, requests, tab, search, sortAsc]);

  const totalPages = Math.max(1, Math.ceil(rows.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paged = useMemo(
    () => rows.slice((safePage - 1) * pageSize, safePage * pageSize),
    [rows, safePage, pageSize]
  );

  const updateStatus = async (m: ApiMembership, status: Status, reason?: string) => {
    try {
      await operatorApi.updateDriverRequestStatus(m.id, status, reason);
      setOperatorMemberships((prev) =>
        prev.map((x) => (x.id === m.id ? { ...x, status, reason } : x))
      );
      toast.success(`Request updated to ${status.replace('_', ' ')}`);
    } catch {
      toast.error('Failed to update request status.');
    }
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
    const header = ['Name', 'Phone', 'Licence expiry', 'Status'];
    const lines = rows.map((m) =>
      [
        m.driver.user.name,
        m.driver.user.phone ?? '',
        m.driver.licenceExpiry ?? '',
        m.status,
      ]
        .map((c) => `"${c.replace(/"/g, '""')}"`)
        .join(',')
    );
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
            <h1 className="text-2xl font-bold tracking-tight text-[#133A28]">{tr(title)}</h1>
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
          ↓ {tr('Export CSV')}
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
                    {tr('Name')} <span className="text-[11px]">{sortAsc ? '↑' : '↓'}</span>
                  </button>
                </th>
                <th className="px-4 py-3">{tr('Phone')}</th>
                <th className="px-4 py-3">{tr('Licence expiry')}</th>
                <th className="px-4 py-3">{tr('Completed trips')}</th>
                <th className="px-4 py-3">{tr('Earnings')}</th>
                <th className="px-4 py-3">{tr('Status')}</th>
                {requests && <th className="px-4 py-3 text-right">{tr('Actions')}</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={requests ? 8 : 7} className="px-4 py-10 text-center text-sm text-slate-500">
                    Loading...
                  </td>
                </tr>
              ) : loadError ? (
                <tr>
                  <td colSpan={requests ? 8 : 7} className="px-4 py-10 text-center text-sm text-rose-600">
                    {loadError}
                  </td>
                </tr>
              ) : paged.length === 0 ? (
                <tr>
                  <td colSpan={requests ? 8 : 7} className="px-4 py-10 text-center text-sm text-slate-500">
                    No records found.
                  </td>
                </tr>
              ) : (
                paged.map((m, idx) => {
                  const drv = {
                    name: m.driver.user.name,
                    phone: m.driver.user.phone,
                    licenceExpiry: m.driver.licenceExpiry,
                  };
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
                            {initials(drv.name)}
                          </span>
                          <span>{drv.name}</span>
                        </Link>
                      </td>
                      <td className="px-4 py-3.5 text-xs text-slate-700">{drv.phone ?? '—'}</td>
                      <td className="px-4 py-3.5 text-xs text-slate-700">{drv.licenceExpiry ?? '—'}</td>
                      <td className="px-4 py-3.5 text-xs font-semibold text-slate-800">0</td>
                      <td className="px-4 py-3.5 text-xs font-semibold text-slate-900">{eur(0)}</td>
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
                                {tr('Suspend')}
                              </button>
                            ) : (
                              <>
                                <button
                                  type="button"
                                  onClick={() => void updateStatus(m, 'APPROVED')}
                                  className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-100"
                                >
                                  {tr('Approve')}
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
                                  {tr('Reject')}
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

        <div className="mt-2">
          <Pagination
            page={safePage}
            pageSize={pageSize}
            total={rows.length}
            label={requests ? 'requests' : 'drivers'}
            onPageChange={setPage}
            onPageSizeChange={setPageSize}
          />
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
