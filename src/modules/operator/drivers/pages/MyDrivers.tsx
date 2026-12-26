import { driverRequestService } from '../../driver-requests/services/driverRequestService';
import { Link } from 'react-router-dom';
import { useState } from 'react';
import { useData } from '../../../../store';
import { useAuth } from '../../../../store/authStore';
import { DataTable } from '../../../../components/data-table/DataTable';
import { StatusBadge } from '../../../../components/common/StatusBadge';
import { ReviewActions } from '../../../../components/common/ReviewActions';
import { eur } from '../../../../utils/currency';
export function MyDrivers({ requests = false }: { requests?: boolean }) {
  const id = useAuth((s) => s.user?.operatorId);
  const d = useData();
  const [tab, setTab] = useState('ALL');
  // Only this operator's memberships and trips are read.
  const rows = d.memberships.filter((m) => m.operatorId === id && (requests ? tab === 'ALL' || m.status === tab : m.status === 'APPROVED'));
  const driver = (driverId: string) => d.drivers.find((x) => x.id === driverId);
  const trips = (driverId: string) => d.trips.filter((t) => t.operatorId === id && t.driverId === driverId && t.status === 'COMPLETED');
  return <>
  {requests && <div className="mb-4 flex flex-wrap gap-2">{['ALL', 'PENDING', 'UNDER_REVIEW', 'APPROVED', 'REJECTED'].map((x) => <button key={x} aria-pressed={tab === x} className={`btn ${tab === x ? 'border-navy text-navy' : ''}`} onClick={() => setTab(x)}>{x.replace('_', ' ')}</button>)}</div>}
  <DataTable key={tab} title={requests ? 'Driver requests' : 'My drivers'} rows={rows} columns={[
    { header: 'Name', value: (m) => driver(m.driverId)?.name ?? '', cell: (m) => <Link className="underline" to={requests ? `/operator/driver-requests/${m.id}` : `/operator/drivers/${m.driverId}`}>{driver(m.driverId)?.name}</Link> },
    { header: 'Phone', value: (m) => driver(m.driverId)?.phone ?? '' },
    { header: 'Licence expiry', value: (m) => driver(m.driverId)?.licenceExpiry ?? '' },
    { header: 'Completed trips', value: (m) => trips(m.driverId).length },
    { header: 'Earnings', value: (m) => eur(trips(m.driverId).reduce((s, t) => s + t.driverEarning, 0)) },
    { header: 'Status', value: (m) => m.status, cell: (m) => <StatusBadge status={m.status} /> },
    ...(requests ? [{ header: 'Actions', value: () => '', cell: (m: (typeof rows)[number]) => <ReviewActions status={m.status} onChange={(s, r) => driverRequestService.setStatus(m.id, s, r)} /> }] : []),
  ]} /></>;
}
