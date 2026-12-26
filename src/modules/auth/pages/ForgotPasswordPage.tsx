import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
export function ForgotPasswordPage() {
  const { t } = useTranslation();
  const [sent, setSent] = useState(false);
  return (
    <form onSubmit={(e) => { e.preventDefault(); setSent(true); }} className="mx-auto mt-24 max-w-sm space-y-3 p-4 text-sm">
      <h1 className="text-2xl font-semibold text-navy">{t('auth.forgot')}</h1>
      <label className="block">{t('auth.email')}<input className="input" type="email" required /></label>
      <button className="btn w-full">{t('auth.sendLink')}</button>
      {sent && <p role="status">{t('auth.sent')} <Link className="underline" to="/reset-password">{t('auth.reset')}</Link></p>}
      <Link className="block underline" to="/login">{t('auth.back')}</Link>
    </form>
  );
}
