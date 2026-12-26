import { useState } from 'react';
import { toast } from 'sonner';
import { useUiText } from '../../i18n/useUiText';
import type { ApiResponse } from '../../services/api/apiTypes';
import type { Status } from '../../types/common.types';

export function ReviewActions({
  status,
  onChange,
}: {
  status: Status;
  onChange: (s: Status, reason?: string) => Promise<ApiResponse<null>>;
}) {
  const [busy, setBusy] = useState(false);
  const tr = useUiText();

  const run = async (next: Status, reason?: string) => {
    setBusy(true);
    try {
      toast.success((await onChange(next, reason)).message);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Request failed');
    } finally {
      setBusy(false);
    }
  };

  const reject = () => {
    const reason = window.prompt('Rejection reason (required)')?.trim();
    if (reason) void run('REJECTED', reason);
  };

  return (
    <div className="flex items-center gap-1.5">
      {status !== 'APPROVED' && (
        <button
          type="button"
          className="inline-flex items-center rounded-lg bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 transition hover:bg-emerald-100 disabled:opacity-40"
          disabled={busy}
          onClick={() => void run('APPROVED')}
        >
          {tr(status === 'SUSPENDED' ? 'Reactivate' : 'Approve')}
        </button>
      )}
      {(status === 'PENDING' || status === 'UNDER_REVIEW' || status === 'REUPLOAD_REQUESTED') && (
        <button
          type="button"
          className="inline-flex items-center rounded-lg bg-rose-50 px-2.5 py-1 text-xs font-semibold text-rose-700 transition hover:bg-rose-100 disabled:opacity-40"
          disabled={busy}
          onClick={reject}
        >
          {tr('Reject')}
        </button>
      )}
      {status === 'APPROVED' && (
        <button
          type="button"
          className="inline-flex items-center rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-600 transition hover:bg-slate-50 disabled:opacity-40"
          disabled={busy}
          onClick={() => void run('SUSPENDED')}
        >
          {tr('Suspend')}
        </button>
      )}
    </div>
  );
}
