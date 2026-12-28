import { useMemo, useState } from 'react';
import { toast } from 'sonner';
import {
  BarChartIcon,
  CalendarIcon,
  CarIcon,
  ChevronDownIcon,
  FileTextIcon,
  SearchIcon,
  UsersIcon,
} from '../common/Icons';
import { useData } from '../../store';
import { beDate } from '../../utils/date';
import { summarise } from '../../utils/revenue';

interface ReportHistoryItem {
  id: string;
  type: string;
  operatorLabel: string;
  operatorId: string;
  generatedOn: string;
  format: 'CSV' | 'PDF';
}

const REPORT_META: Record<string, { subtitle: string; icon: JSX.Element }> = {
  Revenue: { subtitle: 'Fares, earnings and fees', icon: <BarChartIcon className="h-5 w-5" /> },
  Trips: { subtitle: 'Routes, distances and status', icon: <CarIcon className="h-5 w-5" /> },
  Operators: { subtitle: 'Company performance', icon: <UsersIcon className="h-5 w-5" /> },
  Drivers: { subtitle: 'Trips and driver earnings', icon: <UsersIcon className="h-5 w-5" /> },
  Vehicles: { subtitle: 'Fleet usage and mileage', icon: <CarIcon className="h-5 w-5" /> },
  Documents: { subtitle: 'Verification and expiry dates', icon: <FileTextIcon className="h-5 w-5" /> },
};

