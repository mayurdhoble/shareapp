import { Routes, Route, Navigate } from 'react-router-dom'
import { Toaster } from 'react-hot-toast'
import { AuthProvider, useAuth } from './context/AuthContext'
import Navbar from './components/Navbar'
import Footer from './components/Footer'
import LandingPage from './pages/LandingPage'
import AuthPage from './pages/AuthPage'
import ProfileBuilder from './pages/ProfileBuilder'
import JDInput from './pages/JDInput'
import ResumePreview from './pages/ResumePreview'
import Dashboard from './pages/Dashboard'
import './App.css'

function ProtectedRoute({ children, requireProfile = false }) {
  const { user, loading, hasProfile } = useAuth()
  if (loading) return <div className="page" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}><div className="spinner" /></div>
  if (!user) return <Navigate to="/auth" replace />
  // If route needs profile and user doesn't have one, redirect to profile builder
  if (requireProfile && !hasProfile) return <Navigate to="/profile" replace />
  return children
}

function AppRoutes() {
  const { user } = useAuth()
  return (
    <>
      <Navbar />
      <Toaster
        position="top-right"
        toastOptions={{
          style: { background: 'var(--surface)', color: 'var(--text)', border: '1px solid var(--border)' },
        }}
      />
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/auth" element={user ? <Navigate to="/dashboard" replace /> : <AuthPage />} />
        <Route path="/profile" element={<ProtectedRoute><ProfileBuilder /></ProtectedRoute>} />
        <Route path="/generate" element={<ProtectedRoute requireProfile><JDInput /></ProtectedRoute>} />
        <Route path="/preview" element={<ProtectedRoute requireProfile><ResumePreview /></ProtectedRoute>} />
        <Route path="/dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
      </Routes>
      <Footer />
    </>
  )
}

function App() {
  return (
    <AuthProvider>
      <AppRoutes />
    </AuthProvider>
  )
}

export default App
