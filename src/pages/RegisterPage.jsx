import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { authAPI } from '../services/api'
import { useAuth } from '../context/AuthContext'
import ThemeToggle from '../components/ThemeToggle'

// ── Shared Sparkle Logo Component (Matches Sidebar & Profile) ──
const SphereLogo = ({ size = 26 }) => (
  <div className="rounded-xl flex items-center justify-center text-white shadow-lg"
    style={{ 
      width: 56, 
      height: 56, 
      background: 'var(--accent-curator)', 
      boxShadow: '0 8px 24px rgba(59, 130, 246, 0.4)' 
    }}>
    <svg width={size} height={size} viewBox="0 0 24 24" fill="white">
      <path d="M12 2L14.85 9.15L22 12L14.85 14.85L12 22L9.15 14.85L2 12L9.15 9.15L12 2Z" />
    </svg>
  </div>
);

export default function RegisterPage() {
  const navigate = useNavigate()
  const { login } = useAuth()
  const [form, setForm] = useState({
    username: '', email: '', password: '', confirmPassword: ''
  })
  const [error, setError]     = useState('')
  const [loading, setLoading] = useState(false)
  
  // States for password visibility toggles
  const [showPw, setShowPw] = useState(false)
  const [showConfirmPw, setShowConfirmPw] = useState(false)

  const handleChange = e => {
    setForm({ ...form, [e.target.name]: e.target.value })
    setError('')
  }

  const handleSubmit = async e => {
    e.preventDefault()

    // Validate
    if (!form.username || !form.email || !form.password) {
      setError('Please fill in all fields.'); return
    }
    if (form.password !== form.confirmPassword) {
      setError('Passwords do not match.'); return
    }
    
    // Strict pattern check (must match the input pattern attribute)
    const pwdRegex = /^(?=.*\d)(?=.*[a-z])(?=.*[A-Z]).{8,}$/;
    if (!pwdRegex.test(form.password)) {
      setError('Password must be 8+ chars with uppercase, lowercase, and a number.');
      return
    }

    setLoading(true)
    setError('')

    try {
      const res = await authAPI.register({
        username:    form.username,
        email:       form.email,
        password:    form.password,
        displayName: form.username,
      })

      const userData = res.data.user || { username: form.username }
      login(userData, res.data.token)
      setForm({ username: '', email: '', password: '', confirmPassword: '' })
      navigate('/chat', { replace: true })

    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Registration failed.')
    } finally {
      setLoading(false)
    }
  }

  // Common input styles for onFocus and onBlur
  const inputFocusStyle = e => {
    e.target.style.borderColor = 'var(--accent-curator)';
    e.target.style.boxShadow = '0 0 20px rgba(59, 130, 246, 0.1)';
  }
  const inputBlurStyle = e => {
    e.target.style.borderColor = 'var(--border-subtle)';
    e.target.style.boxShadow = 'none';
  }

  return (
    <div className="min-h-screen flex overflow-hidden" style={{ background: 'var(--bg-base)' }}>

      {/* ── Left — full-bleed photo (Verbatim copy from LoginPage) ─────────────────────────── */}
      <div className="hidden lg:block flex-1 relative overflow-hidden">
        <img
          src="https://images.unsplash.com/photo-1529156069898-49953e39b3ac?w=900&auto=format&fit=crop&q=80"
          alt="People chatting"
          className="absolute inset-0 w-full h-full object-cover"
        />
        {/* Dark gradient overlay */}
        <div className="absolute inset-0"
          style={{ background: 'linear-gradient(135deg, rgba(0,0,0,0.4) 0%, rgba(0,0,0,0.1) 50%, rgba(0,0,0,0.6) 100%)' }}/>
        
        {/* Blue tint overlay */}
        <div className="absolute inset-0 opacity-25"
          style={{ background: 'linear-gradient(to top right, var(--accent-curator), transparent)' }}/>

        {/* Floating chat bubble decorations */}
        <div className="absolute top-16 left-10 animate-fade-in" style={{ animationDelay: '0.3s' }}>
          <div className="px-4 py-2.5 rounded-2xl rounded-tl-sm text-sm font-black text-white shadow-2xl backdrop-blur-md border border-white/10"
            style={{ background: 'rgba(59, 130, 246, 0.8)', maxWidth: 200 }}>
            Hey! Are you coming tonight? 🚀
          </div>
        </div>
        <div className="absolute top-36 right-10 animate-fade-in" style={{ animationDelay: '0.6s' }}>
          <div className="px-4 py-2.5 rounded-2xl rounded-tr-sm text-sm font-bold shadow-2xl backdrop-blur-md border border-white/20"
            style={{ background: 'rgba(255,255,255,0.9)', color: '#0f172a', maxWidth: 160 }}>
            Absolutely! 🙌 Can't wait
          </div>
        </div>
        <div className="absolute top-56 left-16 animate-fade-in" style={{ animationDelay: '0.9s' }}>
          <div className="px-4 py-2.5 rounded-2xl rounded-tl-sm text-sm font-bold text-white shadow-2xl backdrop-blur-md border border-white/10"
            style={{ background: 'rgba(139, 92, 246, 0.8)', maxWidth: 180 }}>
            Just sent you the artifact 📍
          </div>
        </div>

        {/* Bottom text overlay */}
        <div className="absolute bottom-0 left-0 right-0 p-12"
          style={{ background: 'linear-gradient(to top, rgba(0,0,0,0.9) 0%, transparent 100%)' }}>
          <p className="text-white text-4xl font-black leading-tight mb-4 tracking-tighter">
            Chat with your<br/>workspace, instantly.
          </p>
          <p className="text-xs font-black uppercase tracking-[0.2em]" style={{ color: 'rgba(255,255,255,0.5)' }}>
            High-performance messaging for modern teams
          </p>
          {/* Stats row */}
          <div className="flex items-center gap-8 mt-8">
            {[['10K+','Active Nodes'],['99.9%','Uptime'],['0ms','Latency']].map(([val, label]) => (
              <div key={label}>
                <p className="text-white text-xl font-black">{val}</p>
                <p className="text-[10px] font-black uppercase tracking-widest" style={{ color: 'rgba(255,255,255,0.4)' }}>{label}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ── Right — register card ──────────────────────────────── */}
      <div className="w-full lg:w-[460px] flex flex-col justify-center px-10 py-12 relative"
        style={{ background: 'var(--bg-panel)' }}>

        {/* Theme toggle */}
        <div className="absolute top-8 right-8 scale-110">
          <ThemeToggle />
        </div>

        {/* Logo and Heading area with new Blue Sphere Logo */}
        <div className="mb-10">
          <SphereLogo />
          <div className="mt-6">
            <p className="text-sm font-black uppercase tracking-[0.3em] mb-1" style={{ color: 'var(--accent-curator)' }}>
              ChatSphere
            </p>
            <h1 className="text-2xl font-black uppercase tracking-tight text-white">
              Initialize New Identity
            </h1>
            <p className="text-sm text-slate-500 font-medium mt-1">Join the vibe on the workspace environment.</p>
          </div>
        </div>

        {/* Form - Re-styled inputs with visbility toggles */}
        <form onSubmit={handleSubmit} className="space-y-5">

          {/* Username */}
          <div>
            <label className="block text-[10px] font-black uppercase tracking-widest mb-2 text-slate-500">Identity Identifier</label>
            <input
              type="text" name="username" value={form.username}
              onChange={handleChange} autoComplete="username"
              placeholder="Username"
              className="w-full px-5 py-4 rounded-2xl text-sm font-bold outline-none transition-all border"
              style={{
                background: 'var(--input-bg)',
                borderColor: 'var(--border-subtle)',
                color: 'var(--text-primary)',
              }}
              onFocus={inputFocusStyle}
              onBlur={inputBlurStyle}
            />
          </div>

          {/* Email */}
          <div>
            <label className="block text-[10px] font-black uppercase tracking-widest mb-2 text-slate-500">Workspace Link (Email)</label>
            <input
              type="email" name="email" value={form.email}
              onChange={handleChange} autoComplete="email"
              placeholder="you@company.com"
              className="w-full px-5 py-4 rounded-2xl text-sm font-bold outline-none transition-all border"
              style={{
                background: 'var(--input-bg)',
                borderColor: 'var(--border-subtle)',
                color: 'var(--text-primary)',
              }}
              onFocus={inputFocusStyle}
              onBlur={inputBlurStyle}
            />
          </div>

          {/* Password with Visibility Toggle */}
          <div>
            <div className="flex items-center justify-between mb-2">
                <label className="text-[10px] font-black uppercase tracking-widest text-slate-500">Security Key</label>
            </div>
            <div className="relative">
              <input
                type={showPw ? 'text' : 'password'} name="password" value={form.password}
                onChange={handleChange} autoComplete="new-password"
                placeholder="Min. 8 chars (A, a, 1)"
                className="w-full px-5 py-4 pr-12 rounded-2xl text-sm font-bold outline-none transition-all border"
                style={{
                  background: 'var(--input-bg)',
                  borderColor: 'var(--border-subtle)',
                  color: 'var(--text-primary)',
                }}
                onFocus={inputFocusStyle}
                onBlur={inputBlurStyle}
              />
              <button type="button" onClick={() => setShowPw(v => !v)}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-500 hover:text-white transition-colors">
                {showPw
                  ? <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21"/></svg>
                  : <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"/><path d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"/></svg>
                }
              </button>
            </div>
          </div>

          {/* Confirm Password with Visibility Toggle */}
          <div>
            <label className="block text-[10px] font-black uppercase tracking-widest mb-2 text-slate-500">Confirm Security Key</label>
            <div className="relative">
              <input
                type={showConfirmPw ? 'text' : 'password'} name="confirmPassword" value={form.confirmPassword}
                onChange={handleChange} autoComplete="new-password"
                placeholder="Repeat your password"
                className="w-full px-5 py-4 pr-12 rounded-2xl text-sm font-bold outline-none transition-all border"
                style={{
                  background: 'var(--input-bg)',
                  borderColor: 'var(--border-subtle)',
                  color: 'var(--text-primary)',
                }}
                onFocus={inputFocusStyle}
                onBlur={inputBlurStyle}
              />
              <button type="button" onClick={() => setShowConfirmPw(v => !v)}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-500 hover:text-white transition-colors">
                {showConfirmPw
                  ? <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21"/></svg>
                  : <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"/><path d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"/></svg>
                }
              </button>
            </div>
          </div>

          {/* Error - Re-styled to match LoginPage Error */}
          {error && (
            <div className="flex items-center gap-3 px-4 py-3 rounded-2xl text-[11px] font-black uppercase tracking-widest animate-fade-in"
              style={{ background: 'rgba(244,63,94,0.1)', border: '1px solid rgba(244,63,94,0.2)', color: '#f43f5e' }}>
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}><path d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>
              {error}
            </div>
          )}

          {/* Submit Button */}
          <button type="submit" disabled={loading}
            className="w-full py-4 rounded-2xl font-black text-xs uppercase tracking-[0.2em] text-white transition-all mt-4 hover:shadow-2xl active:scale-[0.98]"
            style={{
              background: loading ? 'var(--surface-06)' : 'var(--accent-curator)',
              boxShadow: loading ? 'none' : 'var(--shadow-own)',
            }}>
            {loading ? 'Synchronizing...' : 'Create account →'}
          </button>
        </form>

        {/* Divider */}
        <div className="flex items-center gap-4 my-8">
          <div className="flex-1 h-px bg-slate-800" />
          <span className="text-[10px] font-black uppercase text-slate-600 tracking-widest">Protocol</span>
          <div className="flex-1 h-px bg-slate-800" />
        </div>

        {/* Back to Login link */}
        <p className="text-center text-xs font-bold text-slate-500">
          ALREADY A VIBE-CHECKER?{' '}<br/>
          <Link to="/login" className="font-black text-[var(--accent-curator)] hover:brightness-125 transition-all ml-1">
            SIGN IN →
          </Link>
        </p>
      </div>
    </div>
  )
}