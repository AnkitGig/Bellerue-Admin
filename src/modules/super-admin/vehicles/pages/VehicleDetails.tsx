import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import { paths } from '../../../../app/router/paths';
import {
  BuildingIcon,
  CalendarIcon,
  CarIcon,
  CheckCircleIcon,
  ClockIcon,
  FileTextIcon,
  MapPinIcon,
  UsersIcon,
} from '../../../../components/common/Icons';
import { StatusBadge } from '../../../../components/common/StatusBadge';
import type { Status } from '../../../../types/common.types';
import { eur } from '../../../../utils/currency';
import { beDate } from '../../../../utils/date';
import { api } from '../../../../services/api/axiosInstance';
import { endpoints } from '../../../../services/api/apiEndpoints';
import { vehicleService, type ApiVehicle } from '../services/vehicleService';

const API_ORIGIN = (import.meta.env.VITE_API_URL || 'http://localhost:5000/api/v1').replace(/\/api\/v1\/?$/, '');
const docHref = (url?: string | null) => {
  if (!url) return '';
  return /^https?:\/\//i.test(url) ? url : `${API_ORIGIN}${url.startsWith('/') ? '' : '/'}${url}`;
};

type VehicleTab = 'overview' | 'documents' | 'assignments' | 'trips' | 'activity';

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

