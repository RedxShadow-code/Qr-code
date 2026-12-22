import React, { useEffect, useState } from 'react';
import { motion, useMotionValue, useSpring } from 'framer-motion';

export const CustomCursor: React.FC = () => {
  const [isHovered, setIsHovered] = useState(false);
  const [isClicked, setIsClicked] = useState(false);
  const [isHidden, setIsHidden] = useState(true);
  const [isMobile, setIsMobile] = useState(false);

  // Position of core dot
  const mouseX = useMotionValue(-100);
  const mouseY = useMotionValue(-100);

  // Trailing ring with smooth springs
  const trailingX = useSpring(mouseX, { damping: 28, stiffness: 220, mass: 0.5 });
  const trailingY = useSpring(mouseY, { damping: 28, stiffness: 220, mass: 0.5 });

  useEffect(() => {
    // Detect mobile / touch devices to disable custom cursor safely
    const checkMobile = () => {
      const isTouch = window.matchMedia('(pointer: coarse)').matches;
      setIsMobile(isTouch);
    };

    checkMobile();
    window.addEventListener('resize', checkMobile);

    const handleMouseMove = (e: MouseEvent) => {
      mouseX.set(e.clientX);
      mouseY.set(e.clientY);
      if (isHidden) setIsHidden(false);
    };

    const handleMouseLeave = () => {
      setIsHidden(true);
    };

    const handleMouseEnter = () => {
      setIsHidden(false);
    };

    const handleMouseDown = () => setIsClicked(true);
    const handleMouseUp = () => setIsClicked(false);

    // Listen to hover states on interactive elements
    const handleInteractives = () => {
      const interactives = document.querySelectorAll(
        'button, a, input, select, textarea, [role="button"], .cursor-pointer'
      );
      
      const onEnter = () => setIsHovered(true);
      const onLeave = () => setIsHovered(false);

      interactives.forEach((el) => {
        el.addEventListener('mouseenter', onEnter);
        el.addEventListener('mouseleave', onLeave);
      });

      return () => {
        interactives.forEach((el) => {
          el.removeEventListener('mouseenter', onEnter);
          el.removeEventListener('mouseleave', onLeave);
        });
      };
    };

    window.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseleave', handleMouseLeave);
    document.addEventListener('mouseenter', handleMouseEnter);
    window.addEventListener('mousedown', handleMouseDown);
    window.addEventListener('mouseup', handleMouseUp);
    
    // Setup listeners initially and on DOM mutations
    const cleanInteractives = handleInteractives();

    const observer = new MutationObserver(() => {
      handleInteractives();
    });

    observer.observe(document.body, { childList: true, subtree: true });

    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseleave', handleMouseLeave);
      document.removeEventListener('mouseenter', handleMouseEnter);
      window.removeEventListener('mousedown', handleMouseDown);
      window.removeEventListener('mouseup', handleMouseUp);
      window.removeEventListener('resize', checkMobile);
      cleanInteractives();
      observer.disconnect();
    };
  }, [mouseX, mouseY, isHidden]);

  if (isMobile || isHidden) {
    return null;
  }

  return (
    <>
      {/* 1. Core Pointer Pearl - Glowing Saffron Point */}
      <motion.div
        className="fixed top-0 left-0 w-3 h-3 bg-saffron rounded-full pointer-events-none z-[10000] shadow-[0_0_8px_rgba(200,101,10,0.85)]"
        style={{
          x: mouseX,
          y: mouseY,
          translateX: '-50%',
          translateY: '-50%',
        }}
        animate={{
          scale: isClicked ? 0.6 : isHovered ? 1.4 : 1,
        }}
        transition={{ type: 'spring', stiffness: 450, damping: 20 }}
      />

      {/* 2. Custom Spring-Trailing Glowing Mandala/Lotus Ring */}
      <motion.div
        className="fixed top-0 left-0 pointer-events-none z-[9999] flex items-center justify-center"
        style={{
          x: trailingX,
          y: trailingY,
          translateX: '-50%',
          translateY: '-50%',
          width: isHovered ? 52 : 24,
          height: isHovered ? 52 : 24,
        }}
      >
        {/* Outer dotted golden circle */}
        <motion.div
          className="absolute inset-0 rounded-full border-2 border-dashed border-gold/70"
          animate={{
            rotate: isHovered ? 360 : 0,
            scale: isHovered ? 1.15 : 1,
            borderColor: isHovered ? 'rgba(184, 134, 11, 0.95)' : 'rgba(184, 134, 11, 0.45)',
          }}
          transition={{
            rotate: isHovered 
              ? { repeat: Infinity, duration: 8, ease: "linear" }
              : { duration: 0.4 },
            scale: { type: 'spring', stiffness: 300, damping: 22 },
            borderColor: { duration: 0.2 }
          }}
        />

        {/* Inner thin rotating rings for mandala aesthetic */}
        <motion.div
          className="absolute inset-[3px] rounded-full border border-saffron/40"
          animate={{
            rotate: isHovered ? -360 : 0,
            scale: isHovered ? 0.92 : 0.75,
            opacity: isHovered ? 0.8 : 0,
          }}
          transition={{
            rotate: isHovered 
              ? { repeat: Infinity, duration: 12, ease: "linear" }
              : { duration: 0.4 },
            scale: { type: 'spring', stiffness: 300, damping: 22 },
            opacity: { duration: 0.2 }
          }}
        />
        
        {/* Sun/Lotus Rays emitting outward on hover */}
        {isHovered && (
          <div className="absolute inset-0 flex items-center justify-center">
            {[0, 45, 90, 135, 180, 225, 270, 315].map((angle) => (
              <div
                key={angle}
                className="absolute w-1.5 h-[1.2px] bg-gold/60"
                style={{
                  transform: `rotate(${angle}deg) translate(28px)`,
                }}
              />
            ))}
          </div>
        )}
      </motion.div>
    </>
  );
};
