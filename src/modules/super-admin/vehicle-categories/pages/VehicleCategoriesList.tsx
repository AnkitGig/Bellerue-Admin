import { useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';
import { CarIcon, CheckCircleIcon, ClockIcon } from '../../../../components/common/Icons';
import { eur } from '../../../../utils/currency';
import {
  vehicleCategoryService,
  type VehicleCategory,
  type VehicleCategoryPayload,
} from '../services/vehicleCategoryService';

const API_ORIGIN = (import.meta.env.VITE_API_URL || 'http://localhost:5000/api/v1').replace(/\/api\/v1\/?$/, '');
const imageHref = (url?: string | null) => {
  if (!url) return '';
  return /^https?:\/\//i.test(url) ? url : `${API_ORIGIN}${url.startsWith('/') ? '' : '/'}${url}`;
};

const EMPTY_FORM: VehicleCategoryPayload = {
  name: '',
  description: '',
  minSeats: 1,
  maxSeats: 4,
  baseFare: 2.5,
  perKm: 1.8,
  perMin: 0.35,
  minFare: 6.0,
  commissionPercent: 0,
  sortOrder: 0,
  isActive: true,
  imageFile: null,
};

export function VehicleCategoriesList() {
  const [categories, setCategories] = useState<VehicleCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<VehicleCategory | null>(null);
  const [form, setForm] = useState<VehicleCategoryPayload>(EMPTY_FORM);
  const [previewUrl, setPreviewUrl] = useState('');
  const [saving, setSaving] = useState(false);

  const fetchCategories = () => {
    setLoading(true);
    setLoadError('');
    vehicleCategoryService
      .listAdmin()
      .then((data) => setCategories(data))
      .catch(() => setLoadError('Failed to load vehicle categories from server.'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchCategories();
  }, []);

  const stats = useMemo(
    () => ({
      total: categories.length,
      active: categories.filter((c) => c.isActive).length,
      inactive: categories.filter((c) => !c.isActive).length,
    }),
    [categories]
  );

  const openCreate = () => {
    setEditing(null);
    setForm({ ...EMPTY_FORM, sortOrder: categories.length + 1 });
    setPreviewUrl('');
    setModalOpen(true);
  };

  const openEdit = (cat: VehicleCategory) => {
    setEditing(cat);
    setForm({
      name: cat.name,
      description: cat.description ?? '',
      minSeats: cat.minSeats,
      maxSeats: cat.maxSeats,
      baseFare: Number(cat.baseFare),
      perKm: Number(cat.perKm),
      perMin: Number(cat.perMin),
      minFare: Number(cat.minFare),
      commissionPercent: Number(cat.commissionPercent ?? 0),
      sortOrder: cat.sortOrder ?? 0,
      isActive: cat.isActive,
      imageFile: null,
    });
    setPreviewUrl(imageHref(cat.image));
    setModalOpen(true);
  };

  const handleFileChange = (file: File | null) => {
    setForm((prev) => ({ ...prev, imageFile: file }));
    if (file) {
      setPreviewUrl(URL.createObjectURL(file));
    } else if (editing?.image) {
      setPreviewUrl(imageHref(editing.image));
    } else {
      setPreviewUrl('');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) {
      toast.error('Category name is required.');
      return;
    }
    if (form.minSeats > form.maxSeats) {
      toast.error('Minimum seats cannot exceed maximum seats.');
      return;
    }

    setSaving(true);
    try {
      if (editing) {
        const updated = await vehicleCategoryService.update(editing.id, form);
        setCategories((prev) =>
          prev.map((c) => (c.id === updated.id ? updated : c)).sort((a, b) => a.sortOrder - b.sortOrder)
        );
        toast.success(`Category "${updated.name}" updated.`);
      } else {
        const created = await vehicleCategoryService.create(form);
        setCategories((prev) => [...prev, created].sort((a, b) => a.sortOrder - b.sortOrder));
        toast.success(`Category "${created.name}" created.`);
      }
      setModalOpen(false);
    } catch (err: any) {
      const msg = err?.response?.data?.message || 'Failed to save vehicle category.';
      toast.error(msg);
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async (cat: VehicleCategory) => {
    try {
      const updated = await vehicleCategoryService.update(cat.id, { isActive: !cat.isActive });
      setCategories((prev) => prev.map((c) => (c.id === updated.id ? updated : c)));
      toast.success(`"${cat.name}" marked ${updated.isActive ? 'Active' : 'Inactive'}.`);
    } catch {
      toast.error('Failed to update status.');
    }
  };

  const handleDelete = async (cat: VehicleCategory) => {
    if (!window.confirm(`Delete category "${cat.name}"?`)) return;
    try {
      await vehicleCategoryService.remove(cat.id);
      setCategories((prev) => prev.filter((c) => c.id !== cat.id));
      toast.success(`Category "${cat.name}" deleted.`);
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to delete category.');
    }
  };

  const previewEstimate = useMemo(() => {
    const sampleKm = 3.2;
    const sampleMin = 8;
    const raw = form.baseFare + sampleKm * form.perKm + sampleMin * form.perMin;
    return Math.max(form.minFare, raw);
  }, [form.baseFare, form.perKm, form.perMin, form.minFare]);

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Vehicle Categories</h1>
          <p className="mt-0.5 text-sm text-slate-500">
            Create and manage ride categories shown to customers & operators (e.g. Bellerue Taxi, Comfort Sedan, Van XL)
          </p>
        </div>

        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#133A28] px-4 py-2.5 text-xs font-semibold text-white shadow-sm transition hover:bg-[#0f2f20]"
        >
          + Add Category
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="flex items-center gap-4 rounded-2xl border border-slate-200/80 bg-[#F7FAF8] p-4 shadow-sm">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-100/80 text-[#133A28]">
            <CarIcon className="h-5 w-5" />
          </div>
          <div>
            <p className="text-2xl font-bold text-slate-900">{stats.total}</p>
            <p className="text-xs font-medium text-slate-500">Total Categories</p>
          </div>
        </div>

        <div className="flex items-center gap-4 rounded-2xl border border-emerald-200/70 bg-[#EEF7F1] p-4 shadow-sm">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#15803D] text-white">
            <CheckCircleIcon className="h-5 w-5" />
          </div>
          <div>
            <p className="text-2xl font-bold text-slate-900">{stats.active}</p>
            <p className="text-xs font-medium text-slate-600">Active Categories</p>
          </div>
        </div>

        <div className="flex items-center gap-4 rounded-2xl border border-amber-200/70 bg-[#FFF8EE] p-4 shadow-sm">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-amber-100 text-amber-600">
            <ClockIcon className="h-5 w-5" />
          </div>
          <div>
            <p className="text-2xl font-bold text-slate-900">{stats.inactive}</p>
            <p className="text-xs font-medium text-slate-600">Inactive Categories</p>
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[900px] text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50/80 text-xs font-semibold text-slate-600">
              <tr>
                <th className="px-4 py-3.5">#</th>
                <th className="px-4 py-3.5">Category</th>
                <th className="px-4 py-3.5">Seats</th>
                <th className="px-4 py-3.5">Base Fare</th>
                <th className="px-4 py-3.5">Per KM</th>
                <th className="px-4 py-3.5">Per Min</th>
                <th className="px-4 py-3.5">Min Fare</th>
                <th className="px-4 py-3.5">Commission</th>
                <th className="px-4 py-3.5">Vehicles</th>
                <th className="px-4 py-3.5">Status</th>
                <th className="px-4 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={11} className="px-4 py-10 text-center text-sm text-slate-500">
                    Loading vehicle categories...
                  </td>
                </tr>
              ) : loadError ? (
                <tr>
                  <td colSpan={11} className="px-4 py-10 text-center text-sm text-rose-600">
                    {loadError}
                  </td>
                </tr>
              ) : categories.length === 0 ? (
                <tr>
                  <td colSpan={11} className="px-4 py-12 text-center text-sm text-slate-500">
                    No vehicle categories yet. Click <span className="font-semibold text-[#133A28]">+ Add Category</span> to create one.
                  </td>
                </tr>
              ) : (
                categories.map((cat) => (
                  <tr key={cat.id} className="transition hover:bg-slate-50/70">
                    <td className="px-4 py-3 text-xs font-semibold text-slate-500">{cat.sortOrder}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        {cat.image ? (
                          <img
                            src={imageHref(cat.image)}
                            alt={cat.name}
                            className="h-11 w-16 shrink-0 rounded-xl border border-slate-200 bg-slate-50 object-contain p-1"
                          />
                        ) : (
                          <div className="flex h-11 w-16 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-[#EEF7F1] text-[#133A28]">
                            <CarIcon className="h-5 w-5" />
                          </div>
                        )}
                        <div>
                          <p className="font-semibold text-slate-900">{cat.name}</p>
                          <p className="text-xs text-slate-500">{cat.description || '—'}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-xs font-medium text-slate-700">
                      {cat.minSeats}–{cat.maxSeats} seats
                    </td>
                    <td className="px-4 py-3 text-xs font-medium text-slate-800">{eur(Number(cat.baseFare))}</td>
                    <td className="px-4 py-3 text-xs font-medium text-slate-800">{eur(Number(cat.perKm))}</td>
                    <td className="px-4 py-3 text-xs font-medium text-slate-800">{eur(Number(cat.perMin))}</td>
                    <td className="px-4 py-3 text-xs font-medium text-slate-800">{eur(Number(cat.minFare))}</td>
                    <td className="px-4 py-3 text-xs font-semibold text-[#133A28]">
                      {Number(cat.commissionPercent ?? 0)}%
                    </td>
                    <td className="px-4 py-3 text-xs font-medium text-slate-700">
                      {cat._count?.vehicles ?? 0}
                    </td>
                    <td className="px-4 py-3">
                      <button
                        type="button"
                        onClick={() => void toggleActive(cat)}
                        className={`rounded-full px-2.5 py-1 text-[11px] font-semibold transition ${
                          cat.isActive
                            ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                            : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                        }`}
                      >
                        {cat.isActive ? 'Active' : 'Inactive'}
                      </button>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => openEdit(cat)}
                          className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleDelete(cat)}
                          className="rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1 text-xs font-medium text-rose-700 hover:bg-rose-100"
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create / Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4">
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  {editing ? `Edit Category — ${editing.name}` : 'Create Vehicle Category'}
                </h2>
                <p className="text-xs text-slate-500">
                  Configure image, seats, and pricing rules for the customer ride picker.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-lg px-2 py-1 text-sm text-slate-500 hover:bg-slate-100"
              >
                ✕
              </button>
            </div>

            {/* Live Ride Card Preview */}
            <div className="mb-5 rounded-2xl border border-[#133A28]/20 bg-[#F4F9F5] p-3.5">
              <p className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                Customer App Preview
              </p>
              <div className="flex items-center justify-between gap-3 rounded-xl border border-[#133A28] bg-white px-4 py-3 shadow-xs">
                <div className="flex items-center gap-3">
                  {previewUrl ? (
                    <img
                      src={previewUrl}
                      alt={form.name || 'Category preview'}
                      className="h-12 w-16 rounded-lg object-contain"
                    />
                  ) : (
                    <div className="flex h-12 w-16 items-center justify-center rounded-lg bg-[#EEF7F1] text-[#133A28]">
                      <CarIcon className="h-6 w-6" />
                    </div>
                  )}
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-bold text-slate-900">
                        {form.name || 'Category Name'}
                      </span>
                      <span className="rounded-full bg-[#A6E234] px-2 py-0.5 text-[10px] font-bold text-[#133A28]">
                        2 min
                      </span>
                    </div>
                    <p className="text-xs text-slate-500">
                      {(form.description || 'Short description')} · {form.minSeats}–{form.maxSeats} seats
                    </p>
                  </div>
                </div>
                <span className="text-base font-bold text-[#133A28]">{eur(previewEstimate)}</span>
              </div>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">Category Name *</label>
                  <input
                    type="text"
                    required
                    value={form.name}
                    onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                    placeholder="e.g. Bellerue Taxi"
                    className="h-10 w-full rounded-xl border border-slate-200 px-3 text-sm outline-none focus:border-[#133A28]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">Sort Order</label>
                  <input
                    type="number"
                    min={0}
                    value={form.sortOrder}
                    onChange={(e) => setForm((p) => ({ ...p, sortOrder: Number(e.target.value) }))}
                    className="h-10 w-full rounded-xl border border-slate-200 px-3 text-sm outline-none focus:border-[#133A28]"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Description</label>
                <input
                  type="text"
                  value={form.description ?? ''}
                  onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
                  placeholder="e.g. Licensed Brussels taxi"
                  className="h-10 w-full rounded-xl border border-slate-200 px-3 text-sm outline-none focus:border-[#133A28]"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Category Image (PNG / JPG)</label>
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={(e) => handleFileChange(e.target.files?.[0] ?? null)}
                  className="block w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-[#EEF7F1] file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-[#133A28]"
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">Min Seats</label>
                  <input
                    type="number"
                    min={1}
                    max={20}
                    value={form.minSeats}
                    onChange={(e) => setForm((p) => ({ ...p, minSeats: Number(e.target.value) }))}
                    className="h-10 w-full rounded-xl border border-slate-200 px-3 text-sm outline-none focus:border-[#133A28]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">Max Seats</label>
                  <input
                    type="number"
                    min={1}
                    max={20}
                    value={form.maxSeats}
                    onChange={(e) => setForm((p) => ({ ...p, maxSeats: Number(e.target.value) }))}
                    className="h-10 w-full rounded-xl border border-slate-200 px-3 text-sm outline-none focus:border-[#133A28]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">Commission (%)</label>
                  <input
                    type="number"
                    step="0.1"
                    min={0}
                    max={100}
                    value={form.commissionPercent}
                    onChange={(e) => setForm((p) => ({ ...p, commissionPercent: Number(e.target.value) }))}
                    className="h-10 w-full rounded-xl border border-slate-200 px-3 text-sm outline-none focus:border-[#133A28]"
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-4">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">Base Fare (€)</label>
                  <input
                    type="number"
                    step="0.01"
                    min={0}
                    value={form.baseFare}
                    onChange={(e) => setForm((p) => ({ ...p, baseFare: Number(e.target.value) }))}
                    className="h-10 w-full rounded-xl border border-slate-200 px-3 text-sm outline-none focus:border-[#133A28]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">Per KM (€)</label>
                  <input
                    type="number"
                    step="0.01"
                    min={0}
                    value={form.perKm}
                    onChange={(e) => setForm((p) => ({ ...p, perKm: Number(e.target.value) }))}
                    className="h-10 w-full rounded-xl border border-slate-200 px-3 text-sm outline-none focus:border-[#133A28]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">Per Min (€)</label>
                  <input
                    type="number"
                    step="0.01"
                    min={0}
                    value={form.perMin}
                    onChange={(e) => setForm((p) => ({ ...p, perMin: Number(e.target.value) }))}
                    className="h-10 w-full rounded-xl border border-slate-200 px-3 text-sm outline-none focus:border-[#133A28]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">Min Fare (€)</label>
                  <input
                    type="number"
                    step="0.01"
                    min={0}
                    value={form.minFare}
                    onChange={(e) => setForm((p) => ({ ...p, minFare: Number(e.target.value) }))}
                    className="h-10 w-full rounded-xl border border-slate-200 px-3 text-sm outline-none focus:border-[#133A28]"
                  />
                </div>
              </div>

              <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-slate-700">
                <input
                  type="checkbox"
                  checked={form.isActive}
                  onChange={(e) => setForm((p) => ({ ...p, isActive: e.target.checked }))}
                  className="h-4 w-4 rounded border-slate-300 text-[#133A28] focus:ring-[#133A28]"
                />
                Active (visible in customer & operator apps)
              </label>

              <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl bg-[#133A28] px-5 py-2 text-xs font-semibold text-white hover:bg-[#0f2f20] disabled:opacity-60"
                >
                  {saving ? 'Saving...' : editing ? 'Save Changes' : 'Create Category'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
