# Frontend Service — Specifications

## 1. Overview

The Frontend Service is a React single-page application that provides users with Registration and Login screens. It communicates directly with the Auth Service's REST API. It is fully containerized with Docker and served via a lightweight static server (Nginx).

---

## 2. Responsibilities

- Render a Registration screen with form validation
- Render a Login screen with form validation
- Communicate with the Auth Service over HTTP
- Store the JWT access token and refresh token securely in memory / localStorage
- Redirect authenticated users away from auth screens
- Display meaningful error messages from API responses
- Provide a minimal authenticated landing page (dashboard/home) to confirm successful login

---

## 3. Tech Stack

| Concern              | Choice                         |
|----------------------|--------------------------------|
| Language             | TypeScript                     |
| Framework            | React (Vite)                   |
| Routing              | React Router v6                |
| HTTP Client          | Axios                          |
| Form Handling        | React Hook Form                |
| Validation           | Zod (with React Hook Form resolver) |
| Styling              | Tailwind CSS                   |
| Containerization     | Docker + Nginx                 |

---

## 4. Environment Variables

```env
VITE_AUTH_SERVICE_URL=http://localhost:3001
```

> The frontend uses a single environment variable pointing to the Auth Service base URL. This is injected at build time via Vite's `import.meta.env`.

---

## 5. Screens & Routes

| Path         | Screen            | Access             |
|--------------|-------------------|--------------------|
| `/register`  | Registration      | Public only        |
| `/login`     | Login             | Public only        |
| `/dashboard` | Dashboard (Home)  | Authenticated only |
| `/`          | Redirect          | → `/login`         |

**Route Guards:**
- If a user is authenticated (valid token in state) and tries to visit `/login` or `/register`, they are redirected to `/dashboard`.
- If a user is not authenticated and tries to visit `/dashboard`, they are redirected to `/login`.

---

## 6. Screens — Detailed Specs

---

### Registration Screen — `/register`

**Purpose:** Allow a new user to create an account.

**Form Fields:**

| Field              | Type     | Validation                                                     |
|--------------------|----------|----------------------------------------------------------------|
| Email              | text     | Required, valid email format                                   |
| Password           | password | Required, min 8 chars, at least 1 uppercase, 1 number         |
| Confirm Password   | password | Required, must match Password field                            |

**Behavior:**
1. On submit, POST to `AUTH_SERVICE_URL/api/auth/register` with `{ email, password }`.
2. On success (201):
   - Store `accessToken` and `refreshToken` (see Token Storage section).
   - Redirect to `/dashboard`.
3. On error:
   - `409` — Show inline error: "An account with this email already exists."
   - `400` — Show field-level validation errors.
   - Network error — Show generic error banner.

**UI Elements:**
- Form card centered on page
- Field-level error messages below each input
- Submit button shows loading spinner while request is in-flight
- Link to `/login` at the bottom: "Already have an account? Sign in"

---

### Login Screen — `/login`

**Purpose:** Allow an existing user to authenticate.

**Form Fields:**

| Field    | Type     | Validation              |
|----------|----------|-------------------------|
| Email    | text     | Required, valid email   |
| Password | password | Required, non-empty     |

**Behavior:**
1. On submit, POST to `AUTH_SERVICE_URL/api/auth/login` with `{ email, password }`.
2. On success (200):
   - Store `accessToken` and `refreshToken`.
   - Redirect to `/dashboard`.
3. On error:
   - `401` — Show inline error: "Invalid email or password."
   - `400` — Show field-level validation errors.
   - Network error — Show generic error banner.

**UI Elements:**
- Form card centered on page
- Field-level error messages below each input
- Submit button shows loading spinner while request is in-flight
- Link to `/register` at the bottom: "Don't have an account? Sign up"

---

### Dashboard Screen — `/dashboard`

**Purpose:** A minimal authenticated landing page to confirm the user is logged in.

