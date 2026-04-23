# Frontend Service — Agent Rules

## 🎯 Service Identity
You are building the **Frontend Service** — a React + TypeScript single-page application (Vite) that provides Registration and Login screens. It communicates exclusively with the **Auth Service** REST API. It is served via Nginx inside Docker. Users can register, log in, view a basic dashboard, and log out.

---

## 📁 Enforced Project Structure
Always generate files in exactly this structure. Never deviate:

```
frontend-service/
├── src/
│   ├── api/
│   │   ├── axiosInstance.ts
│   │   ├── auth.api.ts
│   │   └── interceptors.ts
│   ├── components/
│   │   ├── Button.tsx
│   │   ├── Input.tsx
│   │   ├── Spinner.tsx
│   │   ├── ErrorBanner.tsx
│   │   └── RoleBadge.tsx
│   ├── context/
│   │   ├── AuthContext.ts
│   │   └── AuthProvider.tsx
│   ├── hooks/
│   │   └── useAuth.ts
│   ├── pages/
│   │   ├── LoginPage.tsx
│   │   ├── RegisterPage.tsx
│   │   └── DashboardPage.tsx
│   ├── routes/
│   │   ├── ProtectedRoute.tsx
│   │   └── PublicOnlyRoute.tsx
│   ├── schemas/
│   │   ├── login.schema.ts
│   │   └── register.schema.ts
│   ├── types/
│   │   └── auth.types.ts
│   ├── App.tsx
│   └── main.tsx
├── nginx.conf
├── .env.example
├── .dockerignore
├── Dockerfile
├── index.html
├── package.json
├── tailwind.config.js
├── postcss.config.js
├── tsconfig.json
├── tsconfig.node.json
├── vite.config.ts
└── README.md
```

---

## ⚙️ Environment Variables

Only one env variable. Always read via `import.meta.env`:

```typescript
// Usage anywhere in the app
const BASE_URL = import.meta.env.VITE_AUTH_SERVICE_URL;
```

`.env.example`:
```env
VITE_AUTH_SERVICE_URL=http://localhost:3001
```

Never hardcode the Auth Service URL anywhere else.

---

## 📐 Types (`src/types/auth.types.ts`)

Define all shared TypeScript types here:

```typescript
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
```

---

## 📋 Zod Schemas

### `src/schemas/register.schema.ts`
```typescript
import { z } from 'zod';

export const registerSchema = z.object({
  email: z.string().email('Please enter a valid email address'),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .regex(/[A-Z]/, 'Password must contain at least one uppercase letter')
    .regex(/[0-9]/, 'Password must contain at least one number'),
  confirmPassword: z.string().min(1, 'Please confirm your password'),
}).refine((data) => data.password === data.confirmPassword, {
  message: 'Passwords do not match',
  path: ['confirmPassword'],
});

export type RegisterFormValues = z.infer<typeof registerSchema>;
```

### `src/schemas/login.schema.ts`
```typescript
import { z } from 'zod';

export const loginSchema = z.object({
  email: z.string().email('Please enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
});

export type LoginFormValues = z.infer<typeof loginSchema>;
```

---

## 🌐 API Layer Rules

### `src/api/axiosInstance.ts`
```typescript
import axios from 'axios';

export const axiosInstance = axios.create({
  baseURL: import.meta.env.VITE_AUTH_SERVICE_URL,
  headers: { 'Content-Type': 'application/json' },
});
```

### `src/api/auth.api.ts`
```typescript
import { axiosInstance } from './axiosInstance';
import { TokenResponse } from '../types/auth.types';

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
```

### `src/api/interceptors.ts`

This is the most critical file in the API layer. Implement it exactly as follows:

```typescript
import { AxiosInstance, InternalAxiosRequestConfig } from 'axios';
import { authApi } from './auth.api';

let isRefreshing = false;
let failedQueue: Array<{
  resolve: (token: string) => void;
  reject: (error: unknown) => void;
}> = [];

const processQueue = (error: unknown, token: string | null) => {
  failedQueue.forEach(({ resolve, reject }) => {
    if (error) reject(error);
    else resolve(token!);
  });
  failedQueue = [];
};

export const setupInterceptors = (
  instance: AxiosInstance,
  getAccessToken: () => string | null,
  onRefreshSuccess: (tokens: { accessToken: string; refreshToken: string }) => void,
  onRefreshFail: () => void,
) => {
  // Request interceptor — attach access token
  instance.interceptors.request.use(
    (config: InternalAxiosRequestConfig) => {
      const token = getAccessToken();
      if (token) config.headers.Authorization = `Bearer ${token}`;
      return config;
    },
    (error) => Promise.reject(error),
  );

  // Response interceptor — silent refresh on 401
  instance.interceptors.response.use(
    (response) => response,
    async (error) => {
      const originalRequest = error.config;
      if (error.response?.status !== 401 || originalRequest._retry) {
        return Promise.reject(error);
      }
      originalRequest._retry = true;

      const storedRefreshToken = localStorage.getItem('refreshToken');
      if (!storedRefreshToken) {
        onRefreshFail();
        return Promise.reject(error);
      }

      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          failedQueue.push({ resolve, reject });
        }).then((token) => {
          originalRequest.headers.Authorization = `Bearer ${token}`;
          return instance(originalRequest);
        });
      }

      isRefreshing = true;
      try {
        const tokens = await authApi.refresh(storedRefreshToken);
        onRefreshSuccess(tokens);
        processQueue(null, tokens.accessToken);
        originalRequest.headers.Authorization = `Bearer ${tokens.accessToken}`;
        return instance(originalRequest);
      } catch (refreshError) {
        processQueue(refreshError, null);
        onRefreshFail();
        return Promise.reject(refreshError);
      } finally {
        isRefreshing = false;
      }
    },
  );
};
```

