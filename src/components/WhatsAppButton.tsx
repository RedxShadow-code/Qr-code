import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { heartbeat } from '../animations/variants';
import { useMenu } from '../context/MenuContext';

export const WhatsAppButton: React.FC = () => {
  const { whatsappNumber } = useMenu();
  const [isDishModalOpen, setIsDishModalOpen] = useState(false);

  useEffect(() => {
    const handleToggle = (e: Event) => {
      const customEvent = e as CustomEvent<{ open: boolean }>;
      setIsDishModalOpen(Boolean(customEvent?.detail?.open));
    };

    window.addEventListener('dish-modal-toggle', handleToggle);
    // Check initial state from body class
    if (document.body.classList.contains('dish-modal-active')) {
      setIsDishModalOpen(true);
    }

    return () => {
      window.removeEventListener('dish-modal-toggle', handleToggle);
    };
  }, []);

  if (isDishModalOpen) {
    return null;
  }

  const cleanNumber = whatsappNumber.replace(/[^0-9]/g, '');
  const whatsappUrl = `https://wa.me/${cleanNumber}?text=Hello%20Sri%20Harivansh%20Kitchens%2C%20I%20would%20like%20to%20place%20an%20order`;

  return (
    <AnimatePresence>
      <motion.a
        id="whatsapp-floating-button"
        href={whatsappUrl}
        target="_blank"
        rel="noopener noreferrer"
        initial={{ scale: 0, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0, opacity: 0 }}
        className="fixed bottom-6 right-6 z-40 flex items-center justify-center w-14 h-14 bg-[#25D366] text-white rounded-full shadow-lg hover:shadow-2xl transition-shadow cursor-pointer"
        whileHover={{ scale: 1.15 }}
        whileTap={{ scale: 0.95 }}
        title="Chat with us on WhatsApp"
      >
        <svg 
          id="whatsapp-icon-svg"
          viewBox="0 0 24 24" 
          className="w-8 h-8 fill-current"
          xmlns="http://www.w3.org/2000/svg"
        >
          <path d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946C.06 5.348 5.397.01 12.008.01c3.202.001 6.212 1.246 8.477 3.514 2.266 2.268 3.507 5.28 3.505 8.484-.004 6.657-5.34 11.997-11.953 11.997-2.005-.001-3.973-.502-5.724-1.455L0 24zm6.59-4.846c1.66.986 3.288 1.479 4.884 1.48 5.532 0 10.027-4.482 10.03-9.986.002-2.67-1.018-5.18-2.87-7.033C16.84 1.762 14.34 1.72 11.67 1.72C6.165 1.72 1.671 6.202 1.668 11.706c-.001 1.636.452 3.218 1.348 4.625l-1.02 3.723 3.824-1.002c1.47.79 2.87 1.102 4.24 1.102z" />
        </svg>
      </motion.a>
    </AnimatePresence>
  );
};
