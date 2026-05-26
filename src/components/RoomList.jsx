import { useState, useMemo } from 'react'
import { useAuth } from '../context/AuthContext'
import NewDMModal from './NewDMModal'
import AppLogo from './AppLogo'
import ThemeToggle from './ThemeToggle'

const BASE_URL = 'http://localhost:8081'; 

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

// ── Smart Avatar Component: Fixes images not loading ──
function SafeAvatar({ src, initials, isDM, username, className = "", isAi }) {
  const [hasError, setHasError] = useState(false);
  
  return (
    <div className={`w-10 h-10 flex items-center justify-center text-white text-[11px] font-black shadow-sm overflow-hidden flex-shrink-0 transition-all duration-300 ${isDM ? 'rounded-full' : 'rounded-xl'} ${className}`}
         style={{ background: isAi ? 'var(--accent-curator)' : (isDM ? avatarGrad(username || '') : 'var(--accent-curator)') }}>
      {src && !hasError && !isAi ? (
        <img 
          src={src} 
          className="w-full h-full object-cover brightness-100 opacity-100" 
          alt="" 
          onError={() => setHasError(true)} 
        />
      ) : isAi ? 'AI' : (
        <span className="animate-fade-in uppercase">{initials}</span>
      )}
    </div>
  );
}

