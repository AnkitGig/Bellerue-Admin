import type { Trip } from '../types/common.types';
export const trips: Trip[] = [
  { id: 'T1', operatorId: 'OP-001', driverId: 'D1', vehicleId: 'V1', amount: 64, driverEarning: 38, date: '2026-11-18', pickup: 'Brussels-Midi', destination: 'Brussels Airport', km: 18, status: 'COMPLETED' },
  { id: 'T2', operatorId: 'OP-001', driverId: 'D1', vehicleId: 'V1', amount: 42, driverEarning: 25, date: '2026-12-03', pickup: 'Schuman', destination: 'Uccle', km: 9, status: 'COMPLETED' },
  { id: 'T3', operatorId: 'OP-002', driverId: 'D1', vehicleId: 'V3', amount: 88, driverEarning: 53, date: '2026-12-05', pickup: 'Antwerp-Central', destination: 'Mechelen', km: 28, status: 'COMPLETED' },
  { id: 'T4', operatorId: 'OP-001', driverId: 'D1', vehicleId: 'V1', amount: 55, driverEarning: 33, date: '2026-12-21', pickup: 'Brussels Airport', destination: 'Leuven', km: 24, status: 'COMPLETED' },
  { id: 'T5', operatorId: 'OP-002', driverId: 'D1', vehicleId: 'V3', amount: 36, driverEarning: 22, date: '2026-12-22', pickup: 'Berchem', destination: 'Antwerp Port', km: 11, status: 'CANCELLED' },
  { id: 'T6', operatorId: 'OP-001', driverId: 'D1', vehicleId: 'V1', amount: 30, driverEarning: 18, date: '2026-12-26', pickup: 'Ixelles', destination: 'Brussels-Midi', km: 6, status: 'IN_PROGRESS' },
];
