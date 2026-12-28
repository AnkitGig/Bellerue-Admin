import { useMemo, useState } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import { paths } from '../../../../app/router/paths';
import {
  CarIcon,
  FileTextIcon,
  MapPinIcon,
} from '../../../../components/common/Icons';
import { StatusBadge } from '../../../../components/common/StatusBadge';
import { useData } from '../../../../store';
import { useAuth } from '../../../../store/authStore';
import { eur } from '../../../../utils/currency';
import { beDate } from '../../../../utils/date';
import { OperatorDocuments } from '../../../super-admin/operators/components/OperatorDocuments';

type DriverTab = 'overview' | 'documents' | 'trips' | 'earnings' | 'activity';

function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? '')
    .join('');
}

export function DriverDetails() {
  const { id } = useParams();
  const user = useAuth((s) => s.user);
  const d = useData();
  const isAdmin = user?.role === 'SUPER_ADMIN';
  const [activeTab, setActiveTab] = useState<DriverTab>('overview');
  const [menuOpen, setMenuOpen] = useState(false);

  const driver = d.drivers.find((x) => x.id === id);
  // An operator only ever sees its own relationship with the driver.
  const links = useMemo(
    () => d.memberships.filter((m) => m.driverId === id && (isAdmin || m.operatorId === user?.operatorId)),
    [d.memberships, id, isAdmin, user?.operatorId]
  );

  const allowedOperatorIds = useMemo(() => new Set(links.map((m) => m.operatorId)), [links]);

  const driverTrips = useMemo(
    () => d.trips.filter((t) => t.driverId === id && allowedOperatorIds.has(t.operatorId)),
    [d.trips, id, allowedOperatorIds]
  );

  const completedTrips = useMemo(
    () => driverTrips.filter((t) => t.status === 'COMPLETED'),
    [driverTrips]
  );

  const totalEarnings = useMemo(
    () => completedTrips.reduce((sum, t) => sum + t.driverEarning, 0),
    [completedTrips]
  );

  const driverDocs = useMemo(
    () => d.documents.filter((doc) => doc.driverId === id && allowedOperatorIds.has(doc.operatorId)),
    [d.documents, id, allowedOperatorIds]
  );

  if (!driver || (!isAdmin && !links.length)) {
    return <Navigate to={isAdmin ? paths.admin.drivers : paths.operator.drivers} replace />;
  }

  const backPath = isAdmin ? paths.admin.drivers : paths.operator.drivers;
  const isActive = links.some((m) => m.status === 'APPROVED');

  const exportReport = () => {
    const lines = [
      `Driver,${driver.name}`,
      `Email,${driver.email}`,
      `Phone,${driver.phone}`,
      `Operators,${links.length}`,
      `Completed Trips,${completedTrips.length}`,
      `Driver Earnings,${eur(totalEarnings)}`,
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${driver.id}-report.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success(`Report exported for ${driver.name}`);
  };

  const activityItems = [
    ...completedTrips.slice(0, 3).map((t) => ({
      time: `${beDate(t.date)} 16:40`,
      text: `Completed trip ${t.id}: ${t.pickup} → ${t.destination} (${eur(t.driverEarning)})`,
    })),
    ...driverDocs.slice(0, 2).map((doc) => ({
      time: `${beDate(doc.uploaded)} 10:15`,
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
            {initials(driver.name)}
          </div>
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2.5">
              <h2 className="text-xl font-bold text-slate-900">{driver.name}</h2>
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
              {driver.id} • {driver.address || 'Brussels, Belgium'}
            </p>
            <div className="flex flex-wrap items-center gap-x-5 gap-y-1 pt-0.5 text-xs text-slate-600">
              <span>{driver.email}</span>
              <span>{driver.phone}</span>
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
            <div className="overflow-x-auto">
              <table className="w-full min-w-[680px] text-left text-sm">
                <thead className="border-b border-slate-200 bg-slate-50/70 text-xs font-semibold text-slate-500">
                  <tr>
                    <th className="px-3 py-2.5">Operator</th>
                    <th className="px-3 py-2.5">Assigned vehicle</th>
                    <th className="px-3 py-2.5">Trips</th>
                    <th className="px-3 py-2.5">Driver earnings</th>
                    <th className="px-3 py-2.5">Status</th>
                    <th className="px-3 py-2.5 text-right" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {links.map((m) => {
                    const op = d.operators.find((o) => o.id === m.operatorId);
                    const assignment = d.assignments.find(
                      (a) => a.driverId === driver.id && a.operatorId === m.operatorId
                    );
                    const vehicle = assignment
                      ? d.vehicles.find((v) => v.id === assignment.vehicleId)
                      : d.vehicles.find((v) => v.operatorId === m.operatorId);
                    const opTrips = completedTrips.filter((t) => t.operatorId === m.operatorId);
                    const opEarnings = opTrips.reduce((sum, t) => sum + t.driverEarning, 0);

                    return (
                      <tr key={m.id} className="hover:bg-slate-50/70">
                        <td className="px-3 py-3.5">
                          <div className="flex items-center gap-3">
                            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#EEF7F1] text-xs font-bold text-[#133A28]">
                              {initials(op?.name ?? m.operatorId)}
                            </span>
                            <span className="font-semibold text-slate-900">{op?.name ?? m.operatorId}</span>
                          </div>
                        </td>
                        <td className="px-3 py-3.5">
                          {vehicle ? (
                            <div className="flex items-center gap-2.5">
                              <div className="flex h-9 w-12 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-[#133A28]">
                                <CarIcon className="h-4 w-4" />
                              </div>
                              <div className="text-xs">
                                <p className="font-semibold text-slate-900">{vehicle.model}</p>
                                <p className="text-slate-500">{vehicle.plate}</p>
                              </div>
                            </div>
                          ) : (
                            <span className="text-xs text-slate-400">No vehicle assigned</span>
                          )}
                        </td>
                        <td className="px-3 py-3.5 font-semibold text-slate-800">{opTrips.length}</td>
                        <td className="px-3 py-3.5 font-semibold text-slate-900">{eur(opEarnings)}</td>
                        <td className="px-3 py-3.5">
                          <StatusBadge status={m.status} />
                        </td>
                        <td className="px-3 py-3.5 text-right">
                          {isAdmin && op && (
                            <Link
                              to={`/admin/operators/${op.id}`}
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
                  ['Licence number', '•••• •••• 4821'],
                  ['Category', 'B'],
                  ['Issued in', 'Belgium'],
                  ['Valid until', driver.licenceExpiry],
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
                  Documents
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

      {activeTab === 'documents' && (
        <div className="space-y-4">
          {links.map((m) => (
            <div key={m.id} className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-sm">
              <h3 className="mb-3 text-sm font-bold text-slate-900">
                {d.operators.find((o) => o.id === m.operatorId)?.name ?? m.operatorId} — Documents
              </h3>
              <OperatorDocuments operatorId={m.operatorId} driverId={driver.id} canReview={isAdmin} />
            </div>
          ))}
        </div>
      )}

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
                    <th className="py-2.5 text-right">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {driverTrips.map((t) => (
                    <tr key={t.id}>
                      <td className="py-3 font-semibold text-slate-900">{t.id}</td>
                      <td className="py-3 text-slate-700">
                        {t.pickup} → {t.destination}
                      </td>
                      <td className="py-3 text-slate-600">{beDate(t.date)}</td>
                      <td className="py-3 font-semibold text-slate-900">{eur(t.driverEarning)}</td>
                      <td className="py-3 text-xs font-semibold text-slate-700">{t.status}</td>
                      <td className="py-3 text-right">
                        <Link
                          to={isAdmin ? `/admin/trips/${t.id}` : `/operator/trips/${t.id}`}
                          className="text-xs font-semibold text-[#133A28] hover:underline"
                        >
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

      {activeTab === 'earnings' && (
        <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-sm">
          <h3 className="mb-3 text-base font-bold text-slate-900">Earnings Breakdown</h3>
          <p className="mb-4 text-sm text-slate-600">
            Total completed earnings across {links.length} operator(s):{' '}
            <strong className="text-slate-900">{eur(totalEarnings)}</strong>
          </p>
          <div className="grid gap-3 sm:grid-cols-2">
            {links.map((m) => {
              const op = d.operators.find((o) => o.id === m.operatorId);
              const opTrips = completedTrips.filter((t) => t.operatorId === m.operatorId);
              const opEarnings = opTrips.reduce((sum, t) => sum + t.driverEarning, 0);
              return (
                <div key={m.id} className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
                  <p className="text-xs font-medium text-slate-500">{op?.name ?? m.operatorId}</p>
                  <p className="mt-1 text-xl font-bold text-slate-900">{eur(opEarnings)}</p>
                  <p className="text-xs text-slate-500">{opTrips.length} completed trips</p>
                </div>
              );
            })}
          </div>
        </div>
      )}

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
                  <span className="w-36 shrink-0 text-xs text-slate-400">{item.time}</span>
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
