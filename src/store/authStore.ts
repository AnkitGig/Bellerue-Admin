import { create } from 'zustand';
import { users } from '../mock-data/users';
import type { User } from '../types/common.types';
// Demo only. The real backend must enforce authentication and authorization.
export const useAuth = create<{ user: User | null; login: (email: string) => boolean; logout: () => void }>((set) => ({
  user: null,
  login: (email) => { const user = users.find((u) => u.email === email) ?? null; set({ user }); return !!user; },
  logout: () => set({ user: null }),
}));
