import { endpoints } from '../../../services/api/apiEndpoints';
import { api } from '../../../services/api/axiosInstance';
import type { Operator, Status, Vehicle } from '../../../types/common.types';
import type { PaginationMeta } from '../../super-admin/operators/services/operatorService';

export interface ApiMembership {
  id: string;
  driverId: string;
  operatorId: string;
  status: Status;
  reason?: string | null;
  appliedAt: string;
  driver: {
    id: string;
    licenceExpiry?: string | null;
    user: {
      name: string;
      email: string;
      phone?: string | null;
    };
  };
}

export interface ApiAssignment {
  id: string;
  operatorId: string;
  driverId: string;
  vehicleId: string;
  start: string;
  end?: string | null;
  driver: {
    id: string;
    user: {
      name: string;
      phone?: string | null;
    };
  };
  vehicle: {
    id: string;
    plate: string;
    model: string;
  };
}

export const operatorApi = {
  // Company Profile
  async getCompany() {
    const res = await api.get<{
      success: boolean;
      data: Operator & { documents?: any[]; vehicles?: Vehicle[]; memberships?: ApiMembership[] };
    }>(endpoints.operator.company);
    return res.data.data;
  },

  async updateCompany(data: Partial<Operator>) {
    const res = await api.patch<{ success: boolean; data: Operator }>(
      endpoints.operator.company,
      data
    );
    return res.data.data;
  },

  // Vehicles
  async getVehicles(params: { page?: number; limit?: number; status?: string; fuel?: string; search?: string } = {}) {
    const res = await api.get<{ success: boolean; data: Vehicle[]; meta: PaginationMeta }>(
      endpoints.operator.vehicles,
      { params }
    );
    return res.data;
  },

  async getVehicleById(id: string) {
    const res = await api.get<{ success: boolean; data: Vehicle & { documents?: any[]; assignments?: any[]; trips?: any[] } }>(
      endpoints.operator.vehicleById(id)
    );
    return res.data.data;
  },

  async createVehicle(data: Omit<Vehicle, 'id' | 'operatorId' | 'status'> & { categoryId?: string | null }) {
    const res = await api.post<{ success: boolean; data: Vehicle }>(endpoints.operator.vehicles, data);
    return res.data.data;
  },

  async deleteVehicle(id: string) {
    const res = await api.delete<{ success: boolean }>(endpoints.operator.vehicleById(id));
    return res.data;
  },

  // Driver Requests / Memberships
  async getDriverRequests(params: { page?: number; limit?: number; status?: string } = {}) {
    const res = await api.get<{ success: boolean; data: ApiMembership[]; meta: PaginationMeta }>(
      endpoints.operator.driverRequests,
      { params }
    );
    return res.data;
  },

  async updateDriverRequestStatus(id: string, status: Status, reason?: string) {
    const res = await api.patch<{ success: boolean; data: ApiMembership }>(
      endpoints.operator.driverRequestStatus(id),
      { status, reason }
    );
    return res.data.data;
  },

  // Assignments
  async getAssignments(params: { page?: number; limit?: number } = {}) {
    const res = await api.get<{ success: boolean; data: ApiAssignment[]; meta: PaginationMeta }>(
      endpoints.operator.assignments,
      { params }
    );
    return res.data;
  },

  async assignVehicle(data: { driverId: string; vehicleId: string; start: string; end?: string | null }) {
    const res = await api.post<{ success: boolean; data: ApiAssignment }>(
      endpoints.operator.assignments,
      data
    );
    return res.data.data;
  },

  async endAssignment(id: string) {
    const res = await api.patch<{ success: boolean; data: ApiAssignment }>(
      endpoints.operator.endAssignment(id)
    );
    return res.data.data;
  },

  async cancelAssignment(id: string) {
    const res = await api.delete<{ success: boolean }>(endpoints.operator.cancelAssignment(id));
    return res.data;
  },

  // Trips & Earnings
  async getTrips(params: { page?: number; limit?: number; status?: string; search?: string } = {}) {
    const res = await api.get<{ success: boolean; data: any[]; meta: PaginationMeta }>(
      endpoints.operator.trips,
      { params }
    );
    return res.data;
  },

  async getEarningsSummary() {
    const res = await api.get<{
      success: boolean;
      data: { trips: number; gross: number; driver: number; fee: number; operator: number };
    }>(endpoints.operator.earningsSummary);
    return res.data.data;
  },

  // Documents
  async uploadDocument(formData: FormData) {
    const res = await api.post<{ success: boolean; data: any }>(endpoints.operator.documents, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return res.data.data;
  },

  async updateDocumentStatus(id: string, status: Status, reason?: string) {
    const res = await api.patch<{ success: boolean; data: any }>(
      endpoints.operator.documentStatus(id),
      { status, reason }
    );
    return res.data.data;
  },
};
