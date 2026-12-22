import React from 'react';
import { 
  Search, 
  X, 
  Filter, 
  Layers, 
  ChefHat, 
  Clock, 
  Truck, 
  CheckCircle2, 
  XCircle,
  RotateCcw
} from 'lucide-react';

export type OrderStatusFilter = 'all' | 'received' | 'preparing' | 'dispatched' | 'delivered' | 'cancelled';
export type OrderChannelFilter = 'all' | 'dine-in' | 'delivery' | 'pickup' | 'office-box';

interface GlobalOrderSearchBarProps {
  searchQuery: string;
  onSearchChange: (query: string) => void;
  statusFilter: OrderStatusFilter;
  onStatusChange: (status: OrderStatusFilter) => void;
  channelFilter?: OrderChannelFilter;
  onChannelChange?: (channel: OrderChannelFilter) => void;
  totalOrdersCount: number;
  filteredOrdersCount: number;
  onClearFilters: () => void;
  placeholder?: string;
  className?: string;
}

export const GlobalOrderSearchBar: React.FC<GlobalOrderSearchBarProps> = ({
  searchQuery,
  onSearchChange,
  statusFilter,
  onStatusChange,
  channelFilter = 'all',
  onChannelChange,
  totalOrdersCount,
  filteredOrdersCount,
  onClearFilters,
  placeholder = 'Search by customer name, order ID (e.g. 1024), or phone...',
  className = ''
}) => {
  const isFiltered = Boolean(searchQuery.trim() || statusFilter !== 'all' || channelFilter !== 'all');

  const statusOptions: { id: OrderStatusFilter; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'all', label: 'All Status', icon: Layers },
    { id: 'received', label: 'Received', icon: Clock },
    { id: 'preparing', label: 'Preparing', icon: ChefHat },
    { id: 'dispatched', label: 'Dispatched', icon: Truck },
    { id: 'delivered', label: 'Delivered', icon: CheckCircle2 },
    { id: 'cancelled', label: 'Cancelled', icon: XCircle }
  ];

  return (
    <div className={`bg-white border border-gold/40 rounded-2xl p-4 sm:p-5 shadow-sm space-y-3.5 transition-all ${className}`}>
      {/* Top Bar: Search Input & Metrics Counter */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        {/* Search Input Box */}
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-forest absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder={placeholder}
            className="w-full pl-10 pr-9 py-2.5 bg-parchment-light/60 border border-gold/30 rounded-xl text-xs sm:text-sm font-dm text-charcoal placeholder:text-muted focus:outline-none focus:ring-2 focus:ring-forest/30 focus:border-forest transition-all"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 p-1 rounded-full text-muted hover:text-charcoal hover:bg-gold/20 transition-all cursor-pointer"
              title="Clear search text"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Counter & Clear Button */}
        <div className="flex items-center justify-between sm:justify-end gap-2.5 shrink-0">
          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-parchment-light border border-gold/30 text-xs font-mono">
            <span className="text-muted">Showing:</span>
            <span className="font-bold text-forest-dark">{filteredOrdersCount}</span>
            <span className="text-muted">/</span>
            <span className="text-charcoal font-semibold">{totalOrdersCount}</span>
          </div>

          {isFiltered && (
            <button
              type="button"
              onClick={onClearFilters}
              className="px-3 py-1.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 hover:bg-rose-100 text-xs font-dm font-bold flex items-center gap-1.5 cursor-pointer transition-all shadow-2xs"
              title="Reset all active search and filter parameters"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset</span>
            </button>
          )}
        </div>
      </div>

      {/* Bottom Bar: Status Filter Buttons & Channel Dropdown */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pt-1 border-t border-gold/15">
        {/* Status Pill Buttons */}
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5">
          <span className="text-[11px] font-dm font-bold text-muted uppercase tracking-wider hidden sm:inline mr-1">
            Status:
          </span>
          {statusOptions.map((opt) => {
            const Icon = opt.icon;
            const isActive = statusFilter === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => onStatusChange(opt.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-dm font-bold flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-all ${
                  isActive
                    ? 'bg-forest text-white shadow-2xs ring-1 ring-forest'
                    : 'bg-parchment-light/80 text-charcoal hover:bg-parchment border border-gold/20'
                }`}
              >
                <Icon className={`w-3.5 h-3.5 ${isActive ? 'text-gold' : 'text-muted'}`} />
                <span>{opt.label}</span>
              </button>
            );
          })}
        </div>

        {/* Channel Dropdown Filter (If supported) */}
        {onChannelChange && (
          <div className="flex items-center gap-2 self-start md:self-auto shrink-0">
            <Filter className="w-3.5 h-3.5 text-forest" />
            <select
              value={channelFilter}
              onChange={(e) => onChannelChange(e.target.value as OrderChannelFilter)}
              aria-label="Filter orders by dining channel or type"
              className="px-3 py-1.5 rounded-xl bg-parchment-light border border-gold/30 text-xs font-dm font-bold text-charcoal focus:outline-none focus:ring-2 focus:ring-forest/30 cursor-pointer"
            >
              <option value="all">All Channels</option>
              <option value="dine-in">Dine-in / Table</option>
              <option value="pickup">Takeaway / Pickup</option>
              <option value="delivery">Home Delivery</option>
              <option value="office-box">Office Thali Box</option>
            </select>
          </div>
        )}
      </div>
    </div>
  );
};
