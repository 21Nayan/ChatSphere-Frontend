import { useEffect, useRef, useState } from 'react'
import MessageInput, { MessageItem, ReplyBanner, LastSeenText } from './Chat'
import { chatAPI, getDMKey } from '../services/api'
import wsService from '../services/websocket'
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

function DateSeparator({ date }) {
  const label = (() => {
    const d = new Date(date), now = new Date()
    const diff = Math.floor((now - d) / 86400000)
    if (diff === 0) return 'Today'
    if (diff === 1) return 'Yesterday'
    return d.toLocaleDateString([], { weekday: 'long', month: 'short', day: 'numeric' })
  })()
  return <div className="date-separator"><span>{label}</span></div>
}

function formatLastSeen(ts) {
  if (!ts) return ''
  const d    = new Date(ts)
  const now  = new Date()
  const diff = Math.floor((now - d) / 60000)  // minutes
  if (diff < 1)   return 'just now'
  if (diff < 60)  return `${diff}m ago`
  const hrs = Math.floor(diff / 60)
  if (hrs < 24)   return `today at ${d.toLocaleTimeString([], { hour:'2-digit', minute:'2-digit' })}`
  if (hrs < 48)   return `yesterday at ${d.toLocaleTimeString([], { hour:'2-digit', minute:'2-digit' })}`
  return d.toLocaleDateString([], { month: 'short', day: 'numeric' })
}

