import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bell,
  Droplets,
  FileText,
  Lock,
  Package,
  Store,
  Utensils,
  UtensilsCrossed,
} from 'lucide-react';

interface SimulatorDish {
  id: string;
  name: string;
  badge: string;
  price: number;
  inStock: boolean;
  desc: string;
}

interface SimulatorPreset {
  id: string;
  label: string;
  slugUrl: string;
  dishes: SimulatorDish[];
}

const SIMULATOR_CUISINE_PRESETS: SimulatorPreset[] = [
  {
    id: 'tandoor',
    label: 'North Indian Grill',
    slugUrl: 'menu.foodbite.app?tenant=royal-tandoor&table=04',
    dishes: [
      {
        id: 't-1',
        name: 'Smoked Dal Makhani & Garlic Naan',
        badge: 'House Classic',
        price: 425,
        inStock: true,
        desc: '24-hour charcoal simmered black lentils · Cultured butter',
      },
      {
        id: 't-2',
        name: 'Chargrilled Malai Paneer Tikka',
        badge: 'High Protein',
        price: 360,
        inStock: true,
        desc: 'Cardamom cream marinade · Mint chutney · Roasted peppers',
      },
      {
        id: 't-3',
        name: 'Awadhi Subz Dum Biryani',
        badge: 'Daypart Special',
        price: 450,
        inStock: true,
        desc: 'Aged basmati · Saffron kewra · Burhani raita',
      },
    ],
  },
  {
    id: 'coastal',
    label: 'Coastal Bistro',
    slugUrl: 'menu.foodbite.app?tenant=malabar-cove&table=04',
    dishes: [
      {
        id: 'c-1',
        name: 'Malabar Appam & Vegetable Ishtu',
        badge: 'Chef Pick',
        price: 340,
        inStock: true,
        desc: 'Fermented lacy rice hoppers · First-press coconut stew',
      },
      {
        id: 'c-2',
        name: 'Coorg Pepper Mushroom Roast',
        badge: 'Spicy',
        price: 310,
        inStock: true,
        desc: 'Tellicherry black pepper · Curry leaf tempering',
      },
      {
        id: 'c-3',
        name: 'Elaneer Payasam Chilled',
        badge: 'Dessert',
        price: 185,
        inStock: true,
        desc: 'Tender coconut pudding · Roasted cashews',
      },
    ],
  },
  {
    id: 'sattvic',
    label: 'Regional Thali House',
    slugUrl: 'menu.foodbite.app?tenant=sri-harivansh&table=04',
    dishes: [
      {
        id: 'd-1',
        name: 'Royal Rajasthani Baati Thali',
        badge: 'Chef Special',
        price: 499,
        inStock: true,
        desc: 'Bilona A2 Cow Ghee · Panchmel Dal · Churma',
      },
      {
        id: 'd-2',
        name: 'Kathiyawadi Undhiyu & Bajra Rotla',
        badge: 'Regional',
        price: 380,
        inStock: true,
        desc: 'Fresh Surti Papdi · Organic Jaggery · White Butter',
      },
      {
        id: 'd-3',
        name: 'Kesar Pista Basundi',
        badge: 'Jain',
        price: 190,
        inStock: false,
        desc: 'Slow-simmered milk · Kashmiri Saffron · Pistachio',
      },
    ],
  },
];

