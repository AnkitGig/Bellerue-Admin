import { useData } from '../../../../store';
import { mockRequest } from '../../../../services/api/mockRequest';
import type { Assignment } from '../../../../types/common.types';
export const assignmentService = {
  assign: (a: Omit<Assignment, 'id'>) => mockRequest(() => useData.getState().assign(a), 'Vehicle assigned'),
  end: (id: string) => mockRequest(() => useData.getState().endAssignment(id), 'Assignment ended'),
  cancel: (id: string) => mockRequest(() => useData.getState().cancelAssignment(id), 'Scheduled assignment cancelled'),
};
