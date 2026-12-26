import { useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { LanguageSwitcher } from '../../../components/common/LanguageSwitcher';
import { Link, Navigate } from 'react-router-dom';
import { useAuth } from '../../../store/authStore';
export function LoginPage() {
  const { user, login } = useAuth();
  const [email, setEmail] = useState('admin@demo.be');
  const [error, setError] = useState(false);
  const { t } = useTranslation();
  if (user) return <Navigate to={user.role === 'SUPER_ADMIN' ? '/admin/dashboard' : '/operator/dashboard'} replace />;
  const submit = (e: FormEvent) => { e.preventDefault(); if (!login(email)) setError(true); };
  return (
    <form onSubmit={submit} className="mx-auto mt-24 max-w-sm space-y-3 p-4">
      <h1 className="text-2xl font-semibold text-navy">{t('auth.title')}</h1><LanguageSwitcher />
      <input className="input" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
      <button className="btn w-full">{t('auth.signIn')}</button>
      <Link className="block text-sm underline" to="/forgot-password">{t('auth.forgot')}</Link>
      <p className="text-sm text-red-700">{error && t('auth.unknown')}</p>
      <p className="text-sm text-slate-500">Demo: admin@demo.be, brussels@demo.be, antwerp@demo.be</p>
    </form>
  );
}
