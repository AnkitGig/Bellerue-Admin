import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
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
import { StatusBadge } from '../../../../components/common/StatusBadge';
import { useData } from '../../../../store';
import type { Status } from '../../../../types/common.types';
import { eur } from '../../../../utils/currency';
import { operatorService, type ApiOperator } from '../services/operatorService';

const AVATAR_TONES = ['bg-[#2563EB]', 'bg-[#E14D3D]', 'bg-[#0F766E]', 'bg-[#133A28]', 'bg-slate-800', 'bg-amber-600'];

function MiniTrend({ tone }: { tone: 'green' | 'amber' | 'slate' }) {
  const barColor = {
    green: 'bg-emerald-100',
    amber: 'bg-rose-100',
    slate: 'bg-slate-200',
  }[tone];
  const stroke = {
    green: '#15803D',
    amber: '#E14D3D',
    slate: '#475569',
  }[tone];
  const heights = [28, 42, 36, 56, 48, 72, 88];

  return (
    <div className="relative flex h-9 w-20 items-end justify-between gap-1" aria-hidden="true">
      {heights.map((h, i) => (
        <span key={i} style={{ height: `${h}%` }} className={`w-1.5 rounded-t-sm ${barColor}`} />
      ))}
      <svg viewBox="0 0 80 36" className="pointer-events-none absolute inset-0 h-full w-full" fill="none">
        <path
          d="M2 28 L15 21 L28 24 L41 15 L54 18 L67 9 L78 4"
          stroke={stroke}
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </div>
  );
}

