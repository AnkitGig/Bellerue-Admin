import { beforeEach, describe, expect, it } from 'vitest';
import { useData } from '.';
import { summarise } from '../utils/revenue';

const start = useData.getState();
beforeEach(() => useData.setState(start, true));
const s = () => useData.getState();
const base = { operatorId: 'OP-001', driverId: 'D1', vehicleId: 'V1', start: '2030-01-01', end: '' };

describe('assignments', () => {
  it('rejects an overlapping vehicle assignment', () => expect(s().assign(base)).toMatch(/already assigned/));
  it('rejects a driver who is not approved', () => expect(s().assign({ ...base, driverId: 'D2' })).toMatch(/not approved/));
  it('rejects another operator’s vehicle', () => expect(s().assign({ ...base, vehicleId: 'V3' })).toMatch(/not approved/));
});

describe('vehicles', () => {
  it('sends an edited vehicle back to pending', () => {
    s().saveVehicle({ ...s().vehicles[0], colour: 'Black' });
    expect(s().vehicles[0].status).toBe('PENDING');
  });
  it('rejects a duplicate plate', () => expect(s().saveVehicle({ ...s().vehicles[1], plate: '1-abc-101' })).toMatch(/already exists/));
  it('blocks deleting another operator’s vehicle', () => expect(s().deleteVehicle('V4', 'OP-001')).toBe('Not allowed.'));
  it('keeps vehicles that have history', () => expect(s().deleteVehicle('V1', 'OP-001')).toMatch(/cannot be deleted/));
});

describe('shared drivers', () => {
  it('changes only one operator’s membership', () => {
    s().setStatus('memberships', 'M1', 'SUSPENDED');
    expect(s().memberships.find((m) => m.id === 'M2')?.status).toBe('APPROVED');
  });
});

describe('revenue', () => {
  it('counts completed trips only and splits the amount fully', () => {
    const rows = summarise(s().trips, (t) => t.operatorId);
    const completed = s().trips.filter((t) => t.status === 'COMPLETED');
    expect(rows.reduce((n, r) => n + r.gross, 0)).toBe(completed.reduce((n, t) => n + t.amount, 0));
    for (const r of rows) expect(r.driver + r.fee + r.operator).toBeCloseTo(r.gross);
  });
});
