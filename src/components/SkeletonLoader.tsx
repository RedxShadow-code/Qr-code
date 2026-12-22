import React from 'react';

interface SkeletonProps {
  className?: string;
  variant?: 'rectangular' | 'circular' | 'rounded';
  width?: string | number;
  height?: string | number;
}

export const Skeleton: React.FC<SkeletonProps> = ({
  className = '',
  variant = 'rounded',
  width,
  height
}) => {
  const variantClass = 
    variant === 'circular' ? 'rounded-full' :
    variant === 'rectangular' ? 'rounded-none' :
    'rounded-xl';

  return (
    <div
      className={`relative overflow-hidden bg-parchment-dark/40 animate-pulse ${variantClass} ${className}`}
      style={{
        width: width !== undefined ? width : undefined,
        height: height !== undefined ? height : undefined
      }}
    >
      <div 
        className="absolute inset-0 -translate-x-full animate-[shimmer_1.8s_infinite] bg-gradient-to-r from-transparent via-white/30 to-transparent"
        style={{
          backgroundImage: 'linear-gradient(90deg, transparent, rgba(255,255,255,0.35), transparent)'
        }}
      />
    </div>
  );
};

export const DishCardSkeleton: React.FC<{ compact?: boolean }> = ({ compact = false }) => {
  if (compact) {
    return (
      <div className="bg-white rounded-2xl border border-gold/30 p-3 shadow-2xs space-y-2.5 animate-pulse">
        <Skeleton className="h-28 w-full rounded-xl" />
        <div className="space-y-1.5 pt-1">
          <div className="flex justify-between items-center">
            <Skeleton className="h-4 w-2/3" />
            <Skeleton className="h-4 w-12" />
          </div>
          <Skeleton className="h-3 w-full" />
          <Skeleton className="h-3 w-4/5" />
        </div>
        <div className="pt-2 flex justify-between items-center border-t border-gold/15">
          <Skeleton className="h-6 w-16 rounded-lg" />
          <Skeleton className="h-7 w-20 rounded-lg" />
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-3xl border border-gold/30 overflow-hidden shadow-sm flex flex-col justify-between animate-pulse">
      <div className="relative h-56 w-full bg-parchment-dark/30">
        <Skeleton className="w-full h-full rounded-none" />
        <div className="absolute top-4 left-4">
          <Skeleton className="w-6 h-6 rounded-md" />
        </div>
        <div className="absolute top-4 right-4">
          <Skeleton className="w-20 h-6 rounded-full" />
        </div>
      </div>

      <div className="p-5 space-y-4 flex-grow flex flex-col justify-between">
        <div className="space-y-2">
          <div className="flex justify-between items-start gap-2">
            <Skeleton className="h-6 w-3/4 rounded-md" />
            <Skeleton className="h-6 w-16 rounded-md" />
          </div>
          <Skeleton className="h-3.5 w-full rounded" />
          <Skeleton className="h-3.5 w-5/6 rounded" />
        </div>

        <div className="flex gap-1.5 pt-1">
          <Skeleton className="h-5 w-16 rounded-md" />
          <Skeleton className="h-5 w-20 rounded-md" />
          <Skeleton className="h-5 w-14 rounded-md" />
        </div>

        <div className="pt-3 border-t border-gold/20 flex items-center justify-between gap-3">
          <Skeleton className="h-9 w-28 rounded-xl" />
          <Skeleton className="h-9 w-32 rounded-xl" />
        </div>
      </div>
    </div>
  );
};

export const MenuPageSkeleton: React.FC = () => {
  return (
    <div className="space-y-8 animate-pulse max-w-7xl mx-auto px-4 py-6">
      {/* Category Pills Bar Skeleton */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2">
        {[1, 2, 3, 4, 5, 6, 7].map((i) => (
          <Skeleton key={i} className="h-10 w-28 shrink-0 rounded-2xl" />
        ))}
      </div>

      {/* Subcategory strip */}
      <div className="flex items-center gap-2">
        {[1, 2, 3, 4].map((i) => (
          <Skeleton key={i} className="h-7 w-24 rounded-lg" />
        ))}
      </div>

      {/* Grid of Dishes */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {[1, 2, 3, 4, 5, 6].map((i) => (
          <DishCardSkeleton key={i} />
        ))}
      </div>
    </div>
  );
};

export const HomePageSkeleton: React.FC = () => {
  return (
    <div className="space-y-12 max-w-6xl mx-auto px-4 py-8 animate-pulse">
      {/* Hero Banner */}
      <div className="h-96 w-full rounded-3xl bg-parchment-dark/30 p-8 flex flex-col justify-end space-y-4">
        <Skeleton className="h-6 w-32 rounded-full" />
        <Skeleton className="h-12 w-3/4 max-w-xl rounded-xl" />
        <Skeleton className="h-5 w-2/3 max-w-md rounded" />
        <div className="flex gap-3 pt-2">
          <Skeleton className="h-11 w-36 rounded-xl" />
          <Skeleton className="h-11 w-36 rounded-xl" />
        </div>
      </div>

      {/* Highlights Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {[1, 2, 3, 4].map((i) => (
          <Skeleton key={i} className="h-28 rounded-2xl" />
        ))}
      </div>
    </div>
  );
};
