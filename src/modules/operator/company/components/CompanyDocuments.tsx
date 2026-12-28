import { useRef, useState, type FormEvent } from 'react';
import { toast } from 'sonner';
import {
  CalendarIcon,
  ChevronDownIcon,
} from '../../../../components/common/Icons';
import { StatusBadge } from '../../../../components/common/StatusBadge';
import { DRIVER_DOCUMENT_TYPES, VEHICLE_DOCUMENT_TYPES } from '../../../../constants/app.constants';
import { useUiText } from '../../../../i18n/useUiText';
import { useData } from '../../../../store';
import { useUi } from '../../../../store/uiStore';
import type { Status } from '../../../../types/common.types';
import { beDate, today } from '../../../../utils/date';

export function CompanyDocuments({
  operatorId,
  vehicleId,
  driverId,
  canReview = false,
}: {
  operatorId: string;
  vehicleId?: string;
  driverId?: string;
  canReview?: boolean;
}) {
  const tr = useUiText();
  const add = useData((s) => s.addDocument);
  const documents = useData((s) => s.documents);
  const setStatus = useData((s) => s.setStatus);
  const companyTypes = useUi((s) => s.documentTypes);
  const types = driverId ? DRIVER_DOCUMENT_TYPES : vehicleId ? VEHICLE_DOCUMENT_TYPES : companyTypes;

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [type, setType] = useState(types[0]);
  const [expiry, setExpiry] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [error, setError] = useState('');
  const [previewId, setPreviewId] = useState<string | null>(null);

  const list = documents.filter(
    (d) => d.operatorId === operatorId && d.vehicleId === vehicleId && d.driverId === driverId
  );

  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (
      !selectedFile ||
      !['application/pdf', 'image/png', 'image/jpeg'].includes(selectedFile.type) ||
      selectedFile.size > 5_000_000
    ) {
      setError('Choose a PDF, PNG or JPG under 5 MB.');
      return;
    }
    // The file stays in browser memory only.
    add({
      id: crypto.randomUUID(),
      operatorId,
      vehicleId,
      driverId,
      type,
      name: selectedFile.name,
      mime: selectedFile.type,
      url: URL.createObjectURL(selectedFile),
      uploaded: today(),
      expiry,
      status: 'PENDING',
    });
    setError('');
    setExpiry('');
    setSelectedFile(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
    toast.success(`${type} uploaded`);
  };

  const review = (id: string, status: Status) => {
    if (status === 'APPROVED') {
      setStatus('documents', id, status);
      toast.success('Document approved');
      return;
    }
    const comment = window.prompt('Comment for the operator (required)')?.trim();
    if (comment) {
      setStatus('documents', id, status, comment);
      toast.success('Document status updated');
    }
  };

  return (
    <div className="grid gap-5 lg:grid-cols-12">
      {/* Upload Document Card */}
      <form
        onSubmit={submit}
        className="flex flex-col justify-between rounded-2xl border border-slate-200/90 bg-white p-5 shadow-sm lg:col-span-5"
      >
        <div>
          <h3 className="mb-4 text-base font-bold text-[#133A28]">{tr('Upload document')}</h3>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                {tr('Document type')}
              </label>
              <div className="relative">
                <select
                  value={type}
                  onChange={(e) => setType(e.target.value)}
                  className="h-10 w-full appearance-none rounded-xl border border-slate-200 bg-white pl-3 pr-8 text-xs font-medium text-slate-700 outline-none focus:border-[#133A28]"
                >
                  {types.map((t) => (
                    <option key={t} value={t}>
                      {tr(t)}
                    </option>
                  ))}
                </select>
                <ChevronDownIcon className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                {tr('Expiry date')}
              </label>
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
              <path
                d="M20 16.5a4 4 0 0 0-1-7.87A6 6 0 0 0 7.2 7.5a3.5 3.5 0 0 0-.7 6.93"
                strokeLinecap="round"
              />
            </svg>
            <span className="mt-2 text-sm font-semibold text-[#133A28]">Choose file</span>
            <span className="mt-0.5 text-xs text-slate-500">
              {selectedFile ? selectedFile.name : 'PDF, PNG or JPG (max 5 MB)'}
            </span>
            <input
              ref={fileInputRef}
              type="file"
              name="file"
              accept=".pdf,.png,.jpg,.jpeg"
              className="sr-only"
              onChange={(e) => {
                setSelectedFile(e.target.files?.[0] ?? null);
                setError('');
              }}
            />
          </label>

          {error && <p className="mt-2 text-xs font-medium text-rose-700">{error}</p>}
        </div>

        <button
          type="submit"
          className="mt-4 h-10 w-full rounded-xl bg-[#A6E234] text-xs font-bold text-[#133A28] shadow-xs transition hover:bg-[#97d428]"
        >
          {tr('Upload')}
        </button>
      </form>

      {/* Uploaded Documents List */}
      <div className="space-y-4 lg:col-span-7">
        {list.length === 0 ? (
          <div className="rounded-2xl border border-slate-200/90 bg-white p-8 text-center shadow-sm">
            <p className="text-sm text-slate-500">{tr('No documents uploaded yet.')}</p>
          </div>
        ) : (
          list.map((d) => (
            <div key={d.id} className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-sm">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-10 shrink-0 items-center justify-center rounded-xl border border-rose-200 bg-rose-50 text-[10px] font-bold text-rose-600">
                    {d.mime?.startsWith('image/') ? 'IMG' : 'PDF'}
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-slate-900">{tr(d.type)}</h4>
                    <p className="text-xs text-slate-500">{d.name}</p>
                  </div>
                </div>
                <StatusBadge status={d.status} />
              </div>

              <dl className="mt-4 grid grid-cols-2 gap-3 border-t border-slate-100 pt-3 text-xs">
                <div className="flex items-center gap-1.5 text-slate-600">
                  <CalendarIcon className="h-3.5 w-3.5 text-slate-400" />
                  <span>Uploaded:</span>
                  <strong className="text-slate-900">{beDate(d.uploaded)}</strong>
                </div>
                <div className="flex items-center gap-1.5 text-slate-600">
                  <CalendarIcon className="h-3.5 w-3.5 text-slate-400" />
                  <span>Expiry:</span>
                  <strong className="text-slate-900">{d.expiry ? beDate(d.expiry) : 'None'}</strong>
                </div>
              </dl>

              {d.reason && (
                <p className="mt-2.5 rounded-lg bg-rose-50 px-3 py-1.5 text-xs font-medium text-rose-700">
                  Admin comment: {d.reason}
                </p>
              )}

              <div className="mt-3 flex flex-wrap items-center gap-2">
                {d.url ? (
                  <>
                    <button
                      type="button"
                      onClick={() => setPreviewId(previewId === d.id ? null : d.id)}
                      className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                    >
                      {previewId === d.id ? 'Hide preview' : tr('Preview')}
                    </button>
                    <a
                      href={d.url}
                      download={d.name}
                      className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                    >
                      {tr('Download')}
                    </a>
                  </>
                ) : (
                  <div className="flex w-full items-center gap-2 rounded-xl bg-amber-50 px-3 py-2 text-xs font-medium text-amber-800">
                    <span>ⓘ</span>
                    <span>{tr('Sample record, no file attached.')}</span>
                  </div>
                )}

                {canReview && (
                  <>
                    <button
                      type="button"
                      onClick={() => review(d.id, 'APPROVED')}
                      className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-100"
                    >
                      {tr('Approve')}
                    </button>
                    <button
                      type="button"
                      onClick={() => review(d.id, 'REJECTED')}
                      className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                    >
                      {tr('Reject')}
                    </button>
                    <button
                      type="button"
                      onClick={() => review(d.id, 'REUPLOAD_REQUESTED')}
                      className="rounded-lg bg-[#A6E234] px-3 py-1.5 text-xs font-bold text-[#133A28] hover:bg-[#97d428]"
                    >
                      {tr('Request re-upload')}
                    </button>
                  </>
                )}
              </div>

              {previewId === d.id &&
                d.url &&
                (d.mime?.startsWith('image/') ? (
                  <img
                    className="mt-3 max-h-80 rounded-xl border border-slate-200 object-contain"
                    src={d.url}
                    alt={d.name}
                  />
                ) : (
                  <iframe
                    className="mt-3 h-80 w-full rounded-xl border border-slate-200"
                    src={d.url}
                    title={d.name}
                  />
                ))}
            </div>
          ))
        )}
      </div>
    </div>
  );
}
