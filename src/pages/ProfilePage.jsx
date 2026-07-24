import { useState, useRef, useEffect, useCallback } from 'react'
import { useAuth } from '../context/AuthContext'
import { chatAPI } from '../services/api' 

const BASE_URL = 'http://localhost:8081'; 

// ── Shared Sparkle Logo Component (Matches Sidebar) ──
const SphereLogo = ({ size = 20 }) => (
  <div className="rounded-lg flex items-center justify-center text-white shadow-lg"
    style={{ 
      width: size, 
      height: size, 
      background: 'var(--accent-curator)', 
      boxShadow: '0 4px 12px rgba(59, 130, 246, 0.3)' 
    }}>
    <svg width={size * 0.6} height={size * 0.6} viewBox="0 0 24 24" fill="white">
      <path d="M12 2L14.85 9.15L22 12L14.85 14.85L12 22L9.15 14.85L2 12L9.15 9.15L12 2Z" />
    </svg>
  </div>
);

const AVATAR_COLORS = [
  ['#3b82f6','#60a5fa'], ['#8b5cf6','#a78bfa'], ['#0ea5e9','#7dd3fc'],
  ['#10b981','#34d399'], ['#ec4899','#f472b6'], ['#f59e0b','#fbbf24'],
]

function avatarGrad(name=''){
  let h=0; for(let i=0;i<name.length;i++) h=(h*31+name.charCodeAt(i))&0xffff;
  const [a,b] = AVATAR_COLORS[h%AVATAR_COLORS.length];
  return `linear-gradient(135deg,${a},${b})`
}

// ── Filters list ──────────────────────────────────────────────
const FILTERS = [
  { name:'None',    css:'' },
  { name:'Vivid',   css:'saturate(180%) contrast(110%)' },
  { name:'Warm',    css:'sepia(40%) saturate(140%)' },
  { name:'Cool',    css:'hue-rotate(20deg) saturate(120%)' },
  { name:'B&W',     css:'grayscale(100%)' },
  { name:'Fade',    css:'brightness(110%) contrast(80%) saturate(80%)' },
  { name:'Drama',   css:'contrast(140%) brightness(90%)' },
  { name:'Golden',  css:'sepia(60%) brightness(110%)' },
  { name:'Matte',   css:'contrast(85%) brightness(108%) saturate(90%)' },
  { name:'Neon',    css:'saturate(250%) contrast(120%) brightness(105%)' },
  { name:'Sunset',  css:'sepia(30%) hue-rotate(-20deg) saturate(150%)' },
  { name:'Mist',    css:'brightness(115%) contrast(85%) grayscale(20%)' },
]

