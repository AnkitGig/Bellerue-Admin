import type { User } from '../types/common.types';
export const users: User[] = [
  { email: 'admin@demo.be', name: 'Platform Admin', role: 'SUPER_ADMIN' },
  { email: 'brussels@demo.be', name: 'Sofie Peeters', role: 'OPERATOR', operatorId: 'OP-001' },
  { email: 'antwerp@demo.be', name: 'Marc Dubois', role: 'OPERATOR', operatorId: 'OP-002' },
];
