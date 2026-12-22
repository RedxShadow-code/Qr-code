import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  MapPin, 
  Navigation, 
  Clock, 
  Phone, 
  ExternalLink, 
  X, 
  Compass, 
  CheckCircle2, 
  Store,
  ArrowRight
} from 'lucide-react';
import { 
  DEFAULT_BRANCHES, 
  BranchLocation, 
  calculateHaversineDistance, 
  getGoogleMapsDirectionsUrl,
  getGoogleMapsEmbedUrl
} from '../../utils/geoUtils';

interface BranchLocatorModalProps {
  isOpen: boolean;
  onClose: () => void;
  selectedBranchId?: string;
  onSelectBranch?: (branch: BranchLocation) => void;
}

export const BranchLocatorModal: React.FC<BranchLocatorModalProps> = ({
  isOpen,
  onClose,
  selectedBranchId = 'gachibowli-flagship',
  onSelectBranch
}) => {
  const [branches, setBranches] = useState<BranchLocation[]>(DEFAULT_BRANCHES);
  const [activeBranch, setActiveBranch] = useState<BranchLocation>(
    DEFAULT_BRANCHES.find(b => b.id === selectedBranchId) || DEFAULT_BRANCHES[0]
  );
  const [userLocation, setUserLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [isLocating, setIsLocating] = useState<boolean>(false);
  const [locationError, setLocationError] = useState<string | null>(null);

  // Sync selected branch if prop changes
  useEffect(() => {
    const found = branches.find(b => b.id === selectedBranchId);
    if (found) setActiveBranch(found);
  }, [selectedBranchId, branches]);

  // Request browser location and calculate distances
  const handleDetectLocation = () => {
    if (!navigator.geolocation) {
      setLocationError('Geolocation is not supported by your browser.');
      return;
    }

    setIsLocating(true);
    setLocationError(null);

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const userLat = position.coords.latitude;
        const userLng = position.coords.longitude;
        setUserLocation({ lat: userLat, lng: userLng });
        setIsLocating(false);

        // Sort branches by distance to user
        const sorted = [...branches].sort((a, b) => {
          const distA = calculateHaversineDistance(userLat, userLng, a.lat, a.lng);
          const distB = calculateHaversineDistance(userLat, userLng, b.lat, b.lng);
          return distA - distB;
        });
        setBranches(sorted);
        setActiveBranch(sorted[0]); // Select closest
      },
      (error) => {
        setIsLocating(false);
        if (error.code === error.PERMISSION_DENIED) {
          setLocationError('Location permission denied. You can still select branches manually.');
        } else {
          setLocationError('Unable to retrieve location. Please choose a branch below.');
        }
      },
      { timeout: 10000, enableHighAccuracy: true }
    );
  };

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-charcoal/70 backdrop-blur-sm">
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 15 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 15 }}
          className="bg-white rounded-3xl shadow-2xl border border-gold/30 w-full max-w-4xl max-h-[92vh] flex flex-col overflow-hidden text-charcoal"
        >
          {/* Header */}
          <div className="bg-parchment-dark p-4 sm:p-6 border-b border-gold/20 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-saffron/10 border border-saffron/30 flex items-center justify-center text-saffron">
                <Store className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-yatra text-xl sm:text-2xl text-charcoal">
                  Find Nearest Kitchen & Directions
                </h3>
                <p className="font-dm text-xs text-muted">
                  Choose a location for dine-in, takeaway, or direct navigation
                </p>
              </div>
            </div>

            <button
              onClick={onClose}
              className="p-2 text-charcoal/60 hover:text-charcoal hover:bg-black/5 rounded-full transition-colors"
              aria-label="Close modal"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Body Content */}
          <div className="flex-1 overflow-y-auto grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-gold/15">
            {/* Left Column: Branch List */}
            <div className="lg:col-span-6 p-4 sm:p-6 space-y-4">
              {/* Geolocation Button */}
              <div className="bg-saffron/5 border border-saffron/20 rounded-2xl p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-saffron">
                    <Compass className="w-4 h-4" />
                    <span>Smart GPS Discovery</span>
                  </div>
                  <p className="text-xs text-muted font-dm">
                    {userLocation 
                      ? 'Showing kitchen branches sorted by proximity to you' 
                      : 'Detect your live location to calculate driving distance'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleDetectLocation}
                  disabled={isLocating}
                  className="px-4 py-2 bg-saffron text-white text-xs font-bold font-dm rounded-xl hover:bg-saffron-dark transition-all flex items-center gap-2 shrink-0 shadow-sm disabled:opacity-50"
                >
                  <Navigation className={`w-3.5 h-3.5 ${isLocating ? 'animate-spin' : ''}`} />
                  {isLocating ? 'Locating...' : userLocation ? 'Recalculate' : 'Use My Location'}
                </button>
              </div>

              {locationError && (
                <div className="text-xs font-dm text-amber-700 bg-amber-50 p-2.5 rounded-xl border border-amber-200">
                  {locationError}
                </div>
              )}

              {/* Branch Cards */}
              <div className="space-y-3 pt-2">
                <span className="text-xs font-bold uppercase tracking-wider text-muted font-dm block">
                  Available Branches ({branches.length})
                </span>

                {branches.map((branch, idx) => {
                  const isSelected = activeBranch.id === branch.id;
                  const distanceKm = userLocation
                    ? calculateHaversineDistance(userLocation.lat, userLocation.lng, branch.lat, branch.lng)
                    : null;

                  return (
                    <div
                      key={branch.id}
                      onClick={() => setActiveBranch(branch)}
                      className={`p-4 rounded-2xl border transition-all cursor-pointer text-left relative ${
                        isSelected
                          ? 'bg-parchment-light border-forest shadow-md'
                          : 'bg-white border-gold/20 hover:border-gold/50 hover:bg-parchment/40'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <h4 className="font-dm font-bold text-sm text-charcoal">
                              {branch.name}
                            </h4>
                            {branch.isFlagship && (
                              <span className="text-[10px] uppercase font-bold px-2 py-0.5 bg-forest/10 text-forest rounded-full border border-forest/20">
                                Flagship
                              </span>
                            )}
                            {idx === 0 && userLocation && (
                              <span className="text-[10px] uppercase font-bold px-2 py-0.5 bg-saffron/10 text-saffron rounded-full border border-saffron/30">
                                Closest
                              </span>
                            )}
                          </div>
                          <p className="text-xs font-dm text-muted line-clamp-2">
                            {branch.address}, {branch.city}
                          </p>
                        </div>

                        {distanceKm !== null && (
                          <div className="text-right shrink-0">
                            <span className="text-xs font-bold font-mono text-forest block">
                              {distanceKm} km
                            </span>
                            <span className="text-[10px] text-muted">away</span>
                          </div>
                        )}
                      </div>

                      <div className="mt-3 pt-2.5 border-t border-gold/15 flex items-center justify-between text-xs text-muted font-dm">
                        <span className="flex items-center gap-1.5">
                          <Clock className="w-3.5 h-3.5 text-saffron" />
                          {branch.hours}
                        </span>

                        {isSelected && (
                          <span className="flex items-center gap-1 text-forest font-semibold text-xs">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            Active
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Right Column: Interactive Map & Live Navigation */}
            <div className="lg:col-span-6 p-4 sm:p-6 flex flex-col justify-between bg-parchment-light/30">
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <span className="text-[10px] font-mono uppercase tracking-widest text-saffron font-bold block">
                      Live Map View
                    </span>
                    <h4 className="font-dm font-bold text-base text-charcoal">
                      {activeBranch.name}
                    </h4>
                  </div>
                  
                  {/* Google Maps External Directions */}
                  <a
                    href={getGoogleMapsDirectionsUrl(activeBranch.lat, activeBranch.lng, activeBranch.name)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-3 py-1.5 bg-forest text-white text-xs font-bold font-dm rounded-xl hover:bg-forest-dark transition-all flex items-center gap-1.5 shadow-sm"
                  >
                    <Navigation className="w-3.5 h-3.5" />
                    <span>Get Directions</span>
                    <ExternalLink className="w-3 h-3 opacity-80" />
                  </a>
                </div>

                {/* Google Maps Embed iframe (100% Free, zero key required) */}
                <div className="w-full h-64 sm:h-72 rounded-2xl overflow-hidden border border-gold/30 shadow-inner relative bg-parchment-dark">
                  <iframe
                    title={activeBranch.name}
                    src={getGoogleMapsEmbedUrl(`${activeBranch.name}, ${activeBranch.address}`)}
                    className="w-full h-full border-0"
                    loading="lazy"
                    allowFullScreen
                  />
                </div>

                {/* Branch Details Summary */}
                <div className="bg-white rounded-2xl p-4 border border-gold/20 space-y-2.5 text-xs font-dm text-charcoal/90">
                  <div className="flex items-start gap-2.5">
                    <MapPin className="w-4 h-4 text-saffron shrink-0 mt-0.5" />
                    <span>{activeBranch.address}, {activeBranch.city}, {activeBranch.state} {activeBranch.pincode}</span>
                  </div>

                  <div className="flex items-center gap-2.5">
                    <Phone className="w-4 h-4 text-saffron shrink-0" />
                    <a href={`tel:${activeBranch.phone}`} className="hover:text-forest underline">
                      {activeBranch.phone}
                    </a>
                  </div>

                  <div className="flex items-center gap-2.5">
                    <Clock className="w-4 h-4 text-saffron shrink-0" />
                    <span>{activeBranch.hours}</span>
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="pt-4 mt-4 border-t border-gold/20 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2.5 rounded-xl border border-gold/30 text-charcoal font-dm text-xs font-bold hover:bg-parchment transition-all"
                >
                  Close
                </button>

                <button
                  type="button"
                  onClick={() => {
                    if (onSelectBranch) onSelectBranch(activeBranch);
                    onClose();
                  }}
                  className="px-5 py-2.5 bg-forest text-white rounded-xl font-dm text-xs font-bold hover:bg-forest-dark transition-all flex items-center gap-2 shadow-sm"
                >
                  <span>Select This Kitchen</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
