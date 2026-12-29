import { useUiText } from '../../i18n/useUiText';
import type { Status } from '../../types/common.types';

const tone: Record<Status, string> = {
  APPROVED: 'bg-emerald-50 text-emerald-700 border border-emerald-200/70',
  PENDING: 'bg-amber-50 text-amber-700 border border-amber-200/70',
  UNDER_REVIEW: 'bg-sky-50 text-sky-700 border border-sky-200/70',
  REJECTED: 'bg-rose-50 text-rose-700 border border-rose-200/70',
  SUSPENDED: 'bg-rose-50 text-rose-700 border border-rose-200/70',
  REUPLOAD_REQUESTED: 'bg-orange-50 text-orange-700 border border-orange-200/70',
};

const label: Record<Status, string> = {
  APPROVED: 'Approved',
  PENDING: 'Pending',
  UNDER_REVIEW: 'Under Review',
  REJECTED: 'Rejected',
  SUSPENDED: 'Suspended',
  REUPLOAD_REQUESTED: 'Reupload Requested',
};

export function StatusBadge({ status }: { status: Status }) {
  const tr = useUiText();
  const translated = tr(status);
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${tone[status]}`}>
      {translated === status ? label[status] : translated}
    </span>
  );
}
