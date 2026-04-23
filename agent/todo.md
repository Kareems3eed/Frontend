# Frontend Service — TODO

## 🗂️ Project Setup
- [x] Scaffold project with `npm create vite@latest` — React + TypeScript template
- [x] Install dependencies: `react-router-dom`, `axios`, `react-hook-form`, `@hookform/resolvers`, `zod`
- [x] Install Tailwind CSS and configure `tailwind.config.js` + `postcss.config.js`
- [x] Set up `src/` folder structure (`api`, `components`, `context`, `hooks`, `pages`, `routes`, `schemas`, `types`)
- [x] Create `.env.example` with `VITE_AUTH_SERVICE_URL`
- [x] Remove Vite boilerplate (default CSS, App content, assets)

---

## ⚙️ Config & Types
- [x] `src/types/auth.types.ts` — Define interfaces: `AuthState`, `User` (`userId`, `email`, `role`), `LoginPayload`, `RegisterPayload`, `TokenResponse`
- [x] `src/api/axiosInstance.ts` — Create Axios instance with `baseURL` from `import.meta.env.VITE_AUTH_SERVICE_URL`

---

## 📋 Validation Schemas
- [x] `src/schemas/register.schema.ts` — Zod schema: `email`, `password` (min 8, uppercase, number), `confirmPassword` (must match), `.refine` check
- [x] `src/schemas/login.schema.ts` — Zod schema: `email`, `password` (non-empty)

---

## 🌐 API Layer
- [x] `src/api/auth.api.ts`
  - [x] `register(email, password)` — POST `/api/auth/register` → return `TokenResponse`
  - [x] `login(email, password)` — POST `/api/auth/login` → return `TokenResponse`
  - [x] `refresh(refreshToken)` — POST `/api/auth/refresh` → return `TokenResponse`
  - [x] `logout(refreshToken)` — POST `/api/auth/logout` → return void

---

## 🔄 Axios Interceptors
- [x] `src/api/interceptors.ts`
  - [x] **Request interceptor** — Attach `Authorization: Bearer <accessToken>` header from AuthContext on every request
  - [x] **Response interceptor** — On `401` response: attempt one silent `refresh()` call → retry original request with new token → if refresh also fails: clear tokens + redirect to `/login`
- [x] Attach interceptors in `AuthProvider` after context is initialized (to avoid circular dependency)

---

## 🔐 Auth Context
- [x] `src/context/AuthContext.ts` — Create context with `AuthState` + dispatch + helper methods (`login`, `logout`, `setAccessToken`)
- [x] `src/context/AuthProvider.tsx`
  - [x] Initialize state: `{ accessToken: null, user: null, isLoading: true }`
  - [x] On mount: read `refreshToken` from `localStorage` → call `refresh()` → decode JWT → set `accessToken` + `user` in state → set `isLoading: false`
  - [x] If refresh fails on mount: clear `localStorage` → set `isLoading: false` (unauthenticated)
  - [x] `login(tokens)` — Store `refreshToken` in `localStorage`, set `accessToken` + decode `user` in state
  - [x] `logout()` — Call `auth.api.logout` → clear `localStorage` → reset state to unauthenticated
  - [x] Implement `useReducer` with actions: `LOGIN`, `LOGOUT`, `REFRESH_TOKEN`, `SET_LOADING`

---

## 🪝 Hooks
- [x] `src/hooks/useAuth.ts` — `useContext(AuthContext)` wrapper with guard (throws if used outside `AuthProvider`)

---

## 🧩 Reusable Components
- [x] `src/components/Input.tsx` — Labeled input with error message slot, forwarded ref for React Hook Form
- [x] `src/components/Button.tsx` — Primary button with `isLoading` prop (shows spinner, disables interaction)
- [x] `src/components/Spinner.tsx` — Simple CSS/SVG loading spinner
- [x] `src/components/ErrorBanner.tsx` — Full-width dismissable error alert for API-level errors
- [x] `src/components/RoleBadge.tsx` — Colored badge for `user` / `admin` role display

