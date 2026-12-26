import type { Operator } from '../types/common.types';

export const operators: Operator[] = [
  {
    id: 'OP-001',
    name: 'Senne Mobility BV',
    contact: 'Sofie Peeters',
    email: 'sofie@senne-mobility.be',
    phone: '+32 472 12 34 56',
    vat: 'BE 0478.123.456',
    city: 'Brussels',
    country: 'Belgium',
    status: 'APPROVED',
  },
  {
    id: 'OP-002',
    name: 'Schelde Transport NV',
    contact: 'Marc Dubois',
    email: 'marc@schelde.be',
    phone: '+32 471 98 76 54',
    vat: 'BE 0456.789.012',
    city: 'Antwerp',
    country: 'Belgium',
    status: 'APPROVED',
  },
  {
    id: 'OP-003',
    name: 'Leie Shuttle SRL',
    contact: 'Lotte Maes',
    email: 'lotte@leie-shuttle.be',
    phone: '+32 476 55 43 21',
    vat: 'BE 0498.765.432',
    city: 'Ghent',
    country: 'Belgium',
    status: 'PENDING',
  },
];
