import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { authAPI } from '../services/api'
import ThemeToggle from '../components/ThemeToggle'

const SphereLogo = ({ size = 26 }) => (
  <div className="rounded-xl flex items-center justify-center text-white shadow-lg"
    style={{ width: 56, height: 56, background: 'var(--accent-curator)', boxShadow: '0 8px 24px rgba(59, 130, 246, 0.4)' }}>
    <svg width={size} height={size} viewBox="0 0 24 24" fill="white">
      <path d="M12 2L14.85 9.15L22 12L14.85 14.85L12 22L9.15 14.85L2 12L9.15 9.15L12 2Z" />
    </svg>
  </div>
);

export default function ForgotPasswordPage() {
  const navigate = useNavigate()
  const [step, setStep] = useState(1) // 1: Username, 2: OTP, 3: New Password
  const [username, setUsername] = useState('')
  const [form, setForm] = useState({ otp: '', newPassword: '', confirmPassword: '' })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState('')

  // PHASE 1: Locate Identity
  const handleRequestOTP = async (e) => {
    e.preventDefault();
    if (!username) { setError('Identity identifier required.'); return; }
    setLoading(true); setError('');
    try {
      await authAPI.forgotPassword(username);
      setMessage('Security key dispatched to your registered address.');
      setStep(2);
    } catch (err) { setError(err.message || 'Identity verification failed.'); }
    finally { setLoading(false); }
  }

  // PHASE 2: Verify Security Artifact (OTP)
  const handleVerifyOTP = (e) => {
    e.preventDefault();
    if (form.otp.length !== 6) { setError('Invalid key length. 6 digits required.'); return; }
    setError('');
    setStep(3); // Move to password reset phase
  }

  // PHASE 3: Calibrate New Access Key
  const handleFinalReset = async (e) => {
    e.preventDefault();
    if (form.newPassword !== form.confirmPassword) {
      setError('Access keys do not match. Re-verify input.');
      return;
    }
    if (form.newPassword.length < 6) {
      setError('Access key too weak. Minimum 6 characters.');
      return;
    }

    setLoading(true); setError('');
    try {
      await authAPI.resetPassword({ username, otp: form.otp, newPassword: form.newPassword });
      setMessage('Access key authorized. System synchronizing...');
      setTimeout(() => navigate('/login'), 2000);
    } catch (err) { setError(err.message || 'Reset protocol failed.'); }
    finally { setLoading(false); }
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-6" style={{ background: 'var(--bg-base)' }}>
      <div className="absolute top-8 right-8 scale-110"><ThemeToggle /></div>
      
      <div className="w-full max-w-[460px] bg-[var(--bg-panel)] p-10 rounded-[40px] border border-[var(--border-subtle)] shadow-2xl">
        <div className="mb-10 text-center flex flex-col items-center">
          <SphereLogo />
          <h1 className="text-2xl font-black uppercase tracking-tight text-white mt-8">
            {step === 1 ? 'Locate Node' : step === 2 ? 'Verify Key' : 'Reset Access'}
          </h1>
          <p className="text-sm text-slate-500 font-medium mt-2 px-4 text-center">
            {step === 1 ? 'Enter your username to begin recovery.' : 
             step === 2 ? `Enter the 6-digit code sent for @${username}` : 
             'Define your new encrypted system access key.'}
          </p>
        </div>

        {error && <div className="mb-6 p-4 rounded-2xl bg-rose-500/10 border border-rose-500/20 text-rose-500 text-[10px] font-black uppercase tracking-widest">{error}</div>}
        {message && step !== 3 && <div className="mb-6 p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-500 text-[10px] font-black uppercase tracking-widest">{message}</div>}

        <form onSubmit={step === 1 ? handleRequestOTP : step === 2 ? handleVerifyOTP : handleFinalReset} className="space-y-6">
          
          {/* STEP 1: USERNAME */}
          {step === 1 && (
            <div>
              <label className="block text-[10px] font-black uppercase tracking-widest mb-2 text-slate-500">Username Identifier</label>
              <input type="text" value={username} onChange={e => setUsername(e.target.value)} placeholder="e.g. ronak.dev" 
                className="w-full px-5 py-4 rounded-2xl text-sm font-bold outline-none bg-[var(--input-bg)] border border-[var(--border-subtle)] text-black focus:border-[var(--accent-curator)] transition-all" />
            </div>
          )}

          {/* STEP 2: OTP ONLY */}
          {step === 2 && (
            <div>
              <label className="block text-[10px] font-black uppercase tracking-widest mb-2 text-slate-500">6-Digit Security OTP</label>
              <input type="text" maxLength="6" value={form.otp} onChange={e => setForm({...form, otp: e.target.value})} placeholder="000000" 
                className="w-full px-5 py-4 rounded-2xl text-sm font-bold outline-none bg-[var(--input-bg)] border border-[var(--border-subtle)] text-black focus:border-[var(--accent-curator)] tracking-[1em] text-center transition-all" />
            </div>
          )}

          {/* STEP 3: PASSWORDS */}
          {step === 3 && (
  <>
    <div>
      <label className="block text-[10px] font-black uppercase tracking-widest mb-2 text-slate-500">New Access Key</label>
      <input 
        type="password" 
        value={form.newPassword} 
        onChange={e => setForm({...form, newPassword: e.target.value})} 
        placeholder="••••••••" 
        pattern="^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$"
        title="Must contain at least 8 characters, including one uppercase, one lowercase, one number, and one special character"
        className="w-full px-5 py-4 rounded-2xl text-sm font-bold outline-none bg-[var(--input-bg)] border border-[var(--border-subtle)] text-black focus:border-[var(--accent-curator)] transition-all" 
      />
    </div>
    <div>
      <label className="block text-[10px] font-black uppercase tracking-widest mb-2 text-slate-500">Confirm Access Key</label>
      <input 
        type="password" 
        value={form.confirmPassword} 
        onChange={e => setForm({...form, confirmPassword: e.target.value})} 
        placeholder="••••••••" 
        pattern="^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$"
        title="Must contain at least 8 characters, including one uppercase, one lowercase, one number, and one special character"
        className="w-full px-5 py-4 rounded-2xl text-sm font-bold outline-none bg-[var(--input-bg)] border border-[var(--border-subtle)] text-black focus:border-[var(--accent-curator)] transition-all" 
      />
    </div>
  </>
)}

          <button type="submit" disabled={loading} 
            className="w-full py-4 rounded-2xl font-black text-xs uppercase tracking-[0.2em] text-white shadow-xl hover:brightness-110 active:scale-[0.98] transition-all" 
            style={{ background: 'var(--accent-curator)', boxShadow: 'var(--shadow-own)' }}>
            {loading ? 'Processing...' : 
             step === 1 ? 'Dispatch OTP →' : 
             step === 2 ? 'Verify Identity →' : 
             'Update Password →'}
          </button>
        </form>

        <p className="text-center text-xs font-bold text-slate-500 mt-10">
          {step > 1 ? (
            <button onClick={() => setStep(step - 1)} className="text-[var(--accent-curator)] uppercase hover:underline">← Go Back</button>
          ) : (
            <Link to="/login" className="text-[var(--accent-curator)] uppercase hover:underline">Return to Login</Link>
          )}
        </p>
      </div>
    </div>
  )
}