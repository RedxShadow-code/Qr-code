import React, { useMemo, useState } from 'react';
import { Gift, Award, Plus, Minus, Search, Save, Users, CheckCircle2 } from 'lucide-react';
import { useMenu } from '../../context/MenuContext';
import { DEFAULT_LOYALTY_CONFIG, LoyaltyProgramConfig } from '../../utils/loyaltyEngine';

export const LoyaltyRewardsTab: React.FC = () => {
  const {
    activeTenant,
    loyaltyMembers,
    redeemAndEarnLoyaltyPoints,
    updateLoyaltyMemberPoints,
    updateTenantLoyaltyConfig,
    formatPrice,
  } = useMenu();

  const initialConfig: LoyaltyProgramConfig = {
    ...DEFAULT_LOYALTY_CONFIG,
    ...(activeTenant?.loyaltyConfig || {}),
  };

  const [config, setConfig] = useState<LoyaltyProgramConfig>(initialConfig);
  const [savedNotice, setSavedNotice] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  // Quick manual guest enrollment form
  const [guestName, setGuestName] = useState('');
  const [guestPhone, setGuestPhone] = useState('');
  const [enrollNotice, setEnrollNotice] = useState<string | null>(null);

  const stats = useMemo(() => {
    const totalPointsOutstanding = loyaltyMembers.reduce((sum, m) => sum + (m.pointsBalance || 0), 0);
    const totalSpent = loyaltyMembers.reduce((sum, m) => sum + (m.totalSpent || 0), 0);
    const vipCount = loyaltyMembers.filter((m) => m.tier === 'Gold' || m.tier === 'Royal').length;
    return {
      totalMembers: loyaltyMembers.length,
      totalPointsOutstanding,
      totalSpent,
      vipCount,
    };
  }, [loyaltyMembers]);

  const filteredMembers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return loyaltyMembers;
    return loyaltyMembers.filter(
      (m) =>
        m.name.toLowerCase().includes(q) ||
        m.phone.toLowerCase().includes(q) ||
        m.tier.toLowerCase().includes(q)
    );
  }, [loyaltyMembers, searchQuery]);

  const handleSaveConfig = (e: React.FormEvent) => {
    e.preventDefault();
    updateTenantLoyaltyConfig(config);
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2500);
  };

  const handleEnrollMember = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!guestPhone.trim()) return;
    const enrolled = await redeemAndEarnLoyaltyPoints({
      phone: guestPhone.trim(),
      name: guestName.trim() || 'Valued Guest',
      orderTotal: 0,
      pointsRedeemed: 0,
    });
    if (enrolled) {
      setEnrollNotice(`Enrolled ${enrolled.name} (${enrolled.pointsBalance} pts)`);
      setGuestName('');
      setGuestPhone('');
      setTimeout(() => setEnrollNotice(null), 3000);
    }
  };

  return (
    <div className="space-y-6" data-testid="loyalty-rewards-tab">
      {/* KPI Metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-1">
          <span className="text-[11px] font-dm font-semibold uppercase tracking-wider text-slate-500">
            Enrolled Diners
          </span>
          <div className="text-2xl font-yatra text-slate-900 tabular-nums">{stats.totalMembers}</div>
          <p className="text-[11px] font-dm text-slate-500">Phone-linked wallets</p>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-1">
          <span className="text-[11px] font-dm font-semibold uppercase tracking-wider text-amber-700">
            Active Points Pool
          </span>
          <div className="text-2xl font-yatra text-amber-700 tabular-nums">
            {stats.totalPointsOutstanding.toLocaleString()}
          </div>
          <p className="text-[11px] font-dm text-slate-500">Redeemable at cart checkout</p>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-1">
          <span className="text-[11px] font-dm font-semibold uppercase tracking-wider text-emerald-700">
            Repeat Member Spend
          </span>
          <div className="text-2xl font-yatra text-emerald-700 tabular-nums">
            {formatPrice(Math.round(stats.totalSpent))}
          </div>
          <p className="text-[11px] font-dm text-slate-500">Tracked across visits</p>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-1">
          <span className="text-[11px] font-dm font-semibold uppercase tracking-wider text-slate-600">
            Gold &amp; Royal VIPs
          </span>
          <div className="text-2xl font-yatra text-slate-900 tabular-nums">{stats.vipCount}</div>
          <p className="text-[11px] font-dm text-slate-500">1.25x – 1.5x earn rate</p>
        </div>
      </div>

      {/* Program Rules & Quick Enrollment */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <form
          onSubmit={handleSaveConfig}
          className="lg:col-span-2 bg-white border border-slate-200 rounded-2xl p-5 space-y-4"
        >
          <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-3">
            <div>
              <h3 className="font-yatra text-lg text-slate-900 flex items-center gap-2">
                <Gift className="w-4 h-4 text-amber-600" />
                <span>Rewards Earn &amp; Redemption Rules</span>
              </h3>
              <p className="font-dm text-xs text-slate-500">
                Points are earned automatically on completed online &amp; table orders.
              </p>
            </div>
            <label className="inline-flex items-center gap-2 text-xs font-dm font-semibold text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={config.enabled}
                onChange={(e) => setConfig((prev) => ({ ...prev, enabled: e.target.checked }))}
                className="rounded border-slate-300"
              />
              <span>Program Active</span>
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs font-dm">
            <div>
              <label className="block font-semibold text-slate-600 mb-1">Points / 100 Spend</label>
              <input
                type="number"
                min={1}
                max={100}
                value={config.pointsPer100Inr}
                onChange={(e) =>
                  setConfig((prev) => ({ ...prev, pointsPer100Inr: Number(e.target.value) || 10 }))
                }
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl tabular-nums"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-600 mb-1">Point Value (₹ / Unit)</label>
              <input
                type="number"
                min={0.25}
                step={0.25}
                max={50}
                value={config.redeemValuePerPoint}
                onChange={(e) =>
                  setConfig((prev) => ({ ...prev, redeemValuePerPoint: Number(e.target.value) || 1 }))
                }
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl tabular-nums"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-600 mb-1">Min Redeem Pts</label>
              <input
                type="number"
                min={1}
                max={1000}
                value={config.minRedeemPoints}
                onChange={(e) =>
                  setConfig((prev) => ({ ...prev, minRedeemPoints: Number(e.target.value) || 25 }))
                }
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl tabular-nums"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-600 mb-1">Welcome Bonus Pts</label>
              <input
                type="number"
                min={0}
                max={500}
                value={config.welcomeBonusPoints}
                onChange={(e) =>
                  setConfig((prev) => ({ ...prev, welcomeBonusPoints: Number(e.target.value) || 0 }))
                }
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl tabular-nums"
              />
            </div>
          </div>

          <div className="flex items-center justify-between pt-2">
            {savedNotice ? (
              <span className="inline-flex items-center gap-1.5 text-xs font-dm font-semibold text-emerald-700">
                <CheckCircle2 className="w-4 h-4" />
                <span>Saved loyalty rules</span>
              </span>
            ) : (
              <span className="text-[11px] font-dm text-slate-500">
                Max discount per order capped at {config.maxBillDiscountPercent}%
              </span>
            )}
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-dm font-semibold transition-colors cursor-pointer flex items-center gap-1.5"
            >
              <Save className="w-3.5 h-3.5" />
              <span>Save Rules</span>
            </button>
          </div>
        </form>

        {/* Quick Member Enrollment */}
        <form
          onSubmit={handleEnrollMember}
          className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3"
        >
          <h3 className="font-yatra text-lg text-slate-900 flex items-center gap-2">
            <Users className="w-4 h-4 text-slate-700" />
            <span>Enroll Walk-In Guest</span>
          </h3>
          <div className="space-y-2.5 text-xs font-dm">
            <input
              type="text"
              value={guestName}
              onChange={(e) => setGuestName(e.target.value)}
              placeholder="Guest Name"
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
            />
            <input
              type="tel"
              required
              value={guestPhone}
              onChange={(e) => setGuestPhone(e.target.value)}
              placeholder="Phone Number *"
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
            />
            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-forest hover:bg-forest-dark text-white text-xs font-dm font-semibold transition-colors cursor-pointer"
            >
              Enroll &amp; Grant {config.welcomeBonusPoints} Bonus Pts
            </button>
            {enrollNotice && (
              <p className="text-[11px] font-semibold text-emerald-700">{enrollNotice}</p>
            )}
          </div>
        </form>
      </div>

      {/* Member Directory */}
      <section className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h3 className="font-yatra text-lg text-slate-900 flex items-center gap-2">
            <Award className="w-4 h-4 text-amber-600" />
            <span>Member Points Ledger</span>
          </h3>
          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search phone, name or tier..."
              className="w-full pl-9 pr-3 py-2 text-xs font-dm bg-slate-50 border border-slate-200 rounded-xl"
            />
          </div>
        </div>

        {filteredMembers.length === 0 ? (
          <div className="p-8 text-center border border-dashed border-slate-200 rounded-xl space-y-1.5">
            <p className="font-dm text-sm font-semibold text-slate-800">No loyalty members yet</p>
            <p className="font-dm text-xs text-slate-500">
              Guests automatically earn points when paying via Cart Checkout or can be enrolled above.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs font-dm">
              <thead>
                <tr className="border-b border-slate-200 text-[11px] uppercase tracking-wider text-slate-500">
                  <th className="py-2.5 pr-4">Guest</th>
                  <th className="py-2.5 px-4">Tier</th>
                  <th className="py-2.5 px-4 text-right">Points Balance</th>
                  <th className="py-2.5 px-4 text-right">Visits</th>
                  <th className="py-2.5 px-4 text-right">Total Spend</th>
                  <th className="py-2.5 pl-4 text-right">Adjust Points</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredMembers.map((member) => (
                  <tr key={member.id} className="hover:bg-slate-50/60">
                    <td className="py-3 pr-4">
                      <div className="font-semibold text-slate-900">{member.name}</div>
                      <div className="font-mono text-[11px] text-slate-500">{member.phone}</div>
                    </td>
                    <td className="py-3 px-4">
                      <span className="px-2 py-0.5 rounded-md border border-slate-200 bg-slate-50 font-semibold text-slate-800">
                        {member.tier}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right font-mono font-bold text-slate-900 tabular-nums">
                      {member.pointsBalance} pts
                    </td>
                    <td className="py-3 px-4 text-right tabular-nums text-slate-700">
                      {member.visitCount}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-700">
                      {formatPrice(Math.round(member.totalSpent || 0))}
                    </td>
                    <td className="py-3 pl-4 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => updateLoyaltyMemberPoints(member.id, 50, 'Manager bonus')}
                          className="px-2 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 font-semibold cursor-pointer inline-flex items-center gap-0.5 tabular-nums"
                        >
                          <Plus className="w-3 h-3" />
                          <span>50</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => updateLoyaltyMemberPoints(member.id, -25, 'Manual deduction')}
                          className="px-2 py-1 rounded-lg bg-slate-50 hover:bg-slate-100 text-slate-700 border border-slate-200 font-semibold cursor-pointer inline-flex items-center gap-0.5 tabular-nums"
                        >
                          <Minus className="w-3 h-3" />
                          <span>25</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
};
