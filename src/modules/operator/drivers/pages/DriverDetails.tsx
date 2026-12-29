import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import { paths } from '../../../../app/router/paths';
import {
  FileTextIcon,
  MapPinIcon,
} from '../../../../components/common/Icons';
import { StatusBadge } from '../../../../components/common/StatusBadge';
import { api } from '../../../../services/api/axiosInstance';
import { useAuth } from '../../../../store/authStore';
import type { Status, TripStatus } from '../../../../types/common.types';
import { eur } from '../../../../utils/currency';
import { beDate } from '../../../../utils/date';

type DriverTab = 'overview' | 'documents' | 'trips' | 'earnings' | 'activity';

interface DriverDetailData {
  id: string;
  licenceNumber?: string | null;
  licenceExpiry?: string | null;
  address?: string | null;
  isOnline?: boolean;
  ratingAvg?: number;
  createdAt?: string;
  user: {
    id: string;
    name: string;
    email: string;
    phone?: string | null;
  };
  memberships: {
    id: string;
    operatorId: string;
    status: Status;
    appliedAt?: string;
    operator: {
      id: string;
      name: string;
    };
  }[];
  documents: {
    id: string;
    operatorId: string;
    type: string;
    name: string;
    mime?: string | null;
    url?: string | null;
    uploadedAt: string;
    expiry?: string | null;
    status: Status;
    reason?: string | null;
  }[];
  trips: {
    id: string;
    code?: string;
    operatorId?: string | null;
    pickup: string;
    destination: string;
    amount: string | number;
    driverEarning: string | number;
    tripDate: string;
    status: TripStatus;
  }[];
}

function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? '')
    .join('');
}

