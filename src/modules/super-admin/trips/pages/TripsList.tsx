import { Link } from 'react-router-dom';
import { useData } from '../../../../store';
import { useAuth } from '../../../../store/authStore';
import { DataTable } from '../../../../components/data-table/DataTable';
import { beDate } from '../../../../utils/date';
import { eur } from '../../../../utils/currency';
export function TripsList() {
  const user = useAuth((s) => s.user);
  const d = useData();
  const rows = user?.role === 'SUPER_ADMIN' ? d.trips : d.trips.filter((t) => t.operatorId === user?.operatorId);
  return <DataTable title="Trips" rows={rows} columns={[
    { header: 'Trip ID', value: (t) => t.id, cell: (t) => <Link className="underline" to={`${user?.role === 'SUPER_ADMIN' ? '/admin' : '/operator'}/trips/${t.id}`}>{t.id}</Link> },
    { header: 'Date', value: (t) => t.date, cell: (t) => beDate(t.date) },
    { header: 'Driver', value: (t) => d.drivers.find((x) => x.id === t.driverId)?.name ?? '' },
    { header: 'Vehicle', value: (t) => d.vehicles.find((x) => x.id === t.vehicleId)?.plate ?? '' },
    { header: 'Pickup', value: (t) => t.pickup },
    { header: 'Destination', value: (t) => t.destination },
    { header: 'km', value: (t) => t.km },
    { header: 'Amount', value: (t) => t.amount, cell: (t) => eur(t.amount) },
    { header: 'Status', value: (t) => t.status.replace('_', ' ') },
  ]} />;
}
