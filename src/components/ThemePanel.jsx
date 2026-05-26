import { useTheme, ACCENT_COLORS, BUBBLE_STYLES, BG_PATTERNS } from '../context/ThemeContext'

export default function ThemePanel({ onClose }) {
  const { theme, toggle, isDark, accent, bubble, pattern, setAccent, setBubble, setPattern } = useTheme()

  return (
    <div className="modal-overlay">
      <div className="modal-backdrop" onClick={onClose}/>
      <div className="modal-panel animate-modal-in" style={{ maxWidth: 420 }}>

        {/* Header */}
        <div className="flex items-center gap-3 px-5 py-4 flex-shrink-0"
          style={{ borderBottom: '1px solid var(--border-subtle)' }}>
          <div className="w-8 h-8 rounded-xl flex items-center justify-center"
            style={{ background: 'rgba(var(--accent-primary-rgb, 249,115,22), 0.1)' }}>
            <svg className="w-4 h-4" style={{ color: 'var(--accent-primary, #f97316)' }}
              fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M7 21a4 4 0 01-4-4V5a2 2 0 012-2h4a2 2 0 012 2v12a4 4 0 01-4 4zm0 0h12a2 2 0 002-2v-4a2 2 0 00-2-2h-2.343M11 7.343l1.657-1.657a2 2 0 012.828 0l2.829 2.829a2 2 0 010 2.828l-8.486 8.485M7 17h.01"/>
            </svg>
          </div>
          <div className="flex-1">
            <h2 className="font-extrabold text-sm" style={{ color: 'var(--text-primary)' }}>Appearance</h2>
            <p className="text-xs font-mono" style={{ color: 'var(--text-muted)' }}>Customise your chat experience</p>
          </div>
          <button onClick={onClose} className="icon-btn w-8 h-8">
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12"/>
            </svg>
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-5 space-y-6">

          {/* Dark / Light toggle */}
          <div>
            <p className="text-xs font-bold uppercase tracking-wider mb-3 font-mono"
              style={{ color: 'var(--text-muted)', letterSpacing: '0.08em' }}>Mode</p>
            <div className="flex gap-3">
              {['dark', 'light'].map(m => (
                <button key={m} onClick={() => { if (theme !== m) toggle() }}
                  className="flex-1 flex items-center justify-center gap-2 py-3 rounded-2xl font-bold text-sm transition-all"
                  style={{
                    background: theme === m ? 'var(--accent-primary, #ea580c)' : 'var(--bg-raised)',
                    border: `1px solid ${theme === m ? 'var(--accent-primary, #ea580c)' : 'var(--border-subtle)'}`,
                    color: theme === m ? 'white' : 'var(--text-secondary)',
                    boxShadow: theme === m ? `0 0 16px var(--accent-glow, rgba(249,115,22,0.35))` : 'none',
                  }}>
                  <span style={{ fontSize: 16 }}>{m === 'dark' ? '🌙' : '☀️'}</span>
                  {m.charAt(0).toUpperCase() + m.slice(1)}
                </button>
              ))}
            </div>
          </div>

          {/* Accent colour */}
          <div>
            <p className="text-xs font-bold uppercase tracking-wider mb-3 font-mono"
              style={{ color: 'var(--text-muted)', letterSpacing: '0.08em' }}>Accent Colour</p>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 10 }}>
              {ACCENT_COLORS.map(c => (
                <button key={c.id} onClick={() => setAccent(c.id)}
                  className="flex flex-col items-center gap-2 p-2.5 rounded-2xl transition-all"
                  style={{
                    border: `2px solid ${accent === c.id ? c.primary : 'var(--border-subtle)'}`,
                    background: accent === c.id ? `${c.primary}15` : 'var(--bg-raised)',
                  }}>
                  <div className="w-8 h-8 rounded-full"
                    style={{ background: `linear-gradient(135deg, ${c.primary}, ${c.secondary})`, boxShadow: accent === c.id ? `0 0 12px ${c.glow}` : 'none' }}/>
                  <span className="text-xs font-semibold" style={{ color: accent === c.id ? c.primary : 'var(--text-muted)' }}>
                    {c.name}
                  </span>
                </button>
              ))}
            </div>
          </div>

          {/* Bubble style */}
          <div>
            <p className="text-xs font-bold uppercase tracking-wider mb-3 font-mono"
              style={{ color: 'var(--text-muted)', letterSpacing: '0.08em' }}>Message Bubbles</p>
            <div className="flex gap-3">
              {BUBBLE_STYLES.map(b => {
                const radius = b.id === 'rounded' ? 18 : b.id === 'sharp' ? 4 : 999
                return (
                  <button key={b.id} onClick={() => setBubble(b.id)}
                    className="flex-1 flex flex-col items-center gap-2 py-3 transition-all"
                    style={{
                      borderRadius: 14,
                      border: `2px solid ${bubble === b.id ? 'var(--accent-primary, #ea580c)' : 'var(--border-subtle)'}`,
                      background: bubble === b.id ? 'rgba(var(--accent-primary-rgb,249,115,22),0.08)' : 'var(--bg-raised)',
                    }}>
                    {/* Mini bubble preview */}
                    <div style={{ width: 48, height: 20, borderRadius: `${radius}px`, background: bubble === b.id ? 'var(--accent-primary, #ea580c)' : 'var(--surface-06)' }}/>
                    <span className="text-xs font-semibold"
                      style={{ color: bubble === b.id ? 'var(--accent-primary, #ea580c)' : 'var(--text-muted)' }}>
                      {b.name}
                    </span>
                  </button>
                )
              })}
            </div>
          </div>

          {/* Background pattern */}
          <div>
            <p className="text-xs font-bold uppercase tracking-wider mb-3 font-mono"
              style={{ color: 'var(--text-muted)', letterSpacing: '0.08em' }}>Chat Background</p>
            <div className="flex gap-3">
              {BG_PATTERNS.map(p => (
                <button key={p.id} onClick={() => setPattern(p.id)}
                  className="flex-1 flex flex-col items-center gap-2 py-3 transition-all"
                  style={{
                    borderRadius: 14,
                    border: `2px solid ${pattern === p.id ? 'var(--accent-primary, #ea580c)' : 'var(--border-subtle)'}`,
                    background: pattern === p.id ? 'rgba(var(--accent-primary-rgb,249,115,22),0.08)' : 'var(--bg-raised)',
                  }}>
                  <PatternPreview id={p.id}/>
                  <span className="text-xs font-semibold"
                    style={{ color: pattern === p.id ? 'var(--accent-primary, #ea580c)' : 'var(--text-muted)' }}>
                    {p.name}
                  </span>
                </button>
              ))}
            </div>
          </div>

          {/* Live preview */}
          <div>
            <p className="text-xs font-bold uppercase tracking-wider mb-3 font-mono"
              style={{ color: 'var(--text-muted)', letterSpacing: '0.08em' }}>Preview</p>
            <div className="rounded-2xl overflow-hidden p-3 space-y-2"
              style={{ background: 'var(--bg-chat, var(--bg-base))', border: '1px solid var(--border-subtle)' }}>
              {/* Other bubble */}
              <div className="flex items-end gap-2">
                <div className="w-7 h-7 rounded-full flex-shrink-0"
                  style={{ background: 'var(--accent-secondary, #f97316)' }}/>
                <div className="px-3 py-2 text-xs text-white"
                  style={{ background: 'var(--surface-06)', borderRadius: getBubbleRadius(bubble, false), color: 'var(--text-primary)', maxWidth: 140 }}>
                  Hey! How are you? 👋
                </div>
              </div>
              {/* Own bubble */}
              <div className="flex justify-end">
                <div className="px-3 py-2 text-xs text-white"
                  style={{ background: `linear-gradient(135deg, var(--accent-primary, #ea580c), var(--accent-secondary, #f97316))`, borderRadius: getBubbleRadius(bubble, true), maxWidth: 140 }}>
                  Doing great, thanks!
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="px-5 py-4 flex-shrink-0" style={{ borderTop: '1px solid var(--border-subtle)' }}>
          <button onClick={onClose}
            className="w-full py-3 rounded-2xl font-bold text-sm text-white transition-all"
            style={{ background: 'linear-gradient(135deg, var(--accent-primary, #ea580c), var(--accent-secondary, #f97316))', boxShadow: `0 0 16px var(--accent-glow, rgba(249,115,22,0.35))` }}>
            Done
          </button>
        </div>
      </div>
    </div>
  )
}

