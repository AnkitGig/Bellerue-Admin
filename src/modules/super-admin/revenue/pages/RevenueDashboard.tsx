import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Area,
  AreaChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { toast } from 'sonner';
import {
  BarChartIcon,
  CalendarIcon,
  ChevronDownIcon,
  SearchIcon,
  UsersIcon,
} from '../../../../components/common/Icons';
import { useUiText } from '../../../../i18n/useUiText';
import { useData } from '../../../../store';
import { eur } from '../../../../utils/currency';
import { summarise } from '../../../../utils/revenue';

function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? '')
    .join('');
}

export function RevenueDashboard() {
  const tr = useUiText();
  const { trips, operators } = useData();
  const [dateRange, setDateRange] = useState('dec2026');
  const [chartMode, setChartMode] = useState<'daily' | 'monthly'>('daily');
  const [search, setSearch] = useState('');

  const byOperator = useMemo(
    () =>
      summarise(trips, (t) => t.operatorId).map((row) => ({
        ...row,
        name: operators.find((o) => o.id === row.id)?.name ?? row.id,
      })),
    [trips, operators]
  );

  const totals = useMemo(
    () =>
      byOperator.reduce(
        (acc, r) => ({
          trips: acc.trips + r.trips,
          gross: acc.gross + r.gross,
          driver: acc.driver + r.driver,
          operator: acc.operator + r.operator,
          fee: acc.fee + r.fee,
        }),
        { trips: 0, gross: 0, driver: 0, operator: 0, fee: 0 }
      ),
    [byOperator]
  );

  const chartData = useMemo(() => {
    const grouped = summarise(trips, (t) => (chartMode === 'daily' ? t.date : t.date.slice(0, 7)));
    return grouped
      .sort((a, b) => a.id.localeCompare(b.id))
      .map((g) => ({
        label: g.id,
        gross: g.gross,
      }));
  }, [trips, chartMode]);

  const breakdown = useMemo(() => {
    const total = Math.max(1, totals.gross);
    return [
      {
        name: 'Drivers',
        value: totals.driver,
        pct: Math.round((totals.driver / total) * 100),
        color: '#133A28',
      },
      {
        name: 'Operators',
        value: totals.operator,
        pct: Math.round((totals.operator / total) * 100),
        color: '#A6E234',
      },
      {
        name: 'Platform',
        value: totals.fee,
        pct: Math.max(0, 100 - Math.round((totals.driver / total) * 100) - Math.round((totals.operator / total) * 100)),
        color: '#94A3B8',
      },
    ];
  }, [totals]);

  const filteredOperators = useMemo(() => {
    const q = search.trim().toLowerCase();
    return byOperator.filter((r) => !q || r.name.toLowerCase().includes(q));
  }, [byOperator, search]);

  const exportCsv = () => {
    const header = ['Operator', 'Completed trips', 'Gross fares', 'Driver earnings', 'Operator earnings', 'Platform fees'];
    const lines = filteredOperators.map((r) =>
      [r.name, String(r.trips), eur(r.gross), eur(r.driver), eur(r.operator), eur(r.fee)]
        .map((c) => `"${c.replace(/"/g, '""')}"`)
        .join(',')
    );
    const blob = new Blob([[header.join(','), ...lines].join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'revenue-finance.csv';
    a.click();
    URL.revokeObjectURL(url);
    toast.success('Revenue CSV exported');
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">{tr('Revenue & Finance')}</h1>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative">
            <CalendarIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
            <select
              aria-label="Date range"
              value={dateRange}
              onChange={(e) => setDateRange(e.target.value)}
              className="h-10 appearance-none rounded-xl border border-slate-200 bg-white pl-9 pr-8 text-xs font-medium text-slate-700 shadow-xs outline-none focus:border-[#133A28]"
            >
              <option value="dec2026">01/12/2026 – 28/12/2026</option>
              <option value="30d">Last 30 days</option>
              <option value="all">All time</option>
            </select>
            <ChevronDownIcon className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
          </div>

          <button
            type="button"
            onClick={exportCsv}
            className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-[#A6E234] px-4 text-xs font-bold text-[#133A28] shadow-xs transition hover:bg-[#97d428]"
          >
            ↓ {tr('Export CSV')}
          </button>
        </div>
      </div>

      {/* 4 KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="flex items-center gap-4 rounded-2xl bg-[#133A28] p-5 text-white shadow-sm">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-white/10 text-[#A6E234]">
            <BarChartIcon className="h-6 w-6" />
          </div>
          <div>
            <p className="text-xs font-medium text-emerald-100/80">{tr('Gross fares')}</p>
            <p className="text-2xl font-bold">{eur(totals.gross)}</p>
          </div>
        </div>

        <div className="flex items-center gap-4 rounded-2xl border border-slate-200/90 bg-white p-5 shadow-sm">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#EEF7F1] text-[#133A28]">
            <UsersIcon className="h-6 w-6" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500">{tr('Driver earnings')}</p>
            <p className="text-2xl font-bold text-slate-900">{eur(totals.driver)}</p>
          </div>
        </div>

        <div className="flex items-center gap-4 rounded-2xl border border-slate-200/90 bg-white p-5 shadow-sm">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#EEF7F1] text-[#133A28]">
            <BarChartIcon className="h-6 w-6" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500">{tr('Operator earnings')}</p>
            <p className="text-2xl font-bold text-slate-900">{eur(totals.operator)}</p>
          </div>
        </div>

        <div className="flex items-center gap-4 rounded-2xl border border-slate-200/90 bg-white p-5 shadow-sm">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#EEF7F1] text-[#133A28] text-lg font-bold">
            €
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500">{tr('Platform fees')}</p>
            <p className="text-2xl font-bold text-slate-900">{eur(totals.fee)}</p>
          </div>
        </div>
      </div>

      {/* Charts Row */}
      <div className="grid gap-5 lg:grid-cols-12">
        {/* Daily Gross Fares */}
        <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-sm lg:col-span-8">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900">Daily gross fares</h2>
            <select
              aria-label="Chart granularity"
              value={chartMode}
              onChange={(e) => setChartMode(e.target.value as 'daily' | 'monthly')}
              className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 outline-none"
            >
              <option value="daily">Daily</option>
              <option value="monthly">Monthly</option>
            </select>
          </div>
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData} margin={{ top: 10, right: 12, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="grossFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#A6E234" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#A6E234" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                <Tooltip formatter={(val: number) => eur(val)} />
                <Area
                  type="monotone"
                  dataKey="gross"
                  stroke="#133A28"
                  strokeWidth={2.2}
                  fill="url(#grossFill)"
                  dot={{ r: 3.5, fill: '#133A28', strokeWidth: 0 }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Fare Breakdown Donut */}
        <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-sm lg:col-span-4">
          <h2 className="mb-4 text-base font-bold text-slate-900">Fare breakdown</h2>
          <div className="flex flex-col items-center gap-4 sm:flex-row lg:flex-col xl:flex-row">
            <div className="relative h-44 w-44 shrink-0">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={breakdown}
                    dataKey="value"
                    nameKey="name"
                    innerRadius={52}
                    outerRadius={76}
                    paddingAngle={2}
                  >
                    {breakdown.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} />
                    ))}
                  </Pie>
                </PieChart>
              </ResponsiveContainer>
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-lg font-bold text-slate-900">{eur(totals.gross)}</span>
                <span className="text-xs text-slate-500">Total</span>
              </div>
            </div>

            <ul className="w-full space-y-3 text-sm">
              {breakdown.map((b) => (
                <li key={b.name} className="flex items-center justify-between">
                  <span className="flex items-center gap-2 text-slate-700">
                    <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: b.color }} />
                    {b.name}
                  </span>
                  <span className="font-bold text-slate-900">{b.pct}%</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      {/* Revenue by Operator Table */}
      <div className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 p-5">
          <h2 className="text-base font-bold text-slate-900">{tr('Revenue by operator')}</h2>
          <div className="relative w-full sm:w-64">
            <SearchIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search operators"
              className="h-9 w-full rounded-xl border border-slate-200 bg-white pl-9 pr-3 text-xs text-slate-700 outline-none focus:border-[#133A28]"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead className="bg-[#EEF5F0] text-xs font-semibold text-slate-700">
              <tr>
                <th className="px-5 py-3">{tr('Operator')}</th>
                <th className="px-5 py-3 text-right">{tr('Completed trips')}</th>
                <th className="px-5 py-3 text-right">{tr('Gross fares')}</th>
                <th className="px-5 py-3 text-right">{tr('Driver earnings')}</th>
                <th className="px-5 py-3 text-right">{tr('Operator earnings')}</th>
                <th className="px-5 py-3 text-right">{tr('Platform fees')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredOperators.map((row) => (
                <tr key={row.id} className="transition hover:bg-slate-50/70">
                  <td className="px-5 py-3.5">
                    <Link
                      to={`/admin/revenue/${row.id}`}
                      className="flex items-center gap-3 font-semibold text-slate-900 hover:text-[#133A28]"
                    >
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#EEF7F1] text-xs font-bold text-[#133A28]">
                        {initials(row.name)}
                      </span>
                      <span>{row.name}</span>
                    </Link>
                  </td>
                  <td className="px-5 py-3.5 text-right font-medium text-slate-700">{row.trips}</td>
                  <td className="px-5 py-3.5 text-right font-semibold text-slate-900">{eur(row.gross)}</td>
                  <td className="px-5 py-3.5 text-right text-slate-700">{eur(row.driver)}</td>
                  <td className="px-5 py-3.5 text-right text-slate-700">{eur(row.operator)}</td>
                  <td className="px-5 py-3.5 text-right font-medium text-slate-900">{eur(row.fee)}</td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="bg-[#EEF5F0] font-bold text-slate-900">
                <td className="px-5 py-3.5">Total</td>
                <td className="px-5 py-3.5 text-right">{totals.trips}</td>
                <td className="px-5 py-3.5 text-right">{eur(totals.gross)}</td>
                <td className="px-5 py-3.5 text-right">{eur(totals.driver)}</td>
                <td className="px-5 py-3.5 text-right">{eur(totals.operator)}</td>
                <td className="px-5 py-3.5 text-right">{eur(totals.fee)}</td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>
    </div>
  );
}
