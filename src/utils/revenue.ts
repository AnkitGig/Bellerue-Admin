import { useUi } from '../store/uiStore';
import type { Trip } from '../types/common.types';
export function summarise(trips: Trip[], key: (t: Trip) => string) {
  const groups = new Map<string, { id: string; trips: number; gross: number; driver: number; fee: number; operator: number }>();
  for (const t of trips.filter((x) => x.status === 'COMPLETED')) {
    const id = key(t);
    const g = groups.get(id) ?? { id, trips: 0, gross: 0, driver: 0, fee: 0, operator: 0 };
    const fee = Math.round(t.amount * useUi.getState().feeRate * 100) / 100;
    g.trips += 1; g.gross += t.amount; g.driver += t.driverEarning; g.fee += fee; g.operator += t.amount - t.driverEarning - fee;
    groups.set(id, g);
  }
  return [...groups.values()];
}
