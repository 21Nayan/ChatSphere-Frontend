import axios from 'axios'

// ── SECURED: Dynamic Base URL via Environment Variables ──────
// This pulls the URL from your .env file locally, or from your 
// hosting provider's dashboard in production. It defaults to localhost as a fallback.
const serverUrl = import.meta.env.VITE_API_URL || 'http://localhost:8081';
const BASE_URL = `${serverUrl}/api`;

// ── NEW: AI Identity Constants ───────────────────────────────
export const SPHERE_AI_ID = 999;
export const SPHERE_AI_USERNAME = 'SphereAI';

const api = axios.create({
  baseURL: BASE_URL,
  headers: { 'Content-Type': 'application/json' },
})

// ── Attach JWT token to every request ────────────────────────
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('jwt_token')
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

// ── Global response error handler ────────────────────────────
api.interceptors.response.use(
  (res) => res,
  (err) => {
    const url = err.config?.url || ''
    // Skip redirect logic for recovery endpoints so errors stay on the page
    if (err.response?.status === 401 &&
        !url.includes('/auth/login') &&
        !url.includes('/auth/register') &&
        !url.includes('/auth/forgot-password') &&
        !url.includes('/auth/reset-password')) {
      localStorage.removeItem('jwt_token')
      localStorage.removeItem('user_data')
      window.location.href = '/login'
    }
    const serverMessage =
      err.response?.data?.error ||
      err.response?.data?.message ||
      (typeof err.response?.data === 'string' ? err.response?.data : null) ||
      null
    if (serverMessage) err.message = serverMessage
    return Promise.reject(err)
  }
)

// ── Helper: DM key (lower userId always first) ────────────────
export function getDMKey(id1, id2) {
  return [Number(id1), Number(id2)].sort((a, b) => a - b).join('_')
}

// ─────────────────────────────────────────────────────────────
//  AUTH API
// ─────────────────────────────────────────────────────────────
export const authAPI = {
  login:           (credentials) => api.post('/auth/login', credentials),
  register:        (userData)    => api.post('/auth/register', userData),
  
  // ── UPDATED: Username-based Recovery Protocols ──
  forgotPassword: (username) => api.post('/auth/forgot-password', { username }),
  resetPassword:  (data) => api.post('/auth/reset-password', data),
}

// ─────────────────────────────────────────────────────────────
//  CHAT API
// ─────────────────────────────────────────────────────────────
export const chatAPI = {
  getMessages:       (roomId)       => api.get(`/chat/rooms/${roomId}/messages`),
  sendMessage:       (roomId, body) => api.post(`/chat/rooms/${roomId}/messages`, body),
  deleteRoomMessage: (msgId)        => api.delete(`/chat/messages/${msgId}`),

  sendEmail: (emailData) => api.post('/email/send', emailData),

  getDMConversations: ()             => api.get('/dm/conversations'),
  getDMMessages:     (dmKey)         => api.get(`/dm/messages/${dmKey}`),
  sendDMMessage:     (dmKey, body)   => api.post(`/dm/messages/${dmKey}`, body),
  deleteDMMessage:   (msgId)         => api.delete(`/dm/messages/${msgId}`),

  getOnlineUsers: ()                 => api.get('/chat/users/online'),
  getAllUsers:    ()                 => api.get('/chat/users'),
  updateProfile:  (updates)          => api.put('/users/me', updates),
  setOnline:      ()                 => api.post('/users/online'),
  setOffline:     ()                 => api.post('/users/logout'),
  updatePrivacy:  (lastSeenPrivacy)  => api.put('/users/privacy', { lastSeenPrivacy }),
  heartbeat:      ()                 => api.post('/users/heartbeat'),
  getLastSeen:    (username)         => api.get(`/users/${username}/lastseen`),

  uploadFile: (file, context, threadId) => {
    const form = new FormData()
    form.append('file', file)
    form.append('context', context)
    form.append('threadId', String(threadId))
    return api.post('/chat/files/upload', form, {
      headers: { 'Content-Type': 'multipart/form-data' }
    })
  },

  pinRoomMessage:    (roomId, msgId) => api.post(`/chat/rooms/${roomId}/pin/${msgId}`),
  unpinRoomMessage: (roomId)         => api.delete(`/chat/rooms/${roomId}/pin`),
  getPinnedRoom:     (roomId)        => api.get(`/chat/rooms/${roomId}/pin`),
  
  pinDMMessage:      (msgId)         => api.post(`/dm/pin/${msgId}`),
  unpinDMMessage:    (dmKey)         => api.delete(`/dm/pin/${dmKey}`),
  getPinnedDM:       (dmKey)         => api.get(`/dm/pin/${dmKey}`),
}

// ─────────────────────────────────────────────────────────────
//  GROUPS API
// ─────────────────────────────────────────────────────────────
export const groupsAPI = {
  getGroups:    ()              => api.get('/chat/groups'),
  createGroup:  (data)          => api.post('/chat/rooms', { ...data, type: 'group' }),
  updateGroup:  (id, name)      => api.put(`/chat/rooms/${id}`, { name }),

  addAdmin:     (roomId, username)    => api.post(`/chat/rooms/${roomId}/admins/${username}`),
  removeAdmin:  (roomId, username)    => api.delete(`/chat/rooms/${roomId}/admins/${username}`),

  addMember:    (roomId, username)    => api.post(`/chat/rooms/${roomId}/members/${username}`),
  
  // FIX APPLIED HERE: Added 'api.' before 'delete'
  removeMember: (roomId, username)    => api.delete(`/chat/rooms/${roomId}/members/${username}`),

  uploadGroupImage: (groupId, formData) => 
    api.post(`/chat/rooms/${groupId}/image`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    }),
}

// ─────────────────────────────────────────────────────────────
//  CONTACTS API
// ─────────────────────────────────────────────────────────────
export const contactsAPI = {
  getContacts:    ()     => api.get('/users/contacts'),
  addContact:    (data)  => api.post('/users/contacts', data),
  removeContact: (id)    => api.delete(`/users/contacts/${id}`),
}

// ─────────────────────────────────────────────────────────────
//  PINNED CHATS API
// ─────────────────────────────────────────────────────────────
export const pinnedChatsAPI = {
  getPinned: ()                                 => api.get('/pinned'),
  pin:       (chatKey, type)                    => api.post('/pinned', { chatKey, type }),
  unpin:     (chatKey)                          => api.delete(`/pinned/${encodeURIComponent(chatKey)}`),
}

export default api;