import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { paths } from '../../../../app/router/paths';
import {
  BarChartIcon,
  CalendarIcon,
  CarIcon,
  CheckCircleIcon,
  ChevronDownIcon,
  ClockIcon,
  FileTextIcon,
  PieChartIcon,
  UsersIcon,
  ZapIcon,
} from '../../../../components/common/Icons';
import { StatusBadge } from '../../../../components/common/StatusBadge';
import { useData } from '../../../../store';
import { useNotifications } from '../../../../store/notificationStore';
import type { Status } from '../../../../types/common.types';
import { eur } from '../../../../utils/currency';
import { operatorService } from '../../operators/services/operatorService';

type RangeKey = '7d' | '30d' | '90d' | '6m';

const RANGE_LABELS: Record<RangeKey, string> = {
  '7d': 'Last 7 days',
  '30d': 'Last 30 days',
  '90d': 'Last 90 days',
  '6m': 'Last 6 months',
};

const RANGE_MULTIPLIER: Record<RangeKey, number> = {
  '7d': 0.28,
  '30d': 1,
  '90d': 2.6,
  '6m': 4.8,
};

function SparkBars({ bars, tone }: { bars: number[]; tone: 'neutral' | 'green' | 'red' }) {
  const palette = {
    neutral: ['bg-slate-200', 'bg-[#133A28]/70'],
    green: ['bg-emerald-100', 'bg-[#A6E234]'],
    red: ['bg-rose-100', 'bg-rose-400'],
  }[tone];

  return (
    <div className="flex h-8 items-end gap-1" aria-hidden="true">
      {bars.map((h, i) => (
        <span
          key={i}
          style={{ height: `${h}%` }}
          className={`w-1.5 rounded-t-sm ${i >= bars.length - 2 ? palette[1] : palette[0]}`}
        />
      ))}
    </div>
  );
}

function OperatorDonut({
  approved,
  pending,
  suspended,
  total,
}: {
  approved: number;
  pending: number;
  suspended: number;
  total: number;
}) {
  const safeTotal = total || 1;
  const r = 46;
  const c = 2 * Math.PI * r;
  const approvedLen = (approved / safeTotal) * c;
  const pendingLen = (pending / safeTotal) * c;
  const suspendedLen = (suspended / safeTotal) * c;

  return (
    <div className="relative flex h-36 w-36 shrink-0 items-center justify-center">
      <svg viewBox="0 0 120 120" className="h-full w-full -rotate-90">
        <circle cx="60" cy="60" r={r} fill="none" stroke="#E2E8F0" strokeWidth="18" />
        {approved > 0 && (
          <circle
            cx="60"
            cy="60"
            r={r}
            fill="none"
            stroke="#133A28"
            strokeWidth="18"
            strokeDasharray={`${approvedLen} ${c - approvedLen}`}
            strokeDashoffset={0}
          />
        )}
        {pending > 0 && (
          <circle
            cx="60"
            cy="60"
            r={r}
            fill="none"
            stroke="#A6E234"
            strokeWidth="18"
            strokeDasharray={`${pendingLen} ${c - pendingLen}`}
            strokeDashoffset={-approvedLen}
          />
        )}
        {suspended > 0 && (
          <circle
            cx="60"
            cy="60"
            r={r}
            fill="none"
            stroke="#E14D3D"
            strokeWidth="18"
            strokeDasharray={`${suspendedLen} ${c - suspendedLen}`}
            strokeDashoffset={-(approvedLen + pendingLen)}
          />
        )}
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="text-2xl font-bold leading-none text-slate-900">{total}</span>
        <span className="mt-1 text-xs font-medium text-slate-500">Total</span>
      </div>
    </div>
  );
}

const AVATAR_TONES = ['bg-[#133A28]', 'bg-[#E14D3D]', 'bg-[#2563EB]', 'bg-[#0F766E]'];

