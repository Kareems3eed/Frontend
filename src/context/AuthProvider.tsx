import React, { useReducer, useEffect, useRef } from 'react';
import type { ReactNode } from 'react';
import { jwtDecode } from 'jwt-decode';
import { AuthContext } from './AuthContext';
import type { AuthState, AuthAction, User, UserRole, TokenResponse } from '../types/auth.types';
import { authApi } from '../api/auth.api';
import { axiosInstance } from '../api/axiosInstance';
import { setupInterceptors } from '../api/interceptors';

const initialState: AuthState = {
  accessToken: null,
  user: null,
  isLoading: true,
};

const authReducer = (state: AuthState, action: AuthAction): AuthState => {
  switch (action.type) {
    case 'LOGIN':
    case 'REFRESH_TOKEN':
      return {
        ...state,
        accessToken: action.payload.accessToken,
        user: action.payload.user,
        isLoading: false,
      };
    case 'LOGOUT':
      return {
        accessToken: null,
        user: null,
        isLoading: false,
      };
    case 'SET_LOADING':
      return {
        ...state,
        isLoading: action.payload,
      };
    default:
      return state;
  }
};

const decodeToken = (token: string): User => {
  const decoded = jwtDecode<{ sub: string; email: string; role: UserRole }>(token);
  return { userId: decoded.sub, email: decoded.email, role: decoded.role };
};

interface AuthProviderProps {
  children: ReactNode;
}

export const AuthProvider: React.FC<AuthProviderProps> = ({ children }) => {
  const [state, dispatch] = useReducer(authReducer, initialState);
  const interceptorsInitialized = useRef(false);

  // Initialize interceptors
  if (!interceptorsInitialized.current) {
    setupInterceptors(
      axiosInstance,
      () => state.accessToken,
      (tokens) => {
        const user = decodeToken(tokens.accessToken);
        localStorage.setItem('refreshToken', tokens.refreshToken);
        dispatch({ type: 'REFRESH_TOKEN', payload: { accessToken: tokens.accessToken, user } });
      },
      () => {
        localStorage.removeItem('refreshToken');
        dispatch({ type: 'LOGOUT' });
      }
    );
    interceptorsInitialized.current = true;
  }

  useEffect(() => {
    const attemptSilentRefresh = async () => {
      const storedRefreshToken = localStorage.getItem('refreshToken');
      if (!storedRefreshToken) {
        dispatch({ type: 'SET_LOADING', payload: false });
        return;
      }
      try {
        const tokens = await authApi.refresh(storedRefreshToken);
        const user = decodeToken(tokens.accessToken);
        localStorage.setItem('refreshToken', tokens.refreshToken);
        dispatch({ type: 'REFRESH_TOKEN', payload: { accessToken: tokens.accessToken, user } });
      } catch {
        localStorage.removeItem('refreshToken');
        dispatch({ type: 'SET_LOADING', payload: false });
      }
    };
    attemptSilentRefresh();
  }, []);

  const login = (tokens: TokenResponse) => {
    const user = decodeToken(tokens.accessToken);
    localStorage.setItem('refreshToken', tokens.refreshToken);
    dispatch({ type: 'LOGIN', payload: { accessToken: tokens.accessToken, user } });
  };

  const logout = async () => {
    const storedRefreshToken = localStorage.getItem('refreshToken');
    if (storedRefreshToken) {
      try {
        await authApi.logout(storedRefreshToken);
      } catch {
        /* ignore */
      }
    }
    localStorage.removeItem('refreshToken');
    dispatch({ type: 'LOGOUT' });
  };

  return (
    <AuthContext.Provider value={{ ...state, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
};
