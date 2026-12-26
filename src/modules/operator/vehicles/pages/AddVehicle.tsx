import { useState } from 'react';
import { useAuth } from '../../../../store/authStore';
import { VehicleForm } from '../components/VehicleForm';
export function AddVehicle() {
  const operatorId = useAuth((s) => s.user?.operatorId) ?? '';
  const [id] = useState(() => crypto.randomUUID());
  return <><h1 className="mb-4 text-xl font-semibold text-navy">Add vehicle</h1><VehicleForm initial={{ id, operatorId, plate: '', model: '', fuel: 'Diesel', seats: 4, status: 'PENDING' }} /></>;
}