**Displays:**
- Welcome message: "Welcome, `<email>`"
- User role badge: `user` or `admin`
- Logout button

**Behavior:**
- On mount, decode the access token to display user info (no extra API call needed).
- Logout button: POST to `AUTH_SERVICE_URL/api/auth/logout` with the stored refresh token, then clear stored tokens and redirect to `/login`.

---

## 7. Token Storage & Management

| Token         | Storage Location | Notes                                          |
|---------------|------------------|------------------------------------------------|
| Access Token  | React state (in-memory via context) | Cleared on page refresh — re-auth required |
| Refresh Token | `localStorage`   | Persists across page refreshes               |

**On page load:**
- If a refresh token exists in `localStorage`, automatically call `POST /api/auth/refresh` to obtain a new access token and restore the session silently.
- If the refresh call fails (token expired/invalid), clear localStorage and treat the user as unauthenticated.

**Axios Interceptor:**
- Attach the access token as `Authorization: Bearer <token>` on every outgoing request.
- On a `401` response, attempt one silent refresh, then retry the original request.
- If the refresh also fails, redirect to `/login`.

---

## 8. Auth Context

A global `AuthContext` (React Context + `useReducer`) manages:

```typescript
interface AuthState {
  accessToken: string | null;
  user: {
    userId: string;
    email: string;
    role: "user" | "admin";
  } | null;
  isLoading: boolean; // true during initial refresh attempt on mount
}
```

Actions: `LOGIN`, `LOGOUT`, `REFRESH_TOKEN`, `SET_LOADING`

---

## 9. API Integration

All API calls go through an Axios instance configured with the `VITE_AUTH_SERVICE_URL` base URL.

| Screen       | Method | Endpoint             | Body                       |
|--------------|--------|----------------------|----------------------------|
| Register     | POST   | `/api/auth/register` | `{ email, password }`      |
| Login        | POST   | `/api/auth/login`    | `{ email, password }`      |
| Refresh      | POST   | `/api/auth/refresh`  | `{ refreshToken }`         |
| Logout       | POST   | `/api/auth/logout`   | `{ refreshToken }`         |

---

## 10. Form Validation (Zod Schemas)

**Registration:**
```typescript
z.object({
  email: z.string().email("Invalid email address"),
  password: z
    .string()
    .min(8, "At least 8 characters")
    .regex(/[A-Z]/, "At least one uppercase letter")
    .regex(/[0-9]/, "At least one number"),
  confirmPassword: z.string()
}).refine(data => data.password === data.confirmPassword, {
  message: "Passwords do not match",
  path: ["confirmPassword"]
});
```

**Login:**
```typescript
z.object({
  email: z.string().email("Invalid email address"),
  password: z.string().min(1, "Password is required")
});
```

---

## 11. Docker

The frontend is built and served via **Nginx** in a multi-stage Docker build:

```
Stage 1 — Build:  node:alpine → vite build → /dist
Stage 2 — Serve:  nginx:alpine → copy /dist → serve on port 80
```

```dockerfile
# Exposed port
EXPOSE 80
```

The Nginx config proxies `/api` requests to the Auth Service to avoid CORS issues in production.

Included in the root `docker-compose.yml`.

---

## 12. Project Structure

```
frontend-service/
├── src/
│   ├── api/             # Axios instance + auth API functions
│   ├── components/      # Reusable UI — Input, Button, Spinner, ErrorBanner
│   ├── context/         # AuthContext + AuthProvider
│   ├── hooks/           # useAuth hook (consumes AuthContext)
│   ├── pages/           # LoginPage, RegisterPage, DashboardPage
│   ├── routes/          # ProtectedRoute, PublicOnlyRoute components
│   ├── schemas/         # Zod validation schemas
│   ├── types/           # Shared TypeScript interfaces
│   └── main.tsx         # App entry point + Router setup
├── nginx.conf           # Nginx config for static serving + API proxy
├── Dockerfile
├── .env.example
├── README.md
└── package.json
```
