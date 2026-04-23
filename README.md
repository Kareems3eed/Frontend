# EgyBell — Frontend Service

A React + TypeScript single-page application built with Vite and Tailwind CSS. It provides authentication workflows (Login, Register) and integrates with the Auth Service.

## 🚀 Features

- **Registration & Login**: Secure forms with Zod validation.
- **Role Display**: Automatic role detection and badge display.
- **Silent Refresh**: Seamlessly restores sessions using refresh tokens stored in `localStorage`.
- **Route Guards**: Protected dashboard and public-only auth pages.
- **Secure Storage**: Access tokens are kept in-memory; only refresh tokens persist.

## 🛠️ Tech Stack

- **Framework**: React 18 (Vite)
- **Styling**: Tailwind CSS
- **Routing**: React Router v6
- **Forms**: React Hook Form + Zod
- **API**: Axios with Interceptors
- **Icons**: SVG Icons

## ⚙️ Environment Variables

Create a `.env` file in the root:

| Variable | Description | Default |
|----------|-------------|---------|
| `VITE_AUTH_SERVICE_URL` | Base URL for the Auth Service API | `http://localhost:3001` |

## 📦 Development

```bash
# Install dependencies
npm install

# Run development server
npm run dev
```

## 🐳 Docker Deployment

```bash
# Build the image
docker build -t frontend-service .

# Run the container
docker run -p 8080:80 frontend-service
```

## 🏗️ Architecture Decisions

1. **Token Management**: Access tokens are stored in React state (Context) for security. Refresh tokens are stored in `localStorage` to allow session persistence.
2. **Axios Interceptors**: A response interceptor handles `401 Unauthorized` errors by attempting a silent refresh and retrying the failed request once.
3. **Route Guards**: Custom `ProtectedRoute` and `PublicOnlyRoute` components manage access control. An `isLoading` state prevents flashing content during the initial refresh attempt.
