import React from 'react';

interface EmptyMenuIllustrationProps {
  variant?: 'dietary' | 'region' | 'search' | 'default';
  className?: string;
}

/**
 * Editorial inline SVG illustration of a brass thali platter with empty katoris
 * and a delicate lotus garnish — warm, culturally grounded, and zero network overhead.
 */
export const EmptyMenuIllustration: React.FC<EmptyMenuIllustrationProps> = ({
  variant = 'default',
  className = 'w-44 h-32',
}) => {
  const accentColor =
    variant === 'dietary'
      ? '#2F6F4E'
      : variant === 'region'
        ? '#B45309'
        : variant === 'search'
          ? '#6B4F1D'
          : '#C26A1B';

  return (
    <svg
      viewBox="0 0 220 156"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label="Empty brass thali illustration"
      data-testid={`empty-menu-illustration-${variant}`}
      className={className}
    >
      {/* Subtle table mat shadow */}
      <ellipse cx="110" cy="126" rx="78" ry="16" fill="#EADEC9" opacity="0.7" />

      {/* Decorative scalloped parchment backdrop */}
      <circle cx="110" cy="76" r="62" fill="#FBF5E8" stroke="#D9BE87" strokeWidth="1.5" strokeDasharray="4 4" />

      {/* Outer brass thali rim */}
      <ellipse cx="110" cy="96" rx="68" ry="26" fill="#DFBE76" stroke="#8C6726" strokeWidth="2" />
      <ellipse cx="110" cy="91" rx="68" ry="25" fill="#F3E0B2" stroke="#9B752E" strokeWidth="1.8" />
      {/* Inner recessed plate */}
      <ellipse cx="110" cy="91" rx="56" ry="19" fill="#FFFDF8" stroke="#C9A860" strokeWidth="1.2" />

      {/* Three quiet empty katori bowls arranged along the thali */}
      <g>
        <ellipse cx="78" cy="84" rx="13" ry="5.5" fill="#EBD39D" stroke="#9B752E" strokeWidth="1.2" />
        <path d="M65 84C65 92 71 96 78 96C85 96 91 92 91 84" fill="#F6E7C3" stroke="#9B752E" strokeWidth="1.2" />
        <ellipse cx="78" cy="84" rx="10" ry="3.6" fill="#FAF2E1" />
      </g>
      <g>
        <ellipse cx="110" cy="78" rx="14.5" ry="6" fill="#EBD39D" stroke="#9B752E" strokeWidth="1.2" />
        <path d="M95.5 78C95.5 87 102 91.5 110 91.5C118 91.5 124.5 87 124.5 78" fill="#F6E7C3" stroke="#9B752E" strokeWidth="1.2" />
        <ellipse cx="110" cy="78" rx="11" ry="4" fill="#FAF2E1" />
      </g>
      <g>
        <ellipse cx="142" cy="84" rx="13" ry="5.5" fill="#EBD39D" stroke="#9B752E" strokeWidth="1.2" />
        <path d="M129 84C129 92 135 96 142 96C149 96 155 92 155 84" fill="#F6E7C3" stroke="#9B752E" strokeWidth="1.2" />
        <ellipse cx="142" cy="84" rx="10" ry="3.6" fill="#FAF2E1" />
      </g>

      {/* Resting brass spoon */}
      <g transform="rotate(-12 112 104)">
        <rect x="86" y="101.5" width="46" height="3.2" rx="1.6" fill="#C9A253" stroke="#8C6726" strokeWidth="1" />
        <ellipse cx="83" cy="103" rx="8.5" ry="4" fill="#E6CA85" stroke="#8C6726" strokeWidth="1" />
      </g>

      {/* Variant badge emblem floating gently above the center bowl */}
      <g>
        <circle cx="110" cy="39" r="19" fill="#FFFFFF" stroke={accentColor} strokeWidth="1.8" />
        {variant === 'dietary' && (
          <path
            d="M110 49C110 41 115.5 34.5 120 31.5C112 31.5 104 36.5 102 44.5C101 47.5 103 49 106 49H110Z"
            fill={accentColor}
            opacity="0.18"
            stroke={accentColor}
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
        )}
        {variant === 'region' && (
          <g>
            <path
              d="M110 29C105.5 29 102 32.6 102 37.1C102 42.8 110 50 110 50C110 50 118 42.8 118 37.1C118 32.6 114.5 29 110 29Z"
              fill={accentColor}
              opacity="0.18"
              stroke={accentColor}
              strokeWidth="1.6"
              strokeLinejoin="round"
            />
            <circle cx="110" cy="37" r="3" fill={accentColor} />
          </g>
        )}
        {variant === 'search' && (
          <g>
            <circle cx="108" cy="37.5" r="7" fill={accentColor} opacity="0.12" stroke={accentColor} strokeWidth="1.8" />
            <path d="M113.2 42.8L118 47.6" stroke={accentColor} strokeWidth="2" strokeLinecap="round" />
          </g>
        )}
        {variant === 'default' && (
          <path
            d="M110 30C106.5 34.5 106.5 40 110 44C113.5 40 113.5 34.5 110 30ZM103 34.5C103.5 39 106 42.2 110 44C106 43 102.5 40.5 100.5 36.5L103 34.5ZM117 34.5C116.5 39 114 42.2 110 44C114 43 117.5 40.5 119.5 36.5L117 34.5Z"
            fill={accentColor}
            opacity="0.22"
            stroke={accentColor}
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
        )}
      </g>

      {/* Subtle steam wisps */}
      <path d="M90 61C88 57 92 54 90 50" stroke="#C9A860" strokeWidth="1.5" strokeLinecap="round" opacity="0.7" />
      <path d="M130 61C128 57 132 54 130 50" stroke="#C9A860" strokeWidth="1.5" strokeLinecap="round" opacity="0.7" />
    </svg>
  );
};
