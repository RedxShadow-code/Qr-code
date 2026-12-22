import React, { useEffect, useState } from 'react';

interface FoodBiteLogoProps {
  className?: string;
  size?: 'sm' | 'md' | 'lg';
  showSubtitle?: boolean;
  logoSrc?: string;
  altText?: string;
  brandName?: string;
  subtitleText?: string;
  tone?: 'default' | 'warm' | 'saas' | 'saas-dark';
}

export const FoodBiteLogo: React.FC<FoodBiteLogoProps> = ({
  className = '',
  size = 'md',
  showSubtitle = true,
  logoSrc = '/logo.png',
  altText = 'Food Bite Multi-Tenant QR Digital Menu Platform Emblem',
  brandName = 'Food Bite',
  subtitleText = 'QR MENU SAAS',
  tone = 'default',
}) => {
  const [imgFailed, setImgFailed] = useState(false);
  const resolvedLogoSrc = logoSrc || '/logo.png';

  useEffect(() => {
    setImgFailed(false);
  }, [resolvedLogoSrc]);

  const emblemSizes: Record<'sm' | 'md' | 'lg', string> = {
    sm: 'w-8 h-8',
    md: 'w-10 h-10',
    lg: 'w-12 h-12',
  };

  const pixelDimensions: Record<'sm' | 'md' | 'lg', number> = {
    sm: 32,
    md: 40,
    lg: 48,
  };

  const titleSizes: Record<'sm' | 'md' | 'lg', string> = {
    sm: 'text-lg',
    md: 'text-[1.35rem]',
    lg: 'text-2xl',
  };

  const isWarm = tone === 'warm';
  const isSaas = tone === 'saas' || tone === 'saas-dark';
  const isSaasDark = tone === 'saas-dark';

  const qrSvg = (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className="w-full h-full text-white"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <rect x="3" y="3" width="7" height="7" rx="1.5" stroke="currentColor" />
      <rect x="5.5" y="5.5" width="2" height="2" fill="currentColor" stroke="none" />
      <rect x="14" y="3" width="7" height="7" rx="1.5" stroke="currentColor" />
      <rect x="16.5" y="5.5" width="2" height="2" fill="currentColor" stroke="none" />
      <rect x="3" y="14" width="7" height="7" rx="1.5" stroke="currentColor" />
      <rect x="5.5" y="16.5" width="2" height="2" fill="currentColor" stroke="none" />
      <circle cx="17.5" cy="17.5" r="2" fill="currentColor" stroke="none" />
    </svg>
  );

  return (
    <div className={`inline-flex items-center gap-2.5 shrink-0 whitespace-nowrap select-none group ${className}`}>
      {/* Primary Brand Emblem */}
      {isSaas ? (
        <div
          className={`${emblemSizes[size]} aspect-square rounded-lg ${
            isSaasDark ? 'bg-orange-600' : 'bg-zinc-900'
          } p-2 shrink-0 flex items-center justify-center`}
        >
          {qrSvg}
        </div>
      ) : (
        <div
          className={`${emblemSizes[size]} aspect-square rounded-full border border-gold/50 bg-[#FFFDF9] p-0 shadow-xs shrink-0 overflow-hidden flex items-center justify-center`}
        >
          {!imgFailed ? (
            <img
              src={resolvedLogoSrc}
              alt={altText}
              width={pixelDimensions[size]}
              height={pixelDimensions[size]}
              decoding="async"
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
              className="w-full h-full object-contain rounded-full transition-transform duration-300 group-hover:scale-105"
            />
          ) : (
            <div className={`w-full h-full rounded-full ${isWarm ? 'bg-saffron-dark' : 'bg-[#2D5A43]'} flex items-center justify-center p-1.5`}>
              {qrSvg}
            </div>
          )}
        </div>
      )}

      {/* Brand Wordmark */}
      <div className="flex flex-col justify-center text-left leading-none">
        <span
          className={`${
            isSaas
              ? `font-bold tracking-tight ${isSaasDark ? 'text-white' : 'text-zinc-900'}`
              : `font-serif font-bold tracking-tight ${isWarm ? 'text-warm-900' : 'text-[#1E3E2F]'}`
          } ${titleSizes[size]} leading-none`}
        >
          {brandName}
        </span>
        {showSubtitle && (
          <span
            className={`mt-1 text-[9.5px] font-sans font-bold tracking-[0.2em] uppercase leading-none ${
              isSaas ? (isSaasDark ? 'text-orange-400' : 'text-orange-700') : 'text-warm-600'
            }`}
          >
            {subtitleText}
          </span>
        )}
      </div>
    </div>
  );
};
