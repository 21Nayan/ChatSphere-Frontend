import { useEffect } from 'react' 
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider, useAuth } from './context/AuthContext'
import { ThemeProvider } from './context/ThemeContext'
import LoginPage from './pages/LoginPage'
import RegisterPage from './pages/RegisterPage'
import ChatPage from './pages/ChatPage'
import ForgotPasswordPage from './pages/ForgotPasswordPage' 

function PrivateRoute({ children }) {
  const { isAuthenticated, loading } = useAuth()

  if (loading) return (
    <div className="min-h-[100dvh] flex flex-col items-center justify-center gap-6" style={{ background: 'var(--bg-base)' }}>
      {/* Blue Sparkle Logo Animation */}
      <div className="w-16 h-16 rounded-2xl flex items-center justify-center animate-pulse"
        style={{ 
          background: 'var(--accent-curator)', 
          boxShadow: '0 0 40px rgba(59, 130, 246, 0.4)',
          border: '1px solid rgba(255,255,255,0.1)' 
        }}>
        <svg viewBox="0 0 24 24" fill="white" width="30" height="30">
          <path d="M12 2L14.85 9.15L22 12L14.85 14.85L12 22L9.15 14.85L2 12L9.15 9.15L12 2Z"/>
        </svg>
      </div>

      {/* Synchronizing Dots */}
      <div className="flex gap-2 items-center">
        {[0, 1, 2].map(i => (
          <div key={i} className="w-2.5 h-2.5 rounded-full animate-bounce"
            style={{ 
              background: 'var(--accent-curator)', 
              animationDelay: `${i * 150}ms`, 
              boxShadow: '0 0 12px rgba(59, 130, 246, 0.6)' 
            }} />
        ))}
      </div>
      <p className="text-[10px] font-black uppercase tracking-[0.3em] text-slate-500 animate-pulse">
        Authorizing Identity
      </p>
    </div>
  )

  return isAuthenticated ? children : <Navigate to="/login" replace />
}

function PublicRoute({ children }) {
  const { isAuthenticated, loading } = useAuth()
  if (loading) return null
  return !isAuthenticated ? children : <Navigate to="/chat" replace />
}

export default function App() {
  
  // the moment ANY page on your Vercel site is accessed.
  useEffect(() => {
    fetch('https://chatsphere-backend-817v.onrender.com/error')
      .catch(() => {}); // Silent catch
  }, []);

  return (
    <ThemeProvider>
      <AuthProvider>
        <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
          <Routes>
            {/* Base Redirect */}
            <Route path="/" element={<Navigate to="/chat" replace />} />

            {/* Public Entry Points */}
            <Route path="/login"           element={<PublicRoute><LoginPage /></PublicRoute>} />
            <Route path="/register"        element={<PublicRoute><RegisterPage /></PublicRoute>} />
            <Route path="/forgot-password" element={<PublicRoute><ForgotPasswordPage /></PublicRoute>} />

            {/* Authorized Workspace */}
            <Route path="/chat"            element={<PrivateRoute><ChatPage /></PrivateRoute>} />

            {/* Global Catch-all */}
            <Route path="*"                element={<Navigate to="/chat" replace />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </ThemeProvider>
  )
}
