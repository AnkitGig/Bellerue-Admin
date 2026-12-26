import { useUiText } from '../../i18n/useUiText';
import { useState } from 'react';
import { DataTable } from '../data-table/DataTable';
import { useData } from '../../store';
import { summarise } from '../../utils/revenue';
import { beDate } from '../../utils/date';
type Row = { id: string; cells: (string | number)[] };
export function ReportView({ types, operatorId }: { types: string[]; operatorId?: string }) {
  const tr = useUiText();
  const d = useData();
  const [type, setType] = useState(types[0]);
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const own = <T extends { operatorId: string }>(list: T[]) => (operatorId ? list.filter((x) => x.operatorId === operatorId) : list);
  const trips = own(d.trips).filter((t) => (!from || t.date >= from) && (!to || t.date <= to));
  const done = trips.filter((t) => t.status === 'COMPLETED');
  const stats = (match: (t: (typeof done)[number]) => boolean) => {
    const list = done.filter(match);
    return [list.length, list.reduce((s, t) => s + t.km, 0), list.reduce((s, t) => s + t.amount, 0), list.reduce((s, t) => s + t.driverEarning, 0)];
  };
  const totals = ['Completed trips', 'km', 'Gross EUR', 'Driver EUR'];
  const driverName = (id: string) => d.drivers.find((x) => x.id === id)?.name ?? id;
  const operatorName = (id: string) => d.operators.find((x) => x.id === id)?.name ?? id;
  let headers: string[];
  let rows: Row[];
  if (type === 'Trips') {
    headers = ['Date', 'Driver', 'Pickup', 'Destination', 'Amount EUR', 'Status'];
    rows = trips.map((t) => ({ id: t.id, cells: [beDate(t.date), driverName(t.driverId), t.pickup, t.destination, t.amount, t.status] }));
  } else if (type === 'Vehicles') {
    headers = ['Plate', 'Model', 'Status', ...totals];
    rows = own(d.vehicles).map((v) => ({ id: v.id, cells: [v.plate, v.model, v.status, ...stats((t) => t.vehicleId === v.id)] }));
  } else if (type === 'Drivers') {
    headers = ['Driver', ...totals];
    const ids = new Set(own(d.memberships).filter((m) => m.status === 'APPROVED').map((m) => m.driverId));
    rows = [...ids].map((id) => ({ id, cells: [driverName(id), ...stats((t) => t.driverId === id)] }));
  } else if (type === 'Operators') {
    headers = ['Operator', 'Status', ...totals];
    rows = d.operators.map((o) => ({ id: o.id, cells: [o.name, o.status, ...stats((t) => t.operatorId === o.id)] }));
  } else {
    headers = ['Operator', 'Completed trips', 'Gross EUR', 'Driver EUR', 'Platform fee EUR', 'Operator EUR'];
    rows = summarise(trips, (t) => t.operatorId).map((g) => ({ id: g.id, cells: [operatorName(g.id), g.trips, g.gross, g.driver, g.fee, g.operator] }));
  }
  return (
    <>
      <div className="mb-4 flex flex-wrap gap-3 text-sm">
        <label>{tr('Report')}<select className="input" value={type} onChange={(e) => setType(e.target.value)}>{types.map((t) => <option key={t} value={t}>{tr(t)}</option>)}</select></label>
        <label>{tr('From')}<input className="input" type="date" value={from} onChange={(e) => setFrom(e.target.value)} /></label>
        <label>{tr('To')}<input className="input" type="date" value={to} min={from} onChange={(e) => setTo(e.target.value)} /></label>
      </div>
      <DataTable key={type} title={`${tr('Report')}: ${tr(type)}`} rows={rows} columns={headers.map((header, i) => ({ header, value: (r: Row) => r.cells[i] }))} />
    </>
  );
}
