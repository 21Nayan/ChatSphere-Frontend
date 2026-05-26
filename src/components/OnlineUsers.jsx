import { useState } from 'react'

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

export default function OnlineUsers({ users = [], loading, onClose, onStartDM, currentUser }) {
  const others = users.filter(u => u.username !== currentUser?.username)

  return (
    <div className="w-72 xl:w-72 h-full flex flex-col transition-all duration-300"
      style={{ background: 'var(--bg-base)', borderLeft: '1px solid var(--border-subtle)' }}>

      {/* ── Header (Editorial Style) ── */}
      <div className="px-6 pt-8 pb-4 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-2 h-2 rounded-full animate-pulse"
            style={{ background: '#34d399', boxShadow: '0 0 8px #10b981' }} />
          <h3 className="text-[10px] font-black uppercase tracking-widest" style={{ color: 'var(--text-muted)' }}>Online Now</h3>
        </div>
        <span className="bg-emerald-500/10 text-emerald-500 px-2 py-0.5 rounded-full text-[10px] font-black">
          {others.length + 1}
        </span>
        <button onClick={onClose} className="xl:hidden p-1 text-slate-400">
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12"/>
          </svg>
        </button>
      </div>

      <div className="flex-1 overflow-y-auto px-4 py-2 space-y-2">
        {loading ? (
          [...Array(4)].map((_, i) => (
            <div key={i} className="skeleton h-14 rounded-2xl" style={{ animationDelay: `${i * 0.1}s` }} />
          ))
        ) : (
          <>
            {/* ── CURRENT USER (YOU) ── */}
            <div className="flex items-center gap-3 px-4 py-3 rounded-2xl border transition-all shadow-md"
              style={{ 
                background: 'var(--bg-panel)', 
                borderColor: 'var(--border-soft)' 
              }}>
              <div className="relative flex-shrink-0">
                <div className="w-10 h-10 rounded-full flex items-center justify-center text-white text-xs font-black shadow-sm"
                  style={{ 
                    background: avatarGrad(currentUser?.username || ''), 
                    boxShadow: '0 2px 8px rgba(0,0,0,0.2)' 
                  }}>
                  {/* Fixed: Use avatar/imageUrl if exists */}
                  {currentUser?.avatar || currentUser?.imageUrl ? (
                    <img src={currentUser.avatar || currentUser.imageUrl} className="w-full h-full rounded-full object-cover" alt="" />
                  ) : (
                    currentUser?.username?.[0]?.toUpperCase()
                  )}
                </div>
                <div className="online-dot" style={{ border: '2px solid var(--bg-panel)' }} />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-bold truncate" style={{ color: 'var(--text-primary)' }}>{currentUser?.displayName || currentUser?.username}</p>
                <p className="text-[10px] font-black uppercase tracking-widest" style={{ color: 'var(--text-muted)' }}>You · Active</p>
              </div>
            </div>

            {/* ── OTHERS ── */}
            <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 px-2 mt-6 mb-2">Team Artifacts</p>
            
            {others.map((u, i) => (
              <button key={u.id || u.username} onClick={() => onStartDM?.(u)}
                className="w-full flex items-center gap-3 px-4 py-3 rounded-2xl text-left
                  border border-transparent transition-all duration-150 group/u animate-fade-in hover:shadow-lg"
                style={{ 
                  animationDelay: `${i * 0.06}s`,
                  background: 'var(--bg-panel)' 
                }}
                onMouseEnter={e => {
                  e.currentTarget.style.background = 'var(--bg-raised)'
                  e.currentTarget.style.borderColor = 'var(--border-soft)'
                }}
                onMouseLeave={e => {
                  e.currentTarget.style.background = 'var(--bg-panel)'
                  e.currentTarget.style.borderColor = 'transparent'
                }}>
                
                <div className="relative flex-shrink-0">
                  <div className="w-10 h-10 rounded-full flex items-center justify-center text-white text-xs font-black
                    transition-transform group-hover/u:scale-105 shadow-sm"
                    style={{ 
                      background: avatarGrad(u.username), 
                    }}>
                    {/* Fixed visibility: check both image source keys */}
                    {u.avatar || u.imageUrl ? (
                      <img src={u.avatar || u.imageUrl} className="w-full h-full rounded-full object-cover" alt="" />
                    ) : (
                      u.username?.[0]?.toUpperCase()
                    )}
                  </div>
                  <div className="online-dot" style={{ border: '2px solid var(--bg-panel)' }} />
                </div>

                <div className="min-w-0 flex-1">
                  <p className="text-sm font-bold truncate" style={{ color: 'var(--text-primary)' }}>{u.displayName || u.username}</p>
                  <p className="text-[10px] font-medium uppercase text-slate-400" style={{ fontSize: 9 }}>{u.role || 'Member'}</p>
                </div>

                <div className="w-8 h-8 rounded-full flex items-center justify-center opacity-0 group-hover/u:opacity-100 transition-all bg-blue-500/10 text-blue-500">
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"/>
                  </svg>
                </div>
              </button>
            ))}
          </>
        )}
      </div>

      {/* Footer */}
      <div className="p-6 text-center border-t transition-colors duration-300" style={{ borderColor: 'var(--border-subtle)' }}>
        <p className="text-[10px] font-black uppercase tracking-widest text-slate-500">click to DM</p>
      </div>
    </div>
  )
}