---

## 🛣️ Route Guards
- [x] `src/routes/ProtectedRoute.tsx` — If `isLoading` show full-page spinner; if not authenticated redirect to `/login`; otherwise render `<Outlet />`
- [x] `src/routes/PublicOnlyRoute.tsx` — If authenticated redirect to `/dashboard`; otherwise render `<Outlet />`

---

## 📄 Pages

### Register Page — `/register`
- [x] `src/pages/RegisterPage.tsx`
  - [x] Set up `useForm` with `zodResolver(registerSchema)`
  - [x] Render form: Email input, Password input, Confirm Password input, Submit button
  - [x] On submit: call `auth.api.register` → on success call `authContext.login(tokens)` → navigate to `/dashboard`
  - [x] Handle `409` → show "An account with this email already exists" inline error
  - [x] Handle `400` → map field errors if available
  - [x] Handle network error → show `ErrorBanner`
  - [x] Show loading spinner on button while request is in-flight
  - [x] Add "Already have an account? Sign in" link to `/login`

### Login Page — `/login`
- [x] `src/pages/LoginPage.tsx`
  - [x] Set up `useForm` with `zodResolver(loginSchema)`
  - [x] Render form: Email input, Password input, Submit button
  - [x] On submit: call `auth.api.login` → on success call `authContext.login(tokens)` → navigate to `/dashboard`
  - [x] Handle `401` → show "Invalid email or password" inline error
  - [x] Handle `400` → map field errors if available
  - [x] Handle network error → show `ErrorBanner`
  - [x] Show loading spinner on button while request is in-flight
  - [x] Add "Don't have an account? Sign up" link to `/register`

### Dashboard Page — `/dashboard`
- [x] `src/pages/DashboardPage.tsx`
  - [x] Read `user` from `useAuth()`
  - [x] Display welcome message: "Welcome, `<email>`"
  - [x] Display `<RoleBadge role={user.role} />`
  - [x] Logout button: call `authContext.logout()` → navigate to `/login`

---

## 🗺️ Router Setup
- [x] `src/main.tsx` — Wrap app in `<AuthProvider>` + `<BrowserRouter>`
- [x] `src/App.tsx` — Define routes:
  - [x] `/` → redirect to `/login`
  - [x] `<PublicOnlyRoute>` wraps `/login` and `/register`
  - [x] `<ProtectedRoute>` wraps `/dashboard`

---

## 🎨 Styling
- [x] Apply base Tailwind styles (font, background, color palette)
- [x] Style auth form card (centered, shadow, rounded, padding)
- [x] Style input fields and error states (red border + error text on invalid)
- [x] Style submit button (primary color, disabled + loading states)
- [x] Style `ErrorBanner` (red background, dismissable)
- [x] Style `RoleBadge` (green for `user`, purple for `admin`)
- [x] Ensure layout is responsive (mobile-friendly form)

---

## 🐳 Docker
- [x] Write multi-stage `Dockerfile`
  - [x] Stage 1: `node:alpine` → install deps → `vite build` → output `/dist`
  - [x] Stage 2: `nginx:alpine` → copy `/dist` → serve on port 80
- [x] Write `nginx.conf` — Serve static files + handle React Router (`try_files $uri /index.html`) + proxy `/api` to Auth Service
- [x] Add `.dockerignore`
- [x] Verify production build works correctly (Tested with `npm run build`)
- [x] Add service definition to root `docker-compose.yml` (port 80, depends_on auth-service)

---

## 📄 README
- [x] Service description
- [x] Environment variables table
- [x] How to run locally (`npm run dev`)
- [x] How to build and run with Docker
- [x] Screen descriptions (Register, Login, Dashboard)
- [x] Design decisions (token storage strategy, silent refresh on mount, interceptor retry logic)
