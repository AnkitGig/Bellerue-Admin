import { endpoints } from '../../../../services/api/apiEndpoints';
import { api } from '../../../../services/api/axiosInstance';

export interface VehicleCategory {
  id: string;
  name: string;
  slug: string;
  description?: string | null;
  image?: string | null;
  minSeats: number;
  maxSeats: number;
  baseFare: string | number;
  perKm: string | number;
  perMin: string | number;
  minFare: string | number;
  commissionPercent: number;
  sortOrder: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  _count?: { vehicles: number };
}

export interface VehicleCategoryPayload {
  name: string;
  description?: string;
  minSeats: number;
  maxSeats: number;
  baseFare: number;
  perKm: number;
  perMin: number;
  minFare: number;
  commissionPercent: number;
  sortOrder: number;
  isActive: boolean;
  imageFile?: File | null;
}

function toFormData(payload: Partial<VehicleCategoryPayload>) {
  const fd = new FormData();
  if (payload.name !== undefined) fd.append('name', payload.name);
  if (payload.description !== undefined) fd.append('description', payload.description);
  if (payload.minSeats !== undefined) fd.append('minSeats', String(payload.minSeats));
  if (payload.maxSeats !== undefined) fd.append('maxSeats', String(payload.maxSeats));
  if (payload.baseFare !== undefined) fd.append('baseFare', String(payload.baseFare));
  if (payload.perKm !== undefined) fd.append('perKm', String(payload.perKm));
  if (payload.perMin !== undefined) fd.append('perMin', String(payload.perMin));
  if (payload.minFare !== undefined) fd.append('minFare', String(payload.minFare));
  if (payload.commissionPercent !== undefined) fd.append('commissionPercent', String(payload.commissionPercent));
  if (payload.sortOrder !== undefined) fd.append('sortOrder', String(payload.sortOrder));
  if (payload.isActive !== undefined) fd.append('isActive', String(payload.isActive));
  if (payload.imageFile) fd.append('image', payload.imageFile);
  return fd;
}

export const vehicleCategoryService = {
  async listAdmin(): Promise<VehicleCategory[]> {
    const res = await api.get<{ success: boolean; data: VehicleCategory[] }>(endpoints.admin.vehicleCategories);
    return Array.isArray(res.data.data) ? res.data.data : [];
  },

  async listPublic(): Promise<VehicleCategory[]> {
    const res = await api.get<{ success: boolean; data: VehicleCategory[] }>(endpoints.vehicleCategories);
    return Array.isArray(res.data.data) ? res.data.data : [];
  },

  async create(payload: VehicleCategoryPayload): Promise<VehicleCategory> {
    const res = await api.post<{ success: boolean; data: VehicleCategory }>(
      endpoints.admin.vehicleCategories,
      toFormData(payload),
      { headers: { 'Content-Type': 'multipart/form-data' } }
    );
    return res.data.data;
  },

  async update(id: string, payload: Partial<VehicleCategoryPayload>): Promise<VehicleCategory> {
    const res = await api.patch<{ success: boolean; data: VehicleCategory }>(
      endpoints.admin.vehicleCategoryById(id),
      toFormData(payload),
      { headers: { 'Content-Type': 'multipart/form-data' } }
    );
    return res.data.data;
  },

  async remove(id: string): Promise<void> {
    await api.delete(endpoints.admin.vehicleCategoryById(id));
  },
};