export default function ChatWindow({
  room, activeType, wsConnected,
  onMenuClick, onUsersClick, onGroupInfoClick,
  rooms = [], dms = [], contacts = [], onDMSent
}) {
  const { user } = useAuth()
  const [messages,      setMessages]      = useState([])
  const [loading,       setLoading]       = useState(false)
  const [error,         setError]         = useState(null)
  const [typingUsers,   setTypingUsers]   = useState([])   
  const [replyTo,       setReplyTo]       = useState(null)
  const [pinnedMessage, setPinnedMessage] = useState(null)
  const [headerHovered, setHeaderHovered] = useState(false)
  
  // ── NEW: AI Thinking State ──
  const [isAiThinking, setIsAiThinking] = useState(false);

  const bottomRef          = useRef(null)
  const subscribedRoomRef  = useRef(null)
  const typingTimers       = useRef({})    
  const isTypingRef        = useRef(false) 
  const typingDebounce      = useRef(null)

  // ── Load pinned message when room changes ─────────────────
  useEffect(() => {
    if (!room) return
    setPinnedMessage(null)
    if (activeType === 'dm') {
      chatAPI.getPinnedDM(room.dmKey)
        .then(res => setPinnedMessage(res.data?.id ? res.data : null))
        .catch(() => {})
    } else if (activeType === 'group') {
      chatAPI.getPinnedRoom(room.id)
        .then(res => setPinnedMessage(res.data?.id ? res.data : null))
        .catch(() => {})
    }
  }, [room, activeType])

  // ── Load messages when room changes ──────────────────────
  useEffect(() => {
    if (!room) return
    setMessages([]); setLoading(true); setError(null)

    const request = activeType === 'dm'
      ? chatAPI.getDMMessages(room.dmKey)
      : chatAPI.getMessages(room.id)

    request
      .then(res => setMessages(Array.isArray(res.data) ? res.data : res.data?.content || []))
      .catch(() => setError('Failed to load messages.'))
      .finally(() => setLoading(false))
  }, [room, activeType])

  // ── WebSocket subscribe ───────────────────────────────────
  useEffect(() => {
    if (!room || !wsConnected) return
    const topic = activeType === 'dm'
      ? `/topic/dm.${room.dmKey}`
      : `/topic/room.${room.id}`

    if (subscribedRoomRef.current) wsService.unsubscribe(subscribedRoomRef.current)

    wsService.subscribe(topic, msg => {
      // ── SAFE AI Sync: Stop thinking when reply arrives (ignoring spaces) ──
      if (msg.sender && msg.sender.replace(/\s/g, '') === "SphereAI") {
        setIsAiThinking(false);
      }

      setMessages(prev => {
        if (msg.id && prev.some(m => m.id === msg.id)) return prev
        return [...prev, msg]
      })
    })

    const typingTopic = activeType === 'dm'
      ? `/topic/typing.dm.${room.dmKey}`
      : `/topic/typing.${room.id}`

    wsService.subscribe(typingTopic, data => {
      const who = data.username
      if (!who || who === user?.username) return 

      if (data.typing) {
        setTypingUsers(prev => prev.includes(who) ? prev : [...prev, who])
        clearTimeout(typingTimers.current[who])
        typingTimers.current[who] = setTimeout(() => {
          setTypingUsers(prev => prev.filter(u => u !== who))
          delete typingTimers.current[who]
        }, 3500)
      } else {
        clearTimeout(typingTimers.current[who])
        delete typingTimers.current[who]
        setTypingUsers(prev => prev.filter(u => u !== who))
      }
    })

    const pinTopic = topic + '.pin'
    wsService.subscribe(pinTopic, data => {
      if (data.unpinned) setPinnedMessage(null)
      else setPinnedMessage(data)
    })

    setTypingUsers([])
    setIsAiThinking(false); // Reset AI state on room switch
    Object.values(typingTimers.current).forEach(clearTimeout)
    typingTimers.current = {}

    subscribedRoomRef.current = topic
    return () => {
      wsService.unsubscribe(topic)
      wsService.unsubscribe(typingTopic)
      wsService.unsubscribe(pinTopic)
    }
  }, [room, wsConnected, activeType, user])

  // ── Auto scroll to bottom ─────────────────────────────────
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, isAiThinking]) // Added isAiThinking to triggers

  // ── Send message ──────────────────────────────────────────
  const handleSend = async (content, attachment = null) => {
    if (!room) return
    const hasText = content && content.trim().length > 0
    const hasFile = attachment && attachment.url
    if (!hasText && !hasFile) return

    // ── SAFE AI Sync: Check dmKey instead of exact username match ──
    const isAiChat = activeType === 'dm' && room?.dmKey && room.dmKey.includes('SphereAI');
    if (isAiChat) {
        setIsAiThinking(true);
    }

    const body = {
      content:  hasText ? content.trim() : null,
      fileUrl:  attachment?.url      || null,
      fileName: attachment?.name     || null,
      fileType: attachment?.type     || null,
      fileSize: attachment?.size     || null,
    }

    if (activeType === 'dm') {
      chatAPI.sendDMMessage(room.dmKey, body)
        .then(res => {
          setMessages(prev => {
            if (res.data?.id && prev.some(m => m.id === res.data.id)) return prev
            return [...prev, res.data]
          })
          onDMSent?.()
        })
        .catch(() => setIsAiThinking(false)) // Stop loading on error
    } else {
      chatAPI.sendMessage(room.id, body)
        .then(res => {
          setMessages(prev => {
            if (res.data?.id && prev.some(m => m.id === res.data.id)) return prev
            return [...prev, res.data]
          })
        })
        .catch(console.error)
    }

    setReplyTo(null)
  }

  // ── Delete message ────────────────────────────────────────
  const handleDelete = async (msgId, scope) => {
    try {
      let updatedMsg
      if (activeType === 'dm') {
        const res = await chatAPI.deleteDMMessage(msgId, scope)
        updatedMsg = res.data
      } else {
        const res = await chatAPI.deleteRoomMessage(msgId, scope)
        updatedMsg = res.data
      }

      setMessages(prev => prev.map(m => {
        if (m.id !== msgId) return m
        if (scope === 'everyone') {
          return { ...m, deletedEveryone: true, content: null }
        } else {
          return { ...m, deletedForMe: true }
        }
      }))
    } catch (e) {
      console.error('Delete failed:', e)
    }
  }

  // ── Pin message ───────────────────────────────────────────
  const handlePin = async (msg) => {
    try {
      if (activeType === 'dm') {
        const res = await chatAPI.pinDMMessage(msg.id)
        setPinnedMessage(res.data)
      } else {
        const res = await chatAPI.pinRoomMessage(room.id, msg.id)
        setPinnedMessage(res.data)
      }
    } catch (e) { console.error('Pin failed:', e) }
  }

  const handleUnpin = async () => {
    try {
      if (activeType === 'dm') await chatAPI.unpinDMMessage(room.dmKey)
      else await chatAPI.unpinRoomMessage(room.id)
      setPinnedMessage(null)
    } catch (e) { console.error('Unpin failed:', e) }
  }

  const handleReply = (msg) => setReplyTo(msg)

  // ── Typing indicator ──────────────────────────────────────
  const sendTyping = (typing) => {
    if (!room || !wsConnected) return
    const payload = activeType === 'dm'
      ? { dmKey: room.dmKey, typing }
      : { roomId: room.id,   typing }
    wsService.sendMessage('/app/chat.typing', payload)
  }

  const handleTyping = () => {
    if (!isTypingRef.current) {
      isTypingRef.current = true
      sendTyping(true)
    }
    clearTimeout(typingDebounce.current)
    typingDebounce.current = setTimeout(() => {
      isTypingRef.current = false
      sendTyping(false)
    }, 2500)
  }

  // ── Forward ───────────────────────────────────────────────
  const handleForward = (msg, target) => {
    const body = { content: msg.content, fileUrl: msg.fileUrl, fileName: msg.fileName, fileType: msg.fileType, fileSize: msg.fileSize }
    if (target.type === 'dm') {
      chatAPI.sendDMMessage(target.dmKey, body).catch(console.error)
    } else {
      chatAPI.sendMessage(target.id, body).catch(console.error)
    }
  }

  // ── Group messages by date ────────────────────────────────
  const grouped = messages.reduce((g, msg) => {
    const date = new Date(msg.timestamp || msg.createdAt).toDateString()
    if (!g.length || g[g.length - 1].date !== date)
      g.push({ date, messages: [msg] })
    else
      g[g.length - 1].messages.push(msg)
    return g
  }, [])

  // ── Empty state (no room selected) ───────────────────────
