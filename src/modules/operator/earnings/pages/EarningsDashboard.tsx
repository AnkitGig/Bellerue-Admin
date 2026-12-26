import { useData } from '../../../../store';
import { useAuth } from '../../../../store/authStore';
import { RevenueTable } from '../../../../components/data-table/RevenueTable';
import { summarise } from '../../../../utils/revenue';
export function EarningsDashboard() {
  const id = useAuth((s) => s.user?.operatorId);
  const d = useData();
  const trips = d.trips.filter((t) => t.operatorId === id);
  return <>
    <RevenueTable title="Earnings by driver" label="Driver" rows={summarise(trips, (t) => d.drivers.find((x) => x.id === t.driverId)?.name ?? t.driverId)} />
    <RevenueTable title="Monthly earnings" label="Month" rows={summarise(trips, (t) => t.date.slice(0, 7))} />
    <RevenueTable title="Daily earnings" label="Date" rows={summarise(trips, (t) => t.date)} />
  </>;
}
