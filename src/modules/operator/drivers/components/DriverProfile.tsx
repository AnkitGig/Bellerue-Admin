import type { Driver } from '../../../../types/common.types';
export const DriverProfile = ({ driver }: { driver: Driver }) => (
  <div className="rounded-lg border bg-white p-4 text-sm">
    <h1 className="text-xl font-semibold text-navy">{driver.name}</h1>
    <p>{driver.email}</p><p>{driver.phone}</p><p>{driver.address}</p><p>Licence expiry: {driver.licenceExpiry}</p>
  </div>
);
