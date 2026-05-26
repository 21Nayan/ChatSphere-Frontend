import { useState } from 'react'
import api from '../services/api'

export default function AddContactModal({ onClose, onAddContact }) {
  const [name,    setName]    = useState('')
  const [phone,   setPhone]   = useState('+91 ')
  const [role,    setRole]    = useState('')
  const [error,   setError]   = useState('')
  const [loading, setLoading] = useState(false)
  const [added,   setAdded]   = useState(false)

  const formatPhone = (raw) => {
    const digits = raw.replace(/\D/g,'').slice(0,12)
    if (!digits) return '+91 '
    const local = digits.startsWith('91') ? digits.slice(2) : digits
    if (!local) return '+91 '
    return '+91 ' + local.slice(0,5) + (local.length>5 ? ' '+local.slice(5,10) : '')
  }

  const handlePhoneChange = (e) => {
    const raw = e.target.value.replace(/[^0-9]/g,'')
    setPhone(formatPhone(raw||''))
    setError('')
  }

  const validate = () => {
    if (!name.trim()) return 'Please enter a contact name.'
    const digits = phone.replace(/\D/g,'')
    const local = digits.startsWith('91') ? digits.slice(2) : digits
    if (local.length !== 10) return 'Enter a valid 10-digit Indian mobile number.'
    if (local[0] < '6') return 'Number must start with 6, 7, 8, or 9.'
    return null
  }

  const handleAdd = async () => {
    const err = validate()
    if (err) { setError(err); return }

    setLoading(true)
    setError('')

    try {
      // POST /api/users/contacts → saves to MySQL
      const res = await api.post('/users/contacts', {
        name:  name.trim(),
        phone: phone.trim(),
        label: role.trim() || 'Contact',
      })

      // Pass saved contact (with real DB id) back to ChatPage
      onAddContact(res.data)
      setAdded(true)
      setTimeout(() => { setAdded(false); onClose() }, 1000)

    } catch (err) {
      setError(err.message || 'Failed to add contact.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="modal-overlay">
      <div className="modal-backdrop" onClick={onClose}/>
      <div className="modal-panel modal-panel-sm animate-modal-in">

        {/* Header */}
        <div className="modal-header">
          <div className="w-10 h-10 rounded-2xl flex items-center justify-center flex-shrink-0"
            style={{ background:'linear-gradient(135deg,rgba(56,189,248,0.15),rgba(56,189,248,0.08))', border:'1px solid rgba(56,189,248,0.2)' }}>
            <svg className="w-5 h-5" style={{color:'#38bdf8'}} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z"/>
            </svg>
          </div>
          <div className="flex-1">
            <h2 className="font-extrabold text-base" style={{color:'var(--text-primary)'}}>Add New Contact</h2>
            <p className="text-xs font-mono mt-0.5" style={{color:'var(--text-muted)'}}>🇮🇳 Indian mobile (+91)</p>
          </div>
          <button onClick={onClose} className="icon-btn w-8 h-8">
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12"/>
            </svg>
          </button>
        </div>

        {/* Body */}
        <div className="modal-body">
          {/* Name */}
          <div className="field-group">
            <label className="field-label">Contact Name *</label>
            <div className="flex items-center gap-2.5 rounded-2xl px-3.5 py-2.5 transition-all" id="name-w"
              style={{ background:'var(--input-bg)', border:'1.5px solid var(--border-soft)' }}
              onFocusCapture={e=>document.getElementById('name-w').style.borderColor='rgba(56,189,248,0.5)'}
              onBlurCapture={e=>document.getElementById('name-w').style.borderColor='var(--border-soft)'}>
              <svg className="w-4 h-4 flex-shrink-0" style={{color:'var(--text-muted)'}} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"/>
              </svg>
              <input autoFocus type="text" value={name}
                onChange={e=>{setName(e.target.value);setError('')}}
                placeholder="Full name"
                className="flex-1 bg-transparent border-none outline-none text-sm font-medium"
                style={{color:'var(--text-primary)'}}
                onKeyDown={e=>e.key==='Enter'&&handleAdd()}/>
            </div>
          </div>

          {/* Phone */}
          <div className="field-group">
            <label className="field-label">Mobile Number *</label>
            <div className="flex rounded-2xl overflow-hidden" id="phone-w"
              style={{ border:'1.5px solid var(--border-soft)', background:'var(--input-bg)' }}
              onFocusCapture={e=>document.getElementById('phone-w').style.borderColor='rgba(56,189,248,0.5)'}
              onBlurCapture={e=>document.getElementById('phone-w').style.borderColor='var(--border-soft)'}>
              <div className="flex items-center gap-2 px-3 py-2.5 flex-shrink-0"
                style={{ background:'rgba(56,189,248,0.07)', borderRight:'1px solid var(--border-subtle)' }}>
                <span style={{fontSize:18}}>🇮🇳</span>
                <span className="font-mono font-bold text-xs" style={{color:'#38bdf8'}}>+91</span>
              </div>
              <input type="tel" value={phone.replace('+91 ','')}
                onChange={handlePhoneChange}
                placeholder="98765 43210"
                className="flex-1 bg-transparent border-none outline-none text-sm font-mono font-medium px-3 py-2.5"
                style={{color:'var(--text-primary)'}}
                onKeyDown={e=>e.key==='Enter'&&handleAdd()}/>
            </div>
            <p className="text-xs mt-1.5 font-mono" style={{color:'var(--text-muted)',fontSize:10}}>
              10-digit mobile • starts with 6/7/8/9
            </p>
          </div>

          {/* Label */}
          <div className="field-group" style={{marginBottom:0}}>
            <label className="field-label">
              Label <span style={{fontWeight:400,textTransform:'none',letterSpacing:0}}>(optional)</span>
            </label>
            <div className="flex items-center gap-2.5 rounded-2xl px-3.5 py-2.5"
              style={{background:'var(--input-bg)',border:'1.5px solid var(--border-soft)'}}>
              <svg className="w-4 h-4 flex-shrink-0" style={{color:'var(--text-muted)'}} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z"/>
              </svg>
              <input type="text" value={role} onChange={e=>setRole(e.target.value)}
                placeholder="Friend, Colleague, Family…"
                className="flex-1 bg-transparent border-none outline-none text-sm font-medium"
                style={{color:'var(--text-primary)'}}/>
            </div>
          </div>

          {/* Error */}
          {error && (
            <div className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl mt-3 animate-fade-in text-xs font-semibold"
              style={{background:'rgba(239,68,68,0.1)',border:'1px solid rgba(239,68,68,0.2)',color:'#f87171'}}>
              <svg className="w-4 h-4 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/>
              </svg>
              {error}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="modal-footer">
          <button onClick={onClose} className="btn-secondary flex-1">Cancel</button>
          <button onClick={handleAdd} disabled={added || loading}
            className="flex-1 py-3 rounded-2xl font-bold text-sm text-white transition-all"
            style={{
              background: added
                ? 'linear-gradient(135deg,#059669,#10b981)'
                : 'linear-gradient(135deg,#0891b2,#38bdf8)',
              boxShadow: added
                ? '0 4px 16px rgba(16,185,129,0.4)'
                : '0 4px 16px rgba(56,189,248,0.35)',
            }}>
            {loading ? 'Saving…' : added ? '✓ Contact Added!' : '+ Add Contact'}
          </button>
        </div>
      </div>
    </div>
  )
}