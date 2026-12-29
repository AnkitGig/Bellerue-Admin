import { endpoints } from '../../../../services/api/apiEndpoints';
import { api } from '../../../../services/api/axiosInstance';
import type { Status } from '../../../../types/common.types';
import type { PaginationMeta } from '../../operators/services/operatorService';

export interface ApiDriver {
  id: string;
  licenceNumber?: string | null;
  licenceExpiry?: string | null;
  address?: string | null;
  isOnline?: boolean;
  ratingAvg?: number;
  createdAt?: string;
  user: {
    id: string;
    name: string;
    email: string;
    phone?: string | null;
  };
  memberships: {
    id: string;
    status: Status;
    appliedAt?: string;
    operator: {
      id: string;
      name: string;
    };
  }[];
  documents?: {
    id: string;
    status: Status;
  }[];
  trips?: {
    driverEarning: string | number;
  }[];
  _count?: {
    trips: number;
  };
}

export interface DriverListResponse {
  success: boolean;
  data: ApiDriver[];
  meta: PaginationMeta;
}

export const driverService = {
  async getDrivers(params: { page?: number; limit?: number; search?: string } = {}) {
    const res = await api.get<DriverListResponse>(endpoints.admin.drivers, { params });
    return res.data;
  },

  async getDriverById(id: string) {
    const res = await api.get<{ success: boolean; data: ApiDriver }>(endpoints.admin.driverById(id));
    return res.data.data;
  },
};
