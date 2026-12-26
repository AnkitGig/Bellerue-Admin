import { useUiText } from '../../i18n/useUiText';
export function Stats({ items }: { items: [string, string | number][] }) {
  const tr = useUiText();
  return <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">{items.map(([label, value]) => <div key={label} className="rounded-lg border bg-white p-4"><p className="text-sm text-slate-500">{tr(label)}</p><p className="text-2xl font-semibold text-navy">{value}</p></div>)}</div>;
}