---

## 🔐 Auth Context Rules

### `src/context/AuthContext.ts`
```typescript
import { createContext } from 'react';
import { AuthState, AuthAction, TokenResponse } from '../types/auth.types';

interface AuthContextValue extends AuthState {
  login: (tokens: TokenResponse) => void;
  logout: () => void;
}

export const AuthContext = createContext<AuthContextValue | null>(null);
```

### `src/context/AuthProvider.tsx`

Implement with `useReducer`:

```typescript
const authReducer = (state: AuthState, action: AuthAction): AuthState => {
  switch (action.type) {
    case 'LOGIN':
    case 'REFRESH_TOKEN':
      return { ...state, accessToken: action.payload.accessToken, user: action.payload.user, isLoading: false };
    case 'LOGOUT':
      return { accessToken: null, user: null, isLoading: false };
    case 'SET_LOADING':
      return { ...state, isLoading: action.payload };
    default:
      return state;
  }
};
```

**On mount behavior (CRITICAL):**
```typescript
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
}, []); // Runs once on mount
```

**`login` method:**
```typescript
const login = (tokens: TokenResponse) => {
  const user = decodeToken(tokens.accessToken);
  localStorage.setItem('refreshToken', tokens.refreshToken);
  dispatch({ type: 'LOGIN', payload: { accessToken: tokens.accessToken, user } });
};
```

**`logout` method:**
```typescript
const logout = async () => {
  const storedRefreshToken = localStorage.getItem('refreshToken');
  if (storedRefreshToken) {
    try { await authApi.logout(storedRefreshToken); } catch { /* ignore */ }
  }
  localStorage.removeItem('refreshToken');
  dispatch({ type: 'LOGOUT' });
};
```

**Token decoding helper (not verification — no secret needed client-side):**
```typescript
import { jwtDecode } from 'jwt-decode';

const decodeToken = (token: string): User => {
  const decoded = jwtDecode<{ sub: string; email: string; role: UserRole }>(token);
  return { userId: decoded.sub, email: decoded.email, role: decoded.role };
};
```

**Interceptors setup** — call `setupInterceptors` inside `AuthProvider` after state is initialized, using a `useRef` to ensure it's called only once.

---

## 🪝 Hook Rules

### `src/hooks/useAuth.ts`
```typescript
import { useContext } from 'react';
import { AuthContext } from '../context/AuthContext';

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider');
  return context;
};
```

---

## 🧩 Component Rules

### Button.tsx
```typescript
interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  isLoading?: boolean;
  variant?: 'primary' | 'secondary';
}
```
- When `isLoading` is true: show `<Spinner />` inside the button + disable it
- Use Tailwind for styling — primary: dark background; secondary: outlined

### Input.tsx
```typescript
interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label: string;
  error?: string;
}
```
- Use `React.forwardRef` — required for React Hook Form registration
- Show `error` as red text below the input when provided
- Apply red border style on input when `error` is truthy

### Spinner.tsx
- Simple animated SVG or CSS spinner
- Accept optional `size` prop (`sm`, `md`, `lg`)

### ErrorBanner.tsx
```typescript
interface ErrorBannerProps {
  message: string;
  onDismiss?: () => void;
}
```
- Red background banner that appears at the top of the form
- Include a dismiss (×) button if `onDismiss` is provided

### RoleBadge.tsx
```typescript
interface RoleBadgeProps {
  role: UserRole;
}
```
- `user` → green badge
- `admin` → purple badge
- Use Tailwind pill styling

---

## 🛣️ Route Guard Rules

