import { useUiText } from '../../../../i18n/useUiText';
import { vehicleService } from '../services/vehicleService';
import { Navigate, useParams } from 'react-router-dom';
import { useData } from '../../../../store';
import { StatusBadge } from '../../../../components/common/StatusBadge';
import { ReviewActions } from '../../../../components/common/ReviewActions';
import { OperatorDocuments } from '../../operators/components/OperatorDocuments';
export function VehicleDetails() {
  const tr = useUiText();
  const { id } = useParams();
  const { vehicles, operators } = useData();
  const v = vehicles.find((x) => x.id === id);
  if (!v) return <Navigate to="/admin/vehicles" replace />;
  const info = [['Operator', operators.find((o) => o.id === v.operatorId)?.name], ['Model', v.model], ['Year', v.year], ['Vehicle type', v.vehicleType], ['Fuel', v.fuel], ['Colour', v.colour], ['Passenger seats', v.seats], ['Insurance company', v.insurer], ['Policy number', v.policyNo], ['Rejection reason', v.reason]];
  return (
    <div className="max-w-3xl space-y-4">
      <h1 className="flex items-center gap-3 text-xl font-semibold text-navy">{v.plate}<StatusBadge status={v.status} /></h1>
      {v.image && <img src={v.image} alt={v.plate} className="h-40 rounded border object-contain" />}
      <ReviewActions status={v.status} onChange={(s, r) => vehicleService.setStatus(v.id, s, r)} />
      <dl className="grid gap-3 rounded-lg border bg-white p-4 text-sm sm:grid-cols-2">{info.map(([k, value]) => <div key={k}><dt className="text-slate-500">{tr(k as string)}</dt><dd>{value || tr('Not provided')}</dd></div>)}</dl>
      <h2 className="font-semibold">{tr('Vehicle documents')}</h2>
      <OperatorDocuments operatorId={v.operatorId} vehicleId={v.id} canReview />
    </div>
  );
}
