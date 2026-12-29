import { useEffect, useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { paths } from '../../../app/router/paths';
import { endpoints } from '../../../services/api/apiEndpoints';
import { api } from '../../../services/api/axiosInstance';

interface SearchOperator {
  id: string;
  name: string;
  city: string;
}

const STEPS = [
  '1. Account',
  '2. Operator registration',
  '3. Fleet invitations',
  '4. Documents',
  '5. Review & submit',
];

interface UploadedDoc {
  file: File;
  name: string;
  previewUrl: string;
  isImage: boolean;
}

export function DriverRegisterPage() {
  const { i18n } = useTranslation();
  const navigate = useNavigate();

  const [step, setStep] = useState(1);

  // Step 1: Account
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  // Step 2: Operator registration
  const [hasOperator, setHasOperator] = useState(true);
  const [operatorQuery, setOperatorQuery] = useState('');
  const [matchingOperators, setMatchingOperators] = useState<SearchOperator[]>([]);
  const [searchingOps, setSearchingOps] = useState(false);
  const [selectedOperator, setSelectedOperator] = useState<SearchOperator | null>(null);

  // Step 4: Documents
  const [idDoc, setIdDoc] = useState<UploadedDoc | null>(null);
  const [licenceDoc, setLicenceDoc] = useState<UploadedDoc | null>(null);
  const [driverCardDoc, setDriverCardDoc] = useState<UploadedDoc | null>(null);

  // Step 5: Review & submit
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const q = operatorQuery.trim();
    if (!q) {
      setMatchingOperators([]);
      setSearchingOps(false);
      return;
    }
    let active = true;
    setSearchingOps(true);
    const timer = window.setTimeout(() => {
      api
        .get<{ success: boolean; data: SearchOperator[] }>(endpoints.auth.operatorSearch, {
          params: { q },
        })
        .then((res) => {
          if (active) setMatchingOperators(Array.isArray(res.data.data) ? res.data.data : []);
        })
        .catch(() => {
          if (active) setMatchingOperators([]);
        })
        .finally(() => {
          if (active) setSearchingOps(false);
        });
    }, 250);

    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [operatorQuery]);

  const handleFileChange = (file: File | null, onLoad: (doc: UploadedDoc) => void) => {
    if (!file) return;
    if (file.size > 10 * 1024 * 1024) {
      toast.error('Maximum file size is 10 MB.');
      return;
    }
    onLoad({
      file,
      name: file.name,
      previewUrl: URL.createObjectURL(file),
      isImage: file.type.startsWith('image/'),
    });
  };

  const handleNext = () => {
    if (step === 1) {
      if (!firstName.trim() || !email.trim()) {
        toast.error('Please enter your first name and e-mail.');
        return;
      }
    }
    setStep((s) => Math.min(5, s + 1));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleBack = () => {
    setStep((s) => Math.max(1, s - 1));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!acceptedTerms) {
      toast.error('Please accept the terms and privacy policy.');
      return;
    }
    if (!password || password.length < 6) {
      toast.error('Please enter a password of at least 6 characters.');
      setStep(1);
      return;
    }

    const formData = new FormData();
    formData.append('firstName', firstName.trim());
    formData.append('lastName', lastName.trim());
    if (phone.trim()) formData.append('phone', phone.trim());
    formData.append('email', email.trim());
    formData.append('password', password);
    formData.append('hasOperator', String(hasOperator && Boolean(selectedOperator)));
    if (hasOperator && selectedOperator?.id) {
      formData.append('operatorId', selectedOperator.id);
    }
    formData.append('acceptedTerms', 'true');

    if (idDoc?.file) formData.append('idDoc', idDoc.file);
    if (licenceDoc?.file) formData.append('drivingLicenceDoc', licenceDoc.file);
    if (driverCardDoc?.file) formData.append('driverCardDoc', driverCardDoc.file);

    setSubmitting(true);
    try {
      await api.post(endpoints.auth.driverRegister, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      toast.success('Driver application submitted for review!');
      navigate(paths.login);
    } catch (err: any) {
      const msg =
        err?.response?.data?.message ||
        'Failed to submit driver application. Please try again.';
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const fullName = `${firstName} ${lastName}`.trim() || '—';
  const docCount = [idDoc, licenceDoc, driverCardDoc].filter(Boolean).length;

  return (
    <div className="min-h-screen bg-[#F9FBF9] px-4 py-8 text-slate-900">
      <div className="mx-auto max-w-2xl space-y-6">
        {/* Top Brand & Language Bar */}
        <div className="flex items-center justify-between">
          <Link to={paths.login} className="inline-flex items-center gap-2 text-lg font-bold tracking-tight text-[#133A28]">
            <svg viewBox="0 0 248 282" aria-hidden="true" className="h-7 w-auto" fill="currentColor">
              <path d="M73.94,263L74.17,262.25L91,247.48L171.33,179.25L172.34,176.5C175.97,166.59 150.75,147.2 142,146.8L117.75,145.71L54.57,145.25L54.36,144.75L55.19,143L77,124.11L145.55,65.5L147.04,62.5C149.63,57.29 136.61,49.29 132.75,49.17L98.5,48.07L24.75,47.57L22.5,45.76L21.67,44.5L21.49,19.25L22.5,17.07L23.6,16.25L56,15.68L137.75,16.36L160.5,17.71C193.55,19.66 203.74,66.99 189.58,90.25C179.45,106.89 168.79,104.3 160.4,112.75C160.44,114.01 173.79,115.39 175.5,115.86C177.63,116.45 179.55,117.36 181.75,117.86C192.52,120.31 203.59,128.88 211.04,136.75C253.23,181.31 223.89,261.12 168.25,263.4L146.25,264.3L74.5,264L73.94,263Z" />
              <path d="M22.75,261.83L21.97,261.25L21.23,238.75L21.76,173.75C21.79,169.89 29.63,162.31 33.47,162.25L67.5,161.68L139.5,162.17L139.81,162.75L139.78,163.5L121,180.08L23.75,261.8L22.75,261.83Z" />
              <path d="M22.5,126.93L22.25,126.68L21.68,104.75L22.14,66L22.36,65.75L59,65.23L92.84,65.75L93.75,66.61L93.77,67.25L23.5,126.86L22.5,126.93Z" />
            </svg>
            <span>Bellerue</span>
          </Link>

          <div className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white p-1 text-[11px] font-bold">
            {(['fr', 'nl', 'en'] as const).map((lng) => {
              const active = i18n.language === lng;
              return (
                <button
                  key={lng}
                  type="button"
                  onClick={() => void i18n.changeLanguage(lng)}
                  className={`rounded-full px-2.5 py-1 uppercase transition ${
                    active ? 'bg-[#133A28] text-white' : 'text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  {lng}
                </button>
              );
            })}
          </div>
        </div>

        {/* Heading */}
        <div>
          <div className="flex items-center justify-between gap-3">
            <h1 className="text-3xl font-bold tracking-tight text-[#133A28]">
              Become a BELLERUE driver
            </h1>
            <Link to={paths.login} className="shrink-0 text-sm font-semibold text-[#133A28] underline">
              Open my account
            </Link>
          </div>
          <p className="mt-2 text-sm text-slate-600">
            Create your account, complete your taxi file and upload your documents. Every file is
            reviewed before access to rides.
          </p>
        </div>

        {/* Stepper Pills */}
        <div className="flex flex-wrap gap-2">
          {STEPS.map((label, index) => {
            const num = index + 1;
            const active = step === num;
            return (
              <button
                key={label}
                type="button"
                onClick={() => num <= step && setStep(num)}
                className={`rounded-full px-4 py-1.5 text-xs font-semibold transition ${
                  active
                    ? 'bg-[#133A28] text-white shadow-xs'
                    : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* STEP 1: Account */}
          {step === 1 && (
            <div className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-700">First name</label>
                  <input
                    type="text"
                    required
                    value={firstName}
                    onChange={(e) => setFirstName(e.target.value)}
                    placeholder="First name"
                    className="h-11 w-full rounded-xl border border-slate-200 bg-white px-4 text-sm outline-none focus:border-[#133A28]"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-700">Last name</label>
                  <input
                    type="text"
                    value={lastName}
                    onChange={(e) => setLastName(e.target.value)}
                    placeholder="Last name"
                    className="h-11 w-full rounded-xl border border-slate-200 bg-white px-4 text-sm outline-none focus:border-[#133A28]"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">Phone number</label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+32 470 00 00 00"
                  className="h-11 w-full rounded-xl border border-slate-200 bg-white px-4 text-sm outline-none focus:border-[#133A28]"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">E-mail</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="driver@bellerue.be"
                  className="h-11 w-full rounded-xl border border-slate-200 bg-white px-4 text-sm outline-none focus:border-[#133A28]"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">Password</label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="h-11 w-full rounded-xl border border-slate-200 bg-white px-4 text-sm outline-none focus:border-[#133A28]"
                />
              </div>

              <div className="border-t border-slate-200 pt-4">
                <button
                  type="button"
                  onClick={handleNext}
                  className="h-11 w-full rounded-full bg-[#A6E234] text-sm font-bold text-[#133A28] shadow-xs transition hover:bg-[#97d428]"
                >
                  Continue
                </button>
              </div>
            </div>
          )}

          {/* STEP 2: Operator Registration */}
          {step === 2 && (
            <div className="space-y-4">
              <label className="inline-flex cursor-pointer items-center gap-2 text-sm font-medium text-slate-800">
                <input
                  type="checkbox"
                  checked={hasOperator}
                  onChange={(e) => setHasOperator(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 accent-[#133A28]"
                />
                Do you have an operator?
              </label>

              {hasOperator && (
                <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5">
                  <p className="text-xs text-slate-500">
                    Search after verified sign-in. Only a unique name is shown; contact details stay private.
                  </p>
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                      Operator name or phone number
                    </label>
                    <input
                      type="text"
                      value={operatorQuery}
                      onChange={(e) => setOperatorQuery(e.target.value)}
                      placeholder="Search operator..."
                      className="h-11 w-full rounded-xl border border-slate-200 bg-white px-4 text-sm outline-none focus:border-[#133A28]"
                    />
                  </div>

                  {searchingOps && (
                    <p className="text-xs text-slate-400">Searching operators...</p>
                  )}

                  {!searchingOps && operatorQuery.trim() && matchingOperators.length === 0 && (
                    <p className="text-xs text-slate-500">No matching operators found.</p>
                  )}

                  {matchingOperators.length > 0 && (
                    <ul className="divide-y divide-slate-100 rounded-xl border border-slate-100">
                      {matchingOperators.map((op) => {
                        const chosen = selectedOperator?.id === op.id;
                        return (
                          <li key={op.id} className="flex items-center justify-between px-3 py-2.5 text-sm">
                            <div>
                              <p className="font-medium text-slate-800">{op.name}</p>
                              <p className="text-xs text-slate-400">{op.city}</p>
                            </div>
                            <button
                              type="button"
                              onClick={() => setSelectedOperator(chosen ? null : op)}
                              className={`rounded-lg px-3 py-1 text-xs font-semibold ${
                                chosen
                                  ? 'bg-[#133A28] text-white'
                                  : 'border border-slate-200 text-slate-700 hover:bg-slate-50'
                              }`}
                            >
                              {chosen ? 'Selected' : 'Select'}
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  )}

                  {selectedOperator && (
                    <p className="text-xs font-semibold text-[#15803D]">
                      Selected operator: {selectedOperator.name}
                    </p>
                  )}

                  <span className="inline-block text-xs font-medium text-slate-400">Find</span>
                </div>
              )}

              <p className="text-xs text-slate-500">
                Invitations are sent only after your verified application is saved. You can also link
                partners later in your account.
              </p>

              <div className="flex items-center gap-4 border-t border-slate-200 pt-4">
                <button
                  type="button"
                  onClick={handleBack}
                  className="px-4 py-2 text-sm font-semibold text-slate-700 hover:text-[#133A28]"
                >
                  Back
                </button>
                <button
                  type="button"
                  onClick={handleNext}
                  className="h-11 flex-1 rounded-full bg-[#A6E234] text-sm font-bold text-[#133A28] shadow-xs transition hover:bg-[#97d428]"
                >
                  Continue
                </button>
              </div>
            </div>
          )}

          {/* STEP 3: Fleet Invitations */}
          {step === 3 && (
            <div className="space-y-4">
              <p className="text-sm text-slate-600">
                Invitations are sent only after your verified application is saved. You can also link
                partners later in your account.
              </p>

              <div className="flex items-center gap-4 border-t border-slate-200 pt-4">
                <button
                  type="button"
                  onClick={handleBack}
                  className="px-4 py-2 text-sm font-semibold text-slate-700 hover:text-[#133A28]"
                >
                  Back
                </button>
                <button
                  type="button"
                  onClick={handleNext}
                  className="h-11 flex-1 rounded-full bg-[#A6E234] text-sm font-bold text-[#133A28] shadow-xs transition hover:bg-[#97d428]"
                >
                  Continue
                </button>
              </div>
            </div>
          )}

          {/* STEP 4: Documents */}
          {step === 4 && (
            <div className="space-y-4">
              <p className="text-xs text-slate-500">
                JPG, PNG, PDF or HEIC · maximum 10 MB each · private storage
              </p>

              {[
                { label: 'Document ID', doc: idDoc, setDoc: setIdDoc },
                { label: 'Driving licence document', doc: licenceDoc, setDoc: setLicenceDoc },
                { label: 'Driver card document', doc: driverCardDoc, setDoc: setDriverCardDoc },
              ].map(({ label, doc, setDoc }) => (
                <div key={label} className="rounded-2xl border border-slate-200 bg-white p-5">
                  <p className="mb-3 text-sm font-bold text-slate-900">{label}</p>
                  <input
                    type="file"
                    accept=".jpg,.jpeg,.png,.pdf,.heic"
                    onChange={(e) => handleFileChange(e.target.files?.[0] ?? null, setDoc)}
                    className="block w-full rounded-xl border border-slate-200 p-2 text-xs text-slate-700 file:mr-3 file:rounded-lg file:border-0 file:bg-slate-100 file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-slate-700"
                  />
                  <p className="mt-1.5 text-[11px] text-slate-400">
                    JPG, PNG, PDF or HEIC · maximum 10 MB each · private storage
                  </p>
                  {doc && (
                    <div className="mt-3 space-y-2">
                      <p className="text-xs font-medium text-slate-700">{doc.name}</p>
                      {doc.isImage && (
                        <img
                          src={doc.previewUrl}
                          alt={doc.name}
                          className="max-h-40 rounded-xl border border-slate-200 object-contain"
                        />
                      )}
                    </div>
                  )}
                </div>
              ))}

              <div className="flex items-center gap-4 border-t border-slate-200 pt-4">
                <button
                  type="button"
                  onClick={handleBack}
                  className="px-4 py-2 text-sm font-semibold text-slate-700 hover:text-[#133A28]"
                >
                  Back
                </button>
                <button
                  type="button"
                  onClick={handleNext}
                  className="h-11 flex-1 rounded-full bg-[#A6E234] text-sm font-bold text-[#133A28] shadow-xs transition hover:bg-[#97d428]"
                >
                  Continue
                </button>
              </div>
            </div>
          )}

          {/* STEP 5: Review & Submit */}
          {step === 5 && (
            <div className="space-y-5">
              <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
                <h2 className="mb-4 text-lg font-bold text-[#133A28]">Application summary</h2>
                <dl className="divide-y divide-slate-100 text-sm">
                  {[
                    ['First name', fullName],
                    ['Email', email || '—'],
                    ['Phone', phone || '—'],
                    ['Operator', selectedOperator?.name || 'Not selected yet'],
                    ['Documents attached', `${docCount} / 3`],
                  ].map(([k, v]) => (
                    <div key={String(k)} className="grid grid-cols-2 gap-4 py-2.5">
                      <dt className="text-slate-500">{k}</dt>
                      <dd className="font-medium text-slate-900">{v}</dd>
                    </div>
                  ))}
                </dl>
                <p className="mt-3 text-[11px] text-slate-400">
                  Plan values are checked again when you submit.
                </p>
              </div>

              <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-slate-700">
                <input
                  type="checkbox"
                  checked={acceptedTerms}
                  onChange={(e) => setAcceptedTerms(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 accent-[#133A28]"
                />
                <span>
                  I accept the terms and privacy policy.{' '}
                  <span className="underline">Terms</span> · <span className="underline">Privacy policy</span>
                </span>
              </label>

              <div className="flex items-center gap-4 border-t border-slate-200 pt-4">
                <button
                  type="button"
                  onClick={handleBack}
                  className="px-4 py-2 text-sm font-semibold text-slate-700 hover:text-[#133A28]"
                >
                  Back
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="h-11 flex-1 rounded-full bg-[#A6E234] text-sm font-bold text-[#133A28] shadow-xs transition hover:bg-[#97d428] disabled:opacity-60"
                >
                  {submitting ? 'Submitting...' : 'Submit for review'}
                </button>
              </div>
            </div>
          )}
        </form>

        <p className="text-xs text-slate-600">
          Already registered? Sign in to reuse your account.{' '}
          <Link to={paths.login} className="font-semibold text-[#133A28] underline">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
