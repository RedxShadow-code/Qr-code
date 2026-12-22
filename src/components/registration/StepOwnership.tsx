import React, { useState } from 'react';
import { Users, ArrowRight, ArrowLeft, Lock, Eye, EyeOff, ShieldCheck, Clock, MapPin, FileText } from 'lucide-react';

export const INDIAN_STATES = [
  'Uttar Pradesh',
  'Delhi NCR',
  'Maharashtra',
  'Rajasthan',
  'Karnataka',
  'Telangana',
  'Gujarat',
  'Tamil Nadu',
  'West Bengal',
  'Punjab',
  'Haryana',
  'Madhya Pradesh',
  'Kerala',
  'Goa',
  'Uttarakhand',
  'Other / International'
];

interface StepOwnershipProps {
  ownerName: string;
  ownerEmail: string;
  adminPassword?: string;
  staffPin?: string;
  phone: string;
  whatsappNumber: string;
  city: string;
  state: string;
  pinCode: string;
  address: string;
  operatingHours: string;
  fssaiNumber: string;
  gstin: string;
  onOwnerNameChange: (val: string) => void;
  onOwnerEmailChange: (val: string) => void;
  onAdminPasswordChange: (val: string) => void;
  onStaffPinChange?: (val: string) => void;
  onPhoneChange: (val: string) => void;
  onWhatsappNumberChange: (val: string) => void;
  onCityChange: (val: string) => void;
  onStateChange: (val: string) => void;
  onPinCodeChange: (val: string) => void;
  onAddressChange: (val: string) => void;
  onOperatingHoursChange: (val: string) => void;
  onFssaiNumberChange: (val: string) => void;
  onGstinChange: (val: string) => void;
  onPrev: () => void;
  onNext: () => void;
}

