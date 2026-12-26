export type Role = 'SUPER_ADMIN' | 'OPERATOR';
export type Status = 'PENDING' | 'UNDER_REVIEW' | 'APPROVED' | 'REJECTED' | 'SUSPENDED' | 'REUPLOAD_REQUESTED';
export interface User { email: string; name: string; role: Role; operatorId?: string }
export interface Operator { id: string; name: string; contact: string; vat: string; city: string; status: Status; reason?: string; email?: string; phone?: string; regNo?: string; address?: string; postalCode?: string; country?: string; website?: string; description?: string; logo?: string }
export interface Vehicle { id: string; operatorId: string; plate: string; model: string; fuel: string; seats: number; status: Status; reason?: string; year?: number; vehicleType?: string; colour?: string; insurer?: string; policyNo?: string; image?: string }
export interface Driver { id: string; name: string; email: string; phone: string; licenceExpiry: string; address?: string }
export interface Membership { id: string; driverId: string; operatorId: string; status: Status; reason?: string; applied?: string }
export interface Trip { id: string; operatorId: string; driverId: string; amount: number; driverEarning: number; vehicleId: string; date: string; pickup: string; destination: string; km: number; status: TripStatus }
export type TripStatus = 'REQUESTED' | 'ACCEPTED' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED';
export interface Assignment { id: string; operatorId: string; driverId: string; vehicleId: string; start: string; end: string }
export interface CompanyDocument { id: string; operatorId: string; type: string; name: string; uploaded: string; expiry: string; status: Status; reason?: string; url?: string; mime?: string; vehicleId?: string; driverId?: string }
