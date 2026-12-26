import type { Driver, Membership } from '../types/common.types';
export const drivers: Driver[] = [
  { id: 'D1', address: 'Rue Exemple 1, 1000 Brussels', name: 'John Janssens', email: 'john@example.be', phone: '+32 470 00 00 01', licenceExpiry: '14/08/2028' },
  { id: 'D2', address: 'Voorbeeldlaan 2, 1030 Brussels', name: 'Amira El Idrissi', email: 'amira@example.be', phone: '+32 470 00 00 02', licenceExpiry: '02/03/2029' },
  { id: 'D3', address: 'Teststraat 3, 2000 Antwerp', name: 'Pieter Claes', email: 'pieter@example.be', phone: '+32 470 00 00 03', licenceExpiry: '21/11/2027' },
];
export const memberships: Membership[] = [
  { id: 'M1', driverId: 'D1', operatorId: 'OP-001', status: 'APPROVED' },
  { id: 'M2', driverId: 'D1', operatorId: 'OP-002', status: 'APPROVED' },
  { id: 'M3', applied: '2026-12-19', driverId: 'D2', operatorId: 'OP-001', status: 'PENDING' },
  { id: 'M4', applied: '2026-12-22', driverId: 'D3', operatorId: 'OP-002', status: 'PENDING' },
];
