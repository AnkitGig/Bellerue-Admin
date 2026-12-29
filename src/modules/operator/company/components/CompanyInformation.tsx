import { useState, type FormEvent } from 'react';
import { toast } from 'sonner';
import { ImageUpload } from '../../../../components/forms/ImageUpload';
import { useUiText } from '../../../../i18n/useUiText';
import type { Operator } from '../../../../types/common.types';
import { operatorApi } from '../../services/operatorApi';

type Field =
  | 'name'
  | 'contact'
  | 'email'
  | 'phone'
  | 'vat'
  | 'regNo'
  | 'address'
  | 'postalCode'
  | 'city'
  | 'country'
  | 'website'
  | 'description';

const fields: [Field, string, Record<string, string | boolean>?][] = [
  ['name', 'Company name (verified)', { required: true }],
  ['contact', 'Contact person', { required: true }],
  ['email', 'Email', { type: 'email', placeholder: 'contact@company.be' }],
  ['phone', 'Phone (+32)', { pattern: '\\+32[ 0-9]{8,14}', placeholder: '+32 472 12 34 56' }],
  ['vat', 'VAT number (verified), BE 0123.456.789', { required: true, pattern: 'BE [01][0-9]{3}\\.[0-9]{3}\\.[0-9]{3}' }],
  ['regNo', 'Registration number (verified)', { placeholder: 'e.g. 0478.123.456' }],
  ['address', 'Address', { placeholder: 'Street and number' }],
  ['postalCode', 'Postal code', { pattern: '[1-9][0-9]{3}', placeholder: '1000' }],
  ['city', 'City', { required: true }],
  ['country', 'Country'],
  ['website', 'Website', { type: 'url', placeholder: 'https://company.be' }],
  ['description', 'Description', { placeholder: 'Short overview of your transport services' }],
];

export function CompanyInformation({ operator }: { operator: Operator }) {
  const tr = useUiText();
  const [form, setForm] = useState<Operator>({ country: 'Belgium', ...operator });
  const [message, setMessage] = useState('');
  const [saving, setSaving] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await operatorApi.updateCompany({
        name: form.name,
        contact: form.contact,
        email: form.email,
        phone: form.phone,
        vat: form.vat,
        regNo: form.regNo,
        address: form.address,
        postalCode: form.postalCode,
        city: form.city,
        country: form.country,
        website: form.website,
        description: form.description,
        logo: form.logo,
      });
      setMessage('Profile saved');
      toast.success('Profile saved');
    } catch (err: any) {
      const msg = err?.response?.data?.message || 'Failed to save profile.';
      setMessage(msg);
      toast.error(msg);
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2">
        {fields.map(([key, label, props]) => (
          <label key={key} className="block space-y-1.5 text-xs font-semibold text-slate-700">
            <span>{tr(label)}</span>
            <input
              className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50/60 px-3.5 text-sm font-normal text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-[#133A28] focus:bg-white"
              {...props}
              value={form[key] ?? ''}
              onChange={(e) => {
                setForm({ ...form, [key]: e.target.value });
                setMessage('');
              }}
            />
          </label>
        ))}
      </div>

      <div className="flex flex-col justify-between gap-4 border-t border-slate-100 pt-5 sm:flex-row sm:items-end">
        <div className="w-full max-w-md rounded-xl border border-dashed border-slate-200 bg-slate-50/50 p-3">
          <ImageUpload
            label={tr('Company logo')}
            value={form.logo}
            onChange={(logo) => {
              setForm({ ...form, logo });
              setMessage('');
            }}
          />
        </div>

        <div className="flex flex-col items-end gap-2">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex h-10 items-center justify-center rounded-xl bg-[#A6E234] px-6 text-xs font-bold text-[#133A28] shadow-xs transition hover:bg-[#97d428] disabled:opacity-60"
          >
            {saving ? 'Saving...' : tr('Save profile')}
          </button>
          {message && (
            <p role="status" className="text-xs font-medium text-emerald-700">
              {message}
            </p>
          )}
        </div>
      </div>
    </form>
  );
}
