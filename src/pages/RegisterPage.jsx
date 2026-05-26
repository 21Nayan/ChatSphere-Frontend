import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { authAPI } from '../services/api'
import { useAuth } from '../context/AuthContext'
import ThemeToggle from '../components/ThemeToggle'

export default function RegisterPage() {
  const navigate = useNavigate()
  const { login } = useAuth()
  const [form, setForm] = useState({
    username: '', email: '', password: '', confirmPassword: ''
  })
  const [error, setError]     = useState('')
  const [loading, setLoading] = useState(false)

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

  const fields = [
    { name: 'username',        label: 'Username',         type: 'text',     placeholder: 'choose_a_username',   ac: 'username', pattern: null },
    { name: 'email',           label: 'Email',            type: 'email',    placeholder: 'you@company.com',     ac: 'email',    pattern: null },
    { name: 'password',        label: 'Password',         type: 'password', placeholder: 'Min. 8 chars (A, a, 1)', ac: 'new-password', pattern: "(?=.*\\d)(?=.*[a-z])(?=.*[A-Z]).{8,}" },
    { name: 'confirmPassword', label: 'Confirm Password', type: 'password', placeholder: 'Repeat your password', ac: 'new-password', pattern: "(?=.*\\d)(?=.*[a-z])(?=.*[A-Z]).{8,}" },
  ]

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-12 relative overflow-hidden"
      style={{ background: 'var(--bg-base)' }}>

      <div className="absolute top-4 right-4 z-10">
        <ThemeToggle />
      </div>

      {/* Background gradients */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        <div className="absolute top-0 right-0 w-[600px] h-[600px] rounded-full opacity-20 blur-3xl"
          style={{ background: 'radial-gradient(circle, #8b5cf6, transparent 60%)', transform: 'translate(30%, -30%)' }} />
        <div className="absolute bottom-0 left-0 w-[500px] h-[500px] rounded-full opacity-15 blur-3xl"
          style={{ background: 'radial-gradient(circle, #f97316, transparent 60%)', transform: 'translate(-30%, 30%)' }} />
        <div className="absolute inset-0 opacity-30"
          style={{ backgroundImage: 'radial-gradient(circle at 1px 1px, var(--surface-06) 1px, transparent 0)', backgroundSize: '32px 32px' }} />
      </div>

      <div className="relative z-10 w-full max-w-sm animate-fade-up">

        {/* --- Rebranded Logo Area --- */}
        <div className="text-center mb-8">
          <div className="inline-flex w-16 h-16 rounded-[1.25rem] items-center justify-center mb-4 relative group"
            style={{ 
              background: 'linear-gradient(135deg, #ea580c 0%, #f97316 100%)',
              boxShadow: '0 10px 25px rgba(249,115,22,0.45)' 
            }}>
            <img 
              src="/logo.svg" 
              alt="ChatSphere Logo" 
              className="w-[65%] h-[65%] object-contain animate-float" 
            />
            <div className="absolute inset-0 bg-gradient-to-tr from-white/15 to-transparent pointer-events-none rounded-[1.25rem]" />
          </div>
          <p className="text-xs font-bold uppercase tracking-widest mb-1 font-mono"
            style={{ color: '#f97316', letterSpacing: '0.2em' }}>ChatSphere</p>
          <h1 className="text-2xl font-extrabold tracking-tight"
            style={{ color: 'var(--text-primary)' }}>Create account</h1>
          <p className="text-sm mt-1.5 font-medium" style={{ color: 'var(--text-muted)' }}>
            Join the vibe on ChatSphere
          </p>
        </div>

        {/* Registration Card */}
        <div className="glass-card rounded-2xl p-7 shadow-2xl border border-[var(--border-soft)]"
             style={{ background: 'var(--bg-panel)' }}>
          <form onSubmit={handleSubmit} className="space-y-4">
            {fields.map(f => (
              <div key={f.name}>
                <label className="block text-xs font-bold mb-1.5 font-mono uppercase tracking-wider text-[var(--text-muted)]"
                  style={{ letterSpacing: '0.08em' }}>
                  {f.label}
                </label>
                <input
                  type="password"
  name="password"
  value={form.password}
  onChange={handleChange}
  placeholder="Enter your password"
  autoComplete="new-password"
  required
  pattern="^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$"
  title="Must contain at least 8 characters, including one uppercase, one lowercase, one number, and one special character"
  className="w-full px-4 py-2.5 rounded-xl text-sm font-medium outline-none transition-all focus:invalid:border-red-500"
  style={{
    background: 'var(--input-bg)',
    border: '1.5px solid var(--border-soft)',
    color: 'var(--text-primary)',
  }}
  onFocus={e => e.target.style.borderColor = '#f97316'}
  onBlur={e => {
    e.target.style.borderColor = e.target.validity.valid
      ? 'var(--border-soft)'
      : '#f87171';
  }}
/>

              </div>
            ))}

            {error && (
              <div className="flex items-center gap-2 px-4 py-3 rounded-xl animate-fade-in text-xs font-semibold"
                style={{
                  background: 'rgba(239,68,68,0.1)',
                  border: '1px solid rgba(239,68,68,0.2)',
                  color: '#f87171'
                }}>
                <svg className="w-4 h-4 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/>
                </svg>
                {error}
              </div>
            )}

            <button 
              type="submit" 
              className="w-full py-3 rounded-xl font-extrabold text-sm text-white transition-all mt-2 active:scale-95 disabled:opacity-70"
              style={{
                background: loading ? 'var(--surface-06)' : 'linear-gradient(135deg,#ea580c,#f97316)',
                boxShadow: loading ? 'none' : '0 6px 20px rgba(249,115,22,0.4)',
              }}
              disabled={loading}
            >
              {loading ? (
                <span className="flex items-center justify-center gap-2">
                  <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z"/>
                  </svg>
                  Syncing data…
                </span>
              ) : 'Create account →'}
            </button>
          </form>
        </div>

        <p className="text-center text-sm mt-6 font-medium text-[var(--text-muted)]">
          Already a vibe-checker?{' '}
          <Link to="/login" className="font-extrabold transition-colors hover:text-[#ea580c]" style={{ color: '#f97316' }}>
            Sign in →
          </Link>
        </p>
      </div>
    </div>
  )
}