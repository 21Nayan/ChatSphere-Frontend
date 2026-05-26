import { useState } from 'react'
import { useAuth } from '../context/AuthContext'
import api from '../services/api'

const AVATAR_COLORS=[['#f97316','#fb923c'],['#8b5cf6','#a78bfa'],['#38bdf8','#7dd3fc'],['#10b981','#34d399'],['#ec4899','#f472b6'],['#f59e0b','#fbbf24']]
function avatarGrad(name=''){let h=0;for(let i=0;i<name.length;i++)h=(h*31+name.charCodeAt(i))&0xffff;const[a,b]=AVATAR_COLORS[h%AVATAR_COLORS.length];return`linear-gradient(135deg,${a},${b})`}

export default function GroupModal({ onClose, onCreateGroup, allUsers = [] }) {
  const { user } = useAuth()
  const [step,      setStep]      = useState(1)
  const [selected,  setSelected]  = useState([])
  const [groupName, setGroupName] = useState('')
  const [search,    setSearch]    = useState('')
  const [groupIcon, setGroupIcon] = useState(null)
  const [loading,   setLoading]   = useState(false)
  const [error,     setError]     = useState('')

  const others   = (allUsers||[]).filter(u => u.username !== user?.username)
  const filtered = others.filter(u =>
    u.username?.toLowerCase().includes(search.toLowerCase()) ||
    (u.role||'').toLowerCase().includes(search.toLowerCase())
  )
  const toggle = (u) => setSelected(prev =>
    prev.find(s=>s.id===u.id) ? prev.filter(s=>s.id!==u.id) : [...prev, u]
  )

  const handleIconChange = (e) => {
    const file = e.target.files?.[0]; if (!file) return
    const reader = new FileReader()
    reader.onload = ev => setGroupIcon(ev.target.result)
    reader.readAsDataURL(file)
  }

  const handleCreate = async () => {
    if (!groupName.trim()) return
    setLoading(true); setError('')
    try {
      const res = await api.post('/chat/rooms', {
        name:            groupName.trim(),
        description:     '',                                      // ← no fake "5 members" description
        type:            'group',
        memberUsernames: selected.map(u => u.username),          // ← backend adds creator automatically
      })
      // Use real DB data from response — members is List<String> (usernames)
      onCreateGroup({ ...res.data, icon: groupIcon })
      onClose()
    } catch (err) {
      setError(err.message || 'Failed to create group.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="modal-overlay">
      <div className="modal-backdrop" onClick={onClose}/>
      <div className="modal-panel animate-modal-in" style={{maxWidth:440}}>

        {/* Header */}
        <div className="modal-header">
          {step===2 && (
            <button onClick={()=>setStep(1)} className="icon-btn w-8 h-8">
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7"/>
              </svg>
            </button>
          )}
          <div className="w-10 h-10 rounded-2xl flex items-center justify-center flex-shrink-0"
            style={{background:'linear-gradient(135deg,rgba(139,92,246,0.15),rgba(139,92,246,0.08))',border:'1px solid rgba(139,92,246,0.2)'}}>
            <svg className="w-5 h-5" style={{color:'#a78bfa'}} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z"/>
            </svg>
          </div>
          <div className="flex-1">
            <h2 className="font-extrabold text-base" style={{color:'var(--text-primary)'}}>
              {step===1 ? 'New Group' : 'Group Setup'}
            </h2>
            <p className="text-xs font-mono mt-0.5" style={{color:'var(--text-muted)'}}>
              {step===1 ? `${selected.length} member${selected.length!==1?'s':''} selected` : 'Name your group'}
            </p>
          </div>
          <div className="flex items-center gap-1.5 mr-2">
            {[1,2].map(s=>(
              <div key={s} className="rounded-full transition-all duration-300" style={{
                width: step===s?20:8, height:8,
                background: step===s?'linear-gradient(90deg,#ea580c,#f97316)':'var(--border-soft)',
                boxShadow: step===s?'0 0 8px rgba(249,115,22,0.5)':'none',
              }}/>
            ))}
          </div>
          <button onClick={onClose} className="icon-btn w-8 h-8">
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12"/>
            </svg>
          </button>
        </div>

        {/* ── STEP 1: Pick members ── */}
        {step===1 && (
          <>
            {selected.length>0 && (
              <div className="px-4 py-2.5 flex gap-2 flex-wrap"
                style={{borderBottom:'1px solid var(--border-subtle)',background:'var(--surface-02)'}}>
                {selected.map(u=>(
                  <div key={u.id} className="flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold animate-pop-in"
                    style={{background:'rgba(249,115,22,0.12)',border:'1px solid rgba(249,115,22,0.25)',color:'#fb923c'}}>
                    <span>{u.username}</span>
                    <button onClick={()=>toggle(u)} className="hover:text-white transition-colors ml-0.5">×</button>
                  </div>
                ))}
              </div>
            )}

            <div className="px-4 py-3" style={{borderBottom:'1px solid var(--border-subtle)'}}>
              <div className="flex items-center gap-2.5 px-3 py-2.5 rounded-2xl"
                style={{background:'var(--input-bg)',border:'1.5px solid var(--border-soft)'}}>
                <svg className="w-3.5 h-3.5" style={{color:'var(--text-muted)'}} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/>
                </svg>
                <input autoFocus value={search} onChange={e=>setSearch(e.target.value)}
                  className="flex-1 bg-transparent border-none outline-none text-sm font-medium"
                  style={{color:'var(--text-primary)'}} placeholder="Search members…"/>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto px-3 py-2" style={{maxHeight:280}}>
              {filtered.length===0 && (
                <p className="text-center py-8 text-sm" style={{color:'var(--text-muted)'}}>No users found</p>
              )}
              {filtered.map((u,i)=>{
                const isSel = selected.some(s=>s.id===u.id)
                return (
                  <button key={u.id} onClick={()=>toggle(u)}
                    className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-left transition-all duration-150 animate-fade-in"
                    style={{animationDelay:`${i*0.04}s`,background:isSel?'rgba(249,115,22,0.07)':'transparent',border:`1px solid ${isSel?'rgba(249,115,22,0.2)':'transparent'}`}}>
                    <div className="relative flex-shrink-0">
                      <div className="w-10 h-10 rounded-full flex items-center justify-center text-white font-bold"
                        style={{background:avatarGrad(u.username),fontSize:14,boxShadow:'0 2px 8px rgba(0,0,0,0.3)'}}>
                        {u.username[0].toUpperCase()}
                      </div>
                      <div className="online-dot"/>
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-bold truncate" style={{color:isSel?'#fb923c':'var(--text-primary)'}}>{u.username}</p>
                      <p className="text-xs" style={{color:'var(--text-muted)'}}>{u.role||'Member'}</p>
                    </div>
                    <div className="w-5 h-5 rounded-full flex items-center justify-center flex-shrink-0 transition-all duration-200"
                      style={{background:isSel?'linear-gradient(135deg,#ea580c,#f97316)':'transparent',border:`2px solid ${isSel?'#f97316':'var(--border-soft)'}`,boxShadow:isSel?'0 0 8px rgba(249,115,22,0.5)':'none'}}>
                      {isSel && <svg className="w-3 h-3 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7"/></svg>}
                    </div>
                  </button>
                )
              })}
            </div>

            <div className="modal-footer">
              <button onClick={onClose} className="btn-secondary flex-1">Cancel</button>
              <button onClick={()=>selected.length>0&&setStep(2)} disabled={selected.length===0}
                className="flex-1 py-3 rounded-2xl font-bold text-sm transition-all"
                style={{background:selected.length>0?'linear-gradient(135deg,#ea580c,#f97316)':'var(--bg-raised)',color:selected.length>0?'white':'var(--text-muted)',boxShadow:selected.length>0?'0 4px 16px rgba(249,115,22,0.4)':'none'}}>
                Next ({selected.length}) →
              </button>
            </div>
          </>
        )}

        {/* ── STEP 2: Name + icon ── */}
        {step===2 && (
          <>
            <div className="modal-body">
              <div className="flex flex-col items-center mb-6">
                <input type="file" accept="image/*" id="grp-icon" className="hidden" onChange={handleIconChange}/>
                <label htmlFor="grp-icon" className="cursor-pointer group/ic relative">
                  {groupIcon ? (
                    <img src={groupIcon} alt="" className="w-20 h-20 rounded-2xl object-cover"
                      style={{border:'3px solid rgba(139,92,246,0.4)',boxShadow:'0 0 24px rgba(139,92,246,0.25)'}}/>
                  ) : (
                    <div className="w-20 h-20 rounded-2xl flex flex-col items-center justify-center"
                      style={{background:'var(--bg-raised)',border:'2px dashed var(--border-soft)'}}>
                      <svg className="w-7 h-7 mb-1" style={{color:'var(--text-muted)'}} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z"/>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M15 13a3 3 0 11-6 0 3 3 0 016 0z"/>
                      </svg>
                      <span className="text-xs font-semibold" style={{color:'var(--text-muted)'}}>Add icon</span>
                    </div>
                  )}
                  <div className="absolute -bottom-1 -right-1 w-6 h-6 rounded-full flex items-center justify-center"
                    style={{background:'linear-gradient(135deg,#ea580c,#f97316)',boxShadow:'0 0 10px rgba(249,115,22,0.5)'}}>
                    <svg className="w-3 h-3 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4"/>
                    </svg>
                  </div>
                </label>
                <p className="text-xs mt-2" style={{color:'var(--text-muted)'}}>Optional group icon</p>
              </div>

              <div className="field-group">
                <label className="field-label">Group Name *</label>
                <input autoFocus type="text" value={groupName}
                  onChange={e=>setGroupName(e.target.value.slice(0,50))}
                  placeholder="e.g. Dev Team 🚀"
                  className="field-input"
                  onKeyDown={e=>e.key==='Enter'&&groupName.trim()&&handleCreate()}/>
                <p className="text-xs mt-1 text-right font-mono" style={{color:'var(--text-muted)'}}>{groupName.length}/50</p>
              </div>

              <div>
                <p className="field-label mb-3">Members ({selected.length+1})</p>
                <div className="space-y-1.5 max-h-36 overflow-y-auto">
                  <div className="flex items-center gap-3 px-3 py-2 rounded-xl"
                    style={{background:'rgba(249,115,22,0.08)',border:'1px solid rgba(249,115,22,0.15)'}}>
                    <div className="w-7 h-7 rounded-full flex items-center justify-center text-white text-xs font-bold flex-shrink-0"
                      style={{background:'linear-gradient(135deg,#ea580c,#f97316)'}}>
                      {(user?.username||'U')[0].toUpperCase()}
                    </div>
                    <span className="text-xs font-bold flex-1" style={{color:'#fb923c'}}>{user?.username} (You)</span>
                    <span className="pill-ember" style={{fontSize:9}}>Admin</span>
                  </div>
                  {selected.map(u=>(
                    <div key={u.id} className="flex items-center gap-3 px-3 py-2 rounded-xl"
                      style={{background:'var(--bg-raised)',border:'1px solid var(--border-subtle)'}}>
                      <div className="w-7 h-7 rounded-full flex items-center justify-center text-white text-xs font-bold flex-shrink-0"
                        style={{background:avatarGrad(u.username)}}>
                        {u.username[0].toUpperCase()}
                      </div>
                      <span className="text-xs font-medium flex-1 truncate" style={{color:'var(--text-primary)'}}>{u.username}</span>
                      <span className="text-xs" style={{color:'var(--text-muted)'}}>{u.role||'Member'}</span>
                    </div>
                  ))}
                </div>
              </div>

              {error && (
                <div className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl mt-3 text-xs font-semibold"
                  style={{background:'rgba(239,68,68,0.1)',border:'1px solid rgba(239,68,68,0.2)',color:'#f87171'}}>
                  {error}
                </div>
              )}
            </div>

            <div className="modal-footer">
              <button onClick={()=>setStep(1)} className="btn-secondary flex-1">Back</button>
              <button onClick={handleCreate} disabled={!groupName.trim() || loading}
                className="flex-1 py-3 rounded-2xl font-bold text-sm text-white transition-all"
                style={{background:groupName.trim()?'linear-gradient(135deg,#ea580c,#f97316)':'var(--bg-raised)',color:groupName.trim()?'white':'var(--text-muted)',boxShadow:groupName.trim()?'0 4px 16px rgba(249,115,22,0.4)':'none'}}>
                {loading ? 'Creating…' : '🚀 Create Group'}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  )
}