export function OperatorsList() {
  const { vehicles, memberships, trips, documents, addOperator } = useData();
  const [operators, setOperators] = useState<ApiOperator[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [params, setParams] = useSearchParams();
  const urlStatus = params.get('status') ?? 'ALL';

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>(urlStatus);
  const [verificationFilter, setVerificationFilter] = useState<string>('ALL');
  const [countryFilter, setCountryFilter] = useState<string>('ALL');
  const [rangeFilter, setRangeFilter] = useState<string>('30d');
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);

  const [form, setForm] = useState({
    name: '',
    contact: '',
    email: '',
    phone: '',
    vat: '',
    city: 'Brussels',
    country: 'Belgium',
    status: 'PENDING' as Status,
  });

  useEffect(() => {
    setStatusFilter(urlStatus);
  }, [urlStatus]);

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
        if (active) setLoadError('Failed to load operators from server.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const totalOps = operators.length;
  const activeOps = operators.filter((o) => o.status === 'APPROVED').length;
  const pendingOps = operators.filter((o) => o.status === 'PENDING' || o.status === 'UNDER_REVIEW').length;
  const suspendedOps = operators.filter((o) => o.status === 'SUSPENDED' || o.status === 'REJECTED').length;

  const countries = useMemo(
    () => Array.from(new Set(['Belgium', ...operators.map((o) => o.country || 'Belgium')])),
    [operators]
  );

  const docSummaryFor = (operatorId: string) => {
    const docs = documents.filter((d) => d.operatorId === operatorId && !d.vehicleId && !d.driverId);
    if (docs.some((d) => d.status === 'REJECTED')) return 'REJECTED';
    if (docs.some((d) => d.status === 'PENDING' || d.status === 'UNDER_REVIEW')) return 'PENDING';
    if (docs.some((d) => d.status === 'APPROVED')) return 'APPROVED';
    return 'PENDING';
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return operators.filter((o) => {
      if (q) {
        const hay = `${o.name} ${o.contact} ${o.email ?? ''} ${o.phone ?? ''} ${o.vat} ${o.city}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      if (statusFilter === 'PENDING') {
        if (o.status !== 'PENDING' && o.status !== 'UNDER_REVIEW') return false;
      } else if (statusFilter !== 'ALL' && o.status !== statusFilter) {
        return false;
      }
      if (verificationFilter !== 'ALL' && docSummaryFor(o.id) !== verificationFilter) {
        return false;
      }
      if (countryFilter !== 'ALL' && (o.country || 'Belgium') !== countryFilter) {
        return false;
      }
      return true;
    });
  }, [operators, search, statusFilter, verificationFilter, countryFilter, documents]);

  const handleStatusChange = async (id: string, status: Status) => {
    const reason =
      status === 'SUSPENDED'
        ? 'Suspended by Super Admin'
        : status === 'REJECTED'
          ? 'Rejected by Super Admin'
          : undefined;
    setOpenMenuId(null);
    try {
      await operatorService.updateOperatorStatus(id, status, reason);
      setOperators((prev) =>
        prev.map((op) => (op.id === id ? { ...op, status, reason } : op))
      );
      toast.success(`Operator status updated to ${status.replace('_', ' ')}`);
    } catch {
      toast.error('Failed to update operator status.');
    }
  };

  const handleExportCsv = () => {
    const headers = ['ID', 'Company', 'Contact Person', 'Email', 'Phone', 'VAT Number', 'City', 'Country', 'Vehicles', 'Drivers', 'Trips', 'Revenue (EUR)', 'Status'];
    const rows = filtered.map((o) => {
      const vCount = vehicles.filter((v) => v.operatorId === o.id).length;
      const dCount = memberships.filter((m) => m.operatorId === o.id && m.status === 'APPROVED').length;
      const opTrips = trips.filter((t) => t.operatorId === o.id);
      const rev = opTrips.filter((t) => t.status === 'COMPLETED').reduce((s, t) => s + t.amount, 0);
      return [
        o.id,
        o.name,
        o.contact,
        o.email ?? '',
        o.phone ?? '',
        o.vat,
        o.city,
        o.country ?? 'Belgium',
        vCount,
        dCount,
        opTrips.length,
        rev,
        o.status,
      ]
        .map((val) => `"${String(val).replace(/"/g, '""')}"`)
        .join(',');
    });
    const csv = [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'operators.csv';
    a.click();
    URL.revokeObjectURL(url);
    toast.success(`Exported ${filtered.length} operator(s) to CSV`);
  };

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim() || !form.contact.trim() || !form.vat.trim()) {
      toast.error('Company name, contact person, and VAT number are required.');
      return;
    }
    addOperator({
      name: form.name.trim(),
      contact: form.contact.trim(),
      email: form.email.trim() || undefined,
      phone: form.phone.trim() || undefined,
      vat: form.vat.trim(),
      city: form.city.trim() || 'Brussels',
      country: form.country,
      status: form.status,
    });
    toast.success(`Added operator ${form.name.trim()}`);
    setForm({ name: '', contact: '', email: '', phone: '', vat: '', city: 'Brussels', country: 'Belgium', status: 'PENDING' });
    setModalOpen(false);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <div className="mb-1 flex items-center gap-1.5 text-xs font-medium">
            <Link to={paths.admin.dashboard} className="text-[#1B4B35] hover:underline">
              Dashboard
            </Link>
            <span className="text-slate-400">&gt;</span>
            <span className="text-slate-500">{statusFilter === 'PENDING' ? 'Operator Requests' : 'Operators'}</span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Operators Management</h1>
          <p className="mt-0.5 text-sm text-slate-500">
            Manage and verify all transportation operators on the platform.
          </p>
        </div>

        <button type="button" onClick={() => setModalOpen(true)} className="btn-lime px-4 py-2.5 text-sm">
          + Add Operator
        </button>
      </div>

      {/* 4 KPI Stat Cards */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="card flex items-end justify-between p-5">
          <div>
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#EEF3F0] text-[#133A28]">
                <UsersIcon className="h-4 w-4" />
              </span>
              <span className="text-xs font-medium text-slate-500">Total Operators</span>
            </div>
            <div className="mt-3 text-3xl font-bold tracking-tight text-slate-900">{totalOps}</div>
            <div className="mt-1 text-xs font-semibold text-emerald-700">↑ +12.8%</div>
          </div>
          <MiniTrend tone="green" />
        </div>

        <div className="card flex items-end justify-between p-5">
          <div>
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
                <CheckCircleIcon className="h-4 w-4" />
              </span>
              <span className="text-xs font-medium text-slate-500">Active Operators</span>
            </div>
            <div className="mt-3 text-3xl font-bold tracking-tight text-slate-900">{activeOps}</div>
            <div className="mt-1 text-xs font-semibold text-emerald-700">↑ +8.1%</div>
          </div>
          <MiniTrend tone="green" />
        </div>

        <div className="card flex items-end justify-between p-5">
          <div>
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-rose-50 text-rose-600">
                <ClockIcon className="h-4 w-4" />
              </span>
              <span className="text-xs font-medium text-slate-500">Pending Approval</span>
            </div>
            <div className="mt-3 text-3xl font-bold tracking-tight text-slate-900">{pendingOps}</div>
            <div className="mt-1 text-xs font-semibold text-rose-600">↓ -10.0%</div>
          </div>
          <MiniTrend tone="amber" />
        </div>

        <div className="card flex items-end justify-between p-5">
          <div>
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-100 text-slate-600">
                <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth={1.8}>
                  <circle cx="12" cy="12" r="9" />
                  <path d="m6 6 12 12" />
                </svg>
              </span>
              <span className="text-xs font-medium text-slate-500">Suspended Operators</span>
            </div>
            <div className="mt-3 text-3xl font-bold tracking-tight text-slate-900">{suspendedOps}</div>
            <div className="mt-1 text-xs font-semibold text-emerald-700">↑ +2.1%</div>
          </div>
          <MiniTrend tone="slate" />
        </div>
      </div>

      {/* Filter Toolbar */}
      <div className="card flex flex-wrap items-center gap-3 p-3">
        <div className="relative min-w-[220px] flex-1">
          <SearchIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by company name, email, phone..."
            aria-label="Search operators"
            className="w-full rounded-xl border border-slate-200 bg-[#F8FAF9] py-2 pl-9 pr-3 text-xs text-slate-800 placeholder:text-slate-400 focus:border-[#133A28] focus:bg-white focus:outline-none"
          />
        </div>

        <div className="relative">
          <select
            aria-label="Filter by status"
            value={statusFilter}
            onChange={(e) => {
              const next = e.target.value;
              setStatusFilter(next);
              if (next === 'ALL') setParams({});
              else setParams({ status: next });
            }}
            className="cursor-pointer appearance-none rounded-xl border border-slate-200 bg-white py-2 pl-3 pr-8 text-xs font-medium text-slate-700 focus:border-[#133A28] focus:outline-none"
          >
            <option value="ALL">All Status</option>
            <option value="APPROVED">Approved</option>
            <option value="PENDING">Pending</option>
            <option value="UNDER_REVIEW">Under Review</option>
            <option value="SUSPENDED">Suspended</option>
            <option value="REJECTED">Rejected</option>
          </select>
          <ChevronDownIcon className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
        </div>

        <div className="relative">
          <select
            aria-label="Filter by verification"
            value={verificationFilter}
            onChange={(e) => setVerificationFilter(e.target.value)}
            className="cursor-pointer appearance-none rounded-xl border border-slate-200 bg-white py-2 pl-3 pr-8 text-xs font-medium text-slate-700 focus:border-[#133A28] focus:outline-none"
          >
            <option value="ALL">All Verification</option>
            <option value="APPROVED">Verified Docs</option>
            <option value="PENDING">Pending Docs</option>
            <option value="REJECTED">Rejected Docs</option>
          </select>
          <ChevronDownIcon className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
        </div>

        <div className="relative">
          <select
            aria-label="Filter by country"
            value={countryFilter}
            onChange={(e) => setCountryFilter(e.target.value)}
            className="cursor-pointer appearance-none rounded-xl border border-slate-200 bg-white py-2 pl-3 pr-8 text-xs font-medium text-slate-700 focus:border-[#133A28] focus:outline-none"
          >
            <option value="ALL">All Countries</option>
            {countries.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          <ChevronDownIcon className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
        </div>

        <div className="relative">
          <CalendarIcon className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-500" />
          <select
            aria-label="Date range"
            value={rangeFilter}
            onChange={(e) => setRangeFilter(e.target.value)}
            className="cursor-pointer appearance-none rounded-xl border border-slate-200 bg-white py-2 pl-8 pr-8 text-xs font-medium text-slate-700 focus:border-[#133A28] focus:outline-none"
          >
            <option value="30d">Last 30 days</option>
            <option value="7d">Last 7 days</option>
            <option value="90d">Last 90 days</option>
            <option value="all">All time</option>
          </select>
          <ChevronDownIcon className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
        </div>

        <button type="button" onClick={handleExportCsv} className="btn py-2 text-xs font-semibold">
          <span>↓</span>
          <span>Export CSV</span>
        </button>
      </div>

      {/* Operators Table */}
      <div className="overflow-hidden rounded-[12px] border border-[#e3e8e0] bg-white shadow-[0_1px_3px_rgba(16,24,40,0.04)]">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-[#e3e8e0] bg-[#eef1ea] text-xs font-semibold text-[#4a6357]">
                <th className="rounded-tl-[8px] px-4 py-3.5">#</th>
                <th className="px-4 py-3.5">Company</th>
                <th className="px-4 py-3.5">Contact Person</th>
                <th className="px-4 py-3.5">Email</th>
                <th className="px-4 py-3.5">Phone</th>
                <th className="px-4 py-3.5">VAT Number</th>
                <th className="px-4 py-3.5 text-right">Vehicles</th>
                <th className="px-4 py-3.5 text-right">Drivers</th>
                <th className="px-4 py-3.5 text-right">Trips</th>
                <th className="px-4 py-3.5 text-right">Revenue</th>
                <th className="px-4 py-3.5">Status</th>
                <th className="rounded-tr-[8px] px-4 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={12} className="px-6 py-10 text-center text-sm text-slate-500">
                    Loading operators...
                  </td>
                </tr>
              ) : loadError ? (
                <tr>
                  <td colSpan={12} className="px-6 py-10 text-center text-sm text-rose-600">
                    {loadError}
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={12} className="px-6 py-10 text-center text-sm text-slate-500">
                    No operators match the current filters.
                  </td>
                </tr>
              ) : (
                filtered.map((op, idx) => {
                  const vCount = op._count?.vehicles ?? vehicles.filter((v) => v.operatorId === op.id).length;
                  const dCount = op._count?.memberships ?? memberships.filter((m) => m.operatorId === op.id && m.status === 'APPROVED').length;
                  const opTrips = trips.filter((t) => t.operatorId === op.id);
                  const rev = opTrips.filter((t) => t.status === 'COMPLETED').reduce((s, t) => s + t.amount, 0);
                  const tone = AVATAR_TONES[idx % AVATAR_TONES.length];

                  return (
                    <tr key={op.id} className="hover:bg-[#F8FAF9]">
                      <td className="px-4 py-3.5 text-xs font-medium text-slate-500">{idx + 1}</td>
                      <td className="px-4 py-3.5">
                        <Link
                          to={`/admin/operators/${op.id}`}
                          className="flex items-center gap-2.5 font-semibold text-slate-900 hover:text-[#133A28]"
                        >
                          <span
                            className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-xs font-bold text-white ${tone}`}
                          >
                            {op.name.charAt(0)}
                          </span>
                          <span className="whitespace-nowrap">{op.name}</span>
                        </Link>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5 text-slate-700">{op.contact}</td>
                      <td className="whitespace-nowrap px-4 py-3.5 text-xs text-slate-500">{op.email ?? '—'}</td>
                      <td className="whitespace-nowrap px-4 py-3.5 text-xs text-slate-500">{op.phone ?? '—'}</td>
                      <td className="whitespace-nowrap px-4 py-3.5 text-xs font-medium text-slate-700">{op.vat}</td>
                      <td className="px-4 py-3.5 text-right font-medium text-slate-700">{vCount}</td>
                      <td className="px-4 py-3.5 text-right font-medium text-slate-700">{dCount}</td>
                      <td className="px-4 py-3.5 text-right font-medium text-slate-700">{opTrips.length}</td>
                      <td className="whitespace-nowrap px-4 py-3.5 text-right font-semibold text-slate-900">
                        {eur(rev)}
                      </td>
                      <td className="px-4 py-3.5">
                        <StatusBadge status={op.status} />
                      </td>
                      <td className="relative px-4 py-3.5 text-right">
                        <button
                          type="button"
                          aria-label={`Actions for ${op.name}`}
                          onClick={() => setOpenMenuId((cur) => (cur === op.id ? null : op.id))}
                          className="inline-flex h-7 items-center justify-center rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-bold text-slate-500 hover:bg-slate-50 hover:text-slate-800"
                        >
                          •••
                        </button>
                        {openMenuId === op.id && (
                          <div className="absolute right-4 top-11 z-20 w-44 rounded-xl border border-slate-200 bg-white p-1.5 text-left shadow-lg">
                            <Link
                              to={`/admin/operators/${op.id}`}
                              className="block rounded-lg px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                            >
                              View details
                            </Link>
                            {op.status !== 'APPROVED' && (
                              <button
                                type="button"
                                onClick={() => handleStatusChange(op.id, 'APPROVED')}
                                className="block w-full rounded-lg px-3 py-1.5 text-left text-xs font-medium text-emerald-700 hover:bg-emerald-50"
                              >
                                Approve operator
                              </button>
                            )}
                            {op.status !== 'UNDER_REVIEW' && (
                              <button
                                type="button"
                                onClick={() => handleStatusChange(op.id, 'UNDER_REVIEW')}
                                className="block w-full rounded-lg px-3 py-1.5 text-left text-xs font-medium text-sky-700 hover:bg-sky-50"
                              >
                                Mark under review
                              </button>
                            )}
                            {op.status !== 'SUSPENDED' && (
                              <button
                                type="button"
                                onClick={() => handleStatusChange(op.id, 'SUSPENDED')}
                                className="block w-full rounded-lg px-3 py-1.5 text-left text-xs font-medium text-rose-600 hover:bg-rose-50"
                              >
                                Suspend operator
                              </button>
                            )}
                            {op.status !== 'REJECTED' && (
                              <button
                                type="button"
                                onClick={() => handleStatusChange(op.id, 'REJECTED')}
                                className="block w-full rounded-lg px-3 py-1.5 text-left text-xs font-medium text-rose-600 hover:bg-rose-50"
                              >
                                Reject operator
                              </button>
                            )}
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Operator Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" role="dialog" aria-modal="true" aria-label="Add Operator">
          <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h2 className="text-lg font-bold text-slate-900">Add New Operator</h2>
                <p className="text-xs text-slate-500">Register a transportation company on Bellerue Belgium.</p>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                aria-label="Close modal"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleCreate} className="mt-4 grid gap-3 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-semibold text-slate-700">Company Name *</label>
                <input
                  className="input"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="e.g. Brussels Mobility Services"
                  required
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Contact Person *</label>
                <input
                  className="input"
                  value={form.contact}
                  onChange={(e) => setForm({ ...form, contact: e.target.value })}
                  placeholder="e.g. Thomas Dubois"
                  required
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">VAT Number *</label>
                <input
                  className="input"
                  value={form.vat}
                  onChange={(e) => setForm({ ...form, vat: e.target.value })}
                  placeholder="BE 0478.123.456"
                  required
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Email</label>
                <input
                  type="email"
                  className="input"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  placeholder="thomas@brussels.be"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Phone</label>
                <input
                  className="input"
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  placeholder="+32 472 12 34 56"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">City</label>
                <input
                  className="input"
                  value={form.city}
                  onChange={(e) => setForm({ ...form, city: e.target.value })}
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Country</label>
                <select
                  className="input"
                  value={form.country}
                  onChange={(e) => setForm({ ...form, country: e.target.value })}
                >
                  <option value="Belgium">Belgium</option>
                  <option value="Netherlands">Netherlands</option>
                  <option value="France">France</option>
                  <option value="Luxembourg">Luxembourg</option>
                </select>
              </div>

              <div className="sm:col-span-2 mt-2 flex justify-end gap-2 border-t border-slate-100 pt-4">
                <button type="button" onClick={() => setModalOpen(false)} className="btn">
                  Cancel
                </button>
                <button type="submit" className="btn-lime px-4 py-2 text-sm">
                  Create Operator
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
