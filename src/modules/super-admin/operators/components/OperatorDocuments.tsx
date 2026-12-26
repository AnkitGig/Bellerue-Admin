import { useUiText } from '../../../../i18n/useUiText';
import { useState } from 'react';
import { useData } from '../../../../store';
import { StatusBadge } from '../../../../components/common/StatusBadge';
import { beDate } from '../../../../utils/date';
import type { Status } from '../../../../types/common.types';
export function OperatorDocuments({ operatorId, vehicleId, driverId, canReview = false }: { operatorId: string; vehicleId?: string; driverId?: string; canReview?: boolean }) {
  const tr = useUiText();
  const { documents, setStatus } = useData();
  const [open, setOpen] = useState('');
  const list = documents.filter((d) => d.operatorId === operatorId && d.vehicleId === vehicleId && d.driverId === driverId);
  const review = (id: string, status: Status) => {
    if (status === 'APPROVED') return setStatus('documents', id, status);
    const comment = window.prompt('Comment for the operator (required)')?.trim();
    if (comment) setStatus('documents', id, status, comment);
  };
  if (!list.length) return <p className="text-sm text-slate-500">{tr('No documents uploaded yet.')}</p>;
  return (
    <ul className="space-y-3">{list.map((d) => (
      <li key={d.id} className="rounded-lg border bg-white p-4 text-sm">
        <div className="flex justify-between gap-2"><strong>{tr(d.type)}</strong><StatusBadge status={d.status} /></div>
        <p>{d.name}. Uploaded {beDate(d.uploaded)}. Expiry: {d.expiry ? beDate(d.expiry) : 'none'}.</p>
        {d.reason && <p className="text-red-700">Admin comment: {d.reason}</p>}
        <div className="mt-2 flex flex-wrap gap-2">
          {d.url ? <><button className="btn" onClick={() => setOpen(open === d.id ? '' : d.id)}>{tr('Preview')}</button><a className="btn" href={d.url} download={d.name}>{tr('Download')}</a></> : <span className="text-slate-500">{tr('Sample record, no file attached.')}</span>}
          {canReview && <><button className="btn" onClick={() => review(d.id, 'APPROVED')}>{tr('Approve')}</button><button className="btn" onClick={() => review(d.id, 'REJECTED')}>{tr('Reject')}</button><button className="btn" onClick={() => review(d.id, 'REUPLOAD_REQUESTED')}>{tr('Request re-upload')}</button></>}
        </div>
        {open === d.id && (d.mime?.startsWith('image/') ? <img className="mt-3 max-h-96" src={d.url} alt={d.name} /> : <iframe className="mt-3 h-96 w-full" src={d.url} title={d.name} />)}
      </li>
    ))}</ul>
  );
}
