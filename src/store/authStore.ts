import axios from 'axios';
import { create } from 'zustand';
import { users } from '../mock-data/users';
import { endpoints } from '../services/api/apiEndpoints';
import { api } from '../services/api/axiosInstance';
import type { Role, User } from '../types/common.types';

const TOKEN_KEY = 'bellerue_access_token';
const REFRESH_KEY = 'bellerue_refresh_token';
const USER_KEY = 'bellerue_user';

function loadStoredUser(): User | null {
  try {
    const raw = localStorage.getItem(USER_KEY);
    return raw ? (JSON.parse(raw) as User) : null;
  } catch {
    return null;
  }
}

interface LoginResponse {
  success: boolean;
  data: {
    user: {
      id: string;
      name: string;
      email: string;
      role: string;
      operatorId?: string | null;
    };
    accessToken: string;
    refreshToken: string;
  };
}

interface AuthState {
  user: User | null;
  accessToken: string | null;
  login: (email: string) => boolean;
  loginWithApi: (email: string, password: string) => Promise<{ ok: boolean; error?: string; role?: Role }>;
  logout: () => void;
}

export const useAuth = create<AuthState>((set) => ({
  user: typeof window !== 'undefined' ? loadStoredUser() : null,
  accessToken: typeof window !== 'undefined' ? localStorage.getItem(TOKEN_KEY) : null,

  // Kept for existing demo/unit tests
  login: (email) => {
    const user = users.find((u) => u.email === email) ?? null;
    set({ user });
    return !!user;
  },

  // Real backend login for SUPER_ADMIN and OPERATOR
  loginWithApi: async (email, password) => {
    try {
      const res = await api.post<LoginResponse>(endpoints.auth.login, { email, password });
      const { user: apiUser, accessToken, refreshToken } = res.data.data;

      if (apiUser.role !== 'SUPER_ADMIN' && apiUser.role !== 'OPERATOR') {
        return {
          ok: false,
          error: 'This portal is only for Super Admin and Operator accounts.',
        };
      }

      const mapped: User = {
        email: apiUser.email,
        name: apiUser.name,
        role: apiUser.role as Role,
        operatorId: apiUser.operatorId ?? undefined,
      };

      localStorage.setItem(TOKEN_KEY, accessToken);
      localStorage.setItem(REFRESH_KEY, refreshToken);
      localStorage.setItem(USER_KEY, JSON.stringify(mapped));
      set({ user: mapped, accessToken });

      return { ok: true, role: mapped.role };
    } catch (err) {
      if (axios.isAxiosError(err)) {
        const message =
          (err.response?.data as { message?: string } | undefined)?.message ||
          (err.code === 'ERR_NETWORK'
            ? 'Cannot reach backend server. Make sure it is running on port 5000.'
            : 'Invalid email or password.');
        return { ok: false, error: message };
      }
      return { ok: false, error: 'Login failed. Please try again.' };
    }
  },

  logout: () => {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(REFRESH_KEY);
    localStorage.removeItem(USER_KEY);
    set({ user: null, accessToken: null });
  },
}));
