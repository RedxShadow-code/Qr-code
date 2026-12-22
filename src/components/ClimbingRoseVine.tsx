import React from 'react';
import { motion } from 'framer-motion';

interface ClimbingRoseVineProps {
  side: 'left' | 'right';
  color: 'yellow' | 'pink' | 'red' | 'white';
}

export const ClimbingRoseVine: React.FC<ClimbingRoseVineProps> = ({ side, color }) => {
  // Leaf sub-component
  const renderLeaf = (cx: number, cy: number, angle: number, scale = 1) => (
    <g key={`leaf-${cx}-${cy}-${angle}`} transform={`translate(${cx}, ${cy}) rotate(${angle}) scale(${scale})`}>
      {/* Leaf outline and shading */}
      <path 
        d="M 0 0 C 14 -10 28 -5 35 0 C 28 5 14 10 0 0" 
        fill="#3A6632" 
        stroke="#1E381A" 
        strokeWidth="0.75" 
      />
      {/* Leaf midrib */}
      <path d="M 0 0 L 32 0" stroke="#719F69" strokeWidth="0.75" />
      {/* Leaf veins */}
      <path d="M 10 0 L 16 -4" stroke="#719F69" strokeWidth="0.5" />
      <path d="M 10 0 L 16 4" stroke="#719F69" strokeWidth="0.5" />
      <path d="M 20 0 L 26 -3" stroke="#719F69" strokeWidth="0.5" />
      <path d="M 20 0 L 26 3" stroke="#719F69" strokeWidth="0.5" />
    </g>
  );

  // Rose Blossom sub-component
  const renderRose = (cx: number, cy: number, scale = 1) => {
    let petalDark, petalMid, petalLight, centerColor;

    if (color === 'red') {
      petalDark = '#8B0000'; // Dark Red
      petalMid = '#C62828';  // Saffron Crimson Red
      petalLight = '#FF5252'; // Soft Rose Scarlet
      centerColor = '#4A0000'; // Velvet Deep Red Core
    } else if (color === 'pink') {
      petalDark = '#C2185B'; // Deep Pink Rose
      petalMid = '#E91E63';  // Classic Rose Pink
      petalLight = '#FF80AB'; // Soft Pastel Pink
      centerColor = '#5C0632'; // Magenta Core
    } else if (color === 'yellow') {
      petalDark = '#D48C00'; // Dark Amber Golden
      petalMid = '#FFB300';  // Saffron Yellow Marigold
      petalLight = '#FFE082'; // Pale Creamy Yellow
      centerColor = '#7A5000'; // Roasted Amber Core
    } else { // white
      petalDark = '#B0BEC5'; // Silver Gray shadow
      petalMid = '#ECEFF1';  // Jasmine Creamy White
      petalLight = '#FFFFFF'; // Pure Pristine White
      centerColor = '#FFF59D'; // Warm Golden Honey Core
    }

    return (
      <motion.g
        key={`rose-${cx}-${cy}`}
        transform={`translate(${cx}, ${cy}) scale(${scale})`}
        whileHover={{ scale: scale * 1.12, rotate: side === 'left' ? 3 : -3 }}
        transition={{ type: "spring", stiffness: 260, damping: 15 }}
        className="cursor-pointer"
      >
        {/* Soft glowing halo behind the rose */}
        <circle cx="0" cy="0" r="18" fill={petalMid} opacity="0.1" className="blur-[2px]" />

        {/* Sepals (Green small leaves behind the rose) */}
        <path d="M -10 -10 Q 0 -18 10 -10" fill="#2E5227" />
        <path d="M -10 10 Q 0 18 10 10" fill="#2E5227" />
        <path d="M -14 0 Q -18 0 -14 -4" fill="#2E5227" />
        <path d="M 14 0 Q 18 0 14 4" fill="#2E5227" />

        {/* Outer Petals Level 1 */}
        <path d="M -14 -6 C -20 -15 -5 -22 6 -14 C 16 -6 18 6 12 12 C 6 18 -12 16 -14 -6 Z" fill={petalDark} />
        <path d="M 6 -14 C 16 -20 22 -5 14 6 C 6 16 -6 18 -12 12 C -18 6 -14 -6 6 -14 Z" fill={petalDark} transform="rotate(72)" />

        {/* Mid Petals Level 2 */}
        <path d="M -10 -4 C -14 -11 -3 -16 5 -10 C 12 -4 13 4 9 9 C 4 13 -9 11 -10 -4 Z" fill={petalMid} transform="rotate(35)" />
        <path d="M -10 -4 C -14 -11 -3 -16 5 -10 C 12 -4 13 4 9 9 C 4 13 -9 11 -10 -4 Z" fill={petalMid} transform="rotate(107)" />
        <path d="M -10 -4 C -14 -11 -3 -16 5 -10 C 12 -4 13 4 9 9 C 4 13 -9 11 -10 -4 Z" fill={petalMid} transform="rotate(185)" />
        <path d="M -10 -4 C -14 -11 -3 -16 5 -10 C 12 -4 13 4 9 9 C 4 13 -9 11 -10 -4 Z" fill={petalMid} transform="rotate(250)" />

        {/* Inner Highlight Petals Level 3 */}
        <path d="M -7 -2 C -10 -7 -2 -11 3 -7 C 8 -3 9 3 6 6 C 3 9 -6 8 -7 -2 Z" fill={petalLight} transform="rotate(15)" />
        <path d="M -7 -2 C -10 -7 -2 -11 3 -7 C 8 -3 9 3 6 6 C 3 9 -6 8 -7 -2 Z" fill={petalLight} transform="rotate(135)" />
        
        {/* Core bud spiral */}
        <ellipse cx="0" cy="0" rx="3.5" ry="4" fill={centerColor} transform="rotate(25)" />
        <path d="M -1.5 -1.5 C -2.5 -3 -0.5 -4 1.5 -3.5 C 3.5 -3 3 0 0.5 0.5 C -1.5 1 -1 -1 -1.5 -1.5" fill={petalLight} />
        
        {/* Golden pollens in center */}
        <circle cx="1" cy="-1.5" r="0.75" fill="#FFD54F" />
        <circle cx="-1.5" cy="1" r="0.75" fill="#FFD54F" />
      </motion.g>
    );
  };

  // Rose bud sub-component
  const renderBud = (cx: number, cy: number, angle: number, scale = 1) => {
    let petalColor = color === 'red' ? '#C62828' : color === 'pink' ? '#E91E63' : color === 'yellow' ? '#FFB300' : '#FFFFFF';
    return (
      <g key={`bud-${cx}-${cy}`} transform={`translate(${cx}, ${cy}) rotate(${angle}) scale(${scale})`}>
        {/* Green Sepals */}
        <path d="M -4 4 C -6 -4 0 -12 0 -16 C 0 -12 6 -4 4 4 Z" fill="#2E5227" />
        <path d="M -6 2 C -10 -2 -8 -8 -10 -12 C -6 -6 -4 -2 -6 2 Z" fill="#2E5227" />
        <path d="M 6 2 C 10 -2 8 -8 10 -12 C 6 -6 4 -2 6 2 Z" fill="#2E5227" />
        {/* Colorful Petal Bud sticking out */}
        <path d="M -3 -4 C -5 -10 0 -18 0 -22 C 0 -18 5 -10 3 -4 Z" fill={petalColor} />
        {/* Base receptacle */}
        <circle cx="0" cy="2" r="4.5" fill="#2E5227" />
      </g>
    );
  };

  // Side-dependent paths
  const isLeft = side === 'left';
  
  return (
    <div 
      className={`absolute top-0 bottom-0 ${isLeft ? 'left-0' : 'right-0'} w-14 sm:w-20 md:w-28 lg:w-32 xl:w-36 pointer-events-none z-10 overflow-hidden select-none`}
    >
      <svg 
        viewBox={`0 0 ${isLeft ? '120' : '120'} 900`} 
        className="w-full h-full opacity-60 md:opacity-85 lg:opacity-100 filter drop-shadow-sm" 
        preserveAspectRatio="none"
      >
        <defs>
          <linearGradient id="stem-grad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#2E5227" />
            <stop offset="50%" stopColor="#3E6B34" />
            <stop offset="100%" stopColor="#1C3817" />
          </linearGradient>
        </defs>

        {/* Wavy Organic Climbing Stem */}
        {isLeft ? (
          <>
            {/* Left Vine Path */}
            <motion.path
              d="M 15 0 Q 35 150 20 300 T 40 550 T 15 780 T 30 900"
              fill="none"
              stroke="url(#stem-grad)"
              strokeWidth="3.2"
              strokeLinecap="round"
              initial={{ pathLength: 0 }}
              animate={{ pathLength: 1 }}
              transition={{ duration: 1.8, ease: "easeInOut" }}
            />
            {/* Secondary branches */}
            <path d="M 22 130 Q 55 110 65 115" fill="none" stroke="#2E5227" strokeWidth="2" strokeLinecap="round" />
            <path d="M 23 270 Q -5 290 -8 300" fill="none" stroke="#2E5227" strokeWidth="2" strokeLinecap="round" />
            <path d="M 27 410 Q 60 430 70 425" fill="none" stroke="#2E5227" strokeWidth="2" strokeLinecap="round" />
            <path d="M 33 510 Q 5 530 -2 540" fill="none" stroke="#2E5227" strokeWidth="2" strokeLinecap="round" />
            <path d="M 16 680 Q 50 670 65 680" fill="none" stroke="#2E5227" strokeWidth="2" strokeLinecap="round" />
            <path d="M 21 810 Q -5 830 -8 840" fill="none" stroke="#2E5227" strokeWidth="2" strokeLinecap="round" />

            {/* Thorns (Organic defense) */}
            <path d="M 21 70 L 30 68 L 22 74 Z" fill="#1C3817" />
            <path d="M 26 210 L 35 212 L 25 216 Z" fill="#1C3817" />
            <path d="M 33 480 L 42 478 L 33 484 Z" fill="#1C3817" />
            <path d="M 21 610 L 30 608 L 22 614 Z" fill="#1C3817" />
            <path d="M 23 750 L 32 752 L 23 756 Z" fill="#1C3817" />

            {/* Leaves Spaced out */}
            {renderLeaf(28, 50, 25, 0.85)}
            {renderLeaf(18, 90, -115, 0.75)}
            {renderLeaf(55, 110, -15, 0.9)}
            {renderLeaf(12, 170, 160, 0.8)}
            {renderLeaf(21, 230, 45, 0.85)}
            {renderLeaf(3, 295, 140, 0.85)}
            {renderLeaf(31, 350, -35, 0.9)}
            {renderLeaf(58, 427, 20, 0.85)}
            {renderLeaf(28, 460, -110, 0.8)}
            {renderLeaf(8, 532, 165, 0.9)}
            {renderLeaf(25, 590, 40, 0.85)}
            {renderLeaf(54, 672, -10, 0.9)}
            {renderLeaf(17, 730, 145, 0.8)}
            {renderLeaf(5, 832, 160, 0.85)}
            {renderLeaf(28, 870, -25, 0.9)}

            {/* Buds */}
            {renderBud(65, 115, 60, 0.9)}
            {renderBud(-8, 300, -70, 0.85)}
            {renderBud(-2, 540, -60, 0.9)}
            {renderBud(65, 680, 50, 0.9)}

            {/* Big Beautiful Blooming Roses */}
            {renderRose(25, 150, 1.1)}
            {renderRose(22, 330, 1.25)}
            {renderRose(35, 490, 1.15)}
            {renderRose(20, 640, 1.3)}
            {renderRose(18, 790, 1.25)}
          </>
        ) : (
          <>
            {/* Right Vine Path */}
            <motion.path
              d="M 105 0 Q 85 150 100 300 T 80 550 T 105 780 T 90 900"
              fill="none"
              stroke="url(#stem-grad)"
              strokeWidth="3.2"
              strokeLinecap="round"
              initial={{ pathLength: 0 }}
              animate={{ pathLength: 1 }}
              transition={{ duration: 1.8, ease: "easeInOut" }}
            />
            {/* Secondary branches */}
            <path d="M 98 130 Q 65 110 55 115" fill="none" stroke="#2E5227" strokeWidth="2" strokeLinecap="round" />
            <path d="M 97 270 Q 125 290 128 300" fill="none" stroke="#2E5227" strokeWidth="2" strokeLinecap="round" />
            <path d="M 93 410 Q 60 430 50 425" fill="none" stroke="#2E5227" strokeWidth="2" strokeLinecap="round" />
            <path d="M 87 510 Q 115 530 122 540" fill="none" stroke="#2E5227" strokeWidth="2" strokeLinecap="round" />
            <path d="M 104 680 Q 70 670 55 680" fill="none" stroke="#2E5227" strokeWidth="2" strokeLinecap="round" />
            <path d="M 99 810 Q 125 830 128 840" fill="none" stroke="#2E5227" strokeWidth="2" strokeLinecap="round" />

            {/* Thorns */}
            <path d="M 99 70 L 90 68 L 98 74 Z" fill="#1C3817" />
            <path d="M 94 210 L 85 212 L 95 216 Z" fill="#1C3817" />
            <path d="M 87 480 L 78 478 L 87 484 Z" fill="#1C3817" />
            <path d="M 99 610 L 90 608 L 98 614 Z" fill="#1C3817" />
            <path d="M 97 750 L 88 752 L 97 756 Z" fill="#1C3817" />

            {/* Leaves Spaced out */}
            {renderLeaf(92, 50, 155, 0.85)}
            {renderLeaf(102, 90, -65, 0.75)}
            {renderLeaf(65, 110, -165, 0.9)}
            {renderLeaf(108, 170, 20, 0.8) }
            {renderLeaf(99, 230, 135, 0.85)}
            {renderLeaf(117, 295, 40, 0.85)}
            {renderLeaf(89, 350, -145, 0.9)}
            {renderLeaf(62, 427, 160, 0.85)}
            {renderLeaf(92, 460, -70, 0.8)}
            {renderLeaf(112, 532, 15, 0.9)}
            {renderLeaf(95, 590, 140, 0.85)}
            {renderLeaf(66, 672, -170, 0.9)}
            {renderLeaf(103, 730, 35, 0.8) }
            {renderLeaf(115, 832, 20, 0.85)}
            {renderLeaf(92, 870, -155, 0.9)}

            {/* Buds */}
            {renderBud(55, 115, -60, 0.9)}
            {renderBud(128, 300, 70, 0.85)}
            {renderBud(122, 540, 60, 0.9)}
            {renderBud(55, 680, -50, 0.9)}

            {/* Big Beautiful Blooming Roses */}
            {renderRose(95, 150, 1.1)}
            {renderRose(98, 330, 1.25)}
            {renderRose(85, 490, 1.15)}
            {renderRose(100, 640, 1.3)}
            {renderRose(102, 790, 1.25)}
          </>
        )}
      </svg>
    </div>
  );
};
