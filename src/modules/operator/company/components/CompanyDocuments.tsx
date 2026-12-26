import { useUiText } from '../../../../i18n/useUiText';
import { useState, type FormEvent } from 'react';
import { useData } from '../../../../store';
import { useUi } from '../../../../store/uiStore';
import { DRIVER_DOCUMENT_TYPES, VEHICLE_DOCUMENT_TYPES } from '../../../../constants/app.constants';
import { today } from '../../../../utils/date';
import { OperatorDocuments } from '../../../super-admin/operators/components/OperatorDocuments';
export function CompanyDocuments({ operatorId, vehicleId, driverId, canReview }: { operatorId: string; vehicleId?: string; driverId?: string; canReview?: boolean }) {
  const tr = useUiText();
  const add = useData((s) => s.addDocument);
  const companyTypes = useUi((s) => s.documentTypes);
  const types = driverId ? DRIVER_DOCUMENT_TYPES : vehicleId ? VEHICLE_DOCUMENT_TYPES : companyTypes;
  const [type, setType] = useState(types[0]);
  const [expiry, setExpiry] = useState('');
  const [error, setError] = useState('');
  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const file = (form.elements.namedItem('file') as HTMLInputElement).files?.[0];
    if (!file || !['application/pdf', 'image/png', 'image/jpeg'].includes(file.type) || file.size > 5_000_000) return setError('Choose a PDF, PNG or JPG under 5 MB.');
    // The file stays in browser memory only.
    add({ id: crypto.randomUUID(), operatorId, vehicleId, driverId, type, name: file.name, mime: file.type, url: URL.createObjectURL(file), uploaded: today(), expiry, status: 'PENDING' });
    setError(''); setExpiry(''); form.reset();
  };
  return (
    <div className="space-y-3">
      <form onSubmit={submit} className="flex flex-wrap items-end gap-3 text-sm">
        <label>{tr('Document type')}<select className="input" value={type} onChange={(e) => setType(e.target.value)}>{types.map((t) => <option key={t} value={t}>{tr(t)}</option>)}</select></label>
        <label>{tr('Expiry date')}<input className="input" type="date" min={today()} value={expiry} onChange={(e) => setExpiry(e.target.value)} /></label>
        <label>{tr('File')}<input className="input" type="file" name="file" accept=".pdf,.png,.jpg,.jpeg" required /></label>
        <button className="btn">{tr('Upload')}</button>
      </form>
      <p className="text-sm text-red-700">{error}</p>
      <OperatorDocuments operatorId={operatorId} vehicleId={vehicleId} driverId={driverId} canReview={canReview} />
    </div>
  );
}
