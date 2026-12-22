import React from 'react';
import { Utensils } from 'lucide-react';

interface AnimatedCutleryProps {
  className?: string;
  size?: number | string;
}

/**
 * AnimatedCutlery renders the signature fork & spoon icon with a playful,
 * smooth tilt/rotate & scale animation when its parent (with `.group`) is hovered.
 */
export const AnimatedCutlery: React.FC<AnimatedCutleryProps> = ({
  className = 'w-4 h-4',
  size
}) => {
  return (
    <Utensils
      size={size}
      className={`${className} group-hover:rotate-12 group-hover:scale-110 transition-transform duration-300 ease-out shrink-0`}
    />
  );
};

export default AnimatedCutlery;
