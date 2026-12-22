import React from 'react';
import { Link } from 'react-router-dom';
import { Instagram, Facebook, MessageSquare } from 'lucide-react';
import { useMenu } from '../context/MenuContext';
import { useOptionalAuth, isSuperAdminEmailAddress } from '../context/AuthContext';

export const Footer: React.FC = () => {
  const auth = useOptionalAuth();
  const hasSuperAdminAccess = Boolean(
    auth?.isSuperAdmin ||
      auth?.user?.isSuperAdmin ||
      auth?.user?.role === 'super-admin' ||
      isSuperAdminEmailAddress(auth?.user?.email)
  );
  const { activeTenant, logoUrl, whatsappNumber, websiteConfig, brandHeroTitle, restaurantName, restaurantTagline } = useMenu();
  const displayName = restaurantName || activeTenant?.name || 'Food Bite';
  const isSattvicOutlet = activeTenant?.slug === 'sri-harivansh' || activeTenant?.id === 'sri-harivansh' || websiteConfig?.dietaryModel === 'pure-sattvic';
  const cleanWhatsApp = whatsappNumber.replace(/[^0-9]/g, '');
  const badges: string[] = (websiteConfig?.reassuranceBadges && websiteConfig.reassuranceBadges.length > 0)
    ? websiteConfig.reassuranceBadges.slice(0, 3).map((b: any) => (typeof b === 'string' ? b : b.title))
    : isSattvicOutlet
      ? ['100% Pure Vegetarian', 'Sattvic Cooking (No Eggs)', 'No Onion & Garlic Options']
      : ['Contactless QR Menu', websiteConfig?.dietaryBadgeLabel || 'Freshly Prepared', 'Instant Table Service'];
  const footerLocation = websiteConfig?.restaurantAddress
    ? websiteConfig.restaurantAddress.split(',').slice(-2, -1)[0]?.trim() || 'Hospitality Partner'
    : (isSattvicOutlet ? 'Hyderabad' : 'QR Digital Dining');

  return (
    <footer id="site-footer" className="bg-forest-dark text-white py-12 select-none border-t border-gold pb-28 lg:pb-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-8">
        
        {/* Row 1: Logo and Tagline */}
        <div className="flex flex-col items-center space-y-3">
          <div className="h-16 w-16 aspect-square rounded-full border-2 border-gold/55 bg-[#FFFDF9] overflow-hidden shadow-sm flex items-center justify-center shrink-0">
            <img
              src={logoUrl || '/logo.png'}
              alt={`${displayName} Brand Logo`}
              width={64}
              height={64}
              loading="lazy"
              decoding="async"
              onError={(e) => {
                e.currentTarget.src = '/logo.png';
              }}
              className="w-full h-full object-contain rounded-full"
            />
          </div>
          <h3 className="font-yatra text-xl tracking-wide text-parchment">
            {displayName}
          </h3>
          <p className="font-cormorant italic text-lg text-parchment-light max-w-sm">
            "{restaurantTagline || brandHeroTitle || websiteConfig?.heroTitle || 'Freshly Crafted Digital Dining.'}"
          </p>
        </div>

        {/* Row 2: Post-SaaS Guest Site Map Links */}
        <nav id="footer-nav" aria-label="Guest Site Map" className="flex flex-wrap justify-center gap-x-6 gap-y-2 text-sm font-dm text-parchment-light/90">
          <Link to="/home" className="hover:text-saffron transition-colors">Home</Link>
          <Link to="/welcome" className="hover:text-saffron transition-colors">QR Portal</Link>
          <Link to="/menu" className="hover:text-saffron transition-colors">Digital Menu</Link>
          <Link to="/office-box" className="hover:text-saffron transition-colors">Office Box Service</Link>
          <Link to="/reserve" className="hover:text-saffron transition-colors">Reserve Table</Link>
          <Link to="/heritage" className="hover:text-saffron transition-colors">Culinary Story</Link>
          <Link to="/contact" className="hover:text-saffron transition-colors">Contact</Link>
          <Link to="/manual" className="hover:text-saffron transition-colors font-bold text-amber-400">User Manual</Link>
          <Link to="/legal" className="hover:text-saffron transition-colors">Terms &amp; Privacy</Link>
          <a href="/sitemap.xml" className="hover:text-saffron transition-colors">Sitemap</a>
        </nav>

        {/* Row 3: Technical Details and Badges */}
        <div id="footer-badges" className="flex flex-wrap justify-center gap-4 text-xs font-dm text-parchment-light/60">
          {badges.map((badge, idx) => (
            <React.Fragment key={`${badge}-${idx}`}>
              {idx > 0 && <span>·</span>}
              <span>{badge}</span>
            </React.Fragment>
          ))}
        </div>

        {/* Row 4: Social Icons */}
        <div id="footer-social-links" className="flex justify-center gap-4">
          <a
            href="https://instagram.com"
            target="_blank"
            rel="noopener noreferrer"
            className="p-2.5 rounded-full border border-parchment-light/30 hover:border-saffron hover:text-saffron transition-all"
            aria-label="Instagram Handle"
          >
            <Instagram className="w-5 h-5" />
          </a>
          <a
            href="https://facebook.com"
            target="_blank"
            rel="noopener noreferrer"
            className="p-2.5 rounded-full border border-parchment-light/30 hover:border-saffron hover:text-saffron transition-all"
            aria-label="Facebook Page"
          >
            <Facebook className="w-5 h-5" />
          </a>
          <a
            href={`https://wa.me/${cleanWhatsApp}?text=${encodeURIComponent(`Hello ${displayName}`)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="p-2.5 rounded-full border border-parchment-light/30 hover:border-saffron hover:text-saffron transition-all"
            aria-label="WhatsApp Contact"
          >
            <MessageSquare className="w-5 h-5" />
          </a>
        </div>

        {/* Row 5: Copyright and legal */}
        <div className="border-t border-gold/20 pt-6 text-xs font-dm text-parchment-light/50 flex flex-col sm:flex-row items-center justify-between gap-2">
          <p>
            © 2026 {displayName} · {footerLocation} · {websiteConfig?.dietaryBadgeLabel || (isSattvicOutlet ? 'Pure Vegetarian · Sattvic Kitchen' : 'Powered by Food Bite SaaS')}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 text-[11px] text-parchment-light/40">
            <Link 
              to="/platform" 
              className="text-amber-300/90 hover:text-amber-200 transition-colors"
              title="Explore the QR Digital Menu Platform"
            >
              <span>Platform Overview</span>
            </Link>
            <span>·</span>
            <Link 
              to="/register" 
              className="text-saffron hover:text-amber-300 font-bold transition-colors inline-flex items-center gap-1"
              title="Register Your Restaurant on our SaaS Platform"
            >
              <span>Restaurant Onboarding</span>
            </Link>
            <span>·</span>
            <Link 
              to="/admin" 
              className="hover:text-amber-300/80 transition-colors inline-flex items-center gap-1"
              title="Restricted Staff Access"
            >
              <span>Staff Login</span>
              <span className="text-[10px]">🔒</span>
            </Link>
            {hasSuperAdminAccess && (
              <>
                <span>·</span>
                <Link 
                  to="/verify" 
                  className="text-emerald-400 hover:text-emerald-300 font-semibold transition-colors inline-flex items-center gap-1"
                  title="Pre-Launch Diagnostics & Standee Testing"
                >
                  <span>Pre-Launch Test</span>
                  <span className="text-[10px]">⚡</span>
                </Link>
              </>
            )}
          </div>
        </div>

      </div>
    </footer>
  );
};
