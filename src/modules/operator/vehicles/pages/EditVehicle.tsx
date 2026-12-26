import { Navigate, useParams } from 'react-router-dom';
import { useData } from '../../../../store';
import { useAuth } from '../../../../store/authStore';
import { CompanyDocuments } from '../../company/components/CompanyDocuments';
import { VehicleForm } from '../components/VehicleForm';
export function EditVehicle() {
  const { id } = useParams();
  const operatorId = useAuth((s) => s.user?.operatorId);
  const vehicle = useData((s) => s.vehicles.find((v) => v.id === id));
  if (!vehicle || vehicle.operatorId !== operatorId) return <Navigate to="/operator/vehicles" replace />;
  return <><h1 className="mb-4 text-xl font-semibold text-navy">Edit vehicle</h1><VehicleForm key={vehicle.id} initial={vehicle} /><h2 className="mb-3 mt-8 font-semibold">Vehicle documents</h2><CompanyDocuments operatorId={vehicle.operatorId} vehicleId={vehicle.id} /></>;
}
