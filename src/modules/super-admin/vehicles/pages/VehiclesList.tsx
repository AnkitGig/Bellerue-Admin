import { Link, useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';
import { ReviewActions } from '../../../../components/common/ReviewActions';
import { StatusBadge } from '../../../../components/common/StatusBadge';
import { DataTable, type Column } from '../../../../components/data-table/DataTable';
import { useData } from '../../../../store';
import { useAuth } from '../../../../store/authStore';
import type { Vehicle } from '../../../../types/common.types';
import { vehicleService } from '../services/vehicleService';

export function VehiclesList() {
  const user = useAuth((s) => s.user);
  const { vehicles, operators } = useData();
  const [params] = useSearchParams();
  const isAdmin = user?.role === 'SUPER_ADMIN';
  const pendingOnly = isAdmin && params.get('status') === 'PENDING';

  const baseRows = isAdmin ? vehicles : vehicles.filter((v) => v.operatorId === user?.operatorId);
  const rows = pendingOnly ? baseRows.filter((v) => v.status === 'PENDING' || v.status === 'UNDER_REVIEW') : baseRows;

  const columns: Column<Vehicle>[] = [
    {
      header: 'Plate',
      value: (v) => v.plate,
      cell: (v) =>
        isAdmin ? (
          <Link className="font-medium text-[#133A28] underline" to={`/admin/vehicles/${v.id}`}>
            {v.plate}
          </Link>
        ) : (
          v.plate
        ),
    },
    { header: 'Model', value: (v) => v.model },
    { header: 'Operator', value: (v) => operators.find((o) => o.id === v.operatorId)?.name ?? '' },
    { header: 'Fuel', value: (v) => v.fuel },
    { header: 'Seats', value: (v) => v.seats },
    { header: 'Status', value: (v) => v.status, cell: (v) => <StatusBadge status={v.status} /> },
  ];

  if (isAdmin) {
    columns.push({
      header: 'Actions',
      value: (v) => v.reason ?? '',
      cell: (v) => <ReviewActions status={v.status} onChange={(s, r) => vehicleService.setStatus(v.id, s, r)} />,
    } as Column<Vehicle>);
  } else {
    columns.push({
      header: 'Edit',
      value: () => '',
      cell: (v) => (
        <Link className="underline" to={`/operator/vehicles/${v.id}/edit`}>
          Edit
        </Link>
      ),
    });
  }

  const remove = (v: Vehicle) => {
    if (window.confirm(`Delete vehicle ${v.plate}?`)) {
      vehicleService.remove(v.id, v.operatorId).then(
        (r) => toast.success(r.message),
        (e: Error) => toast.error(e.message)
      );
    }
  };

  if (!isAdmin) {
    columns.push({
      header: 'Delete',
      value: () => '',
      cell: (v) => (
        <button className="btn" onClick={() => remove(v)}>
          Delete
        </button>
      ),
    });
  }

  return (
    <>
      {!isAdmin && (
        <Link className="btn mb-4 inline-block" to="/operator/vehicles/add">
          Add vehicle
        </Link>
      )}
      <DataTable title={pendingOnly ? 'Vehicle Verification' : 'Vehicles'} rows={rows} columns={columns} />
    </>
  );
}
