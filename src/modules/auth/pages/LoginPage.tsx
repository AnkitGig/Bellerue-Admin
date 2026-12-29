import { useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, Navigate } from 'react-router-dom';
import { BrusselsSkyline, FleetOpsLogo } from '../../../components/common/Icons';
import { LanguageSwitcher } from '../../../components/common/LanguageSwitcher';
import { useAuth } from '../../../store/authStore';

const HIGHLIGHTS = ['Live Fleet Tracking', 'Operator Verification', 'Revenue Analytics'];
const DEMO_ACCOUNTS = ['admin@demo.be', 'brussels@demo.be'];

export function LoginPage() {
  const { user, loginWithApi } = useAuth();
  const [email, setEmail] = useState('admin@demo.be');
  const [password, setPassword] = useState('demo1234');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { t } = useTranslation();

  if (user) {
    return <Navigate to={user.role === 'SUPER_ADMIN' ? '/admin/dashboard' : '/operator/dashboard'} replace />;
  }

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await loginWithApi(email.trim(), password);
      if (!res.ok) {
        setError(res.error || t('auth.unknown'));
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      {/* Left Brand Panel */}
      <aside className="relative hidden flex-col justify-between overflow-hidden bg-[#133A28] px-12 pb-0 pt-10 text-white lg:flex">
        {/* Subtle geometric accent */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-24 -top-24 h-96 w-96 rounded-full border border-emerald-200/10 bg-emerald-400/5"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-1/3 top-1/4 h-72 w-72 rotate-45 border border-emerald-200/10"
        />

        <div className="relative z-10">
          <FleetOpsLogo />
        </div>

        <div className="relative z-10 my-auto max-w-lg py-10">
          <h1 className="text-4xl font-bold leading-tight tracking-tight text-white">
            Smart Fleet Management for a Connected Belgium
          </h1>
          <p className="mt-4 text-base leading-relaxed text-emerald-100/80">
            Monitor operations, verify operators, and track platform performance across Belgium.
          </p>

          <div className="mt-7 flex flex-col items-start gap-2.5">
            {HIGHLIGHTS.map((item) => (
              <div
                key={item}
                className="inline-flex items-center gap-2.5 rounded-full border border-emerald-200/20 bg-white/10 px-4 py-1.5 text-sm font-medium text-white backdrop-blur-xs"
              >
                <span className="flex h-4 w-4 items-center justify-center rounded-full bg-[#A6E234] text-[10px] font-bold text-[#133A28]">
                  ✓
                </span>
                {item}
              </div>
            ))}
          </div>
        </div>

        <div className="relative z-10 -mx-12 mt-auto opacity-85">
          <BrusselsSkyline />
        </div>
      </aside>

      {/* Right Login Panel */}
      <main className="relative flex flex-col justify-between bg-[#F7F9F7] px-6 py-6 sm:px-10">
        <div className="flex items-center justify-between lg:justify-end">
          <div className="rounded-xl bg-[#133A28] px-3 py-2 lg:hidden">
            <FleetOpsLogo />
          </div>
          <LanguageSwitcher />
        </div>

        <div className="mx-auto my-auto w-full max-w-md py-8">
          <form
            onSubmit={submit}
            className="rounded-2xl border border-slate-200/90 bg-white p-8 shadow-lg shadow-slate-200/50"
          >
            <h2 className="text-2xl font-bold tracking-tight text-slate-900">Welcome back</h2>
            <p className="mt-1 text-sm text-slate-500">Sign in to access your Bellerue admin dashboard</p>

            <div className="mt-6 space-y-4">
              <div>
                <label htmlFor="login-email" className="mb-1.5 block text-xs font-semibold text-slate-700">
                  Email address
                </label>
                <div className="relative">
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                    aria-hidden="true"
                  >
                    <rect x="3" y="5" width="18" height="14" rx="2" />
                    <path d="m3 7 9 6 9-6" />
                  </svg>
                  <input
                    id="login-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      if (error) setError('');
                    }}
                    placeholder="admin@bellerue.be"
                    className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50/70 pl-10 pr-4 text-sm text-slate-900 outline-none transition focus:border-[#133A28] focus:bg-white"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="login-password" className="mb-1.5 block text-xs font-semibold text-slate-700">
                  Password
                </label>
                <div className="relative">
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                    aria-hidden="true"
                  >
                    <rect x="4" y="11" width="16" height="10" rx="2" />
                    <path d="M8 11V7a4 4 0 0 1 8 0v4" />
                  </svg>
                  <input
                    id="login-password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50/70 pl-10 pr-10 text-sm text-slate-900 outline-none transition focus:border-[#133A28] focus:bg-white"
                  />
                  <button
                    type="button"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    onClick={() => setShowPassword((v) => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  >
                    <svg
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.8"
                      className="h-4 w-4"
                      aria-hidden="true"
                    >
                      <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z" />
                      <circle cx="12" cy="12" r="3" />
                    </svg>
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between text-xs">
                <label className="inline-flex cursor-pointer items-center gap-2 font-medium text-slate-700">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="h-4 w-4 rounded border-slate-300 accent-[#133A28]"
                  />
                  Remember me
                </label>
                <Link to="/forgot-password" className="font-medium text-slate-600 underline hover:text-[#133A28]">
                  {t('auth.forgot')}
                </Link>
              </div>

              {error && (
                <p className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={loading}
                className="h-11 w-full rounded-xl bg-[#A6E234] text-sm font-bold text-[#133A28] shadow-sm transition hover:bg-[#97d428] disabled:opacity-60"
              >
                {loading ? 'Signing in...' : t('auth.signIn')}
              </button>

              <p className="pt-1 text-center text-xs text-slate-600">
                New operator?{' '}
                <Link to="/register" className="font-semibold text-[#133A28] underline">
                  Register operator
                </Link>{' '}
                · Driver?{' '}
                <Link to="/driver-register" className="font-semibold text-[#133A28] underline">
                  Become a driver
                </Link>
              </p>
            </div>

            <div className="mt-5 flex items-center justify-center gap-1.5 text-[11px] text-slate-500">
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                className="h-3.5 w-3.5 text-slate-400"
                aria-hidden="true"
              >
                <rect x="4" y="11" width="16" height="10" rx="2" />
                <path d="M8 11V7a4 4 0 0 1 8 0v4" />
              </svg>
              <span>Protected by Bellerue Enterprise Security</span>
            </div>

            <div className="mt-4 border-t border-slate-100 pt-3 text-center">
              <p className="mb-1.5 text-[11px] font-medium text-slate-400">Demo accounts (click to fill):</p>
              <div className="flex flex-wrap justify-center gap-1.5">
                {DEMO_ACCOUNTS.map((acc) => (
                  <button
                    key={acc}
                    type="button"
                    onClick={() => {
                      setEmail(acc);
                      setPassword('demo1234');
                      setError('');
                    }}
                    className="rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-[11px] font-medium text-slate-600 hover:border-[#133A28] hover:text-[#133A28]"
                  >
                    {acc}
                  </button>
                ))}
              </div>
            </div>
          </form>
        </div>

        <div className="h-4" />
      </main>
    </div>
  );
}
