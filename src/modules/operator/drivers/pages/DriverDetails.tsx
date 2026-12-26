import { Navigate, useParams } from 'react-router-dom';
import { useData } from '../../../../store';
import { useAuth } from '../../../../store/authStore';
import { StatusBadge } from '../../../../components/common/StatusBadge';
import { beDate } from '../../../../utils/date';
import { eur } from '../../../../utils/currency';
import { OperatorDocuments } from '../../../super-admin/operators/components/OperatorDocuments';
import { DriverProfile } from '../components/DriverProfile';
export function DriverDetails() {
  const { id } = useParams();
  const user = useAuth((s) => s.user);
  const d = useData();
  const isAdmin = user?.role === 'SUPER_ADMIN';
  const driver = d.drivers.find((x) => x.id === id);
  // An operator only ever sees its own relationship with the driver.
  const links = d.memberships.filter((m) => m.driverId === id && (isAdmin || m.operatorId === user?.operatorId));
  if (!driver || (!isAdmin && !links.length)) return <Navigate to={isAdmin ? '/admin/drivers' : '/operator/drivers'} replace />;
  return (
    <div className="max-w-3xl space-y-3">
      <DriverProfile driver={driver} />
      {links.map((m) => {
        const trips = d.trips.filter((t) => t.driverId === id && t.operatorId === m.operatorId && t.status === 'COMPLETED');
        const history = d.assignments.filter((a) => a.driverId === id && a.operatorId === m.operatorId);
        return (
          <section key={m.id} className="rounded-lg border bg-white p-4 text-sm">
            <div className="flex justify-between"><strong>{d.operators.find((o) => o.id === m.operatorId)?.name}</strong><StatusBadge status={m.status} /></div>
            <p>Completed trips: {trips.length}. Earnings: {eur(trips.reduce((s, t) => s + t.driverEarning, 0))}.</p>
            {history.map((a) => <p key={a.id}>{d.vehicles.find((v) => v.id === a.vehicleId)?.plate}: {beDate(a.start)} to {beDate(a.end)}</p>)}
            <h2 className="my-2 font-semibold">Documents</h2>
            <OperatorDocuments operatorId={m.operatorId} driverId={driver.id} />
          </section>
        );
      })}
    </div>
  );
}
