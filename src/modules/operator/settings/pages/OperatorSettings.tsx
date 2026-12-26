import { useUiText } from '../../../../i18n/useUiText';
import { useUi } from '../../../../store/uiStore';
export function OperatorSettings() {
  const tr = useUiText();
  const showBadge = useUi((s) => s.showBadge);
  return (
    <div className="space-y-3 text-sm">
      <h1 className="text-xl font-semibold text-navy">{tr('Settings')}</h1>
      <label className="flex gap-2"><input type="checkbox" checked={showBadge} onChange={(e) => useUi.setState({ showBadge: e.target.checked })} />{tr('Show unread notification count')}</label>
    </div>
  );
}
