export function HoneyLensLogo({ size = 36, showText = true, dark = false }: { size?: number; showText?: boolean; dark?: boolean }) {
  return (
    <div className="flex items-center gap-2.5 select-none">
      <svg width={size} height={size} viewBox="0 0 48 48" fill="none" aria-label="HoneyLens logo">
        <defs>
          <linearGradient id="hl-drop" x1="8" y1="6" x2="40" y2="42" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#F8DDEB" />
            <stop offset="55%" stopColor="#EAE2FA" />
            <stop offset="100%" stopColor="#DDF2FC" />
          </linearGradient>
        </defs>
        {/* honeycomb hint */}
        <polygon points="38,6 43,9 43,15 38,18 33,15 33,9" fill="#F4F0FC" stroke="#E3D9F2" strokeWidth="1.4" />
        {/* droplet */}
        <path
          d="M18 8 C18 8 8 20 8 28 a12 12 0 0 0 24 0 C32 20 22 8 18 8 Z"
          fill="url(#hl-drop)"
          stroke="#D9C8EE"
          strokeWidth="1.6"
        />
        {/* magnifier lens over droplet */}
        <circle cx="21" cy="27" r="8.5" fill="#FFFFFF" fillOpacity="0.55" stroke="#85818F" strokeWidth="2.2" />
        <line x1="27.5" y1="33.5" x2="36" y2="42" stroke="#85818F" strokeWidth="2.8" strokeLinecap="round" />
        {/* glint */}
        <circle cx="17" cy="23" r="2" fill="#F8DDEB" />
      </svg>
      {showText && (
        <span className={`font-display font-bold tracking-tight ${dark ? 'text-white' : 'text-ink'}`} style={{ fontSize: size * 0.55 }}>
          Honey<span className="text-[#D68FB6]">Lens</span>
        </span>
      )}
    </div>
  );
}
