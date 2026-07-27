import { useState, useRef, useEffect } from 'react'
import { useAuth } from '../context/AuthContext'
import { chatAPI } from '../services/api'

const BASE_URL = 'https://chatsphere-backend-817v.onrender.com'; 

// ── Shared helpers ────────────────────────────────────────────

function formatTime(ts) {
  if (!ts) return ''
  let parsedDate;
  
  if (Array.isArray(ts)) {
    // If Spring Boot sends an array: [yyyy, mm, dd, hh, min, ss]
    const [y, m, d, h, min, s] = ts;
    parsedDate = new Date(Date.UTC(y, m - 1, d, h, min, s || 0));
  } else if (typeof ts === 'string') {
    // If Spring Boot sends a string, ensure it has a 'Z' to mark it as UTC
    const tzFixed = ts.endsWith('Z') || ts.includes('+') ? ts : ts + 'Z';
    parsedDate = new Date(tzFixed);
  } else {
    parsedDate = new Date(ts);
  }
  
  return parsedDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
}

function formatSize(bytes = 0) {
  if (bytes < 1024)         return bytes + ' B'
  if (bytes < 1048576)      return (bytes / 1024).toFixed(1) + ' KB'
  return (bytes / 1048576).toFixed(1) + ' MB'
}

function getInitials(name = '') {
  if (!name) return '?';
  return name.split(/[.\s_-]/).map(n => n[0]).join('').toUpperCase().slice(0, 2)
}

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

function accentColor(name = '') {
  let h = 0
  for (let i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) & 0xffff
  return AVATAR_COLORS[h % AVATAR_COLORS.length][0]
}

// ── NEW: Audio Detection Helper ──
const isAudioFile = (url) => {
  if (!url) return false;
  const path = url.toLowerCase();
  return path.endsWith('.webm') || path.endsWith('.mp3') || path.endsWith('.wav') || path.endsWith('.m4a') || path.endsWith('.ogg') || path.endsWith('.mp4');
};

// ── Smart Avatar Component: Prevents broken images ──
function SafeAvatar({ src, initials, username, className = "", isAi }) {
  const [hasError, setHasError] = useState(false);
  return (
    <div className={`w-9 h-9 rounded-xl flex items-center justify-center text-white text-[10px] font-black shadow-md overflow-hidden transition-all duration-300 ${className}`}
         style={{ background: isAi ? 'var(--accent-curator)' : avatarGrad(username || '') }}>
      {src && !hasError && !isAi ? (
        <img src={src} className="w-full h-full object-cover opacity-100 brightness-100" alt="" 
             onError={() => setHasError(true)} />
      ) : isAi ? 'AI' : initials}
    </div>
  );
}

function FileTypeBadge({ type }) {
  const isImg = type?.startsWith('image/')
  const isPdf = type === 'application/pdf'
  const isVid = type?.startsWith('video/')
  const isAud = type?.startsWith('audio/')
  const color = isImg ? '#38bdf8' : isPdf ? '#f87171' : isVid ? '#a78bfa' : isAud ? '#10b981' : '#fb923c'
  const label = isImg ? 'IMG' : isPdf ? 'PDF' : isVid ? 'VID' : isAud ? 'VOX' : 'FILE'
  return (
    <div className="w-10 h-10 rounded-xl flex items-center justify-center text-white text-[10px] font-black flex-shrink-0"
      style={{ background: color }}>
      {label}
    </div>
  )
}

