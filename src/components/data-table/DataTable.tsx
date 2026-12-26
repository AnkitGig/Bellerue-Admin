import { useState, type ReactNode } from 'react';
import { useUiText } from '../../i18n/useUiText';
import { SearchIcon } from '../common/Icons';

export interface Column<T> {
  header: string;
  value: (row: T) => string | number;
  cell?: (row: T) => ReactNode;
}

export function DataTable<T extends { id: string }>({
  title,
  rows,
  columns,
}: {
  title: string;
  rows: T[];
  columns: Column<T>[];
}) {
  const tr = useUiText();
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState({ col: 0, dir: 1 });
  const [page, setPage] = useState(0);

  const found = rows
    .filter((r) => columns.some((c) => String(c.value(r)).toLowerCase().includes(query.toLowerCase())))
    .sort(
      (a, b) =>
        String(columns[sort.col].value(a)).localeCompare(String(columns[sort.col].value(b)), undefined, {
          numeric: true,
        }) * sort.dir
    );

  const pageSize = 10;
  const pages = Math.max(1, Math.ceil(found.length / pageSize));
  const current = Math.min(page, pages - 1);
  const visible = found.slice(current * pageSize, current * pageSize + pageSize);

  const exportCsv = () => {
    const safe = (v: string | number) => `"${String(v).replace(/^([=@])/, "'$1").replace(/"/g, '""')}"`;
    const csv = [columns.map((c) => safe(c.header)), ...found.map((r) => columns.map((c) => safe(c.value(r))))]
      .map((l) => l.join(','))
      .join('\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
    Object.assign(document.createElement('a'), { href: url, download: `${title}.csv` }).click();
    URL.revokeObjectURL(url);
  };

  return (
    <section className="space-y-4">
      <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
        <div>
          <div className="mb-1 flex items-center gap-1.5 text-xs font-medium text-slate-400">
            <span className="text-[#1B4B35]">Overview</span>
            <span>&gt;</span>
            <span className="text-slate-500">{tr(title)}</span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">{tr(title)}</h1>
        </div>
        <span className="text-xs font-medium text-slate-500">
          {found.length} {found.length === 1 ? 'record' : 'records'}
        </span>
      </div>

      {/* Filter Toolbar */}
      <div className="card flex flex-wrap items-center justify-between gap-3 p-3">
        <div className="relative min-w-[220px] flex-1 max-w-md">
          <SearchIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            className="w-full rounded-xl border border-slate-200 bg-[#F8FAF9] py-2 pl-9 pr-3 text-xs text-slate-800 placeholder:text-slate-400 focus:border-[#133A28] focus:bg-white focus:outline-none"
            placeholder={tr('Search')}
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setPage(0);
            }}
          />
        </div>
        <button type="button" className="btn py-2 text-xs font-semibold" onClick={exportCsv}>
          <span>↓</span>
          <span>{tr('Export CSV')}</span>
        </button>
      </div>

      {/* Table Card */}
      <div className="overflow-hidden rounded-[12px] border border-[#e3e8e0] bg-white shadow-[0_1px_3px_rgba(16,24,40,0.04)]">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-[#e3e8e0] bg-[#eef1ea] text-xs font-semibold text-[#4a6357]">
                <th className="rounded-tl-[8px] px-4 py-3.5">#</th>
                {columns.map((c, i) => (
                  <th
                    key={c.header}
                    className={`whitespace-nowrap px-4 py-3.5 ${i === columns.length - 1 ? 'rounded-tr-[8px]' : ''}`}
                  >
                    <button
                      type="button"
                      onClick={() => setSort({ col: i, dir: sort.col === i ? -sort.dir : 1 })}
                      className={`inline-flex items-center gap-1 hover:text-[#0e3929] ${
                        sort.col === i ? 'text-[#0e3929]' : ''
                      }`}
                    >
                      <span>{tr(c.header)}</span>
                      {sort.col === i && (
                        <span className="text-[10px] text-[#0e3929]">{sort.dir === 1 ? '▲' : '▼'}</span>
                      )}
                    </button>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {visible.map((r, idx) => (
                <tr key={r.id} className="hover:bg-[#F8FAF9]">
                  <td className="px-4 py-3.5 text-xs font-medium text-slate-500">
                    {current * pageSize + idx + 1}
                  </td>
                  {columns.map((c) => (
                    <td key={c.header} className="whitespace-nowrap px-4 py-3.5 text-slate-700">
                      {c.cell ? c.cell(r) : c.value(r)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
          {!found.length && (
            <p className="px-6 py-10 text-center text-sm text-slate-500">{tr('No records found')}</p>
          )}
        </div>

        {/* Pagination Footer */}
        <div className="flex items-center justify-between border-t border-slate-100 bg-[#F8FAF9]/60 px-4 py-3 text-xs text-slate-600">
          <span>
            {tr('Page')} <strong className="text-slate-900">{current + 1}</strong> / {pages}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              className="btn py-1.5 text-xs"
              disabled={!current}
              onClick={() => setPage(current - 1)}
            >
              {tr('Previous')}
            </button>
            <button
              type="button"
              className="btn py-1.5 text-xs"
              disabled={current >= pages - 1}
              onClick={() => setPage(current + 1)}
            >
              {tr('Next')}
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