export function AdminDashboard() {
  const { operators, vehicles, trips, documents } = useData();
  const notes = useNotifications((s) => s.notes);
  const [range, setRange] = useState<RangeKey>('30d');
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);

  const approvedOps = operators.filter((o) => o.status === 'APPROVED').length;
  const pendingOps = operators.filter((o) => o.status === 'PENDING' || o.status === 'UNDER_REVIEW').length;
  const suspendedOps = operators.filter((o) => o.status === 'SUSPENDED' || o.status === 'REJECTED').length;

  const pendingDocs = documents.filter((d) => !d.vehicleId && !d.driverId && (d.status === 'PENDING' || d.status === 'UNDER_REVIEW')).length;
  const pendingVehicles = vehicles.filter((v) => v.status === 'PENDING' || v.status === 'UNDER_REVIEW').length;

  const liveTripsTotal = useMemo(
    () => trips.filter((t) => t.status === 'COMPLETED').reduce((sum, t) => sum + t.amount, 0),
    [trips]
  );

  const revenueSeries = useMemo(() => {
    const scale = RANGE_MULTIPLIER[range];
    const base = [
      { month: 'Jul', amount: Math.round(192000 * scale * 0.22) },
      { month: 'Aug', amount: Math.round(258000 * scale * 0.22) },
      { month: 'Sep', amount: Math.round(208000 * scale * 0.22) },
      { month: 'Oct', amount: Math.round(274000 * scale * 0.22) },
      { month: 'Nov', amount: Math.round(291000 * scale * 0.22) },
      { month: 'Dec', amount: Math.round(332000 * scale * 0.22) + liveTripsTotal },
    ];
    return base;
  }, [range, liveTripsTotal]);

  const displayedRevenue = useMemo(
    () => Math.round(278420 * RANGE_MULTIPLIER[range]) + liveTripsTotal,
    [range, liveTripsTotal]
  );

  const pct = (n: number) => (operators.length ? ((n / operators.length) * 100).toFixed(1) : '0.0');

  const recentActivity = useMemo(() => notes.filter((n) => n.to === 'admin').slice(0, 3), [notes]);

  const handleQuickStatus = (id: string, status: Status) => {
    operatorService.setStatus(id, status, status === 'SUSPENDED' ? 'Suspended from overview' : undefined);
    setOpenMenuId(null);
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <div className="mb-1 flex items-center gap-1.5 text-xs font-medium">
            <span className="text-[#1B4B35]">Overview</span>
            <span className="text-slate-400">/</span>
            <span className="text-slate-500">Dashboard</span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Platform Overview</h1>
          <p className="mt-0.5 text-sm text-slate-500">
            Monitor operators, fleets and platform performance across Belgium.
          </p>
        </div>

        <div className="relative inline-flex items-center">
          <CalendarIcon className="pointer-events-none absolute left-3 h-4 w-4 text-slate-500" />
          <select
            aria-label="Date range"
            value={range}
            onChange={(e) => setRange(e.target.value as RangeKey)}
            className="cursor-pointer appearance-none rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-8 text-xs font-semibold text-slate-700 shadow-sm hover:bg-slate-50 focus:border-[#133A28] focus:outline-none"
          >
            {(Object.keys(RANGE_LABELS) as RangeKey[]).map((key) => (
              <option key={key} value={key}>
                {RANGE_LABELS[key]}
              </option>
            ))}
          </select>
          <ChevronDownIcon className="pointer-events-none absolute right-2.5 h-3.5 w-3.5 text-slate-400" />
        </div>
      </div>

      {/* 4 KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="card flex items-end justify-between p-5">
          <div>
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#EEF3F0] text-[#133A28]">
                <UsersIcon className="h-4 w-4" />
              </span>
              <span className="text-xs font-medium text-slate-500">Total Operators</span>
            </div>
            <div className="mt-3 text-3xl font-bold tracking-tight text-slate-900">{operators.length}</div>
            <div className="mt-1 text-xs font-semibold text-emerald-700">↑ +12.8%</div>
          </div>
          <SparkBars bars={[35, 48, 42, 60, 55, 76, 88]} tone="neutral" />
        </div>

        <div className="card flex items-end justify-between p-5">
          <div>
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
                <CheckCircleIcon className="h-4 w-4" />
              </span>
              <span className="text-xs font-medium text-slate-500">Active Operators</span>
            </div>
            <div className="mt-3 text-3xl font-bold tracking-tight text-slate-900">{approvedOps}</div>
            <div className="mt-1 text-xs font-semibold text-emerald-700">↑ +8.1%</div>
          </div>
          <SparkBars bars={[40, 45, 52, 58, 66, 78, 90]} tone="green" />
        </div>

        <div className="card flex items-end justify-between p-5">
          <div>
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-rose-50 text-rose-600">
                <ClockIcon className="h-4 w-4" />
              </span>
              <span className="text-xs font-medium text-slate-500">Pending Approvals</span>
            </div>
            <div className="mt-3 text-3xl font-bold tracking-tight text-slate-900">{pendingOps}</div>
            <div className="mt-1 text-xs font-semibold text-rose-600">↓ -10.0%</div>
          </div>
          <SparkBars bars={[32, 42, 38, 52, 68, 72, 84]} tone="red" />
        </div>

        <div className="card flex items-end justify-between p-5">
          <div>
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#EEF3F0] text-[#133A28]">
                <CarIcon className="h-4 w-4" />
              </span>
              <span className="text-xs font-medium text-slate-500">Total Vehicles</span>
            </div>
            <div className="mt-3 text-3xl font-bold tracking-tight text-slate-900">{vehicles.length}</div>
            <div className="mt-1 text-xs font-semibold text-emerald-700">↑ +8.4%</div>
          </div>
          <SparkBars bars={[38, 44, 55, 62, 70, 82, 95]} tone="neutral" />
        </div>
      </div>

      {/* Middle Row: Platform Revenue + Operator Status */}
      <div className="grid gap-5 lg:grid-cols-3">
        <section className="card p-5 lg:col-span-2">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
              <BarChartIcon className="h-4 w-4 text-[#133A28]" />
              <span>Platform Revenue</span>
            </div>
            <div className="flex items-center gap-2.5">
              <span className="text-xl font-bold tracking-tight text-slate-900">{eur(displayedRevenue)}</span>
              <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
                ↑ +14.2%
              </span>
            </div>
          </div>

          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height={240}>
              <AreaChart data={revenueSeries} margin={{ top: 10, right: 12, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="fleetRevenueFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#133A28" stopOpacity={0.22} />
                    <stop offset="95%" stopColor="#133A28" stopOpacity={0.01} />
                  </linearGradient>
                </defs>
                <CartesianGrid vertical={false} stroke="#E2E8F0" strokeDasharray="3 3" />
                <XAxis dataKey="month" axisLine={false} tickLine={false} fontSize={12} stroke="#64748B" />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  fontSize={12}
                  stroke="#64748B"
                  tickFormatter={(v) => `€${Math.round(Number(v) / 1000)}k`}
                />
                <Tooltip
                  formatter={(value) => [eur(Number(value)), 'Revenue']}
                  contentStyle={{ borderRadius: '12px', borderColor: '#E2E8F0', fontSize: '12px' }}
                />
                <Area
                  type="monotone"
                  dataKey="amount"
                  stroke="#133A28"
                  strokeWidth={2.5}
                  fill="url(#fleetRevenueFill)"
                  dot={{ r: 4, fill: '#133A28', stroke: '#ffffff', strokeWidth: 2 }}
                  activeDot={{ r: 6, fill: '#A6E234', stroke: '#133A28', strokeWidth: 2 }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="card flex flex-col justify-between p-5">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
            <PieChartIcon className="h-4 w-4 text-[#133A28]" />
            <span>Operator Status</span>
          </div>

          <div className="my-4 flex flex-col items-center justify-center gap-6 sm:flex-row lg:flex-col xl:flex-row">
            <OperatorDonut
              approved={approvedOps}
              pending={pendingOps}
              suspended={suspendedOps}
              total={operators.length}
            />
            <ul className="w-full space-y-3 text-sm">
              <li className="flex items-center justify-between">
                <span className="flex items-center gap-2 font-medium text-slate-700">
                  <span className="h-2.5 w-2.5 rounded-full bg-[#133A28]" />
                  Approved
                </span>
                <span className="text-xs font-semibold text-slate-600">
                  {approvedOps} ({pct(approvedOps)}%)
                </span>
              </li>
              <li className="flex items-center justify-between">
                <span className="flex items-center gap-2 font-medium text-slate-700">
                  <span className="h-2.5 w-2.5 rounded-full bg-[#A6E234]" />
                  Pending
                </span>
                <span className="text-xs font-semibold text-slate-600">
                  {pendingOps} ({pct(pendingOps)}%)
                </span>
              </li>
              <li className="flex items-center justify-between">
                <span className="flex items-center gap-2 font-medium text-slate-700">
                  <span className="h-2.5 w-2.5 rounded-full bg-[#E14D3D]" />
                  Suspended
                </span>
                <span className="text-xs font-semibold text-slate-600">
                  {suspendedOps} ({pct(suspendedOps)}%)
                </span>
              </li>
            </ul>
          </div>

          <div className="border-t border-slate-100 pt-3 text-xs text-slate-500">
            Updated live from operator registry
          </div>
        </section>
      </div>

      {/* Bottom Row: Recent Operator Registrations + Right Stack */}
      <div className="grid gap-5 lg:grid-cols-3">
        <section className="overflow-hidden rounded-[12px] border border-[#e3e8e0] bg-white shadow-[0_1px_3px_rgba(16,24,40,0.04)] lg:col-span-2">
          <div className="flex items-center justify-between border-b border-[#e3e8e0] px-5 py-4">
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
              <UsersIcon className="h-4 w-4 text-[#133A28]" />
              <span>Recent Operator Registrations</span>
            </div>
            <Link to={paths.admin.operators} className="text-xs font-semibold text-[#133A28] hover:underline">
              View All →
            </Link>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-[#e3e8e0] bg-[#eef1ea] text-xs font-semibold text-[#4a6357]">
                  <th className="rounded-tl-[8px] px-5 py-3">Company</th>
                  <th className="px-4 py-3">Contact</th>
                  <th className="px-4 py-3">Vehicles</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">City</th>
                  <th className="rounded-tr-[8px] px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {operators.map((op, idx) => {
                  const vehicleCount = vehicles.filter((v) => v.operatorId === op.id).length;
                  const tone = AVATAR_TONES[idx % AVATAR_TONES.length];
                  return (
                    <tr key={op.id} className="hover:bg-[#F8FAF9]">
                      <td className="px-5 py-3.5">
                        <Link to={`/admin/operators/${op.id}`} className="flex items-center gap-3 font-semibold text-slate-800 hover:text-[#133A28]">
                          <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-xs font-bold text-white ${tone}`}>
                            {op.name.charAt(0)}
                          </span>
                          <span>{op.name}</span>
                        </Link>
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="font-medium text-slate-800">{op.contact}</div>
                        <div className="text-xs text-slate-400">{op.vat}</div>
                      </td>
                      <td className="px-4 py-3.5 font-medium text-slate-700">{vehicleCount}</td>
                      <td className="px-4 py-3.5">
                        <StatusBadge status={op.status} />
                      </td>
                      <td className="px-4 py-3.5 text-xs font-medium text-slate-500">{op.city}</td>
                      <td className="relative px-4 py-3.5 text-right">
                        <button
                          type="button"
                          aria-label={`Actions for ${op.name}`}
                          onClick={() => setOpenMenuId((cur) => (cur === op.id ? null : op.id))}
                          className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                        >
                          ⋮
                        </button>
                        {openMenuId === op.id && (
                          <div className="absolute right-5 top-11 z-20 w-40 rounded-xl border border-slate-200 bg-white p-1 text-left shadow-lg">
                            <Link
                              to={`/admin/operators/${op.id}`}
                              className="block rounded-lg px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                            >
                              View details
                            </Link>
                            {op.status !== 'APPROVED' && (
                              <button
                                type="button"
                                onClick={() => handleQuickStatus(op.id, 'APPROVED')}
                                className="block w-full rounded-lg px-3 py-1.5 text-left text-xs font-medium text-emerald-700 hover:bg-emerald-50"
                              >
                                Approve operator
                              </button>
                            )}
                            {op.status !== 'SUSPENDED' && (
                              <button
                                type="button"
                                onClick={() => handleQuickStatus(op.id, 'SUSPENDED')}
                                className="block w-full rounded-lg px-3 py-1.5 text-left text-xs font-medium text-rose-600 hover:bg-rose-50"
                              >
                                Suspend operator
                              </button>
                            )}
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>

        <div className="space-y-5">
          {/* Pending Verifications */}
          <section className="card p-5">
            <h2 className="text-sm font-semibold text-slate-900">Pending Verifications</h2>
            <div className="mt-4 space-y-3">
              <div className="flex items-center justify-between rounded-xl border border-slate-100 bg-[#F8FAF9] p-3">
                <div className="flex items-center gap-3">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-[#133A28] shadow-sm">
                    <FileTextIcon className="h-5 w-5" />
                  </span>
                  <div>
                    <div className="text-lg font-bold leading-none text-slate-900">{pendingDocs}</div>
                    <div className="mt-1 text-xs text-slate-500">Company Documents</div>
                  </div>
                </div>
                <Link to={`${paths.admin.operators}?status=PENDING`} className="btn-lime">
                  Review →
                </Link>
              </div>

              <div className="flex items-center justify-between rounded-xl border border-slate-100 bg-[#F8FAF9] p-3">
                <div className="flex items-center gap-3">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-[#133A28] shadow-sm">
                    <CarIcon className="h-5 w-5" />
                  </span>
                  <div>
                    <div className="text-lg font-bold leading-none text-slate-900">{pendingVehicles}</div>
                    <div className="mt-1 text-xs text-slate-500">Vehicle Submissions</div>
                  </div>
                </div>
                <Link to={`${paths.admin.vehicles}?status=PENDING`} className="btn-lime">
                  Review →
                </Link>
              </div>
            </div>
          </section>

          {/* Recent Activity */}
          <section className="card p-5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                <ZapIcon className="h-4 w-4 text-[#133A28]" />
                <span>Recent Activity</span>
              </div>
              <Link to={paths.admin.notifications} className="text-xs font-semibold text-[#133A28] hover:underline">
                View All →
              </Link>
            </div>

            <ul className="mt-4 space-y-3.5">
              {recentActivity.length === 0 ? (
                <li className="text-xs text-slate-500">No recent activity recorded.</li>
              ) : (
                recentActivity.map((note, idx) => (
                  <li key={note.id} className="flex items-start gap-3 text-xs">
                    <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-[#133A28]" />
                    <div className="flex-1 text-slate-700">{note.text}</div>
                    <span className="shrink-0 text-[11px] text-slate-400">{idx + 2}h ago</span>
                  </li>
                ))
              )}
            </ul>
          </section>
        </div>
      </div>
    </div>
  );
}
