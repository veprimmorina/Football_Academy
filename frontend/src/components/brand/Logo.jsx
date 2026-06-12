// FC Malisheva — shield logo: blue frame, red football top, mountains + waterfall, green ground.
export default function Logo({ light = false, size = 42 }) {
  const textColor = light ? '#ffffff' : '#003087'
  const subColor  = light ? 'rgba(255,255,255,0.7)' : '#8b93a7'

  return (
    <div className="flex items-center gap-2" style={{ userSelect: 'none' }}>
      {/* Shield SVG */}
      <svg
        width={size}
        height={size * 1.18}
        viewBox="0 0 100 118"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-label="FC Malisheva badge"
      >
        <defs>
          <clipPath id="fcm-shield">
            <path d="M50 4 L96 20 V58 C96 82 76 98 50 106 C24 98 4 82 4 58 V20 Z" />
          </clipPath>
        </defs>

        {/* ── Shield white fill ── */}
        <path d="M50 4 L96 20 V58 C96 82 76 98 50 106 C24 98 4 82 4 58 V20 Z" fill="white" />

        {/* ── Blue top band ── */}
        <path d="M50 4 L96 20 V40 H4 V20 Z" fill="#1565C0" clipPath="url(#fcm-shield)" />

        {/* ── Mountains (mid-section) ── */}
        <path
          d="M4 62 L18 44 L30 56 L42 40 L50 50 L58 40 L70 56 L82 44 L96 62 Z"
          fill="#7A8FA8"
          clipPath="url(#fcm-shield)"
        />
        {/* Mountain shadow depth */}
        <path
          d="M4 65 L24 55 L42 42 L50 52 L58 42 L76 55 L96 65 Z"
          fill="#5E7289"
          clipPath="url(#fcm-shield)"
        />

        {/* ── Teal water strip ── */}
        <path
          d="M4 66 Q50 60 96 66 V78 Q50 72 4 78 Z"
          fill="#0099BB"
          clipPath="url(#fcm-shield)"
        />
        {/* Water ripple highlight */}
        <path
          d="M15 70 Q35 67 50 70 Q65 73 85 70"
          stroke="rgba(255,255,255,0.35)"
          strokeWidth="1.5"
          fill="none"
          clipPath="url(#fcm-shield)"
        />

        {/* ── Waterfall white streaks ── */}
        <path d="M47 48 Q50 58 50 74" stroke="white" strokeWidth="2.5" fill="none" opacity="0.9" clipPath="url(#fcm-shield)" />
        <path d="M44 52 Q42 62 41 74" stroke="white" strokeWidth="1.2" fill="none" opacity="0.45" clipPath="url(#fcm-shield)" />
        <path d="M56 52 Q57 62 58 74" stroke="white" strokeWidth="1.2" fill="none" opacity="0.45" clipPath="url(#fcm-shield)" />

        {/* ── Green ground (bottom of shield) ── */}
        <path
          d="M4 76 Q50 71 96 76 V58 C96 82 76 98 50 106 C24 98 4 82 4 58 V76 Z"
          fill="#2E7D32"
          clipPath="url(#fcm-shield)"
        />
        {/* Green highlight */}
        <path
          d="M12 80 Q50 75 88 80"
          stroke="rgba(255,255,255,0.2)"
          strokeWidth="1.5"
          fill="none"
          clipPath="url(#fcm-shield)"
        />

        {/* ── FC MALISHEVA text in blue band ── */}
        <text
          x="50" y="34"
          textAnchor="middle"
          fill="white"
          fontSize="7"
          fontWeight="900"
          fontFamily="'Arial Black','Arial',sans-serif"
          letterSpacing="0.4"
          clipPath="url(#fcm-shield)"
        >
          FC MALISHEVA
        </text>

        {/* ── Red football (overlaid on top band) ── */}
        <circle cx="50" cy="20" r="11" fill="#CC0000" />
        {/* Central pentagon */}
        <polygon points="50,13 55,16 55,22 50,25 45,22 45,16" fill="#8B0000" opacity="0.75" />
        {/* Hexagon spokes */}
        <line x1="50" y1="13" x2="50" y2="9"  stroke="#AA0000" strokeWidth="1.3" />
        <line x1="55" y1="16" x2="58" y2="13" stroke="#AA0000" strokeWidth="1.3" />
        <line x1="55" y1="22" x2="58" y2="25" stroke="#AA0000" strokeWidth="1.3" />
        <line x1="50" y1="25" x2="50" y2="29" stroke="#AA0000" strokeWidth="1.3" />
        <line x1="45" y1="22" x2="42" y2="25" stroke="#AA0000" strokeWidth="1.3" />
        <line x1="45" y1="16" x2="42" y2="13" stroke="#AA0000" strokeWidth="1.3" />
        {/* Highlight sheen on ball */}
        <path d="M44 15 Q48 13 52 15" stroke="rgba(255,255,255,0.4)" strokeWidth="1.5" fill="none" />

        {/* ── Shield outer border ── */}
        <path
          d="M50 4 L96 20 V58 C96 82 76 98 50 106 C24 98 4 82 4 58 V20 Z"
          fill="none"
          stroke="#1565C0"
          strokeWidth="4"
        />
        {/* Inner inset border */}
        <path
          d="M50 8 L92 23 V58 C92 80 73 95 50 102 C27 95 8 80 8 58 V23 Z"
          fill="none"
          stroke="#1565C0"
          strokeWidth="1.2"
          opacity="0.6"
        />
      </svg>

      {/* Club name text */}
      <div style={{ lineHeight: 1.15 }}>
        <div
          className="font-head"
          style={{
            fontSize: Math.round(size * 0.27) + 'px',
            color: textColor,
            fontWeight: 800,
            letterSpacing: '0.5px',
          }}
        >
          FC Malisheva
        </div>
        <div
          style={{
            fontSize: Math.round(size * 0.155) + 'px',
            letterSpacing: '2.5px',
            color: subColor,
            textTransform: 'uppercase',
          }}
        >
          Academy
        </div>
      </div>
    </div>
  )
}
