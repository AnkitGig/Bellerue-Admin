import { useData } from '../../../../store';
import { mockRequest } from '../../../../services/api/mockRequest';
import type { Status, Vehicle } from '../../../../types/common.types';
export const vehicleService = {
  setStatus: (id: string, status: Status, reason?: string) => mockRequest(() => useData.getState().setStatus('vehicles', id, status, reason), 'Vehicle updated'),
  remove: (id: string, operatorId: string) => mockRequest(() => useData.getState().deleteVehicle(id, operatorId), 'Vehicle deleted'),
  save: (vehicle: Vehicle) => mockRequest(() => useData.getState().saveVehicle(vehicle), 'Vehicle submitted'),
};
