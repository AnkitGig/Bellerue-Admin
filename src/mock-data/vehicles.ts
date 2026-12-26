import type { Vehicle } from '../types/common.types';
export const vehicles: Vehicle[] = [
  { id: 'V1', operatorId: 'OP-001', plate: '1-ABC-101', model: 'Mercedes E-Class', fuel: 'Hybrid', seats: 4, status: 'APPROVED' },
  { id: 'V2', operatorId: 'OP-001', plate: '1-DEF-202', model: 'Skoda Superb', fuel: 'Diesel', seats: 4, status: 'PENDING' },
  { id: 'V3', operatorId: 'OP-002', plate: '2-GHI-303', model: 'Tesla Model 3', fuel: 'Electric', seats: 4, status: 'APPROVED' },
  { id: 'V4', operatorId: 'OP-002', plate: '2-JKL-404', model: 'VW Caravelle', fuel: 'Diesel', seats: 8, status: 'PENDING' },
];
