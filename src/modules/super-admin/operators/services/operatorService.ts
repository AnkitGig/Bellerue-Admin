import { useData } from '../../../../store';
import { mockRequest } from '../../../../services/api/mockRequest';
import type { Operator, Status } from '../../../../types/common.types';
export const operatorService = {
  setStatus: (id: string, status: Status, reason?: string) => mockRequest(() => useData.getState().setStatus('operators', id, status, reason), 'Operator updated'),
  updateProfile: (operator: Operator) => mockRequest(() => useData.getState().updateOperator(operator), 'Profile saved'),
};
