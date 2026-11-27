// Animated flower in section 2 of the invitation ("touch the flower to send a gift").
// Petal colors come from the wedding config (invitation.colors.flowerOuter / flowerInner).
export function GiftFlower({ outer, inner }: { outer: string; inner: string }) {
  return (
    <svg
      width="65"
      height="65"
      viewBox="0 0 100 100"
      style={{
        filter: 'drop-shadow(0 0 15px rgba(244, 228, 188, 0.8))',
        animation: 'glowPulse 3s ease-in-out infinite'
      }}
    >
      <defs>
        {/* Center gradients for 3D effect */}
        <radialGradient id="centerGradient1" cx="30%" cy="30%" r="80%">
          <stop offset="0%" stopColor="#F5DEB3" />
          <stop offset="50%" stopColor="#bea374" />
          <stop offset="100%" stopColor="#8B7355" />
        </radialGradient>

        <radialGradient id="centerGradient2" cx="40%" cy="40%" r="70%">
          <stop offset="0%" stopColor="#FFFACD" />
          <stop offset="60%" stopColor="#f4e4bc" />
          <stop offset="100%" stopColor="#DEB887" />
        </radialGradient>

        <radialGradient id="centerGradient3" cx="35%" cy="35%" r="60%">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="30%" stopColor="#f4e4bc" />
          <stop offset="100%" stopColor="#F0E68C" />
        </radialGradient>
      </defs>

      {/* Outer glow ring */}
      <circle
        cx="50"
        cy="50"
        r="45"
        fill="none"
        stroke="rgba(244, 228, 188, 0.2)"
        strokeWidth="1"
        style={{ animation: 'pulse 4s ease-in-out infinite' }}
      />

      {/* Outer petals layer */}
      <g style={{ transformOrigin: '50px 50px', animation: 'slowRotate 20s linear infinite' }}>
        {Array.from({ length: 8 }, (_, i) => (
          <ellipse key={i} cx="50" cy="25" rx="8" ry="20" fill={outer} opacity="0.6" transform={`rotate(${i * 45} 50 50)`} />
        ))}
      </g>

      {/* Main petals layer */}
      <g style={{ transformOrigin: '50px 50px', animation: 'slowRotate 25s linear infinite reverse' }}>
        {Array.from({ length: 12 }, (_, i) => (
          <ellipse key={i} cx="50" cy="28" rx="7" ry="18" fill="#ffffff" opacity="0.8" transform={`rotate(${i * 30} 50 50)`} />
        ))}
      </g>

      {/* Inner petals layer */}
      <g style={{ transformOrigin: '50px 50px', animation: 'slowRotate 15s linear infinite' }}>
        {Array.from({ length: 6 }, (_, i) => (
          <ellipse key={i} cx="50" cy="32" rx="6" ry="14" fill={inner} opacity="1" transform={`rotate(${i * 60} 50 50)`} />
        ))}
      </g>

      {/* 3D flower center - multiple layers for depth */}
      <circle cx="52" cy="52" r="12" fill="rgba(0,0,0,0.2)" opacity="0.4" />
      <circle cx="50" cy="50" r="11" fill="url(#centerGradient1)" opacity="0.9" />
      <circle cx="50" cy="50" r="8" fill="url(#centerGradient2)" opacity="0.85" />
      <circle cx="50" cy="50" r="5" fill="url(#centerGradient3)" opacity="0.9" />
      <circle cx="48" cy="47" r="2" fill="rgba(255,255,255,0.8)" opacity="0.7" />
      <circle cx="50" cy="50" r="2.5" fill="url(#centerGradient3)" opacity="1" />
    </svg>
  );
}

/** Small flower decorating the corner of the QR card. */
export function DecorativeFlower() {
  return (
    <svg
      width="48"
      height="48"
      viewBox="0 0 100 100"
      style={{
        filter: 'drop-shadow(0 0 8px rgba(244, 228, 188, 0.6))',
        animation: 'gentlePulse 4s ease-in-out infinite'
      }}
    >
      <defs>
        <radialGradient id="decorativePetalGradient" cx="50%" cy="30%" r="70%">
          <stop offset="0%" stopColor="#FFF8DC" />
          <stop offset="40%" stopColor="#f4e4bc" />
          <stop offset="100%" stopColor="#DEB887" />
        </radialGradient>

        <radialGradient id="decorativeCenterGradient" cx="35%" cy="35%" r="60%">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="30%" stopColor="#f4e4bc" />
          <stop offset="100%" stopColor="#F0E68C" />
        </radialGradient>
      </defs>

      <g style={{ transformOrigin: '50px 50px', animation: 'slowRotate 30s linear infinite' }}>
        {Array.from({ length: 8 }, (_, i) => (
          <ellipse key={i} cx="50" cy="30" rx="5" ry="12" fill="url(#decorativePetalGradient)" opacity="0.9" transform={`rotate(${i * 45} 50 50)`} />
        ))}
      </g>

      <circle cx="50" cy="50" r="6" fill="url(#decorativeCenterGradient)" opacity="0.95" />
      <circle cx="48" cy="47" r="1.5" fill="rgba(255,255,255,0.9)" opacity="0.8" />
    </svg>
  );
}
