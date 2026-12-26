import { useData } from '../../../../store';
import { mockRequest } from '../../../../services/api/mockRequest';
import type { Status } from '../../../../types/common.types';
export const driverRequestService = {
  setStatus: (id: string, status: Status, reason?: string) => mockRequest(() => useData.getState().setStatus('memberships', id, status, reason), 'Request updated'),
};
