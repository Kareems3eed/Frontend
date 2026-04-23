import { axiosInstance } from './axiosInstance';
import type { TokenResponse } from '../types/auth.types';

export const authApi = {
  register: (email: string, password: string): Promise<TokenResponse> =>
    axiosInstance.post('/api/auth/register', { email, password }).then(r => r.data),

  login: (email: string, password: string): Promise<TokenResponse> =>
    axiosInstance.post('/api/auth/login', { email, password }).then(r => r.data),

  refresh: (refreshToken: string): Promise<TokenResponse> =>
    axiosInstance.post('/api/auth/refresh', { refreshToken }).then(r => r.data),

  logout: (refreshToken: string): Promise<void> =>
    axiosInstance.post('/api/auth/logout', { refreshToken }).then(() => undefined),
};
