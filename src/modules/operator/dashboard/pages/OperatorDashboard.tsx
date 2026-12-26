import { useData } from '../../../../store';
import { useAuth } from '../../../../store/authStore';
import { Stats } from '../../../../components/common/Stats';
import { BarPanel } from '../../../../components/charts/BarPanel';
import { summarise } from '../../../../utils/revenue';
import { eur } from '../../../../utils/currency';
export function OperatorDashboard() {
  const id = useAuth((s) => s.user?.operatorId);
  const d = useData();
  const vehicles = d.vehicles.filter((v) => v.operatorId === id);
  const members = d.memberships.filter((m) => m.operatorId === id);
  const trips = d.trips.filter((t) => t.operatorId === id);
  const monthly = summarise(trips, (t) => t.date.slice(0, 7)).sort((x, y) => x.id.localeCompare(y.id));
  const byDriver = summarise(trips, (t) => d.drivers.find((x) => x.id === t.driverId)?.name ?? t.driverId);
  const byVehicle = summarise(trips, (t) => vehicles.find((v) => v.id === t.vehicleId)?.plate ?? t.vehicleId);
  return <><Stats items={[['Total vehicles', vehicles.length], ['Approved vehicles', vehicles.filter((v) => v.status === 'APPROVED').length], ['Active drivers', members.filter((m) => m.status === 'APPROVED').length], ['Pending requests', members.filter((m) => m.status === 'PENDING').length], ['Total trips', trips.length], ['Revenue', eur(trips.filter((t) => t.status === 'COMPLETED').reduce((s, t) => s + t.amount, 0))]]} />
    <div className="mt-4 grid gap-4 lg:grid-cols-2">
      <BarPanel title="Monthly earnings (EUR)" data={monthly} field="operator" />
      <BarPanel title="Driver performance (trips)" data={byDriver} field="trips" />
      <BarPanel title="Vehicle utilisation (trips)" data={byVehicle} field="trips" />
    </div></>;
}
