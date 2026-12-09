import { lazy, Suspense } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { QueryClientProvider } from '@tanstack/react-query'
import { queryClient } from './lib/queryClient'
import { AuthProvider } from './auth/AuthProvider'
import { RequireAuth } from './auth/RequireAuth'
import { Splash } from './auth/Splash'
import { ThemeProvider } from './store/ThemeContext'
import { QuickAddProvider } from './features/QuickAdd'
import { Toaster } from './components/Toast'
import { Login } from './pages/Login'

// The app shell and pages load on demand, so the login screen opens fast.
const Layout = lazy(() => import('./components/Layout').then((m) => ({ default: m.Layout })))
const Dashboard = lazy(() => import('./pages/Dashboard').then((m) => ({ default: m.Dashboard })))
const Daily = lazy(() => import('./pages/Daily').then((m) => ({ default: m.Daily })))
const Progress = lazy(() => import('./pages/Progress').then((m) => ({ default: m.Progress })))
const Words = lazy(() => import('./pages/Words').then((m) => ({ default: m.Words })))
const Review = lazy(() => import('./pages/Review').then((m) => ({ default: m.Review })))
const Settings = lazy(() => import('./pages/Settings').then((m) => ({ default: m.Settings })))

export default function App() {
  return (
    <ThemeProvider>
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <BrowserRouter>
            <QuickAddProvider>
              <Suspense fallback={<Splash />}>
                <Routes>
                  <Route path="login" element={<Login />} />
                  <Route element={<RequireAuth />}>
                    <Route element={<Layout />}>
                      <Route index element={<Dashboard />} />
                      <Route path="daily" element={<Daily />} />
                      <Route path="progress" element={<Progress />} />
                      <Route path="words" element={<Words />} />
                      <Route path="review" element={<Review />} />
                      <Route path="settings" element={<Settings />} />
                      <Route path="*" element={<Navigate to="/" replace />} />
                    </Route>
                  </Route>
                </Routes>
              </Suspense>
            </QuickAddProvider>
          </BrowserRouter>
          <Toaster />
        </AuthProvider>
      </QueryClientProvider>
    </ThemeProvider>
  )
}
