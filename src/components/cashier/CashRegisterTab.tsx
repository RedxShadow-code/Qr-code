import React, { useState, useMemo } from 'react';
import { 
  Banknote, 
  Calculator, 
  CheckCircle2, 
  Printer, 
  RotateCcw, 
  DollarSign, 
  AlertCircle, 
  Receipt, 
  Coins,
  ArrowRight
} from 'lucide-react';
import { triggerHaptic } from '../../utils/haptics';
import { soundEffects } from '../../utils/soundEffects';

interface CashRegisterTabProps {
  onOrderSettled?: (orderId: string, amount: number) => void;
}

export const CashRegisterTab: React.FC<CashRegisterTabProps> = ({ onOrderSettled }) => {
  const [billAmount, setBillAmount] = useState<number>(499);
  const [tenderedAmount, setTenderedAmount] = useState<number>(500);
  const [tableNumber, setTableNumber] = useState<string>('04');
  const [isSettled, setIsSettled] = useState(false);
  const [settledTime, setSettledTime] = useState<string>('');

  // Calculate change
  const changeDue = useMemo(() => {
    return Math.max(0, tenderedAmount - billAmount);
  }, [billAmount, tenderedAmount]);

  const isShortage = tenderedAmount < billAmount && tenderedAmount > 0;
  const shortageAmount = isShortage ? billAmount - tenderedAmount : 0;

  // Currency notes & coins breakdown for optimal change return
  const denominations = useMemo(() => {
    if (changeDue <= 0) return [];
    let rem = changeDue;
    const notes = [
      { val: 500, label: '₹500 Note' },
      { val: 200, label: '₹200 Note' },
      { val: 100, label: '₹100 Note' },
      { val: 50, label: '₹50 Note' },
      { val: 20, label: '₹20 Note' },
      { val: 10, label: '₹10 Coin/Note' },
      { val: 5, label: '₹5 Coin' },
      { val: 2, label: '₹2 Coin' },
      { val: 1, label: '₹1 Coin' }
    ];

    const result: { label: string; count: number; val: number }[] = [];
    for (const n of notes) {
      if (rem >= n.val) {
        const count = Math.floor(rem / n.val);
        rem %= n.val;
        result.push({ label: n.label, count, val: n.val });
      }
    }
    return result;
  }, [changeDue]);

  const handleQuickTender = (amt: number) => {
    setTenderedAmount(amt);
    setIsSettled(false);
    triggerHaptic('light');
  };

  const handleAddTender = (extra: number) => {
    setTenderedAmount(prev => (prev || 0) + extra);
    setIsSettled(false);
    triggerHaptic('light');
  };

  const handleSettleCash = () => {
    setIsSettled(true);
    setSettledTime(new Date().toLocaleTimeString());
    triggerHaptic('success');
    soundEffects.playVoiceMatchChime();
    if (onOrderSettled) {
      onOrderSettled(`CASH-ORD-${Date.now().toString().slice(-4)}`, billAmount);
    }
  };

  const handlePrintReceipt = () => {
    triggerHaptic('medium');
    window.print();
  };

  return (
    <div className="space-y-6">
      
      {/* Intro Header */}
      <div className="p-4 sm:p-5 bg-gradient-to-r from-emerald-50 via-teal-50 to-emerald-50 border border-emerald-300 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-emerald-700 text-white flex items-center justify-center shrink-0 shadow-xs">
            <Banknote className="w-6 h-6 text-emerald-200" />
          </div>
          <div>
            <h2 className="text-sm sm:text-base font-bold text-emerald-950 font-yatra">
              Cash Drawer & Tender Change Calculator
            </h2>
            <p className="text-xs text-emerald-800 leading-relaxed font-dm">
              Fast, error-free physical cash billing. Computes change to return and exact denomination count.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className="px-3 py-1 bg-emerald-100 text-emerald-800 text-[11px] font-mono font-bold rounded-lg border border-emerald-300">
            Cash Terminal Active
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        
        {/* Left 7 Columns: Calculator Inputs */}
        <div className="lg:col-span-7 bg-white p-6 sm:p-7 rounded-3xl border border-gold/40 shadow-sm space-y-6">
          
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Table Selector */}
            <div>
              <label className="block text-xs font-dm font-bold text-charcoal uppercase tracking-wider mb-1.5">
                Table Number:
              </label>
              <select
                value={tableNumber}
                onChange={(e) => setTableNumber(e.target.value)}
                className="w-full py-2.5 px-3.5 bg-parchment-light border border-gold/40 rounded-xl text-xs font-dm font-bold text-charcoal focus:outline-hidden"
              >
                {Array.from({ length: 24 }, (_, i) => String(i + 1).padStart(2, '0')).map(t => (
                  <option key={t} value={t}>Table {t} (Dine-in)</option>
                ))}
              </select>
            </div>

            {/* Bill Amount */}
            <div>
              <label className="block text-xs font-dm font-bold text-charcoal uppercase tracking-wider mb-1.5">
                Total Bill Amount (₹):
              </label>
              <div className="relative">
                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 font-bold text-charcoal/50 text-sm">₹</span>
                <input
                  type="number"
                  min="1"
                  value={billAmount}
                  onChange={(e) => {
                    setBillAmount(Number(e.target.value) || 0);
                    setIsSettled(false);
                  }}
                  className="w-full pl-8 pr-4 py-2 bg-parchment-light border border-gold/40 rounded-xl text-base font-mono font-bold text-charcoal focus:outline-hidden focus:border-forest"
                />
              </div>
            </div>
          </div>

          {/* Tendered Cash Amount */}
          <div className="space-y-2">
            <label className="block text-xs font-dm font-bold text-charcoal uppercase tracking-wider">
              Cash Tendered by Customer (₹):
            </label>
            <div className="relative">
              <span className="absolute left-3.5 top-1/2 -translate-y-1/2 font-bold text-emerald-700 text-lg">₹</span>
              <input
                type="number"
                min="0"
                value={tenderedAmount}
                onChange={(e) => {
                  setTenderedAmount(Number(e.target.value) || 0);
                  setIsSettled(false);
                }}
                className="w-full pl-9 pr-4 py-3 bg-white border-2 border-emerald-600/40 rounded-xl text-xl font-mono font-bold text-emerald-950 focus:outline-hidden focus:border-emerald-600 shadow-inner"
              />
            </div>

            {/* Quick Tender Buttons */}
            <div className="flex flex-wrap items-center gap-1.5 pt-1">
              <span className="text-[10px] font-mono text-muted mr-1">Quick Tender:</span>
              <button
                type="button"
                onClick={() => handleQuickTender(billAmount)}
                className="px-2.5 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-300 text-xs font-mono font-bold transition-all cursor-pointer"
              >
                Exact (₹{billAmount})
              </button>
              <button
                type="button"
                onClick={() => handleQuickTender(Math.ceil(billAmount / 100) * 100)}
                className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-300 text-xs font-mono font-bold transition-all cursor-pointer"
              >
                Round ₹{Math.ceil(billAmount / 100) * 100}
              </button>
              <button
                type="button"
                onClick={() => handleQuickTender(500)}
                className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-300 text-xs font-mono font-bold transition-all cursor-pointer"
              >
                ₹500 Note
              </button>
              <button
                type="button"
                onClick={() => handleQuickTender(2000)}
                className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-300 text-xs font-mono font-bold transition-all cursor-pointer"
              >
                ₹2000 Note
              </button>
              <button
                type="button"
                onClick={() => handleAddTender(100)}
                className="px-2 py-1 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-300 text-xs font-mono font-bold transition-all cursor-pointer"
              >
                +₹100
              </button>
              <button
                type="button"
                onClick={() => handleAddTender(500)}
                className="px-2 py-1 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-300 text-xs font-mono font-bold transition-all cursor-pointer"
              >
                +₹500
              </button>
            </div>
          </div>

          {/* Settle Action Button */}
          <div className="pt-3 border-t border-gold/20 flex flex-col sm:flex-row items-center gap-3">
            <button
              type="button"
              disabled={tenderedAmount < billAmount}
              onClick={handleSettleCash}
              className="w-full sm:flex-1 py-3.5 px-6 rounded-2xl bg-emerald-700 hover:bg-emerald-800 text-white font-dm font-bold text-sm shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer hover:scale-[1.02] active:scale-95 disabled:opacity-50"
            >
              <CheckCircle2 className="w-5 h-5 text-emerald-200" />
              <span>Mark Paid in Cash & Settle Bill</span>
            </button>

            {isSettled && (
              <button
                type="button"
                onClick={handlePrintReceipt}
                className="w-full sm:w-auto py-3.5 px-5 rounded-2xl bg-stone-100 hover:bg-stone-200 border border-stone-300 text-stone-800 font-dm font-bold text-xs transition-all flex items-center justify-center gap-2 cursor-pointer"
              >
                <Printer className="w-4 h-4 text-stone-600" />
                <span>Print Receipt</span>
              </button>
            )}
          </div>

        </div>

        {/* Right 5 Columns: Change & Denomination Breakdown Display */}
        <div className="lg:col-span-5 space-y-4">
          
          {/* Main Change To Return Card */}
          <div className={`p-6 rounded-3xl border-2 transition-all shadow-md ${
            isShortage 
              ? 'bg-rose-50 border-rose-300' 
              : 'bg-gradient-to-br from-emerald-50 via-white to-emerald-50 border-emerald-400'
          }`}>
            <span className="text-[11px] font-dm font-bold uppercase tracking-wider text-charcoal/60 block">
              {isShortage ? 'Payment Shortage' : 'Change to Return to Customer:'}
            </span>

            <div className="flex items-baseline gap-1 mt-1">
              <span className={`text-4xl sm:text-5xl font-mono font-black ${isShortage ? 'text-rose-700' : 'text-emerald-800'}`}>
                ₹{isShortage ? shortageAmount : changeDue}
              </span>
              <span className="text-xs font-dm text-charcoal/60">
                {isShortage ? 'due from customer' : 'return to customer'}
              </span>
            </div>

            {isShortage ? (
              <p className="mt-2 text-xs font-dm text-rose-800 flex items-center gap-1.5">
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                <span>Customer tendered less than the bill total.</span>
              </p>
            ) : changeDue === 0 ? (
              <p className="mt-2 text-xs font-dm text-emerald-800 flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>Exact cash received. Zero change required.</span>
              </p>
            ) : (
              <div className="mt-4 pt-4 border-t border-emerald-200/80 space-y-2">
                <span className="text-xs font-dm font-bold text-emerald-950 flex items-center gap-1.5">
                  <Coins className="w-3.5 h-3.5 text-emerald-700" />
                  <span>Optimal Currency Breakdown:</span>
                </span>
                
                <div className="space-y-1">
                  {denominations.map(d => (
                    <div key={d.label} className="flex items-center justify-between text-xs font-dm bg-white/80 p-2 rounded-xl border border-emerald-200">
                      <span className="text-charcoal font-medium">{d.label}</span>
                      <strong className="font-mono text-emerald-800 font-bold">{d.count} &times; ₹{d.val}</strong>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Settled Badge Confirmation */}
          {isSettled && (
            <div className="p-4 rounded-2xl bg-emerald-100 border border-emerald-300 text-emerald-950 text-xs font-dm space-y-1 animate-in fade-in duration-200">
              <div className="flex items-center gap-1.5 font-bold">
                <CheckCircle2 className="w-4 h-4 text-emerald-700" />
                <span>Table {tableNumber} Settled Successfully at {settledTime}</span>
              </div>
              <p className="text-[11px] text-emerald-800">
                Transaction recorded in local cashier shift audit log. Table ready for turnover.
              </p>
            </div>
          )}

        </div>

      </div>

    </div>
  );
};
