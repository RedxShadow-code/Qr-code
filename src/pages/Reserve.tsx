import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Calendar, Clock, Users, Send, Check, Search, Compass, Sparkles, Utensils, CalendarPlus, AlertTriangle } from 'lucide-react';
import { LotusDivider } from '../components/LotusDivider';
import { JaliTexture } from '../components/JaliTexture';
import { useMenu } from '../context/MenuContext';

interface ReserveProps {
  isDemoMode?: boolean;
}

export const Reserve: React.FC<ReserveProps> = ({ isDemoMode = false }) => {
  const { whatsappNumber, addTableBooking, tableBookings, floors, activeTenant, websiteConfig, restaurantName } = useMenu();
  const effectiveIsDemo =
    isDemoMode || (typeof window !== 'undefined' && window.location.pathname === '/demo');
  const displayName = restaurantName || activeTenant?.name || 'Dining Sanctuary';
  const isSattvicOutlet =
    activeTenant?.slug === 'sri-harivansh' ||
    activeTenant?.id === 'sri-harivansh' ||
    websiteConfig?.dietaryModel === 'pure-sattvic';
  const ticketPrefix = isSattvicOutlet
    ? 'SH'
    : (activeTenant?.slug || 'FB').slice(0, 2).toUpperCase();
  const cleanWhatsApp = whatsappNumber.replace(/[^0-9]/g, '');
  const [activeTab, setActiveTab] = useState<'reserve' | 'track'>('reserve');

  // Portion Tracker States
  const [trackerOrderId, setTrackerOrderId] = useState('');
  const [isTracking, setIsTracking] = useState(false);
  const [trackingStage, setTrackingStage] = useState(0);

  // Reservation Form State
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [date, setDate] = useState('');
  const [time, setTime] = useState('');
  const [guests, setGuests] = useState('2');
  const [seatingArea, setSeatingArea] = useState(() => floors?.[0]?.name || 'Main Dining Hall');
  const [occasion, setOccasion] = useState('Regular meal');
  const [specialNeeds, setSpecialNeeds] = useState('');
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [submittedMode, setSubmittedMode] = useState<'confirmed' | 'waitlisted'>('confirmed');

  // Available Time Slots (8 AM to 10 PM in 30-min intervals)
  const timeSlots = [
    '8:00 AM', '8:30 AM', '9:00 AM', '9:30 AM', '10:00 AM', '10:30 AM', '11:00 AM', '11:30 AM',
    '12:00 PM', '12:30 PM', '1:00 PM', '1:30 PM', '2:00 PM', '2:30 PM', '3:00 PM', '3:30 PM',
    '4:00 PM', '4:30 PM', '5:00 PM', '5:30 PM', '6:00 PM', '6:30 PM', '7:00 PM', '7:30 PM',
    '8:00 PM', '8:30 PM', '9:00 PM', '9:30 PM', '10:00 PM'
  ];

  // Calculate live slot capacity from tenant table count & bookings in the selected slot
  const totalTables = Math.max(4, activeTenant?.tableCount || 12);
  const slotBookingsCount = React.useMemo(() => {
    if (!date || !time) return 0;
    return tableBookings.filter(
      (b) => b.date === date && b.time === time && b.status !== 'cancelled' && b.status !== 'completed'
    ).length;
  }, [tableBookings, date, time]);
  const isSlotFull = Boolean(date && time && slotBookingsCount >= totalTables);

  const whatsappConfirmUrl = React.useMemo(() => {
    const reservationDetails = `Hello ${displayName}!\n\nI would like to ${submittedMode === 'waitlisted' ? 'join the priority waitlist' : 'confirm my table reservation'}:\n\nName: ${name}\nPhone: ${phone}\nEmail: ${email || 'N/A'}\nDate: ${date}\nTime: ${time}\nSection: ${seatingArea}\nGuests: ${guests}\nOccasion: ${occasion}\nSpecial Requests: ${specialNeeds || 'None'}\n\nThank you!`;
    return `https://wa.me/${cleanWhatsApp}?text=${encodeURIComponent(reservationDetails)}`;
  }, [cleanWhatsApp, date, displayName, email, guests, name, occasion, phone, seatingArea, specialNeeds, submittedMode, time]);

  const handleDownloadIcsInvite = () => {
    if (!date || !name) return;
    const compactDate = date.replace(/-/g, '');
    const icsContent = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'BEGIN:VEVENT',
      `SUMMARY:Table Reservation at ${displayName}`,
      `DESCRIPTION:Party of ${guests} (${seatingArea}) - Status: ${submittedMode}`,
      `DTSTART;VALUE=DATE:${compactDate}`,
      `DTEND;VALUE=DATE:${compactDate}`,
      'END:VEVENT',
      'END:VCALENDAR',
    ].join('\r\n');
    const blob = new Blob([icsContent], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${(activeTenant?.slug || 'table')}-reservation-${compactDate}.ics`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const nextStatus: 'confirmed' | 'waitlisted' = isSlotFull ? 'waitlisted' : 'confirmed';
    setSubmittedMode(nextStatus);
    setIsSubmitted(true);

    addTableBooking({
      name,
      phone,
      ...(email.trim() ? { email: email.trim() } : {}),
      guests: parseInt(guests) || 2,
      date,
      time,
      seatingArea: seatingArea || activeTenant?.floors?.[0]?.name || (isSattvicOutlet ? 'Main Vedic Dining Hall' : 'Main Dining Hall'),
      dietaryPreferences: specialNeeds || websiteConfig?.dietaryBadgeLabel || (isSattvicOutlet ? 'No Onion & Garlic (Sattvic)' : 'Standard Dining'),
      specialOccasion: occasion,
      status: nextStatus
    });
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.5 }}
      className="bg-parchment min-h-screen text-charcoal pb-16 relative overflow-hidden"
    >
      <JaliTexture variant="waves" opacity={0.26} />

      {/* Page Header */}
      <section id="reserve-header" className="py-12 bg-parchment-dark border-b border-gold text-center relative z-10 select-none">
        <div className="max-w-3xl mx-auto px-4 space-y-4">
          <span className="text-sm font-dm text-saffron uppercase font-bold tracking-widest block">
            {isSattvicOutlet ? 'Sacred Dining Reservation' : `${displayName} · Table Reservations`}
          </span>
          <h1 className="font-yatra text-4xl sm:text-5xl text-charcoal leading-tight">
            Reserve a Table
          </h1>
          <p className="font-cormorant italic text-lg sm:text-xl text-muted leading-relaxed max-w-xl mx-auto">
            {isSattvicOutlet
              ? '"Experience an immersive dining sanctuary designed to satisfy both physical health and spiritual peace."'
              : `"Book your table at ${displayName} for freshly prepared dining, attentive service, and seamless QR menu ordering."`}
          </p>
        </div>
      </section>

      {/* Main reservation content */}
      <section id="reservation-form-section" className="max-w-3xl mx-auto px-4 sm:px-6 py-12 relative z-10">
        
        {/* Modern Tab Selector */}
        <div className="flex justify-center mb-8 bg-parchment-dark p-1.5 rounded-2xl border border-gold/15 max-w-xs mx-auto">
          <button
            onClick={() => setActiveTab('reserve')}
            className={`flex-1 py-2 px-3 rounded-xl text-[11px] font-dm font-bold uppercase tracking-wider transition-all cursor-pointer ${
              activeTab === 'reserve'
                ? 'bg-saffron text-white shadow-xs'
                : 'text-muted hover:text-charcoal'
            }`}
          >
            Book Table
          </button>
          <button
            onClick={() => setActiveTab('track')}
            className={`flex-1 py-2 px-3 rounded-xl text-[11px] font-dm font-bold uppercase tracking-wider transition-all cursor-pointer ${
              activeTab === 'track'
                ? 'bg-saffron text-white shadow-xs'
                : 'text-muted hover:text-charcoal'
            }`}
          >
            Track Meal
          </button>
        </div>

        <div className="bg-white border border-gold rounded-3xl overflow-hidden shadow-xl p-6 sm:p-10 space-y-6">
          {activeTab === 'reserve' ? (
            <>
              <div className="space-y-2 border-b border-gold/20 pb-4 text-center sm:text-left">
                <h2 className="text-2xl font-cormorant font-semibold text-charcoal flex items-center justify-center sm:justify-start gap-2">
                  <Calendar className="w-5 h-5 text-saffron" />
                  <span>Select Your Dining Slot</span>
                </h2>
                <p className="font-dm text-xs text-muted">
                  {isSattvicOutlet
                    ? 'Choose your preferred date, time, and customization options. Let us know if you require absolute Jain (no onion, no garlic) preparation.'
                    : `Choose your preferred date, time, party size, and any allergy or seating requests for your visit to ${displayName}.`}
                </p>
              </div>

              {isSubmitted ? (
                <motion.div
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="py-10 px-4 sm:px-6 text-center space-y-5"
                >
                  <div className={`w-14 h-14 rounded-full flex items-center justify-center mx-auto shadow-xs ${
                    submittedMode === 'waitlisted' ? 'bg-amber-100 text-amber-800' : 'bg-forest-light text-forest'
                  }`}>
                    <Check className="w-7 h-7 stroke-[3]" />
                  </div>
                  <div className="space-y-1.5">
                    <h3 className="font-cormorant font-bold text-3xl text-charcoal">
                      {submittedMode === 'waitlisted' ? 'Added to Priority Waitlist' : 'Table Reservation Confirmed!'}
                    </h3>
                    <p className="font-dm text-sm text-muted max-w-md mx-auto">
                      {submittedMode === 'waitlisted'
                        ? `The ${time} slot on ${date} is currently full. Our floor host has logged your party (${guests} guests) and will notify you the moment a table opens.`
                        : `Your table for ${guests} in ${seatingArea} is scheduled for ${date} at ${time}.`}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                    {!effectiveIsDemo && cleanWhatsApp && (
                      <a
                        href={whatsappConfirmUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-4 py-2.5 rounded-xl bg-[#25D366] hover:bg-[#20ba59] text-white text-xs font-dm font-bold flex items-center gap-1.5"
                      >
                        <Send className="w-3.5 h-3.5" />
                        <span>Share on WhatsApp</span>
                      </a>
                    )}
                    <button
                      type="button"
                      onClick={handleDownloadIcsInvite}
                      className="px-4 py-2.5 rounded-xl bg-parchment-light hover:bg-parchment border border-gold/30 text-charcoal text-xs font-dm font-bold flex items-center gap-1.5 cursor-pointer"
                    >
                      <CalendarPlus className="w-3.5 h-3.5 text-saffron" />
                      <span>Add to Calendar (.ics)</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setIsSubmitted(false)}
                      className="px-4 py-2.5 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 text-xs font-dm font-semibold cursor-pointer"
                    >
                      Book Another Slot
                    </button>
                  </div>
                </motion.div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-5 text-xs font-dm">
                  
                  {/* Full Name */}
                  <div>
                    <label className="block text-charcoal font-bold mb-1.5 uppercase tracking-wider text-[10px]">Full Name *</label>
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Enter your full name"
                      className="w-full p-3 bg-parchment-light border border-gold/30 rounded-xl text-sm focus:outline-hidden focus:border-saffron"
                    />
                  </div>

                  {/* Phone & Email */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-charcoal font-bold mb-1.5 uppercase tracking-wider text-[10px]">Phone Number *</label>
                      <input
                        type="tel"
                        required
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="e.g. +91 9876543210"
                        className="w-full p-3 bg-parchment-light border border-gold/30 rounded-xl text-sm focus:outline-hidden focus:border-saffron"
                      />
                    </div>
                    <div>
                      <label className="block text-charcoal font-bold mb-1.5 uppercase tracking-wider text-[10px]">Email Address (Optional)</label>
                      <input
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="e.g. name@example.com"
                        className="w-full p-3 bg-parchment-light border border-gold/30 rounded-xl text-sm focus:outline-hidden focus:border-saffron"
                      />
                    </div>
                  </div>

                  {/* Date & Time Slot */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-charcoal font-bold mb-1.5 uppercase tracking-wider text-[10px]">Booking Date *</label>
                      <input
                        type="date"
                        required
                        value={date}
                        onChange={(e) => setDate(e.target.value)}
                        className="w-full p-3 bg-parchment-light border border-gold/30 rounded-xl text-sm cursor-pointer focus:outline-hidden focus:border-saffron"
                      />
                    </div>
                    <div>
                      <label className="block text-charcoal font-bold mb-1.5 uppercase tracking-wider text-[10px]">Preferred Time *</label>
                      <div className="relative">
                        <select
                          required
                          value={time}
                          onChange={(e) => setTime(e.target.value)}
                          className="w-full p-3 bg-white border border-gold/30 rounded-xl text-sm cursor-pointer focus:outline-hidden focus:border-saffron appearance-none"
                        >
                          <option value="">Select Time Slot</option>
                          {timeSlots.map((slot) => (
                            <option key={slot} value={slot}>{slot}</option>
                          ))}
                        </select>
                        <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-3 text-muted">
                          <Clock className="w-4 h-4 text-gold" />
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Guests, Floor Section & Occasion */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-charcoal font-bold mb-1.5 uppercase tracking-wider text-[10px]">Number of Guests *</label>
                      <div className="relative">
                        <input
                          type="number"
                          required
                          min="1"
                          max="20"
                          value={guests}
                          onChange={(e) => setGuests(e.target.value)}
                          className="w-full p-3 bg-parchment-light border border-gold/30 rounded-xl text-sm focus:outline-hidden focus:border-saffron"
                        />
                        <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-3 text-muted">
                          <Users className="w-4 h-4 text-gold" />
                        </div>
                      </div>
                    </div>
                    <div>
                      <label className="block text-charcoal font-bold mb-1.5 uppercase tracking-wider text-[10px]">Dining Section</label>
                      <select
                        value={seatingArea}
                        onChange={(e) => setSeatingArea(e.target.value)}
                        className="w-full p-3 bg-white border border-gold/30 rounded-xl text-sm cursor-pointer focus:outline-hidden focus:border-saffron"
                      >
                        {(floors && floors.length > 0
                          ? floors.map((f) => f.name)
                          : ['Main Dining Hall', 'Patio / Terrace']
                        ).map((areaName) => (
                          <option key={areaName} value={areaName}>{areaName}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-charcoal font-bold mb-1.5 uppercase tracking-wider text-[10px]">Occasion (Optional)</label>
                      <select
                        value={occasion}
                        onChange={(e) => setOccasion(e.target.value)}
                        className="w-full p-3 bg-white border border-gold/30 rounded-xl text-sm cursor-pointer focus:outline-hidden focus:border-saffron"
                      >
                        {['Regular meal', 'Birthday', 'Anniversary', 'Family gathering', 'Corporate lunch', 'Other'].map((occ) => (
                          <option key={occ} value={occ}>{occ}</option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {date && time && (
                    <div
                      className={`p-3 rounded-xl border text-xs font-dm flex items-center justify-between gap-2 tabular-nums ${
                        isSlotFull
                          ? 'bg-amber-50 border-amber-300 text-amber-900'
                          : 'bg-forest/10 border-forest/25 text-forest-dark'
                      }`}
                    >
                      <span className="flex items-center gap-1.5 font-semibold">
                        {isSlotFull ? (
                          <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0" />
                        ) : (
                          <Check className="w-4 h-4 text-forest shrink-0" />
                        )}
                        <span>
                          {isSlotFull
                            ? `Slot full (${slotBookingsCount}/${totalTables} tables booked) · Joining priority waitlist`
                            : `${Math.max(1, totalTables - slotBookingsCount)} of ${totalTables} tables open for ${time}`}
                        </span>
                      </span>
                    </div>
                  )}

                  {/* Special Requests */}
                  <div>
                    <label className="block text-charcoal font-bold mb-1.5 uppercase tracking-wider text-[10px]">
                      {isSattvicOutlet ? 'Sattvic / Dietary Requirements (Optional)' : 'Dietary & Seating Requests (Optional)'}
                    </label>
                    <textarea
                      value={specialNeeds}
                      onChange={(e) => setSpecialNeeds(e.target.value)}
                      placeholder={
                        isSattvicOutlet
                          ? 'e.g., Strict Jain meal constraints (No onion, No garlic, No root vegetables), custom spice preferences, child seat needed, wheelchair accessibility, etc.'
                          : 'e.g., Allergies, vegan/gluten-free preferences, quiet corner booth, child seat needed, accessibility requests, etc.'
                      }
                      className="w-full h-24 p-3 bg-parchment-light border border-gold/30 rounded-xl text-sm focus:outline-hidden focus:ring-1 focus:ring-saffron focus:border-saffron"
                    />
                  </div>

                  {/* Submit Button */}
                  <div className="pt-2">
                    <button
                      type="submit"
                      className="group w-full py-4 bg-saffron hover:bg-saffron-dark text-white rounded-xl font-bold text-sm transition-all shadow-md hover:shadow-lg flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <Utensils className="w-4 h-4 text-parchment-light group-hover:rotate-12 group-hover:scale-110 transition-transform duration-300" />
                      <span>{isSlotFull ? 'Join Priority Waitlist' : 'Confirm Table Reservation'}</span>
                      <Send className="w-4 h-4 text-parchment-light group-hover:translate-x-1 transition-transform duration-200" />
                    </button>
                  </div>
                </form>
              )}
            </>
          ) : (
            <div className="space-y-6">
              <div className="space-y-2 border-b border-gold/20 pb-4 text-center sm:text-left">
                <h2 className="text-2xl font-cormorant font-semibold text-charcoal flex items-center justify-center sm:justify-start gap-2">
                  <Compass className="w-5 h-5 text-saffron" />
                  <span>{isSattvicOutlet ? 'Vedic Portion Tracker' : 'Live Kitchen Order Tracker'}</span>
                </h2>
                <p className="font-dm text-xs text-muted">
                  Enter your order ID (e.g. <strong>{ticketPrefix}-4321</strong> or <strong>{ticketPrefix}-108</strong>) to view live kitchen preparation and service progress at {displayName}.
                </p>
              </div>

              <form onSubmit={(e) => { e.preventDefault(); if (trackerOrderId.trim()) { setIsTracking(true); setTrackingStage(0); } }} className="flex gap-2.5 pt-1 text-xs font-dm">
                <div className="relative flex-1">
                  <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted" />
                  <input
                    type="text"
                    required
                    value={trackerOrderId}
                    onChange={(e) => setTrackerOrderId(e.target.value)}
                    placeholder={`Enter order ID (e.g. ${ticketPrefix}-4321)`}
                    className="w-full pl-10 pr-4 py-3 bg-parchment-light border border-gold/30 rounded-xl font-dm text-xs focus:border-saffron focus:outline-hidden text-charcoal"
                  />
                </div>
                <button
                  type="submit"
                  className="px-5 py-3 bg-saffron hover:bg-saffron-dark text-white rounded-xl text-xs font-dm font-semibold shadow-xs hover:shadow transition-all cursor-pointer flex items-center gap-1.5 shrink-0"
                >
                  <span>Track Status</span>
                </button>
              </form>

              <AnimatePresence mode="wait">
                {isTracking ? (
                  <motion.div
                    key="active-tracker"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    className="pt-2 space-y-6 text-xs font-dm"
                  >
                    <div className="p-4 bg-parchment-light border border-gold/20 rounded-2xl flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                      <div>
                        <span className="font-dm text-[10px] text-muted block uppercase tracking-wider">Active Ticket</span>
                        <strong className="font-cormorant text-lg text-charcoal font-bold">{trackerOrderId.toUpperCase()}</strong>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="h-2 w-2 rounded-full bg-green-600" />
                        <span className="font-dm text-[10px] text-green-700 font-bold uppercase tracking-wider">
                          {isSattvicOutlet ? 'Portions in Sanctum' : 'In Kitchen Line'}
                        </span>
                      </div>
                    </div>

                    {/* Timeline stepper */}
                    <div className="relative pl-6 space-y-6 border-l border-gold/30 ml-3 py-1 text-xs">
                      {(isSattvicOutlet
                        ? [
                            { title: "Prana Infusion & Washing", desc: "Grains are washed in ozone-purified waters while Hare Krishna Mahamantra is chanted by our culinary pandits." },
                            { title: "Agni Churning & Tempering", desc: "Dishes are slow-cooked in hand-forged bronze containers using fresh cow ghee, local rock salts, and whole spices." },
                            { title: "Naivedyam Consecration", desc: "Fresh portions are presented in private shrine sanctuaries to receive the divine blessings (making it spiritual Prasadam)." },
                            { title: "Banana Leaf Preservation Packing", desc: "Sealed lovingly in organic, biodegradable banana leaves and packed inside breathable boxes to trap the vital prana." },
                            { title: "Sacred Transit Coordinates", desc: "Entrusted to a peaceful, dedicated courier partner driving directly to your corporate or residential coordinates." }
                          ]
                        : [
                            { title: "Order Confirmed at Kitchen Display", desc: `Your order has been received by ${displayName} kitchen stations and queued for fresh preparation.` },
                            { title: "Fresh Batch Cooking", desc: "Chefs are preparing your selections to match your dietary tags, spice preference, and modifier requests." },
                            { title: "Plating & Chef Quality Check", desc: "Each dish passes temperature, garnish, and allergen-safety verification at the kitchen pass." },
                            { title: "Packing / Table Dispatch", desc: "Meals are sealed cleanly for delivery or staged on serving trays for your dining table." },
                            { title: "Served / Out for Delivery", desc: "Your order is on the way to your table or delivery address." }
                          ]).map((step, idx) => (
                        <div key={idx} className="relative">
                          {/* Stepper Dot */}
                          <div className={`absolute -left-[31px] top-1 h-4 w-4 rounded-full border-2 transition-all duration-300 flex items-center justify-center ${
                            idx <= trackingStage 
                              ? 'bg-saffron border-saffron text-white shadow-xs' 
                              : 'bg-white border-gold/40'
                          }`}>
                            {idx < trackingStage && <Check className="w-2.5 h-2.5 stroke-[3]" />}
                          </div>
                          
                          <div className={`transition-all duration-300 ${idx === trackingStage ? 'opacity-100 scale-[1.01]' : 'opacity-55'}`}>
                            <h4 className="font-cormorant font-bold text-sm sm:text-base text-charcoal flex items-center gap-2">
                              <span>Step {idx + 1}: {step.title}</span>
                              {idx === trackingStage && (
                                <span className="text-[9px] font-dm bg-saffron text-white px-2 py-0.5 rounded-full font-bold uppercase tracking-wider">Active</span>
                              )}
                            </h4>
                            <p className="font-dm text-[11px] text-muted mt-1 leading-normal">
                              {step.desc}
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>

                    {/* Progress slider / controls */}
                    <div className="pt-2 border-t border-gold/15 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
                      <div className="font-dm text-[10px] text-muted italic">
                        Estimated preparation completion: <strong className="text-charcoal font-medium">12 minutes</strong>
                      </div>
                      <div className="flex gap-2 w-full sm:w-auto">
                        <button
                          type="button"
                          onClick={() => {
                            if (trackingStage < 4) {
                              setTrackingStage(prev => prev + 1);
                            } else {
                              setTrackingStage(0);
                            }
                          }}
                          className="flex-1 sm:flex-none px-4 py-2 bg-gold-light border border-gold text-gold-dark hover:bg-gold/15 rounded-xl text-[10px] font-dm font-bold uppercase tracking-widest transition-all cursor-pointer flex items-center justify-center gap-1"
                        >
                          <Sparkles className="w-3.5 h-3.5" />
                          <span>Advance Step</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => { setIsTracking(false); setTrackerOrderId(''); }}
                          className="flex-1 sm:flex-none px-4 py-2 hover:bg-red-50 text-red-600 rounded-xl text-[10px] font-dm font-bold uppercase tracking-widest transition-all cursor-pointer border border-transparent"
                        >
                          Reset Tracker
                        </button>
                      </div>
                    </div>
                  </motion.div>
                ) : (
                  <motion.div
                    key="empty-tracker"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="p-8 border border-dashed border-gold/30 rounded-2xl text-center space-y-3.5 bg-parchment-light text-xs font-dm"
                  >
                    <Compass className="w-8 h-8 text-gold/35 mx-auto stroke-[1.5]" />
                    <div className="space-y-1">
                      <h4 className="font-cormorant font-bold text-sm text-charcoal">No Active Search Executed</h4>
                      <p className="font-dm text-[11px] text-muted max-w-xs mx-auto leading-normal">
                        Submit your ticket ID (e.g. {ticketPrefix}-4321 or {ticketPrefix}-108) to pull live kitchen preparation status.
                      </p>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          )}
        </div>
      </section>

      {/* Decorative Divider */}
      <div className="relative z-10 max-w-7xl mx-auto px-4">
        <LotusDivider />
      </div>
    </motion.div>
  );
};