export default function RoomList({ 
  rooms, activeRoom, activeType, onSelectRoom, loading, onClose, 
  dms = [], onStartDM, groups = [], onCreateGroup, contacts = [], 
  onOpenProfile, onOpenGroup, onOpenContact, onOpenDM, 
  pinnedChats = [], onPinChat, onUnpinChat, onOpenTheme 
}) {
  const { user, logout } = useAuth()
  const [activeTab, setActiveTab] = useState('chat')
  const [ctxMenu, setCtxMenu] = useState(null)

  // ── FIX: Robust URL Helper with slash-sanitization ──
  const getAvatarUrl = (path) => {
    if (!path) return null;
    if (path.startsWith('http')) return path;
    const cleanPath = path.startsWith('/') ? path : `/${path}`;
    return `${BASE_URL}${cleanPath}`;
  };

  // ── NEW: Dynamic AI Injection and Privacy Fix ──
  // This intercepts the DMs list and ensures the AI chat is completely private to this user
  const processedDms = useMemo(() => {
    const aiIdentifier = user ? `${user.id || user.username}_SphereAI` : 'Sphere AI';
    let hasAi = false;
    
    // Map through existing DMs to find and fix the AI object
    const updated = dms.map(dm => {
        const otherName = dm.otherUser?.username?.replace(/\s/g, '').toLowerCase() || '';
        if (otherName === 'sphereai' || dm.dmKey === 'Sphere AI' || dm.dmKey?.includes('SphereAI')) {
            hasAi = true;
            return {
                ...dm,
                dmKey: aiIdentifier, // Force the private key
                otherUser: {
                    ...dm.otherUser,
                    username: 'Sphere AI',
                    displayName: 'Sphere AI',
                    role: 'Your intelligent workspace assistant.',
                    isOnline: true
                }
            };
        }
        return dm;
    });

    // If the API didn't return the AI (new user), inject it at the top
    if (!hasAi && user) {
        updated.unshift({
            dmKey: aiIdentifier,
            lastMessage: 'Start a curated conversation 👋',
            otherUser: {
                username: 'Sphere AI',
                displayName: 'Sphere AI',
                role: 'Your intelligent workspace assistant.',
                isOnline: true
            }
        });
    }
    return updated;
  }, [dms, user]);

  // ── Build pinned items logic ──
  const pinnedItems = pinnedChats.map(key => {
    if (key.startsWith('room_')) {
      const roomId = Number(key.replace('room_', ''))
      const g = groups.find(g => g.id === roomId)
      return g ? { ...g, chatKey: key, itemType: 'group' } : null
    } else {
      const dm = processedDms.find(d => d.dmKey === key)
      return dm ? { ...dm, chatKey: key, itemType: 'dm' } : null
    }
  }).filter(Boolean)

  const openCtx = (e, chatKey, type, item) => {
    e.preventDefault()
    setCtxMenu({ x: e.clientX, y: e.clientY, chatKey, type, item })
  }
  const closeCtx = () => setCtxMenu(null)
  const isPinned = (key) => pinnedChats.includes(key)

  const SectionTitle = ({ children }) => (
    <span className="text-[10px] font-black uppercase tracking-widest mb-3 ml-2" style={{ color: 'var(--text-muted)' }}>
      {children}
    </span>
  );

  return (
    <>
      <div className="w-72 md:w-72 h-full flex flex-col sidebar border-r transition-all duration-300" 
           style={{ background: 'var(--bg-base)', borderColor: 'var(--border-subtle)' }}>

        {/* ── Brand header ── */}
        <div className="px-5 pt-8 pb-4 flex-shrink-0">
          <div className="flex items-center gap-3 mb-8 relative">
            <div className="w-10 h-10 rounded-xl flex items-center justify-center text-white shadow-lg transition-transform hover:scale-110 active:scale-95 cursor-pointer"
              style={{ background: 'var(--accent-curator)', boxShadow: 'var(--shadow-own)' }}>
                 <svg width="22" height="22" viewBox="0 0 24 24" fill="white">
                    <path d="M12 2L14.85 9.15L22 12L14.85 14.85L12 22L9.15 14.85L2 12L9.15 9.15L12 2Z" />
                 </svg>
            </div>
            <div className="flex-1 min-w-0">
               <h1 className="text-sm font-black tracking-tight" style={{ color: 'var(--text-primary)' }}>ChatSphere</h1>
            </div>
            <div className="flex items-center gap-1">
              <ThemeToggle />
              <button onClick={onClose} className="md:hidden icon-btn w-8 h-8" style={{ color: 'var(--text-muted)' }}>
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}><path d="M6 18L18 6M6 6l12 12"/></svg>
              </button>
            </div>
          </div>

          <button onClick={() => onOpenDM?.()} 
            className="w-full mb-8 py-3.5 text-white rounded-2xl font-black text-xs uppercase tracking-widest flex items-center justify-center gap-2 transition-all hover:shadow-[0_8px_30px_rgb(59,130,246,0.3)] hover:brightness-110 active:scale-[0.97]"
            style={{ background: 'var(--accent-curator)', boxShadow: 'var(--shadow-own)' }}>
            <span className="text-lg">+</span> NEW MESSAGE
          </button>

          {/* ── Link Bar with Icons ── */}
          <div className="flex items-center gap-6 px-2 mb-4 border-b" style={{ borderColor: 'var(--border-subtle)' }}>
            {[
              { 
                key: 'chat', 
                label: 'Inbox', 
                icon: <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}><path d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0a2 2 0 01-2 2H6a2 2 0 01-2-2m16 0l-8 4-8-4" strokeLinecap="round" strokeLinejoin="round"/></svg> 
              },
              { 
                key: 'contacts', 
                label: 'Contacts', 
                icon: <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}><path d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" strokeLinecap="round" strokeLinejoin="round"/></svg> 
              },
            ].map(t => (
              <button key={t.key} onClick={() => setActiveTab(t.key)}
                className={`pb-3 text-xs font-black uppercase tracking-widest transition-all relative flex items-center gap-2 ${activeTab === t.key ? '' : 'hover:opacity-100 opacity-40'}`}
                style={{ color: activeTab === t.key ? 'var(--accent-curator)' : 'var(--text-muted)' }}>
                {t.icon}
                <span>{t.label}</span>
                {activeTab === t.key && (
                  <div className="absolute bottom-0 left-0 right-0 h-0.5 rounded-full animate-pop-in" style={{ background: 'var(--accent-curator)' }} />
                )}
              </button>
            ))}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-4 pb-4">
          {activeTab === 'chat' && (
            <div className="space-y-6 pt-2">
              {pinnedItems.length > 0 && (
                <div>
                  <SectionTitle>PINNED ARTIFACTS</SectionTitle>
                  <div className="space-y-1">
                    {pinnedItems.map(item => {
                      const isActive = item.itemType === 'dm' ? (activeType === 'dm' && activeRoom?.dmKey === item.dmKey) : (activeType === 'group' && activeRoom?.id === item.id);
                      const isDM = item.itemType === 'dm';
                      const isAi = isDM && item.otherUser?.username?.replace(/\s/g, '').toLowerCase() === 'sphereai';
                      
                      return (
                        <button key={item.chatKey} onClick={() => onSelectRoom(item, item.itemType)} onContextMenu={e => openCtx(e, item.chatKey, item.itemType, item)}
                          className={`w-full text-left flex items-center gap-3 px-3 py-2.5 transition-all rounded-2xl border group hover:bg-[var(--bg-hover)] hover:border-[var(--border-soft)] hover:scale-[1.02] active:scale-100 hover:shadow-xl ${isActive ? 'shadow-xl' : 'border-transparent'}`}
                          style={isActive ? { background: 'var(--bg-panel)', borderColor: 'var(--border-soft)' } : {}}>
                          <SafeAvatar 
                            src={getAvatarUrl(isDM ? (item.otherUser?.avatar || item.otherUser?.imageUrl) : (item.imageUrl || item.avatar))}
                            initials={(isDM ? (item.otherUser?.displayName || item.otherUser?.username) : item.name)?.[0]?.toUpperCase()}
                            username={isDM ? item.otherUser?.username : item.name}
                            isDM={isDM}
                            isAi={isAi}
                            className="group-hover:scale-110"
                          />
                          <div className="min-w-0 flex-1">
                            <p className="text-sm font-bold truncate flex items-center" style={{ color: 'var(--text-primary)' }}>
                              {isDM ? (item.otherUser?.displayName || item.otherUser?.username) : item.name}
                              {isAi && <span className="ml-2 px-1.5 py-[1px] rounded bg-blue-500/20 text-blue-500 text-[8px] uppercase tracking-widest font-black">BOT</span>}
                            </p>
                            <p className="text-[10px] truncate uppercase font-bold text-slate-500">Pinned Asset</p>
                          </div>
                          <span className="text-[11px] opacity-50 group-hover:opacity-100 transition-opacity">📌</span>
                        </button>
                      )
                    })}
                  </div>
                </div>
              )}

              <div>
                <SectionTitle>RECENT CHATS</SectionTitle>
                <div className="space-y-1">
                  {/* USE PROCESSED DMS HERE */}
                  {processedDms.map(dm => {
                    const isActive = activeType === 'dm' && activeRoom?.dmKey === dm.dmKey;
                    const pinned = isPinned(dm.dmKey);
                    const isAi = dm.otherUser?.username?.replace(/\s/g, '').toLowerCase() === 'sphereai';
                    
                    return (
                        <button key={dm.dmKey} onClick={() => onSelectRoom(dm, 'dm')} onContextMenu={e => openCtx(e, dm.dmKey, 'dm', dm)}
                          className={`w-full text-left flex items-center gap-3 px-3 py-2.5 rounded-2xl border transition-all group hover:bg-[var(--bg-hover)] hover:border-[var(--border-soft)] hover:scale-[1.02] active:scale-100 hover:shadow-xl ${isActive ? 'shadow-xl' : 'border-transparent'}`}
                          style={isActive ? { background: 'var(--bg-panel)', borderColor: 'var(--border-soft)' } : {}}>
                          <div className="relative">
                            <SafeAvatar 
                              src={getAvatarUrl(dm.otherUser?.avatar || dm.otherUser?.imageUrl)}
                              initials={(dm.otherUser?.displayName || dm.otherUser?.username)?.[0].toUpperCase()}
                              username={dm.otherUser?.username}
                              isDM={true}
                              isAi={isAi}
                              className="group-hover:scale-110"
                            />
                            {dm.otherUser?.isOnline && !isAi && <div className="absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full border-2" style={{ background: '#10b981', borderColor: 'var(--bg-panel)' }} />}
                            {isAi && <div className="absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full border-2 animate-pulse" style={{ background: '#3b82f6', borderColor: 'var(--bg-panel)' }} />}
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="text-sm font-bold truncate flex items-center" style={{ color: 'var(--text-primary)' }}>
                                {dm.otherUser?.displayName || dm.otherUser?.username}
                                {isAi && <span className="ml-2 px-1.5 py-[1px] rounded bg-blue-500/20 text-blue-500 text-[8px] uppercase tracking-widest font-black">BOT</span>}
                            </p>
                            <p className="text-[10px] truncate font-medium text-slate-500">{dm.lastMessage || 'Start Chat'}</p>
                          </div>
                          {pinned && <span className="text-[11px]" style={{ color: 'var(--text-muted)' }}>📌</span>}
                        </button>
                    )
                  })}
                </div>
              </div>

              {groups?.length > 0 && (
                <div>
                  <SectionTitle>WORKSPACES</SectionTitle>
                  <div className="space-y-1">
                    {groups.map(group => {
                      const isActive  = activeType === 'group' && activeRoom?.id === group.id;
                      const chatKey   = `room_${group.id}`;
                      const pinned    = isPinned(chatKey);
                      return (
                          <button key={group.id} onClick={() => onSelectRoom(group, 'group')} onContextMenu={e => openCtx(e, chatKey, 'group', group)}
                            className={`w-full text-left flex items-center gap-3 px-3 py-2.5 rounded-2xl border transition-all group hover:bg-[var(--bg-hover)] hover:border-[var(--border-soft)] hover:scale-[1.02] active:scale-100 hover:shadow-xl ${isActive ? 'shadow-xl' : 'border-transparent'}`}
                            style={isActive ? { background: 'var(--bg-panel)', borderColor: 'var(--border-soft)' } : {}}>
                            <SafeAvatar 
                              src={getAvatarUrl(group.imageUrl || group.avatar)}
                              initials={group.name?.[0].toUpperCase()}
                              username={group.name}
                              isDM={false}
                              className="group-hover:scale-110"
                            />
                            <div className="min-w-0 flex-1">
                              <p className="text-sm font-bold truncate" style={{ color: 'var(--text-primary)' }}>{group.name}</p>
                              <p className="text-[10px] uppercase font-bold text-slate-500">{(Array.isArray(group.members) ? group.members.length : (group.memberCount || 0))} Members</p>
                            </div>
                            {pinned && <span className="text-[11px]" style={{ color: 'var(--text-muted)' }}>📌</span>}
                          </button>
                      )
                    })}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Contacts Tab */}
          {activeTab === 'contacts' && (
            <div className="pt-2 space-y-3">
              <button onClick={() => onOpenContact?.()}
                className="w-full flex items-center justify-center gap-2.5 px-3 py-3 rounded-xl font-black text-xs uppercase tracking-widest transition-all text-white active:scale-95 shadow-xl hover:brightness-110"
                style={{ background: 'var(--accent-curator)', boxShadow: 'var(--shadow-own)' }}>
                <span className="text-lg">+</span> ADD CONTACT
              </button>
              <div className="space-y-1">
                {contacts.map((c) => (
                  <div key={c.id} className="flex items-center gap-3 px-4 py-3 rounded-2xl border transition-all hover:bg-[var(--bg-hover)] hover:border-[var(--border-soft)]"
                    style={{ background: 'var(--bg-panel)', borderColor: 'var(--border-subtle)' }}>
                    <div className="w-10 h-10 rounded-full flex items-center justify-center text-white text-[11px] font-black flex-shrink-0 shadow-sm transition-all duration-300"
                      style={{ background: avatarGrad(c.name) }}>
                      {(c.name || '?')[0].toUpperCase()}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-[13px] font-bold truncate" style={{ color: 'var(--text-primary)' }}>{c.name}</p>
                      <p className="text-[10px] font-black uppercase tracking-widest" style={{ color: 'var(--accent-curator)' }}>{(c.role || 'MEMBER')}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* User Footer */}
        <div className="p-4 border-t transition-all duration-300" style={{ background: 'var(--bg-panel)', borderTopColor: 'var(--border-subtle)' }}>
          <div onClick={onOpenProfile} 
               className="rounded-[24px] p-3 flex items-center gap-3 transition-all cursor-pointer border border-transparent hover:bg-[var(--bg-hover)] hover:border-[var(--border-soft)] hover:shadow-2xl hover:-translate-y-1 group/footer" 
               style={{ background: 'var(--bg-elevated)' }}>
             <div className="relative flex-shrink-0 transition-transform group-hover/footer:scale-105">
                <SafeAvatar 
                   src={getAvatarUrl(user?.avatar || user?.imageUrl)}
                   initials={(user?.displayName || user?.username || 'U')[0].toUpperCase()}
                   username={user?.username}
                   isDM={false}
                />
                <div className="absolute -top-1 -right-1 w-3 h-3 rounded-full border-2" style={{ background: '#10b981', borderColor: 'var(--bg-elevated)' }} />
             </div>
             <div className="flex-1 min-w-0">
                <p className="text-sm font-black truncate leading-none" style={{ color: 'var(--text-primary)' }}>{user?.displayName || user?.username}</p>
             </div>
             <button onClick={(e) => { e.stopPropagation(); logout(); }} className="p-2 transition-colors hover:text-rose-500 opacity-0 group-hover/footer:opacity-100">
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}><path d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"/></svg>
             </button>
          </div>
        </div>
      </div>

      {/* Pinned Context Menu */}
      {ctxMenu && (
        <>
          <div className="fixed inset-0 z-40" onClick={closeCtx}/>
          <div className="fixed z-50 rounded-2xl overflow-hidden border shadow-2xl min-w-[160px] animate-pop-in transition-all duration-300"
            style={{ left: Math.min(ctxMenu.x, window.innerWidth - 170), top: ctxMenu.y, background: 'var(--bg-panel)', borderColor: 'var(--border-subtle)' }}>
            <button onClick={() => { isPinned(ctxMenu.chatKey) ? onUnpinChat?.(ctxMenu.chatKey) : onPinChat?.(ctxMenu.chatKey, ctxMenu.type); closeCtx() }}
              className="w-full flex items-center gap-3 px-4 py-3 text-left transition-all hover:bg-[var(--bg-hover)] text-[11px] font-black uppercase tracking-widest"
              style={{ color: 'var(--text-primary)' }}>
              <span>📌</span> {isPinned(ctxMenu.chatKey) ? 'Unpin Asset' : 'Pin Artifact'}
            </button>
          </div>
        </>
      )}
    </>
  )
}