### `src/routes/ProtectedRoute.tsx`
```typescript
export const ProtectedRoute = () => {
  const { user, isLoading } = useAuth();
  if (isLoading) return <div className="..."><Spinner size="lg" /></div>; // Full-page spinner
  if (!user) return <Navigate to="/login" replace />;
  return <Outlet />;
};
```

### `src/routes/PublicOnlyRoute.tsx`
```typescript
export const PublicOnlyRoute = () => {
  const { user, isLoading } = useAuth();
  if (isLoading) return <div className="..."><Spinner size="lg" /></div>;
  if (user) return <Navigate to="/dashboard" replace />;
  return <Outlet />;
};
```

**The `isLoading` check is critical** — without it, users will be briefly flashed to `/login` during the silent refresh on page load.

---

## 📄 Page Rules

### `src/pages/RegisterPage.tsx`

```typescript
const { register, handleSubmit, formState: { errors } } = useForm<RegisterFormValues>({
  resolver: zodResolver(registerSchema),
});
```

- Manage API error state locally with `useState<string | null>(null)`
- Map `409` response → `setApiError('An account with this email already exists.')`
- Map `400` response → `setApiError('Please check your input and try again.')`
- Map network/unknown errors → `setApiError('Something went wrong. Please try again.')`
- On success: call `authContext.login(tokens)` then `navigate('/dashboard')`
- Clear `apiError` when the user starts typing again (use `onChange` or `watch`)

### `src/pages/LoginPage.tsx`

Same pattern as Register but with `loginSchema`. Map `401` → `'Invalid email or password.'`

### `src/pages/DashboardPage.tsx`

- Read `user` and `logout` from `useAuth()`
- Display: `Welcome, {user.email}`
- Display `<RoleBadge role={user.role} />`
- Logout button: call `logout()` then `navigate('/login')`
- No API calls on this page — all data comes from decoded JWT in context

---

## 🗺️ Router Rules (`src/App.tsx`)

```typescript
<Routes>
  <Route path="/" element={<Navigate to="/login" replace />} />

  <Route element={<PublicOnlyRoute />}>
    <Route path="/login"    element={<LoginPage />} />
    <Route path="/register" element={<RegisterPage />} />
  </Route>

  <Route element={<ProtectedRoute />}>
    <Route path="/dashboard" element={<DashboardPage />} />
  </Route>
</Routes>
```

Wrap with `<BrowserRouter>` in `main.tsx`. Wrap with `<AuthProvider>` outside `<BrowserRouter>`.

---

## 🎨 Styling Rules (Tailwind CSS)

- Use only Tailwind utility classes — no custom CSS files (except `index.css` for Tailwind directives)
- Page background: `bg-gray-50 min-h-screen`
- Form card: `bg-white rounded-2xl shadow-md p-8 w-full max-w-md mx-auto mt-20`
- Input fields: `w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500`
- Error input state: `border-red-400 focus:ring-red-400`
- Error text: `text-red-500 text-xs mt-1`
- Primary button: `w-full bg-indigo-600 hover:bg-indigo-700 text-white font-medium py-2 rounded-lg transition-colors disabled:opacity-50`
- Link text: `text-indigo-600 hover:underline text-sm`

---

## 🐳 Docker Rules

### Dockerfile (multi-stage)
```dockerfile
# Stage 1 — Build
FROM node:20-alpine AS builder
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

# Stage 2 — Serve with Nginx
FROM nginx:alpine AS production
COPY --from=builder /app/dist /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
```

### `nginx.conf`
```nginx
server {
  listen 80;

  root /usr/share/nginx/html;
  index index.html;

  # Handle React Router client-side routing
  location / {
    try_files $uri $uri/ /index.html;
  }
}
```

> Note: In Docker Compose, the frontend does not proxy `/api` calls — it communicates with the Auth Service directly via `VITE_AUTH_SERVICE_URL`. CORS must be enabled on the Auth Service for the frontend origin.

### .dockerignore
```
node_modules
dist
.env
```

---

## 🔐 Security Rules — NEVER Violate

- NEVER store the access token in `localStorage` — keep it in React state (in-memory) only
- NEVER store sensitive user info beyond what's decoded from the JWT
- NEVER make API calls to User Service or Roles Service directly — only Auth Service
- NEVER expose the refresh token in any UI element or log it to the console
- NEVER call `jwtDecode` and trust the result as verified — it only decodes, not verifies; this is intentional and acceptable client-side since the server verifies on every protected request

---

## 📏 Code Style Rules

- Use `async/await` everywhere — no `.then().catch()` chains in components
- All components are functional — no class components
- All component props must be explicitly typed with `interface`
- No `any` types — use `unknown` and type guards
- Keep components under 150 lines — extract sub-components if needed
- Use named exports for all components, hooks, and utilities
- Default export only for page components (for lazy loading compatibility)
- Import order: React → libraries → local (context, hooks, components, types)
