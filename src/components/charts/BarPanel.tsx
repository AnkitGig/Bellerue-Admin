import { useUiText } from '../../i18n/useUiText';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
export function BarPanel({ title, data, field }: { title: string; data: object[]; field: string }) {
  const tr = useUiText();
  return (
    <figure className="rounded-lg border bg-white p-4">
      <figcaption className="mb-2 text-sm font-medium text-navy">{tr(title)}</figcaption>
      <ResponsiveContainer width="100%" height={240}>
        <BarChart data={data}><CartesianGrid vertical={false} stroke="#e2e8f0" /><XAxis dataKey="id" fontSize={12} /><YAxis fontSize={12} allowDecimals={false} /><Tooltip /><Bar dataKey={field} fill="#102a4c" /></BarChart>
      </ResponsiveContainer>
    </figure>
  );
}
