import React from 'react';
import { motion } from 'framer-motion';

export const LotusDivider: React.FC = () => {
  return (
    <div id="lotus-divider-container" className="flex justify-center items-center my-14 py-4 select-none relative w-full overflow-hidden">
      
      {/* LEFT BANSURI (FLUTE) */}
      <div className="flex-1 flex justify-end items-center max-w-[140px] sm:max-w-[360px] md:max-w-[480px] lg:max-w-[700px] xl:max-w-[900px]">
        <svg 
          width="280" 
          height="62" 
          viewBox="0 0 280 62" 
          fill="none" 
          className="w-full h-auto overflow-visible select-none filter drop-shadow-sm"
        >
          <defs>
            <linearGradient id="bamboo-grad-left" x1="280" y1="0" x2="0" y2="0">
              <stop offset="0%" stopColor="#EDE0C4" />
              <stop offset="65%" stopColor="#D4AF37" />
              <stop offset="100%" stopColor="#B8860B" />
            </linearGradient>
          </defs>
          
          {/* Main bamboo flute body - rolls out from right (near lotus) to left */}
          <motion.rect
            y="20"
            height="5"
            rx="2.5"
            fill="url(#bamboo-grad-left)"
            stroke="#A0500A"
            strokeWidth="0.75"
            initial={{ width: 0, x: 275 }}
            whileInView={{ width: 265, x: 10 }}
            viewport={{ once: true }}
            transition={{ duration: 1.4, ease: "easeOut", delay: 0.15 }}
          />

          {/* Flute finger holes */}
          <motion.g
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true }}
            transition={{ delay: 0.9, duration: 0.4 }}
          >
            <circle cx="65" cy="22.5" r="1.5" fill="#5C2E0B" />
            <circle cx="95" cy="22.5" r="1.5" fill="#5C2E0B" />
            <circle cx="125" cy="22.5" r="1.5" fill="#5C2E0B" />
            <circle cx="155" cy="22.5" r="1.5" fill="#5C2E0B" />
            <circle cx="185" cy="22.5" r="1.5" fill="#5C2E0B" />
            <circle cx="215" cy="22.5" r="1.5" fill="#5C2E0B" />
            <circle cx="245" cy="22.5" r="1.5" fill="#5C2E0B" />
            <circle cx="25" cy="22.5" r="1.8" fill="#5C2E0B" className="opacity-80" /> {/* Blow hole */}
          </motion.g>

          {/* Saffron/Red decorative threads wrapped around the flute */}
          <motion.g
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true }}
            transition={{ delay: 0.7, duration: 0.4 }}
          >
            <rect x="20" y="19.5" width="4" height="6.5" fill="#C8650A" rx="0.5" />
            <rect x="29" y="19.5" width="2" height="6.5" fill="#A0500A" rx="0.5" />
            <rect x="255" y="19.5" width="4" height="6.5" fill="#C8650A" rx="0.5" />
            <rect x="262" y="19.5" width="2" height="6.5" fill="#A0500A" rx="0.5" />
          </motion.g>

          {/* Hanging Tassels and Peacock Feather on the Left Outer Tip */}
          <motion.g
            initial={{ scale: 0, opacity: 0, originX: "15px", originY: "22px" }}
            whileInView={{ scale: 1, opacity: 1 }}
            viewport={{ once: true }}
            transition={{ type: "spring", stiffness: 120, damping: 14, delay: 1.0 }}
          >
            {/* Silk string hanging down */}
            <path d="M 15 22 Q 8 30 12 39" stroke="#C8650A" strokeWidth="1.2" fill="none" strokeLinecap="round" />
            
            {/* Glowing Golden Bead */}
            <circle cx="12" cy="39" r="2.5" fill="#B8860B" />
            
            {/* Peacock Feather */}
            {/* Feather stem */}
            <path d="M 12 39 Q 6 45 2 51" stroke="#3A6632" strokeWidth="1" fill="none" />
            {/* Gorgeous colorful peacock eye */}
            <g transform="translate(2, 51) rotate(-35)">
              <ellipse cx="0" cy="0" rx="5.5" ry="8.5" fill="#3A6632" /> {/* Forest Green */}
              <ellipse cx="0" cy="0" rx="4" ry="6" fill="#B8860B" /> {/* Golden Halo */}
              <ellipse cx="0" cy="0" rx="2.2" ry="3.8" fill="#007791" /> {/* Turquoise Blue */}
              <circle cx="0" cy="1" r="1.4" fill="#0B132B" /> {/* Deep Krishna Blue Eye */}
            </g>
          </motion.g>
        </svg>
      </div>

      {/* CENTER LOTUS FLOWER */}
      <div className="mx-3 sm:mx-6 relative shrink-0">
        <motion.div
          className="absolute -inset-2 bg-saffron/8 rounded-full blur-xs -z-1"
          animate={{ scale: [1, 1.15, 1] }}
          transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
        />
        <svg
          id="lotus-svg"
          width="50"
          height="50"
          viewBox="0 0 100 100"
          fill="none"
          stroke="#C8650A"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="overflow-visible filter drop-shadow-sm sm:w-[56px] sm:h-[56px]"
        >
          {/* Left Side Petals */}
          <motion.path
            id="lotus-petal-1"
            d="M50,80 C35,70 20,65 15,50 C10,35 25,30 50,80 Z"
            initial={{ pathLength: 0 }}
            whileInView={{ pathLength: 1 }}
            viewport={{ once: true }}
            transition={{ duration: 1.2, ease: "easeInOut" }}
          />
          {/* Right Side Petals */}
          <motion.path
            id="lotus-petal-2"
            d="M50,80 C65,70 80,65 85,50 C90,35 75,30 50,80 Z"
            initial={{ pathLength: 0 }}
            whileInView={{ pathLength: 1 }}
            viewport={{ once: true }}
            transition={{ duration: 1.2, ease: "easeInOut", delay: 0.1 }}
          />
          {/* Inner Left Petals */}
          <motion.path
            id="lotus-petal-3"
            d="M50,80 C30,65 30,55 35,40 C40,25 45,25 50,80 Z"
            initial={{ pathLength: 0 }}
            whileInView={{ pathLength: 1 }}
            viewport={{ once: true }}
            transition={{ duration: 1.2, ease: "easeInOut", delay: 0.2 }}
          />
          {/* Inner Right Petals */}
          <motion.path
            id="lotus-petal-4"
            d="M50,80 C70,65 70,55 65,40 C60,25 55,25 50,80 Z"
            initial={{ pathLength: 0 }}
            whileInView={{ pathLength: 1 }}
            viewport={{ once: true }}
            transition={{ duration: 1.2, ease: "easeInOut", delay: 0.3 }}
          />
          {/* Center Petal */}
          <motion.path
            id="lotus-petal-5"
            d="M50,80 C40,55 42,40 50,20 C58,40 60,55 50,80 Z"
            initial={{ pathLength: 0 }}
            whileInView={{ pathLength: 1 }}
            viewport={{ once: true }}
            transition={{ duration: 1.2, ease: "easeInOut", delay: 0.4 }}
          />
          {/* Small Bottom base / leaves */}
          <motion.path
            id="lotus-leaf-left"
            d="M50,80 C40,82 25,78 30,85 C35,90 48,85 50,80 Z"
            initial={{ pathLength: 0 }}
            whileInView={{ pathLength: 1 }}
            viewport={{ once: true }}
            transition={{ duration: 1, ease: "easeInOut", delay: 0.5 }}
          />
          <motion.path
            id="lotus-leaf-right"
            d="M50,80 C60,82 75,78 70,85 C65,90 52,85 50,80 Z"
            initial={{ pathLength: 0 }}
            whileInView={{ pathLength: 1 }}
            viewport={{ once: true }}
            transition={{ duration: 1, ease: "easeInOut", delay: 0.5 }}
          />
        </svg>
      </div>

      {/* RIGHT BANSURI (FLUTE) */}
      <div className="flex-1 flex justify-start items-center max-w-[140px] sm:max-w-[360px] md:max-w-[480px] lg:max-w-[700px] xl:max-w-[900px]">
        <svg 
          width="280" 
          height="62" 
          viewBox="0 0 280 62" 
          fill="none" 
          className="w-full h-auto overflow-visible select-none filter drop-shadow-sm"
        >
          <defs>
            <linearGradient id="bamboo-grad-right" x1="0" y1="0" x2="280" y2="0">
              <stop offset="0%" stopColor="#EDE0C4" />
              <stop offset="65%" stopColor="#D4AF37" />
              <stop offset="100%" stopColor="#B8860B" />
            </linearGradient>
          </defs>
          
          {/* Main bamboo flute body - rolls out from left (near lotus) to right */}
          <motion.rect
            x="5"
            y="20"
            height="5"
            rx="2.5"
            fill="url(#bamboo-grad-right)"
            stroke="#A0500A"
            strokeWidth="0.75"
            initial={{ width: 0 }}
            whileInView={{ width: 265 }}
            viewport={{ once: true }}
            transition={{ duration: 1.4, ease: "easeOut", delay: 0.15 }}
          />

          {/* Flute finger holes */}
          <motion.g
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true }}
            transition={{ delay: 0.9, duration: 0.4 }}
          >
            <circle cx="35" cy="22.5" r="1.5" fill="#5C2E0B" />
            <circle cx="65" cy="22.5" r="1.5" fill="#5C2E0B" />
            <circle cx="95" cy="22.5" r="1.5" fill="#5C2E0B" />
            <circle cx="125" cy="22.5" r="1.5" fill="#5C2E0B" />
            <circle cx="155" cy="22.5" r="1.5" fill="#5C2E0B" />
            <circle cx="185" cy="22.5" r="1.5" fill="#5C2E0B" />
            <circle cx="215" cy="22.5" r="1.5" fill="#5C2E0B" />
            <circle cx="255" cy="22.5" r="1.8" fill="#5C2E0B" className="opacity-80" /> {/* Blow hole */}
          </motion.g>

          {/* Saffron/Red decorative threads wrapped around the flute */}
          <motion.g
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true }}
            transition={{ delay: 0.7, duration: 0.4 }}
          >
            <rect x="18" y="19.5" width="4" height="6.5" fill="#C8650A" rx="0.5" />
            <rect x="25" y="19.5" width="2" height="6.5" fill="#A0500A" rx="0.5" />
            <rect x="250" y="19.5" width="4" height="6.5" fill="#C8650A" rx="0.5" />
            <rect x="257" y="19.5" width="2" height="6.5" fill="#A0500A" rx="0.5" />
          </motion.g>

          {/* Hanging Tassels and Peacock Feather on the Right Outer Tip */}
          <motion.g
            initial={{ scale: 0, opacity: 0, originX: "265px", originY: "22px" }}
            whileInView={{ scale: 1, opacity: 1 }}
            viewport={{ once: true }}
            transition={{ type: "spring", stiffness: 120, damping: 14, delay: 1.0 }}
          >
            {/* Silk string hanging down */}
            <path d="M 265 22 Q 272 30 268 39" stroke="#C8650A" strokeWidth="1.2" fill="none" strokeLinecap="round" />
            
            {/* Glowing Golden Bead */}
            <circle cx="268" cy="39" r="2.5" fill="#B8860B" />
            
            {/* Peacock Feather */}
            {/* Feather stem */}
            <path d="M 265 39 Q 274 45 278 51" stroke="#3A6632" strokeWidth="1" fill="none" />
            {/* Gorgeous colorful peacock eye */}
            <g transform="translate(278, 51) rotate(35)">
              <ellipse cx="0" cy="0" rx="5.5" ry="8.5" fill="#3A6632" /> {/* Forest Green */}
              <ellipse cx="0" cy="0" rx="4" ry="6" fill="#B8860B" /> {/* Golden Halo */}
              <ellipse cx="0" cy="0" rx="2.2" ry="3.8" fill="#007791" /> {/* Turquoise Blue */}
              <circle cx="0" cy="1" r="1.4" fill="#0B132B" /> {/* Deep Krishna Blue Eye */}
            </g>
          </motion.g>
        </svg>
      </div>

    </div>
  );
};