const API_ORIGIN = (import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api/v1').replace(/\/api\/v1\/?$/, '');

export function DriverDetails() {
  const { id } = useParams();
  const user = useAuth((s) => s.user);
  const isAdmin = user?.role === 'SUPER_ADMIN';
  const backPath = isAdmin ? paths.admin.drivers : paths.operator.drivers;

  const [driverData, setDriverData] = useState<DriverDetailData | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [activeTab, setActiveTab] = useState<DriverTab>('overview');
  const [menuOpen, setMenuOpen] = useState(false);

  const fetchDriver = () => {
    if (!id) return;
    setLoading(true);
    setLoadError('');
    const url = isAdmin ? `/admin/drivers/${id}` : `/operator/drivers/${id}`;
    api
      .get<{ success: boolean; data: DriverDetailData }>(url)
      .then((res) => {
        setDriverData(res.data.data);
      })
      .catch((err) => {
        const msg =
          err?.response?.data?.message || 'Failed to load driver details from server.';
        setLoadError(msg);
        setDriverData(null);
      })
      .finally(() => {
        setLoading(false);
      });
  };

  useEffect(() => {
    fetchDriver();
  }, [id, isAdmin]);

  const links = driverData?.memberships ?? [];
  const driverTrips = driverData?.trips ?? [];
  const completedTrips = useMemo(
    () => driverTrips.filter((t) => t.status === 'COMPLETED'),
    [driverTrips]
  );
  const totalEarnings = useMemo(
    () => completedTrips.reduce((sum, t) => sum + Number(t.driverEarning || 0), 0),
    [completedTrips]
  );
  const driverDocs = driverData?.documents ?? [];

  if (loading) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
        Loading driver profile...
      </div>
    );
  }

  if (loadError || !driverData) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center">
        <p className="text-sm font-medium text-rose-600">{loadError || 'Driver not found.'}</p>
        <Link
          to={backPath}
          className="mt-4 inline-flex items-center rounded-xl bg-[#133A28] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0f2f20]"
        >
          ← Back to Drivers
        </Link>
      </div>
    );
  }

  const isActive = links.some((m) => m.status === 'APPROVED');

  const reviewDoc = async (docId: string, status: Status) => {
    try {
      const endpoint = isAdmin
        ? `/admin/documents/${docId}/status`
        : `/operator/documents/${docId}/status`;
      await api.patch(endpoint, { status });
      toast.success(`Document marked as ${status.replace('_', ' ')}`);
      fetchDriver();
    } catch {
      toast.error('Failed to update document status.');
    }
  };

  const exportReport = () => {
    const lines = [
      `Driver,${driverData.user.name}`,
      `Email,${driverData.user.email}`,
      `Phone,${driverData.user.phone || ''}`,
      `Operators,${links.length}`,
      `Completed Trips,${completedTrips.length}`,
      `Driver Earnings,${eur(totalEarnings)}`,
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${driverData.id}-report.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success(`Report exported for ${driverData.user.name}`);
  };

  const activityItems = [
    ...completedTrips.slice(0, 3).map((t) => ({
      time: beDate(t.tripDate.slice(0, 10)),
      text: `Completed trip ${t.code ?? t.id}: ${t.pickup} → ${t.destination} (${eur(Number(t.driverEarning))})`,
    })),
    ...driverDocs.slice(0, 3).map((doc) => ({
      time: beDate(doc.uploadedAt.slice(0, 10)),
      text: `${doc.type} (${doc.name}) — ${doc.status}`,
    })),
  ];

  const tabs: { key: DriverTab; label: string }[] = [
    { key: 'overview', label: 'Overview' },
    { key: 'documents', label: 'Documents' },
    { key: 'trips', label: 'Trip history' },
    { key: 'earnings', label: 'Earnings' },
    { key: 'activity', label: 'Activity log' },
  ];

  return (
    <div className="space-y-5">
      {/* Breadcrumb & Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-medium text-slate-500">
            <Link to={backPath} className="hover:text-[#133A28]">
              Drivers
            </Link>{' '}
            / <span className="font-semibold text-slate-800">Driver Details</span>
          </p>
          <div className="mt-1.5 flex items-center gap-2.5">
            <Link
              to={backPath}
              aria-label="Back to drivers"
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
            >
              ←
            </Link>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">Driver Details</h1>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={exportReport}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#A6E234] px-4 py-2 text-xs font-bold text-[#133A28] shadow-xs transition hover:bg-[#97d428]"
          >
            ↓ Export report
          </button>
          <div className="relative">
            <button
              type="button"
              aria-label="More actions"
              onClick={() => setMenuOpen((v) => !v)}
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 shadow-xs hover:bg-slate-50"
            >
              ⋯
            </button>
            {menuOpen && (
              <div className="absolute right-0 z-20 mt-1 w-44 rounded-xl border border-slate-200 bg-white p-1.5 shadow-lg">
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab('documents');
                    setMenuOpen(false);
                  }}
                  className="block w-full rounded-lg px-3 py-1.5 text-left text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  Review Documents
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab('trips');
                    setMenuOpen(false);
                  }}
                  className="block w-full rounded-lg px-3 py-1.5 text-left text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  View Trip History
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Hero Driver Card */}
      <div className="flex flex-col justify-between gap-6 rounded-2xl border border-slate-200/90 bg-white p-5 shadow-sm lg:flex-row lg:items-center">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
          <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-full bg-[#133A28] text-xl font-bold text-white">
            {initials(driverData.user.name)}
          </div>
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2.5">
              <h2 className="text-xl font-bold text-slate-900">{driverData.user.name}</h2>
              <span
                className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                  isActive ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'
                }`}
              >
                <span className={`h-1.5 w-1.5 rounded-full ${isActive ? 'bg-emerald-500' : 'bg-amber-500'}`} />
                {isActive ? 'Active' : 'Pending'}
              </span>
            </div>
            <p className="text-xs text-slate-500">
              {driverData.id} • {driverData.address || 'Belgium'}
            </p>
            <div className="flex flex-wrap items-center gap-x-5 gap-y-1 pt-0.5 text-xs text-slate-600">
              <span>{driverData.user.email}</span>
              <span>{driverData.user.phone || '—'}</span>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-3 divide-x divide-slate-200 border-t border-slate-100 pt-4 lg:border-t-0 lg:pt-0">
          <div className="px-4 text-center lg:px-6">
            <p className="text-xs font-medium text-slate-500">Operators</p>
            <p className="mt-1 text-2xl font-bold text-slate-900">{links.length}</p>
          </div>
          <div className="px-4 text-center lg:px-6">
            <p className="text-xs font-medium text-slate-500">Total trips</p>
            <p className="mt-1 text-2xl font-bold text-slate-900">{completedTrips.length}</p>
          </div>
          <div className="px-4 text-center lg:px-6">
            <p className="text-xs font-medium text-slate-500">Driver earnings</p>
            <p className="mt-1 text-2xl font-bold text-slate-900">{eur(totalEarnings)}</p>
          </div>
        </div>
      </div>

      {/* Underline Tab Bar */}
      <div className="border-b border-slate-200">
        <nav className="flex flex-wrap gap-6">
          {tabs.map((tab) => {
            const active = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setActiveTab(tab.key)}
                className={`border-b-2 pb-3 text-sm font-semibold transition ${
                  active
                    ? 'border-[#133A28] text-[#133A28]'
                    : 'border-transparent text-slate-500 hover:text-slate-800'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Overview Tab */}
      {activeTab === 'overview' && (
        <div className="space-y-5">
          {/* Operator Memberships */}
          <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-sm">
            <h3 className="mb-4 text-base font-bold text-slate-900">Operator memberships</h3>
            {links.length === 0 ? (
              <p className="text-xs text-slate-500">No operator memberships linked yet.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[600px] text-left text-sm">
                  <thead className="border-b border-slate-200 bg-slate-50/70 text-xs font-semibold text-slate-500">
                    <tr>
                      <th className="px-3 py-2.5">Operator</th>
                      <th className="px-3 py-2.5">Trips</th>
                      <th className="px-3 py-2.5">Driver earnings</th>
                      <th className="px-3 py-2.5">Status</th>
                      <th className="px-3 py-2.5 text-right" />
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {links.map((m) => {
                      const opTrips = completedTrips.filter((t) => t.operatorId === m.operatorId);
                      const opEarnings = opTrips.reduce((sum, t) => sum + Number(t.driverEarning || 0), 0);
                      return (
                        <tr key={m.id} className="hover:bg-slate-50/70">
                          <td className="px-3 py-3.5">
                            <div className="flex items-center gap-3">
                              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#EEF7F1] text-xs font-bold text-[#133A28]">
                                {initials(m.operator.name)}
                              </span>
                              <span className="font-semibold text-slate-900">{m.operator.name}</span>
                            </div>
                          </td>
                          <td className="px-3 py-3.5 font-semibold text-slate-800">{opTrips.length}</td>
                          <td className="px-3 py-3.5 font-semibold text-slate-900">{eur(opEarnings)}</td>
                          <td className="px-3 py-3.5">
                            <StatusBadge status={m.status} />
                          </td>
                          <td className="px-3 py-3.5 text-right">
                            {isAdmin && (
                              <Link
                                to={`/admin/operators/${m.operator.id}`}
                                className="text-sm font-bold text-slate-400 hover:text-[#133A28]"
                              >
                                ›
                              </Link>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Licence Details & Documents */}
          <div className="grid gap-5 lg:grid-cols-2">
            <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-sm">
              <h3 className="mb-3 flex items-center gap-2 text-base font-bold text-slate-900">
                <MapPinIcon className="h-4 w-4 text-[#133A28]" />
                Licence details
              </h3>
              <dl className="divide-y divide-slate-100 text-sm">
                {[
                  ['Licence number', driverData.licenceNumber || 'Not provided'],
                  ['Category', 'B'],
                  ['Issued in', 'Belgium'],
                  ['Valid until', driverData.licenceExpiry || 'Not provided'],
                ].map(([label, val]) => (
                  <div key={label} className="flex items-center justify-between py-2.5">
                    <dt className="text-slate-500">{label}</dt>
                    <dd className="font-semibold text-slate-900">{val}</dd>
                  </div>
                ))}
              </dl>
            </div>

            <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-sm">
              <div className="mb-3 flex items-center justify-between">
                <h3 className="flex items-center gap-2 text-base font-bold text-slate-900">
                  <FileTextIcon className="h-4 w-4 text-[#133A28]" />
                  Documents ({driverDocs.length})
                </h3>
                <button
                  type="button"
                  onClick={() => setActiveTab('documents')}
                  className="text-xs font-semibold text-[#133A28] hover:underline"
                >
                  View all ↗
                </button>
              </div>
              {driverDocs.length === 0 ? (
                <p className="text-xs text-slate-500">No driver documents uploaded yet.</p>
              ) : (
                <ul className="divide-y divide-slate-100 text-sm">
                  {driverDocs.map((doc) => (
                    <li key={doc.id} className="flex items-center justify-between py-3">
                      <div className="flex items-center gap-2.5">
                        <FileTextIcon className="h-4 w-4 text-slate-500" />
                        <span className="font-medium text-slate-800">{doc.type}</span>
                      </div>
                      <div className="flex items-center gap-3">
                        <StatusBadge status={doc.status} />
                        <button
                          type="button"
                          onClick={() => setActiveTab('documents')}
                          className="text-xs font-semibold text-slate-600 hover:text-[#133A28]"
                        >
                          View
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Documents Tab */}
      {activeTab === 'documents' && (
        <div className="space-y-4">
          {driverDocs.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
              No documents uploaded for this driver yet.
            </div>
          ) : (
            driverDocs.map((doc) => {
              const fileUrl = doc.url ? `${API_ORIGIN}${doc.url}` : null;
              return (
                <div key={doc.id} className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-sm">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h4 className="text-sm font-bold text-slate-900">{doc.type}</h4>
                      <p className="text-xs text-slate-500">
                        {doc.name} · Uploaded {beDate(doc.uploadedAt.slice(0, 10))}
                        {doc.expiry ? ` · Expiry: ${doc.expiry}` : ''}
                      </p>
                    </div>
                    <StatusBadge status={doc.status} />
                  </div>

                  {fileUrl && (
                    <div className="mt-3">
                      {doc.mime?.startsWith('image/') ? (
                        <img
                          src={fileUrl}
                          alt={doc.name}
                          className="max-h-64 rounded-xl border border-slate-200 object-contain"
                        />
                      ) : (
                        <a
                          href={fileUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-[#133A28] hover:bg-slate-50"
                        >
                          Open document ↗
                        </a>
                      )}
                    </div>
                  )}

                  <div className="mt-4 flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => void reviewDoc(doc.id, 'APPROVED')}
                      className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-100"
                    >
                      Approve
                    </button>
                    <button
                      type="button"
                      onClick={() => void reviewDoc(doc.id, 'REJECTED')}
                      className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                    >
                      Reject
                    </button>
                    <button
                      type="button"
                      onClick={() => void reviewDoc(doc.id, 'REUPLOAD_REQUESTED')}
                      className="rounded-lg bg-[#A6E234] px-3 py-1.5 text-xs font-bold text-[#133A28] hover:bg-[#97d428]"
                    >
                      Request re-upload
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* Trips Tab */}
      {activeTab === 'trips' && (
        <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-sm">
          <h3 className="mb-4 text-base font-bold text-slate-900">Trip history ({driverTrips.length})</h3>
          {driverTrips.length === 0 ? (
            <p className="text-sm text-slate-500">No trips recorded for this driver.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-200 text-xs uppercase text-slate-500">
                  <tr>
                    <th className="py-2.5">Trip ID</th>
                    <th className="py-2.5">Route</th>
                    <th className="py-2.5">Date</th>
                    <th className="py-2.5">Driver Earning</th>
                    <th className="py-2.5">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {driverTrips.map((t) => (
                    <tr key={t.id}>
                      <td className="py-3 font-semibold text-slate-900">{t.code ?? t.id}</td>
                      <td className="py-3 text-slate-700">
                        {t.pickup} → {t.destination}
                      </td>
                      <td className="py-3 text-slate-600">{beDate(t.tripDate.slice(0, 10))}</td>
                      <td className="py-3 font-semibold text-slate-900">{eur(Number(t.driverEarning))}</td>
                      <td className="py-3 text-xs font-semibold text-slate-700">{t.status}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Earnings Tab */}
      {activeTab === 'earnings' && (
        <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-sm">
          <h3 className="mb-3 text-base font-bold text-slate-900">Earnings Breakdown</h3>
          <p className="mb-4 text-sm text-slate-600">
            Total completed earnings across {links.length} operator(s):{' '}
            <strong className="text-slate-900">{eur(totalEarnings)}</strong>
          </p>
          <div className="grid gap-3 sm:grid-cols-2">
            {links.map((m) => {
              const opTrips = completedTrips.filter((t) => t.operatorId === m.operatorId);
              const opEarnings = opTrips.reduce((sum, t) => sum + Number(t.driverEarning || 0), 0);
              return (
                <div key={m.id} className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
                  <p className="text-xs font-medium text-slate-500">{m.operator.name}</p>
                  <p className="mt-1 text-xl font-bold text-slate-900">{eur(opEarnings)}</p>
                  <p className="text-xs text-slate-500">{opTrips.length} completed trips</p>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Activity Tab */}
      {activeTab === 'activity' && (
        <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-sm">
          <h3 className="mb-4 text-base font-bold text-slate-900">Activity log</h3>
          {activityItems.length === 0 ? (
            <p className="text-sm text-slate-500">No recent activity recorded.</p>
          ) : (
            <ul className="space-y-3 text-sm">
              {activityItems.map((item, idx) => (
                <li key={idx} className="flex items-start gap-3">
                  <span className="mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full bg-emerald-500" />
                  <span className="w-28 shrink-0 text-xs text-slate-400">{item.time}</span>
                  <span className="text-slate-700">{item.text}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
