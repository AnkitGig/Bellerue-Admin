import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import { paths } from '../../../../app/router/paths';
import {
  CalendarIcon,
  ChevronDownIcon,
  FileTextIcon,
  MapPinIcon,
} from '../../../../components/common/Icons';
import { StatusBadge } from '../../../../components/common/StatusBadge';
import { DRIVER_DOCUMENT_TYPES } from '../../../../constants/app.constants';
import { api } from '../../../../services/api/axiosInstance';
import type { Status } from '../../../../types/common.types';
import { beDate, today } from '../../../../utils/date';
import { operatorApi, type ApiMembership } from '../../services/operatorApi';

interface DriverDoc {
  id: string;
  type: string;
  name: string;
  mime?: string | null;
  url?: string | null;
  uploadedAt: string;
  expiry?: string | null;
  status: Status;
  reason?: string | null;
}

const API_ORIGIN = (import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api/v1').replace(/\/api\/v1\/?$/, '');

function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? '')
    .join('');
}

export function RequestDetails() {
  const { id } = useParams();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [membership, setMembership] = useState<ApiMembership | null>(null);
  const [driverAddress, setDriverAddress] = useState<string | null>(null);
  const [driverDocs, setDriverDocs] = useState<DriverDoc[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  const [docType, setDocType] = useState(DRIVER_DOCUMENT_TYPES[0]);
  const [expiry, setExpiry] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploadError, setUploadError] = useState('');
  const [uploading, setUploading] = useState(false);
  const [previewDocId, setPreviewDocId] = useState<string | null>(null);

  const [reasonModal, setReasonModal] = useState<{
    kind: 'membership' | 'document';
    targetId: string;
    status: Status;
    title: string;
  } | null>(null);
  const [reasonText, setReasonText] = useState('');

  const fetchRequest = async () => {
    if (!id) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setLoadError('');
    try {
      const listRes = await operatorApi.getDriverRequests({ page: 1, limit: 100 });
      const found = listRes.data.find((x) => x.id === id);
      if (!found) {
        setLoadError('Driver request not found.');
        setMembership(null);
        return;
      }
      setMembership(found);

      const drvRes = await api.get<{
        success: boolean;
        data: { address?: string | null; documents?: DriverDoc[] };
      }>(`/operator/drivers/${found.driverId}`);
      setDriverAddress(drvRes.data.data.address ?? null);
      setDriverDocs(drvRes.data.data.documents ?? []);
    } catch {
      setLoadError('Failed to load driver request details.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void fetchRequest();
  }, [id]);

  if (loading) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
        Loading request details...
      </div>
    );
  }

  if (loadError || !membership) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center">
        <p className="text-sm font-medium text-rose-600">{loadError || 'Driver request not found.'}</p>
        <Link
          to={paths.operator.requests}
          className="mt-4 inline-flex items-center rounded-xl bg-[#133A28] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0f2f20]"
        >
          ← Back to Driver requests
        </Link>
      </div>
    );
  }

  const m = membership;
  const driver = {
    id: m.driverId,
    name: m.driver.user.name,
    email: m.driver.user.email,
    phone: m.driver.user.phone || '—',
    address: driverAddress || 'Belgium',
    licenceExpiry: m.driver.licenceExpiry || 'Not provided',
  };

  const mark = async (status: Status, reason?: string) => {
    try {
      await operatorApi.updateDriverRequestStatus(m.id, status, reason);
      setMembership((prev) => (prev ? { ...prev, status, reason } : prev));
      toast.success(`Request updated to ${status.replace('_', ' ')}`);
    } catch {
      toast.error('Failed to update request status.');
    }
  };

  const handleUpload = async (e: FormEvent) => {
    e.preventDefault();
    if (
      !selectedFile ||
      !['application/pdf', 'image/png', 'image/jpeg'].includes(selectedFile.type) ||
      selectedFile.size > 10_000_000
    ) {
      setUploadError('Choose a PDF, PNG or JPG under 10 MB.');
      return;
    }
    const fd = new FormData();
    fd.append('file', selectedFile);
    fd.append('type', docType);
    fd.append('driverId', driver.id);
    if (expiry) fd.append('expiry', expiry);

    setUploading(true);
    try {
      await operatorApi.uploadDocument(fd);
      setUploadError('');
      setExpiry('');
      setSelectedFile(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
      toast.success(`${docType} uploaded`);
      void fetchRequest();
    } catch {
      toast.error('Failed to upload document.');
    } finally {
      setUploading(false);
    }
  };

  const submitReason = async () => {
    if (!reasonModal) return;
    const note = reasonText.trim() || 'Please review and update as requested.';
    if (reasonModal.kind === 'membership') {
      await mark(reasonModal.status, note);
    } else {
      try {
        await operatorApi.updateDocumentStatus(reasonModal.targetId, reasonModal.status, note);
        toast.success('Document status updated');
        void fetchRequest();
      } catch {
        toast.error('Failed to update document status.');
      }
    }
    setReasonModal(null);
    setReasonText('');
  };

  return (
    <div className="space-y-5">
      {/* Breadcrumb & Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-medium text-slate-500">
            <Link to={paths.operator.dashboard} className="text-[#15803D] hover:underline">
              Overview
            </Link>{' '}
            /{' '}
            <Link to={paths.operator.requests} className="hover:text-[#133A28]">
              Driver requests
            </Link>{' '}
            / <span className="text-slate-600">{driver.name}</span>
          </p>
          <div className="mt-1.5 flex items-center gap-2.5">
            <Link
              to={paths.operator.requests}
              aria-label="Back to driver requests"
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
            >
              ←
            </Link>
            <h1 className="text-2xl font-bold tracking-tight text-[#133A28]">Request details</h1>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {m.status === 'PENDING' && (
            <button
              type="button"
              onClick={() => void mark('UNDER_REVIEW')}
              className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 shadow-xs hover:bg-slate-50"
            >
              Start review
            </button>
          )}
          {m.status === 'APPROVED' ? (
            <button
              type="button"
              onClick={() =>
                setReasonModal({
                  kind: 'membership',
                  targetId: m.id,
                  status: 'SUSPENDED',
                  title: `Suspend ${driver.name}`,
                })
              }
              className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 shadow-xs hover:bg-slate-50"
            >
              Suspend
            </button>
          ) : (
            <>
              <button
                type="button"
                onClick={() => void mark('APPROVED')}
                className="rounded-xl bg-[#A6E234] px-4 py-2 text-xs font-bold text-[#133A28] shadow-xs hover:bg-[#97d428]"
              >
                Approve
              </button>
              <button
                type="button"
                onClick={() =>
                  setReasonModal({
                    kind: 'membership',
                    targetId: m.id,
                    status: 'REJECTED',
                    title: `Reject ${driver.name}`,
                  })
                }
                className="rounded-xl border border-rose-200 bg-white px-4 py-2 text-xs font-semibold text-rose-700 shadow-xs hover:bg-rose-50"
              >
                Reject
              </button>
            </>
          )}
        </div>
      </div>

      {/* Hero Driver Card */}
      <div className="grid gap-6 rounded-2xl border border-slate-200/90 bg-white p-6 shadow-sm lg:grid-cols-12 lg:items-center">
        <div className="flex items-center gap-4 lg:col-span-6">
          <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-full bg-[#E3F1E8] text-xl font-bold text-[#133A28]">
            {initials(driver.name)}
          </div>
          <div>
            <h2 className="text-xl font-bold text-[#133A28]">{driver.name}</h2>
            <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-slate-600">
              <StatusBadge status={m.status} />
              {m.appliedAt && (
                <>
                  <span className="h-4 w-px bg-slate-200" />
                  <span>Applied {beDate(m.appliedAt.slice(0, 10))}</span>
                </>
              )}
            </div>
          </div>
        </div>

        <div className="grid gap-2.5 border-t border-slate-100 pt-4 text-xs text-slate-700 lg:col-span-6 lg:border-l lg:border-t-0 lg:pl-6 lg:pt-0">
          <p className="flex items-center gap-2.5">
            <span className="text-slate-400">✉</span>
            <span>{driver.email}</span>
          </p>
          <p className="flex items-center gap-2.5">
            <span className="text-slate-400">☎</span>
            <span>{driver.phone}</span>
          </p>
          <p className="flex items-center gap-2.5">
            <MapPinIcon className="h-4 w-4 text-slate-400" />
            <span>{driver.address}</span>
          </p>
          <p className="flex items-center gap-2.5">
            <FileTextIcon className="h-4 w-4 text-slate-400" />
            <span>Licence expiry: {driver.licenceExpiry}</span>
          </p>
        </div>
      </div>

      {m.reason && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs font-medium text-amber-800">
          Note: {m.reason}
        </div>
      )}

      {/* Driver Documents Section */}
      <div>
        <h2 className="mb-3 text-xl font-bold text-[#133A28]">Driver documents</h2>

        <div className="grid gap-5 lg:grid-cols-12">
          {/* Upload Document Card */}
          <form
            onSubmit={(e) => void handleUpload(e)}
            className="flex flex-col justify-between rounded-2xl border border-slate-200/90 bg-white p-5 shadow-sm lg:col-span-6"
          >
            <div>
              <h3 className="mb-4 text-base font-bold text-[#133A28]">Upload document</h3>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-700">Document type</label>
                  <div className="relative">
                    <select
                      value={docType}
                      onChange={(e) => setDocType(e.target.value)}
                      className="h-10 w-full appearance-none rounded-xl border border-slate-200 bg-white pl-3 pr-8 text-xs font-medium text-slate-700 outline-none focus:border-[#133A28]"
                    >
                      {DRIVER_DOCUMENT_TYPES.map((t) => (
                        <option key={t} value={t}>
                          {t}
                        </option>
                      ))}
                    </select>
                    <ChevronDownIcon className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                  </div>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-700">Expiry date</label>
                  <input
                    type="date"
                    min={today()}
                    value={expiry}
                    onChange={(e) => setExpiry(e.target.value)}
                    className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-xs text-slate-700 outline-none focus:border-[#133A28]"
                  />
                </div>
              </div>

              <label className="mt-4 flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-200 bg-slate-50/50 px-4 py-7 text-center transition hover:border-[#133A28]">
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.6"
                  className="h-8 w-8 text-[#133A28]"
                  aria-hidden="true"
                >
                  <path d="M12 16V8m0 0-3 3m3-3 3 3" strokeLinecap="round" strokeLinejoin="round" />
                  <path d="M20 16.5a4 4 0 0 0-1-7.87A6 6 0 0 0 7.2 7.5a3.5 3.5 0 0 0-.7 6.93" strokeLinecap="round" />
                </svg>
                <span className="mt-2 text-sm font-semibold text-[#133A28]">Choose file</span>
                <span className="mt-0.5 text-xs text-slate-500">
                  {selectedFile ? selectedFile.name : 'No file chosen'}
                </span>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".pdf,.png,.jpg,.jpeg"
                  className="sr-only"
                  onChange={(e) => {
                    setSelectedFile(e.target.files?.[0] ?? null);
                    setUploadError('');
                  }}
                />
              </label>

              {uploadError && <p className="mt-2 text-xs font-medium text-rose-700">{uploadError}</p>}
            </div>

            <button
              type="submit"
              disabled={uploading}
              className="mt-4 h-11 w-full rounded-xl bg-[#A6E234] text-sm font-bold text-[#133A28] shadow-xs transition hover:bg-[#97d428] disabled:opacity-60"
            >
              {uploading ? 'Uploading...' : 'Upload'}
            </button>
          </form>

          {/* Document Review Cards */}
          <div className="space-y-4 lg:col-span-6">
            {driverDocs.length === 0 ? (
              <div className="rounded-2xl border border-slate-200/90 bg-white p-6 text-center shadow-sm">
                <h3 className="text-base font-bold text-[#133A28]">Document review</h3>
                <p className="mt-3 text-xs text-slate-500">No documents uploaded for this driver yet.</p>
              </div>
            ) : (
              driverDocs.map((doc) => {
                const fileUrl = doc.url ? `${API_ORIGIN}${doc.url}` : null;
                return (
                  <div
                    key={doc.id}
                    className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-sm"
                  >
                    <div className="flex items-center justify-between">
                      <h3 className="text-base font-bold text-[#133A28]">Document review</h3>
                      <StatusBadge status={doc.status} />
                    </div>

                    <div className="mt-4 flex items-center gap-3">
                      <div className="flex h-12 w-11 shrink-0 items-center justify-center rounded-xl border border-rose-200 bg-rose-50 text-[11px] font-bold text-rose-600">
                        {doc.mime?.startsWith('image/') ? 'IMG' : 'PDF'}
                      </div>
                      <div>
                        <p className="text-sm font-bold text-slate-900">{doc.type}</p>
                        <p className="text-xs text-slate-500">{doc.name}</p>
                      </div>
                    </div>

                    <dl className="mt-4 divide-y divide-slate-100 text-xs">
                      <div className="flex items-center justify-between py-2.5">
                        <dt className="flex items-center gap-2 font-medium text-slate-600">
                          <CalendarIcon className="h-3.5 w-3.5 text-slate-400" />
                          Uploaded
                        </dt>
                        <dd className="font-semibold text-slate-900">
                          {beDate(doc.uploadedAt.slice(0, 10))}
                        </dd>
                      </div>
                      <div className="flex items-center justify-between py-2.5">
                        <dt className="flex items-center gap-2 font-medium text-slate-600">
                          <CalendarIcon className="h-3.5 w-3.5 text-slate-400" />
                          Expires
                        </dt>
                        <dd className="font-semibold text-slate-900">
                          {doc.expiry ? beDate(doc.expiry) : '—'}
                        </dd>
                      </div>
                    </dl>

                    {fileUrl && (
                      <div className="mt-3 flex gap-2">
                        <button
                          type="button"
                          onClick={() => setPreviewDocId(previewDocId === doc.id ? null : doc.id)}
                          className="rounded-lg border border-slate-200 px-3 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                        >
                          {previewDocId === doc.id ? 'Hide preview' : 'Preview'}
                        </button>
                        <a
                          href={fileUrl}
                          download={doc.name}
                          target="_blank"
                          rel="noreferrer"
                          className="rounded-lg border border-slate-200 px-3 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                        >
                          Download
                        </a>
                      </div>
                    )}

                    {doc.reason && (
                      <p className="mt-2 text-xs font-medium text-rose-700">Comment: {doc.reason}</p>
                    )}

                    {previewDocId === doc.id && fileUrl && (
                      doc.mime?.startsWith('image/') ? (
                        <img src={fileUrl} alt={doc.name} className="mt-3 max-h-72 rounded-xl border border-slate-200 object-contain" />
                      ) : (
                        <iframe src={fileUrl} title={doc.name} className="mt-3 h-72 w-full rounded-xl border border-slate-200" />
                      )
                    )}

                    <div className="mt-4 grid grid-cols-3 gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          operatorApi
                            .updateDocumentStatus(doc.id, 'APPROVED')
                            .then(() => {
                              toast.success('Document approved');
                              void fetchRequest();
                            })
                            .catch(() => toast.error('Failed to approve document.'));
                        }}
                        className="h-9 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-800 hover:bg-slate-50"
                      >
                        Approve
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setReasonModal({
                            kind: 'document',
                            targetId: doc.id,
                            status: 'REJECTED',
                            title: `Reject ${doc.type}`,
                          })
                        }
                        className="h-9 rounded-xl border border-rose-200 bg-white text-xs font-semibold text-rose-700 hover:bg-rose-50"
                      >
                        Reject
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setReasonModal({
                            kind: 'document',
                            targetId: doc.id,
                            status: 'REUPLOAD_REQUESTED',
                            title: `Request re-upload: ${doc.type}`,
                          })
                        }
                        className="h-9 rounded-xl bg-[#A6E234] text-xs font-bold text-[#133A28] hover:bg-[#97d428]"
                      >
                        Request re-upload
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>

      {/* Reason Modal */}
      {reasonModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-5 shadow-xl">
            <h3 className="text-base font-bold text-slate-900">{reasonModal.title}</h3>
            <p className="mt-1 text-xs text-slate-500">Provide a comment for the driver.</p>
            <textarea
              rows={3}
              value={reasonText}
              onChange={(e) => setReasonText(e.target.value)}
              placeholder="Enter reason or requested updates..."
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
                onClick={() => void submitReason()}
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
