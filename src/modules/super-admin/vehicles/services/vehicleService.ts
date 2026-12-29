import { endpoints } from '../../../../services/api/apiEndpoints';
import { api } from '../../../../services/api/axiosInstance';
import { mockRequest } from '../../../../services/api/mockRequest';
import { useData } from '../../../../store';
import type { Status, Vehicle } from '../../../../types/common.types';
import type { PaginationMeta } from '../../operators/services/operatorService';

export interface ApiVehicle extends Vehicle {
  operator?: {
    id: string;
    name: string;
    code?: string;
    email?: string | null;
    phone?: string | null;
    city?: string;
    country?: string;
  };
  documents?: {
    id: string;
    type: string;
    name: string;
    mime?: string | null;
    url?: string | null;
    uploadedAt: string;
    expiry?: string | null;
    status: Status;
    reason?: string | null;
  }[];
  assignments?: {
    id: string;
    driverId: string;
    start: string;
    end?: string | null;
  }[];
  trips?: {
    id: string;
    code?: string;
    pickup: string;
    destination: string;
    tripDate: string;
    amount: string | number;
    status: string;
  }[];
}

export interface VehicleListResponse {
  success: boolean;
  data: ApiVehicle[];
  meta: PaginationMeta;
}

export const vehicleService = {
  // Real Backend APIs (Super Admin)
  async getVehicles(params: { page?: number; limit?: number; status?: string; fuel?: string; search?: string } = {}) {
    const res = await api.get<VehicleListResponse>(endpoints.admin.vehicles, { params });
    return res.data;
  },

  async getVehicleById(id: string) {
    const res = await api.get<{ success: boolean; data: ApiVehicle }>(endpoints.admin.vehicleById(id));
    return res.data.data;
  },

  async updateVehicleStatus(id: string, status: Status, reason?: string) {
    const res = await api.patch<{ success: boolean; data: ApiVehicle }>(
      endpoints.admin.vehicleStatus(id),
      { status, reason }
    );
    return res.data.data;
  },

  // Existing local mock helpers (kept for backward compatibility)
  setStatus: (id: string, status: Status, reason?: string) =>
    mockRequest(() => useData.getState().setStatus('vehicles', id, status, reason), 'Vehicle updated'),
  remove: (id: string, operatorId: string) =>
    mockRequest(() => useData.getState().deleteVehicle(id, operatorId), 'Vehicle deleted'),
  save: (vehicle: Vehicle) =>
    mockRequest(() => useData.getState().saveVehicle(vehicle), 'Vehicle submitted'),
};
