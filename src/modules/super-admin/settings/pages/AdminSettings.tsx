import { useState, type FormEvent } from 'react';
import { toast } from 'sonner';
import {
  BuildingIcon,
  ClockIcon,
} from '../../../../components/common/Icons';
import { useUiText } from '../../../../i18n/useUiText';
import { useUi } from '../../../../store/uiStore';

type SettingsTab = 'general' | 'security' | 'notifications' | 'verification' | 'fees';

export function AdminSettings() {
  const tr = useUiText();
  const { feeRate, documentTypes, showBadge } = useUi();

  const [tab, setTab] = useState<SettingsTab>('general');
  const [platformName, setPlatformName] = useState('Bellerue');
  const [supportEmail, setSupportEmail] = useState('support@bellerue.be');
  const [country, setCountry] = useState('Belgium');
  const [defaultLang, setDefaultLang] = useState('English');
  const [currency, setCurrency] = useState('Euro (€)');
  const [timezone, setTimezone] = useState('Europe/Brussels');
  const [dateFormat, setDateFormat] = useState('DD/MM/YYYY');
  const [timeFormat, setTimeFormat] = useState('24-hour');

  const [require2fa, setRequire2fa] = useState(true);
  const [badgeEnabled, setBadgeEnabled] = useState(showBadge);
  const [emailAlerts, setEmailAlerts] = useState(true);
  const [fee, setFee] = useState(String(feeRate * 100));
  const [types, setTypes] = useState(documentTypes.join('\n'));
  const [message, setMessage] = useState('');

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const list = [...new Set(types.split('\n').map((t) => t.trim()).filter(Boolean))];
    if (!list.length) {
      setMessage('Add at least one document type.');
      toast.error('Add at least one document type.');
      return;
    }
    useUi.setState({ feeRate: Number(fee) / 100, documentTypes: list, showBadge: badgeEnabled });
    setMessage('Settings saved.');
    toast.success('Settings saved.');
  };

  const resetForm = () => {
    setFee(String(feeRate * 100));
    setTypes(documentTypes.join('\n'));
    setBadgeEnabled(showBadge);
    setMessage('');
  };

  const tabs: { key: SettingsTab; label: string }[] = [
    { key: 'general', label: 'General' },
    { key: 'security', label: 'Security' },
    { key: 'notifications', label: 'Notifications' },
    { key: 'verification', label: 'Verification' },
    { key: 'fees', label: 'Fees' },
  ];

  return (
    <form onSubmit={submit} className="space-y-5">
      {/* Breadcrumb & Header */}
      <div>
        <p className="text-xs font-medium text-slate-500">
          Bellerue / <span className="font-semibold text-slate-800">Settings</span>
        </p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">{tr('Settings')}</h1>
      </div>

      {/* Underline Tab Bar */}
      <div className="border-b border-slate-200">
        <nav className="flex flex-wrap gap-6">
          {tabs.map((t) => {
            const active = tab === t.key;
            return (
              <button
                key={t.key}
                type="button"
                onClick={() => setTab(t.key)}
                className={`border-b-2 pb-3 text-sm font-semibold transition ${
                  active
                    ? 'border-[#133A28] text-[#133A28]'
                    : 'border-transparent text-slate-500 hover:text-slate-800'
                }`}
              >
                {tr(t.label)}
              </button>
            );
          })}
        </nav>
      </div>

      {tab === 'general' && (
        <div className="space-y-5">
          {/* Platform details */}
          <div className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-sm">
            <h2 className="mb-4 flex items-center gap-2.5 text-base font-bold text-slate-900">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#EEF7F1] text-[#133A28]">
                <BuildingIcon className="h-4 w-4" />
              </span>
              Platform details
            </h2>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">Platform name</label>
                <input
                  type="text"
                  value={platformName}
                  onChange={(e) => setPlatformName(e.target.value)}
                  className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 text-sm text-slate-900 outline-none focus:border-[#133A28] focus:bg-white"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">Support email</label>
                <input
                  type="email"
                  value={supportEmail}
                  onChange={(e) => setSupportEmail(e.target.value)}
                  className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 text-sm text-slate-900 outline-none focus:border-[#133A28] focus:bg-white"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">Country</label>
                <select
                  value={country}
                  onChange={(e) => setCountry(e.target.value)}
                  className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-slate-900 outline-none focus:border-[#133A28]"
                >
                  <option value="Belgium">Belgium</option>
                  <option value="Netherlands">Netherlands</option>
                  <option value="France">France</option>
                </select>
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">Default language</label>
                <select
                  value={defaultLang}
                  onChange={(e) => setDefaultLang(e.target.value)}
                  className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-slate-900 outline-none focus:border-[#133A28]"
                >
                  <option value="English">English</option>
                  <option value="French">French</option>
                  <option value="Dutch">Dutch</option>
                </select>
              </div>
            </div>
          </div>

          {/* Regional preferences */}
          <div className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-sm">
            <h2 className="mb-4 flex items-center gap-2.5 text-base font-bold text-slate-900">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#EEF7F1] text-[#133A28]">
                <ClockIcon className="h-4 w-4" />
              </span>
              Regional preferences
            </h2>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">Currency</label>
                <select
                  value={currency}
                  onChange={(e) => setCurrency(e.target.value)}
                  className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-slate-900 outline-none focus:border-[#133A28]"
                >
                  <option value="Euro (€)">Euro (€)</option>
                </select>
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">Time zone</label>
                <select
                  value={timezone}
                  onChange={(e) => setTimezone(e.target.value)}
                  className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-slate-900 outline-none focus:border-[#133A28]"
                >
                  <option value="Europe/Brussels">Europe/Brussels</option>
                  <option value="UTC">UTC</option>
                </select>
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">Date format</label>
                <select
                  value={dateFormat}
                  onChange={(e) => setDateFormat(e.target.value)}
                  className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-slate-900 outline-none focus:border-[#133A28]"
                >
                  <option value="DD/MM/YYYY">DD/MM/YYYY</option>
                  <option value="YYYY-MM-DD">YYYY-MM-DD</option>
                </select>
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">Time format</label>
                <select
                  value={timeFormat}
                  onChange={(e) => setTimeFormat(e.target.value)}
                  className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-slate-900 outline-none focus:border-[#133A28]"
                >
                  <option value="24-hour">24-hour</option>
                  <option value="12-hour">12-hour</option>
                </select>
              </div>
            </div>

            <div className="mt-4 flex items-center gap-3 rounded-xl bg-[#EEF5F0] px-4 py-2.5 text-xs text-slate-700">
              <ClockIcon className="h-4 w-4 text-[#133A28]" />
              <span className="font-semibold text-slate-900">Preview</span>
              <span>
                {dateFormat === 'DD/MM/YYYY' ? '28/12/2026' : '2026-12-28'},{' '}
                {timeFormat === '24-hour' ? '14:30' : '02:30 PM'} • €1,250.00
              </span>
            </div>
          </div>
        </div>
      )}

      {tab === 'security' && (
        <div className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-sm space-y-4">
          <h2 className="text-base font-bold text-slate-900">Security preferences</h2>
          <label className="flex items-center justify-between rounded-xl border border-slate-200 p-4 text-sm">
            <div>
              <p className="font-semibold text-slate-900">Require two-factor authentication (2FA)</p>
              <p className="text-xs text-slate-500">Enforce 2FA for all Super Admin accounts.</p>
            </div>
            <input
              type="checkbox"
              checked={require2fa}
              onChange={(e) => setRequire2fa(e.target.checked)}
              className="h-4 w-4 accent-[#133A28]"
            />
          </label>
        </div>
      )}

      {tab === 'notifications' && (
        <div className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-sm space-y-3">
          <h2 className="text-base font-bold text-slate-900">Notification preferences</h2>
          <label className="flex items-center justify-between rounded-xl border border-slate-200 p-4 text-sm">
            <div>
              <p className="font-semibold text-slate-900">Show unread badge in sidebar</p>
              <p className="text-xs text-slate-500">Display unread notification count on the navigation bar.</p>
            </div>
            <input
              type="checkbox"
              checked={badgeEnabled}
              onChange={(e) => setBadgeEnabled(e.target.checked)}
              className="h-4 w-4 accent-[#133A28]"
            />
          </label>
          <label className="flex items-center justify-between rounded-xl border border-slate-200 p-4 text-sm">
            <div>
              <p className="font-semibold text-slate-900">Email alerts for new operator requests</p>
              <p className="text-xs text-slate-500">Send email notifications when new operators register.</p>
            </div>
            <input
              type="checkbox"
              checked={emailAlerts}
              onChange={(e) => setEmailAlerts(e.target.checked)}
              className="h-4 w-4 accent-[#133A28]"
            />
          </label>
        </div>
      )}

      {tab === 'verification' && (
        <div className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-sm space-y-3">
          <h2 className="text-base font-bold text-slate-900">Required document types</h2>
          <p className="text-xs text-slate-500">One document type per line.</p>
          <textarea
            rows={6}
            value={types}
            onChange={(e) => setTypes(e.target.value)}
            className="w-full rounded-xl border border-slate-200 p-3 text-sm outline-none focus:border-[#133A28]"
          />
        </div>
      )}

      {tab === 'fees' && (
        <div className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-sm space-y-3">
          <h2 className="text-base font-bold text-slate-900">Platform commission</h2>
          <div className="max-w-xs">
            <label className="mb-1.5 block text-xs font-semibold text-slate-700">Platform fee (%)</label>
            <input
              type="number"
              min={0}
              max={30}
              step="0.1"
              required
              value={fee}
              onChange={(e) => setFee(e.target.value)}
              className="h-10 w-full rounded-xl border border-slate-200 px-3.5 text-sm outline-none focus:border-[#133A28]"
            />
          </div>
        </div>
      )}

      {/* Footer Actions */}
      <div className="flex items-center justify-between gap-3">
        <p role="status" className="text-xs font-medium text-emerald-700">
          {message}
        </p>
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={resetForm}
            className="h-10 rounded-xl border border-slate-200 bg-white px-4 text-xs font-semibold text-slate-700 shadow-xs transition hover:bg-slate-50"
          >
            {tr('Cancel')}
          </button>
          <button
            type="submit"
            className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-[#A6E234] px-5 text-xs font-bold text-[#133A28] shadow-xs transition hover:bg-[#97d428]"
          >
            ✓ {tr('Save changes')}
          </button>
        </div>
      </div>
    </form>
  );
}
