import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Search, CheckCircle2, Clock, ChefHat, PackageCheck, ShieldCheck, Sparkles, MessageSquare, RefreshCw } from 'lucide-react';
import { useMenu, OrderStatus } from '../context/MenuContext';
import { JaliTexture } from './JaliTexture';

interface OrderTrackerModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const OrderTrackerModal: React.FC<OrderTrackerModalProps> = ({ isOpen, onClose }) => {
  const { activeOrderId, orderStatus, setOrderStatus, startOrderTracking, whatsappNumber, activeTenant, websiteConfig } = useMenu();
  const displayName = activeTenant?.name || websiteConfig?.restaurantName || 'Restaurant Kitchen';
  const isSattvicOutlet =
    activeTenant?.id === 'sri-harivansh' ||
    activeTenant?.slug === 'sri-harivansh' ||
    websiteConfig?.dietaryModel === 'pure-sattvic';
  const [inputId, setInputId] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (activeOrderId) {
      setInputId(activeOrderId);
    }
  }, [activeOrderId]);

  const handleTrackSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    const cleanId = inputId.trim().toUpperCase();
    if (!cleanId) {
      setErrorMsg('Please enter your WhatsApp Track ID (e.g., SHK-582910).');
      return;
    }
    // If no active order or user enters a new ID, start tracking this ID
    startOrderTracking(cleanId);
  };

  const cleanWhatsApp = whatsappNumber.replace(/[^0-9]/g, '');

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          {/* Backdrop overlay */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/75 backdrop-blur-xs cursor-default"
          />

          {/* Modal Box */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            transition={{ type: 'spring', duration: 0.5 }}
            className="relative w-full max-w-xl bg-white rounded-3xl shadow-2xl overflow-hidden border border-gold/40 z-10 max-h-[90vh] flex flex-col"
          >
            {/* Decorative Header */}
            <div className="relative bg-charcoal text-parchment p-6 overflow-hidden border-b border-gold/30">
              <JaliTexture className="opacity-15" />
              <button
                onClick={onClose}
                className="absolute top-5 right-5 p-2 rounded-full bg-white/10 hover:bg-white/20 text-parchment transition-all cursor-pointer z-20"
                aria-label="Close modal"
              >
                <X className="w-5 h-5" />
              </button>
              <div className="relative z-10 flex items-center gap-3">
                <div className="w-12 h-12 rounded-2xl bg-saffron/20 border border-saffron flex items-center justify-center text-saffron shrink-0 shadow-inner">
                  <Search className="w-6 h-6" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-mono uppercase tracking-widest bg-saffron/30 text-saffron px-2 py-0.5 rounded font-bold">
                      WhatsApp Live Tracker
                    </span>
                  </div>
                  <h3 className="text-2xl font-yatra text-white mt-1">Order Status & Track ID</h3>
                </div>
              </div>
            </div>

            {/* Scrollable Content */}
            <div className="p-6 overflow-y-auto space-y-6">
              {/* Compliance Info Banner */}
              <div className="p-4 bg-forest/5 border border-forest/20 rounded-2xl flex items-start gap-3.5">
                <ShieldCheck className="w-5 h-5 text-forest shrink-0 mt-0.5" />
                <div className="space-y-1 text-xs font-dm text-charcoal/90 leading-relaxed">
                  <p className="font-bold text-forest text-sm">No Account or Login Required</p>
                  <p>
                    In accordance with government data privacy & digital simplicity regulations, we have removed user account logins. Every order placed via WhatsApp receives a unique <strong>Track ID</strong> sent directly to your chat for instant, anonymous real-time status updates.
                  </p>
                </div>
              </div>

              {/* Track ID Search Form */}
              <form onSubmit={handleTrackSubmit} className="space-y-2">
                <label className="block text-xs font-dm font-bold uppercase tracking-wider text-charcoal/70">
                  Enter WhatsApp Track ID
                </label>
                <div className="flex gap-2.5">
                  <div className="relative flex-1">
                    <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted" />
                    <input
                      type="text"
                      value={inputId}
                      onChange={(e) => setInputId(e.target.value)}
                      placeholder="e.g. SHK-582910"
                      className="w-full pl-10 pr-4 py-3 bg-parchment-light border border-gold/40 rounded-xl font-dm text-sm focus:border-saffron focus:outline-hidden text-charcoal font-medium uppercase placeholder:normal-case"
                    />
                  </div>
                  <button
                    type="submit"
                    className="px-6 py-3 bg-saffron hover:bg-saffron-dark text-white rounded-xl text-xs font-dm font-bold tracking-wide uppercase shadow-sm hover:shadow transition-all cursor-pointer flex items-center gap-2 shrink-0"
                  >
                    <span>Track Order</span>
                  </button>
                </div>
                {errorMsg && <p className="text-xs text-red-600 font-dm">{errorMsg}</p>}
              </form>

              {/* Active Tracking Timeline Display */}
              {orderStatus !== 'none' && activeOrderId ? (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="bg-parchment/60 border border-gold/40 rounded-2xl p-5 space-y-6 shadow-inner"
                >
                  <div className="flex items-center justify-between border-b border-gold/20 pb-3">
                    <div>
                      <span className="text-[10px] font-dm uppercase font-bold text-muted block">Active Tracking Number</span>
                      <span className="text-lg font-mono font-bold text-saffron">{activeOrderId}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="flex h-2.5 w-2.5 relative">
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-forest opacity-75"></span>
                        <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-forest"></span>
                      </span>
                      <span className="text-xs font-dm font-bold text-forest uppercase tracking-wide">
                        {orderStatus === 'received' && 'Order Received'}
                        {orderStatus === 'preparing' && (isSattvicOutlet ? 'Cooking in Prana Window' : 'Preparing Fresh in Kitchen')}
                        {orderStatus === 'delivered' && 'Delivered / Ready'}
                      </span>
                    </div>
                  </div>

                  {/* 3-Step Visual Progress Stepper */}
                  <div className="space-y-4">
                    <div className="relative py-3">
                      {/* Connector Line */}
                      <div className="absolute top-[30px] left-[15%] right-[15%] h-1 bg-gold/20 rounded-full" />
                      <motion.div
                        className="absolute top-[30px] left-[15%] h-1 bg-forest rounded-full"
                        initial={{ width: '0%' }}
                        animate={{
                          width:
                            orderStatus === 'received' ? '0%' :
                            orderStatus === 'preparing' ? '50%' :
                            orderStatus === 'delivered' ? '100%' : '0%'
                        }}
                        transition={{ duration: 0.5 }}
                      />

                      <div className="relative flex justify-between items-center">
                        {/* Stage 1 */}
                        <div className="flex flex-col items-center gap-2 w-28 text-center">
                          <div className={`w-12 h-12 rounded-full flex items-center justify-center border-2 transition-all duration-300 ${
                            orderStatus === 'received' || orderStatus === 'preparing' || orderStatus === 'delivered'
                              ? 'bg-forest text-white border-forest shadow-md'
                              : 'bg-white text-muted border-gold/30'
                          }`}>
                            <Clock className="w-6 h-6" />
                          </div>
                          <div>
                            <p className="text-xs font-bold font-dm text-charcoal">Received</p>
                            <p className="text-[10px] font-dm text-muted leading-tight">WhatsApp Sent</p>
                          </div>
                        </div>

                        {/* Stage 2 */}
                        <div className="flex flex-col items-center gap-2 w-28 text-center">
                          <div className={`w-12 h-12 rounded-full flex items-center justify-center border-2 transition-all duration-300 ${
                            orderStatus === 'preparing' || orderStatus === 'delivered'
                              ? 'bg-forest text-white border-forest shadow-md'
                              : 'bg-white text-muted border-gold/30'
                          }`}>
                            <ChefHat className="w-6 h-6" />
                          </div>
                          <div>
                            <p className="text-xs font-bold font-dm text-charcoal">Preparing</p>
                            <p className="text-[10px] font-dm text-muted leading-tight">
                              {isSattvicOutlet ? '3-Hr Prana Rule' : 'Fresh Kitchen Prep'}
                            </p>
                          </div>
                        </div>

                        {/* Stage 3 */}
                        <div className="flex flex-col items-center gap-2 w-28 text-center">
                          <div className={`w-12 h-12 rounded-full flex items-center justify-center border-2 transition-all duration-300 ${
                            orderStatus === 'delivered'
                              ? 'bg-forest text-white border-forest shadow-md'
                              : 'bg-white text-muted border-gold/30'
                          }`}>
                            <PackageCheck className="w-6 h-6" />
                          </div>
                          <div>
                            <p className="text-xs font-bold font-dm text-charcoal">Delivered</p>
                            <p className="text-[10px] font-dm text-muted leading-tight">
                              {isSattvicOutlet ? 'Ahimsa Packed' : 'Served & Sealed'}
                            </p>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Interactive Simulator for Demo Purposes */}
                    <div className="pt-4 border-t border-gold/20 flex flex-col sm:flex-row items-center justify-between gap-3">
                      <span className="text-[11px] font-dm text-muted flex items-center gap-1.5">
                        <Sparkles className="w-3.5 h-3.5 text-saffron" />
                        Live Simulator (Test Status Updates):
                      </span>
                      <div className="flex gap-1.5 flex-wrap justify-center">
                        <button
                          type="button"
                          onClick={() => setOrderStatus('received')}
                          className={`px-2.5 py-1 rounded text-[11px] font-dm font-bold transition-all ${
                            orderStatus === 'received' ? 'bg-saffron text-white shadow-xs' : 'bg-white border border-gold/30 text-charcoal hover:bg-gold/10'
                          }`}
                        >
                          1. Received
                        </button>
                        <button
                          type="button"
                          onClick={() => setOrderStatus('preparing')}
                          className={`px-2.5 py-1 rounded text-[11px] font-dm font-bold transition-all ${
                            orderStatus === 'preparing' ? 'bg-saffron text-white shadow-xs' : 'bg-white border border-gold/30 text-charcoal hover:bg-gold/10'
                          }`}
                        >
                          2. Preparing
                        </button>
                        <button
                          type="button"
                          onClick={() => setOrderStatus('delivered')}
                          className={`px-2.5 py-1 rounded text-[11px] font-dm font-bold transition-all ${
                            orderStatus === 'delivered' ? 'bg-saffron text-white shadow-xs' : 'bg-white border border-gold/30 text-charcoal hover:bg-gold/10'
                          }`}
                        >
                          3. Delivered
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* WhatsApp Support Button */}
                  <div className="pt-2 flex flex-col sm:flex-row items-center justify-between gap-3 bg-white p-3.5 rounded-xl border border-gold/30">
                    <div className="text-left">
                      <p className="text-xs font-bold font-dm text-charcoal">Need help with order #{activeOrderId}?</p>
                      <p className="text-[10px] font-dm text-muted">Chat directly with our kitchen concierge on WhatsApp.</p>
                    </div>
                    <a
                      href={`https://wa.me/${cleanWhatsApp}?text=${encodeURIComponent(`Hello ${displayName}, I need help tracking my order Track ID: #${activeOrderId}`)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-4 py-2 bg-[#25D366] hover:bg-[#20ba59] text-white rounded-lg text-xs font-dm font-bold shadow-xs flex items-center gap-1.5 transition-all shrink-0"
                    >
                      <MessageSquare className="w-3.5 h-3.5" />
                      <span>WhatsApp Support</span>
                    </a>
                  </div>
                </motion.div>
              ) : (
                <div className="text-center py-8 px-4 bg-parchment-light/50 border border-dashed border-gold/40 rounded-2xl space-y-3">
                  <div className="w-12 h-12 mx-auto rounded-full bg-gold/10 flex items-center justify-center text-muted">
                    <Search className="w-6 h-6" />
                  </div>
                  <p className="text-sm font-dm text-charcoal font-medium">No active order tracked yet.</p>
                  <p className="text-xs font-dm text-muted max-w-sm mx-auto">
                    When you place an order on our website or via WhatsApp, you will receive a Track ID. Enter it above to see real-time preparation steps!
                  </p>
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div className="p-4 bg-parchment-light border-t border-gold/20 flex justify-between items-center text-xs font-dm">
              <span className="text-muted flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5 text-forest" />
                Government Data Privacy Compliant
              </span>
              <button
                onClick={onClose}
                className="px-5 py-2 bg-charcoal text-white rounded-xl font-bold hover:bg-black transition-all cursor-pointer"
              >
                Close Window
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
