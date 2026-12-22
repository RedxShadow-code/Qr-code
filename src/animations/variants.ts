import { Variants } from 'framer-motion';

export const fadeUpWord: Variants = {
  hidden: { opacity: 0, y: 30 },
  visible: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: { delay: i * 0.08, duration: 0.6, ease: 'easeOut' }
  })
};

export const fadeUpCard: Variants = {
  hidden: { opacity: 0, y: 50 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.85, ease: [0.16, 1, 0.3, 1] }
  }
};

export const fadeIn: Variants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { duration: 0.85, ease: [0.16, 1, 0.3, 1] } }
};

export const slideUpPanel: Variants = {
  hidden: { y: '100%', opacity: 0 },
  visible: { y: 0, opacity: 1, transition: { duration: 0.6, ease: [0.16, 1, 0.3, 1] } },
  exit: { y: '100%', opacity: 0, transition: { duration: 0.45, ease: [0.16, 1, 0.3, 1] } }
};

export const heartbeat = {
  scale: [1, 1.12, 1],
  transition: { duration: 1.4, repeat: Infinity, ease: 'easeInOut' }
} as any;

export const countUp = (target: number) => ({
  from: 0,
  to: target,
  duration: 2,
  ease: 'easeOut'
});
