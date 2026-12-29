import { useEffect, useMemo, useState } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import { paths } from '../../../../app/router/paths';
import {
  BarChartIcon,
  BuildingIcon,
  CarIcon,
  CheckCircleIcon,
  ChevronDownIcon,
  ClockIcon,
  FileTextIcon,
  MapPinIcon,
  UsersIcon,
} from '../../../../components/common/Icons';
import { StatusBadge } from '../../../../components/common/StatusBadge';
import { useData } from '../../../../store';
import type { Status } from '../../../../types/common.types';
import { eur } from '../../../../utils/currency';
import { beDate } from '../../../../utils/date';
import { OperatorDocuments } from '../components/OperatorDocuments';
import { operatorService, type ApiOperator } from '../services/operatorService';

type DetailTab =
  | 'overview'
  | 'company'
  | 'documents'
  | 'vehicles'
  | 'drivers'
  | 'trips'
  | 'revenue'
  | 'activity';

function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? '')
    .join('');
}

const PERF_MONTHS = [
  { label: 'Jul', value: 52 },
  { label: 'Aug', value: 65 },
  { label: 'Sep', value: 74 },
  { label: 'Oct', value: 84 },
  { label: 'Nov', value: 92 },
  { label: 'Dec', value: 100 },
];

export function OperatorDetails() {
  const { id } = useParams();
  const { vehicles, memberships, drivers, trips, documents } = useData();
  const [activeTab, setActiveTab] = useState<DetailTab>('overview');
  const [actionMenuOpen, setActionMenuOpen] = useState(false);
  const [perfRange, setPerfRange] = useState<'6m' | '12m'>('6m');
  const [reasonModal, setReasonModal] = useState<{ status: Status; title: string } | null>(null);
  const [reasonText, setReasonText] = useState('');
  const [o, setO] = useState<ApiOperator | null>(null);
  const [loadingApi, setLoadingApi] = useState(true);

  useEffect(() => {
    if (!id) {
      setLoadingApi(false);
      return;
    }
    let active = true;
    setLoadingApi(true);
    setO(null);
    operatorService
      .getOperatorById(id)
      .then((data) => {
        if (active) setO(data);
      })
      .catch(() => {
        if (active) setO(null);
      })
      .finally(() => {
        if (active) setLoadingApi(false);
      });
    return () => {
      active = false;
    };
  }, [id]);

  const opVehicles = useMemo(() => (o ? vehicles.filter((v) => v.operatorId === o.id) : []), [vehicles, o]);
  const opMemberships = useMemo(() => (o ? memberships.filter((m) => m.operatorId === o.id) : []), [memberships, o]);
  const opDrivers = useMemo(
    () => opMemberships.map((m) => drivers.find((d) => d.id === m.driverId)).filter((d): d is NonNullable<typeof d> => Boolean(d)),
    [opMemberships, drivers]
  );
  const opTrips = useMemo(() => (o ? trips.filter((t) => t.operatorId === o.id) : []), [trips, o]);
  const opDocs = useMemo(
    () => (o ? documents.filter((d) => d.operatorId === o.id && !d.vehicleId && !d.driverId) : []),
    [documents, o]
  );

  const totalRevenue = useMemo(
    () => opTrips.filter((t) => t.status === 'COMPLETED').reduce((sum, t) => sum + t.amount, 0),
    [opTrips]
  );

  if (loadingApi) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
        Loading operator details...
      </div>
    );
  }

  if (!o) return <Navigate to={paths.admin.operators} replace />;

  const docVerificationStatus: Status = opDocs.some((d) => d.status === 'REJECTED')
    ? 'REJECTED'
    : opDocs.some((d) => d.status === 'PENDING' || d.status === 'UNDER_REVIEW')
      ? 'UNDER_REVIEW'
      : opDocs.length > 0
        ? 'APPROVED'
        : 'PENDING';

  const vehicleVerificationStatus: Status = opVehicles.some((v) => v.status === 'PENDING' || v.status === 'UNDER_REVIEW')
    ? 'UNDER_REVIEW'
    : opVehicles.length > 0
      ? 'APPROVED'
      : 'PENDING';

  const activityItems = [
    ...opTrips.slice(0, 2).map((t) => ({
      time: `${beDate(t.date)} 14:20`,
      text: `Trip ${t.id} (${t.pickup} → ${t.destination}) — ${t.status}`,
    })),
    ...opDocs.slice(0, 2).map((d) => ({
      time: `${beDate(d.uploaded)} 11:30`,
      text: `${d.type} (${d.name}) uploaded`,
    })),
    {
      time: '15/12/2026 10:15',
      text: 'Operator registration completed',
    },
  ];

  const handleQuickStatus = (status: Status) => {
    setActionMenuOpen(false);
    if (status === 'APPROVED' || status === 'UNDER_REVIEW') {
      operatorService.setStatus(o.id, status);
      return;
    }
    setReasonModal({
      status,
      title: status === 'REJECTED' ? `Reject ${o.name}` : `Suspend ${o.name}`,
    });
    setReasonText('');
  };

  const submitReason = () => {
    if (!reasonModal) return;
    const reason = reasonText.trim() || `Status updated to ${reasonModal.status.toLowerCase()} by Super Admin.`;
    operatorService.setStatus(o.id, reasonModal.status, reason);
    setReasonModal(null);
    setReasonText('');
  };

  const tabs: { key: DetailTab; label: string; icon: JSX.Element }[] = [
    { key: 'overview', label: 'Overview', icon: <BuildingIcon className="h-3.5 w-3.5" /> },
    { key: 'company', label: 'Company Info', icon: <FileTextIcon className="h-3.5 w-3.5" /> },
    { key: 'documents', label: 'Documents', icon: <FileTextIcon className="h-3.5 w-3.5" /> },
    { key: 'vehicles', label: 'Vehicles', icon: <CarIcon className="h-3.5 w-3.5" /> },
    { key: 'drivers', label: 'Drivers', icon: <UsersIcon className="h-3.5 w-3.5" /> },
    { key: 'trips', label: 'Trips', icon: <MapPinIcon className="h-3.5 w-3.5" /> },
    { key: 'revenue', label: 'Revenue', icon: <BarChartIcon className="h-3.5 w-3.5" /> },
    { key: 'activity', label: 'Activity History', icon: <ClockIcon className="h-3.5 w-3.5" /> },
  ];

  return (
    <div className="space-y-5">
      {/* Top Breadcrumb & Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link
            to={paths.admin.operators}
            className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-medium text-slate-600 shadow-xs transition hover:bg-slate-50"
          >
            ← Back to Operators
          </Link>
          <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900">Operator Details</h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => toast.success(`Report downloaded for ${o.name}`)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-xs transition hover:bg-slate-50"
          >
            ↓ Download Report
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('activity')}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-xs transition hover:bg-slate-50"
          >
            View Activity
          </button>
          <div className="relative">
            <button
              type="button"
              onClick={() => setActionMenuOpen((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#133A28] px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-[#0f2f20]"
            >
              Take Action
              <ChevronDownIcon className="h-3.5 w-3.5" />
            </button>
            {actionMenuOpen && (
              <div className="absolute right-0 z-20 mt-1.5 w-48 rounded-xl border border-slate-200 bg-white p-1.5 shadow-lg">
                <button
                  type="button"
                  onClick={() => handleQuickStatus('APPROVED')}
                  className="block w-full rounded-lg px-3 py-2 text-left text-xs font-medium text-emerald-700 hover:bg-emerald-50"
                >
                  ✓ Approve Operator
                </button>
                <button
                  type="button"
                  onClick={() => handleQuickStatus('UNDER_REVIEW')}
                  className="block w-full rounded-lg px-3 py-2 text-left text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  Mark Under Review
                </button>
                <button
                  type="button"
                  onClick={() => handleQuickStatus('SUSPENDED')}
                  className="block w-full rounded-lg px-3 py-2 text-left text-xs font-medium text-amber-700 hover:bg-amber-50"
                >
                  ⏸ Suspend Operator
                </button>
                <button
                  type="button"
                  onClick={() => handleQuickStatus('REJECTED')}
                  className="block w-full rounded-lg px-3 py-2 text-left text-xs font-medium text-rose-700 hover:bg-rose-50"
                >
                  ✕ Reject Operator
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Hero Operator Card */}
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200/90 bg-white p-5 shadow-sm lg:flex-row lg:items-center">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
          <div className="flex h-24 w-28 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-xl font-bold text-[#133A28]">
            {initials(o.name)}
          </div>
          <div className="space-y-1.5">
            <h2 className="text-xl font-bold text-slate-900">{o.name}</h2>
            <p className="text-sm text-slate-500">
              {o.description || `Professional transport services in ${o.city} and surrounding areas.`}
            </p>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 pt-1 text-xs text-slate-600">
              <span>
                <strong className="font-semibold text-slate-800">{o.contact}</strong> (Contact Person)
              </span>
              {o.email && <span>{o.email}</span>}
              {o.phone && <span>{o.phone}</span>}
              <span className="inline-flex items-center gap-1">
                <MapPinIcon className="h-3.5 w-3.5 text-[#133A28]" />
                {o.city}, {o.country || 'Belgium'}
              </span>
              {o.website && <span>{o.website}</span>}
            </div>
          </div>
        </div>

        <div className="min-w-[230px] rounded-2xl border border-emerald-200/80 bg-[#F3F8F5] p-4">
          <StatusBadge status={o.status} />
          <p className="mt-2.5 text-xs font-semibold text-slate-800">Operator ID: {o.id}</p>
          <p className="mt-0.5 text-xs text-slate-500">Registered: 15/12/2026</p>
          <div className="mt-3 rounded-xl border border-emerald-200/70 bg-white/80 px-3 py-2">
            <p className="text-[11px] font-medium text-slate-500">Account Status</p>
            <p className="flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
              <span className="h-2 w-2 rounded-full bg-emerald-500" />
              {o.status === 'APPROVED' ? 'Active' : o.status.replace('_', ' ')}
            </p>
          </div>
        </div>
      </div>

      {/* Navigation Pills */}
      <div className="flex flex-wrap items-center gap-2">
        {tabs.map((tab) => {
          const active = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => setActiveTab(tab.key)}
              className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold transition ${
                active
                  ? 'bg-[#133A28] text-white shadow-sm'
                  : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              {tab.icon}
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Tab Content */}
      {activeTab === 'overview' && (
        <div className="grid gap-5 lg:grid-cols-3">
          {/* Left 2 Columns */}
          <div className="space-y-5 lg:col-span-2">
            {/* Company Overview */}
            <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-sm">
              <div className="mb-4 flex items-center justify-between">
                <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900">
                  <BuildingIcon className="h-4 w-4 text-[#133A28]" />
                  Company Overview
                </h3>
                <button
                  type="button"
                  onClick={() => setActiveTab('company')}
                  className="text-xs font-semibold text-[#133A28] hover:underline"
                >
                  View All →
                </button>
              </div>
              <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                <div className="flex items-center gap-3 rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-emerald-100/70 text-[#133A28]">
                    <CarIcon className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-lg font-bold text-slate-900">{opVehicles.length}</p>
                    <p className="text-[11px] font-medium text-slate-500">Total Vehicles</p>
                  </div>
                </div>
                <div className="flex items-center gap-3 rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-emerald-100/70 text-[#133A28]">
                    <UsersIcon className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-lg font-bold text-slate-900">{opDrivers.length}</p>
                    <p className="text-[11px] font-medium text-slate-500">Total Drivers</p>
                  </div>
                </div>
                <div className="flex items-center gap-3 rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-emerald-100/70 text-[#133A28]">
                    <MapPinIcon className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-lg font-bold text-slate-900">{opTrips.length}</p>
                    <p className="text-[11px] font-medium text-slate-500">Total Trips</p>
                  </div>
                </div>
                <div className="flex items-center gap-3 rounded-xl border border-emerald-200/80 bg-[#EEF7F1] p-3.5">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-emerald-200/70 text-[#133A28] text-sm font-bold">
                    €
                  </div>
                  <div>
                    <p className="text-lg font-bold text-slate-900">{eur(totalRevenue)}</p>
                    <p className="text-[11px] font-medium text-slate-600">Total Revenue</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Documents Summary Table */}
            <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-sm">
              <div className="mb-3 flex items-center justify-between">
                <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900">
                  <FileTextIcon className="h-4 w-4 text-[#133A28]" />
                  Documents
                </h3>
                <button
                  type="button"
                  onClick={() => setActiveTab('documents')}
                  className="text-xs font-semibold text-[#133A28] hover:underline"
                >
                  View All →
                </button>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-slate-200 text-slate-500">
                    <tr>
                      <th className="py-2.5 font-semibold">Document Name</th>
                      <th className="py-2.5 font-semibold">Uploaded On</th>
                      <th className="py-2.5 font-semibold">Expiry Date</th>
                      <th className="py-2.5 font-semibold">Status</th>
                      <th className="py-2.5 text-right font-semibold">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {opDocs.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="py-6 text-center text-slate-500">
                          No company documents uploaded yet.
                        </td>
                      </tr>
                    ) : (
                      opDocs.map((doc) => (
                        <tr key={doc.id}>
                          <td className="py-3 font-medium text-slate-800">{doc.type}</td>
                          <td className="py-3 text-slate-600">{beDate(doc.uploaded)}</td>
                          <td className="py-3 text-slate-600">{doc.expiry ? beDate(doc.expiry) : '-'}</td>
                          <td className="py-3">
                            <StatusBadge status={doc.status} />
                          </td>
                          <td className="py-3 text-right">
                            <button
                              type="button"
                              onClick={() => setActiveTab('documents')}
                              className="mr-3 font-medium text-slate-600 hover:text-[#133A28]"
                            >
                              View
                            </button>
                            {doc.url && (
                              <a
                                href={doc.url}
                                download={doc.name}
                                className="font-medium text-slate-600 hover:text-[#133A28]"
                              >
                                Download
                              </a>
                            )}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Recent Activity */}
            <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-sm">
              <div className="mb-3 flex items-center justify-between">
                <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900">
                  <ClockIcon className="h-4 w-4 text-[#133A28]" />
                  Recent Activity
                </h3>
                <button
                  type="button"
                  onClick={() => setActiveTab('activity')}
                  className="text-xs font-semibold text-[#133A28] hover:underline"
                >
                  View All →
                </button>
              </div>
              <ul className="space-y-3 text-xs">
                {activityItems.map((item, idx) => (
                  <li key={idx} className="flex items-start gap-3">
                    <span className="mt-1 h-2.5 w-2.5 shrink-0 rounded-full bg-emerald-500" />
                    <span className="w-32 shrink-0 text-slate-400">{item.time}</span>
                    <span className="text-slate-700">{item.text}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Right Column */}
          <div className="space-y-5">
            {/* Verification Status */}
            <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-sm">
              <h3 className="mb-4 flex items-center gap-2 text-sm font-bold text-slate-900">
                <CheckCircleIcon className="h-4 w-4 text-[#133A28]" />
                Verification Status
              </h3>
              <ul className="space-y-3 text-xs">
                <li className="flex items-center justify-between">
                  <span className="font-medium text-slate-700">Company Profile</span>
                  <StatusBadge status="APPROVED" />
                </li>
                <li className="flex items-center justify-between">
                  <span className="font-medium text-slate-700">Documents</span>
                  <StatusBadge status={docVerificationStatus} />
                </li>
                <li className="flex items-center justify-between">
                  <span className="font-medium text-slate-700">Vehicles</span>
                  <StatusBadge status={vehicleVerificationStatus} />
                </li>
                <li className="flex items-center justify-between">
                  <span className="font-medium text-slate-700">Operator Status</span>
                  <StatusBadge status={o.status} />
                </li>
              </ul>
            </div>

            {/* Operator Performance */}
            <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-sm">
              <div className="mb-4 flex items-center justify-between">
                <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900">
                  <BarChartIcon className="h-4 w-4 text-[#133A28]" />
                  Operator Performance
                </h3>
                <select
                  aria-label="Performance range"
                  value={perfRange}
                  onChange={(e) => setPerfRange(e.target.value as '6m' | '12m')}
                  className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-600 outline-none"
                >
                  <option value="6m">Last 6 Months</option>
                  <option value="12m">Last 12 Months</option>
                </select>
              </div>
              <div className="flex h-36 items-end justify-between gap-3 border-b border-slate-100 px-2 pb-2">
                {PERF_MONTHS.map((m) => (
                  <div key={m.label} className="flex flex-1 flex-col items-center gap-1.5">
                    <div
                      style={{ height: `${perfRange === '6m' ? m.value : Math.max(30, m.value - 12)}%` }}
                      className="w-full max-w-[26px] rounded-t-md bg-[#133A28] transition-all"
                    />
                  </div>
                ))}
              </div>
              <div className="mt-2 flex justify-between px-2 text-[11px] font-medium text-slate-500">
                {PERF_MONTHS.map((m) => (
                  <span key={m.label} className="flex-1 text-center">
                    {m.label}
                  </span>
                ))}
              </div>
            </div>

            {/* Quick Actions */}
            <div className="rounded-2xl border border-emerald-200/80 bg-[#F3F8F5] p-5 shadow-sm">
              <h3 className="mb-3 flex items-center gap-2 text-sm font-bold text-slate-900">
                <CheckCircleIcon className="h-4 w-4 text-[#133A28]" />
                Quick Actions
              </h3>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => handleQuickStatus('APPROVED')}
                  className="rounded-xl bg-[#133A28] px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-[#0f2f20]"
                >
                  ✓ Approve Operator
                </button>
                <button
                  type="button"
                  onClick={() => handleQuickStatus('REJECTED')}
                  className="rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
                >
                  ✕ Reject Operator
                </button>
                <button
                  type="button"
                  onClick={() => handleQuickStatus('SUSPENDED')}
                  className="rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
                >
                  ⏸ Suspend Operator
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'company' && (
        <div className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-sm">
          <h3 className="mb-4 text-base font-bold text-slate-900">Company Information</h3>
          <dl className="grid gap-4 text-sm sm:grid-cols-2 lg:grid-cols-3">
            {[
              ['Company Name', o.name],
              ['Contact Person', o.contact],
              ['Email', o.email],
              ['Phone', o.phone],
              ['VAT Number', o.vat],
              ['Registration No.', o.regNo],
              ['Address', o.address],
              ['Postal Code', o.postalCode],
              ['City', o.city],
              ['Country', o.country || 'Belgium'],
              ['Website', o.website],
              ['Description', o.description],
            ].map(([label, val]) => (
              <div key={label} className="rounded-xl border border-slate-100 bg-slate-50/70 p-3.5">
                <dt className="text-xs font-medium text-slate-500">{label}</dt>
                <dd className="mt-1 font-semibold text-slate-900">{val || 'Not provided'}</dd>
              </div>
            ))}
          </dl>
        </div>
      )}

      {activeTab === 'documents' && (
        <div className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-sm">
          <h3 className="mb-4 text-base font-bold text-slate-900">Company Documents</h3>
          <OperatorDocuments operatorId={o.id} canReview />
        </div>
      )}

      {activeTab === 'vehicles' && (
        <div className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-sm">
          <h3 className="mb-4 text-base font-bold text-slate-900">Vehicles ({opVehicles.length})</h3>
          {opVehicles.length === 0 ? (
            <p className="text-sm text-slate-500">No vehicles registered for this operator.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-200 text-xs uppercase text-slate-500">
                  <tr>
                    <th className="py-2.5">Plate</th>
                    <th className="py-2.5">Model</th>
                    <th className="py-2.5">Fuel</th>
                    <th className="py-2.5">Seats</th>
                    <th className="py-2.5">Status</th>
                    <th className="py-2.5 text-right">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {opVehicles.map((v) => (
                    <tr key={v.id}>
                      <td className="py-3 font-semibold text-slate-900">{v.plate}</td>
                      <td className="py-3 text-slate-700">{v.model}</td>
                      <td className="py-3 text-slate-600">{v.fuel}</td>
                      <td className="py-3 text-slate-600">{v.seats}</td>
                      <td className="py-3">
                        <StatusBadge status={v.status} />
                      </td>
                      <td className="py-3 text-right">
                        <Link to={`/admin/vehicles/${v.id}`} className="text-xs font-semibold text-[#133A28] hover:underline">
                          View →
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {activeTab === 'drivers' && (
        <div className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-sm">
          <h3 className="mb-4 text-base font-bold text-slate-900">Drivers ({opDrivers.length})</h3>
          {opDrivers.length === 0 ? (
            <p className="text-sm text-slate-500">No drivers linked to this operator.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-200 text-xs uppercase text-slate-500">
                  <tr>
                    <th className="py-2.5">Name</th>
                    <th className="py-2.5">Email</th>
                    <th className="py-2.5">Phone</th>
                    <th className="py-2.5">Licence Expiry</th>
                    <th className="py-2.5 text-right">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {opDrivers.map((d) => (
                    <tr key={d.id}>
                      <td className="py-3 font-semibold text-slate-900">{d.name}</td>
                      <td className="py-3 text-slate-600">{d.email}</td>
                      <td className="py-3 text-slate-600">{d.phone}</td>
                      <td className="py-3 text-slate-600">{beDate(d.licenceExpiry)}</td>
                      <td className="py-3 text-right">
                        <Link to={`/admin/drivers/${d.id}`} className="text-xs font-semibold text-[#133A28] hover:underline">
                          View →
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {activeTab === 'trips' && (
        <div className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-sm">
          <h3 className="mb-4 text-base font-bold text-slate-900">Trips ({opTrips.length})</h3>
          {opTrips.length === 0 ? (
            <p className="text-sm text-slate-500">No trips recorded for this operator.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-200 text-xs uppercase text-slate-500">
                  <tr>
                    <th className="py-2.5">Trip ID</th>
                    <th className="py-2.5">Route</th>
                    <th className="py-2.5">Date</th>
                    <th className="py-2.5">Amount</th>
                    <th className="py-2.5">Status</th>
                    <th className="py-2.5 text-right">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {opTrips.map((t) => (
                    <tr key={t.id}>
                      <td className="py-3 font-semibold text-slate-900">{t.id}</td>
                      <td className="py-3 text-slate-700">
                        {t.pickup} → {t.destination}
                      </td>
                      <td className="py-3 text-slate-600">{beDate(t.date)}</td>
                      <td className="py-3 font-medium text-slate-900">{eur(t.amount)}</td>
                      <td className="py-3 text-xs font-semibold text-slate-700">{t.status}</td>
                      <td className="py-3 text-right">
                        <Link to={`/admin/trips/${t.id}`} className="text-xs font-semibold text-[#133A28] hover:underline">
                          View →
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {activeTab === 'revenue' && (
        <div className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-bold text-slate-900">Revenue Summary</h3>
              <p className="mt-1 text-sm text-slate-500">
                Total completed trip revenue for {o.name}: <strong className="text-slate-900">{eur(totalRevenue)}</strong>
              </p>
            </div>
            <Link
              to={`/admin/revenue/${o.id}`}
              className="rounded-xl bg-[#133A28] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0f2f20]"
            >
              Open Full Revenue Breakdown →
            </Link>
          </div>
        </div>
      )}

      {activeTab === 'activity' && (
        <div className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-sm">
          <h3 className="mb-4 text-base font-bold text-slate-900">Activity History</h3>
          <ul className="space-y-3 text-sm">
            {activityItems.map((item, idx) => (
              <li key={idx} className="flex items-start gap-3">
                <span className="mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full bg-emerald-500" />
                <span className="w-36 shrink-0 text-xs text-slate-400">{item.time}</span>
                <span className="text-slate-700">{item.text}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Reason Modal for Reject / Suspend */}
      {reasonModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-5 shadow-xl">
            <h3 className="text-base font-bold text-slate-900">{reasonModal.title}</h3>
            <p className="mt-1 text-xs text-slate-500">
              Add a note explaining this action for the operator audit log.
            </p>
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
