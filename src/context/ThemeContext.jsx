import { createContext, useContext, useState, useEffect } from 'react'

const ThemeContext = createContext(null)

// ── Available accent colors ────────────────────────────────────
export const ACCENT_COLORS = [
  { id: 'orange',  name: 'Ember',    primary: '#ea580c', secondary: '#f97316', glow: 'rgba(249,115,22,0.35)' },
  { id: 'violet',  name: 'Violet',   primary: '#7c3aed', secondary: '#8b5cf6', glow: 'rgba(139,92,246,0.35)' },
  { id: 'cyan',    name: 'Cyan',     primary: '#0891b2', secondary: '#06b6d4', glow: 'rgba(6,182,212,0.35)'  },
  { id: 'emerald', name: 'Emerald',  primary: '#059669', secondary: '#10b981', glow: 'rgba(16,185,129,0.35)' },
  { id: 'rose',    name: 'Rose',     primary: '#e11d48', secondary: '#f43f5e', glow: 'rgba(244,63,94,0.35)'  },
  { id: 'amber',   name: 'Amber',    primary: '#d97706', secondary: '#f59e0b', glow: 'rgba(245,158,11,0.35)' },
  { id: 'indigo',  name: 'Indigo',   primary: '#4338ca', secondary: '#6366f1', glow: 'rgba(99,102,241,0.35)' },
  { id: 'pink',    name: 'Pink',     primary: '#db2777', secondary: '#ec4899', glow: 'rgba(236,72,153,0.35)' },
]

// ── Chat bubble styles ─────────────────────────────────────────
export const BUBBLE_STYLES = [
  { id: 'rounded',  name: 'Rounded'  },
  { id: 'sharp',    name: 'Sharp'    },
  { id: 'pill',     name: 'Pill'     },
]

// ── Chat background patterns ───────────────────────────────────
export const BG_PATTERNS = [
  { id: 'none',    name: 'None'     },
  { id: 'dots',    name: 'Dots'     },
  { id: 'grid',    name: 'Grid'     },
  { id: 'waves',   name: 'Waves'    },
]

function applyTheme(theme, accent, bubble, pattern) {
  const root = document.documentElement
  root.setAttribute('data-theme', theme)
  root.setAttribute('data-bubble', bubble)
  root.setAttribute('data-pattern', pattern)

  const col = ACCENT_COLORS.find(c => c.id === accent) || ACCENT_COLORS[0]
  root.style.setProperty('--accent-primary',   col.primary)
  root.style.setProperty('--accent-secondary', col.secondary)
  root.style.setProperty('--accent-glow',      col.glow)
}

export function ThemeProvider({ children }) {
  const [theme,   setTheme]   = useState(() => localStorage.getItem('cs_theme')   || 'dark')
  const [accent,  setAccent]  = useState(() => localStorage.getItem('cs_accent')  || 'orange')
  const [bubble,  setBubble]  = useState(() => localStorage.getItem('cs_bubble')  || 'rounded')
  const [pattern, setPattern] = useState(() => localStorage.getItem('cs_pattern') || 'none')

  // Apply on mount and whenever settings change
  useEffect(() => {
    applyTheme(theme, accent, bubble, pattern)
    localStorage.setItem('cs_theme',   theme)
    localStorage.setItem('cs_accent',  accent)
    localStorage.setItem('cs_bubble',  bubble)
    localStorage.setItem('cs_pattern', pattern)
  }, [theme, accent, bubble, pattern])

  const toggle = () => setTheme(t => t === 'dark' ? 'light' : 'dark')

  const setCustomTheme = ({ accent: a, bubble: b, pattern: p }) => {
    if (a) setAccent(a)
    if (b) setBubble(b)
    if (p) setPattern(p)
  }

  return (
    <ThemeContext.Provider value={{
      theme, toggle, isDark: theme === 'dark',
      accent, bubble, pattern,
      setCustomTheme, setAccent, setBubble, setPattern,
    }}>
      {children}
    </ThemeContext.Provider>
  )
}

export function useTheme() {
  const ctx = useContext(ThemeContext)
  if (!ctx) throw new Error('useTheme must be used within ThemeProvider')
  return ctx
}