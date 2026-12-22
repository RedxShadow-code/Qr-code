import React from 'react';

interface JaliTextureProps {
  opacity?: number; // range 0 to 1, default is 0.35
  className?: string;
  variant?: 'jali' | 'lotus' | 'leaves' | 'waves' | 'mandala' | 'stars';
}

export const JaliTexture: React.FC<JaliTextureProps> = ({ 
  opacity = 0.45, 
  className = "", 
  variant = 'jali' 
}) => {
  return (
    <div 
      className={`absolute inset-0 pointer-events-none select-none z-0 ${className}`}
      style={{ opacity }}
    >
      <svg width="100%" height="100%" xmlns="http://www.w3.org/2000/svg">
        <defs>
          {/* 1. Elegant traditional Jali Lattice */}
          <pattern id="jali-lattice" width="60" height="60" patternUnits="userSpaceOnUse">
            <path 
              d="M 30 0 L 60 30 L 30 60 L 0 30 Z" 
              fill="none" 
              stroke="var(--color-saffron, #C8650A)" 
              strokeWidth="1.3" 
            />
            <path 
              d="M 30 10 L 50 30 L 30 50 L 10 30 Z" 
              fill="none" 
              stroke="var(--color-gold, #B8860B)" 
              strokeWidth="0.8" 
              strokeDasharray="2,2" 
            />
            <circle cx="30" cy="30" r="3.5" fill="var(--color-saffron, #C8650A)" />
            <circle cx="0" cy="0" r="1.8" fill="var(--color-gold, #B8860B)" />
            <circle cx="60" cy="0" r="1.8" fill="var(--color-gold, #B8860B)" />
            <circle cx="0" cy="60" r="1.8" fill="var(--color-gold, #B8860B)" />
            <circle cx="60" cy="60" r="1.8" fill="var(--color-gold, #B8860B)" />
          </pattern>

          {/* 2. Repeating Spiritual Lotus Pattern */}
          <pattern id="lotus-pattern" width="80" height="80" patternUnits="userSpaceOnUse">
            <path 
              d="M 40 55 C 33 50, 25 45, 25 35 C 25 25, 33 28, 40 18 C 47 28, 55 25, 55 35 C 55 45, 47 50, 40 55" 
              fill="none" 
              stroke="var(--color-saffron, #C8650A)" 
              strokeWidth="1.4" 
            />
            <path 
              d="M 40 55 C 36 45, 30 40, 32 32 C 34 25, 40 22, 40 22 C 40 22, 46 25, 48 32 C 50 40, 44 45, 40 55" 
              fill="none" 
              stroke="var(--color-gold, #B8860B)" 
              strokeWidth="0.8" 
              strokeDasharray="2,2" 
            />
            <circle cx="40" cy="18" r="2.5" fill="var(--color-saffron, #C8650A)" />
            <path d="M 0 15 C 3 10, 5 5, 0 0 C -5 5, -3 10, 0 15" fill="none" stroke="var(--color-gold, #B8860B)" strokeWidth="1.0" />
            <path d="M 80 15 C 83 10, 85 5, 80 0 C 75 5, 77 10, 80 15" fill="none" stroke="var(--color-gold, #B8860B)" strokeWidth="1.0" />
            <path d="M 0 80 C 3 75, 5 70, 0 65 C -5 70, -3 75, 0 80" fill="none" stroke="var(--color-gold, #B8860B)" strokeWidth="1.0" />
            <path d="M 80 80 C 83 75, 85 70, 80 65 C 75 70, 77 75, 80 80" fill="none" stroke="var(--color-gold, #B8860B)" strokeWidth="1.0" />
          </pattern>

          {/* 3. Repeating Ayurvedic Tulsi Leaves Pattern */}
          <pattern id="leaves-pattern" width="75" height="75" patternUnits="userSpaceOnUse">
            <path 
              d="M 37.5 15 C 22.5 25, 24.5 45, 37.5 55 C 50.5 45, 52.5 25, 37.5 15 Z" 
              fill="none" 
              stroke="var(--color-forest, #1b5e20)" 
              strokeWidth="1.5" 
            />
            <path 
              d="M 37.5 15 L 37.5 55" 
              fill="none" 
              stroke="var(--color-forest, #1b5e20)" 
              strokeWidth="0.9" 
              strokeDasharray="2,2" 
            />
            <path d="M 37.5 25 Q 28.5 28 26.5 33" fill="none" stroke="var(--color-forest, #1b5e20)" strokeWidth="0.7" />
            <path d="M 37.5 35 Q 30.5 38 27.5 43" fill="none" stroke="var(--color-forest, #1b5e20)" strokeWidth="0.7" />
            <path d="M 37.5 25 Q 46.5 28 48.5 33" fill="none" stroke="var(--color-forest, #1b5e20)" strokeWidth="0.7" />
            <path d="M 37.5 35 Q 44.5 38 47.5 43" fill="none" stroke="var(--color-forest, #1b5e20)" strokeWidth="0.7" />
            <circle cx="37.5" cy="15" r="2.5" fill="var(--color-saffron, #C8650A)" />
            <circle cx="0" cy="0" r="1.8" fill="var(--color-gold, #B8860B)" />
            <circle cx="75" cy="75" r="1.8" fill="var(--color-gold, #B8860B)" />
          </pattern>

          {/* 4. Elegant Wave Ripples (Yamuna flowing waters) */}
          <pattern id="waves-pattern" width="70" height="45" patternUnits="userSpaceOnUse">
            <path 
              d="M 0 15 Q 17.5 0, 35 15 T 70 15" 
              fill="none" 
              stroke="var(--color-forest, #006688)" 
              strokeWidth="1.3" 
              opacity="0.85" 
            />
            <path 
              d="M 0 35 Q 17.5 20, 35 35 T 70 35" 
              fill="none" 
              stroke="var(--color-saffron, #C8650A)" 
              strokeWidth="0.8" 
              opacity="0.75" 
              strokeDasharray="2,2" 
            />
            <circle cx="17.5" cy="8" r="2.0" fill="var(--color-saffron, #C8650A)" />
            <circle cx="52.5" cy="28" r="2.0" fill="var(--color-gold, #B8860B)" />
          </pattern>

          {/* 5. Sacred Geometric Mandala pattern */}
          <pattern id="mandala-pattern" width="100" height="100" patternUnits="userSpaceOnUse">
            <circle cx="50" cy="50" r="32" fill="none" stroke="var(--color-saffron, #C8650A)" strokeWidth="1.4" />
            <circle cx="50" cy="50" r="22" fill="none" stroke="var(--color-gold, #B8860B)" strokeWidth="0.8" strokeDasharray="3,2" />
            <circle cx="50" cy="50" r="11" fill="none" stroke="var(--color-saffron, #C8650A)" strokeWidth="1.0" />
            <circle cx="50" cy="50" r="5.5" fill="none" stroke="var(--color-gold, #B8860B)" strokeWidth="1.2" />
            <path d="M 50 10 L 50 90 M 10 50 L 90 50" fill="none" stroke="var(--color-saffron, #C8650A)" strokeWidth="0.6" strokeDasharray="2,4" />
            {/* Elegant Petals */}
            {[0, 45, 90, 135].map(angle => (
              <g key={angle} transform={`rotate(${angle}, 50, 50)`}>
                <path d="M 50 30 C 47 35, 47 45, 50 50 C 53 45, 53 35, 50 30" fill="none" stroke="var(--color-saffron, #C8650A)" strokeWidth="0.8" />
                <path d="M 50 70 C 47 65, 47 55, 50 50 C 53 55, 53 65, 50 70" fill="none" stroke="var(--color-saffron, #C8650A)" strokeWidth="0.8" />
              </g>
            ))}
          </pattern>

          {/* 6. Heavenly Celestial Stars pattern */}
          <pattern id="stars-pattern" width="90" height="90" patternUnits="userSpaceOnUse">
            <path 
              d="M 45 25 Q 45 35 35 35 Q 45 35 45 45 Q 45 35 55 35 Q 45 35 45 25 Z" 
              fill="var(--color-saffron, #C8650A)" 
            />
            <circle cx="15" cy="15" r="3.5" fill="var(--color-gold, #B8860B)" />
            <circle cx="75" cy="75" r="3" fill="var(--color-saffron, #C8650A)" />
            <circle cx="20" cy="65" r="3" fill="var(--color-saffron, #C8650A)" />
            <circle cx="65" cy="20" r="3.5" fill="var(--color-gold, #B8860B)" />
          </pattern>
          
          {/* Raw handmade paper fiber simulation */}
          <filter id="parchment-grain">
            <feTurbulence type="fractalNoise" baseFrequency="0.06" numOctaves="3" result="noise" />
            <feColorMatrix type="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 0.15 0" />
          </filter>
        </defs>
        
        {/* Repeating background design depending on selected variant */}
        {variant === 'jali' && <rect width="100%" height="100%" fill="url(#jali-lattice)" />}
        {variant === 'lotus' && <rect width="100%" height="100%" fill="url(#lotus-pattern)" />}
        {variant === 'leaves' && <rect width="100%" height="100%" fill="url(#leaves-pattern)" />}
        {variant === 'waves' && <rect width="100%" height="100%" fill="url(#waves-pattern)" />}
        {variant === 'mandala' && <rect width="100%" height="100%" fill="url(#mandala-pattern)" />}
        {variant === 'stars' && <rect width="100%" height="100%" fill="url(#stars-pattern)" />}
        
        {/* Grain texture overlay */}
        <rect width="100%" height="100%" filter="url(#parchment-grain)" />
      </svg>
    </div>
  );
};
