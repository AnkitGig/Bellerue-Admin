import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
export function ResetPasswordPage() {
  const { t } = useTranslation();
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [result, setResult] = useState('');
  const submit = (e: FormEvent) => { e.preventDefault(); setResult(password === confirm ? 'auth.done' : 'auth.mismatch'); };
  return (
    <form onSubmit={submit} className="mx-auto mt-24 max-w-sm space-y-3 p-4 text-sm">
      <h1 className="text-2xl font-semibold text-navy">{t('auth.reset')}</h1>
      <label className="block">{t('auth.password')}<input className="input" type="password" minLength={8} required value={password} onChange={(e) => setPassword(e.target.value)} /></label>
      <label className="block">{t('auth.confirm')}<input className="input" type="password" required value={confirm} onChange={(e) => setConfirm(e.target.value)} /></label>
      <button className="btn w-full">{t('auth.reset')}</button>
      {result && <p role="status">{t(result)}</p>}
      <Link className="block underline" to="/login">{t('auth.back')}</Link>
    </form>
  );
}
