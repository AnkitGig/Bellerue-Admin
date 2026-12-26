import { useData } from '../../../../store';
import { RevenueTable } from '../../../../components/data-table/RevenueTable';
import { summarise } from '../../../../utils/revenue';
export function RevenueDashboard() {
  const { trips, operators } = useData();
  return <>
    <RevenueTable title="Revenue by operator" label="Operator" rows={summarise(trips, (t) => operators.find((o) => o.id === t.operatorId)?.name ?? t.operatorId)} />
    <RevenueTable title="Monthly revenue" label="Month" rows={summarise(trips, (t) => t.date.slice(0, 7))} />
  </>;
}
