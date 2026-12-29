import { useUiText } from '../../../../i18n/useUiText';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { ImageUpload } from '../../../../components/forms/ImageUpload';
import { operatorApi } from '../../services/operatorApi';
import { vehicleSchema, type VehicleValues } from '../schemas/vehicleSchema';
import type { Vehicle } from '../../../../types/common.types';
const fields: [keyof VehicleValues, string, string][] = [
  ['plate', 'Registration number', 'text'], ['model', 'Brand and model', 'text'], ['year', 'Year', 'number'], ['seats', 'Passenger seats', 'number'],
  ['vehicleType', 'Vehicle type', 'text'], ['colour', 'Colour', 'text'], ['insurer', 'Insurance company', 'text'], ['policyNo', 'Policy number', 'text'],
];
export function VehicleForm({ initial }: { initial: Vehicle }) {
  const tr = useUiText();
  const navigate = useNavigate();
  const [image, setImage] = useState(initial.image);
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<VehicleValues>({ resolver: zodResolver(vehicleSchema), defaultValues: initial as Partial<VehicleValues> });
  const submit = handleSubmit(async (values) => {
    try {
      await operatorApi.createVehicle({
        plate: values.plate,
        model: values.model,
        fuel: values.fuel,
        year: Number(values.year),
        seats: Number(values.seats),
        vehicleType: values.vehicleType,
        colour: values.colour,
        insurer: values.insurer,
        policyNo: values.policyNo,
        image,
      });
      toast.success('Vehicle submitted for approval');
      navigate('/operator/vehicles');
    } catch (e: any) {
      const msg = e?.response?.data?.message || (e instanceof Error ? e.message : 'Request failed');
      toast.error(msg);
    }
  });
  return (
    <form onSubmit={submit} noValidate className="max-w-md space-y-3 text-sm">
      {fields.map(([name, label, type]) => <label key={name} className="block">{tr(label)}<input className="input" type={type} {...register(name)} /><span className="text-red-700">{errors[name]?.message}</span></label>)}
      <label className="block">{tr('Fuel type')}<select className="input" {...register('fuel')}>{vehicleSchema.shape.fuel.options.map((f) => <option key={f}>{f}</option>)}</select></label>
      <ImageUpload label="Vehicle image" value={image} onChange={setImage} />
      <p className="text-slate-500">{tr('Saving sends the vehicle for admin approval.')}</p>
      <button className="btn" disabled={isSubmitting}>{tr('Submit for approval')}</button>
    </form>
  );
}
