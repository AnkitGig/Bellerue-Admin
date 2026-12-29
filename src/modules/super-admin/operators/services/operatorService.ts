import { useData } from '../../../../store';
import { endpoints } from '../../../../services/api/apiEndpoints';
import { api } from '../../../../services/api/axiosInstance';
import { mockRequest } from '../../../../services/api/mockRequest';
import type { Operator, Status } from '../../../../types/common.types';

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface ApiOperator extends Operator {
  code?: string;
  plan?: string;
  vehicleCapacity?: number;
  driverCapacity?: number;
  freeToEarn?: number;
  alsoDriver?: boolean;
  createdAt?: string;
  _count?: {
    vehicles: number;
    memberships: number;
    trips: number;
    documents: number;
  };
}

export interface OperatorListParams {
  page?: number;
  limit?: number;
  status?: string;
  search?: string;
}

export interface OperatorListResponse {
  success: boolean;
  data: ApiOperator[];
  meta: PaginationMeta;
}

export interface OperatorDetailResponse {
  success: boolean;
  data: ApiOperator & {
    vehicles?: unknown[];
    documents?: unknown[];
    memberships?: unknown[];
    trips?: unknown[];
  };
}

export const operatorService = {
  // Real Backend APIs (Super Admin)
  async getOperators(params: OperatorListParams = {}) {
    const res = await api.get<OperatorListResponse>(endpoints.admin.operators, { params });
    return res.data;
  },

  async getOperatorById(id: string) {
    const res = await api.get<OperatorDetailResponse>(endpoints.admin.operatorById(id));
    return res.data.data;
  },

  async updateOperatorStatus(id: string, status: Status, reason?: string) {
    const res = await api.patch<{ success: boolean; data: ApiOperator }>(
      endpoints.admin.operatorStatus(id),
      { status, reason }
    );
    return res.data.data;
  },

  // Existing local mock helpers (kept so current UI/tests keep working)
  setStatus: (id: string, status: Status, reason?: string) =>
    mockRequest(() => useData.getState().setStatus('operators', id, status, reason), 'Operator updated'),
  updateProfile: (operator: Operator) =>
    mockRequest(() => useData.getState().updateOperator(operator), 'Profile saved'),
};
