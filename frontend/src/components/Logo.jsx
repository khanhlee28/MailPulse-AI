import React from 'react'

export default function Logo({ collapsed = false, size = 'md', className = '' }) {
  // Dimension tokens based on size prop
  const iconDim = size === 'sm' ? 26 : size === 'lg' ? 40 : 32
  const fontSize = size === 'sm' ? '15px' : size === 'lg' ? '22px' : '18px'
  const badgeFont = size === 'sm' ? '9px' : size === 'lg' ? '11px' : '10px'

  return (
    <div
      className={className}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: size === 'lg' ? '12px' : '10px',
        userSelect: 'none',
      }}
    >
      {/* 3D Geometric Origami Winged Envelope Emblem */}
      <div
        style={{
          width: `${iconDim}px`,
          height: `${iconDim}px`,
          position: 'relative',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          flexShrink: 0,
          filter: 'drop-shadow(0 4px 10px rgba(99, 102, 241, 0.35))',
        }}
      >
        <svg
          width={iconDim}
          height={iconDim}
          viewBox="0 0 36 36"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <defs>
            {/* Facet Gradients for 3D Origami Depth */}
            <linearGradient id="origamiTopFlap" x1="6" y1="6" x2="30" y2="18" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#38bdf8" />
              <stop offset="100%" stopColor="#0284c7" />
            </linearGradient>

            <linearGradient id="origamiLeftWing" x1="4" y1="12" x2="18" y2="30" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#6366f1" />
              <stop offset="100%" stopColor="#4338ca" />
            </linearGradient>

            <linearGradient id="origamiRightWing" x1="18" y1="12" x2="32" y2="30" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#818cf8" />
              <stop offset="100%" stopColor="#4f46e5" />
            </linearGradient>

            <linearGradient id="origamiCenterPeak" x1="12" y1="14" x2="24" y2="28" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#c084fc" />
              <stop offset="100%" stopColor="#6366f1" />
            </linearGradient>

            <linearGradient id="origamiGlow" x1="18" y1="4" x2="18" y2="32" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#06b6d4" stopOpacity="0.4" />
              <stop offset="100%" stopColor="#4f46e5" stopOpacity="0" />
            </linearGradient>
          </defs>

          {/* Ambient Specular Base Shadow */}
          <ellipse cx="18" cy="32" rx="12" ry="2.5" fill="#000000" fillOpacity="0.15" />

          {/* Facet 1: Left Wing / Fold */}
          <path
            d="M5 11.5L18 20.5L18 30L4 23.5C3.3 23.2 3 22.4 3 21.6V12.8C3 11.7 4.1 11 5 11.5Z"
            fill="url(#origamiLeftWing)"
          />

          {/* Facet 2: Right Wing / Fold */}
          <path
            d="M31 11.5L18 20.5L18 30L32 23.5C32.7 23.2 33 22.4 33 21.6V12.8C33 11.7 31.9 11 31 11.5Z"
            fill="url(#origamiRightWing)"
          />

          {/* Facet 3: Top Flap (Origami Fold Peak) */}
          <path
            d="M4.5 11.8L18 5L31.5 11.8L18 20.5L4.5 11.8Z"
            fill="url(#origamiTopFlap)"
          />

          {/* Facet 4: Center Origami Diamond Pulse Crease */}
          <path
            d="M18 10.5L24 16L18 25L12 16L18 10.5Z"
            fill="url(#origamiCenterPeak)"
            fillOpacity="0.85"
          />

          {/* Inner Light Bevel Lines */}
          <path
            d="M18 5.5L4.8 11.8M18 5.5L31.2 11.8"
            stroke="#ffffff"
            strokeWidth="0.8"
            strokeOpacity="0.75"
            strokeLinecap="round"
          />
          <path
            d="M18 10.5L18 25"
            stroke="#ffffff"
            strokeWidth="1.2"
            strokeOpacity="0.9"
            strokeLinecap="round"
          />
        </svg>
      </div>

      {/* Modern Wordmark */}
      {!collapsed && (
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          <span
            style={{
              fontSize,
              fontWeight: 800,
              letterSpacing: '-0.03em',
              color: 'var(--text-primary)',
              lineHeight: 1,
            }}
          >
            Mail
            <span
              style={{
                background: 'linear-gradient(135deg, #4f46e5 0%, #0284c7 100%)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
              }}
            >
              Pulse
            </span>
          </span>
          <span
            style={{
              fontSize: badgeFont,
              fontWeight: 700,
              padding: '2px 6px',
              borderRadius: '9999px',
              background: 'linear-gradient(135deg, rgba(99, 102, 241, 0.15) 0%, rgba(14, 165, 233, 0.15) 100%)',
              color: '#4f46e5',
              border: '1px solid rgba(99, 102, 241, 0.3)',
              letterSpacing: '0.06em',
              lineHeight: 1.1,
              boxShadow: '0 2px 6px rgba(99, 102, 241, 0.12)',
            }}
          >
            AI
          </span>
        </div>
      )}
    </div>
  )
}
