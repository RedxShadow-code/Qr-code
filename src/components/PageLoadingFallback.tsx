import React, { useEffect, useState } from 'react';

export interface PageLoadingFallbackProps {
  /** Primary status message shown beneath the emblem */
  message?: string;
  /** Optional secondary context line */
  sublabel?: string;
  /** Use full viewport height when guarding top-level routes */
  fullScreen?: boolean;
  /** Optional tenant logo override; defaults to platform /logo.png */
  logoSrc?: string;
  /** Brand wordmark displayed above the status message */
  brandName?: string;
}

export const PageLoadingFallback: React.FC<PageLoadingFallbackProps> = ({
  message = 'Loading Platform...',
  sublabel,
  fullScreen = false,
  logoSrc = '/logo.png',
  brandName = 'Food Bite',
}) => {
  const [imgFailed, setImgFailed] = useState(false);
  const resolvedLogoSrc = logoSrc || '/logo.png';

  useEffect(() => {
    setImgFailed(false);
  }, [resolvedLogoSrc]);

  const statusLabel = sublabel ? `${brandName}: ${message} ${sublabel}` : `${brandName}: ${message}`;

  return (
    <div
      role="status"
      aria-live="polite"
      aria-busy="true"
      aria-label={statusLabel}
      className={`${
        fullScreen ? 'min-h-screen' : 'min-h-[60vh]'
      } bg-parchment-light flex flex-col items-center justify-center p-6 sm:p-8 select-none text-center`}
    >
      <div className="relative flex items-center justify-center w-20 h-20 sm:w-24 sm:h-24">
        {/* Subtle outer progress ring */}
        <div
          aria-hidden="true"
          className="absolute inset-0 rounded-full border-2 border-saffron-200 border-t-saffron-600 animate-spin motion-reduce:animate-none"
        />
        {/* Centered square brand emblem */}
        <div className="relative w-12 h-12 sm:w-16 sm:h-16 aspect-square rounded-full border border-gold-300/70 bg-white shadow-sm overflow-hidden flex items-center justify-center shrink-0">
          {!imgFailed ? (
            <img
              src={resolvedLogoSrc}
              alt={`${brandName} logo`}
              width={64}
              height={64}
              decoding="async"
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
              className="w-full h-full object-contain rounded-full"
            />
          ) : (
            <div className="w-full h-full rounded-full bg-saffron-700 flex items-center justify-center p-2.5">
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
                <rect x="3" y="3" width="7" height="7" rx="1.5" />
                <rect x="5.5" y="5.5" width="2" height="2" fill="currentColor" stroke="none" />
                <rect x="14" y="3" width="7" height="7" rx="1.5" />
                <rect x="16.5" y="5.5" width="2" height="2" fill="currentColor" stroke="none" />
                <rect x="3" y="14" width="7" height="7" rx="1.5" />
                <rect x="5.5" y="16.5" width="2" height="2" fill="currentColor" stroke="none" />
                <circle cx="17.5" cy="17.5" r="2" fill="currentColor" stroke="none" />
              </svg>
            </div>
          )}
        </div>
      </div>

      <div className="mt-4 space-y-1">
        <span className="font-cormorant text-lg sm:text-xl text-warm-900 font-semibold block tracking-wide">
          {brandName}
        </span>
        <span className="text-[11px] font-dm font-medium text-warm-700 tracking-widest uppercase block">
          {message}
        </span>
        {sublabel && (
          <span className="text-xs font-dm text-warm-500 block">
            {sublabel}
          </span>
        )}
      </div>
    </div>
  );
};
