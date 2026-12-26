import { useUiText } from '../../../../i18n/useUiText';
import { Navigate, useParams } from 'react-router-dom';
import { useData } from '../../../../store';
import { useAuth } from '../../../../store/authStore';
import { useUi } from '../../../../store/uiStore';
import { beDate } from '../../../../utils/date';
import { eur } from '../../../../utils/currency';
export function TripDetails() {
  const tr = useUiText();
  const { id } = useParams();
  const user = useAuth((s) => s.user);
  const feeRate = useUi((s) => s.feeRate);
  const d = useData();
  const isAdmin = user?.role === 'SUPER_ADMIN';
  const t = d.trips.find((x) => x.id === id && (isAdmin || x.operatorId === user?.operatorId));
  if (!t) return <Navigate to={isAdmin ? '/admin/trips' : '/operator/trips'} replace />;
  const done = t.status === 'COMPLETED';
  const fee = done ? Math.round(t.amount * feeRate * 100) / 100 : 0;
  const info = [['Status', t.status.replace('_', ' ')], ['Date', beDate(t.date)], ['Operator', d.operators.find((o) => o.id === t.operatorId)?.name], ['Driver', d.drivers.find((x) => x.id === t.driverId)?.name], ['Vehicle', d.vehicles.find((v) => v.id === t.vehicleId)?.plate], ['Pickup', t.pickup], ['Destination', t.destination], ['Distance', `${t.km} km`], ['Trip amount', eur(t.amount)], ['Driver earnings', eur(done ? t.driverEarning : 0)], ['Platform fee', eur(fee)], ['Operator earnings', eur(done ? t.amount - t.driverEarning - fee : 0)]];
  return (
    <div className="max-w-3xl space-y-4">
      <h1 className="text-xl font-semibold text-navy">Trip {t.id}</h1>
      <dl className="grid gap-3 rounded-lg border bg-white p-4 text-sm sm:grid-cols-2">{info.map(([k, v]) => <div key={k}><dt className="text-slate-500">{tr(k as string)}</dt><dd>{v}</dd></div>)}</dl>
    </div>
  );
}
