import { useUiText } from '../../../../i18n/useUiText';
import { ImageUpload } from '../../../../components/forms/ImageUpload';
import { useState, type FormEvent } from 'react';
import { operatorService } from '../../../super-admin/operators/services/operatorService';
import type { Operator } from '../../../../types/common.types';
type Field = 'name' | 'contact' | 'email' | 'phone' | 'vat' | 'regNo' | 'address' | 'postalCode' | 'city' | 'country' | 'website' | 'description';
const fields: [Field, string, Record<string, string | boolean>?][] = [
  ['name', 'Company name (verified)', { required: true }], ['contact', 'Contact person', { required: true }],
  ['email', 'Email', { type: 'email' }], ['phone', 'Phone (+32)', { pattern: '\\+32[ 0-9]{8,14}' }],
  ['vat', 'VAT number (verified), BE 0123.456.789', { required: true, pattern: 'BE [01][0-9]{3}\\.[0-9]{3}\\.[0-9]{3}' }],
  ['regNo', 'Registration number (verified)'], ['address', 'Address'], ['postalCode', 'Postal code', { pattern: '[1-9][0-9]{3}' }],
  ['city', 'City', { required: true }], ['country', 'Country'], ['website', 'Website', { type: 'url' }], ['description', 'Description'],
];
export function CompanyInformation({ operator }: { operator: Operator }) {
  const tr = useUiText();
  const [form, setForm] = useState<Operator>({ country: 'Belgium', ...operator });
  const [message, setMessage] = useState('');
  const submit = async (e: FormEvent) => { e.preventDefault(); setMessage((await operatorService.updateProfile(form)).message); };
  return (
    <form onSubmit={submit} className="grid gap-3 sm:grid-cols-2">
      {fields.map(([key, label, props]) => <label key={key} className="text-sm">{tr(label)}<input className="input" {...props} value={form[key] ?? ''} onChange={(e) => { setForm({ ...form, [key]: e.target.value }); setMessage(''); }} /></label>)}
      <ImageUpload label={tr('Company logo')} value={form.logo} onChange={(logo) => { setForm({ ...form, logo }); setMessage(''); }} />
      <div><button className="btn">{tr('Save profile')}</button><p role="status" className="text-sm">{message}</p></div>
    </form>
  );
}
