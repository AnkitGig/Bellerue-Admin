import { z } from 'zod';
const text = (label: string) => z.string({ required_error: `${label} is required` }).trim().min(1, `${label} is required`);
export const vehicleSchema = z.object({
  plate: text('Registration number'),
  model: text('Brand and model'),
  fuel: z.enum(['Diesel', 'Petrol', 'Hybrid', 'Electric']),
  year: z.coerce.number().int().min(1990, 'Year must be 1990 or later').max(new Date().getFullYear() + 1, 'Year is in the future'),
  seats: z.coerce.number().int().min(1, 'At least 1 seat').max(60, 'At most 60 seats'),
  vehicleType: text('Vehicle type'),
  colour: text('Colour'),
  insurer: text('Insurance company'),
  policyNo: text('Policy number'),
});
export type VehicleValues = z.infer<typeof vehicleSchema>;
