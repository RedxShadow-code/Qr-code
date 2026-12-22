import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';

interface Particle {
  id: number;
  x: number;
  y: number;
  size: number;
  duration: number;
  delay: number;
  color: string;
}

export const SattvicParticles: React.FC = () => {
  const [particles, setParticles] = useState<Particle[]>([]);

  useEffect(() => {
    // Generate organic particles for floating prana/saffron effect
    const newParticles = Array.from({ length: 15 }).map((_, i) => ({
      id: i,
      x: Math.random() * 100, // percentage width
      y: Math.random() * 100, // percentage height
      size: Math.random() * 6 + 4, // 4px to 10px
      duration: Math.random() * 15 + 15, // 15s to 30s
      delay: Math.random() * -20, // negative delay so they start immediately at different phases
      color: Math.random() > 0.4 ? 'rgba(200, 101, 10, 0.12)' : 'rgba(184, 134, 11, 0.12)' // saffron or gold
    }));
    setParticles(newParticles);
  }, []);

  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none z-0">
      {/* Drifting Prana Particles */}
      {particles.map((p) => (
        <motion.div
          key={p.id}
          className="absolute rounded-full filter blur-xs"
          style={{
            left: `${p.x}%`,
            top: `${p.y}%`,
            width: p.size,
            height: p.size,
            backgroundColor: p.color,
          }}
          animate={{
            y: ['0vh', '-100vh'],
            x: ['0vw', `${Math.random() > 0.5 ? '5vw' : '-5vw'}`],
            opacity: [0, 0.8, 0.8, 0],
            scale: [0.8, 1.2, 1, 0.8],
          }}
          transition={{
            duration: p.duration,
            repeat: Infinity,
            delay: p.delay,
            ease: 'linear',
          }}
        />
      ))}

      {/* Floating abstract gold mandala outlines */}
      <motion.div
        className="absolute -top-40 -left-40 w-96 h-96 opacity-[0.03] text-gold pointer-events-none"
        animate={{ rotate: 360 }}
        transition={{ duration: 120, repeat: Infinity, ease: 'linear' }}
      >
        <svg viewBox="0 0 100 100" className="w-full h-full fill-none stroke-current" strokeWidth="0.8">
          <circle cx="50" cy="50" r="45" strokeDasharray="2,2" />
          <circle cx="50" cy="50" r="30" />
          {Array.from({ length: 12 }).map((_, i) => {
            const angle = (i * 360) / 12;
            return (
              <line
                key={i}
                x1="50"
                y1="50"
                x2={50 + 45 * Math.cos((angle * Math.PI) / 180)}
                y2={50 + 45 * Math.sin((angle * Math.PI) / 180)}
              />
            );
          })}
        </svg>
      </motion.div>

      <motion.div
        className="absolute -bottom-40 -right-40 w-96 h-96 opacity-[0.03] text-saffron pointer-events-none"
        animate={{ rotate: -360 }}
        transition={{ duration: 150, repeat: Infinity, ease: 'linear' }}
      >
        <svg viewBox="0 0 100 100" className="w-full h-full fill-none stroke-current" strokeWidth="0.8">
          <circle cx="50" cy="50" r="45" strokeDasharray="3,3" />
          <circle cx="50" cy="50" r="35" />
          {Array.from({ length: 16 }).map((_, i) => {
            const angle = (i * 360) / 16;
            return (
              <line
                key={i}
                x1="50"
                y1="50"
                x2={50 + 45 * Math.cos((angle * Math.PI) / 180)}
                y2={50 + 45 * Math.sin((angle * Math.PI) / 180)}
              />
            );
          })}
        </svg>
      </motion.div>
    </div>
  );
};
