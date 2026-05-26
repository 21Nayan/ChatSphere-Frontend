// Standalone SVG app logo — used in sidebar, auth pages, splash
export default function AppLogo({ size = 36, glow = true, showText = false }) {
  return (
    <div className="flex items-center gap-2.5" style={{ display: 'inline-flex', alignItems: 'center' }}>
      <div
        style={{
          width: size, height: size,
          borderRadius: Math.round(size * 0.28),
          background: 'linear-gradient(135deg, #ea580c 0%, #f97316 55%, #fb923c 100%)',
          boxShadow: glow ? '0 0 24px rgba(249,115,22,0.55), 0 4px 12px rgba(0,0,0,0.3)' : '0 4px 12px rgba(0,0,0,0.2)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          flexShrink: 0, position: 'relative', overflow: 'hidden',
        }}
      >
        {/* Inner ring shimmer */}
        <div style={{
          position: 'absolute', inset: 0,
          background: 'linear-gradient(135deg, rgba(255,255,255,0.18) 0%, transparent 60%)',
          borderRadius: 'inherit',
        }} />
        {/* Chat bubble SVG */}
        <svg
          viewBox="0 0 32 32"
          fill="none"
          style={{ width: size * 0.58, height: size * 0.58, position: 'relative', zIndex: 1 }}
        >
          {/* Main bubble */}
          <path
            d="M5 6C5 4.34 6.34 3 8 3H24C25.66 3 27 4.34 27 6V19C27 20.66 25.66 22 24 22H17L12 28V22H8C6.34 22 5 20.66 5 19V6Z"
            fill="white"
            opacity="0.95"
          />
          {/* Dots */}
          <circle cx="11.5" cy="12.5" r="2" fill="#f97316" />
          <circle cx="16" cy="12.5" r="2" fill="#f97316" />
          <circle cx="20.5" cy="12.5" r="2" fill="#f97316" />
        </svg>
      </div>
      {showText && (
        <div>
          <p style={{ fontSize: size * 0.36, fontWeight: 800, color: 'var(--text-primary)', lineHeight: 1, fontFamily: 'Sora, sans-serif', letterSpacing: '-0.01em' }}>
            ChatSphere
          </p>
          <p style={{ fontSize: size * 0.22, color: 'var(--text-muted)', fontFamily: 'JetBrains Mono, monospace', lineHeight: 1.3 }}>
            workspace
          </p>
        </div>
      )}
    </div>
  )
}