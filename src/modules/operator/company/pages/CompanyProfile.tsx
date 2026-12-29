import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { paths } from '../../../../app/router/paths';
import {
  BuildingIcon,
  FileTextIcon,
  MapPinIcon,
} from '../../../../components/common/Icons';
import { useUiText } from '../../../../i18n/useUiText';
import { StatusBadge } from '../../../../components/common/StatusBadge';
import type { Operator } from '../../../../types/common.types';
import { CompanyDocuments } from '../components/CompanyDocuments';
import { CompanyInformation } from '../components/CompanyInformation';
import { operatorApi } from '../../services/operatorApi';

function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? '')
    .join('');
}

export function CompanyProfile() {
  const tr = useUiText();
  const [operator, setOperator] = useState<(Operator & { documents?: any[] }) | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    setLoadError('');
    operatorApi
      .getCompany()
      .then((data) => {
        if (active) setOperator(data);
      })
      .catch(() => {
        if (active) setLoadError('Failed to load company profile from server.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  if (loading) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
        Loading company profile...
      </div>
    );
  }

  if (loadError || !operator) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-rose-600">
        {loadError || 'Company profile not found.'}
      </div>
    );
  }

  const docCount = operator.documents?.length ?? 0;

  return (
    <div className="space-y-6">
      {/* Breadcrumb & Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-medium text-slate-500">
            <Link to={paths.operator.dashboard} className="text-[#15803D] hover:underline">
              Overview
            </Link>{' '}
            / <span className="text-slate-600">Company profile</span>
          </p>
          <div className="mt-1 flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-bold tracking-tight text-[#133A28]">{tr('Company profile')}</h1>
            <StatusBadge status={operator.status} />
          </div>
        </div>
      </div>

      {/* Hero Company Card */}
      <div className="flex flex-col justify-between gap-5 rounded-2xl border border-slate-200/90 bg-white p-6 shadow-sm lg:flex-row lg:items-center">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
          {operator.logo ? (
            <img
              src={operator.logo}
              alt={operator.name}
              className="h-20 w-24 shrink-0 rounded-2xl border border-slate-200 object-contain p-1.5"
            />
          ) : (
            <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-2xl bg-[#E3F1E8] text-xl font-bold text-[#133A28]">
              {initials(operator.name)}
            </div>
          )}

          <div className="space-y-1.5">
            <h2 className="text-xl font-bold text-[#133A28]">{operator.name}</h2>
            <p className="text-sm text-slate-500">
              {operator.description || `Licensed transport operator based in ${operator.city}, ${operator.country || 'Belgium'}.`}
            </p>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 pt-0.5 text-xs text-slate-600">
              <span className="inline-flex items-center gap-1">
                <MapPinIcon className="h-3.5 w-3.5 text-[#133A28]" />
                {operator.city}, {operator.country || 'Belgium'}
              </span>
              {operator.vat && <span>VAT: {operator.vat}</span>}
              {operator.phone && <span>{operator.phone}</span>}
              {operator.email && <span>{operator.email}</span>}
            </div>
          </div>
        </div>

        <div className="min-w-[220px] rounded-2xl border border-emerald-200/80 bg-[#EEF7F1] p-4">
          <p className="text-[11px] font-medium text-slate-500">Verification Status</p>
          <div className="mt-1.5">
            <StatusBadge status={operator.status} />
          </div>
          <p className="mt-2.5 text-xs font-semibold text-slate-800">Operator ID: {operator.id}</p>
          <p className="mt-0.5 text-xs text-slate-500">
            {docCount} company {docCount === 1 ? 'document' : 'documents'}
          </p>
        </div>
      </div>

      {/* Company Information Card */}
      <section className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-sm">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-4">
          <h2 className="flex items-center gap-2.5 text-base font-bold text-[#133A28]">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#EEF7F1] text-[#133A28]">
              <BuildingIcon className="h-4 w-4" />
            </span>
            Company information
          </h2>
          <span className="rounded-lg bg-amber-50 px-3 py-1 text-[11px] font-medium text-amber-800">
            Changing verified fields sends the profile back for review.
          </span>
        </div>

        <CompanyInformation key={operator.id} operator={operator} />
      </section>

      {/* Company Documents Section */}
      <section className="space-y-4">
        <h2 className="flex items-center gap-2.5 text-xl font-bold text-[#133A28]">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#EEF7F1] text-[#133A28]">
            <FileTextIcon className="h-4 w-4" />
          </span>
          {tr('Company documents')}
        </h2>
        <CompanyDocuments operatorId={operator.id} />
      </section>
    </div>
  );
}
