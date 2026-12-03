import React from 'react'
import { Sun, Moon } from 'lucide-react'
import { useTheme } from '../context/ThemeContext'

export default function ThemeToggle({ variant = 'switch', className = '' }) {
  const { resolvedTheme, setTheme } = useTheme()
  const isDark = resolvedTheme === 'dark'

  const toggleTheme = () => {
    setTheme(isDark ? 'light' : 'dark')
  }

  // Variant 1: Ultra-Sleek Pill Switch with Sliding Knob & Micro-Glow (Apple / Raycast / Stripe Style)
  return (
    <button
      type="button"
      onClick={toggleTheme}
      className={`theme-pill-toggle ${className}`}
      title={isDark ? 'Chuyển sang Giao diện Sáng' : 'Chuyển sang Giao diện Tối'}
      aria-label="Toggle light and dark theme"
      style={{
        position: 'relative',
        width: '56px',
        height: '28px',
        borderRadius: '9999px',
        padding: '3px',
        border: '1px solid var(--accent-border)',
        background: isDark
          ? 'linear-gradient(135deg, #18241b 0%, #294b36 100%)'
          : 'linear-gradient(135deg, #f8f6f0 0%, #e8ecdf 100%)',
        boxShadow: isDark
          ? '0 2px 10px rgba(0, 0, 0, 0.5), inset 0 1px 2px rgba(255, 255, 255, 0.08)'
          : '0 2px 10px rgba(41, 75, 54, 0.1), inset 0 1px 2px rgba(255, 255, 255, 0.9)',
        cursor: 'pointer',
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        transition: 'all 0.3s cubic-bezier(0.16, 1, 0.3, 1)',
        userSelect: 'none',
        outline: 'none',
      }}
    >
      {/* Background Icon Track */}
      <span
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          width: '22px',
          height: '22px',
          color: isDark ? 'rgba(255, 255, 255, 0.2)' : '#f59e0b',
          transition: 'all 0.25s ease',
          marginLeft: '1px',
        }}
      >
        <Sun size={13} strokeWidth={2.4} />
      </span>

      <span
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          width: '22px',
          height: '22px',
          color: isDark ? 'var(--accent-primary)' : 'rgba(0, 0, 0, 0.2)',
          transition: 'all 0.25s ease',
          marginRight: '1px',
        }}
      >
        <Moon size={13} strokeWidth={2.4} />
      </span>

      {/* The Animated Sliding Knob (Thumb) */}
      <span
        style={{
          position: 'absolute',
          top: '2px',
          left: '2px',
          width: '22px',
          height: '22px',
          borderRadius: '50%',
          background: isDark
            ? 'linear-gradient(135deg, #8ea17f 0%, #48664c 100%)'
            : 'linear-gradient(135deg, #ffffff 0%, #e8ecdf 100%)',
          boxShadow: isDark
            ? '0 2px 8px rgba(72, 102, 76, 0.6), 0 0 10px rgba(72, 102, 76, 0.4)'
            : '0 2px 8px rgba(245, 158, 11, 0.35), 0 0 8px rgba(245, 158, 11, 0.2)',
          transform: isDark ? 'translateX(28px)' : 'translateX(0px)',
          transition: 'transform 0.3s cubic-bezier(0.16, 1, 0.3, 1), background 0.3s ease, box-shadow 0.3s ease',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 2,
        }}
      >
        {isDark ? (
          <Moon size={12} color="#ffffff" strokeWidth={2.6} />
        ) : (
          <Sun size={12} color="#d97706" strokeWidth={2.6} />
        )}
      </span>
    </button>
  )
}
