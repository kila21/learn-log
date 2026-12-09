import { HashRouter, Navigate, Route, Routes } from 'react-router-dom'
import { DataProvider } from './store/DataContext'
import { ThemeProvider } from './store/ThemeContext'
import { QuickAddProvider } from './features/QuickAdd'
import { Layout } from './components/Layout'
import { Dashboard } from './pages/Dashboard'
import { Progress } from './pages/Progress'
import { Words } from './pages/Words'
import { Review } from './pages/Review'
import { Settings } from './pages/Settings'
import { Daily } from './pages/Daily'

export default function App() {
  return (
    <ThemeProvider>
      <DataProvider>
        <HashRouter>
          <QuickAddProvider>
            <Routes>
              <Route element={<Layout />}>
                <Route index element={<Dashboard />} />
                <Route path="daily" element={<Daily />} />
                <Route path="progress" element={<Progress />} />
                <Route path="words" element={<Words />} />
                <Route path="review" element={<Review />} />
                <Route path="settings" element={<Settings />} />
                <Route path="*" element={<Navigate to="/" replace />} />
              </Route>
            </Routes>
          </QuickAddProvider>
        </HashRouter>
      </DataProvider>
    </ThemeProvider>
  )
}