function getBubbleRadius(bubble, isOwn) {
  if (bubble === 'sharp')  return isOwn ? '12px 2px 12px 12px' : '2px 12px 12px 12px'
  if (bubble === 'pill')   return 999
  return isOwn ? '18px 4px 18px 18px' : '4px 18px 18px 18px'
}

function PatternPreview({ id }) {
  const size = 40
  if (id === 'none') return (
    <div style={{ width: size, height: size, borderRadius: 6, background: 'var(--surface-04)', border: '1px solid var(--border-subtle)' }}/>
  )
  if (id === 'dots') return (
    <svg width={size} height={size} style={{ borderRadius: 6, background: 'var(--surface-04)' }}>
      {[8,16,24,32].map(x => [8,16,24,32].map(y => (
        <circle key={`${x}${y}`} cx={x} cy={y} r={1.5} fill="var(--text-muted)" opacity={0.5}/>
      )))}
    </svg>
  )
  if (id === 'grid') return (
    <svg width={size} height={size} style={{ borderRadius: 6, background: 'var(--surface-04)' }}>
      {[0,10,20,30,40].map(v => (
        <g key={v}>
          <line x1={v} y1={0} x2={v} y2={40} stroke="var(--text-muted)" strokeWidth={0.5} opacity={0.3}/>
          <line x1={0} y1={v} x2={40} y2={v} stroke="var(--text-muted)" strokeWidth={0.5} opacity={0.3}/>
        </g>
      ))}
    </svg>
  )
  if (id === 'waves') return (
    <svg width={size} height={size} style={{ borderRadius: 6, background: 'var(--surface-04)' }}>
      {[5,15,25,35].map((y,i) => (
        <path key={i} d={`M0 ${y} Q10 ${y-5} 20 ${y} Q30 ${y+5} 40 ${y}`}
          fill="none" stroke="var(--text-muted)" strokeWidth={1} opacity={0.4}/>
      ))}
    </svg>
  )
  return null
}