export function ReportView({ types, operatorId }: { types: string[]; operatorId?: string }) {
  const d = useData();
  const availableTypes = useMemo(
    () => (types.includes('Documents') ? types : [...types, 'Documents']),
    [types]
  );

  const [selectedType, setSelectedType] = useState(
    availableTypes.includes('Revenue') ? 'Revenue' : availableTypes[0]
  );
  const [dateRange, setDateRange] = useState('dec2026');
  const [selectedOperator, setSelectedOperator] = useState(operatorId ?? 'ALL');
  const [format, setFormat] = useState<'CSV' | 'PDF'>('CSV');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const pageSize = 4;

  const [history, setHistory] = useState<ReportHistoryItem[]>([
    {
      id: 'RPT-1',
      type: 'Revenue',
      operatorLabel: operatorId
        ? d.operators.find((o) => o.id === operatorId)?.name ?? operatorId
        : 'All operators',
      operatorId: operatorId ?? 'ALL',
      generatedOn: '28/12/2026, 10:42',
      format: 'CSV',
    },
    {
      id: 'RPT-2',
      type: 'Trips',
      operatorLabel: d.operators[0]?.name ?? 'Senne Mobility BV',
      operatorId: d.operators[0]?.id ?? 'ALL',
      generatedOn: '28/12/2026, 09:15',
      format: 'PDF',
    },
    {
      id: 'RPT-3',
      type: 'Drivers',
      operatorLabel: d.operators[1]?.name ?? 'Schelde Transport NV',
      operatorId: d.operators[1]?.id ?? 'ALL',
      generatedOn: '27/12/2026, 16:30',
      format: 'CSV',
    },
    {
      id: 'RPT-4',
      type: 'Vehicles',
      operatorLabel: d.operators[2]?.name ?? 'Leie Shuttle SRL',
      operatorId: d.operators[2]?.id ?? 'ALL',
      generatedOn: '26/12/2026, 14:20',
      format: 'PDF',
    },
  ]);

  const driverName = (id: string) => d.drivers.find((x) => x.id === id)?.name ?? id;
  const operatorName = (id: string) => d.operators.find((x) => x.id === id)?.name ?? id;

  const buildCsvFor = (type: string, opScope: string) => {
    const scope = <T extends { operatorId: string }>(list: T[]) =>
      opScope === 'ALL' ? list : list.filter((x) => x.operatorId === opScope);

    const trips = scope(d.trips);
    const done = trips.filter((t) => t.status === 'COMPLETED');

    if (type === 'Trips') {
      const headers = ['Trip ID', 'Date', 'Driver', 'Pickup', 'Destination', 'Amount EUR', 'Status'];
      const rows = trips.map((t) => [t.id, beDate(t.date), driverName(t.driverId), t.pickup, t.destination, t.amount, t.status]);
      return { headers, rows };
    }
    if (type === 'Vehicles') {
      const headers = ['Plate', 'Model', 'Fuel', 'Seats', 'Status'];
      const rows = scope(d.vehicles).map((v) => [v.plate, v.model, v.fuel, v.seats, v.status]);
      return { headers, rows };
    }
    if (type === 'Drivers') {
      const headers = ['Driver', 'Completed trips', 'km', 'Gross EUR', 'Driver EUR'];
      const ids = Array.from(new Set(scope(d.memberships).map((m) => m.driverId)));
      const rows = ids.map((id) => {
        const list = done.filter((t) => t.driverId === id);
        return [
          driverName(id),
          list.length,
          list.reduce((s, t) => s + t.km, 0),
          list.reduce((s, t) => s + t.amount, 0),
          list.reduce((s, t) => s + t.driverEarning, 0),
        ];
      });
      return { headers, rows };
    }
    if (type === 'Operators') {
      const headers = ['Operator', 'City', 'Status', 'Completed trips', 'Gross EUR'];
      const rows = d.operators.map((o) => {
        const list = done.filter((t) => t.operatorId === o.id);
        return [o.name, o.city, o.status, list.length, list.reduce((s, t) => s + t.amount, 0)];
      });
      return { headers, rows };
    }
    if (type === 'Documents') {
      const headers = ['Document', 'File', 'Uploaded', 'Expiry', 'Status'];
      const rows = scope(d.documents).map((doc) => [doc.type, doc.name, beDate(doc.uploaded), doc.expiry || '-', doc.status]);
      return { headers, rows };
    }
    const headers = ['Operator', 'Completed trips', 'Gross EUR', 'Driver EUR', 'Platform fee EUR', 'Operator EUR'];
    const rows = summarise(trips, (t) => t.operatorId).map((g) => [
      operatorName(g.id),
      g.trips,
      g.gross,
      g.driver,
      g.fee,
      g.operator,
    ]);
    return { headers, rows };
  };

  const downloadItem = (item: ReportHistoryItem) => {
    const { headers, rows } = buildCsvFor(item.type, item.operatorId);
    const csv = [headers, ...rows]
      .map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(','))
      .join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${item.type.toLowerCase()}-report.${item.format.toLowerCase() === 'pdf' ? 'csv' : 'csv'}`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success(`Downloaded ${item.type} report (${item.format})`);
  };

  const generateReport = () => {
    const opScope = operatorId ?? selectedOperator;
    const opLabel = opScope === 'ALL' ? 'All operators' : operatorName(opScope);
    const now = new Date();
    const hh = String(now.getHours()).padStart(2, '0');
    const mm = String(now.getMinutes()).padStart(2, '0');
    const item: ReportHistoryItem = {
      id: `RPT-${history.length + 1}`,
      type: selectedType,
      operatorLabel: opLabel,
      operatorId: opScope,
      generatedOn: `28/12/2026, ${hh}:${mm}`,
      format,
    };
    setHistory((prev) => [item, ...prev]);
    setPage(1);
    toast.success(`${selectedType} report generated (${format})`);
  };

  const filteredHistory = useMemo(() => {
    const q = search.trim().toLowerCase();
    return history.filter(
      (h) => !q || `${h.type} ${h.operatorLabel} ${h.format}`.toLowerCase().includes(q)
    );
  }, [history, search]);

  const totalPages = Math.max(1, Math.ceil(filteredHistory.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paged = useMemo(
    () => filteredHistory.slice((safePage - 1) * pageSize, safePage * pageSize),
    [filteredHistory, safePage]
  );

  return (
    <div className="space-y-5">
      {/* Breadcrumb & Title */}
      <div>
        <p className="text-xs font-medium text-slate-500">
          Bellerue / <span className="font-semibold text-slate-800">Reports</span>
        </p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">Reports</h1>
      </div>

      {/* Create Report Card */}
      <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-sm">
        <h2 className="mb-4 text-base font-bold text-slate-900">Create report</h2>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {availableTypes.map((typeKey) => {
            const meta = REPORT_META[typeKey] ?? {
              subtitle: 'Summary export',
              icon: <FileTextIcon className="h-5 w-5" />,
            };
            const active = selectedType === typeKey;
            return (
              <button
                key={typeKey}
                type="button"
                onClick={() => setSelectedType(typeKey)}
                className={`flex items-start justify-between rounded-2xl border p-4 text-left transition ${
                  active
                    ? 'border-[#133A28] bg-[#EEF7F1]'
                    : 'border-slate-200 bg-white hover:border-slate-300'
                }`}
              >
                <div className="flex items-center gap-3">
                  <div
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                      active ? 'bg-[#DDF0D6] text-[#133A28]' : 'bg-[#F3F8F5] text-[#133A28]'
                    }`}
                  >
                    {meta.icon}
                  </div>
                  <div>
                    <p className="text-sm font-bold text-slate-900">{typeKey}</p>
                    <p className="text-xs text-slate-500">{meta.subtitle}</p>
                  </div>
                </div>
                <span
                  className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full border ${
                    active ? 'border-[#133A28]' : 'border-slate-300'
                  }`}
                >
                  {active && <span className="h-2 w-2 rounded-full bg-[#133A28]" />}
                </span>
              </button>
            );
          })}
        </div>

        {/* Filters & Generate */}
        <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4 lg:items-end">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700">Date range</label>
            <div className="relative">
              <CalendarIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
              <select
                aria-label="Report date range"
                value={dateRange}
                onChange={(e) => setDateRange(e.target.value)}
                className="h-10 w-full appearance-none rounded-xl border border-slate-200 bg-white pl-9 pr-8 text-xs font-medium text-slate-700 outline-none focus:border-[#133A28]"
              >
                <option value="dec2026">01/12/2026 – 28/12/2026</option>
                <option value="30d">Last 30 days</option>
                <option value="all">All time</option>
              </select>
              <ChevronDownIcon className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            </div>
          </div>

          {!operatorId && (
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">Operator</label>
              <div className="relative">
                <select
                  aria-label="Report operator"
                  value={selectedOperator}
                  onChange={(e) => setSelectedOperator(e.target.value)}
                  className="h-10 w-full appearance-none rounded-xl border border-slate-200 bg-white pl-3.5 pr-8 text-xs font-medium text-slate-700 outline-none focus:border-[#133A28]"
                >
                  <option value="ALL">All operators</option>
                  {d.operators.map((op) => (
                    <option key={op.id} value={op.id}>
                      {op.name}
                    </option>
                  ))}
                </select>
                <ChevronDownIcon className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              </div>
            </div>
          )}

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700">Format</label>
            <div className="relative">
              <select
                aria-label="Report format"
                value={format}
                onChange={(e) => setFormat(e.target.value as 'CSV' | 'PDF')}
                className="h-10 w-full appearance-none rounded-xl border border-slate-200 bg-white pl-3.5 pr-8 text-xs font-medium text-slate-700 outline-none focus:border-[#133A28]"
              >
                <option value="CSV">CSV</option>
                <option value="PDF">PDF</option>
              </select>
              <ChevronDownIcon className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            </div>
          </div>

          <button
            type="button"
            onClick={generateReport}
            className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-[#A6E234] px-5 text-xs font-bold text-[#133A28] shadow-xs transition hover:bg-[#97d428]"
          >
            <FileTextIcon className="h-4 w-4" />
            Generate report
          </button>
        </div>
      </div>

      {/* Report History Card */}
      <div className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 p-5">
          <h2 className="text-base font-bold text-slate-900">Report history</h2>
          <div className="relative w-full sm:w-64">
            <SearchIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search reports"
              className="h-9 w-full rounded-xl border border-slate-200 bg-white pl-9 pr-3 text-xs text-slate-700 outline-none focus:border-[#133A28]"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[700px] text-left text-sm">
            <thead className="bg-[#EEF5F0] text-xs font-semibold text-slate-700">
              <tr>
                <th className="px-5 py-3">Report</th>
                <th className="px-5 py-3">Operator</th>
                <th className="px-5 py-3">Generated on</th>
                <th className="px-5 py-3">Format</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {paged.map((item) => (
                <tr key={item.id} className="transition hover:bg-slate-50/70">
                  <td className="px-5 py-3.5">
                    <div className="flex items-center gap-2.5 font-semibold text-slate-900">
                      <FileTextIcon className="h-4 w-4 text-[#133A28]" />
                      <span>{item.type}</span>
                    </div>
                  </td>
                  <td className="px-5 py-3.5 text-slate-700">{item.operatorLabel}</td>
                  <td className="px-5 py-3.5 text-xs text-slate-600">{item.generatedOn}</td>
                  <td className="px-5 py-3.5 text-xs font-semibold text-slate-800">{item.format}</td>
                  <td className="px-5 py-3.5">
                    <span className="inline-flex rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
                      ✓ Ready
                    </span>
                  </td>
                  <td className="px-5 py-3.5 text-right">
                    <button
                      type="button"
                      onClick={() => downloadItem(item)}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-slate-700 hover:text-[#133A28]"
                    >
                      ↓ Download
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 px-5 py-3 text-xs text-slate-500">
          <span>
            Showing {filteredHistory.length === 0 ? 0 : (safePage - 1) * pageSize + 1}–
            {Math.min(safePage * pageSize, filteredHistory.length)} of {filteredHistory.length} reports
          </span>
          <div className="flex items-center gap-1">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="flex h-7 w-7 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 disabled:opacity-40"
            >
              ‹
            </button>
            {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setPage(p)}
                className={`flex h-7 w-7 items-center justify-center rounded-lg text-xs font-semibold ${
                  p === safePage
                    ? 'bg-[#133A28] text-white'
                    : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                {p}
              </button>
            ))}
            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="flex h-7 w-7 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 disabled:opacity-40"
            >
              ›
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
