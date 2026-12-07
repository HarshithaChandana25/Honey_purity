import { request, isBackendConfigured, setTokens, clearTokens, getAccessToken, type AuthPayload, type AuthUser } from '@/services/api';
import type { UserType } from '@/types/sample';

export interface RegisterInput {
  name: string;
  email: string;
  password: string;
  userType: UserType;
}

/**
 * Real backend auth. Endpoint paths and payload keys follow the project's
 * proposed contract; adjust here (and only here) once Member 3's actual
 * routes are confirmed.
 */
export const authService = {
  register: (input: RegisterInput) =>
    request<AuthPayload>('/api/auth/register', {
      method: 'POST',
      skipAuth: true,
      body: { full_name: input.name, email: input.email, password: input.password, user_type: input.userType },
    }),

  login: (email: string, password: string) =>
    request<AuthPayload>('/api/auth/login', {
      method: 'POST',
      skipAuth: true,
      body: { email, password },
    }),

  me: () => request<AuthUser>('/api/auth/me'),

  logout() {
    clearTokens();
  },

  isSessionActive: () => isBackendConfigured() && !!getAccessToken(),
};
