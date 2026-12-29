export const paths = {
  login: '/login',
  register: '/register',
  driverRegister: '/driver-register',
  admin: { dashboard: '/admin/dashboard', operators: '/admin/operators', operatorRequests: '/admin/operator-requests', vehicles: '/admin/vehicles', vehicleCategories: '/admin/vehicle-categories', trips: '/admin/trips', revenue: '/admin/revenue', drivers: '/admin/drivers', reports: '/admin/reports', notifications: '/admin/notifications', settings: '/admin/settings' },
  operator: { dashboard: '/operator/dashboard', company: '/operator/company', vehicles: '/operator/vehicles', requests: '/operator/driver-requests', drivers: '/operator/drivers', assignments: '/operator/assignments', trips: '/operator/trips', earnings: '/operator/earnings', reports: '/operator/reports', notifications: '/operator/notifications', settings: '/operator/settings' },
} as const;
