import { Navigate, useParams } from 'react-router-dom';
import { useData } from '../../../../store';
import { RevenueTable } from '../../../../components/data-table/RevenueTable';
import { summarise } from '../../../../utils/revenue';
export function OperatorRevenue() {
  const { id } = useParams();
  const { operators, trips, drivers } = useData();
  const operator = operators.find((o) => o.id === id);
  if (!operator) return <Navigate to="/admin/revenue" replace />;
  const own = trips.filter((t) => t.operatorId === id);
  return <>
    <h1 className="mb-4 text-xl font-semibold text-navy">{operator.name}</h1>
    <RevenueTable title="Monthly revenue" label="Month" rows={summarise(own, (t) => t.date.slice(0, 7))} />
    <RevenueTable title="Revenue by driver" label="Driver" rows={summarise(own, (t) => drivers.find((d) => d.id === t.driverId)?.name ?? t.driverId)} />
  </>;
}
