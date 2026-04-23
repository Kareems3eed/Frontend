import { createContext } from 'react';
import type { AuthState, TokenResponse } from '../types/auth.types';

export interface AuthContextValue extends AuthState {
  login: (tokens: TokenResponse) => void;
  logout: () => void;
}

export const AuthContext = createContext<AuthContextValue | null>(null);