if (!room) return (
  <div className="flex-1 flex flex-col min-h-0 transition-all duration-300" style={{ background: 'var(--bg-base)' }}>
    <div className="chat-header px-4 py-3.5 flex items-center gap-3 flex-shrink-0" style={{ background: 'var(--header-bg)', borderBottom: '1px solid var(--border-subtle)' }}>
      <button onClick={onMenuClick} className="md:hidden icon-btn w-9 h-9">
        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16"/>
        </svg>
      </button>
      
      <div className="w-10 h-10 rounded-lg flex items-center justify-center relative overflow-hidden group shadow-lg"
        style={{ 
          background: 'var(--accent-curator)',
          boxShadow: 'var(--shadow-own)' 
        }}>
        <svg width="22" height="22" viewBox="0 0 24 24" fill="white">
           <path d="M12 2L14.85 9.15L22 12L14.85 14.85L12 22L9.15 14.85L2 12L9.15 9.15L12 2Z" />
        </svg>
      </div>
      
      <div>
        <h1 className="text-sm font-bold leading-none" style={{ color: 'var(--text-primary)' }}>ChatSphere</h1>
      </div>
    </div>

    <div className="flex-1 flex items-center justify-center chat-bg p-8">
      <div className="text-center animate-fade-up">
        <div className="w-24 h-24 rounded-3xl flex items-center justify-center mx-auto mb-6 relative group border shadow-xl"
             style={{ background: 'var(--bg-panel)', borderColor: 'var(--border-subtle)' }}>
          <div className="absolute inset-0 rounded-3xl bg-blue-500/5 blur-2xl opacity-0 group-hover:opacity-100 transition-opacity duration-700" />
          <svg width="48" height="48" viewBox="0 0 24 24" style={{ color: 'var(--accent-curator)' }} className="animate-float">
             <path fill="currentColor" d="M12 2L14.85 9.15L22 12L14.85 14.85L12 22L9.15 14.85L2 12L9.15 9.15L12 2Z" />
          </svg>
        </div>
        <h3 className="font-extrabold text-2xl mb-2 tracking-tight" style={{ color: 'var(--text-primary)' }}>Welcome to ChatSphere</h3>
        <p className="text-sm max-w-[280px] mx-auto leading-relaxed font-medium" style={{ color: 'var(--text-secondary)' }}>
          Choose a contact or join a group to begin your professional workspace experience.
        </p>
      </div>
    </div>
  </div>
)

  const isDM      = activeType === 'dm'
  const otherUser = isDM ? room.otherUser : null

  const memberCount = Array.isArray(room.members)
    ? room.members.length
    : (room.memberCount || 0)

  return (
    <div className="flex-1 flex flex-col min-h-0 transition-all duration-300" style={{ background: 'var(--bg-base)' }}>

      <div className="flex-1 flex flex-col min-h-0 m-4 rounded-[32px] overflow-hidden border shadow-2xl transition-all duration-500"
           style={{ background: 'var(--bg-panel)', borderColor: 'var(--border-subtle)' }}>

        {/* ── Header ────────────────────────────────────────── */}
        <div className="chat-header px-6 py-4 flex items-center gap-3 flex-shrink-0" style={{ background: 'var(--header-bg)', borderBottom: '1px solid var(--border-subtle)' }}>

          <button onClick={onMenuClick} className="md:hidden icon-btn w-9 h-9 -ml-1 flex-shrink-0">
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16"/>
            </svg>
          </button>

          <div
            className="flex items-center gap-4 flex-1 min-w-0"
            style={{ cursor: !isDM ? 'pointer' : 'default', transition: 'all 0.2s ease' }}
            onClick={() => !isDM && onGroupInfoClick?.()}
            onMouseEnter={() => !isDM && setHeaderHovered(true)}
            onMouseLeave={() => setHeaderHovered(false)}
          >
            <div className="relative flex-shrink-0">
              <div 
                className={`w-11 h-11 flex items-center justify-center text-white text-sm font-bold shadow-md overflow-hidden transition-all duration-300 ${isDM ? 'rounded-full' : 'rounded-2xl'}`}
                style={{ 
                  background: (isDM ? avatarGrad(otherUser?.username || '') : (room.imageUrl ? 'var(--bg-elevated)' : 'var(--accent-curator)')),
                  transform: headerHovered ? 'scale(1.05)' : 'scale(1)'
                }}
              >
                {isDM ? (
                  otherUser?.imageUrl ? (
                    <img src={otherUser.imageUrl.startsWith('http') ? otherUser.imageUrl : `http://localhost:8081${otherUser.imageUrl}`} className="w-full h-full object-cover" alt="" />
                  ) : (otherUser?.username?.[0]?.toUpperCase())
                ) : (
                  room.imageUrl ? (
                    <img src={room.imageUrl.startsWith('http') ? room.imageUrl : `http://localhost:8081${room.imageUrl}`} className="w-full h-full object-cover" alt="" />
                  ) : (
                    <span className="text-xl">{(room.name ? room.name[0] : '#').toUpperCase()}</span>
                  )
                )}
              </div>
              {isDM && <div className="online-dot" style={{ border: '3px solid var(--bg-panel)', width: 12, height: 12 }} />}
            </div>

            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5">
                <h2 className="font-extrabold text-base truncate leading-tight" style={{ color: 'var(--text-primary)' }}>
                  {isDM ? (otherUser?.displayName || otherUser?.username) : room.name}
                </h2>
                {!isDM && (
                  <svg style={{ width: 14, height: 14, color: 'var(--accent-curator)', opacity: headerHovered ? 0.8 : 0, transition: 'all 0.2s ease' }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7"/>
                  </svg>
                )}
              </div>
              <p className="truncate hidden sm:block font-medium" style={{ fontSize: 12, color: typingUsers.length > 0 ? 'var(--accent-curator)' : 'var(--text-muted)' }}>
                {typingUsers.length > 0 ? (isDM ? 'typing…' : `${typingUsers[0]} is typing…`) : (isDM ? <LastSeenText isOnline={otherUser?.isOnline} lastSeen={otherUser?.lastSeen} hidden={otherUser?.lastSeenPrivacy === 'nobody'} /> : `${memberCount} active members`)}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 flex-shrink-0">
            <div className={`hidden sm:flex items-center gap-1.5 pill px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${wsConnected ? 'bg-emerald-500/10 text-emerald-500 border border-emerald-500/20' : 'bg-rose-500/10 text-rose-500 border border-rose-500/20'}`}>
              <div className={`w-1.5 h-1.5 rounded-full ${wsConnected ? 'bg-emerald-500 animate-pulse' : 'bg-rose-500'}`} />
              {wsConnected ? 'Live' : 'Offline'}
            </div>
            {activeType === 'group' && (
              <button onClick={onGroupInfoClick} className="icon-btn w-10 h-10 rounded-xl" style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border-subtle)' }} title="Group info">
                <svg style={{ width:20, height:20 }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>
              </button>
            )}
          </div>
        </div>

        {/* ── Messages Area ── */}
        <div className="flex-1 overflow-y-auto px-6 py-6 min-h-0 chat-bg">
          {isDM && messages.length === 0 && !loading && (
            <div className="flex flex-col items-center py-14 text-center animate-fade-in">
              <div className="w-20 h-20 rounded-full flex items-center justify-center text-white text-2xl font-extrabold mb-4 shadow-xl" style={{ background: avatarGrad(otherUser?.username || '') }}>{otherUser?.username?.[0]?.toUpperCase()}</div>
              <h3 className="font-extrabold text-xl" style={{ color: 'var(--text-primary)' }}>{otherUser?.displayName || otherUser?.username}</h3>
              <p className="text-xs font-bold uppercase tracking-widest mt-1 mb-6" style={{ color: 'var(--text-muted)' }}>{otherUser?.role || 'Team Member'}</p>
              <div className="px-6 py-3 rounded-full text-sm font-semibold border" style={{ background: 'var(--bg-elevated)', borderColor: 'var(--border-subtle)', color: 'var(--text-secondary)' }}>Start a curated conversation 👋</div>
            </div>
          )}

          {loading && (
            <div className="space-y-6 py-4">
              {[...Array(4)].map((_, i) => (
                <div key={i} className={`flex items-end gap-3 ${i % 2 === 1 ? 'flex-row-reverse' : ''}`}>
                  <div className="w-9 h-9 rounded-full bg-slate-800/20 flex-shrink-0 animate-pulse" />
                  <div className="space-y-2">
                    <div className="h-10 rounded-2xl bg-slate-800/10 animate-pulse" style={{ width: '200px' }} />
                  </div>
                </div>
              ))}
            </div>
          )}

          {grouped.map(group => (
            <div key={group.date}>
              <DateSeparator date={group.messages[0].timestamp || group.messages[0].createdAt} />
              {group.messages.map((msg, idx) => (
                <MessageItem key={msg.id || idx} message={msg} prevMessage={idx > 0 ? group.messages[idx - 1] : null} onDelete={handleDelete} onReply={handleReply} onForward={handleForward} rooms={rooms} dms={dms} contacts={contacts} />
              ))}
            </div>
          ))}

          {/* ── AI Thinking Animation ── */}
          {isAiThinking && (
            <div className="flex items-end gap-3 mt-4 animate-fade-in">
                <div className="w-8 h-8 rounded-full flex items-center justify-center text-white text-[10px] font-bold shadow-lg" style={{ background: 'var(--accent-curator)' }}>
                    AI
                </div>
                <div className="flex flex-col items-start gap-1">
                    <div className="rounded-2xl rounded-bl-sm flex items-center gap-1.5 py-3 px-5" style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border-subtle)' }}>
                        <span className="typing-dot" style={{ background: 'var(--accent-curator)' }}/><span className="typing-dot" style={{ background: 'var(--accent-curator)' }}/><span className="typing-dot" style={{ background: 'var(--accent-curator)' }}/>
                        <span className="ml-2 text-[10px] uppercase font-black tracking-widest" style={{ color: 'var(--text-muted)' }}>Processing</span>
                    </div>
                </div>
            </div>
          )}

          {typingUsers.length > 0 && (
            <div className="flex items-end gap-3 mt-4 animate-fade-in">
              <div className="flex -space-x-3 flex-shrink-0">
                {typingUsers.slice(0,2).map(u => (
                  <div key={u} className="w-8 h-8 rounded-full flex items-center justify-center text-white text-[10px] font-bold ring-2 ring-[var(--bg-panel)] shadow-sm" style={{ background: avatarGrad(u) }}>{u[0]?.toUpperCase()}</div>
                ))}
              </div>
              <div className="flex flex-col items-start gap-1">
                <div className="rounded-2xl rounded-bl-sm flex items-center gap-1.5 py-3 px-5" style={{ background: 'var(--bg-elevated)' }}>
                  <span className="typing-dot" style={{ background: 'var(--text-muted)' }}/><span className="typing-dot" style={{ background: 'var(--text-muted)' }}/><span className="typing-dot" style={{ background: 'var(--text-muted)' }}/>
                </div>
              </div>
            </div>
          )}
          <div ref={bottomRef} className="h-2" />
        </div>

        <ReplyBanner replyTo={replyTo} onCancel={() => setReplyTo(null)} />

        <div className="p-6 border-t" style={{ background: 'var(--bg-panel)', borderTopColor: 'var(--border-subtle)' }}>
          <MessageInput
            onSend={handleSend}
            onTyping={handleTyping}
            disabled={isAiThinking} // 🌟 FIX: Lock input when AI is thinking
            roomName={isDM ? (otherUser?.displayName || otherUser?.username) : room?.name}
            isDM={isDM}
            activeType={activeType}
            threadId={isDM ? room?.dmKey : room?.id}
          />
        </div>
      </div>
    </div>
  )
}
