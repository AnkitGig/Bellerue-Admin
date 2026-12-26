import { Navigate } from 'react-router-dom';
import { useAuth } from '../../store/authStore';
import type { Role } from '../../types/common.types';
import { AppLayout } from '../../layouts/AppLayout';
export function ProtectedRoute({ role }: { role: Role }) {
  const user = useAuth((s) => s.user);
  return user?.role === role ? <AppLayout /> : <Navigate to="/login" replace />;
}
