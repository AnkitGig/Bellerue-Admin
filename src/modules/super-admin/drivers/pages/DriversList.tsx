import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import { paths } from '../../../../app/router/paths';
import {
  CalendarIcon,
  CheckCircleIcon,
  ChevronDownIcon,
  ClockIcon,
  SearchIcon,
  UsersIcon,
} from '../../../../components/common/Icons';
import { useUiText } from '../../../../i18n/useUiText';
import type { Status } from '../../../../types/common.types';
import { eur } from '../../../../utils/currency';
import { beDate } from '../../../../utils/date';
import { operatorService, type ApiOperator } from '../../operators/services/operatorService';
import { driverService, type ApiDriver } from '../services/driverService';

const AVATAR_BG = ['bg-[#133A28]', 'bg-[#2563EB]', 'bg-[#0F766E]', 'bg-[#E14D3D]', 'bg-amber-600'];

function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? '')
    .join('');
}

function MiniBars({ color }: { color: 'emerald' | 'amber' | 'violet' }) {
  const cls = {
    emerald: 'bg-emerald-200',
    amber: 'bg-amber-200',
    violet: 'bg-violet-200',
  }[color];
  const heights = [30, 44, 38, 56, 50, 72, 86, 100];
  return (
    <div className="flex h-10 items-end gap-1" aria-hidden="true">
      {heights.map((h, i) => (
        <span key={i} style={{ height: `${h}%` }} className={`w-1.5 rounded-t-sm ${cls}`} />
      ))}
    </div>
  );
}

