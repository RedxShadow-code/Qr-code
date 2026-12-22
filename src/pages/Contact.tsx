import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { MapPin, Clock, Phone, Mail, MessageSquare, Navigation, ExternalLink, Compass } from 'lucide-react';
import { JaliTexture } from '../components/JaliTexture';
import { LotusDivider } from '../components/LotusDivider';
import { useMenu } from '../context/MenuContext';
import { BranchLocatorModal } from '../components/maps/BranchLocatorModal';
import { DEFAULT_BRANCHES, BranchLocation, getGoogleMapsDirectionsUrl, getGoogleMapsEmbedUrl } from '../utils/geoUtils';

export const Contact: React.FC = () => {
  const {
    whatsappNumber,
    contactPhone,
    activeTenant,
    websiteConfig,
    restaurantName,
    activeBranch,
    setActiveBranchId,
  } = useMenu();
  const displayName = restaurantName || activeTenant?.name || 'Food Bite Dining';
  const isSattvicOutlet =
    activeTenant?.slug === 'sri-harivansh' ||
    activeTenant?.id === 'sri-harivansh' ||
    websiteConfig?.dietaryModel === 'pure-sattvic';
  const selectedBranch: BranchLocation = activeBranch || DEFAULT_BRANCHES[0];
  const displayAddress =
    isSattvicOutlet
      ? `${selectedBranch.address}, ${selectedBranch.city}, ${selectedBranch.state} ${selectedBranch.pincode}`
      : websiteConfig?.restaurantAddress ||
        activeTenant?.address ||
        'Address configured in Restaurant Manager Settings';
  const displayHours =
    isSattvicOutlet
      ? selectedBranch.hours
      : websiteConfig?.operatingHours ||
        activeTenant?.operatingHours ||
        'Monday – Sunday · 8:00 AM – 10:30 PM';
  const displayEmail =
    activeTenant?.ownerEmail ||
    (isSattvicOutlet ? 'email@sriharivanshkitchens.com' : `hello@${activeTenant?.slug || 'restaurant'}.foodbite.app`);
  const cleanWhatsApp = whatsappNumber.replace(/[^0-9]/g, '');
  const [isLocatorOpen, setIsLocatorOpen] = useState(false);
  const mapLocationName = isSattvicOutlet ? selectedBranch.name : displayName;
  const mapLocationAddress = isSattvicOutlet
    ? `${selectedBranch.address}, ${selectedBranch.city}, ${selectedBranch.state} ${selectedBranch.pincode}`
    : displayAddress;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.5 }}
      className="bg-parchment min-h-screen text-charcoal pb-16 relative overflow-hidden"
    >
      <JaliTexture variant="jali" opacity={0.26} />

      {/* Page Header */}
      <section id="contact-header" className="py-12 bg-parchment-dark border-b border-gold text-center relative z-10 select-none">
        <div className="max-w-3xl mx-auto px-4 space-y-4">
          <span className="text-sm font-dm text-saffron uppercase font-bold tracking-widest block">Get In Touch</span>
          <h1 className="font-yatra text-4xl sm:text-5xl text-charcoal leading-tight">
            Contact Information
          </h1>
          <p className="font-cormorant italic text-lg sm:text-xl text-muted leading-relaxed max-w-xl mx-auto">
            {isSattvicOutlet
              ? '"Have a query about our ingredients, regional thalis, or bulk orders? Connect with our temple kitchen coordinators."'
              : `"Questions about dishes, allergies, private dining, or group bookings? Reach out directly to the ${displayName} hospitality team."`}
          </p>
        </div>
      </section>

      {/* Main contact grid */}
      <section id="contact-details-section" className="max-w-5xl mx-auto px-4 sm:px-6 py-12 relative z-10">
        <div className="bg-white border border-gold rounded-3xl overflow-hidden shadow-xl grid grid-cols-1 md:grid-cols-12">
          
          {/* Left Side: Detail Cards */}
          <div className="md:col-span-7 p-8 sm:p-12 space-y-8">
            <h2 className="text-3xl font-cormorant font-semibold text-charcoal border-b border-gold/20 pb-4">
              {isSattvicOutlet ? 'Our Temple Kitchen' : displayName}
            </h2>

            <div className="space-y-6 text-sm font-dm text-charcoal/90">
              <div className="flex items-start gap-4">
                <div className="p-2 bg-saffron-light/30 border border-saffron/20 rounded-xl text-saffron shrink-0 mt-0.5">
                  <MapPin className="w-5 h-5" />
                </div>
                <div>
                  <strong className="block text-xs uppercase tracking-wider text-muted mb-0.5">Physical Address:</strong>
                  <span className="text-sm">{displayAddress}</span>
                </div>
              </div>

              <div className="flex items-start gap-4">
                <div className="p-2 bg-saffron-light/30 border border-saffron/20 rounded-xl text-saffron shrink-0 mt-0.5">
                  <Clock className="w-5 h-5" />
                </div>
                <div>
                  <strong className="block text-xs uppercase tracking-wider text-muted mb-0.5">Operating Hours:</strong>
                  <span className="text-sm">{displayHours}</span>
                </div>
              </div>

              <div className="flex items-start gap-4">
                <div className="p-2 bg-saffron-light/30 border border-saffron/20 rounded-xl text-saffron shrink-0 mt-0.5">
                  <Phone className="w-5 h-5" />
                </div>
                <div>
                  <strong className="block text-xs uppercase tracking-wider text-muted mb-0.5">Phone Number:</strong>
                  <span className="text-sm">{contactPhone} (General Enquiries)</span>
                </div>
              </div>

              <div className="flex items-start gap-4">
                <div className="p-2 bg-saffron-light/30 border border-saffron/20 rounded-xl text-saffron shrink-0 mt-0.5">
                  <Mail className="w-5 h-5" />
                </div>
                <div>
                  <strong className="block text-xs uppercase tracking-wider text-muted mb-0.5">Email Correspondence:</strong>
                  <span className="text-sm">{displayEmail}</span>
                </div>
              </div>

              <div className="flex items-start gap-4">
                <div className="p-2 bg-green-50 border border-green-200 rounded-xl text-[#25D366] shrink-0 mt-0.5">
                  <MessageSquare className="w-5 h-5" />
                </div>
                <div>
                  <strong className="block text-xs uppercase tracking-wider text-[#25D366] mb-0.5">WhatsApp Support:</strong>
                  <a
                    href={`https://wa.me/${cleanWhatsApp}?text=${encodeURIComponent(`Hello ${displayName}`)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-forest hover:text-forest-dark font-semibold underline text-sm"
                  >
                    Chat with us now (Response in minutes)
                  </a>
                </div>
              </div>
            </div>
          </div>

          {/* Right Side: Cozy Ambient Callout */}
          <div className="md:col-span-5 bg-parchment-dark p-8 sm:p-12 flex flex-col justify-between border-t md:border-t-0 md:border-l border-gold/20">
            <div className="space-y-4">
              <span className="text-xs font-mono text-saffron font-bold uppercase tracking-widest">
                {isSattvicOutlet ? 'Sattvic Philosophy' : (websiteConfig?.dietaryBadgeLabel || 'Culinary Standards')}
              </span>
              <h3 className="font-yatra text-xl text-charcoal leading-snug">
                {isSattvicOutlet ? 'Pure Devotional Hospitality' : `${displayName} Hospitality`}
              </h3>
              <p className="font-cormorant italic text-base text-muted leading-relaxed">
                {isSattvicOutlet
                  ? '"Guests are treated as manifestations of the divine. Every query is answered with absolute honesty regarding pure ghee, ingredients, and traditional Vedic cooking laws."'
                  : `"${websiteConfig?.heroDescription || `At ${displayName}, every dish is crafted fresh with transparent ingredient labeling, warm hospitality, and rapid kitchen support.`}"`}
              </p>
            </div>

            <div className="pt-6 border-t border-gold/15 text-xs font-dm text-muted">
              <strong>Need a customized bulk catering quote?</strong> 
              <p className="mt-1">Write to us or ping our WhatsApp business account with your guest details and menu selections.</p>
            </div>
          </div>
        </div>
      </section>

      {/* Real Interactive Google Maps Embed with Turn-by-Turn Directions */}
      <section id="google-maps" className="w-full bg-white border-y border-gold/40 relative z-10 mt-6 shadow-sm">
        <div className="max-w-6xl mx-auto px-4 py-8">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6">
            <div>
              <span className="text-xs font-mono font-bold uppercase tracking-widest text-saffron block">
                Interactive Location & Navigation
              </span>
              <h3 className="font-yatra text-2xl text-charcoal flex items-center gap-2">
                <MapPin className="w-6 h-6 text-saffron" />
                <span>{mapLocationName}</span>
              </h3>
              <p className="font-dm text-xs text-muted mt-1">
                {mapLocationAddress}
              </p>
            </div>

            <div className="flex items-center gap-3 flex-wrap">
              {isSattvicOutlet && (
                <button
                  type="button"
                  onClick={() => setIsLocatorOpen(true)}
                  className="px-4 py-2.5 rounded-xl border border-gold/40 bg-parchment-light hover:bg-parchment text-charcoal font-dm text-xs font-bold transition-all flex items-center gap-2 shadow-sm"
                >
                  <Compass className="w-4 h-4 text-saffron" />
                  <span>Switch / Find Nearest Branch</span>
                </button>
              )}

              <a
                href={
                  isSattvicOutlet
                    ? getGoogleMapsDirectionsUrl(selectedBranch.lat, selectedBranch.lng, selectedBranch.name)
                    : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${mapLocationName} ${mapLocationAddress}`)}`
                }
                target="_blank"
                rel="noopener noreferrer"
                className="px-5 py-2.5 rounded-xl bg-forest hover:bg-forest-dark text-white font-dm text-xs font-bold transition-all flex items-center gap-2 shadow-md"
              >
                <Navigation className="w-4 h-4" />
                <span>Navigate in Google Maps</span>
                <ExternalLink className="w-3.5 h-3.5 opacity-80" />
              </a>
            </div>
          </div>

          {/* Real Google Maps iframe Embed */}
          <div className="w-full h-[420px] rounded-3xl overflow-hidden border border-gold/30 shadow-lg relative bg-parchment-dark">
            <iframe
              title={`Google Map - ${mapLocationName}`}
              src={getGoogleMapsEmbedUrl(`${mapLocationName}, ${mapLocationAddress}`)}
              className="w-full h-full border-0"
              loading="lazy"
              allowFullScreen
            />
          </div>
        </div>
      </section>

      {/* Branch Locator Modal */}
      <BranchLocatorModal
        isOpen={isLocatorOpen}
        onClose={() => setIsLocatorOpen(false)}
        selectedBranchId={selectedBranch.id}
        onSelectBranch={(branch) => setActiveBranchId(branch.id)}
      />

      {/* WhatsApp CTA Banner */}
      <section id="whatsapp-cta-banner" className="bg-forest text-white py-16 text-center select-none border-t border-gold relative z-10 mt-12">
        <div className="max-w-4xl mx-auto px-4 space-y-5">
          <h2 className="text-3.5xl font-cormorant text-parchment font-medium italic">
            "Prefer to reach us directly?"
          </h2>
          <p className="font-dm text-sm text-parchment-light/80 max-w-lg mx-auto leading-relaxed">
            Most of our guests find WhatsApp the easiest way to order, reserve, or ask questions. {displayName} support responds quickly during operating hours.
          </p>
          <div className="pt-2">
            <a
              href={`https://wa.me/${cleanWhatsApp}?text=${encodeURIComponent(`Hello ${displayName}! I'd like to reserve a table or ask a question.`)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-8 py-4 bg-white text-forest-dark hover:bg-parchment transition-all rounded-full font-dm text-sm font-bold shadow-md cursor-pointer"
            >
              <svg viewBox="0 0 24 24" className="w-5 h-5 fill-current text-[#25D366]">
                <path d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946C.06 5.348 5.397.01 12.008.01c3.202.001 6.212 1.246 8.477 3.514 2.266 2.268 3.507 5.28 3.505 8.484-.004 6.657-5.34 11.997-11.953 11.997-2.005-.001-3.973-.502-5.724-1.455L0 24zm6.59-4.846c1.66.986 3.288 1.479 4.884 1.48 5.532 0 10.027-4.482 10.03-9.986.002-2.67-1.018-5.18-2.87-7.033C16.84 1.762 14.34 1.72 11.67 1.72C6.165 1.72 1.671 6.202 1.668 11.706c-.001 1.636.452 3.218 1.348 4.625l-1.02 3.723 3.824-1.002c1.47.79 2.87 1.102 4.24 1.102z" />
              </svg>
              <span>Chat on WhatsApp Now</span>
            </a>
          </div>
        </div>
      </section>
    </motion.div>
  );
};
