import { useUiText } from '../../../../i18n/useUiText';
import { useState, type FormEvent } from 'react';
import { useUi } from '../../../../store/uiStore';
export function AdminSettings() {
  const tr = useUiText();
  const { feeRate, documentTypes } = useUi();
  const [fee, setFee] = useState(String(feeRate * 100));
  const [types, setTypes] = useState(documentTypes.join('\n'));
  const [message, setMessage] = useState('');
  const submit = (e: FormEvent) => {
    e.preventDefault();
    const list = [...new Set(types.split('\n').map((t) => t.trim()).filter(Boolean))];
    if (!list.length) return setMessage('Add at least one document type.');
    useUi.setState({ feeRate: Number(fee) / 100, documentTypes: list });
    setMessage('Settings saved.');
  };
  return (
    <form onSubmit={submit} className="max-w-md space-y-3 text-sm">
      <h1 className="text-xl font-semibold text-navy">{tr('Platform settings')}</h1>
      <label className="block">{tr('Platform fee (%)')}<input className="input" type="number" min={0} max={30} step="0.1" required value={fee} onChange={(e) => setFee(e.target.value)} /></label>
      <label className="block">{tr('Document types, one per line')}<textarea className="input" rows={6} value={types} onChange={(e) => setTypes(e.target.value)} /></label>
      <button className="btn">{tr('Save settings')}</button>
      <p role="status">{message}</p>
    </form>
  );
}