export const StepOwnership: React.FC<StepOwnershipProps> = ({
  ownerName,
  ownerEmail,
  adminPassword = '',
  staffPin = '',
  phone,
  whatsappNumber,
  city,
  state,
  pinCode,
  address,
  operatingHours,
  fssaiNumber,
  gstin,
  onOwnerNameChange,
  onOwnerEmailChange,
  onAdminPasswordChange,
  onStaffPinChange,
  onPhoneChange,
  onWhatsappNumberChange,
  onCityChange,
  onStateChange,
  onPinCodeChange,
  onAddressChange,
  onOperatingHoursChange,
  onFssaiNumberChange,
  onGstinChange,
  onPrev,
  onNext
}) => {
  const [showPassword, setShowPassword] = useState(false);

  return (
    <div className="bg-white p-6 sm:p-8 rounded-3xl border border-gold/30 shadow-xs space-y-6">
      <div className="border-b border-gold/20 pb-5 flex items-start justify-between gap-4">
        <div>
          <span className="text-[11px] font-dm font-bold uppercase tracking-[0.2em] text-saffron-dark block mb-1">
            03 · Owner & Contact Details
          </span>
          <h2 className="font-yatra text-2xl sm:text-3xl text-forest-dark">
            Owner & Operating Credentials
          </h2>
          <p className="font-dm text-xs sm:text-sm text-charcoal/70 mt-1.5">
            Setup administrative credentials, operating address, and WhatsApp dispatch channels.
          </p>
        </div>
        <span className="hidden sm:inline-block text-xs font-dm font-bold text-forest tabular-nums shrink-0">
          Step 3 of 5
        </span>
      </div>

      <div className="space-y-4">
        {/* Owner Name & Email */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-dm font-bold text-charcoal uppercase tracking-wider mb-1.5">
              Owner / General Manager Name <span className="text-rose-600">*</span>
            </label>
            <input
              type="text"
              required
              value={ownerName}
              onChange={(e) => onOwnerNameChange(e.target.value)}
              placeholder="e.g. Acharya Gaurav Sharma"
              className="w-full bg-parchment-light border border-gold/35 rounded-xl px-4 py-3 text-sm font-dm focus:outline-none focus:border-forest"
            />
          </div>

          <div>
            <label className="block text-xs font-dm font-bold text-charcoal uppercase tracking-wider mb-1.5">
              Official Business Email <span className="text-rose-600">*</span>
            </label>
            <input
              type="email"
              required
              value={ownerEmail}
              onChange={(e) => onOwnerEmailChange(e.target.value)}
              placeholder="e.g. manager@restaurant.com"
              className="w-full bg-parchment-light border border-gold/35 rounded-xl px-4 py-3 text-sm font-dm focus:outline-none focus:border-forest font-bold"
            />
            <span className="text-[10px] font-dm text-muted mt-1 block">
              Used as primary owner login credential for your dashboard.
            </span>
          </div>
        </div>

        {/* Dashboard Security Password & 4-Digit Owner PIN */}
        <div className="p-4 bg-parchment-light border border-forest/20 rounded-2xl grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="sm:col-span-2">
            <label className="block text-xs font-dm font-bold text-forest-dark uppercase tracking-wider mb-1.5 flex items-center justify-between">
              <span className="flex items-center gap-1.5">
                <Lock className="w-3.5 h-3.5 text-forest" />
                <span>Owner Dashboard Password <span className="text-rose-600">*</span></span>
              </span>
              <span className="text-[10px] font-normal text-charcoal/60">Min 6 characters</span>
            </label>
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                required
                minLength={6}
                value={adminPassword}
                onChange={(e) => onAdminPasswordChange(e.target.value)}
                placeholder="Create strong admin password"
                className="w-full bg-white border border-gold/35 rounded-xl px-4 py-2.5 text-sm font-dm focus:outline-none focus:border-forest pr-10"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-charcoal/50 hover:text-charcoal cursor-pointer"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <div>
            <label className="block text-xs font-dm font-bold text-forest-dark uppercase tracking-wider mb-1.5">
              4-Digit Staff PIN <span className="text-rose-600">*</span>
            </label>
            <input
              type="text"
              inputMode="numeric"
              maxLength={4}
              value={staffPin}
              onChange={(e) => onStaffPinChange?.(e.target.value.replace(/[^0-9]/g, '').slice(0, 4))}
              placeholder="e.g. 4829"
              className="w-full bg-white border border-gold/35 rounded-xl px-4 py-2.5 text-sm font-dm font-bold tracking-widest tabular-nums focus:outline-none focus:border-forest"
            />
          </div>

          <span className="sm:col-span-3 text-[10px] font-dm text-charcoal/70 flex items-center gap-1">
            <ShieldCheck className="w-3 h-3 text-forest" />
            <span>Secures your menu pricing, KDS tickets, and quick POS PIN access.</span>
          </span>
        </div>

        {/* Phones & WhatsApp */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-dm font-bold text-charcoal uppercase tracking-wider mb-1.5">
              Contact Phone Number <span className="text-rose-600">*</span>
            </label>
            <input
              type="tel"
              required
              value={phone}
              onChange={(e) => onPhoneChange(e.target.value)}
              placeholder="+91 98765 43210"
              className="w-full bg-parchment-light border border-gold/35 rounded-xl px-4 py-3 text-sm font-dm tabular-nums focus:outline-none focus:border-forest"
            />
          </div>

          <div>
            <label className="block text-xs font-dm font-bold text-charcoal uppercase tracking-wider mb-1.5">
              WhatsApp Orders Dispatch Number <span className="text-rose-600">*</span>
            </label>
            <input
              type="tel"
              required
              value={whatsappNumber}
              onChange={(e) => onWhatsappNumberChange(e.target.value)}
              placeholder="+91 98765 43210"
              className="w-full bg-parchment-light border border-gold/35 rounded-xl px-4 py-3 text-sm font-dm tabular-nums focus:outline-none focus:border-forest font-bold"
            />
            <span className="text-[10px] font-dm text-muted mt-1 block">
              Diners' orders from digital menu can be forwarded directly here.
            </span>
          </div>
        </div>

        {/* Physical Address, City, State & PIN */}
        <div>
          <label className="block text-xs font-dm font-bold text-charcoal uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
            <MapPin className="w-3.5 h-3.5 text-saffron-dark" />
            <span>Restaurant Street / Landmark Address</span>
          </label>
          <input
            type="text"
            value={address}
            onChange={(e) => onAddressChange(e.target.value)}
            placeholder="e.g. Near Bankey Bihari Temple, Raman Reti Road"
            className="w-full bg-parchment-light border border-gold/35 rounded-xl px-4 py-3 text-sm font-dm focus:outline-none focus:border-forest mb-3"
          />

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-[11px] font-dm font-bold text-charcoal uppercase tracking-wider mb-1">
                City / Town
              </label>
              <input
                type="text"
                value={city}
                onChange={(e) => onCityChange(e.target.value)}
                placeholder="e.g. Vrindavan / Mathura"
                className="w-full bg-parchment-light border border-gold/35 rounded-xl px-3 py-2.5 text-xs font-dm focus:outline-none focus:border-forest"
              />
            </div>

            <div>
              <label className="block text-[11px] font-dm font-bold text-charcoal uppercase tracking-wider mb-1">
                State / Territory
              </label>
              <select
                value={state || 'Uttar Pradesh'}
                onChange={(e) => onStateChange(e.target.value)}
                className="w-full bg-parchment-light border border-gold/35 rounded-xl px-3 py-2.5 text-xs font-dm font-bold focus:outline-none focus:border-forest cursor-pointer"
              >
                {INDIAN_STATES.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-dm font-bold text-charcoal uppercase tracking-wider mb-1">
                Postal PIN Code
              </label>
              <input
                type="text"
                value={pinCode}
                onChange={(e) => onPinCodeChange(e.target.value)}
                placeholder="281121"
                maxLength={6}
                className="w-full bg-parchment-light border border-gold/35 rounded-xl px-3 py-2.5 text-xs font-dm tabular-nums font-bold focus:outline-none focus:border-forest"
              />
            </div>
          </div>
        </div>

        {/* Operating Hours */}
        <div>
          <label className="block text-xs font-dm font-bold text-charcoal uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5 text-saffron-dark" />
            <span>Standard Operating Dining Hours</span>
          </label>
          <input
            type="text"
            value={operatingHours}
            onChange={(e) => onOperatingHoursChange(e.target.value)}
            placeholder="10:00 AM – 11:00 PM (Daily)"
            className="w-full bg-parchment-light border border-gold/35 rounded-xl px-4 py-2.5 text-xs font-dm focus:outline-none focus:border-forest"
          />
        </div>

        {/* Regulatory & Compliance (FSSAI & GSTIN) */}
        <div className="pt-3 border-t border-gold/20">
          <label className="block text-xs font-dm font-bold text-charcoal uppercase tracking-wider mb-2 flex items-center gap-1.5">
            <FileText className="w-3.5 h-3.5 text-muted" />
            <span>FSSAI License & Tax Registration (Optional)</span>
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              type="text"
              value={fssaiNumber}
              onChange={(e) => onFssaiNumberChange(e.target.value)}
              placeholder="FSSAI License No. (14 digits)"
              maxLength={14}
              className="w-full bg-parchment-light border border-gold/35 rounded-xl px-3 py-2.5 text-xs font-dm tabular-nums focus:outline-none focus:border-forest"
            />
            <input
              type="text"
              value={gstin}
              onChange={(e) => onGstinChange(e.target.value.toUpperCase())}
              placeholder="GSTIN (15 digits e.g. 09ABCDE1234F1Z5)"
              maxLength={15}
              className="w-full bg-parchment-light border border-gold/35 rounded-xl px-3 py-2.5 text-xs font-dm tabular-nums focus:outline-none focus:border-forest"
            />
          </div>
        </div>
      </div>

      <div className="flex items-center justify-between pt-5 border-t border-gold/20">
        <button
          type="button"
          onClick={onPrev}
          className="px-5 py-2.5 rounded-xl border border-gold/35 hover:bg-parchment-light text-charcoal text-xs font-dm font-bold transition-all flex items-center gap-1.5 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4 text-charcoal/60" />
          <span>Back</span>
        </button>

        <button
          type="button"
          onClick={onNext}
          className="px-7 py-3 rounded-xl bg-forest hover:bg-forest-dark text-white text-xs font-dm font-bold transition-all flex items-center gap-2 cursor-pointer shadow-xs"
        >
          <span>Continue to Dining Layout</span>
          <ArrowRight className="w-4 h-4 text-saffron" />
        </button>
      </div>
    </div>
  );
};