export const LandingInteractiveSimulator: React.FC = () => {
  const [activePresetId, setActivePresetId] = useState<string>('tandoor');
  const [simulatorDishes, setSimulatorDishes] = useState<SimulatorDish[]>(
    SIMULATOR_CUISINE_PRESETS[0].dishes
  );
  const [tableLocked, setTableLocked] = useState<boolean>(false);
  const [simulatorToast, setSimulatorToast] = useState<string>(
    'Table 04 requested: Fresh Water Jug & Cutlery'
  );
  const [isToastHighlighted, setIsToastHighlighted] = useState<boolean>(false);

  const activePreset =
    SIMULATOR_CUISINE_PRESETS.find((p) => p.id === activePresetId) || SIMULATOR_CUISINE_PRESETS[0];

  const playBellChime = () => {
    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(880, ctx.currentTime);
      gain.gain.setValueAtTime(0.08, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.45);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.5);
    } catch {
      // Audio fallback
    }
  };

  const handleSelectSimulatorPreset = (presetId: string) => {
    const next = SIMULATOR_CUISINE_PRESETS.find((p) => p.id === presetId);
    if (!next) return;
    setActivePresetId(presetId);
    setSimulatorDishes(next.dishes);
    setSimulatorToast(`Switched preview template to ${next.label}`);
  };

  const handleToggleDish = (id: string) => {
    playBellChime();
    setSimulatorDishes((prev) =>
      prev.map((dish) => {
        if (dish.id === id) {
          const nextState = !dish.inStock;
          setSimulatorToast(
            nextState
              ? `Table 04: Restocked ${dish.name} across dining room`
              : `Table 04: Marked ${dish.name} 86 (Sold Out)`
          );
          setIsToastHighlighted(true);
          setTimeout(() => setIsToastHighlighted(false), 1800);
          return { ...dish, inStock: nextState };
        }
        return dish;
      })
    );
  };

  const handleToggleTableLock = () => {
    playBellChime();
    setTableLocked((prev) => {
      const next = !prev;
      setSimulatorToast(
        next
          ? 'Table 04 marked Closed — new guest orders paused'
          : 'Table 04 marked Active — ready for dining orders'
      );
      setIsToastHighlighted(true);
      setTimeout(() => setIsToastHighlighted(false), 1800);
      return next;
    });
  };

  const handleServiceCall = (callType: string) => {
    playBellChime();
    setSimulatorToast(`Table 04 requested: ${callType}`);
    setIsToastHighlighted(true);
    setTimeout(() => setIsToastHighlighted(false), 1800);
  };

  return (
    <section
      id="demo"
      className="relative overflow-hidden py-16 sm:py-22 bg-gradient-to-br from-warm-900 via-saffron-900 to-crimson-900 text-warm-50 border-y border-saffron-700/60 px-4 sm:px-6 lg:px-8"
    >
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        <div className="absolute -top-24 right-10 w-80 h-80 rounded-full bg-saffron-500/20 blur-3xl" />
        <div className="absolute -bottom-24 left-10 w-96 h-96 rounded-full bg-gold-500/15 blur-3xl" />
      </div>

      <div className="relative z-10 max-w-7xl mx-auto">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          <div className="lg:col-span-6 space-y-6">
            <div className="space-y-3">
              <p className="font-dm text-xs font-bold uppercase tracking-[0.2em] text-gold-300">
                Interactive Floor &amp; Multi-Cuisine Simulator
              </p>
              <h2 className="font-yatra text-3xl sm:text-4xl lg:text-5xl text-white leading-[1.15] [text-wrap:balance]">
                Built for Every Cuisine. Synced in Real Time.
              </h2>
              <p className="font-dm text-sm sm:text-base text-warm-200 leading-relaxed">
                Test templates, toggle <strong className="text-gold-300 font-semibold">86 stock</strong> and Table 04 locks, or launch live sandboxes below.
              </p>
            </div>

            <div className="flex flex-wrap gap-2" role="group" aria-label="Simulator restaurant template">
              {SIMULATOR_CUISINE_PRESETS.map((preset) => {
                const active = preset.id === activePresetId;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => handleSelectSimulatorPreset(preset.id)}
                    className={`px-3.5 py-2 rounded-xl border text-xs font-dm font-semibold transition-all cursor-pointer whitespace-nowrap ${
                      active
                        ? 'bg-gradient-to-r from-saffron-500 to-crimson-500 text-white border-transparent shadow-md scale-[1.02]'
                        : 'bg-white/10 text-warm-100 border-white/20 hover:bg-white/20'
                    }`}
                  >
                    {preset.label}
                  </button>
                );
              })}
            </div>

            <div className="p-5 rounded-2xl bg-white/10 backdrop-blur-md border border-white/20 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <p className="font-dm text-xs font-bold uppercase tracking-wider text-gold-300">
                  Simulate Table 04 Actions
                </p>
                <button
                  type="button"
                  onClick={handleToggleTableLock}
                  className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-[11px] font-bold border transition-colors cursor-pointer ${
                    tableLocked
                      ? 'bg-crimson-600 text-white border-crimson-400'
                      : 'bg-saffron-500 text-white border-saffron-300'
                  }`}
                >
                  <Lock className="w-3 h-3" />
                  <span>{tableLocked ? 'Table 04: Closed' : 'Table 04: Open'}</span>
                </button>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => handleServiceCall('Fresh Water Jug Refill')}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/15 hover:bg-white/25 border border-white/20 text-xs font-semibold text-white transition-colors cursor-pointer"
                >
                  <Droplets className="w-3.5 h-3.5 text-gold-300" />
                  <span>Request Water Refill</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleServiceCall('Extra Cutlery & Napkins')}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/15 hover:bg-white/25 border border-white/20 text-xs font-semibold text-white transition-colors cursor-pointer"
                >
                  <UtensilsCrossed className="w-3.5 h-3.5 text-gold-300" />
                  <span>Request Cutlery</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleServiceCall('Bill & Finger Bowl')}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/15 hover:bg-white/25 border border-white/20 text-xs font-semibold text-white transition-colors cursor-pointer"
                >
                  <FileText className="w-3.5 h-3.5 text-gold-300" />
                  <span>Request Bill</span>
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link
                to="/demo?table=04"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl font-dm font-bold text-white bg-gradient-to-r from-saffron-500 to-crimson-500 hover:from-saffron-600 hover:to-crimson-600 shadow-lg hover:-translate-y-0.5 transition-all text-sm whitespace-nowrap"
              >
                <Utensils className="w-4 h-4" />
                <span>Diner Sandbox (/demo)</span>
              </Link>

              <Link
                to="/admin?preview=sandbox"
                className="inline-flex items-center gap-2 px-4 py-3 rounded-xl font-dm font-semibold text-warm-900 bg-white hover:bg-gold-50 border border-white/40 shadow-sm transition-colors text-sm whitespace-nowrap"
              >
                <Store className="w-4 h-4 text-saffron-600" />
                <span>Ops Admin Sandbox</span>
              </Link>

              <Link
                to="/kitchen-kds?demo=true"
                className="inline-flex items-center gap-2 px-4 py-3 rounded-xl font-dm font-semibold text-white bg-white/15 hover:bg-white/25 border border-white/25 transition-colors text-sm whitespace-nowrap"
              >
                <Package className="w-4 h-4 text-gold-300" />
                <span>Kitchen KDS Sandbox</span>
              </Link>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="bg-white/90 backdrop-blur-xl text-warm-900 rounded-2xl border border-white ring-2 ring-gold-300/50 p-5 sm:p-6 shadow-2xl shadow-saffron-900/35 space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-warm-200 text-xs font-mono text-warm-600">
                <span className="text-warm-900 font-semibold truncate">{activePreset.slugUrl}</span>
                <span className={`font-dm text-xs font-semibold shrink-0 ml-2 ${tableLocked ? 'text-crimson-600' : 'text-saffron-600'}`}>
                  {tableLocked ? 'Table 04 · Locked' : 'Table 04 · Active'}
                </span>
              </div>

              <div className="space-y-3">
                {simulatorDishes.map((dish) => (
                  <button
                    key={dish.id}
                    type="button"
                    onClick={() => handleToggleDish(dish.id)}
                    className="w-full text-left bg-warm-50 hover:bg-saffron-50/70 transition-colors p-3.5 rounded-xl border border-warm-200 hover:border-saffron-300 flex items-center justify-between cursor-pointer group"
                  >
                    <div className="space-y-1 pr-3 min-w-0">
                      <div className="flex flex-wrap items-baseline gap-2">
                        <span className="text-sm font-bold text-warm-900 group-hover:text-saffron-600 transition-colors">
                          {dish.name}
                        </span>
                        <span className="text-xs font-dm text-warm-600">
                          {dish.badge}
                        </span>
                      </div>
                      <p className="text-xs text-warm-600 truncate">{dish.desc}</p>
                    </div>

                    <div className="text-right shrink-0 space-y-0.5">
                      <div className="text-sm font-bold text-warm-900 tabular-nums">
                        ₹{dish.price}
                      </div>
                      <div
                        className={`text-[11px] font-bold ${
                          dish.inStock ? 'text-saffron-600' : 'text-crimson-600'
                        }`}
                      >
                        {dish.inStock ? 'In Stock · Click to 86' : "86'd (Sold Out)"}
                      </div>
                    </div>
                  </button>
                ))}
              </div>

              <div
                className={`p-3 rounded-xl border flex items-center justify-between text-xs transition-colors ${
                  isToastHighlighted
                    ? 'border-saffron-500 bg-saffron-100 text-warm-900'
                    : 'border-saffron-200 bg-saffron-50/60 text-warm-900'
                }`}
              >
                <div className="flex items-center gap-2 min-w-0">
                  <Bell className="w-3.5 h-3.5 text-saffron-600 shrink-0" />
                  <span className="font-medium truncate">{simulatorToast}</span>
                </div>
                <span className="font-dm text-[11px] font-bold text-saffron-700 shrink-0 ml-2">
                  Synced
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
