import { useUiText } from '../../../../i18n/useUiText';
import { assignmentService } from '../services/assignmentService';
import { useState, type FormEvent } from 'react';
import { useData } from '../../../../store';
import { useAuth } from '../../../../store/authStore';
import { DataTable } from '../../../../components/data-table/DataTable';
import { beDate, today } from '../../../../utils/date';
export function VehicleAssignments() {
  const tr = useUiText();
  const operatorId = useAuth((s) => s.user?.operatorId) ?? '';
  const d = useData();
  const [form, setForm] = useState({ driverId: '', vehicleId: '', start: today(), end: '' });
  const [message, setMessage] = useState('');
  const approved = d.memberships.filter((m) => m.operatorId === operatorId && m.status === 'APPROVED');
  const name = (id: string) => d.drivers.find((x) => x.id === id)?.name ?? '';
  const plate = (id: string) => d.vehicles.find((x) => x.id === id)?.plate ?? '';
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    try { setMessage((await assignmentService.assign({ ...form, operatorId })).message); }
    catch (err) { setMessage(err instanceof Error ? err.message : 'Request failed'); }
  };
  return (
    <>
      <form onSubmit={submit} className="mb-6 grid max-w-3xl items-end gap-3 sm:grid-cols-2">
        <label className="text-sm">{tr('Driver')}<select className="input" required value={form.driverId} onChange={(e) => setForm({ ...form, driverId: e.target.value })}><option value="">{tr('Select driver')}</option>{approved.map((m) => <option key={m.id} value={m.driverId}>{name(m.driverId)}</option>)}</select></label>
        <label className="text-sm">{tr('Vehicle')}<select className="input" required value={form.vehicleId} onChange={(e) => setForm({ ...form, vehicleId: e.target.value })}><option value="">{tr('Select vehicle')}</option>{d.vehicles.filter((v) => v.operatorId === operatorId && v.status === 'APPROVED').map((v) => <option key={v.id} value={v.id}>{v.plate}</option>)}</select></label>
        <label className="text-sm">{tr('Start date')}<input className="input" type="date" required value={form.start} onChange={(e) => setForm({ ...form, start: e.target.value })} /></label>
        <label className="text-sm">{tr('End date (optional)')}<input className="input" type="date" min={form.start} value={form.end} onChange={(e) => setForm({ ...form, end: e.target.value })} /></label>
        <button className="btn">{tr('Assign vehicle')}</button>
        <p role="status" className="text-sm">{message}</p>
      </form>
      <DataTable title="Assignment history" rows={d.assignments.filter((a) => a.operatorId === operatorId)} columns={[
        { header: 'Driver', value: (a) => name(a.driverId) },
        { header: 'Vehicle', value: (a) => plate(a.vehicleId) },
        { header: 'Start', value: (a) => a.start, cell: (a) => beDate(a.start) },
        { header: 'End', value: (a) => a.end, cell: (a) => beDate(a.end) },
        { header: 'Action', value: () => '', cell: (a) => (a.start <= today() && (!a.end || a.end > today()) ? <button className="btn" onClick={() => void assignmentService.end(a.id)}>{tr('End today')}</button> : null) },
      ]} />
    </>
  );
}
