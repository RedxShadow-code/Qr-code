import React, { useState, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Sparkles, Upload, Trash2, Plus, Check, Image as ImageIcon, 
  ExternalLink, Layers, AlertCircle, Eye
} from 'lucide-react';
import { useMenu } from '../../context/MenuContext';
import { BRAND_ASSETS } from '../../utils/brandAssets';

export const HeroManagerTab: React.FC = () => {
  const { websiteConfig, updateWebsiteConfig, photoLibrary, addToPhotoLibrary, dishes } = useMenu();
  const [newUrlInput, setNewUrlInput] = useState('');
  const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const heroImages = websiteConfig.heroImages || [BRAND_ASSETS.thaliHero];

  const showFeedback = (msg: string) => {
    setFeedbackMsg(msg);
    setTimeout(() => setFeedbackMsg(null), 3500);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      const reader = new FileReader();
      reader.onloadend = () => {
        if (typeof reader.result === 'string') {
          const uploadedUrl = reader.result;
          addToPhotoLibrary({ 
            url: uploadedUrl, 
            title: file.name.replace(/\.[^/.]+$/, ""), 
            category: 'Hero Upload' 
          });
          const nextImages = [uploadedUrl, ...heroImages];
          updateWebsiteConfig({ heroImages: nextImages });
          showFeedback('✅ New photo uploaded and added to Homepage Hero slideshow!');
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const handleAddDirectUrl = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newUrlInput.trim()) return;
    const url = newUrlInput.trim();
    if (heroImages.includes(url)) {
      showFeedback('⚠️ This image is already in the Homepage Hero slideshow.');
      return;
    }
    const nextImages = [url, ...heroImages];
    updateWebsiteConfig({ heroImages: nextImages });
    addToPhotoLibrary({ url, title: 'Direct Hero Image', category: 'Hero & Food' });
    setNewUrlInput('');
    showFeedback('✅ Image URL added to Homepage Hero slideshow!');
  };

  const handleSelectFromLibrary = (url: string) => {
    if (heroImages.includes(url)) {
      showFeedback('⚠️ This image is already active on the homepage hero.');
      return;
    }
    const nextImages = [...heroImages, url];
    updateWebsiteConfig({ heroImages: nextImages });
    showFeedback('✅ Image selected from library and activated on Homepage Hero!');
  };

  const handleDeleteHeroImage = (indexToRemove: number) => {
    if (heroImages.length <= 1) {
      showFeedback('Cannot remove the last remaining hero image. At least one image is required for the Homepage Carousel.');
      return;
    }
    const nextImages = heroImages.filter((_, idx) => idx !== indexToRemove);
    updateWebsiteConfig({ heroImages: nextImages });
    showFeedback('🗑️ Image removed from Homepage Hero slideshow.');
  };

  // Compile available images from library and dish catalog that aren't currently active
  const availableLibraryImages = photoLibrary.filter(item => !heroImages.includes(item.url));
  const availableDishImages = dishes
    .filter(d => d.image && !heroImages.includes(d.image))
    .slice(0, 6);

  return (
    <div className="space-y-8 select-none">
      {/* Toast Feedback */}
      <AnimatePresence>
        {feedbackMsg && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="fixed top-24 right-8 z-50 bg-forest text-white px-6 py-3.5 rounded-2xl shadow-xl border border-gold/40 text-xs font-dm font-semibold flex items-center gap-2"
          >
            <Sparkles className="w-4 h-4 text-saffron shrink-0" />
            <span>{feedbackMsg}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Header Block */}
      <div className="bg-white border border-gold/40 rounded-3xl p-6 md:p-8 shadow-md space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-gold/20">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-saffron/10 text-saffron-dark rounded-2xl border border-saffron/20">
              <ImageIcon className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-2xl font-yatra text-forest-dark">Homepage Hero Slideshow Manager</h2>
              <p className="text-xs font-dm text-muted">
                Upload new imagery, select from your photo library, or delete slides that should no longer appear on the main homepage carousel.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 bg-parchment-light px-4 py-2 rounded-xl border border-gold/30">
            <span className="h-2 w-2 rounded-full bg-green-500 animate-ping" />
            <span className="text-xs font-mono font-bold text-forest-dark">{heroImages.length} ACTIVE SLIDES</span>
          </div>
        </div>

        {/* Section 1: Active Homepage Hero Slides */}
        <div className="space-y-4 pt-2">
          <div className="flex items-center justify-between">
            <h3 className="font-yatra text-lg text-forest-dark flex items-center gap-2">
              <Eye className="w-4 h-4 text-saffron" /> Active Homepage Carousel Images ({heroImages.length})
            </h3>
            <span className="text-[11px] font-dm text-muted italic">Images cycle automatically every 5 seconds on the home screen</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <AnimatePresence mode="popLayout">
              {heroImages.map((imgUrl, idx) => (
                <motion.div
                  key={`${imgUrl}-${idx}`}
                  layout
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.8 }}
                  transition={{ duration: 0.3 }}
                  className="group relative bg-charcoal rounded-2xl overflow-hidden border-2 border-gold/40 shadow-sm aspect-video flex items-center justify-center"
                >
                  <img
                    src={imgUrl}
                    alt={`Hero Slide ${idx + 1}`}
                    onError={(e) => {
                      e.currentTarget.src = BRAND_ASSETS.thaliHero;
                    }}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-black/30 opacity-90" />
                  
                  <div className="absolute top-2.5 left-2.5 bg-black/60 backdrop-blur-md px-2.5 py-1 rounded-lg border border-gold/30 text-[10px] font-mono font-bold text-gold">
                    Slide #{idx + 1}
                  </div>

                  {idx === 0 && (
                    <div className="absolute bottom-2.5 left-2.5 bg-saffron text-white px-2 py-0.5 rounded-md text-[9px] font-dm font-bold tracking-wider uppercase">
                      Primary Hero
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={() => handleDeleteHeroImage(idx)}
                    title="Remove from Homepage Hero"
                    className="absolute top-2.5 right-2.5 p-2 bg-red-600/90 hover:bg-red-700 text-white rounded-xl shadow-md transition-all opacity-100 sm:opacity-0 group-hover:opacity-100 cursor-pointer flex items-center gap-1 text-[10px] font-bold"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        </div>
      </div>

      {/* Section 2: Add / Upload New Imagery */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        
        {/* Upload File Card */}
        <div className="bg-white border border-gold/40 rounded-3xl p-6 shadow-sm space-y-4">
          <div className="flex items-center gap-2.5 border-b border-gold/20 pb-3">
            <Upload className="w-5 h-5 text-saffron" />
            <h3 className="font-yatra text-lg text-forest-dark">Upload New Hero Photo</h3>
          </div>
          <p className="text-xs font-dm text-muted leading-relaxed">
            Upload high-resolution food, ambiance, or kitchen photography from your computer directly into the active homepage hero slideshow.
          </p>
          
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleFileUpload}
            className="hidden"
          />

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="w-full py-8 border-2 border-dashed border-gold/50 hover:border-saffron bg-parchment-light/60 hover:bg-saffron-light/20 rounded-2xl flex flex-col items-center justify-center gap-2 transition-all cursor-pointer group"
          >
            <div className="p-3 bg-white rounded-full border border-gold/30 shadow-xs group-hover:scale-110 transition-transform text-saffron">
              <Upload className="w-6 h-6" />
            </div>
            <span className="font-dm text-xs font-bold text-forest-dark group-hover:text-saffron-dark">
              Click to Select Image File
            </span>
            <span className="text-[10px] font-dm text-muted">Supports PNG, JPG, WEBP up to 10MB</span>
          </button>

          {/* Direct URL Form */}
          <form onSubmit={handleAddDirectUrl} className="pt-2 border-t border-gold/15 space-y-2.5">
            <label className="text-xs font-dm font-bold text-charcoal block">Or Add Image via Direct URL:</label>
            <div className="flex gap-2">
              <input
                type="url"
                placeholder="https://..."
                value={newUrlInput}
                onChange={(e) => setNewUrlInput(e.target.value)}
                className="flex-1 px-3.5 py-2 bg-parchment-light border border-gold/40 rounded-xl text-xs font-mono focus:outline-none focus:border-saffron focus:bg-white"
              />
              <button
                type="submit"
                className="px-4 py-2 bg-forest hover:bg-forest-dark text-white rounded-xl font-dm text-xs font-bold transition-all shrink-0 cursor-pointer flex items-center gap-1.5"
              >
                <Plus className="w-3.5 h-3.5" /> Add URL
              </button>
            </div>
          </form>
        </div>

        {/* Select from Library & Menu Catalog */}
        <div className="bg-white border border-gold/40 rounded-3xl p-6 shadow-sm space-y-4">
          <div className="flex items-center gap-2.5 border-b border-gold/20 pb-3">
            <Layers className="w-5 h-5 text-forest" />
            <h3 className="font-yatra text-lg text-forest-dark">Select Existing Assets from Library</h3>
          </div>
          <p className="text-xs font-dm text-muted leading-relaxed">
            Quickly activate high-resolution assets from your photo repository or live dish catalog onto the homepage hero slideshow.
          </p>

          <div className="space-y-3 max-h-[300px] overflow-y-auto pr-1 custom-scrollbar">
            {availableLibraryImages.length === 0 && availableDishImages.length === 0 ? (
              <div className="text-center py-8 text-xs font-dm text-muted italic">
                All library and dish assets are already active on the homepage!
              </div>
            ) : (
              <>
                {availableLibraryImages.map(item => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between p-2.5 rounded-xl border border-gold/30 bg-parchment-light/40 hover:bg-white transition-all gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-12 h-10 rounded-lg overflow-hidden bg-charcoal shrink-0 border border-gold/20">
                        <img src={item.url} alt={item.title} className="w-full h-full object-cover" />
                      </div>
                      <div className="min-w-0">
                        <p className="font-yatra text-sm text-forest-dark truncate">{item.title}</p>
                        <span className="text-[10px] font-mono uppercase text-muted">{item.category}</span>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleSelectFromLibrary(item.url)}
                      className="px-3 py-1.5 bg-saffron/10 hover:bg-saffron text-saffron hover:text-white rounded-xl text-xs font-dm font-bold transition-all shrink-0 cursor-pointer flex items-center gap-1"
                    >
                      <Plus className="w-3.5 h-3.5" /> Add to Hero
                    </button>
                  </div>
                ))}

                {availableDishImages.map(dish => (
                  <div
                    key={`dish-${dish.id}`}
                    className="flex items-center justify-between p-2.5 rounded-xl border border-gold/30 bg-parchment-light/40 hover:bg-white transition-all gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-12 h-10 rounded-lg overflow-hidden bg-charcoal shrink-0 border border-gold/20">
                        <img src={dish.image} alt={dish.name} className="w-full h-full object-cover" />
                      </div>
                      <div className="min-w-0">
                        <p className="font-yatra text-sm text-forest-dark truncate">{dish.name}</p>
                        <span className="text-[10px] font-mono uppercase text-saffron">Menu Dish Photo</span>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleSelectFromLibrary(dish.image!)}
                      className="px-3 py-1.5 bg-forest/10 hover:bg-forest text-forest hover:text-white rounded-xl text-xs font-dm font-bold transition-all shrink-0 cursor-pointer flex items-center gap-1"
                    >
                      <Plus className="w-3.5 h-3.5" /> Add to Hero
                    </button>
                  </div>
                ))}
              </>
            )}
          </div>
        </div>

      </div>
    </div>
  );
};