export function VehicleDetails() {
  const { id } = useParams();
  const [activeTab, setActiveTab] = useState<VehicleTab>('overview');
  const [reasonModal, setReasonModal] = useState<{ status: Status; title: string; placeholder: string } | null>(null);
  const [reasonText, setReasonText] = useState('');
  const [v, setV] = useState<ApiVehicle | null>(null);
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
    vehicleService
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
          to={paths.admin.vehicles}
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
    ...vehicleAssignments.slice(0, 2).map((a) => ({
      time: a.start ? beDate(String(a.start).slice(0, 10)) : '—',
      text: `Assigned to driver ${a.driverId}`,
    })),
    ...vehicleDocs.slice(0, 2).map((d) => ({
      time: d.uploadedAt ? beDate(String(d.uploadedAt).slice(0, 10)) : '—',
      text: `${d.type} (${d.name}) uploaded — ${d.status}`,
    })),
    {
      time: '—',
      text: `Vehicle ${v.plate} registered by ${operator?.name ?? v.operatorId}`,
    },
  ];

  const openModal = (status: Status, title: string, placeholder: string) => {
    setReasonModal({ status, title, placeholder });
    setReasonText('');
  };

  const updateStatus = async (status: Status, reason?: string) => {
    try {
      const updated = await vehicleService.updateVehicleStatus(v.id, status, reason);
      setV((prev) => (prev ? { ...prev, status: updated.status, reason: updated.reason } : prev));
      toast.success(`Vehicle marked as ${status.replace('_', ' ')}`);
    } catch {
      toast.error('Failed to update vehicle status.');
    }
  };

  const submitReason = async () => {
    if (!reasonModal) return;
    const fallback =
      reasonModal.status === 'REJECTED'
        ? 'Vehicle did not pass verification.'
        : 'Additional or updated vehicle documents requested.';
    await updateStatus(reasonModal.status, reasonText.trim() || fallback);
    setReasonModal(null);
    setReasonText('');
  };

  const updateDocStatus = async (docId: string, status: Status, reason?: string) => {
    try {
      await api.patch(endpoints.admin.documentStatus(docId), { status, reason });
      setV((prev) =>
        prev
          ? {
              ...prev,
              documents: (prev.documents ?? []).map((d) =>
                d.id === docId ? { ...d, status, reason: reason ?? d.reason } : d
              ),
            }
          : prev
      );
      toast.success(`Document marked as ${status.replace('_', ' ')}`);
    } catch {
      toast.error('Failed to update document status.');
    }
  };

  const tabs: { key: VehicleTab; label: string; badge?: number; icon: JSX.Element }[] = [
    { key: 'overview', label: 'Overview', icon: <CarIcon className="h-3.5 w-3.5" /> },
    {
      key: 'documents',
      label: 'Documents',
      badge: vehicleDocs.length,
      icon: <FileTextIcon className="h-3.5 w-3.5" />,
    },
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
            <Link to={paths.admin.dashboard} className="hover:text-[#133A28]">
              Dashboard
            </Link>{' '}
            ›{' '}
            <Link to={paths.admin.vehicles} className="hover:text-[#133A28]">
              Vehicles
            </Link>{' '}
            › <span className="text-slate-700">Vehicle Details</span>
          </p>
          <div className="mt-1.5 flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">Vehicle Details</h1>
            <Link
              to={paths.admin.vehicles}
              className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-medium text-slate-600 shadow-xs transition hover:bg-slate-50"
            >
              ← Back to Vehicles
            </Link>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => void updateStatus('APPROVED')}
            className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-[#EEF7F1] px-3.5 py-2 text-xs font-semibold text-[#15803D] transition hover:bg-emerald-100"
          >
            ✓ Approve Vehicle
          </button>
          <button
            type="button"
            onClick={() =>
              openModal('REJECTED', `Reject Vehicle ${v.plate}`, 'Enter rejection reason...')
            }
            className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-[#FDF2F2] px-3.5 py-2 text-xs font-semibold text-[#E14D3D] transition hover:bg-rose-100"
          >
            ✕ Reject Vehicle
          </button>
          <button
            type="button"
            onClick={() =>
              openModal(
                'REUPLOAD_REQUESTED',
                `Request Documents for ${v.plate}`,
                'Specify which documents are needed...'
              )
            }
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-xs transition hover:bg-slate-50"
          >
            Request Documents
          </button>
        </div>
      </div>

      {/* Hero Vehicle Card */}
      <div className="grid gap-5 rounded-2xl border border-slate-200/90 bg-white p-5 shadow-sm lg:grid-cols-12 lg:items-center">
        {/* Image */}
        <div className="lg:col-span-3">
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

        {/* Plate & Specs */}
        <div className="space-y-2 lg:col-span-3">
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

        {/* Operator Summary */}
        <div className="border-slate-100 lg:col-span-3 lg:border-l lg:pl-5">
          <p className="mb-2 text-xs font-medium text-slate-500">Operator</p>
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-[#F3F8F5] text-sm font-bold text-[#133A28]">
              {initials(operator?.name ?? 'OP')}
            </div>
            <div>
              <p className="text-sm font-bold text-slate-900">{operator?.name ?? v.operatorId}</p>
              {operator && (
                <Link
                  to={`/admin/operators/${operator.id}`}
                  className="mt-0.5 inline-block text-xs font-semibold text-[#133A28] hover:underline"
                >
                  View Operator →
                </Link>
              )}
            </div>
          </div>
        </div>

        {/* Vehicle Status Box */}
        <div className="rounded-2xl border border-emerald-200/80 bg-[#EEF7F1] p-4 lg:col-span-3">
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

      {/* Navigation Tabs */}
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

      {/* Overview Tab */}
      {activeTab === 'overview' && (
        <div className="grid gap-5 lg:grid-cols-12">
          {/* Vehicle Information */}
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
              ].map(([label, val]) => (
                <div key={String(label)} className="flex items-center justify-between py-2.5">
                  <dt className="font-medium text-slate-500">{label}</dt>
                  <dd className="font-semibold text-slate-900">{val}</dd>
                </div>
              ))}
            </dl>
          </div>

          {/* Documents Summary */}
          <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-sm lg:col-span-7">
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
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-200 text-slate-500">
                  <tr>
                    <th className="py-2.5 font-semibold">Document Type</th>
                    <th className="py-2.5 font-semibold">File</th>
                    <th className="py-2.5 font-semibold">Upload Date</th>
                    <th className="py-2.5 font-semibold">Expiry Date</th>
                    <th className="py-2.5 font-semibold">Status</th>
                    <th className="py-2.5 text-right font-semibold">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {vehicleDocs.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-8 text-center text-slate-500">
                        No documents uploaded for this vehicle yet.
                      </td>
                    </tr>
                  ) : (
                    vehicleDocs.map((doc) => (
                      <tr key={doc.id}>
                        <td className="py-3 font-medium text-slate-800">{doc.type}</td>
                        <td className="py-3">
                          <button
                            type="button"
                            onClick={() => setActiveTab('documents')}
                            className="font-medium text-sky-700 hover:underline"
                          >
                            View File
                          </button>
                        </td>
                        <td className="py-3 text-slate-600">
                          {doc.uploadedAt ? beDate(String(doc.uploadedAt).slice(0, 10)) : '—'}
                        </td>
                        <td className="py-3 text-slate-600">
                          {doc.expiry ? beDate(String(doc.expiry).slice(0, 10)) : '-'}
                        </td>
                        <td className="py-3">
                          <StatusBadge status={doc.status} />
                        </td>
                        <td className="py-3 text-right">
                          {doc.url && (
                            <a
                              href={docHref(doc.url)}
                              download={doc.name}
                              target="_blank"
                              rel="noreferrer"
                              className="mr-2 font-medium text-slate-600 hover:text-[#133A28]"
                            >
                              ↓
                            </a>
                          )}
                          <button
                            type="button"
                            onClick={() => setActiveTab('documents')}
                            className="font-medium text-slate-600 hover:text-[#133A28]"
                          >
                            View
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Operator Information */}
          <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-sm lg:col-span-5">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900">
                <BuildingIcon className="h-4 w-4 text-[#133A28]" />
                Operator Information
              </h3>
              {operator && (
                <Link
                  to={`/admin/operators/${operator.id}`}
                  className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  View Operator →
                </Link>
              )}
            </div>
            <div className="flex items-center gap-4">
              <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-[#F3F8F5] text-base font-bold text-[#133A28]">
                {initials(operator?.name ?? 'OP')}
              </div>
              <div className="space-y-1 text-xs text-slate-600">
                <p className="text-sm font-bold text-slate-900">{operator?.name ?? v.operatorId}</p>
                {operator?.email && <p>{operator.email}</p>}
                {operator?.phone && <p>{operator.phone}</p>}
                <p>
                  {operator?.city ?? 'Brussels'}, {operator?.country || 'Belgium'}
                </p>
              </div>
            </div>
          </div>

          {/* Assignment History */}
          <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-sm lg:col-span-7">
            <div className="mb-4 flex items-center justify-between">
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
              <ul className="space-y-3">
                {vehicleAssignments.map((a, idx) => {
                  const isCurrent = idx === 0;
                  return (
                    <li key={a.id} className="flex items-center justify-between gap-3 text-xs">
                      <div className="flex items-start gap-3">
                        <span className="mt-1 h-2.5 w-2.5 shrink-0 rounded-full bg-[#15803D]" />
                        <div>
                          <p className="font-semibold text-slate-900">
                            {isCurrent ? 'Current Assignment' : 'Previous Assignment'}
                          </p>
                          <p className="text-slate-500">
                            Driver: {a.driverId} | {a.start ? beDate(String(a.start).slice(0, 10)) : '—'} –{' '}
                            {a.end ? beDate(String(a.end).slice(0, 10)) : 'Present'}
                          </p>
                        </div>
                      </div>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                          isCurrent ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {isCurrent ? 'Active' : 'Completed'}
                      </span>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>
      )}

      {activeTab === 'documents' && (
        <div className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-sm">
          <h3 className="mb-4 text-base font-bold text-slate-900">
            Vehicle Documents ({vehicleDocs.length})
          </h3>
          {vehicleDocs.length === 0 ? (
            <p className="text-sm text-slate-500">No documents uploaded for this vehicle yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-200 text-slate-500">
                  <tr>
                    <th className="py-2.5 font-semibold">Document Type</th>
                    <th className="py-2.5 font-semibold">File Name</th>
                    <th className="py-2.5 font-semibold">Uploaded</th>
                    <th className="py-2.5 font-semibold">Expiry</th>
                    <th className="py-2.5 font-semibold">Status</th>
                    <th className="py-2.5 text-right font-semibold">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {vehicleDocs.map((doc) => (
                    <tr key={doc.id}>
                      <td className="py-3 font-medium text-slate-900">{doc.type}</td>
                      <td className="py-3">
                        {doc.url ? (
                          <a
                            href={docHref(doc.url)}
                            target="_blank"
                            rel="noreferrer"
                            className="font-medium text-sky-700 hover:underline"
                          >
                            {doc.name}
                          </a>
                        ) : (
                          <span className="text-slate-600">{doc.name}</span>
                        )}
                      </td>
                      <td className="py-3 text-slate-600">
                        {doc.uploadedAt ? beDate(String(doc.uploadedAt).slice(0, 10)) : '—'}
                      </td>
                      <td className="py-3 text-slate-600">
                        {doc.expiry ? beDate(String(doc.expiry).slice(0, 10)) : '-'}
                      </td>
                      <td className="py-3">
                        <StatusBadge status={doc.status} />
                      </td>
                      <td className="py-3 text-right">
                        <div className="flex flex-wrap justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => void updateDocStatus(doc.id, 'APPROVED')}
                            className="rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700 hover:bg-emerald-100"
                          >
                            Approve
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              void updateDocStatus(doc.id, 'REUPLOAD_REQUESTED', 'Please upload a clearer copy.')
                            }
                            className="rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1 text-[11px] font-semibold text-amber-700 hover:bg-amber-100"
                          >
                            Re-upload
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              void updateDocStatus(doc.id, 'REJECTED', 'Document rejected during review.')
                            }
                            className="rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1 text-[11px] font-semibold text-rose-700 hover:bg-rose-100"
                          >
                            Reject
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {activeTab === 'assignments' && (
        <div className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-sm">
          <h3 className="mb-4 text-base font-bold text-slate-900">
            Assignments ({vehicleAssignments.length})
          </h3>
          {vehicleAssignments.length === 0 ? (
            <p className="text-sm text-slate-500">No assignments found for this vehicle.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-200 text-xs uppercase text-slate-500">
                  <tr>
                    <th className="py-2.5">Driver</th>
                    <th className="py-2.5">Start Date</th>
                    <th className="py-2.5">End Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {vehicleAssignments.map((a) => (
                    <tr key={a.id}>
                      <td className="py-3 font-semibold text-slate-900">{a.driverId}</td>
                      <td className="py-3 text-slate-600">
                        {a.start ? beDate(String(a.start).slice(0, 10)) : '—'}
                      </td>
                      <td className="py-3 text-slate-600">
                        {a.end ? beDate(String(a.end).slice(0, 10)) : 'Present'}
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
          <h3 className="mb-4 text-base font-bold text-slate-900">
            Trip History ({vehicleTrips.length})
          </h3>
          {vehicleTrips.length === 0 ? (
            <p className="text-sm text-slate-500">No trips recorded for this vehicle.</p>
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
                  {vehicleTrips.map((t) => (
                    <tr key={t.id}>
                      <td className="py-3 font-semibold text-slate-900">{t.code ?? t.id}</td>
                      <td className="py-3 text-slate-700">
                        {t.pickup} → {t.destination}
                      </td>
                      <td className="py-3 text-slate-600">
                        {t.tripDate ? beDate(String(t.tripDate).slice(0, 10)) : '—'}
                      </td>
                      <td className="py-3 font-medium text-slate-900">{eur(Number(t.amount || 0))}</td>
                      <td className="py-3 text-xs font-semibold text-slate-700">{t.status}</td>
                      <td className="py-3 text-right">
                        <Link
                          to={`/admin/trips/${t.id}`}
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

      {/* Reason Modal */}
      {reasonModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-5 shadow-xl">
            <h3 className="text-base font-bold text-slate-900">{reasonModal.title}</h3>
            <p className="mt-1 text-xs text-slate-500">
              Provide a note for the operator explaining this action.
            </p>
            <textarea
              rows={3}
              value={reasonText}
              onChange={(e) => setReasonText(e.target.value)}
              placeholder={reasonModal.placeholder}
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
