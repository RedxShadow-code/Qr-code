import React, { useId } from 'react';

export interface LandingAmbientBackdropProps {
  intensity?: 'subtle' | 'vibrant';
  tone?: 'saffron' | 'gold' | 'crimson';
}

export const LandingAmbientBackdrop: React.FC<LandingAmbientBackdropProps> = ({
  intensity = 'vibrant',
  tone = 'saffron',
}) => {
  const rawId = useId();
  const patternId = `ambient-geo-${rawId.replace(/[^a-zA-Z0-9_-]/g, '')}`;

  const primaryGlow =
    tone === 'crimson'
      ? 'bg-crimson-300/30'
      : tone === 'gold'
      ? 'bg-gold-300/40'
      : 'bg-saffron-300/35';

  const secondaryGlow =
    tone === 'crimson'
      ? 'bg-saffron-300/35'
      : tone === 'gold'
      ? 'bg-saffron-300/30'
      : 'bg-gold-300/40';

  const tertiaryGlow =
    tone === 'crimson'
      ? 'bg-gold-300/30'
      : tone === 'gold'
      ? 'bg-crimson-200/30'
      : 'bg-crimson-200/30';

  const gridOpacity = intensity === 'vibrant' ? 'opacity-[0.09]' : 'opacity-[0.05]';

  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
      {/* Warm Atmospheric Multi-Point Lighting */}
      <div
        className={`absolute -top-28 -left-20 w-[26rem] h-[26rem] rounded-full blur-3xl ${primaryGlow}`}
      />
      <div
        className={`absolute top-1/3 -right-24 w-[28rem] h-[28rem] rounded-full blur-3xl ${secondaryGlow}`}
      />
      <div
        className={`absolute -bottom-28 left-1/3 w-[24rem] h-[24rem] rounded-full blur-3xl ${tertiaryGlow}`}
      />

      {/* Subtle Geometric Architectural Lattice Pattern */}
      <svg
        className={`absolute inset-0 w-full h-full text-saffron-800 ${gridOpacity}`}
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <pattern id={patternId} width="64" height="64" patternUnits="userSpaceOnUse">
            <path
              d="M 64 0 L 0 0 0 64"
              fill="none"
              stroke="currentColor"
              strokeWidth="0.75"
              strokeOpacity="0.45"
            />
            <path
              d="M 32 8 L 56 32 L 32 56 L 8 32 Z"
              fill="none"
              stroke="currentColor"
              strokeWidth="0.7"
              strokeOpacity="0.45"
            />
            <circle cx="32" cy="32" r="2.2" fill="currentColor" fillOpacity="0.55" />
            <circle cx="0" cy="0" r="1.5" fill="currentColor" fillOpacity="0.35" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill={`url(#${patternId})`} />
      </svg>
    </div>
  );
};
