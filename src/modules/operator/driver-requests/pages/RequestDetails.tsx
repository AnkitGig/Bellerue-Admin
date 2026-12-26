import { Navigate, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import { useData } from '../../../../store';
import { useAuth } from '../../../../store/authStore';
import { StatusBadge } from '../../../../components/common/StatusBadge';
import { ReviewActions } from '../../../../components/common/ReviewActions';
import { beDate } from '../../../../utils/date';
import { DriverProfile } from '../../drivers/components/DriverProfile';
import { CompanyDocuments } from '../../company/components/CompanyDocuments';
import { driverRequestService } from '../services/driverRequestService';
import type { Status } from '../../../../types/common.types';
export function RequestDetails() {
  const { id } = useParams();
  const operatorId = useAuth((s) => s.user?.operatorId);
  const d = useData();
  const m = d.memberships.find((x) => x.id === id && x.operatorId === operatorId);
  const driver = d.drivers.find((x) => x.id === m?.driverId);
  if (!m || !driver) return <Navigate to="/operator/driver-requests" replace />;
  const mark = async (status: Status, reason?: string) => toast.success((await driverRequestService.setStatus(m.id, status, reason)).message);
  const askDocuments = () => { const note = window.prompt('Which documents need updating?')?.trim(); if (note) void mark('REUPLOAD_REQUESTED', note); };
  return (
    <div className="max-w-3xl space-y-4">
      <div className="flex flex-wrap items-center gap-3 text-sm"><StatusBadge status={m.status} />{m.applied && <span>Applied {beDate(m.applied)}</span>}</div>
      <DriverProfile driver={driver} />
      {m.reason && <p className="text-sm text-red-700">Note: {m.reason}</p>}
      <div className="flex flex-wrap gap-2">
        <ReviewActions status={m.status} onChange={(s, r) => driverRequestService.setStatus(m.id, s, r)} />
        {m.status === 'PENDING' && <button className="btn" onClick={() => void mark('UNDER_REVIEW')}>Start review</button>}
        {m.status !== 'APPROVED' && <button className="btn" onClick={askDocuments}>Request updated documents</button>}
      </div>
      <h2 className="font-semibold">Driver documents</h2>
      <CompanyDocuments operatorId={m.operatorId} driverId={driver.id} canReview />
    </div>
  );
}
