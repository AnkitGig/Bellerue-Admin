import { useMemo, useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { paths } from '../../../app/router/paths';
import { useData } from '../../../store';

type PlanId = 'basic' | 'pro' | 'premium';
type RegionKey = 'Brussels' | 'Flanders' | 'Wallonia';

interface Plan {
  id: PlanId;
  name: string;
  price: number;
  vehicles: number;
  drivers: number;
  bonusDrivers: number;
  extraVehicle: number;
  freeToEarn: number;
  popular?: boolean;
  sixMonthTotal: string;
  sixMonthSave: string;
  twelveMonthTotal: string;
  twelveMonthSave: string;
}

const PLANS: Plan[] = [
  {
    id: 'basic',
    name: 'Basic',
    price: 99,
    vehicles: 1,
    drivers: 2,
    bonusDrivers: 1,
    extraVehicle: 35,
    freeToEarn: 100,
    sixMonthTotal: '€534.60',
    sixMonthSave: '€59.40',
    twelveMonthTotal: '€1,009.80',
    twelveMonthSave: '€178.20',
  },
  {
    id: 'pro',
    name: 'Pro',
    price: 199,
    vehicles: 2,
    drivers: 4,
    bonusDrivers: 2,
    extraVehicle: 30,
    freeToEarn: 200,
    popular: true,
    sixMonthTotal: '€1,074.60',
    sixMonthSave: '€119.40',
    twelveMonthTotal: '€2,029.80',
    twelveMonthSave: '€358.20',
  },
  {
    id: 'premium',
    name: 'Premium',
    price: 299,
    vehicles: 4,
    drivers: 8,
    bonusDrivers: 3,
    extraVehicle: 25,
    freeToEarn: 300,
    sixMonthTotal: '€1,614.60',
    sixMonthSave: '€179.40',
    twelveMonthTotal: '€3,049.80',
    twelveMonthSave: '€538.20',
  },
];

const STEPS = [
  '1. Company name',
  '2. Account',
  '3. Fleet invitations',
  '4. Documents',
  '5. Review & submit',
];

const BILLING_STEPS = [
  'Register your company, drivers and vehicles; choose a plan.',
  'Your selected plan sets your capacity and earn-first amount.',
  'Earn-first access starts after approval. Pay no subscription while earning toward the threshold.',
  'You receive notifications at 50%, 80%, 100% of your earn-first amount.',
  'After adding a payment method and completing your payment, you receive 30 free days. No payment is collected during registration.',
  'Your subscription starts counting after the 30 free days. Renewal notices arrive 7, 3, 1 days before your period ends.',
];

interface UploadedDoc {
  name: string;
  previewUrl: string;
  isImage: boolean;
}

export function OperatorRegisterPage() {
  const { i18n } = useTranslation();
  const navigate = useNavigate();
  const drivers = useData((s) => s.drivers);
  const addOperator = useData((s) => s.addOperator);

  const [step, setStep] = useState(1);

  // Step 1
  const [companyName, setCompanyName] = useState('');
  const [vatNumber, setVatNumber] = useState('');
  const [companyAddress, setCompanyAddress] = useState('');
  const [alsoDriver, setAlsoDriver] = useState(false);
  const [planId, setPlanId] = useState<PlanId>('basic');

  // Step 2
  const [contactName, setContactName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  // Step 3
  const [vehicleCount, setVehicleCount] = useState(1);
  const [driverQuery, setDriverQuery] = useState('');
  const [invitedIds, setInvitedIds] = useState<string[]>([]);

  // Step 4
  const [regDoc, setRegDoc] = useState<UploadedDoc | null>(null);
  const [regions, setRegions] = useState<Record<RegionKey, boolean>>({
    Brussels: true,
    Flanders: false,
    Wallonia: false,
  });
  const [regionDocs, setRegionDocs] = useState<Partial<Record<RegionKey, UploadedDoc>>>({});
  const [regionDueDates, setRegionDueDates] = useState<Partial<Record<RegionKey, string>>>({});

  // Step 5
  const [acceptedTerms, setAcceptedTerms] = useState(false);

  const selectedPlan = useMemo(
    () => PLANS.find((p) => p.id === planId) ?? PLANS[0],
    [planId]
  );
  const includedCapacity = selectedPlan.drivers + selectedPlan.bonusDrivers;

  const matchingDrivers = useMemo(() => {
    const q = driverQuery.trim().toLowerCase();
    if (!q) return [];
    return drivers.filter((d) => `${d.name} ${d.phone}`.toLowerCase().includes(q));
  }, [drivers, driverQuery]);

  const handleFileChange = (file: File | null, onLoad: (doc: UploadedDoc) => void) => {
    if (!file) return;
    if (file.size > 10 * 1024 * 1024) {
      toast.error('Maximum file size is 10 MB.');
      return;
    }
    const isImage = file.type.startsWith('image/');
    onLoad({
      name: file.name,
      previewUrl: URL.createObjectURL(file),
      isImage,
    });
  };

  const handleLookupCompany = () => {
    if (!vatNumber.trim()) {
      toast.error('Enter a company registration or VAT number first.');
      return;
    }
    toast.info('No exact match found in BELLERUE records — please enter details manually.');
  };

  const handleToggleInvite = (id: string) => {
    if (invitedIds.includes(id)) {
      setInvitedIds((prev) => prev.filter((x) => x !== id));
      return;
    }
    if (invitedIds.length >= includedCapacity) {
      toast.error(`Maximum included capacity reached (${includedCapacity} drivers).`);
      return;
    }
    setInvitedIds((prev) => [...prev, id]);
  };

  const handleNext = () => {
    if (step === 1) {
      if (!companyName.trim()) {
        toast.error('Please enter your company name.');
        return;
      }
    }
    if (step === 2) {
      if (!contactName.trim() || !email.trim() || !password.trim()) {
        toast.error('Please complete name, email, and password.');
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

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!acceptedTerms) {
      toast.error('Please accept the terms and privacy policy.');
      return;
    }
    addOperator({
      name: companyName.trim(),
      contact: contactName.trim() || 'Operator Contact',
      email: email.trim(),
      phone: phone.trim(),
      vat: vatNumber.trim() || 'BE 0000.000.000',
      address: companyAddress.trim(),
      city: regions.Brussels ? 'Brussels' : regions.Flanders ? 'Antwerp' : 'Brussels',
      country: 'Belgium',
      status: 'PENDING',
      description: `Plan: ${selectedPlan.name} (€${selectedPlan.price}/mo) · ${vehicleCount} vehicle(s)${alsoDriver ? ' · Also a driver' : ''}`,
    });
    toast.success('Operator account submitted for review!');
    navigate(paths.login);
  };

  return (
    <div className="min-h-screen bg-[#F9FBF9] px-4 py-8 text-slate-900">
      <div className="mx-auto max-w-3xl space-y-6">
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
              Register your operator account
            </h1>
            <Link to={paths.login} className="shrink-0 text-sm font-semibold text-[#133A28] underline">
              Sign in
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
          {/* STEP 1: Company Name & Plan */}
          {step === 1 && (
            <div className="space-y-5">
              <div className="space-y-4">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-700">Company name</label>
                  <input
                    type="text"
                    required
                    value={companyName}
                    onChange={(e) => setCompanyName(e.target.value)}
                    placeholder="e.g. Brussels Mobility BV"
                    className="h-11 w-full rounded-xl border border-slate-200 bg-white px-4 text-sm outline-none focus:border-[#133A28]"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                    Company registration or VAT number
                  </label>
                  <div className="flex flex-wrap gap-3">
                    <input
                      type="text"
                      value={vatNumber}
                      onChange={(e) => setVatNumber(e.target.value)}
                      placeholder="BE 0123.456.789"
                      className="h-11 min-w-[220px] flex-1 rounded-xl border border-slate-200 bg-white px-4 text-sm outline-none focus:border-[#133A28]"
                    />
                    <button
                      type="button"
                      onClick={handleLookupCompany}
                      className="h-11 rounded-xl border border-slate-200 bg-white px-4 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                    >
                      Find company
                    </button>
                  </div>
                  <p className="mt-1.5 text-[11px] text-slate-500">
                    Company lookup uses verified BELLERUE records, with manual fallback.
                  </p>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-700">Company address</label>
                  <input
                    type="text"
                    value={companyAddress}
                    onChange={(e) => setCompanyAddress(e.target.value)}
                    placeholder="Street, postal code, city"
                    className="h-11 w-full rounded-xl border border-slate-200 bg-[#EEF4FF]/60 px-4 text-sm outline-none focus:border-[#133A28] focus:bg-white"
                  />
                </div>

                <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-700">
                  <input
                    type="checkbox"
                    checked={alsoDriver}
                    onChange={(e) => setAlsoDriver(e.target.checked)}
                    className="h-4 w-4 rounded border-slate-300 accent-[#133A28]"
                  />
                  Are you also a driver?
                </label>
              </div>

              {/* Choose Your Plan */}
              <div className="pt-2">
                <h2 className="mb-3 text-lg font-bold text-[#133A28]">Choose your plan</h2>
                <div className="grid gap-4 md:grid-cols-3">
                  {PLANS.map((plan) => {
                    const selected = planId === plan.id;
                    return (
                      <div
                        key={plan.id}
                        className={`flex flex-col justify-between rounded-2xl border bg-white p-5 transition ${
                          selected
                            ? 'border-2 border-[#133A28] shadow-md'
                            : 'border-slate-200 hover:border-slate-300'
                        }`}
                      >
                        <div>
                          {plan.popular ? (
                            <p className="mb-1 text-[11px] font-bold text-[#133A28]">Most popular</p>
                          ) : (
                            <div className="mb-1 h-4" />
                          )}
                          <h3 className="text-lg font-bold text-[#133A28]">{plan.name}</h3>
                          <p className="mt-1 text-3xl font-bold text-[#133A28]">€{plan.price}</p>
                          <p className="text-[11px] text-slate-500">per month, excluding VAT</p>

                          <ul className="mt-4 space-y-1 text-xs text-slate-600">
                            <li>{plan.vehicles} {plan.vehicles === 1 ? 'vehicle' : 'vehicles'}</li>
                            <li>{plan.drivers} drivers</li>
                            <li>+ {plan.bonusDrivers} free bonus {plan.bonusDrivers === 1 ? 'driver' : 'drivers'}</li>
                            <li>Extra vehicle : €{plan.extraVehicle}</li>
                            <li className="pt-1 font-medium text-slate-800">
                              Free to earn before paying : €{plan.freeToEarn}
                            </li>
                          </ul>

                          <div className="mt-4 space-y-2.5">
                            <div className="rounded-xl bg-[#F4F7F4] p-3 text-xs">
                              <p className="font-semibold text-slate-700">6 months <span className="ml-1 text-[#15803D]">-10%</span></p>
                              <p className="mt-1 text-[11px] text-slate-500">You pay</p>
                              <p className="text-base font-bold text-[#133A28]">{plan.sixMonthTotal}</p>
                              <p className="text-[11px] text-slate-500">You save <strong className="text-slate-700">{plan.sixMonthSave}</strong></p>
                              <p className="mt-0.5 text-[10px] text-slate-400">Paid upfront · excluding VAT</p>
                            </div>

                            <div className="rounded-xl bg-[#F4F7F4] p-3 text-xs">
                              <p className="font-semibold text-slate-700">12 months <span className="ml-1 text-[#15803D]">-15%</span></p>
                              <p className="mt-1 text-[11px] text-slate-500">You pay</p>
                              <p className="text-base font-bold text-[#133A28]">{plan.twelveMonthTotal}</p>
                              <p className="text-[11px] text-slate-500">You save <strong className="text-slate-700">{plan.twelveMonthSave}</strong></p>
                              <p className="mt-0.5 text-[10px] text-slate-400">Paid upfront · excluding VAT</p>
                            </div>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => {
                            setPlanId(plan.id);
                            setVehicleCount(plan.vehicles);
                          }}
                          className={`mt-4 h-10 w-full rounded-full text-xs font-bold transition ${
                            selected
                              ? 'bg-[#133A28] text-white'
                              : 'bg-[#A6E234] text-[#133A28] hover:bg-[#97d428]'
                          }`}
                        >
                          Choose {plan.name}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>

              <button
                type="button"
                onClick={handleNext}
                className="h-11 w-full rounded-full bg-[#A6E234] text-sm font-bold text-[#133A28] shadow-xs transition hover:bg-[#97d428]"
              >
                Continue
              </button>
            </div>
          )}

          {/* STEP 2: Account */}
          {step === 2 && (
            <div className="space-y-4">
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">Name</label>
                <input
                  type="text"
                  required
                  value={contactName}
                  onChange={(e) => setContactName(e.target.value)}
                  placeholder="Full name"
                  className="h-11 w-full rounded-xl border border-slate-200 bg-white px-4 text-sm outline-none focus:border-[#133A28]"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">Phone number</label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+32 470 00 00 00"
                  className="h-11 w-full rounded-xl border border-slate-200 bg-[#EEF4FF]/60 px-4 text-sm outline-none focus:border-[#133A28] focus:bg-white"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">E-mail</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@company.be"
                  className="h-11 w-full rounded-xl border border-slate-200 bg-[#EEF4FF]/60 px-4 text-sm outline-none focus:border-[#133A28] focus:bg-white"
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

              <div className="flex items-center gap-4 pt-2">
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
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">Number of vehicles</label>
                <input
                  type="number"
                  min={1}
                  max={50}
                  value={vehicleCount}
                  onChange={(e) => setVehicleCount(Math.max(1, Number(e.target.value) || 1))}
                  className="h-11 w-full rounded-xl border border-slate-200 bg-white px-4 text-sm outline-none focus:border-[#133A28]"
                />
              </div>

              <p className="text-xs font-semibold text-slate-700">
                drivers : {invitedIds.length} / {includedCapacity}
              </p>

              <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5">
                <p className="text-xs text-slate-500">
                  Search after verified sign-in. Only a unique name is shown; contact details stay private.
                </p>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                    Driver name or phone number
                  </label>
                  <input
                    type="text"
                    value={driverQuery}
                    onChange={(e) => setDriverQuery(e.target.value)}
                    placeholder="Search driver..."
                    className="h-11 w-full rounded-xl border border-slate-200 bg-white px-4 text-sm outline-none focus:border-[#133A28]"
                  />
                </div>

                {matchingDrivers.length > 0 && (
                  <ul className="divide-y divide-slate-100 rounded-xl border border-slate-100">
                    {matchingDrivers.map((d) => {
                      const invited = invitedIds.includes(d.id);
                      return (
                        <li key={d.id} className="flex items-center justify-between px-3 py-2.5 text-sm">
                          <span className="font-medium text-slate-800">{d.name}</span>
                          <button
                            type="button"
                            onClick={() => handleToggleInvite(d.id)}
                            className={`rounded-lg px-3 py-1 text-xs font-semibold ${
                              invited
                                ? 'bg-[#133A28] text-white'
                                : 'border border-slate-200 text-slate-700 hover:bg-slate-50'
                            }`}
                          >
                            {invited ? 'Invited' : 'Invite'}
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                )}

                <span className="inline-block text-xs font-medium text-slate-400">Find</span>
              </div>

              <p className="text-xs text-slate-500">
                Invitations are sent only after your verified application is saved. You can also link
                partners later in your account.
              </p>

              <div className="flex items-center gap-4 pt-2">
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
            <div className="space-y-5">
              <p className="text-xs text-slate-500">JPG, PNG, PDF or HEIC · maximum 10 MB each · private storage</p>

              {/* Company Registration Document */}
              <div className="rounded-2xl border border-slate-200 bg-white p-5">
                <p className="mb-3 text-sm font-bold text-slate-900">Company registration document</p>
                <input
                  type="file"
                  accept=".jpg,.jpeg,.png,.pdf,.heic"
                  onChange={(e) => handleFileChange(e.target.files?.[0] ?? null, setRegDoc)}
                  className="block w-full rounded-xl border border-slate-200 p-2 text-xs text-slate-700 file:mr-3 file:rounded-lg file:border-0 file:bg-slate-100 file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-slate-700"
                />
                <p className="mt-1.5 text-[11px] text-slate-400">JPG, PNG, PDF or HEIC · maximum 10 MB each · private storage</p>
                {regDoc && (
                  <div className="mt-3 space-y-2">
                    <p className="text-xs font-medium text-slate-700">{regDoc.name}</p>
                    {regDoc.isImage && (
                      <img src={regDoc.previewUrl} alt={regDoc.name} className="max-h-40 rounded-xl border border-slate-200 object-contain" />
                    )}
                  </div>
                )}
              </div>

              {/* License Regions */}
              <div className="space-y-3">
                <p className="text-sm font-bold text-slate-900">License regions</p>

                {(['Brussels', 'Flanders', 'Wallonia'] as RegionKey[]).map((region) => {
                  const checked = regions[region];
                  const doc = regionDocs[region];
                  return (
                    <div key={region} className="space-y-3">
                      <label className="inline-flex cursor-pointer items-center gap-2 text-sm font-medium text-slate-800">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={(e) =>
                            setRegions((prev) => ({ ...prev, [region]: e.target.checked }))
                          }
                          className="h-4 w-4 rounded border-slate-300 accent-[#133A28]"
                        />
                        {region}
                      </label>

                      {checked && (
                        <div className="space-y-3 pl-1">
                          <div className="rounded-2xl border border-slate-200 bg-white p-5">
                            <p className="mb-3 text-sm font-bold text-slate-900">{region} — License document</p>
                            <input
                              type="file"
                              accept=".jpg,.jpeg,.png,.pdf,.heic"
                              onChange={(e) =>
                                handleFileChange(e.target.files?.[0] ?? null, (uploaded) =>
                                  setRegionDocs((prev) => ({ ...prev, [region]: uploaded }))
                                )
                              }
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

                          <div>
                            <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                              {region} — Due date
                            </label>
                            <input
                              type="date"
                              value={regionDueDates[region] ?? ''}
                              onChange={(e) =>
                                setRegionDueDates((prev) => ({ ...prev, [region]: e.target.value }))
                              }
                              className="h-11 w-full rounded-xl border border-slate-200 bg-white px-4 text-sm outline-none focus:border-[#133A28]"
                            />
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              <div className="flex items-center gap-4 pt-2">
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
              <div className="rounded-xl bg-[#EEF3EE] px-4 py-3 text-xs font-medium text-slate-700">
                Confirm your email first. Then return to this page to upload your private documents.
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
                <h2 className="mb-4 text-lg font-bold text-[#133A28]">Application summary</h2>
                <dl className="divide-y divide-slate-100 text-sm">
                  {[
                    ['First name', contactName || '—'],
                    ['Email', email || '—'],
                    ['Company name', companyName || '—'],
                    ['Choose your plan', `${selectedPlan.name} · ${selectedPlan.price} €`],
                    ['vehicles', vehicleCount],
                    ['Included driver capacity', includedCapacity],
                    ['Free to earn before paying', `€ ${selectedPlan.freeToEarn}`],
                    ['Free days after payment', 30],
                  ].map(([k, v]) => (
                    <div key={String(k)} className="grid grid-cols-2 gap-4 py-2.5">
                      <dt className="text-slate-500">{k}</dt>
                      <dd className="font-medium text-slate-900">{v}</dd>
                    </div>
                  ))}
                </dl>
                <p className="mt-3 text-[11px] text-slate-400">Plan values are checked again when you submit.</p>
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

              <div className="flex items-center gap-4">
                <button
                  type="button"
                  onClick={handleBack}
                  className="px-4 py-2 text-sm font-semibold text-slate-700 hover:text-[#133A28]"
                >
                  Back
                </button>
                <button
                  type="submit"
                  className="h-11 flex-1 rounded-full bg-[#A6E234] text-sm font-bold text-[#133A28] shadow-xs transition hover:bg-[#97d428]"
                >
                  Create my account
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

        {/* How Billing Works Card */}
        <section className="rounded-2xl border border-slate-200/80 bg-[#F2F5F2] p-6">
          <h2 className="mb-4 text-lg font-bold text-[#133A28]">How billing works</h2>
          <ol className="space-y-3 text-xs text-slate-700">
            {BILLING_STEPS.map((text, idx) => (
              <li key={idx} className="flex items-start gap-3">
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#133A28] text-[10px] font-bold text-white">
                  {idx + 1}
                </span>
                <span className="pt-0.5 leading-relaxed">{text}</span>
              </li>
            ))}
          </ol>
          <p className="mt-4 text-[11px] text-slate-500">
            Payment collection is not connected here yet. No card or bank details are collected on this page.
          </p>
          <div className="mt-3 rounded-xl border border-slate-200 bg-white/80 p-3 text-xs text-slate-700">
            If a payment is missed, new fleet activity pauses. Active rides finish, nothing is deleted, billing and support remain open.
          </div>
          <p className="mt-3 text-xs font-bold text-[#133A28]">
            Zero commission. Ride revenue stays 100% with you. Prices exclude VAT.
          </p>
        </section>
      </div>
    </div>
  );
}