export function DriversList() {
  const tr = useUiText();
  const [apiDrivers, setApiDrivers] = useState<ApiDriver[]>([]);
  const [operators, setOperators] = useState<ApiOperator[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [operatorFilter, setOperatorFilter] = useState('ALL');
  const [verificationFilter, setVerificationFilter] = useState('ALL');
  const [rangeFilter, setRangeFilter] = useState('30d');
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({ name: '', email: '', phone: '' });

  useEffect(() => {
    let active = true;
    setLoading(true);
    setLoadError('');
    Promise.all([
      driverService.getDrivers({ page: 1, limit: 100 }),
      operatorService.getOperators({ page: 1, limit: 100 }).catch(() => ({ data: [] as ApiOperator[] })),
    ])
      .then(([drvRes, opRes]) => {
        if (!active) return;
        setApiDrivers(Array.isArray(drvRes.data) ? drvRes.data : []);
        setOperators(Array.isArray(opRes.data) ? opRes.data : []);
      })
      .catch(() => {
        if (active) setLoadError('Failed to load drivers from server.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const enriched = useMemo(() => {
    return apiDrivers.map((d) => {
      const driverMemberships = d.memberships ?? [];
      const driverOperators = driverMemberships.map((m) => m.operator);
      const completedTrips = d.trips ?? [];
      const totalEarnings = completedTrips.reduce((sum, t) => sum + Number(t.driverEarning || 0), 0);
      const driverDocs = d.documents ?? [];

      const verification: 'Verified' | 'Under Review' | 'Pending' =
        driverDocs.some((doc) => doc.status === 'PENDING' || doc.status === 'UNDER_REVIEW')
          ? 'Under Review'
          : driverDocs.length > 0 && driverDocs.every((doc) => doc.status === 'APPROVED')
            ? 'Verified'
            : driverMemberships.some((m) => m.status === 'APPROVED')
              ? 'Verified'
              : 'Pending';

      const overallStatus: Status = driverMemberships.some((m) => m.status === 'APPROVED')
        ? 'APPROVED'
        : driverMemberships.some((m) => m.status === 'SUSPENDED')
          ? 'SUSPENDED'
          : 'PENDING';

      const joinedRaw = driverMemberships.find((m) => m.appliedAt)?.appliedAt ?? d.createdAt ?? new Date().toISOString();
      const joinedOn = joinedRaw.slice(0, 10);

      return {
        driver: {
          id: d.id,
          name: d.user.name,
          email: d.user.email,
          phone: d.user.phone || '—',
        },
        driverMemberships,
        driverOperators,
        totalTrips: completedTrips.length || d._count?.trips || 0,
        totalEarnings,
        verification,
        overallStatus,
        joinedOn,
      };
    });
  }, [apiDrivers]);

  const stats = useMemo(
    () => ({
      total: enriched.length,
      active: enriched.filter((x) => x.overallStatus === 'APPROVED').length,
      pendingRequests: apiDrivers.reduce(
        (sum, d) => sum + (d.memberships ?? []).filter((m) => m.status === 'PENDING').length,
        0
      ),
      multiOperator: enriched.filter((x) => x.driverOperators.length > 1).length,
    }),
    [enriched, apiDrivers]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return enriched.filter((row) => {
      if (q && !`${row.driver.name} ${row.driver.email} ${row.driver.phone}`.toLowerCase().includes(q)) {
        return false;
      }
      if (statusFilter !== 'ALL' && row.overallStatus !== statusFilter) return false;
      if (operatorFilter !== 'ALL' && !row.driverOperators.some((o) => o.id === operatorFilter)) return false;
      if (verificationFilter !== 'ALL' && row.verification !== verificationFilter) return false;
      return true;
    });
  }, [enriched, search, statusFilter, operatorFilter, verificationFilter]);

  const exportCsv = () => {
    const header = ['Name', 'Phone', 'Email', 'Operators', 'Total Trips', 'Total Earnings', 'Status', 'Verification'];
    const lines = filtered.map((r) =>
      [
        r.driver.name,
        r.driver.phone,
        r.driver.email,
        r.driverOperators.map((o) => o.name).join('; '),
        String(r.totalTrips),
        eur(r.totalEarnings),
        r.overallStatus,
        r.verification,
      ]
        .map((c) => `"${c.replace(/"/g, '""')}"`)
        .join(',')
    );
    const blob = new Blob([[header.join(','), ...lines].join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'drivers-report.csv';
    a.click();
    URL.revokeObjectURL(url);
    toast.success('Drivers CSV exported');
  };

  return (
    <div className="space-y-5">
      {/* Breadcrumb & Header */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-medium text-slate-500">
            <Link to={paths.admin.dashboard} className="hover:text-[#133A28]">
              Dashboard
            </Link>{' '}
            › <span className="text-slate-700">Drivers</span>
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">{tr('Drivers')}</h1>
          <p className="mt-0.5 text-sm text-slate-500">Manage all registered drivers across the platform.</p>
        </div>

        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#133A28] px-4 py-2.5 text-xs font-semibold text-white shadow-sm transition hover:bg-[#0f2f20]"
        >
          + Register Driver
        </button>
      </div>

      {/* 4 KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="flex items-center justify-between rounded-2xl border border-slate-200/90 bg-white p-4 shadow-sm">
          <div className="flex items-center gap-3.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-sky-50 text-sky-600">
              <UsersIcon className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs font-medium text-slate-500">Total Drivers</p>
              <p className="text-2xl font-bold text-slate-900">{stats.total}</p>
              <p className="text-[11px] font-semibold text-emerald-600">↑ +8.4%</p>
            </div>
          </div>
          <MiniBars color="emerald" />
        </div>

        <div className="flex items-center justify-between rounded-2xl border border-slate-200/90 bg-white p-4 shadow-sm">
          <div className="flex items-center gap-3.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#15803D] text-white">
              <CheckCircleIcon className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs font-medium text-slate-500">Active Drivers</p>
              <p className="text-2xl font-bold text-slate-900">{stats.active}</p>
              <p className="text-[11px] font-semibold text-emerald-600">↑ +7.6%</p>
            </div>
          </div>
          <MiniBars color="emerald" />
        </div>

        <div className="flex items-center justify-between rounded-2xl border border-slate-200/90 bg-white p-4 shadow-sm">
          <div className="flex items-center gap-3.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-amber-50 text-amber-600">
              <ClockIcon className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs font-medium text-slate-500">Pending Requests</p>
              <p className="text-2xl font-bold text-slate-900">{stats.pendingRequests}</p>
              <p className="text-[11px] font-semibold text-rose-600">↓ -12.1%</p>
            </div>
          </div>
          <MiniBars color="amber" />
        </div>

        <div className="flex items-center justify-between rounded-2xl border border-slate-200/90 bg-white p-4 shadow-sm">
          <div className="flex items-center gap-3.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-violet-50 text-violet-600">
              <UsersIcon className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs font-medium text-slate-500">Drivers with Multiple Operators</p>
              <p className="text-2xl font-bold text-slate-900">{stats.multiOperator}</p>
              <p className="text-[11px] font-semibold text-emerald-600">↑ +5.2%</p>
            </div>
          </div>
          <MiniBars color="violet" />
        </div>
      </div>

      {/* Filters & Export */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative min-w-[240px] flex-1">
          <SearchIcon className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by driver name, email or phone..."
            className="h-10 w-full rounded-xl border border-slate-200 bg-white pl-10 pr-4 text-sm text-slate-700 outline-none focus:border-[#133A28]"
          />
        </div>

        <div className="relative">
          <select
            aria-label="Filter by status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="h-10 appearance-none rounded-xl border border-slate-200 bg-white pl-3.5 pr-8 text-xs font-medium text-slate-700 outline-none focus:border-[#133A28]"
          >
            <option value="ALL">All Status</option>
            <option value="APPROVED">Active</option>
            <option value="PENDING">Pending</option>
            <option value="SUSPENDED">Suspended</option>
          </select>
          <ChevronDownIcon className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
        </div>

        <div className="relative">
          <select
            aria-label="Filter by operator"
            value={operatorFilter}
            onChange={(e) => setOperatorFilter(e.target.value)}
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

        <div className="relative">
          <select
            aria-label="Filter by verification"
            value={verificationFilter}
            onChange={(e) => setVerificationFilter(e.target.value)}
            className="h-10 appearance-none rounded-xl border border-slate-200 bg-white pl-3.5 pr-8 text-xs font-medium text-slate-700 outline-none focus:border-[#133A28]"
          >
            <option value="ALL">All Verification</option>
            <option value="Verified">Verified</option>
            <option value="Under Review">Under Review</option>
            <option value="Pending">Pending</option>
          </select>
          <ChevronDownIcon className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
        </div>

        <div className="relative">
          <CalendarIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <select
            aria-label="Date range"
            value={rangeFilter}
            onChange={(e) => setRangeFilter(e.target.value)}
            className="h-10 appearance-none rounded-xl border border-slate-200 bg-white pl-9 pr-8 text-xs font-medium text-slate-700 outline-none focus:border-[#133A28]"
          >
            <option value="30d">Last 30 days</option>
            <option value="7d">Last 7 days</option>
            <option value="all">All time</option>
          </select>
          <ChevronDownIcon className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
        </div>

        <button
          type="button"
          onClick={exportCsv}
          className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 text-xs font-semibold text-slate-700 shadow-xs transition hover:bg-slate-50"
        >
          ↓ Export CSV
        </button>
      </div>

      {/* Drivers Table */}
      <div className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[980px] text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50/80 text-xs font-semibold text-slate-600">
              <tr>
                <th className="px-4 py-3.5">#</th>
                <th className="px-4 py-3.5">{tr('Driver')}</th>
                <th className="px-4 py-3.5">{tr('Phone')}</th>
                <th className="px-4 py-3.5">{tr('Email')}</th>
                <th className="px-4 py-3.5">{tr('Associated Operators')}</th>
                <th className="px-4 py-3.5">{tr('Total Trips')}</th>
                <th className="px-4 py-3.5">{tr('Total Earnings')}</th>
                <th className="px-4 py-3.5">{tr('Status')}</th>
                <th className="px-4 py-3.5">{tr('Verification')}</th>
                <th className="px-4 py-3.5">{tr('Joined On')}</th>
                <th className="px-4 py-3.5 text-right">{tr('Actions')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={11} className="px-4 py-10 text-center text-sm text-slate-500">
                    Loading drivers...
                  </td>
                </tr>
              ) : loadError ? (
                <tr>
                  <td colSpan={11} className="px-4 py-10 text-center text-sm text-rose-600">
                    {loadError}
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={11} className="px-4 py-10 text-center text-sm text-slate-500">
                    No drivers match the current filters.
                  </td>
                </tr>
              ) : (
                filtered.map((row, idx) => {
                  const extraOps = Math.max(0, row.driverOperators.length - 2);
                  return (
                    <tr key={row.driver.id} className="transition hover:bg-slate-50/70">
                      <td className="px-4 py-3.5 text-xs font-medium text-slate-500">{idx + 1}</td>
                      <td className="px-4 py-3.5">
                        <Link
                          to={`/admin/drivers/${row.driver.id}`}
                          className="flex items-center gap-2.5 font-semibold text-slate-900 hover:text-[#133A28]"
                        >
                          <span
                            className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-semibold text-white ${
                              AVATAR_BG[idx % AVATAR_BG.length]
                            }`}
                          >
                            {initials(row.driver.name)}
                          </span>
                          <span>{row.driver.name}</span>
                        </Link>
                      </td>
                      <td className="px-4 py-3.5 text-xs text-slate-700">{row.driver.phone}</td>
                      <td className="px-4 py-3.5 text-xs text-slate-600">{row.driver.email}</td>
                      <td className="px-4 py-3.5">
                        <div className="flex flex-wrap items-center gap-1.5">
                          {row.driverOperators.slice(0, 2).map((op) => (
                            <span
                              key={op.id}
                              className="rounded-md bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-[#133A28]"
                            >
                              {op.name}
                            </span>
                          ))}
                          {extraOps > 0 && (
                            <span className="rounded-md bg-slate-100 px-1.5 py-0.5 text-[11px] font-semibold text-slate-600">
                              +{extraOps}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-xs font-semibold text-slate-800">{row.totalTrips}</td>
                      <td className="px-4 py-3.5 text-xs font-semibold text-slate-900">{eur(row.totalEarnings)}</td>
                      <td className="px-4 py-3.5">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                            row.overallStatus === 'APPROVED'
                              ? 'bg-emerald-50 text-emerald-700'
                              : row.overallStatus === 'SUSPENDED'
                                ? 'bg-rose-50 text-rose-700'
                                : 'bg-amber-50 text-amber-700'
                          }`}
                        >
                          {row.overallStatus === 'APPROVED'
                            ? 'Active'
                            : row.overallStatus === 'SUSPENDED'
                              ? 'Suspended'
                              : 'Pending'}
                        </span>
                      </td>
                      <td className="px-4 py-3.5">
                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                            row.verification === 'Verified'
                              ? 'bg-emerald-50 text-emerald-700'
                              : row.verification === 'Under Review'
                                ? 'bg-sky-50 text-sky-700'
                                : 'bg-amber-50 text-amber-700'
                          }`}
                        >
                          {row.verification === 'Verified' ? '✓ ' : ''}
                          {row.verification}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-xs text-slate-600">{beDate(row.joinedOn)}</td>
                      <td className="px-4 py-3.5 text-right">
                        <div className="relative inline-block">
                          <button
                            type="button"
                            aria-label={`Actions for ${row.driver.name}`}
                            onClick={() => setOpenMenuId(openMenuId === row.driver.id ? null : row.driver.id)}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-50 hover:text-slate-900"
                          >
                            ⋮
                          </button>
                          {openMenuId === row.driver.id && (
                            <div className="absolute right-0 z-20 mt-1 w-40 rounded-xl border border-slate-200 bg-white p-1.5 text-left shadow-lg">
                              <Link
                                to={`/admin/drivers/${row.driver.id}`}
                                className="block rounded-lg px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                              >
                                View Driver Profile
                              </Link>
                            </div>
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
      </div>

      {/* Register Driver Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-5 shadow-xl">
            <h3 className="text-base font-bold text-slate-900">Register Driver</h3>
            <p className="mt-1 text-xs text-slate-500">Invite a new driver to the Bellerue platform.</p>
            <form
              className="mt-4 space-y-3"
              onSubmit={(e) => {
                e.preventDefault();
                toast.success(`Registration invite sent to ${form.name || form.email}`);
                setModalOpen(false);
                setForm({ name: '', email: '', phone: '' });
              }}
            >
              <input
                required
                placeholder="Full name"
                value={form.name}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                className="h-10 w-full rounded-xl border border-slate-200 px-3 text-sm outline-none focus:border-[#133A28]"
              />
              <input
                required
                type="email"
                placeholder="Email address"
                value={form.email}
                onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
                className="h-10 w-full rounded-xl border border-slate-200 px-3 text-sm outline-none focus:border-[#133A28]"
              />
              <input
                required
                placeholder="Phone (+32 ...)"
                value={form.phone}
                onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
                className="h-10 w-full rounded-xl border border-slate-200 px-3 text-sm outline-none focus:border-[#133A28]"
              />
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-[#133A28] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0f2f20]"
                >
                  Send Invite
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
