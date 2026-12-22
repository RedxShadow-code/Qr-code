import React, { useEffect, useState } from 'react';

interface FoodieBiteLogoProps {
  className?: string;
  variant?: 'light' | 'dark' | 'color' | 'gold';
  size?: 'sm' | 'md' | 'lg' | 'xl';
  showTagline?: boolean;
  monochrome?: boolean;
  logoSrc?: string;
  altText?: string;
  brandTitle?: string;
  taglineText?: string;
}

/**
 * Food Bite — Multi-Tenant Hospitality Platform Brandmark
 * Renders the primary brand emblem (/logo.png) or active tenant emblem
 * with clean circular border framing, accessible alt text, and SVG fallback.
 */
export const FoodieBiteLogo: React.FC<FoodieBiteLogoProps> = ({
  className = '',
  variant = 'color',
  size = 'md',
  showTagline = true,
  logoSrc = '/logo.png',
  altText,
  brandTitle,
  taglineText = 'QR Menu OS',
}) => {
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [logoSrc]);

  const iconSizes: Record<'sm' | 'md' | 'lg' | 'xl', string> = {
    sm: 'w-8 h-8',
    md: 'w-9 h-9',
    lg: 'w-11 h-11',
    xl: 'w-14 h-14',
  };

  const pixelDimensions: Record<'sm' | 'md' | 'lg' | 'xl', number> = {
    sm: 32,
    md: 36,
    lg: 44,
    xl: 56,
  };

  const textSizes: Record<'sm' | 'md' | 'lg' | 'xl', string> = {
    sm: 'text-base',
    md: 'text-lg',
    lg: 'text-xl',
    xl: 'text-2xl',
  };

  const isDark = variant === 'dark';
  const resolvedAlt =
    altText ||
    (brandTitle
      ? `${brandTitle} Digital Menu Emblem`
      : 'Food Bite Multi-Tenant QR Digital Menu Platform Emblem');

  return (
    <div className={`inline-flex items-center gap-2.5 shrink-0 whitespace-nowrap select-none group ${className}`}>
      {/* Primary Brand Emblem */}
      <div
        className={`relative aspect-square flex items-center justify-center shrink-0 rounded-full overflow-hidden border border-gold/45 bg-[#FFFDF9] p-0 shadow-xs ${iconSizes[size]}`}
      >
        {!imgFailed ? (
          <img
            src={logoSrc || '/logo.png'}
            alt={resolvedAlt}
            width={pixelDimensions[size]}
            height={pixelDimensions[size]}
            decoding="async"
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="w-full h-full object-contain rounded-full transition-transform duration-300 group-hover:scale-105"
          />
        ) : (
          <svg
            viewBox="0 0 44 44"
            fill="none"
            aria-hidden="true"
            xmlns="http://www.w3.org/2000/svg"
            className="w-full h-full rounded-full transition-transform duration-300 group-hover:scale-105"
          >
            <circle cx="22" cy="22" r="20.5" fill="#1E242B" stroke="#C98A2C" strokeWidth="1.5" />
            <path
              d="M12 26C12 19.3726 17.3726 14 24 14C28.2 14 31.85 16.15 34 19.45C33.2 19.15 32.35 19 31.45 19C28.15 19 25.5 21.65 25.5 24.95C25.5 25.32 25.54 25.67 25.6 26H12Z"
              fill="#E5A84B"
            />
            <circle cx="24" cy="11.5" r="2" fill="#E5A84B" />
            <rect x="9" y="28" width="26" height="1.2" rx="0.6" fill="#E5A84B" />
          </svg>
        )}
      </div>

      {/* Brand Typographic Identity */}
      <div className="flex flex-col justify-center text-left leading-none">
        {brandTitle ? (
          <span
            className={`font-bold tracking-tight font-dm truncate max-w-[180px] leading-none ${textSizes[size]} ${
              isDark ? 'text-white' : 'text-stone-900'
            }`}
          >
            {brandTitle}
          </span>
        ) : (
          <span
            className={`font-bold tracking-tight font-dm leading-none ${textSizes[size]} ${
              isDark ? 'text-white' : 'text-stone-900'
            }`}
          >
            Food<span className="text-saffron-600 font-extrabold">Bite</span>
          </span>
        )}

        {showTagline && (
          <span className="text-[10px] font-medium tracking-widest text-stone-500 uppercase mt-1 font-dm leading-none">
            {taglineText}
          </span>
        )}
      </div>
    </div>
  );
};
