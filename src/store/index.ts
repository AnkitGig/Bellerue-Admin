import { create } from 'zustand';
import { operators } from '../mock-data/operators';
import { vehicles } from '../mock-data/vehicles';
import { drivers, memberships } from '../mock-data/drivers';
import { trips } from '../mock-data/trips';
import { assignments } from '../mock-data/assignments';
import { documents } from '../mock-data/documents';
import { useNotifications } from './notificationStore';
import { today } from '../utils/date';
import type { Assignment, CompanyDocument, Operator, Status, Vehicle } from '../types/common.types';

type Key = 'operators' | 'vehicles' | 'memberships' | 'documents';
const initial = { operators, vehicles, drivers, memberships, trips, assignments, documents };
type Data = typeof initial & {
  setStatus: (key: Key, id: string, status: Status, reason?: string) => void;
  addOperator: (op: Omit<Operator, 'id'>) => Operator;
  updateOperator: (operator: Operator) => void;
  addDocument: (doc: CompanyDocument) => void;
  saveVehicle: (vehicle: Vehicle) => string;
  assign: (a: Omit<Assignment, 'id'>) => string;
  deleteVehicle: (id: string, operatorId: string) => string;
  endAssignment: (id: string) => void;
  cancelAssignment: (id: string) => void;
};
// Actions return an error message, or '' on success.
export const useData = create<Data>((set, get) => ({
  ...initial,
  setStatus: (key, id, status, reason) => {
    const d = get();
    const item = (d[key] as { id: string; operatorId?: string; driverId?: string; name?: string; plate?: string; type?: string }[]).find((x) => x.id === id);
    if (item) {
      const label = item.plate ?? item.type ?? item.name ?? d.drivers.find((x) => x.id === item.driverId)?.name;
      useNotifications.getState().push(item.operatorId ?? item.id, `${label}: ${status.replace('_', ' ')}`);
    }
    set((s) => ({ [key]: (s[key] as { id: string }[]).map((x) => (x.id === id ? { ...x, status, reason } : x)) }));
  },
  addOperator: (op) => {
    const id = `OP-${String(get().operators.length + 1).padStart(3, '0')}`;
    const created: Operator = { ...op, id };
    set((s) => ({ operators: [created, ...s.operators] }));
    useNotifications.getState().push('admin', `New operator added: ${created.name}`);
    return created;
  },
  updateOperator: (next) => set((s) => ({ operators: s.operators.map((old) => {
    if (old.id !== next.id) return old;
    // Changing a verified field sends the company back for review.
    const changed = old.name !== next.name || old.vat !== next.vat || (old.regNo ?? '') !== (next.regNo ?? '');
    const status: Status = changed && old.status !== 'SUSPENDED' ? 'UNDER_REVIEW' : old.status;
    return { ...next, status, reason: old.reason };
  }) })),
  addDocument: (doc) => (useNotifications.getState().push('admin', `Document submitted: ${doc.type} (${doc.operatorId})`), set((s) => ({ documents: [...s.documents.filter((d) => d.operatorId !== doc.operatorId || d.vehicleId !== doc.vehicleId || d.driverId !== doc.driverId || d.type !== doc.type || d.type === 'Other'), doc] }))),
  saveVehicle: (vehicle) => {
    const list = get().vehicles;
    const plate = vehicle.plate.trim().toUpperCase();
    const old = list.find((v) => v.id === vehicle.id);
    if (old && old.operatorId !== vehicle.operatorId) return 'Not allowed.';
    if (list.some((v) => v.id !== vehicle.id && v.plate === plate)) return 'This registration number already exists.';
    const saved: Vehicle = { ...vehicle, plate, reason: undefined, status: old?.status === 'SUSPENDED' ? 'SUSPENDED' : 'PENDING' };
    set({ vehicles: old ? list.map((v) => (v.id === saved.id ? saved : v)) : [...list, saved] });
    useNotifications.getState().push('admin', `Vehicle submitted: ${plate}`);
    return '';
  },
  deleteVehicle: (id, operatorId) => {
    const s = get();
    if (!s.vehicles.some((v) => v.id === id && v.operatorId === operatorId)) return 'Not allowed.';
    // Keep history intact.
    if (s.trips.some((t) => t.vehicleId === id) || s.assignments.some((a) => a.vehicleId === id)) return 'This vehicle has trips or assignments, so it cannot be deleted.';
    set({ vehicles: s.vehicles.filter((v) => v.id !== id), documents: s.documents.filter((d) => d.vehicleId !== id) });
    return '';
  },
  assign: (a) => {
    const s = get();
    if (!s.memberships.some((m) => m.driverId === a.driverId && m.operatorId === a.operatorId && m.status === 'APPROVED')) return 'Driver is not approved for your company.';
    if (!s.vehicles.some((v) => v.id === a.vehicleId && v.operatorId === a.operatorId && v.status === 'APPROVED')) return 'Vehicle is not approved.';
    if (a.end && a.end < a.start) return 'End date is before start date.';
    const far = '9999-12-31';
    if (s.assignments.some((x) => x.vehicleId === a.vehicleId && a.start <= (x.end || far) && x.start <= (a.end || far))) return 'Vehicle is already assigned in this period.';
    set({ assignments: [...s.assignments, { ...a, id: crypto.randomUUID() }] });
    return '';
  },
  endAssignment: (id) => set((s) => ({ assignments: s.assignments.map((a) => (a.id === id ? { ...a, end: today() } : a)) })),
  cancelAssignment: (id) => set((s) => ({ assignments: s.assignments.filter((a) => a.id !== id) })),
}));
