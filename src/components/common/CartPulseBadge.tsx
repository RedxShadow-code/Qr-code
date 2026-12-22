import React from 'react';
import { motion, useReducedMotion } from 'framer-motion';

interface CartPulseBadgeProps {
  count: number;
  pulseKey?: number;
  variant?: 'saffron' | 'light';
  className?: string;
  testId?: string;
}

/**
 * Animated cart count badge that performs a smooth bouncing pulse and subtle ring
 * glow whenever items are added or updated in the cart.
 */
export const CartPulseBadge: React.FC<CartPulseBadgeProps> = ({
  count,
  pulseKey = 0,
  variant = 'saffron',
  className = '',
  testId = 'cart-pulse-badge',
}) => {
  const prefersReducedMotion = useReducedMotion();
  const animationKey = `${pulseKey}-${count}`;

  const colorClass =
    variant === 'light'
      ? 'bg-white text-charcoal ring-white/50'
      : 'bg-saffron-600 text-white ring-saffron-400';

  const ringClass = variant === 'light' ? 'border-white/70' : 'border-saffron-400';

  if (count <= 0) return null;

  return (
    <span className={`relative inline-flex items-center justify-center ${className}`}>
      {pulseKey > 0 && !prefersReducedMotion && (
        <motion.span
          key={`ring-${animationKey}`}
          aria-hidden="true"
          initial={{ scale: 1, opacity: 0.75 }}
          animate={{ scale: 2.05, opacity: 0 }}
          transition={{ duration: 0.55, ease: 'easeOut' }}
          className={`pointer-events-none absolute inset-0 rounded-full border-2 ${ringClass}`}
        />
      )}
      <motion.span
        key={animationKey}
        data-testid={testId}
        data-pulse-seq={pulseKey}
        initial={prefersReducedMotion || pulseKey === 0 ? false : { scale: 0.9, y: 0 }}
        animate={
          prefersReducedMotion || pulseKey === 0
            ? { scale: 1, y: 0 }
            : { scale: [1, 1.38, 0.9, 1.18, 1], y: [0, -5, 0, -2, 0] }
        }
        transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
        className={`inline-flex h-4 min-w-[16px] px-1 items-center justify-center rounded-full text-[10px] font-bold shadow-xs tabular-nums ${colorClass}`}
      >
        {count}
      </motion.span>
    </span>
  );
};
