import { DataTable, type Column } from './DataTable';
import { summarise } from '../../utils/revenue';
import { eur } from '../../utils/currency';
import { beDate } from '../../utils/date';
type Row = ReturnType<typeof summarise>[number];
export function RevenueTable({ title, label, rows }: { title: string; label: string; rows: Row[] }) {
  const money = (header: string, k: 'gross' | 'driver' | 'fee' | 'operator'): Column<Row> => ({ header, value: (r) => r[k], cell: (r) => eur(r[k]) });
  return <div className="mb-8"><DataTable title={title} rows={rows} columns={[{ header: label, value: (r) => r.id, cell: (r) => (/^\d{4}-\d\d-\d\d$/.test(r.id) ? beDate(r.id) : r.id) }, { header: 'Completed trips', value: (r) => r.trips }, money('Gross', 'gross'), money('Driver earnings', 'driver'), money('Platform fee', 'fee'), money('Operator earnings', 'operator')]} /></div>;
}
