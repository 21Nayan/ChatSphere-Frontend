import { useState, useRef } from 'react'
import { useAuth } from '../context/AuthContext'
import api, { groupsAPI } from '../services/api'

const BASE_URL = 'http://localhost:8081';

const AVATAR_COLORS = [
  ['#3b82f6','#60a5fa'], ['#8b5cf6','#a78bfa'], ['#0ea5e9','#7dd3fc'],
  ['#10b981','#34d399'], ['#ec4899','#f472b6'], ['#f59e0b','#fbbf24'],
]
function avatarGrad(name = '') {
  let h = 0
  for (let i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) & 0xffff
  const [a, b] = AVATAR_COLORS[h % AVATAR_COLORS.length]
  return `linear-gradient(135deg, ${a}, ${b})`
}

export default function GroupInfoPanel({ group, onClose, onUpdateGroup, allUsers = [] }) {
  const { user } = useAuth()

  const [members,     setMembers]     = useState(Array.isArray(group.members)  ? group.members  : [])
  const [adminIds,    setAdminIds]    = useState(Array.isArray(group.adminIds) ? group.adminIds : [])
  const [editingName, setEditingName] = useState(false)
  const [newName,     setNewName]     = useState(group.name)
  const [showAddUser, setShowAddUser] = useState(false)
  const [addSearch,   setAddSearch]   = useState('')
  const [error,       setError]       = useState('')
  const [saved,       setSaved]       = useState(false)
  const [uploading,   setUploading]   = useState(false) 

  const isAdmin = adminIds.includes(user?.username)
  const fileRef = useRef(null)

  if (!group?.id) return (
    <div className="modal-overlay">
      <div className="modal-backdrop" onClick={onClose}/>
      <div className="modal-panel animate-modal-in" style={{padding:32, textAlign:'center', background:'var(--bg-panel)'}}>
        <p style={{color:'var(--text-muted)'}}>Group data unavailable. Please reload.</p>
        <button onClick={onClose} className="btn-secondary mt-4">Close</button>
      </div>
    </div>
  )

  const applyFresh = (roomData) => {
    setMembers(roomData.members   || [])
    setAdminIds(roomData.adminIds || [])
    onUpdateGroup?.({ ...roomData })
    setError('')
  }

  const handleGroupImageUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    setUploading(true);
    const formData = new FormData();
    formData.append('file', file);

    try {
      const res = await groupsAPI.uploadGroupImage(group.id, formData);
      onUpdateGroup({ ...group, imageUrl: res.data.imageUrl });
      setError('');
    } catch (err) {
      setError('Failed to upload group image.');
    } finally {
      setUploading(false);
    }
  };

  const makeAdmin = async (username) => {
    try {
      const res = await api.post(`/chat/rooms/${group.id}/admins/${username}`)
      applyFresh(res.data)
    } catch (e) { setError(e.message || 'Failed to make admin') }
  }

  const removeAdmin = async (username) => {
    try {
      const res = await api.delete(`/chat/rooms/${group.id}/admins/${username}`)
      applyFresh(res.data)
    } catch (e) { setError(e.message || 'Failed to remove admin') }
  }

  const removeMember = async (username) => {
    try {
      const res = await api.delete(`/chat/rooms/${group.id}/members/${username}`)
      applyFresh(res.data)
    } catch (e) { setError(e.message || 'Failed to remove member') }
  }

  const addMember = async (username) => {
    try {
      const res = await api.post(`/chat/rooms/${group.id}/members/${username}`)
      applyFresh(res.data)
      setShowAddUser(false)
      setAddSearch('')
    } catch (e) { setError(e.message || 'Failed to add member') }
  }

  const saveName = async () => {
    if (!newName.trim()) return
    try {
      const res = await api.put(`/chat/rooms/${group.id}`, { name: newName.trim() })
      setEditingName(false)
      onUpdateGroup?.({ ...res.data })
      setError('')
    } catch (e) { setError(e.message || 'Failed to rename group') }
  }

  const saveAll = async () => {
    try {
      if (newName.trim() !== group.name)
        await api.put(`/chat/rooms/${group.id}`, { name: newName.trim() })
      onUpdateGroup?.({ ...group, name: newName.trim() || group.name })
      setSaved(true); setTimeout(() => setSaved(false), 2000)
      setError('')
    } catch (e) { setError(e.message || 'Failed to save') }
  }

  const nonMembers = allUsers.filter(u =>
    !members.includes(u.username) &&
    u.username !== user?.username &&
    (u.username?.toLowerCase().includes(addSearch.toLowerCase()) ||
     (u.role || '').toLowerCase().includes(addSearch.toLowerCase()))
  )

  return (
    <div className="modal-overlay" style={{ zIndex: 200 }}>
      <div className="modal-backdrop" onClick={onClose}/>
      <div className="modal-panel animate-modal-in" style={{ background: 'var(--bg-panel)', borderColor: 'var(--border-soft)' }}>

        {/* Hero Header */}
        <div className="relative flex-shrink-0 overflow-hidden"
          style={{ background: 'linear-gradient(160deg, rgba(59,130,246,0.12) 0%, rgba(59,130,246,0.02) 100%)', borderBottom: '1px solid var(--border-subtle)', padding: '32px 24px 24px' }}>

          <div className="absolute top-0 right-0 w-32 h-32 rounded-full pointer-events-none"
            style={{ background: 'radial-gradient(circle, var(--accent-curator) 0%, transparent 70%)', transform: 'translate(30%,-30%)', opacity: 0.1 }}/>

          <div className="flex items-start gap-5 relative">
            <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={handleGroupImageUpload}/>
            <button
              onClick={isAdmin ? () => fileRef.current?.click() : undefined}
              disabled={uploading}
              className="relative flex-shrink-0 group/av transition-transform active:scale-95"
              style={{ background: 'none', border: 'none', padding: 0 }}>
              <div className={`w-20 h-20 rounded-[28px] flex items-center justify-center text-white text-3xl font-black overflow-hidden shadow-2xl ${uploading ? 'animate-pulse' : ''}`}
                style={{ background: group.imageUrl ? 'var(--bg-elevated)' : 'var(--accent-curator)', border: '3px solid var(--accent-curator)' }}>
                {group.imageUrl ? (
                  <img src={group.imageUrl.startsWith('http') ? group.imageUrl : `${BASE_URL}${group.imageUrl}`} alt={group.name} className="w-full h-full object-cover"/>
                ) : (group.name?.[0] || '#').toUpperCase()}
              </div>
              {isAdmin && !uploading && (
                <div className="absolute inset-0 rounded-[28px] flex items-center justify-center opacity-0 group-hover/av:opacity-100 transition-all"
                  style={{ background: 'rgba(0,0,0,0.5)' }}>
                  <svg className="w-6 h-6 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z"/><path d="M15 13a3 3 0 11-6 0 3 3 0 016 0z"/>
                  </svg>
                </div>
              )}
            </button>

            <div className="flex-1 min-w-0 pt-1">
              {editingName && isAdmin ? (
                <div className="flex items-center gap-2 mb-2">
                  <input autoFocus value={newName} onChange={e => setNewName(e.target.value)}
                    className="flex-1 rounded-xl px-3 py-1.5 text-sm font-bold focus:outline-none"
                    style={{ background: 'var(--surface-06)', border: '1.5px solid var(--accent-curator)', color: 'var(--text-primary)' }}
                    onKeyDown={e => e.key === 'Enter' && saveName()}/>
                  <button onClick={saveName} className="p-2 text-emerald-500 hover:bg-emerald-500/10 rounded-xl transition-all">
                    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}><path d="M5 13l4 4L19 7"/></svg>
                  </button>
                </div>
              ) : (
                <div className="flex items-center gap-2 mb-1">
                  <h2 className="font-black text-xl truncate text-white tracking-tight">{newName}</h2>
                  {isAdmin && (
                    <button onClick={() => setEditingName(true)} className="p-1.5 text-slate-500 hover:text-white transition-colors">
                      <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}><path d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z"/></svg>
                    </button>
                  )}
                </div>
              )}
              <p className="text-[11px] font-black uppercase tracking-widest" style={{ color: 'var(--accent-curator)' }}>Workspace · {members.length} members</p>
              <p className="text-[10px] font-black uppercase text-slate-500 mt-1">
                Created by <span className="text-slate-300">{group.createdBy || 'System'}</span>
              </p>
              {isAdmin && <span className="inline-block mt-2 px-2 py-0.5 rounded-md bg-blue-500/10 text-[9px] font-black uppercase text-blue-400 border border-blue-500/20">Authorized Admin</span>}
            </div>

            <button onClick={onClose} className="p-2 text-slate-500 hover:text-white transition-colors">
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}><path d="M6 18L18 6M6 6l12 12"/></svg>
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-6 space-y-6">
          {/* Members section */}
          <div>
            <div className="flex items-center justify-between mb-4">
              <p className="text-[10px] font-black uppercase tracking-widest text-slate-500">
                Active Artifacts ({members.length})
              </p>
              {isAdmin && (
                <button onClick={() => setShowAddUser(v => !v)}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all text-white shadow-lg"
                  style={{ background: 'var(--accent-curator)' }}>
                  <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}><path d="M12 4v16m8-8H4"/></svg>
                  Sync Member
                </button>
              )}
            </div>

            {showAddUser && (
              <div className="mb-4 rounded-2xl overflow-hidden border border-blue-500/30 bg-blue-500/5 animate-fade-down">
                <div className="px-4 py-3 border-b border-blue-500/20">
                  <input autoFocus value={addSearch} onChange={e => setAddSearch(e.target.value)}
                    placeholder="Search digital identities…"
                    className="w-full bg-transparent border-none outline-none text-sm font-bold text-white placeholder:text-slate-600"/>
                </div>
                <div className="max-h-44 overflow-y-auto">
                  {nonMembers.length === 0 ? (
                    <p className="text-center py-6 text-[10px] font-black uppercase text-slate-600">No identities found</p>
                  ) : nonMembers.map(u => (
                    <button key={u.id} onClick={() => addMember(u.username)}
                      className="w-full flex items-center gap-4 px-4 py-3 text-left transition-all hover:bg-white/5 border-b border-white/5 last:border-none">
                      {/* SAFE: Changed u.username[0] to u?.username?.charAt(0) */}
                      <div className="w-8 h-8 rounded-xl flex items-center justify-center text-white text-xs font-black shadow-sm"
                        style={{ background: avatarGrad(u?.username || '') }}>
                        {u?.username?.charAt(0)?.toUpperCase() || '?'}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-bold truncate text-white">{u.username}</p>
                        <p className="text-[9px] font-black uppercase text-slate-500">{u.role || 'Member'}</p>
                      </div>
                      <span className="text-[10px] font-black uppercase text-[var(--accent-curator)]">+ Sync</span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="space-y-2">
              {members.map(username => {
                const isYou     = username === user?.username
                const isAdminM  = adminIds.includes(username)
                const canModify = isAdmin && !isYou

                return (
                  <div key={username}
                    className={`flex items-center gap-4 px-4 py-3 rounded-2xl transition-all border ${isYou ? 'border-blue-500/30 bg-blue-500/5' : 'border-transparent bg-[var(--bg-raised)] hover:-translate-y-0.5 hover:shadow-xl'}`}>
                    <div className="relative flex-shrink-0">
                      {/* SAFE: Changed username[0] to username?.charAt(0) */}
                      <div className="w-10 h-10 rounded-xl flex items-center justify-center text-white text-sm font-black shadow-md"
                        style={{ background: isYou ? 'var(--accent-curator)' : avatarGrad(username || '') }}>
                        {username?.charAt(0)?.toUpperCase() || '?'}
                      </div>
                      <div className="absolute -bottom-1 -right-1 w-3 h-3 rounded-full border-2"
                        style={{ background: '#10b981', borderColor: 'var(--bg-panel)' }}/>
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-bold truncate" style={{ color: isYou ? 'white' : 'var(--text-primary)' }}>
                        {username}{isYou ? ' (Self)' : ''}
                      </p>
                      {isAdminM && <p className="text-[9px] font-black uppercase text-blue-400 tracking-widest">Workspace Admin</p>}
                    </div>
                    
                    {canModify && (
                      <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                        {!isAdminM ? (
                          <button onClick={() => makeAdmin(username)} className="p-2 text-blue-400 hover:bg-blue-400/10 rounded-lg" title="Grant Admin Permissions">
                            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}><path d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z"/></svg>
                          </button>
                        ) : (
                          <button onClick={() => removeAdmin(username)} className="p-2 text-slate-500 hover:bg-white/10 rounded-lg" title="Revoke Admin Access">
                            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}><path d="M18.364 18.364A9 9 0 005.636 5.636m12.728 12.728A9 9 0 015.636 5.636m12.728 12.728L5.636 5.636"/></svg>
                          </button>
                        )}
                        <button onClick={() => removeMember(username)} className="p-2 text-rose-500 hover:bg-rose-500/10 rounded-lg" title="Eject Member">
                          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}><path d="M13 7a4 4 0 11-8 0 4 4 0 018 0zM9 14a6 6 0 00-6 6v1h12v-1a6 6 0 00-6-6zM21 12h-6"/></svg>
                        </button>
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          </div>

          {error && (
            <div className="flex items-center gap-3 px-4 py-3 rounded-2xl text-[10px] font-black uppercase tracking-widest"
              style={{ background: 'rgba(244,63,94,0.1)', border: '1px solid rgba(244,63,94,0.2)', color: '#f43f5e' }}>
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}><path d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>
              {error}
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="p-5 border-t flex gap-3" style={{ background: 'var(--bg-panel)', borderColor: 'var(--border-subtle)' }}>
          <button onClick={onClose}
            className="flex-1 py-4 rounded-2xl font-black text-[11px] uppercase tracking-widest transition-all bg-white/5 text-slate-400 hover:bg-white/10 active:scale-95">
            Dismiss
          </button>
          {isAdmin && (
            <button onClick={saveAll}
              className="flex-1 py-4 rounded-2xl font-black text-[11px] uppercase tracking-widest text-white shadow-xl transition-all active:scale-95"
              style={{
                background: saved ? '#10b981' : 'var(--accent-curator)',
                boxShadow: saved ? '0 8px 24px rgba(16,185,129,0.3)' : 'var(--shadow-own)'
              }}>
              {saved ? '✓ Updated' : 'Push Changes'}
            </button>
          )}
        </div>
      </div>
    </div>
  )
}