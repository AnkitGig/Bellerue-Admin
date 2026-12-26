import { useData } from '../../../../store';
import { useAuth } from '../../../../store/authStore';
import { StatusBadge } from '../../../../components/common/StatusBadge';
import { CompanyInformation } from '../components/CompanyInformation';
import { CompanyDocuments } from '../components/CompanyDocuments';
export function CompanyProfile() {
  const id = useAuth((s) => s.user?.operatorId);
  const operator = useData((s) => s.operators.find((o) => o.id === id));
  if (!operator) return null;
  return (
    <div className="max-w-3xl space-y-4">
      <h1 className="flex items-center gap-3 text-xl font-semibold text-navy">Company profile<StatusBadge status={operator.status} /></h1>
      <CompanyInformation key={operator.id} operator={operator} />
      <h2 className="pt-4 font-semibold">Company documents</h2>
      <CompanyDocuments operatorId={operator.id} />
    </div>
  );
}
