import { Link } from 'react-router-dom';
import { useData } from '../../../../store';
import { DataTable } from '../../../../components/data-table/DataTable';
import { eur } from '../../../../utils/currency';
export function DriversList() {
  const d = useData();
  const done = (id: string) => d.trips.filter((t) => t.driverId === id && t.status === 'COMPLETED');
  const total = (id: string) => done(id).reduce((s, t) => s + t.driverEarning, 0);
  return <DataTable title="Drivers" rows={d.drivers} columns={[
    { header: 'Name', value: (x) => x.name, cell: (x) => <Link className="underline" to={`/admin/drivers/${x.id}`}>{x.name}</Link> },
    { header: 'Email', value: (x) => x.email },
    { header: 'Phone', value: (x) => x.phone },
    { header: 'Licence expiry', value: (x) => x.licenceExpiry },
    { header: 'Operators', value: (x) => d.memberships.filter((m) => m.driverId === x.id).map((m) => `${d.operators.find((o) => o.id === m.operatorId)?.name} (${m.status})`).join(', ') },
    { header: 'Completed trips', value: (x) => done(x.id).length },
    { header: 'Earnings', value: (x) => total(x.id), cell: (x) => eur(total(x.id)) },
  ]} />;
}
