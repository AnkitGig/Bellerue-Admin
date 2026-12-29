import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { paths } from '../../../../app/router/paths';
import {
  CalendarIcon,
  CarIcon,
  CheckCircleIcon,
  ClockIcon,
  FileTextIcon,
  MapPinIcon,
  UsersIcon,
} from '../../../../components/common/Icons';
import { StatusBadge } from '../../../../components/common/StatusBadge';
import type { Vehicle } from '../../../../types/common.types';
import { eur } from '../../../../utils/currency';
import { beDate } from '../../../../utils/date';
import { operatorApi } from '../../services/operatorApi';

type VehicleTab = 'overview' | 'documents' | 'assignments' | 'trips' | 'activity';

function splitBrandModel(fullModel: string) {
  const parts = fullModel.trim().split(/\s+/);
  if (parts.length <= 1) return { brand: fullModel, model: '-' };
  return { brand: parts[0], model: parts.slice(1).join(' ') };
}

export function OperatorVehicleDetails() {
  const { id } = useParams();
  const [activeTab, setActiveTab] = useState<VehicleTab>('overview');
  const [v, setV] = useState<(Vehicle & { operator?: { name: string }; documents?: any[]; assignments?: any[]; trips?: any[] }) | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  useEffect(() => {
    if (!id) {
      setLoading(false);
      return;
    }
    let active = true;
    setLoading(true);
    setLoadError('');
    operatorApi
      .getVehicleById(id)
      .then((data) => {
        if (active) setV(data);
      })
      .catch(() => {
        if (active) {
          setLoadError('Vehicle not found.');
          setV(null);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id]);

  if (loading) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
        Loading vehicle details...
      </div>
    );
  }

  if (loadError || !v) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center">
        <p className="text-sm font-medium text-rose-600">{loadError || 'Vehicle not found.'}</p>
        <Link
          to={paths.operator.vehicles}
          className="mt-4 inline-flex items-center rounded-xl bg-[#133A28] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0f2f20]"
        >
          ← Back to Vehicles
        </Link>
      </div>
    );
  }

  const operator = v.operator;
  const vehicleDocs = v.documents ?? [];
  const vehicleAssignments = v.assignments ?? [];
  const vehicleTrips = v.trips ?? [];
  const { brand, model } = splitBrandModel(v.model);

  const activityItems = [
    ...vehicleAssignments.slice(0, 2).map((a: any) => ({
      time: a.start ? beDate(String(a.start).slice(0, 10)) : '—',
      text: `Assigned to driver ${a.driverId}`,
    })),
    ...vehicleDocs.slice(0, 2).map((d: any) => ({
      time: d.uploadedAt ? beDate(String(d.uploadedAt).slice(0, 10)) : '—',
      text: `${d.type} (${d.name}) uploaded — ${d.status}`,
    })),
    { time: '—', text: `Vehicle ${v.plate} added to ${operator?.name ?? 'fleet'}` },
  ];

  const tabs: { key: VehicleTab; label: string; badge?: number; icon: JSX.Element }[] = [
    { key: 'overview', label: 'Overview', icon: <CarIcon className="h-3.5 w-3.5" /> },
    { key: 'documents', label: 'Documents', badge: vehicleDocs.length, icon: <FileTextIcon className="h-3.5 w-3.5" /> },
    { key: 'assignments', label: 'Assignments', icon: <UsersIcon className="h-3.5 w-3.5" /> },
    { key: 'trips', label: 'Trip History', icon: <MapPinIcon className="h-3.5 w-3.5" /> },
    { key: 'activity', label: 'Activity Log', icon: <ClockIcon className="h-3.5 w-3.5" /> },
  ];

  return (
    <div className="space-y-5">
      {/* Breadcrumb & Header */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-medium text-slate-500">
            <Link to={paths.operator.dashboard} className="hover:text-[#133A28]">
              Dashboard
            </Link>{' '}
            ›{' '}
            <Link to={paths.operator.vehicles} className="hover:text-[#133A28]">
              Vehicles
            </Link>{' '}
            › <span className="text-slate-700">Vehicle Details</span>
          </p>
          <div className="mt-1.5 flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">Vehicle Details</h1>
            <Link
              to={paths.operator.vehicles}
              className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-medium text-slate-600 shadow-xs transition hover:bg-slate-50"
            >
              ← Back to Vehicles
            </Link>
          </div>
        </div>

        <Link
          to={`/operator/vehicles/${v.id}/edit`}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#A6E234] px-4 py-2 text-xs font-bold text-[#133A28] shadow-xs transition hover:bg-[#97d428]"
        >
          Edit Vehicle
        </Link>
      </div>

      {/* Hero Vehicle Card */}
      <div className="grid gap-5 rounded-2xl border border-slate-200/90 bg-white p-5 shadow-sm lg:grid-cols-12 lg:items-center">
        <div className="lg:col-span-4">
          {v.image ? (
            <img
              src={v.image}
              alt={v.plate}
              className="h-40 w-full rounded-xl border border-slate-200 object-cover"
            />
          ) : (
            <div className="flex h-40 w-full flex-col items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-[#133A28]">
              <CarIcon className="h-12 w-12" />
              <span className="mt-2 text-xs font-semibold text-slate-500">{v.model}</span>
            </div>
          )}
        </div>

        <div className="space-y-2 lg:col-span-4">
          <div className="flex flex-wrap items-center gap-2.5">
            <h2 className="text-xl font-bold text-slate-900">{v.plate}</h2>
            <StatusBadge status={v.status} />
          </div>
          <p className="text-sm font-semibold text-slate-800">{v.model}</p>
          <ul className="space-y-1 pt-1 text-xs text-slate-600">
            <li>• {v.vehicleType || 'Sedan'}</li>
            <li>• {v.fuel}</li>
            <li>• {v.year || 2023}</li>
            <li>• {v.colour || 'White'}</li>
            <li>• {v.seats} Passengers</li>
          </ul>
        </div>

        <div className="rounded-2xl border border-emerald-200/80 bg-[#EEF7F1] p-4 lg:col-span-4">
          <p className="text-xs font-semibold text-slate-700">Vehicle Status</p>
          <div className="mt-2 flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full bg-[#15803D]" />
            <span className="text-base font-bold text-slate-900">
              {v.status === 'APPROVED' ? 'Active' : v.status.replace('_', ' ')}
            </span>
          </div>
          <p className="mt-0.5 text-xs text-slate-600">
            {v.status === 'APPROVED'
              ? 'Available for assignments'
              : v.reason || 'Pending verification review'}
          </p>
          <div className="mt-3 flex items-center gap-2 border-t border-emerald-200/70 pt-3 text-xs text-slate-700">
            <CalendarIcon className="h-4 w-4 text-[#133A28]" />
            <div>
              <p className="text-[11px] text-slate-500">Next Inspection</p>
              <p className="font-semibold text-slate-900">12/06/2027</p>
            </div>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap items-center gap-2">
        {tabs.map((tab) => {
          const active = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => setActiveTab(tab.key)}
              className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold transition ${
                active
                  ? 'bg-[#133A28] text-white shadow-sm'
                  : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              {tab.icon}
              <span>{tab.label}</span>
              {typeof tab.badge === 'number' && tab.badge > 0 && (
                <span className="ml-0.5 inline-flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#E14D3D] px-1 text-[10px] font-bold text-white">
                  {tab.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {activeTab === 'overview' && (
        <div className="grid gap-5 lg:grid-cols-12">
          <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-sm lg:col-span-5">
            <h3 className="mb-3 flex items-center gap-2 text-sm font-bold text-slate-900">
              <CarIcon className="h-4 w-4 text-[#133A28]" />
              Vehicle Information
            </h3>
            <dl className="divide-y divide-slate-100 text-xs">
              {[
                ['Registration Number', v.plate],
                ['Brand', brand],
                ['Model', model],
                ['Year', v.year || 2023],
                ['Vehicle Type', v.vehicleType || 'Sedan'],
                ['Fuel Type', v.fuel],
                ['Colour', v.colour || 'White'],
                ['Passenger Capacity', v.seats],
                ['Insurance Company', v.insurer || 'Not provided'],
                ['Policy Number', v.policyNo || 'Not provided'],
              ].map(([label, val]) => (
                <div key={String(label)} className="flex items-center justify-between py-2.5">
                  <dt className="font-medium text-slate-500">{label}</dt>
                  <dd className="font-semibold text-slate-900">{val}</dd>
                </div>
              ))}
            </dl>
          </div>

          <div className="space-y-5 lg:col-span-7">
            <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-sm">
              <div className="mb-3 flex items-center justify-between">
                <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900">
                  <CheckCircleIcon className="h-4 w-4 text-[#133A28]" />
                  Documents
                </h3>
                <button
                  type="button"
                  onClick={() => setActiveTab('documents')}
                  className="text-xs font-semibold text-[#133A28] hover:underline"
                >
                  View All Documents →
                </button>
              </div>
              {vehicleDocs.length === 0 ? (
                <p className="py-4 text-xs text-slate-500">No documents uploaded for this vehicle yet.</p>
              ) : (
                <ul className="divide-y divide-slate-100 text-xs">
                  {vehicleDocs.map((doc) => (
                    <li key={doc.id} className="flex items-center justify-between py-2.5">
                      <span className="font-medium text-slate-800">{doc.type}</span>
                      <StatusBadge status={doc.status} />
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-sm">
              <div className="mb-3 flex items-center justify-between">
                <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900">
                  <ClockIcon className="h-4 w-4 text-[#133A28]" />
                  Assignment History
                </h3>
                <button
                  type="button"
                  onClick={() => setActiveTab('assignments')}
                  className="text-xs font-semibold text-[#133A28] hover:underline"
                >
                  View All →
                </button>
              </div>
              {vehicleAssignments.length === 0 ? (
                <p className="text-xs text-slate-500">No driver assignments recorded for this vehicle.</p>
              ) : (
                <ul className="space-y-3 text-xs">
                  {vehicleAssignments.map((a: any, idx: number) => (
                    <li key={a.id} className="flex items-center justify-between">
                      <div>
                        <p className="font-semibold text-slate-900">
                          {idx === 0 ? 'Current Assignment' : 'Previous Assignment'}
                        </p>
                        <p className="text-slate-500">
                          Driver: {a.driverId} | {a.start ? beDate(String(a.start).slice(0, 10)) : '—'} – {a.end ? beDate(String(a.end).slice(0, 10)) : 'Present'}
                        </p>
                      </div>
                      <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
                        {idx === 0 ? 'Active' : 'Completed'}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      )}

      {activeTab === 'documents' && (
        <div className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-sm">
          <h3 className="mb-4 text-base font-bold text-slate-900">Vehicle Documents ({vehicleDocs.length})</h3>
          {vehicleDocs.length === 0 ? (
            <p className="text-sm text-slate-500">No documents uploaded for this vehicle yet.</p>
          ) : (
            <ul className="divide-y divide-slate-100 text-sm">
              {vehicleDocs.map((doc: any) => (
                <li key={doc.id} className="flex items-center justify-between py-3">
                  <div>
                    <p className="font-semibold text-slate-900">{doc.type}</p>
                    <p className="text-xs text-slate-500">{doc.name}</p>
                  </div>
                  <StatusBadge status={doc.status} />
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {activeTab === 'assignments' && (
        <div className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-sm">
          <h3 className="mb-4 text-base font-bold text-slate-900">Assignments ({vehicleAssignments.length})</h3>
          {vehicleAssignments.length === 0 ? (
            <p className="text-sm text-slate-500">No assignments found for this vehicle.</p>
          ) : (
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 text-xs uppercase text-slate-500">
                <tr>
                  <th className="py-2.5">Driver</th>
                  <th className="py-2.5">Start Date</th>
                  <th className="py-2.5">End Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {vehicleAssignments.map((a: any) => (
                  <tr key={a.id}>
                    <td className="py-3 font-semibold text-slate-900">{a.driverId}</td>
                    <td className="py-3 text-slate-600">{a.start ? beDate(String(a.start).slice(0, 10)) : '—'}</td>
                    <td className="py-3 text-slate-600">{a.end ? beDate(String(a.end).slice(0, 10)) : 'Present'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      {activeTab === 'trips' && (
        <div className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-sm">
          <h3 className="mb-4 text-base font-bold text-slate-900">Trip History ({vehicleTrips.length})</h3>
          {vehicleTrips.length === 0 ? (
            <p className="text-sm text-slate-500">No trips recorded for this vehicle.</p>
          ) : (
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 text-xs uppercase text-slate-500">
                <tr>
                  <th className="py-2.5">Trip ID</th>
                  <th className="py-2.5">Route</th>
                  <th className="py-2.5">Date</th>
                  <th className="py-2.5">Amount</th>
                  <th className="py-2.5 text-right">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {vehicleTrips.map((t: any) => (
                  <tr key={t.id}>
                    <td className="py-3 font-semibold text-slate-900">{t.code ?? t.id}</td>
                    <td className="py-3 text-slate-700">{t.pickup} → {t.destination}</td>
                    <td className="py-3 text-slate-600">{t.tripDate ? beDate(String(t.tripDate).slice(0, 10)) : '—'}</td>
                    <td className="py-3 font-medium text-slate-900">{eur(Number(t.amount || 0))}</td>
                    <td className="py-3 text-right">
                      <Link to={`/operator/trips/${t.id}`} className="text-xs font-semibold text-[#133A28] hover:underline">
                        View →
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      {activeTab === 'activity' && (
        <div className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-sm">
          <h3 className="mb-4 text-base font-bold text-slate-900">Activity Log</h3>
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
    </div>
  );
}
