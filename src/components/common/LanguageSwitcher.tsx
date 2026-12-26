import { useTranslation } from 'react-i18next';
import { BelgiumFlagIcon, ChevronDownIcon } from './Icons';

export function LanguageSwitcher() {
  const { i18n } = useTranslation();
  return (
    <div className="relative inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-sm font-medium text-slate-700 shadow-sm hover:bg-slate-50">
      <BelgiumFlagIcon className="h-3.5 w-5 rounded-[2px]" />
      <select
        aria-label="Language"
        className="cursor-pointer appearance-none bg-transparent pr-4 text-xs font-semibold text-slate-700 focus:outline-none"
        value={i18n.language}
        onChange={(e) => void i18n.changeLanguage(e.target.value)}
      >
        {['en', 'fr', 'nl'].map((l) => (
          <option key={l} value={l}>
            {l.toUpperCase()}
          </option>
        ))}
      </select>
      <ChevronDownIcon className="pointer-events-none absolute right-2 h-3.5 w-3.5 text-slate-400" />
    </div>
  );
}
