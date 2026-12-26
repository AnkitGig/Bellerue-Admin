import { useUiText } from '../../i18n/useUiText';
import { useAuth } from '../../store/authStore';
import { useNotifications } from '../../store/notificationStore';
export function NotificationList() {
  const tr = useUiText();
  const audience = useAuth((s) => s.user?.operatorId) ?? 'admin';
  const { notes, markRead } = useNotifications();
  const list = notes.filter((n) => n.to === audience);
  return (
    <div className="max-w-2xl space-y-2">
      <h1 className="text-xl font-semibold text-navy">{tr('Notifications')}</h1>
      <button className="btn" onClick={() => markRead(audience)}>{tr('Mark all as read')}</button>
      {list.map((n) => <p key={n.id} className={`rounded-lg border bg-white p-3 text-sm ${n.read ? 'text-slate-500' : 'font-medium'}`}>{n.text}</p>)}
      {!list.length && <p className="text-sm text-slate-500">{tr('No notifications yet.')}</p>}
    </div>
  );
}
