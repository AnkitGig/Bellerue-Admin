import { useMemo, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import { paths } from '../../../../app/router/paths';
import {
  CarIcon,
  ChevronDownIcon,
  ClockIcon,
  SearchIcon,
} from '../../../../components/common/Icons';
import { Pagination } from '../../../../components/data-table/Pagination';
import { useUiText } from '../../../../i18n/useUiText';
import { useData } from '../../../../store';
import { useAuth } from '../../../../store/authStore';
import { beDate, today } from '../../../../utils/date';
import { assignmentService } from '../services/assignmentService';

function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? '')
    .join('');
}

export function VehicleAssignments() {
  const tr = useUiText();
  const operatorId = useAuth((s) => s.user?.operatorId) ?? '';
  const d = useData();
  const [form, setForm] = useState({ driverId: '', vehicleId: '', start: today(), end: '' });
  const [message, setMessage] = useState('');
  const [isError, setIsError] = useState(false);
  const [search, setSearch] = useState('');
  const [sortAsc, setSortAsc] = useState(true);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const approvedDrivers = useMemo(
    () => d.memberships.filter((m) => m.operatorId === operatorId && m.status === 'APPROVED'),
    [d.memberships, operatorId]
  );

  const approvedVehicles = useMemo(
    () => d.vehicles.filter((v) => v.operatorId === operatorId && v.status === 'APPROVED'),
    [d.vehicles, operatorId]
  );

  const nameOf = (id: string) => d.drivers.find((x) => x.id === id)?.name ?? '';
  const vehicleOf = (id: string) => d.vehicles.find((x) => x.id === id);

  const history = useMemo(() => {
    const q = search.trim().toLowerCase();
    return d.assignments
      .filter((a) => a.operatorId === operatorId)
      .filter((a) => {
        if (!q) return true;
        const drvName = nameOf(a.driverId);
        const plate = vehicleOf(a.vehicleId)?.plate ?? '';
        const model = vehicleOf(a.vehicleId)?.model ?? '';
        return `${drvName} ${plate} ${model}`.toLowerCase().includes(q);
      })
      .sort((a, b) => {
        const na = nameOf(a.driverId);
        const nb = nameOf(b.driverId);
        return sortAsc ? na.localeCompare(nb) : nb.localeCompare(na);
      });
  }, [d.assignments, d.drivers, d.vehicles, operatorId, search, sortAsc]);

  const totalPages = Math.max(1, Math.ceil(history.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paged = useMemo(
    () => history.slice((safePage - 1) * pageSize, safePage * pageSize),
    [history, safePage]
  );

  const activeCount = useMemo(
    () => history.filter((a) => a.start <= today() && (!a.end || a.end > today())).length,
    [history]
  );

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setIsError(false);
    try {
      const res = await assignmentService.assign({ ...form, operatorId });
      setMessage(res.message);
      toast.success(res.message);
      setForm({ driverId: '', vehicleId: '', start: today(), end: '' });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Request failed';
      setIsError(true);
      setMessage(msg);
      toast.error(msg);
    }
  };

  const handleEnd = async (id: string) => {
    const res = await assignmentService.end(id);
    toast.success(res.message);
  };

  const handleCancel = async (id: string) => {
    const res = await assignmentService.cancel(id);
    toast.success(res.message);
  };

  const exportCsv = () => {
    const header = ['Driver', 'Vehicle', 'Start', 'End', 'Status'];
    const lines = history.map((a) => {
      const ongoing = a.start <= today() && (!a.end || a.end > today());
      return [
        nameOf(a.driverId),
        vehicleOf(a.vehicleId)?.plate ?? a.vehicleId,
        beDate(a.start),
        a.end ? beDate(a.end) : 'Ongoing',
        ongoing ? 'Active' : 'Completed',
      ]
        .map((c) => `"${c.replace(/"/g, '""')}"`)
        .join(',');
    });
    const blob = new Blob([[header.join(','), ...lines].join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'vehicle-assignments.csv';
    a.click();
    URL.revokeObjectURL(url);
    toast.success('Assignments CSV exported');
  };

  return (
    <div className="space-y-6">
      {/* Breadcrumb & Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-medium text-slate-500">
            <Link to={paths.operator.dashboard} className="text-[#15803D] hover:underline">
              Overview
            </Link>{' '}
            / <span className="text-slate-600">Assignments</span>
          </p>
          <div className="mt-1 flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-bold tracking-tight text-[#133A28]">Vehicle assignments</h1>
            <span className="rounded-full bg-[#E6F1E9] px-3 py-0.5 text-xs font-semibold text-[#133A28]">
              {activeCount} active
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={exportCsv}
          className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-[#A6E234] px-4 text-xs font-bold text-[#133A28] shadow-xs transition hover:bg-[#97d428]"
        >
          ↓ Export CSV
        </button>
      </div>

      {/* Assign Vehicle Form Card */}
      <form
        onSubmit={submit}
        className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-sm"
      >
        <h2 className="mb-4 flex items-center gap-2.5 text-base font-bold text-[#133A28]">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#EEF7F1] text-[#133A28]">
            <CarIcon className="h-4 w-4" />
          </span>
          {tr('Assign vehicle')}
        </h2>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <label className="block space-y-1.5 text-xs font-semibold text-slate-700">
            <span>{tr('Driver')}</span>
            <div className="relative">
              <select
                required
                value={form.driverId}
                onChange={(e) => setForm({ ...form, driverId: e.target.value })}
                className="h-10 w-full appearance-none rounded-xl border border-slate-200 bg-white pl-3.5 pr-8 text-sm font-normal text-slate-900 outline-none focus:border-[#133A28]"
              >
                <option value="">{tr('Select driver')}</option>
                {approvedDrivers.map((m) => (
                  <option key={m.id} value={m.driverId}>
                    {nameOf(m.driverId)}
                  </option>
                ))}
              </select>
              <ChevronDownIcon className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            </div>
          </label>

          <label className="block space-y-1.5 text-xs font-semibold text-slate-700">
            <span>{tr('Vehicle')}</span>
            <div className="relative">
              <select
                required
                value={form.vehicleId}
                onChange={(e) => setForm({ ...form, vehicleId: e.target.value })}
                className="h-10 w-full appearance-none rounded-xl border border-slate-200 bg-white pl-3.5 pr-8 text-sm font-normal text-slate-900 outline-none focus:border-[#133A28]"
              >
                <option value="">{tr('Select vehicle')}</option>
                {approvedVehicles.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.plate} — {v.model}
                  </option>
                ))}
              </select>
              <ChevronDownIcon className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            </div>
          </label>

          <label className="block space-y-1.5 text-xs font-semibold text-slate-700">
            <span>{tr('Start date')}</span>
            <input
              type="date"
              required
              value={form.start}
              onChange={(e) => setForm({ ...form, start: e.target.value })}
              className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm font-normal text-slate-900 outline-none focus:border-[#133A28]"
            />
          </label>

          <label className="block space-y-1.5 text-xs font-semibold text-slate-700">
            <span>{tr('End date (optional)')}</span>
            <input
              type="date"
              min={form.start}
              value={form.end}
              onChange={(e) => setForm({ ...form, end: e.target.value })}
              className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm font-normal text-slate-900 outline-none focus:border-[#133A28]"
            />
          </label>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <p role="status" className={`text-xs font-medium ${isError ? 'text-rose-700' : 'text-emerald-700'}`}>
            {message}
          </p>
          <button
            type="submit"
            className="inline-flex h-10 items-center justify-center rounded-xl bg-[#133A28] px-5 text-xs font-semibold text-white shadow-xs transition hover:bg-[#0f2f20]"
          >
            {tr('Assign vehicle')}
          </button>
        </div>
      </form>

      {/* Assignment History Card */}
      <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-sm">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h2 className="flex items-center gap-2.5 text-base font-bold text-[#133A28]">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#EEF7F1] text-[#133A28]">
              <ClockIcon className="h-4 w-4" />
            </span>
            Assignment history
            <span className="rounded-full bg-[#EEF5F0] px-2.5 py-0.5 text-xs font-semibold text-slate-600">
              {history.length} {history.length === 1 ? 'record' : 'records'}
            </span>
          </h2>

          <div className="relative w-full sm:w-64">
            <SearchIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search by driver or plate"
              className="h-9 w-full rounded-xl border border-slate-200 bg-white pl-9 pr-3 text-xs text-slate-700 outline-none focus:border-[#133A28]"
            />
          </div>
        </div>

        <div className="overflow-x-auto rounded-xl border border-slate-100">
          <table className="w-full min-w-[740px] text-left text-sm">
            <thead className="bg-[#EEF5F0] text-xs font-semibold text-slate-700">
              <tr>
                <th className="px-4 py-3">#</th>
                <th className="px-4 py-3">
                  <button
                    type="button"
                    onClick={() => setSortAsc((v) => !v)}
                    className="inline-flex items-center gap-1 hover:text-[#133A28]"
                  >
                    Driver <span className="text-[11px]">{sortAsc ? '↑' : '↓'}</span>
                  </button>
                </th>
                <th className="px-4 py-3">Vehicle</th>
                <th className="px-4 py-3">Start</th>
                <th className="px-4 py-3">End</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {paged.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-10 text-center text-sm text-slate-500">
                    No assignments found.
                  </td>
                </tr>
              ) : (
                paged.map((a, idx) => {
                  const drvName = nameOf(a.driverId);
                  const veh = vehicleOf(a.vehicleId);
                  const ongoing = a.start <= today() && (!a.end || a.end > today());
                  const scheduled = a.start > today();

                  return (
                    <tr key={a.id} className="transition hover:bg-slate-50/70">
                      <td className="px-4 py-3.5 text-xs font-medium text-slate-500">
                        {(safePage - 1) * pageSize + idx + 1}
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-2.5">
                          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#E3F1E8] text-xs font-bold text-[#133A28]">
                            {initials(drvName || a.driverId)}
                          </span>
                          <span className="font-semibold text-slate-900">{drvName}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3.5">
                        <p className="font-semibold text-slate-900">{veh?.plate ?? a.vehicleId}</p>
                        {veh?.model && <p className="text-xs text-slate-500">{veh.model}</p>}
                      </td>
                      <td className="px-4 py-3.5 text-xs text-slate-700">{beDate(a.start)}</td>
                      <td className="px-4 py-3.5 text-xs text-slate-700">{a.end ? beDate(a.end) : 'Ongoing'}</td>
                      <td className="px-4 py-3.5">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                            ongoing
                              ? 'bg-emerald-50 text-emerald-700'
                              : scheduled
                                ? 'bg-sky-50 text-sky-700'
                                : 'bg-slate-100 text-slate-600'
                          }`}
                        >
                          {ongoing ? 'Active' : scheduled ? 'Scheduled' : 'Completed'}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        {ongoing ? (
                          <button
                            type="button"
                            onClick={() => void handleEnd(a.id)}
                            className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                          >
                            {tr('End today')}
                          </button>
                        ) : scheduled ? (
                          <button
                            type="button"
                            onClick={() => void handleCancel(a.id)}
                            className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                          >
                            Cancel
                          </button>
                        ) : (
                          <span className="text-xs text-slate-400">—</span>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        <div className="mt-2">
          <Pagination
            page={safePage}
            pageSize={pageSize}
            total={history.length}
            label="assignments"
            onPageChange={setPage}
            onPageSizeChange={setPageSize}
          />
        </div>
      </div>
    </div>
  );
}
