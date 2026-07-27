import { useState, useEffect, useCallback, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import RoomList from '../components/RoomList'
import ChatWindow from '../components/ChatWindow'
import OnlineUsers from '../components/OnlineUsers'
import GroupInfoPanel from '../components/GroupInfoPanel'
import ProfilePage from './ProfilePage'
import GroupModal from '../components/GroupModal'
import AddContactModal from '../components/AddContactModal'
import NewDMModal from '../components/NewDMModal'
import ThemePanel from '../components/ThemePanel'
import { chatAPI, groupsAPI, contactsAPI, getDMKey, pinnedChatsAPI } from '../services/api'
import wsService from '../services/websocket'
import { useAuth } from '../context/AuthContext'

// ── NEW: Sphere AI Identity Constant ──────────────────────────
const SPHERE_AI_CONTACT = {
  dmKey: "AI_CHAT_KEY_999", // Unique key for AI
  lastMessage: 'Your intelligent workspace assistant.',
  lastTime: new Date().toISOString(),
  otherUser: {
    id: 999,
    username: "SphereAI",
    displayName: "Sphere AI",
    avatar: "/icon.png", // Using your existing icon
    caption: "Always here to help",
    isOnline: true,
    role: "AI_AGENT"
  }
};

export default function ChatPage() {
  const { token, isAuthenticated, user } = useAuth()
  const navigate = useNavigate()

  const [groups,          setGroups]       = useState([])
  const [contacts,        setContacts]     = useState([])
  const [allUsers,        setAllUsers]     = useState([])
  const [onlineUsers,     setOnlineUsers]  = useState([])
  const [pinnedChats,     setPinnedChats]  = useState([])
  const [dms,             setDMs]          = useState([])
  const [activeRoom,      setActiveRoom]   = useState(null)
  const [activeType,      setActiveType]   = useState('group')
  const [wsConnected,     setWsConnected]  = useState(false)
  const [sidebarOpen,     setSidebarOpen]  = useState(false)
  const [onlineOpen,      setOnlineOpen]   = useState(false)
  const [groupInfoOpen,   setGroupInfoOpen]= useState(false)
  const [showProfile,     setShowProfile]  = useState(false)
  const [showGroup,       setShowGroup]    = useState(false)
  const [showContact,     setShowContact]  = useState(false)
  const [showDM,          setShowDM]       = useState(false)
  const [showTheme,       setShowTheme]    = useState(false)

  useEffect(() => {
    if (!isAuthenticated) navigate('/login')
  }, [isAuthenticated, navigate])

  // ── Load groups from DB ───────────────────────────────────────
  useEffect(() => {
    if (!isAuthenticated) return
    groupsAPI.getGroups()
      .then(res => {
        const data = (Array.isArray(res.data) ? res.data : [])
        setGroups(data)
        if (data.length > 0 && !activeRoom) {
          setActiveRoom(data[0])
          setActiveType('group')
        }
      })
      .catch(() => setGroups([]))
  }, [isAuthenticated])

  // ── Updated: Load conversations and inject Sphere AI ──────────
  useEffect(() => {
    if (!isAuthenticated) return
    
    chatAPI.getDMConversations()
      .then(res => {
        const fetchedDMs = Array.isArray(res.data) ? res.data : [];
        // Check if SphereAI is already in the list
        const hasAI = fetchedDMs.find(d => d.otherUser?.username === 'SphereAI');
        // Inject Sphere AI at the top if not present
        if (!hasAI) {
          setDMs([SPHERE_AI_CONTACT, ...fetchedDMs]);
        } else {
          setDMs(fetchedDMs);
        }
      })
      .catch(() => setDMs([SPHERE_AI_CONTACT])) // Default to AI if fetch fails
    
    contactsAPI.getContacts()
      .then(res => setContacts(Array.isArray(res.data) ? res.data : []))
      .catch(() => setContacts([]))

    chatAPI.getAllUsers()
      .then(res => setAllUsers(Array.isArray(res.data) ? res.data : []))
      .catch(() => setAllUsers([]))
  }, [isAuthenticated])

  // ── Online presence and heartbeat ──────────────────────────────
  const fetchOnlineUsers = useCallback(() => {
    chatAPI.getOnlineUsers()
      .then(res => setOnlineUsers(Array.isArray(res.data) ? res.data : []))
      .catch(() => {})
  }, [])

  useEffect(() => {
    fetchOnlineUsers()
    const t = setInterval(fetchOnlineUsers, 30000)
    return () => clearInterval(t)
  }, [fetchOnlineUsers])

  useEffect(() => {
    if (!isAuthenticated) return
    chatAPI.heartbeat().catch(() => {})
    const hb = setInterval(() => chatAPI.heartbeat().catch(() => {}), 25000)
    return () => clearInterval(hb)
  }, [isAuthenticated])

  // ── WebSocket Connectivity ─────────────────────────────────────
  useEffect(() => {
    if (!token) return
    wsService.connect(token,
      () => {
        setWsConnected(true)
        wsService.subscribe('/topic/online-users', u => { if (Array.isArray(u)) setOnlineUsers(u) })
        wsService.subscribe('/topic/presence', presence => {
          if (!presence?.username) return
          setAllUsers(prev => prev.map(u => u.username === presence.username ? { ...u, ...presence } : u))
          setOnlineUsers(prev => {
            if (presence.isOnline) {
              return prev.find(u => u.username === presence.username)
                ? prev.map(u => u.username === presence.username ? { ...u, ...presence } : u)
                : [...prev, presence]
            } else { return prev.filter(u => u.username !== presence.username) }
          })
        })
      },
      () => setWsConnected(false)
    )
    return () => wsService.disconnect()
  }, [token])

  // ── Event Handlers ──────────────────────────────────────────────
  const refreshDMs = useCallback(() => {
    chatAPI.getDMConversations().then(res => {
      const fetched = Array.isArray(res.data) ? res.data : [];
      const hasAI = fetched.find(d => d.otherUser?.username === 'SphereAI');
      setDMs(hasAI ? fetched : [SPHERE_AI_CONTACT, ...fetched]);
    }).catch(() => {})
  }, [])

  const handleStartDM = useCallback((otherUser) => {
    if (!user) return
    const dmKey = getDMKey(user.id, otherUser.id)
    setDMs(prev => prev.find(d => d.dmKey === dmKey) ? prev : [...prev, { dmKey, otherUser, lastMessage: '', lastTime: null }])
    setActiveRoom({ dmKey, otherUser, name: otherUser.username })
    setActiveType('dm')
    setSidebarOpen(false)
  }, [user])

  const handleSelectRoom = (room, type) => {
    setActiveRoom(room)
    setActiveType(type)
    setSidebarOpen(false)
    if (type !== 'group') setGroupInfoOpen(false)
  }

  const handleCreateGroup = (group) => {
    setGroups(prev => [...prev, group])
    setActiveRoom(group)
    setActiveType('group')
  }

  const handleUpdateGroup = (updated) => {
    setGroups(prev => prev.map(g => g.id === updated.id ? updated : g))
    if (activeRoom?.id === updated.id) setActiveRoom(updated)
  }

  const handleAddContact = (contact) => { setContacts(prev => [...prev, contact]) }

  useEffect(() => {
    if (!isAuthenticated) return
    pinnedChatsAPI.getPinned().then(res => setPinnedChats(Array.isArray(res.data) ? res.data : [])).catch(() => {})
  }, [isAuthenticated])

  const handlePinChat = async (chatKey, type) => {
    try {
      await pinnedChatsAPI.pin(chatKey, type)
      setPinnedChats(prev => prev.includes(chatKey) ? prev : [chatKey, ...prev])
    } catch (e) { if (e.response?.data?.error) alert(e.response.data.error) }
  }

  const handleUnpinChat = async (chatKey) => {
    try {
      await pinnedChatsAPI.unpin(chatKey)
      setPinnedChats(prev => prev.filter(k => k !== chatKey))
    } catch (e) { console.error(e) }
  }

  // ── Layout Rendering ───────────────────────────────────────────
  return (
    // 🌟 FIX: h-[100dvh] ensures it sizes perfectly above the mobile keyboard
    <div className="h-[100dvh] flex overflow-hidden relative transition-colors duration-500" style={{ background: 'var(--bg-base)' }}>
      
      {/* Mobile Overlays */}
      {(sidebarOpen || onlineOpen) && (
        <div className="fixed inset-0 z-20 md:hidden bg-black/60 backdrop-blur-sm animate-fade-in" 
             onClick={() => { setSidebarOpen(false); setOnlineOpen(false); }} />
      )}

      {/* Sidebar Panel */}
      <div className={`fixed inset-y-0 left-0 z-30 md:relative md:z-auto transition-transform duration-300 ease-in-out
        ${sidebarOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'}`}>
        <RoomList
          rooms={[]}
          activeRoom={activeRoom} activeType={activeType}
          onSelectRoom={handleSelectRoom}
          onClose={() => setSidebarOpen(false)}
          dms={dms} onStartDM={handleStartDM}
          groups={groups} onCreateGroup={handleCreateGroup}
          contacts={contacts} onAddContact={handleAddContact}
          onOpenProfile={() => setShowProfile(true)}
          onOpenGroup={() => setShowGroup(true)}
          onOpenContact={() => setShowContact(true)}
          onOpenDM={() => setShowDM(true)}
          onOpenTheme={() => setShowTheme(true)}
          pinnedChats={pinnedChats}
          onPinChat={handlePinChat}
          onUnpinChat={handleUnpinChat}
        />
      </div>

      {/* Primary Content Area (The Curator Card) */}
      <div className="flex-1 flex flex-col min-w-0 relative">
        <ChatWindow
          room={activeRoom} activeType={activeType} wsConnected={wsConnected}
          onMenuClick={() => setSidebarOpen(true)}
          onUsersClick={() => setOnlineOpen(true)}
          onGroupInfoClick={() => setGroupInfoOpen(true)}
          rooms={[]} dms={dms} contacts={contacts}
          onDMSent={refreshDMs}
        />

        {/* Global Floating Modals */}
        {showProfile && <ProfilePage onClose={() => setShowProfile(false)} />}
        {showTheme && <ThemePanel onClose={() => setShowTheme(false)} />}
        {showGroup && (
          <GroupModal onClose={() => setShowGroup(false)} allUsers={allUsers} onCreateGroup={g => { handleCreateGroup(g); setShowGroup(false) }} />
        )}
        {showContact && (
          <AddContactModal onClose={() => setShowContact(false)} onAddContact={c => { handleAddContact(c); setShowContact(false) }} />
        )}
        {showDM && (
          <NewDMModal onClose={() => setShowDM(false)} existingDMs={dms} allUsers={allUsers} onStartDM={u => { handleStartDM(u); setShowDM(false) }} />
        )}
        {groupInfoOpen && activeType === 'group' && activeRoom && (
          <GroupInfoPanel group={activeRoom} onClose={() => setGroupInfoOpen(false)} onUpdateGroup={handleUpdateGroup} allUsers={allUsers} />
        )}
      </div>

      {/* Right Online Panel */}
      <div className={`fixed inset-y-0 right-0 z-30 xl:relative xl:z-auto transition-transform duration-300 ease-in-out
        ${onlineOpen ? 'translate-x-0' : 'translate-x-full xl:translate-x-0'}`}>
        <OnlineUsers
          users={onlineUsers}
          allUsers={allUsers}
          onClose={() => setOnlineOpen(false)}
          onStartDM={u => { handleStartDM(u); setOnlineOpen(false) }}
          currentUser={user}
        />
      </div>
    </div>
  )
}
