import type { CompanyDocument } from '../types/common.types';
export const documents: CompanyDocument[] = [
  { id: 'DOC1', operatorId: 'OP-001', type: 'Company registration', name: 'registration.pdf', uploaded: '2026-01-10', expiry: '', status: 'APPROVED' },
  { id: 'DOC2', operatorId: 'OP-003', type: 'Transport licence', name: 'licence.pdf', uploaded: '2026-12-18', expiry: '2029-12-17', status: 'PENDING' },
  { id: 'DOC3', operatorId: 'OP-002', type: 'Insurance certificate', name: 'insurance.pdf', uploaded: '2026-11-02', expiry: '2027-11-01', status: 'REJECTED', reason: 'Scan is unreadable.' },
  { id: 'DOC4', operatorId: 'OP-001', driverId: 'D2', type: 'Driving licence', name: 'licence.pdf', uploaded: '2026-12-19', expiry: '2029-03-02', status: 'PENDING' },
  { id: 'DOC5', operatorId: 'OP-002', driverId: 'D3', type: 'Identity document', name: 'identity.pdf', uploaded: '2026-12-22', expiry: '2030-05-01', status: 'PENDING' },
];
