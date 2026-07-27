import { useState, useEffect } from 'react'
import { chatAPI } from '../services/api'
import { useAuth } from '../context/AuthContext'

const AVATAR_COLORS = [
  ['#f97316','#fb923c'], ['#8b5cf6','#a78bfa'], ['#38bdf8','#7dd3fc'],
  ['#10b981','#34d399'], ['#ec4899','#f472b6'], ['#f59e0b','#fbbf24'],
]
function avatarGrad(name = '') {
  let h = 0
  for (let i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) & 0xffff
  const [a, b] = AVATAR_COLORS[h % AVATAR_COLORS.length]
  return `linear-gradient(135deg, ${a}, ${b})`
}

export default function NewDMModal({ onClose, onStartDM, existingDMs }) {
  const { user } = useAuth()
  const [users, setUsers] = useState([])
  const [search, setSearch] = useState('')

  useEffect(() => {
    chatAPI.getAllUsers().then(res => {
      setUsers((res.data || []).filter(u => u.username !== user?.username))
    })
  }, [user])

  const filtered = users.filter(u =>
    u.username?.toLowerCase().includes(search.toLowerCase()) ||
    (u.role || '').toLowerCase().includes(search.toLowerCase())
  )

  return (
    // 🌟 FIX 1: Make wrapper fixed, stick to bottom on mobile (items-end), center on desktop (sm:items-center)
    <div className="fixed inset-0 z-[200] flex justify-center items-end sm:items-center p-0 sm:p-4">
      <div className="absolute inset-0 animate-fade-in" style={{ background: 'rgba(0,0,0,0.7)', backdropFilter: 'blur(8px)' }}
        onClick={onClose} />

      {/* 🌟 FIX 2: Added flex flex-col and max-h-[85vh] to constrain modal height to viewport */}
      <div className="relative w-full sm:max-w-sm flex flex-col rounded-t-3xl sm:rounded-2xl overflow-hidden animate-pop-in max-h-[85vh] sm:max-h-[80vh]"
        style={{ background: 'var(--bg-panel)', border: '1px solid var(--border-soft)', boxShadow: '0 32px 80px rgba(0,0,0,0.7), 0 0 0 1px rgba(255,255,255,0.04) inset' }}>

        <div className="flex justify-center pt-3 pb-1 sm:hidden flex-shrink-0">
          <div className="w-10 h-1 rounded-full" style={{ background: 'var(--border-soft)' }} />
        </div>

        <div className="px-5 py-4 flex items-start justify-between flex-shrink-0"
          style={{ borderBottom: '1px solid var(--border-subtle)' }}>
          <div>
            <h2 className="font-extrabold text-sm tracking-tight" style={{ color: 'var(--text-primary)' }}>New Direct Message</h2>
            <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>Choose someone to chat with</p>
          </div>
          <button onClick={onClose} className="icon-btn w-8 h-8">
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12"/>
            </svg>
          </button>
        </div>

        <div className="px-4 py-3 flex-shrink-0" style={{ borderBottom: '1px solid var(--border-subtle)' }}>
          <div className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl transition-all duration-200"
            style={{ background: 'var(--input-bg)', border: '1.5px solid var(--border-soft)' }}
            id="dm-search-wrap">
            <svg className="w-3.5 h-3.5 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}
              style={{ color: 'var(--text-muted)' }}>
              <circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/>
            </svg>
            <input autoFocus value={search} onChange={e => setSearch(e.target.value)}
              className="flex-1 bg-transparent border-none outline-none text-sm font-medium"
              style={{ color: 'var(--text-primary)' }}
              placeholder="Search by name or role…"
              onFocus={e => document.getElementById('dm-search-wrap').style.borderColor = 'rgba(249,115,22,0.5)'}
              onBlur={e => document.getElementById('dm-search-wrap').style.borderColor = 'var(--border-soft)'}
            />
            {search && (
              <button onClick={() => setSearch('')} className="icon-btn w-5 h-5 rounded-lg">
                <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12"/>
                </svg>
              </button>
            )}
          </div>
        </div>

        {/* 🌟 FIX 3: Replaced max-h-72 with flex-1 and min-h-0 so the list takes up remaining space and scrolls */}
        <div className="flex-1 overflow-y-auto min-h-0 px-3 py-2">
          {filtered.length === 0 ? (
            <div className="text-center py-8">
              <p className="text-sm font-medium" style={{ color: 'var(--text-secondary)' }}>No users found</p>
              <p className="text-xs mt-1" style={{ color: 'var(--text-muted)' }}>Try a different search</p>
            </div>
          ) : filtered.map((u, i) => {
            const alreadyDM = existingDMs.some(dm => dm.otherUser?.username === u.username)
            return (
              <button key={u.id} onClick={() => { onStartDM(u); onClose() }}
                className="w-full flex items-center gap-3 px-3 py-3 rounded-xl border border-transparent
                  transition-all duration-150 text-left group/dm animate-fade-in"
                style={{ animationDelay: `${i * 0.04}s` }}
                onMouseEnter={e => {
                  e.currentTarget.style.background = 'rgba(249,115,22,0.06)'
                  e.currentTarget.style.borderColor = 'rgba(249,115,22,0.2)'
                }}
                onMouseLeave={e => {
                  e.currentTarget.style.background = ''
                  e.currentTarget.style.borderColor = 'transparent'
                }}>
                <div className="relative flex-shrink-0">
                  <div className="w-10 h-10 rounded-full flex items-center justify-center text-white font-bold
                    transition-transform group-hover/dm:scale-105"
                    style={{ background: avatarGrad(u?.username || ''), boxShadow: '0 3px 10px rgba(0,0,0,0.4)', fontSize: 14 }}>
                    {u?.username?.charAt(0)?.toUpperCase() || '?'}
                  </div>
                  <div className="online-dot" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-bold truncate" style={{ color: 'var(--text-primary)' }}>{u.username}</p>
                  <p className="text-xs" style={{ color: 'var(--text-muted)' }}>{u.role || 'Member'}</p>
                </div>
                {alreadyDM && (
                  <span className="text-xs font-bold flex-shrink-0 pill-ember">existing</span>
                )}
                <svg className="w-4 h-4 flex-shrink-0 opacity-0 group-hover/dm:opacity-100 transition-opacity"
                  style={{ color: '#f97316' }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7"/>
                </svg>
              </button>
            )
          })}
        </div>

        <div className="h-safe-bottom sm:h-0 flex-shrink-0" style={{ height: 'env(safe-area-inset-bottom, 0px)' }} />
      </div>
    </div>
  )
}