// ── NEW: Premium Voice Player Component ──
function VoicePlayer({ url, isOwn }) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [duration, setDuration] = useState(0);
  const audioRef = useRef(null);

  const togglePlay = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (isPlaying) audioRef.current.pause();
    else audioRef.current.play();
    setIsPlaying(!isPlaying);
  };

  return (
    <div className={`flex items-center gap-3 p-3 rounded-2xl min-w-[220px] transition-all duration-300 ${isOwn ? 'bg-white/10' : 'bg-black/5'}`} 
         style={{ backdropFilter: 'blur(10px)' }}>
      <button onClick={togglePlay} className={`w-10 h-10 rounded-full flex items-center justify-center shadow-md transition-transform active:scale-90 ${isOwn ? 'bg-white text-blue-600' : 'bg-blue-600 text-white'}`}>
        {isPlaying ? (
          <svg width="14" height="14" fill="currentColor" viewBox="0 0 24 24"><path d="M6 19h4V5H6v14zm8-14v14h4V5h-4z"/></svg>
        ) : (
          <svg width="14" height="14" fill="currentColor" viewBox="0 0 24 24" className="ml-0.5"><path d="M8 5v14l11-7z"/></svg>
        )}
      </button>
      
      <div className="flex-1">
        <div className="relative h-1.5 w-full bg-black/10 rounded-full overflow-hidden">
          <div className={`absolute left-0 top-0 h-full transition-all duration-100 ${isOwn ? 'bg-white' : 'bg-blue-600'}`} style={{ width: `${progress}%` }} />
        </div>
        <div className="flex justify-between mt-1.5">
           <span className={`text-[9px] font-black uppercase tracking-widest ${isOwn ? 'text-white/60' : 'text-slate-400'}`}>Voice Note</span>
           <span className={`text-[9px] font-bold ${isOwn ? 'text-white/80' : 'text-slate-500'}`}>
             {duration ? `${Math.floor(duration)}s` : '0s'}
           </span>
        </div>
      </div>

      <audio 
        ref={audioRef} 
        src={url} 
        onTimeUpdate={() => setProgress((audioRef.current.currentTime / audioRef.current.duration) * 100)}
        onLoadedMetadata={() => setDuration(audioRef.current.duration)}
        onEnded={() => { setIsPlaying(false); setProgress(0); }}
        className="hidden"
      />
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
//  CONTEXT MENU
// ─────────────────────────────────────────────────────────────
function ContextMenu({ x, y, isOwn, message, onAction, onClose }) {
  const ref = useRef(null)
  useEffect(() => {
    const click = (e) => { if (ref.current && !ref.current.contains(e.target)) onClose() }
    const key   = (e) => { if (e.key === 'Escape') onClose() }
    document.addEventListener('mousedown', click)
    document.addEventListener('keydown', key)
    return () => { document.removeEventListener('mousedown', click); document.removeEventListener('keydown', key) }
  }, [onClose])

  const menuW = 220, menuH = 320
  const cx = Math.min(x, window.innerWidth  - menuW - 12)
  const cy = Math.min(y, window.innerHeight - menuH - 12)

  return (
    <div ref={ref} className="fixed z-[100] animate-pop-in rounded-2xl overflow-hidden border shadow-2xl transition-colors duration-300"
      style={{ left: cx, top: cy, width: menuW, background: 'var(--bg-panel)', borderColor: 'var(--border-soft)' }}>
      <div className="px-4 py-3 border-b" style={{ borderColor: 'var(--border-subtle)', background: 'var(--surface-04)' }}>
        <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">{isOwn ? 'Your Message' : message.sender}</p>
      </div>
      <div className="py-1.5">
        {[
          { key: 'reply',   icon: '↩️', label: 'Reply' },
          { key: 'copy',    icon: '📋', label: 'Copy Text', hide: !message.content },
          { key: 'forward', icon: '↪️', label: 'Forward Message' },
          { key: 'share',   icon: '📤', label: 'Share via...' },
          { key: 'delete',  icon: '🗑️', label: isOwn ? 'Delete for All' : 'Delete for Me', danger: true },
        ].filter(a => !a.hide).map(action => (
          <button key={action.key} onClick={() => { onAction(action.key); onClose() }}
            className="w-full flex items-center gap-3 px-4 py-2.5 text-left text-sm font-semibold transition-all hover:bg-white/5"
            style={{ color: action.danger ? '#ef4444' : 'var(--text-primary)' }}>
            <span className="text-base w-6 text-center">{action.icon}</span>
            <span>{action.label}</span>
          </button>
        ))}
      </div>
    </div>
  )
}

// ─────────────────────────────────────────────────────────────
//  LAST SEEN TEXT
// ─────────────────────────────────────────────────────────────
export function LastSeenText({ isOnline, lastSeen, hidden }) {
  if (hidden) return <span className="text-slate-400">last seen: hidden</span>
  if (isOnline) return <span className="textemerald-500 font-bold">● online</span>
  if (!lastSeen) return <span className="text-slate-400">offline</span>

  const diff = Date.now() - new Date(lastSeen).getTime()
  const mins  = Math.floor(diff / 60000)
  const hours = Math.floor(diff / 3600000)
  const days  = Math.floor(diff / 86400000)

  let text
  if (mins < 1)       text = 'just now'
  else if (mins < 60) text = `${mins}m ago`
  else if (hours < 24)text = `${hours}h ago`
  else if (days === 1)text = 'yesterday'
  else                text = new Date(lastSeen).toLocaleDateString([], { month:'short', day:'numeric' })

  return <span className="text-slate-400">last seen {text}</span>
}

export function ReplyBanner({ replyTo, onCancel }) {
  if (!replyTo) return null
  return (
    <div className="flex items-center gap-4 px-6 py-3 animate-fade-in border-t transition-colors duration-300"
      style={{ background: 'var(--bg-elevated)', borderColor: 'var(--border-soft)', borderLeft: '4px solid var(--accent-curator)' }}>
      <div className="flex-1 min-w-0">
        <p className="text-[10px] font-black uppercase tracking-widest" style={{ color: 'var(--accent-curator)' }}>Replying to {replyTo.sender}</p>
        <p className="text-sm truncate font-medium" style={{ color: 'var(--text-secondary)' }}>{replyTo.content || '📎 Attachment'}</p>
      </div>
      <button onClick={onCancel} className="w-8 h-8 rounded-full shadow-sm flex items-center justify-center transition-colors hover:bg-white/10" style={{ background: 'var(--bg-panel)', color: 'var(--text-muted)' }}>✕</button>
    </div>
  )
}

// ─────────────────────────────────────────────────────────────
//  IN-APP EMAIL DRAFT MODAL
// ─────────────────────────────────────────────────────────────
function EmailDraftModal({ message, onClose }) {
  const { user } = useAuth();
  const [fromEmail, setFromEmail] = useState(user?.email || '');
  const [toEmail, setToEmail] = useState('');
  const [subject, setSubject] = useState('Workspace Forward: ' + (message.content ? message.content.slice(0, 20) : 'File'));
  const [sending, setSending] = useState(false);
  const [showSuccessToast, setShowSuccessToast] = useState(false);

  const fileLink = message.fileUrl ? (message.fileUrl.startsWith('http') ? message.fileUrl : BASE_URL + message.fileUrl) : '';
  const defaultBody = `Forwarded message from ${message.sender}:\n\n"${message.content || 'See attachment'}"${fileLink ? `\n\nLink: ${fileLink}` : ''}`;
  const [body, setBody] = useState(defaultBody);

  const handleSend = async () => {
    if (!toEmail) return;
    setSending(true);
    try {
      await chatAPI.sendEmail({ from: fromEmail, to: toEmail, subject, body });
      setShowSuccessToast(true);
      setTimeout(() => { setShowSuccessToast(false); onClose(); }, 2000);
    } catch (err) { setSending(false); }
  };

  return (
    <div className="fixed inset-0 z-[300] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
      <div className="relative w-full max-w-[560px] rounded-3xl shadow-2xl flex flex-col overflow-hidden animate-fade-up transition-colors duration-300" style={{ background: 'var(--bg-panel)' }}>
        <div className="px-6 py-4 flex justify-between items-center border-b" style={{ background: 'var(--surface-04)', borderColor: 'var(--border-soft)' }}>
          <h3 className="text-sm font-black uppercase tracking-widest text-slate-500">Draft Curator</h3>
          <button onClick={onClose} className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-white/10 transition-colors" style={{ color: 'var(--text-primary)' }}>✕</button>
        </div>
        <div className="flex flex-col flex-1 p-2">
          <div className="flex items-center border-b px-4 py-3 text-sm" style={{ borderColor: 'var(--border-subtle)' }}>
            <span className="text-slate-400 font-bold w-12 text-xs uppercase">To</span>
            <input value={toEmail} onChange={e => setToEmail(e.target.value)} className="flex-1 bg-transparent outline-none font-semibold" style={{ color: 'var(--text-primary)' }} autoFocus placeholder="recipient@email.com" />
          </div>
          <div className="flex items-center border-b px-4 py-3 text-sm" style={{ borderColor: 'var(--border-subtle)' }}>
            <span className="text-slate-400 font-bold w-12 text-xs uppercase">Sub</span>
            <input value={subject} onChange={e => setSubject(e.target.value)} className="flex-1 bg-transparent outline-none font-medium" style={{ color: 'var(--text-primary)' }} />
          </div>
          <textarea value={body} onChange={e => setBody(e.target.value)} className="flex-1 bg-transparent resize-none outline-none px-4 py-6 text-sm leading-relaxed min-h-[200px]" style={{ color: 'var(--text-secondary)' }} />
        </div>
        <div className="px-6 py-5 border-t flex items-center justify-between" style={{ borderColor: 'var(--border-subtle)', background: 'var(--bg-panel)' }}>
          <button onClick={handleSend} disabled={sending} className="bg-blue-600 hover:bg-blue-700 text-white text-sm font-black uppercase tracking-widest px-10 py-3.5 rounded-full transition-all shadow-lg active:scale-95 disabled:opacity-50">
            {sending ? 'Curating...' : 'Send Message'}
          </button>
        </div>
        {showSuccessToast && (
          <div className="absolute inset-0 z-[400] flex items-center justify-center bg-black/95 animate-fade-in">
            <div className="text-center">
              <div className="w-20 h-20 bg-emerald-50 text-emerald-500 rounded-full flex items-center justify-center mx-auto mb-4 animate-pop-in">
                <svg className="w-10 h-10" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" /></svg>
              </div>
              <p className="text-xl font-black" style={{ color: 'var(--text-primary)' }}>Editorial Sent</p>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

// ─────────────────────────────────────────────────────────────
//  EXTERNAL SHARE MODAL
// ─────────────────────────────────────────────────────────────
function ShareModal({ message, onClose, onOpenEmail }) {
  const shareLinks = [
    { name: 'Email', icon: '📧', color: '#3b82f6', action: () => { onOpenEmail(); onClose(); } },
    { name: 'WhatsApp', icon: '💬', color: '#10b981', action: () => window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(message.content)}`, '_blank') },
    { name: 'Telegram', icon: '✈️', color: '#0088cc', action: () => window.open(`https://t.me/share/url?url=&text=${encodeURIComponent(message.content)}`, '_blank') },
    { name: 'Copy', icon: '📋', color: '#64748b', action: () => { navigator.clipboard.writeText(message.content); onClose(); } }
  ];

  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center p-6">
      <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-md animate-fade-in" onClick={onClose}/>
      <div className="relative w-full max-w-sm rounded-[32px] overflow-hidden animate-pop-in p-8 text-center shadow-2xl transition-colors duration-300" style={{ background: 'var(--bg-panel)' }}>
        <h3 className="font-black text-xl mb-2 uppercase tracking-tighter" style={{ color: 'var(--text-primary)' }}>Share Asset</h3>
        <div className="grid grid-cols-4 gap-4 mb-2">
          {shareLinks.map(app => (
            <button key={app.name} className="flex flex-col items-center gap-2 group transition-transform active:scale-95" onClick={app.action}>
              <div className="w-14 h-14 rounded-2xl flex items-center justify-center text-2xl transition-all group-hover:scale-110 shadow-sm border" style={{ background: 'var(--surface-04)', borderColor: 'var(--border-subtle)' }}>{app.icon}</div>
              <span className="text-[10px] font-black uppercase text-slate-400 group-hover:text-blue-600">{app.name}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}

// ─────────────────────────────────────────────────────────────
//  FORWARD MODAL
// ─────────────────────────────────────────────────────────────
function ForwardModal({ message, rooms, dms, contacts, onForward, onClose }) {
  const [selected, setSelected] = useState(null);
  const [search, setSearch] = useState('');
  const [sent, setSent] = useState(false);

  const allTargets = [
    ...(contacts || []).map(c => ({ id: 'c-'+(c.id||c.username), label: c.name||c.username, type: 'contact', avatar: c.name||c.username })),
    ...(dms || []).filter(d => d.otherUser).map(d => ({ id: 'd-'+d.dmKey, label: d.otherUser?.displayName||d.otherUser?.username, type: 'dm', avatar: d.otherUser?.username })),
    ...(rooms || []).map(r => ({ id: 'r-'+r.id, label: r.name, type: 'group', avatar: r.name })),
  ];
  const filtered = allTargets.filter(t => t.label?.toLowerCase().includes(search.toLowerCase()));

  const handleSend = () => {
    if (!selected) return;
    setSent(true);
    setTimeout(() => { onForward(message, selected); onClose(); }, 700);
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-6">
      <div className="absolute inset-0 bg-slate-900/50 backdrop-blur-sm animate-fade-in" onClick={onClose}/>
      <div className="relative w-full max-w-sm rounded-[32px] overflow-hidden animate-pop-in flex flex-col shadow-2xl border transition-colors duration-300" style={{ maxHeight: '80vh', background: 'var(--bg-panel)', borderColor: 'var(--border-soft)' }}>
        <div className="px-8 pt-8 pb-4 flex items-center justify-between">
          <h3 className="font-black text-lg uppercase tracking-tighter" style={{ color: 'var(--text-primary)' }}>Forward To</h3>
          <button onClick={onClose} className="text-slate-300 hover:text-slate-600 transition-colors">✕</button>
        </div>
        <div className="px-6 py-2">
          <input autoFocus value={search} onChange={e => setSearch(e.target.value)} placeholder="Search contacts..." className="w-full px-5 py-3 rounded-2xl text-sm outline-none transition-all font-medium" style={{ background: 'var(--surface-04)', border: '1.5px solid var(--border-subtle)', color: 'var(--text-primary)' }} />
        </div>
        <div className="flex-1 overflow-y-auto px-4 py-4 space-y-1">
          {filtered.map(t => (
            <button key={t.id} onClick={() => setSelected(selected?.id === t.id ? null : t)} className={`w-full flex items-center gap-4 px-4 py-3 rounded-2xl text-left transition-all ${selected?.id === t.id ? 'bg-blue-600 text-white shadow-lg' : 'hover:bg-white/5'}`} style={{ color: selected?.id === t.id ? '#fff' : 'var(--text-primary)' }}>
              <div className="w-10 h-10 rounded-xl flex items-center justify-center text-white text-sm font-black shadow-sm" style={{ background: selected?.id === t.id ? 'rgba(255,255,255,0.2)' : avatarGrad(t.avatar || '') }}>{(t.label || '?')[0]}</div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-bold truncate">{t.label}</p>
                <p className={`text-[10px] font-black uppercase tracking-widest ${selected?.id === t.id ? 'text-blue-100' : 'text-slate-400'}`}>{t.type}</p>
              </div>
            </button>
          ))}
        </div>
        <div className="p-6 border-t" style={{ borderColor: 'var(--border-subtle)', background: 'var(--surface-02)' }}>
          <button onClick={handleSend} disabled={!selected || sent} className={`w-full py-4 rounded-2xl font-black text-xs uppercase tracking-widest transition-all ${selected ? 'bg-blue-600 text-white shadow-xl hover:bg-blue-700' : 'bg-slate-200 text-slate-400 opacity-50'}`}>
            {sent ? '✓ Forwarded' : 'Proceed Forward'}
          </button>
        </div>
      </div>
    </div>
  )
}

// ─────────────────────────────────────────────────────────────
//  DELETE CONFIRM
// ─────────────────────────────────────────────────────────────
function DeleteConfirm({ isOwn, onDelete, onClose }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-6">
      <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-md" onClick={onClose}/>
      <div className="relative w-full max-w-xs rounded-[32px] overflow-hidden animate-pop-in p-8 text-center shadow-2xl transition-colors duration-300" style={{ background: 'var(--bg-panel)' }}>
        <div className="w-16 h-16 rounded-3xl flex items-center justify-center mx-auto mb-6 bg-rose-500/10 text-rose-500 border border-rose-500/20">
           <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/></svg>
        </div>
        <h3 className="font-black text-xl uppercase tracking-tighter mb-2" style={{ color: 'var(--text-primary)' }}>Remove Asset?</h3>
        <div className="flex flex-col gap-3">
          {isOwn && <button onClick={() => onDelete('everyone')} className="w-full py-4 rounded-2xl font-black text-xs uppercase tracking-widest bg-rose-500 text-white shadow-xl hover:bg-rose-600 transition-all">Remove for All</button>}
          <button onClick={() => onDelete('me')} className="w-full py-4 rounded-2xl font-black text-xs uppercase tracking-widest transition-all hover:bg-white/10" style={{ background: 'var(--surface-06)', color: 'var(--text-primary)' }}>Hide from Me</button>
          <button onClick={onClose} className="w-full py-4 font-bold text-slate-400 text-sm hover:text-slate-200 transition-colors">Cancel</button>
        </div>
      </div>
    </div>
  )
}

// ─────────────────────────────────────────────────────────────
//  MESSAGE ITEM
// ─────────────────────────────────────────────────────────────
export function MessageItem({ message, prevMessage, onDelete, onReply, onForward, rooms = [], dms = [], contacts = [] }) {
  const { user } = useAuth();
  const [contextMenu, setContextMenu] = useState(null);
  const [showForward, setShowForward] = useState(false);
  const [showExternalShare, setShowExternalShare] = useState(false); 
  const [showEmailDraft, setShowEmailDraft] = useState(false); 
  const [showDelete, setShowDelete] = useState(false);

  const isOwn      = message.sender === user?.username;
  const showAvatar = !prevMessage || prevMessage.sender !== message.sender;
  const isDeleted  = message.deleted || message.deletedForMe;
  
  // NEW: Identify if the message sender is the AI
  const isAiSender = message.sender?.replace(/\s/g, '').toLowerCase() === 'sphereai';

  if (isDeleted) return (
    <div className={`flex my-2 ${isOwn ? 'justify-end' : 'justify-start'}`}>
      <div className="px-5 py-2 rounded-3xl text-[11px] font-black uppercase tracking-widest border italic transition-colors duration-300" style={{ background: 'var(--surface-04)', borderColor: 'var(--border-subtle)', color: 'var(--text-muted)' }}>Artifact Removed</div>
    </div>
  );

  const handleAction = async (key) => {
    if (key === 'copy') navigator.clipboard.writeText(message.content || '');
    if (key === 'reply') onReply?.(message);
    if (key === 'forward') setShowForward(true);
    if (key === 'delete') setShowDelete(true);
    if (key === 'share') setShowExternalShare(true); 
  }

  const getAvatarPath = () => {
    const raw = message.avatar || message.senderAvatar || message.senderImageUrl;
    if (!raw) return null;
    return raw.startsWith('http') ? raw : `${BASE_URL}${raw.startsWith('/') ? '' : '/'}${raw}`;
  };

  const finalFileUrl = message.fileUrl ? (message.fileUrl.startsWith('http') ? message.fileUrl : `${BASE_URL}${message.fileUrl}`) : null;

  return (
    <>
      <div className={`msg-row flex items-end gap-3 relative transition-all ${isOwn ? 'flex-row-reverse animate-msg-in-own' : 'flex-row animate-msg-in'} ${showAvatar ? 'mt-8' : 'mt-1.5'}`}
        onContextMenu={(e) => { e.preventDefault(); setContextMenu({ x: e.clientX, y: e.clientY }) }}>

        {!isOwn && (
          <div className="w-9 h-9 flex-shrink-0 self-end mb-1">
            {showAvatar ? (
              <SafeAvatar 
                 src={getAvatarPath()} 
                 initials={getInitials(message.sender)} 
                 username={message.sender} 
                 isAi={isAiSender}
              />
            ) : <div className="w-9 h-9"/>}
          </div>
        )}

        <div className={`flex flex-col ${isOwn ? 'items-end' : 'items-start'} max-w-[70%]`}>
          {!isOwn && showAvatar && (
            <span className="text-[10px] font-black uppercase tracking-widest mb-2 ml-1 text-slate-400 flex items-center">
              {message.sender}
              {/* NEW: AI Badge for the chat view */}
              {isAiSender && <span className="ml-2 px-1.5 py-0.5 rounded-[4px] text-[8px] bg-blue-500/20 text-blue-500 font-extrabold tracking-widest">BOT</span>}
            </span>
          )}
          
          {message.replyTo && (
            <div className="w-full mb-1 px-4 py-1.5 border-l-2 rounded-t-2xl opacity-60 transition-colors" style={{ background: 'var(--surface-04)', borderLeftColor: accentColor(message.replyTo.sender) }}>
              <p className="text-[9px] font-black uppercase tracking-widest text-slate-400">{message.replyTo.sender}</p>
              <p className="text-xs truncate text-slate-500">{message.replyTo.content || 'File'}</p>
            </div>
          )}

          <div className={`px-4 py-2 shadow-sm border transition-all duration-300 ${isOwn ? 'bg-blue-600 border-blue-500 text-white rounded-[18px] rounded-br-[4px]' : 'border-transparent text-slate-800 rounded-[18px] rounded-bl-[4px]'}`}
               style={{ 
                 background: isOwn ? '' : 'var(--bg-elevated)',
                 borderColor: isOwn ? '' : 'var(--border-soft)',
                 color: isOwn ? '#fff' : 'var(--text-primary)',
                 fontSize: '14px'
               }}>
            {message.content && <p className="leading-snug break-words">{message.content}</p>}
            
            {finalFileUrl && (
               <div className={message.content ? 'mt-3' : ''}>
                 {isAudioFile(finalFileUrl) ? (
                   <VoicePlayer url={finalFileUrl} isOwn={isOwn} />
                 ) : (
                   <a href={finalFileUrl} target="_blank" rel="noreferrer" className="block rounded-xl overflow-hidden shadow-sm border transition-all hover:shadow-lg hover:-translate-y-0.5 active:translate-y-0" style={{ borderColor: 'var(--border-subtle)' }}>
                      {message.fileType?.startsWith('image/') ? (
                        <img src={finalFileUrl} className="max-w-full max-h-64 object-cover opacity-100" alt="" />
                      ) : (
                        <div className="p-3 flex items-center gap-3">
                          <FileTypeBadge type={message.fileType}/>
                          <span className="text-xs font-bold truncate">{message.fileName}</span>
                        </div>
                      )}
                   </a>
                 )}
               </div>
            )}
          </div>

          <div className={`flex items-center gap-3 mt-2 ${isOwn ? 'flex-row-reverse' : 'flex-row'}`}>
             <span className="text-[10px] font-black text-slate-300 uppercase tracking-widest">{formatTime(message.timestamp || message.createdAt)}</span>
             {isOwn && <span style={{ color: 'var(--accent-curator)' }}>●</span>}
          </div>
        </div>
      </div>

      {contextMenu && <ContextMenu x={contextMenu.x} y={contextMenu.y} isOwn={isOwn} message={message} onAction={handleAction} onClose={() => setContextMenu(null)}/>}
      {showForward && <ForwardModal message={message} rooms={rooms} dms={dms} contacts={contacts} onForward={(msg, target) => { onForward?.(msg, target); setShowForward(false) }} onClose={() => setShowForward(false)}/>}
      {showDelete && <DeleteConfirm isOwn={isOwn} onDelete={(s) => { setShowDelete(false); onDelete?.(message.id, s) }} onClose={() => setShowDelete(false)}/>}
      {showExternalShare && <ShareModal message={message} onClose={() => setShowExternalShare(false)} onOpenEmail={() => setShowEmailDraft(true)} />}
      {showEmailDraft && <EmailDraftModal message={message} onClose={() => setShowEmailDraft(false)} />}
    </>
  )
}

// ─────────────────────────────────────────────────────────────
//  MESSAGE INPUT
// ─────────────────────────────────────────────────────────────
export default function MessageInput({ onSend, onTyping, disabled, roomName, activeType, threadId }) {
  const [text,          setText]       = useState('')
  const [attFile,       setAttFile]    = useState(null)
  const [attUrl,        setAttUrl]     = useState(null)
  const [uploading,     setUploading]  = useState(false)
  const [uploadErr,     setUploadErr]  = useState('')
  const [recording,     setRecording]  = useState(false)
  const [recSeconds,    setRecSeconds] = useState(0)
  const mediaRef     = useRef(null)
  const chunksRef     = useRef([])
  const timerRef     = useRef(null)
  const fileRef      = useRef(null)

  // NEW: Identify if the user is chatting with the AI
  const isAiChat = roomName?.replace(/\s/g, '').toLowerCase() === 'sphereai';

  const handleSend = () => {
    const trimmedText = text.trim();
    if (!trimmedText && !attUrl) return;
    onSend(trimmedText, attUrl ? { url: attUrl, name: attFile.name, type: attFile.type, size: attFile.size } : null);
    setText(''); setAttFile(null); setAttUrl(null); setUploadErr('');
    const textarea = document.querySelector('textarea');
    if (textarea) textarea.style.height = 'auto';
  };

  const handleFilePick = async (e) => {
    const file = e.target.files?.[0]; if (!file) return;
    e.target.value = '';
    setAttFile({ name: file.name, type: file.type, size: file.size });
    setUploading(true);
    try {
      const res = await chatAPI.uploadFile(file, activeType === 'dm' ? 'dm' : 'group', threadId);
      setAttUrl(res.data.url);
    } catch { setUploadErr('Transfer failed.'); setAttFile(null); } finally { setUploading(false); }
  }

  
  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      
      // Detect if the user is on an iPhone/Safari or a PC/Android
      let mimeType = '';
      if (MediaRecorder.isTypeSupported('audio/webm')) {
        mimeType = 'audio/webm';
      } else if (MediaRecorder.isTypeSupported('audio/mp4')) {
        mimeType = 'audio/mp4'; // iOS Safari requires this
      }

      // Start recording with the correct format for their specific device
      const mr = new MediaRecorder(stream, mimeType ? { mimeType } : undefined);
      chunksRef.current = [];
      mr.ondataavailable = e => chunksRef.current.push(e.data);
      
      mr.onstop = async () => {
        // Fallback checks to ensure we use the absolute correct extension
        const actualMime = mimeType || chunksRef.current[0]?.type || 'audio/mp4';
        const isApple = actualMime.includes('mp4') || actualMime.includes('m4a');
        const finalExtension = isApple ? 'm4a' : 'webm';

        const blob = new Blob(chunksRef.current, { type: actualMime });
        const file = new File([blob], `voice_note.${finalExtension}`, { type: actualMime });
        
        setUploading(true);
        try {
          const res = await chatAPI.uploadFile(file, activeType === 'dm' ? 'dm' : 'group', threadId);
          onSend('', { url: res.data.url, name: file.name, type: actualMime, size: blob.size });
        } catch { setUploadErr('Voice Sync Failed'); }
        finally { setUploading(false); }
        
        stream.getTracks().forEach(t => t.stop());
      };
      
      mr.start(); mediaRef.current = mr; setRecording(true); setRecSeconds(0);
      timerRef.current = setInterval(() => setRecSeconds(s => s + 1), 1000);
    } catch { setUploadErr('Mic blocked'); }
  }

  return (
    
    <div className={`transition-all duration-300 ${disabled ? 'opacity-50 pointer-events-none grayscale' : ''}`} style={{ background: 'var(--bg-panel)' }}>
      {attFile && (
        <div className="mb-4 flex items-center gap-4 p-3 rounded-3xl animate-fade-in mx-1 border" style={{ background: 'var(--surface-04)', borderColor: 'var(--border-subtle)' }}>
          <FileTypeBadge type={attFile.type}/>
          <div className="flex-1 min-w-0">
            <p className="text-xs font-black uppercase truncate" style={{ color: 'var(--text-primary)' }}>{attFile.name}</p>
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{uploading ? 'Syncing...' : 'Ready'}</p>
          </div>
          <button onClick={() => { setAttFile(null); setAttUrl(null); }} disabled={disabled} className="text-rose-500 font-bold p-2 hover:bg-white/5 rounded-full transition-colors">✕</button>
        </div>
      )}

      <div className="flex items-center gap-3 rounded-full px-6 py-1.5 border transition-all duration-300 focus-within:bg-white dark:focus-within:bg-black focus-within:shadow-xl focus-within:shadow-blue-500/10" 
            style={{ background: 'var(--surface-04)', borderColor: 'var(--border-soft)' }}>
        <input ref={fileRef} type="file" className="hidden" onChange={handleFilePick} disabled={disabled}/>
        <button onClick={() => fileRef.current?.click()} disabled={disabled} className="text-slate-400 hover:text-blue-600 transition-colors text-2xl font-light hover:scale-125">+</button>
        
        <textarea 
          rows={1} 
          value={text} 
          disabled={disabled} 
          onChange={e => {
            setText(e.target.value);
            e.target.style.height = 'auto';
            e.target.style.height = Math.min(e.target.scrollHeight, 120) + 'px';
            onTyping?.();
          }}
          onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); if(!disabled) handleSend(); } }}
          placeholder={disabled ? "Sphere AI is typing..." : (isAiChat ? "Ask Sphere AI..." : "Write a message...")} 
          className="flex-1 bg-transparent border-none outline-none py-3 text-[16px] md:text-[14px] font-medium resize-none transition-colors duration-300"
          style={{ color: 'var(--text-primary)' }}
        />

        {!text.trim() && !attUrl ? (
          <button disabled={disabled} onClick={recording ? () => { mediaRef.current.stop(); setRecording(false); clearInterval(timerRef.current); } : startRecording} 
            className={`w-9 h-9 rounded-full flex items-center justify-center transition-all ${recording ? 'bg-rose-500 text-white animate-pulse' : 'text-slate-400 hover:bg-white/10 hover:text-slate-200'}`}>
            {recording ? '■' : <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path d="M12 1v11m0 0a3 3 0 100-6 3 3 0 000 6zm7-3a7 7 0 01-14 0" strokeWidth={2} strokeLinecap="round"/></svg>}
          </button>
        ) : (
          <button onClick={handleSend} disabled={uploading || disabled} className="bg-blue-600 hover:bg-blue-700 text-white w-10 h-10 rounded-full flex items-center justify-center shadow-lg active:scale-95 transition-all">
            <svg width="16" height="16" fill="white" viewBox="0 0 24 24"><path d="M2.01 21L23 12 2.01 3 2 10l15 2-15 2z"/></svg>
          </button>
        )}
      </div>
      {uploadErr && <p className="text-[10px] font-black uppercase text-rose-500 mt-2 px-6">{uploadErr}</p>}
    </div>
  )
}
