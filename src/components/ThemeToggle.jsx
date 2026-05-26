import { useTheme } from '../context/ThemeContext'

export default function ThemeToggle() {
  const { isDark, toggle } = useTheme()

  return (
    <button
      onClick={toggle}
      title={isDark ? 'Switch to Light mode' : 'Switch to Dark mode'}
      className="icon-btn flex-shrink-0 relative overflow-hidden"
      style={{
        width: 34, height: 34,
        borderRadius: 10,
        background: isDark ? 'rgba(249,115,22,0.1)' : 'rgba(99,102,241,0.1)',
        border: isDark ? '1px solid rgba(249,115,22,0.3)' : '1px solid rgba(99,102,241,0.3)',
        color: isDark ? '#fb923c' : '#6366f1',
        transition: 'all 0.3s cubic-bezier(0.16,1,0.3,1)',
      }}
    >
      {/* Sun — visible in dark mode */}
      <span className="absolute inset-0 flex items-center justify-center"
        style={{
          opacity: isDark ? 1 : 0,
          transform: isDark ? 'scale(1) rotate(0deg)' : 'scale(0.3) rotate(180deg)',
          transition: 'all 0.4s cubic-bezier(0.16,1,0.3,1)',
        }}>
        <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <circle cx="12" cy="12" r="5"/>
          <path strokeLinecap="round" d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42"/>
        </svg>
      </span>

      {/* Moon — visible in light mode */}
      <span className="absolute inset-0 flex items-center justify-center"
        style={{
          opacity: isDark ? 0 : 1,
          transform: isDark ? 'scale(0.3) rotate(-180deg)' : 'scale(1) rotate(0deg)',
          transition: 'all 0.4s cubic-bezier(0.16,1,0.3,1)',
        }}>
        <svg width="15" height="15" fill="currentColor" viewBox="0 0 24 24">
          <path d="M21 12.79A9 9 0 1111.21 3 7 7 0 0021 12.79z"/>
        </svg>
      </span>
    </button>
  )
}