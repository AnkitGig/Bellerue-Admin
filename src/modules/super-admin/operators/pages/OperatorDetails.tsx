import { useUiText } from '../../../../i18n/useUiText';
import { Link } from 'react-router-dom';
import { operatorService } from '../services/operatorService';
import { Navigate, useParams } from 'react-router-dom';
import { useData } from '../../../../store';
import { StatusBadge } from '../../../../components/common/StatusBadge';
import { ReviewActions } from '../../../../components/common/ReviewActions';
import { OperatorDocuments } from '../components/OperatorDocuments';
export function OperatorDetails() {
  const tr = useUiText();
  const { id } = useParams();
  const { operators } = useData();
  const o = operators.find((x) => x.id === id);
  if (!o) return <Navigate to="/admin/operators" replace />;
  const info = [['Contact', o.contact], ['Email', o.email], ['Phone', o.phone], ['VAT', o.vat], ['Registration no.', o.regNo], ['Address', o.address], ['Postal code', o.postalCode], ['City', o.city], ['Country', o.country], ['Website', o.website], ['Description', o.description]];
  return (
    <div className="space-y-4">
      <h1 className="flex items-center gap-3 text-xl font-semibold text-navy">{o.name}<StatusBadge status={o.status} /></h1>
      <ReviewActions status={o.status} onChange={(s, r) => operatorService.setStatus(o.id, s, r)} />
      <dl className="grid gap-3 rounded-lg border bg-white p-4 text-sm sm:grid-cols-2">{info.map(([k, v]) => <div key={k}><dt className="text-slate-500">{tr(k as string)}</dt><dd>{v || tr('Not provided')}</dd></div>)}</dl>
      <Link className="btn inline-block" to={`/admin/revenue/${o.id}`}>{tr('View revenue')}</Link>
      <h2 className="font-semibold">{tr('Documents')}</h2>
      <OperatorDocuments operatorId={o.id} canReview />
    </div>
  );
}