// ── Filter Editor Modal ───────────────────────────────────────
function FilterEditor({ src, onApply, onClose }) {
  const canvasRef  = useRef(null)
  const [imgObj,   setImgObj]   = useState(null)
  const [filter,   setFilter]   = useState(0)
  const [bright,   setBright]   = useState(100)
  const [contrast, setContrast] = useState(100)
  const [saturate, setSaturate] = useState(100)
  const [warmth,   setWarmth]   = useState(0)

  useEffect(() => {
    if (!src) return
    const img = new Image()
    img.crossOrigin = "anonymous";
    img.onload = () => setImgObj(img)
    img.src = src
  }, [src])

  const buildCss = useCallback(() => {
    const base  = FILTERS[filter].css
    const extra = `brightness(${bright}%) contrast(${contrast}%) saturate(${saturate}%)`
    return [base, extra].filter(Boolean).join(' ')
  }, [filter, bright, contrast, saturate])

  useEffect(() => {
    const c = canvasRef.current
    if (!c || !imgObj) return
    const ctx = c.getContext('2d')
    ctx.filter = buildCss()
    const s = Math.min(240/imgObj.width, 240/imgObj.height)
    const w = imgObj.width*s, h = imgObj.height*s
    ctx.clearRect(0,0,240,240)
    ctx.drawImage(imgObj, (240-w)/2, (240-h)/2, w, h)
    if (warmth !== 0) {
      const id = ctx.getImageData(0,0,240,240); const px = id.data
      for (let i=0;i<px.length;i+=4) {
        px[i]   = Math.min(255, px[i]   + warmth*2)
        px[i+2] = Math.min(255, Math.max(0, px[i+2] - warmth*2))
      }
      ctx.putImageData(id,0,0)
    }
  }, [imgObj, filter, bright, contrast, saturate, warmth, buildCss])

  const handleApply = () => {
    const c = canvasRef.current; if (!c) return
    onApply(c.toDataURL('image/jpeg', 0.92))
  }

  const reset = () => { setFilter(0); setBright(100); setContrast(100); setSaturate(100); setWarmth(0) }

  return (
    <div className="modal-overlay" style={{ zIndex: 300 }}>
      <div className="modal-backdrop" onClick={onClose}/>
      <div className="modal-panel animate-modal-in" style={{ maxWidth: 480, background: 'var(--bg-panel)', borderColor: 'var(--border-soft)' }}>
        <div className="flex items-center gap-3 px-5 py-4 border-b" style={{ borderColor:'var(--border-subtle)' }}>
          <SphereLogo size={32} />
          <div className="flex-1">
            <h2 className="font-black text-sm uppercase tracking-tight" style={{ color:'var(--text-primary)' }}>Editorial Lens</h2>
            <p className="text-[10px] font-black uppercase text-slate-500">Fine-tune your artifact</p>
          </div>
          <button onClick={onClose} className="text-slate-500 hover:text-white transition-colors">✕</button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-6">
          <div className="flex justify-center">
            <div style={{ width:120, height:120, borderRadius:'32px', overflow:'hidden', border:'3px solid var(--accent-curator)', boxShadow:'var(--shadow-own)' }}>
              <canvas ref={canvasRef} width={240} height={240} style={{ width:120, height:120, display:'block' }}/>
            </div>
          </div>

          <div>
            <p className="text-[10px] font-black uppercase tracking-widest mb-3 text-slate-500">Preset Curations</p>
            <div style={{ display:'grid', gridTemplateColumns:'repeat(4,1fr)', gap:8 }}>
              {FILTERS.map((f, i) => (
                <button key={f.name} onClick={() => setFilter(i)}
                  className="flex flex-col items-center gap-1.5 p-1.5 rounded-xl transition-all border group"
                  style={{ border:`1.5px solid ${filter===i ? 'var(--accent-curator)' : 'transparent'}`, background: filter===i ? 'rgba(59,130,246,0.06)' : 'var(--bg-raised)' }}>
                  <div style={{ width:52, height:52, borderRadius:12, overflow:'hidden', background:'var(--surface-04)', position:'relative' }}>
                    {imgObj
                      ? <img src={src} alt="" style={{ width:'100%', height:'100%', objectFit:'cover', filter: f.css || 'none' }}/>
                      : <div style={{ width:'100%', height:'100%', background:'var(--bg-elevated)', filter: f.css || 'none' }}/>
                    }
                  </div>
                  <span className="text-[9px] font-black uppercase" style={{ color: filter===i ? 'var(--accent-curator)' : 'var(--text-muted)' }}>{f.name}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-4">
            <p className="text-[10px] font-black uppercase tracking-widest text-slate-500">Advanced Controls</p>
            {[{ label:'Exposure', val:bright, set:setBright, min:50, max:200 }, { label:'Contrast', val:contrast, set:setContrast, min:50, max:200 }, { label:'Saturate', val:saturate, set:setSaturate, min:0, max:300 }, { label:'Warmth', val:warmth, set:setWarmth, min:-50, max:50 }].map(({ label, val, set, min, max }) => (
              <div key={label} className="flex items-center gap-3">
                <span className="text-[9px] font-black uppercase w-20 text-slate-400">{label}</span>
                <input type="range" min={min} max={max} value={val} onChange={e => set(Number(e.target.value))} className="flex-1 accent-[var(--accent-curator)]"/>
                <span className="text-[10px] font-mono w-8 text-right text-white">{val}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="px-5 py-4 flex gap-3 flex-shrink-0" style={{ borderTop:'1px solid var(--border-subtle)' }}>
          <button onClick={reset} className="px-4 py-2 text-[11px] font-black uppercase text-slate-400 hover:text-white transition-colors">Reset</button>
          <button onClick={onClose} className="flex-1 py-3 rounded-2xl font-black text-[11px] uppercase tracking-widest bg-white/5 text-white">Cancel</button>
          <button onClick={handleApply} className="flex-1 py-3 rounded-2xl font-black text-[11px] uppercase tracking-widest text-white shadow-xl transition-all active:scale-95" style={{ background:'var(--accent-curator)', boxShadow:'var(--shadow-own)' }}>Apply Asset</button>
        </div>
      </div>
    </div>
  )
}

// ── Main ProfilePage ──────────────────────────────────────────
export default function ProfilePage({ onClose }) {
  const { user, updateProfile } = useAuth()

  const getFullUrl = (path) => {
    if (!path) return null;
    if (path.startsWith('http') || path.startsWith('data:')) return path;
    const cleanPath = path.startsWith('/') ? path : `/${path}`;
    return `${BASE_URL}${cleanPath}`;
  };

  const [avatar, setAvatar] = useState(getFullUrl(user?.avatar))
  const [name, setName] = useState(user?.displayName || user?.username || '')
  const [caption, setCaption] = useState(user?.caption || 'Workspace active. Curating status...')
  const [phone, setPhone] = useState(user?.phone || '')
  const [role, setRole] = useState(user?.role || '')
  const [email, setEmail] = useState(user?.email || '')
  const [lastSeenPrivacy, setLastSeenPrivacy] = useState(user?.lastSeenPrivacy || 'everyone')
  const [saved, setSaved] = useState(false)
  const [showFilters, setShowFilters] = useState(false)
  const [rawAvatar, setRawAvatar] = useState(null)
  const fileRef = useRef(null)
  const [editField, setEditField] = useState(null)

  const handleAvatarChange = (e) => {
    const file = e.target.files?.[0]; if (!file) return
    const reader = new FileReader()
    reader.onload = ev => { setRawAvatar(ev.target.result); setAvatar(ev.target.result); setShowFilters(true) }
    reader.readAsDataURL(file)
  }

  const handleFilterApply = (filteredDataUrl) => { setAvatar(filteredDataUrl); setShowFilters(false) }

  const handleSave = async () => {
    try {
      const updates = { avatar, displayName: name, caption, phone, role, email, lastSeenPrivacy };
      await chatAPI.updateProfile(updates);
      updateProfile(updates);
      setSaved(true); 
      setTimeout(() => { setSaved(false); setEditField(null) }, 2000);
    } catch (error) { alert("Artifact sync failed."); }
  }

  const formatPhone = (val) => {
    const digits = val.replace(/\D/g,'').slice(0,12)
    if (!digits) return ''
    const local = digits.startsWith('91') ? digits.slice(2) : digits
    return '+91 ' + local.slice(0,5) + (local.length > 5 ? ' ' + local.slice(5,10) : '')
  }

  const fields = [
    { key:'name', label:'Display Name', icon:'👤', value:name, onChange:setName, type:'text', placeholder:'Your name' },
    { key:'caption', label:'About', icon:'💬', value:caption, onChange:setCaption, type:'text', placeholder:"Workspace status..." },
    { key:'phone', label:'Communication (+91)', icon:'📱', value:phone, onChange:v=>setPhone(formatPhone(v)), type:'tel', placeholder:'+91 00000 00000' },
    { key:'role', label:'Designation', icon:'💼', value:role, onChange:setRole, type:'text', placeholder:'e.g. Lead Developer' },
    { key:'email', label:'Digital Address', icon:'✉️', value:email, onChange:setEmail, type:'email', placeholder:'identity@sphere.com' },
  ]

  return (
    <>
      <div className="modal-overlay" style={{ zIndex: 200 }}>
        <div className="modal-backdrop" onClick={onClose} />
        <div className="modal-panel animate-modal-in" style={{ maxWidth: 440, background: 'var(--bg-panel)', borderColor: 'var(--border-soft)' }}>

          {/* Hero section */}
          <div className="relative overflow-hidden flex-shrink-0" style={{
            background: 'linear-gradient(160deg, rgba(59,130,246,0.12) 0%, rgba(59,130,246,0.02) 100%)',
            padding: '32px 24px 24px',
            borderBottom: '1px solid var(--border-subtle)',
          }}>
            <div className="absolute top-0 right-0 w-40 h-40 rounded-full pointer-events-none" style={{ background: 'radial-gradient(circle, rgba(59,130,246,0.08) 0%, transparent 70%)', transform: 'translate(30%, -30%)' }}/>

            <div className="flex items-start gap-5 relative">
              <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={handleAvatarChange}/>
              <div className="relative flex-shrink-0">
                <button onClick={() => fileRef.current?.click()} className="relative group/av block transition-transform active:scale-95">
                  <div className="w-20 h-20 rounded-[28px] overflow-hidden border-2 shadow-2xl transition-all group-hover/av:brightness-75"
                       style={{ borderColor: 'var(--accent-curator)', background: avatarGrad(user?.username || '') }}>
                    {/* SAFE: Bulletproof avatar rendering */}
                    {avatar ? <img src={avatar} className="w-full h-full object-cover" alt="" /> : <span className="w-full h-full flex items-center justify-center text-white text-3xl font-black">{(user?.displayName || user?.username || 'U').charAt(0).toUpperCase()}</span>}
                  </div>
                  <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover/av:opacity-100 transition-opacity">
                     <svg className="w-6 h-6 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z"/><path d="M15 13a3 3 0 11-6 0 3 3 0 016 0z"/></svg>
                  </div>
                </button>
                {avatar && (
                  <button onClick={() => setShowFilters(true)} className="absolute -bottom-1 -right-1 w-8 h-8 rounded-xl flex items-center justify-center transition-all hover:scale-110 shadow-lg border-2 border-[var(--bg-panel)]" style={{ background: 'var(--accent-curator)' }}>
                    <svg className="w-3.5 h-3.5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}><path d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2a1 1 0 01-.293.707L13 13.414V19a1 1 0 01-.553.894l-4 2A1 1 0 017 21v-7.586L3.293 6.707A1 1 0 013 6V4z"/></svg>
                  </button>
                )}
              </div>

              <div className="flex-1 min-w-0 pt-1">
                <div className="flex items-center gap-2 mb-1">
                  <SphereLogo size={18} />
                  <span className="text-[10px] font-black uppercase tracking-widest text-slate-500">Asset Identity</span>
                </div>
                <h2 className="font-black text-xl truncate text-white tracking-tight">{name || user?.username}</h2>
                <p className="text-[11px] font-black uppercase tracking-widest text-[var(--accent-curator)]">@{user?.username}</p>
              </div>

              <button onClick={onClose} className="p-2 text-slate-500 hover:text-white transition-colors">✕</button>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto px-5 py-6 space-y-2">
            {fields.map(f => (
              <div key={f.key} onClick={() => editField !== f.key && setEditField(f.key)}
                className={`rounded-2xl transition-all duration-300 border cursor-pointer hover:-translate-y-0.5 hover:shadow-xl ${editField===f.key ? 'border-[var(--accent-curator)] bg-white/5' : 'border-transparent bg-[var(--bg-raised)]'}`}>
                <div className="flex items-center gap-4 px-5 py-4">
                  <span className="text-lg opacity-80">{f.icon}</span>
                  <div className="flex-1 min-w-0">
                    <p className="text-[10px] font-black uppercase tracking-widest text-slate-500 mb-0.5">{f.label}</p>
                    {editField === f.key ? (
                      <input autoFocus type={f.type} value={f.value} onChange={e => f.onChange(e.target.value)}
                        className="w-full bg-transparent border-none outline-none text-sm font-bold text-white"
                        onKeyDown={e => { if(e.key==='Enter'||e.key==='Escape') setEditField(null) }}/>
                    ) : (
                      <p className="text-sm font-bold truncate text-[var(--text-primary)]">{f.value || f.placeholder}</p>
                    )}
                  </div>
                  <div className="w-6 h-6 flex items-center justify-center opacity-40">
                     {editField === f.key ? <svg className="w-4 h-4 text-emerald-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}><path d="M5 13l4 4L19 7"/></svg> : <svg className="w-3 h-3 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z"/></svg>}
                  </div>
                </div>
              </div>
            ))}

            <div className="rounded-2xl px-5 py-4 flex items-center gap-4 bg-[var(--bg-panel)] border border-[var(--border-subtle)] opacity-60">
              <span className="text-lg">🔒</span>
              <div className="flex-1 min-w-0">
                <p className="text-[10px] font-black uppercase tracking-widest text-slate-500 mb-0.5">System ID</p>
                <p className="text-sm font-mono font-bold text-slate-400">@{user?.username}</p>
              </div>
              <span className="text-[9px] font-black uppercase bg-white/5 px-2 py-1 rounded-md text-slate-500">Locked</span>
            </div>

            <div className="rounded-2xl px-5 py-4 flex items-center gap-4 bg-[var(--bg-raised)] border border-transparent">
              <span className="text-lg">👁</span>
              <div className="flex-1 min-w-0">
                <p className="text-[10px] font-black uppercase tracking-widest text-slate-500 mb-0.5">Privacy: Last Seen</p>
                <p className="text-xs font-bold text-slate-300">{lastSeenPrivacy === 'everyone' ? 'Public status' : 'Encrypted status'}</p>
              </div>
              <button onClick={() => setLastSeenPrivacy(p => p === 'everyone' ? 'nobody' : 'everyone')}
                className={`relative w-11 h-6 rounded-full transition-all duration-300 ${lastSeenPrivacy === 'everyone' ? 'bg-[var(--accent-curator)] shadow-[0_0_15px_rgba(59,130,246,0.4)]' : 'bg-white/10'}`}>
                <div className={`absolute top-1 w-4 h-4 rounded-full bg-white transition-all duration-300 ${lastSeenPrivacy === 'everyone' ? 'left-6 shadow-md' : 'left-1'}`}/>
              </button>
            </div>
          </div>

          <div className="p-5 border-t flex gap-3" style={{ background:'var(--bg-panel)', borderColor:'var(--border-subtle)' }}>
            <button onClick={onClose} className="flex-1 py-4 rounded-2xl font-black text-[11px] uppercase tracking-widest bg-white/5 text-slate-400 transition-all hover:bg-white/10 active:scale-95">Cancel</button>
            <button onClick={handleSave} className="flex-1 py-4 rounded-2xl font-black text-[11px] uppercase tracking-widest text-white shadow-xl transition-all active:scale-95"
              style={{ background: saved ? '#10b981' : 'var(--accent-curator)', boxShadow: saved ? '0 8px 24px rgba(16,185,129,0.3)' : 'var(--shadow-own)' }}>
              {saved ? '✓ Verified & Saved' : 'Update Artifact'}
            </button>
          </div>
        </div>
      </div>

      {showFilters && (
        <FilterEditor
          src={rawAvatar || avatar}
          onApply={handleFilterApply}
          onClose={() => setShowFilters(false)}
        />
      )}
    </>
  )
}