export const endpoints = {
  auth: {
    login: '/auth/login',
    register: '/auth/register',
    operatorRegister: '/auth/operator/register',
    operatorPlans: '/auth/operator/plans',
    operatorLookup: '/auth/operator/lookup',
    operatorSearch: '/auth/operators/search',
    driverRegister: '/auth/driver/register',
    refresh: '/auth/refresh',
    me: '/auth/me',
  },
  admin: {
    operators: '/admin/operators',
    operatorById: (id: string) => `/admin/operators/${id}`,
    operatorStatus: (id: string) => `/admin/operators/${id}/status`,
    drivers: '/admin/drivers',
    driverById: (id: string) => `/admin/drivers/${id}`,
  },
  operators: '/operators',
  vehicles: '/vehicles',
  driverRequests: '/driver-requests',
  assignments: '/assignments',
} as const;
