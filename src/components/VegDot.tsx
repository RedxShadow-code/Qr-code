import React from 'react';
import { Leaf } from 'lucide-react';

export type DietaryType = 'veg' | 'non-veg' | 'egg' | 'vegan' | 'jain';

interface VegDotProps {
  type?: DietaryType | string;
  tags?: string[];
  className?: string;
  showLabel?: boolean;
}

export const VegDot: React.FC<VegDotProps> = ({ 
  type, 
  tags = [], 
  className = '', 
  showLabel = false 
}) => {
  // Determine dietary type from explicit prop or tags
  let derivedType: DietaryType = 'veg';

  if (type) {
    derivedType = type as DietaryType;
  } else if (Array.isArray(tags) && tags.length > 0) {
    const lowerTags = tags.map(t => String(t).toLowerCase());
    if (lowerTags.includes('non-veg') || lowerTags.includes('nonveg') || lowerTags.includes('meat') || lowerTags.includes('chicken') || lowerTags.includes('mutton') || lowerTags.includes('seafood')) {
      derivedType = 'non-veg';
    } else if (lowerTags.includes('egg') || lowerTags.includes('eggetarian')) {
      derivedType = 'egg';
    } else if (lowerTags.includes('vegan') || lowerTags.includes('plant-based')) {
      derivedType = 'vegan';
    } else if (lowerTags.includes('jain') || lowerTags.includes('jain-friendly')) {
      derivedType = 'jain';
    } else {
      derivedType = 'veg';
    }
  }

  if (derivedType === 'non-veg') {
    return (
      <div className={`inline-flex items-center gap-1.5 ${className}`}>
        <div 
          id="non-veg-dot-container"
          className="inline-flex items-center justify-center border-2 border-red-700 w-4 h-4 p-[2px] bg-white rounded-xs select-none shadow-2xs"
          title="Non-Vegetarian"
        >
          <div className="w-0 h-0 border-l-[3.5px] border-l-transparent border-r-[3.5px] border-r-transparent border-b-[6px] border-b-red-700" />
        </div>
        {showLabel && <span className="text-[11px] font-dm font-bold text-red-800">Non-Veg</span>}
      </div>
    );
  }

  if (derivedType === 'egg') {
    return (
      <div className={`inline-flex items-center gap-1.5 ${className}`}>
        <div 
          id="egg-dot-container"
          className="inline-flex items-center justify-center border-2 border-amber-600 w-4 h-4 p-[2px] bg-white rounded-xs select-none shadow-2xs"
          title="Contains Egg"
        >
          <div className="w-2 h-2 rounded-full bg-amber-600" />
        </div>
        {showLabel && <span className="text-[11px] font-dm font-bold text-amber-800">Egg</span>}
      </div>
    );
  }

  if (derivedType === 'vegan') {
    return (
      <div className={`inline-flex items-center gap-1.5 ${className}`}>
        <div 
          id="vegan-dot-container"
          className="inline-flex items-center justify-center border-2 border-emerald-600 w-4 h-4 p-[1px] bg-emerald-50 rounded-xs select-none shadow-2xs"
          title="100% Plant-Based Vegan"
        >
          <Leaf className="w-2.5 h-2.5 text-emerald-700 fill-emerald-600" />
        </div>
        {showLabel && <span className="text-[11px] font-dm font-bold text-emerald-800">100% Vegan</span>}
      </div>
    );
  }

  if (derivedType === 'jain') {
    return (
      <div className={`inline-flex items-center gap-1.5 ${className}`}>
        <div 
          id="jain-dot-container"
          className="inline-flex items-center justify-center border-2 border-forest w-4 h-4 p-[2px] bg-white rounded-xs select-none shadow-2xs"
          title="Strictly Jain (No Root Veg)"
        >
          <div className="w-2 h-2 rounded-full bg-forest animate-pulse" />
        </div>
        {showLabel && <span className="text-[11px] font-dm font-bold text-forest">Jain</span>}
      </div>
    );
  }

  // Default: Pure Veg
  return (
    <div className={`inline-flex items-center gap-1.5 ${className}`}>
      <div 
        id="veg-dot-container"
        className="inline-flex items-center justify-center border-2 border-forest w-4 h-4 p-[2px] bg-white rounded-xs select-none shadow-2xs"
        title="Pure Vegetarian"
      >
        <div id="veg-dot-inner" className="w-2 h-2 rounded-full bg-forest animate-pulse" />
      </div>
      {showLabel && <span className="text-[11px] font-dm font-bold text-forest">Veg</span>}
    </div>
  );
};
