export type UserRole = 'user' | 'admin';

export interface User {
  userId: string;
  email: string;
  role: UserRole;
}

export interface AuthState {
  accessToken: string | null;
  user: User | null;
  isLoading: boolean;
}

export type AuthAction =
  | { type: 'LOGIN'; payload: { accessToken: string; user: User } }
  | { type: 'LOGOUT' }
  | { type: 'REFRESH_TOKEN'; payload: { accessToken: string; user: User } }
  | { type: 'SET_LOADING'; payload: boolean };

export interface TokenResponse {
  accessToken: string;
  refreshToken: string;
  message?: string;
}

export interface LoginPayload {
  email: string;
  password: string;
}

export interface RegisterPayload {
  email: string;
  password: string;
}
