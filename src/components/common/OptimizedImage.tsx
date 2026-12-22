import React, { useState, useEffect, useRef, useMemo } from 'react';
import { Utensils } from 'lucide-react';
import {
  optimizeImageUrl,
  buildResponsiveSrcSet,
  getShimmerPlaceholder,
} from '../../utils/imageOptimizer';
import { BRAND_ASSETS } from '../../utils/brandAssets';

interface OptimizedImageProps extends React.ImgHTMLAttributes<HTMLImageElement> {
  src: string;
  alt: string;
  priority?: boolean;
  targetWidth?: number;
  targetHeight?: number;
  fallbackSrc?: string;
  fallbackLabel?: string;
  sizes?: string;
  containerClassName?: string;
}

/**
 * OptimizedImage Component
 * - Prevents Cumulative Layout Shift (CLS) with container and shimmer placeholder
 * - Applies native lazy loading, responsive srcSet, and asynchronous decoding
 * - Immediately reveals already-cached images without a blank flash
 * - Graceful two-stage fallback: tries fallbackSrc, then renders a clean typographic card
 */
export const OptimizedImage: React.FC<OptimizedImageProps> = ({
  src,
  alt,
  priority = false,
  targetWidth = 600,
  targetHeight,
  fallbackSrc = BRAND_ASSETS.thaliHero,
  fallbackLabel,
  sizes = '(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw',
  className = '',
  containerClassName = '',
  style,
  ...rest
}) => {
  const imgRef = useRef<HTMLImageElement | null>(null);
  const [isLoaded, setIsLoaded] = useState(false);
  const [hasError, setHasError] = useState(false);
  const [fallbackFailed, setFallbackFailed] = useState(false);

  const effectiveSource = hasError ? fallbackSrc : src || fallbackSrc;

  const optimizedSrc = useMemo(
    () =>
      hasError
        ? fallbackSrc
        : optimizeImageUrl(effectiveSource, {
            width: targetWidth,
            height: targetHeight,
          }),
    [effectiveSource, fallbackSrc, hasError, targetWidth, targetHeight]
  );

  const responsiveSrcSet = useMemo(() => {
    if (hasError) return undefined;
    const widths = [
      Math.max(320, Math.round(targetWidth * 0.6)),
      targetWidth,
      Math.min(1200, Math.round(targetWidth * 1.5)),
    ];
    return buildResponsiveSrcSet(effectiveSource, widths, {
      height: targetHeight,
    });
  }, [effectiveSource, hasError, targetWidth, targetHeight]);

  // Reset state when src changes and immediately show cached images
  useEffect(() => {
    setHasError(false);
    setFallbackFailed(false);
    const node = imgRef.current;
    if (node && node.complete && node.naturalWidth > 0) {
      setIsLoaded(true);
    } else {
      setIsLoaded(false);
    }
  }, [src]);

  if (fallbackFailed || !optimizedSrc) {
    return (
      <div
        role="img"
        aria-label={fallbackLabel || alt}
        data-testid="optimized-image-fallback"
        className={`relative w-full h-full overflow-hidden bg-gradient-to-br from-parchment to-gold/20 flex flex-col items-center justify-center gap-2 px-4 text-center text-charcoal/70 ${containerClassName}`}
      >
        <Utensils className="w-7 h-7 text-saffron-dark shrink-0" aria-hidden="true" />
        <span className="font-yatra text-sm leading-snug line-clamp-2">
          {fallbackLabel || alt}
        </span>
      </div>
    );
  }

  return (
    <div className={`relative w-full h-full overflow-hidden bg-parchment-dark/40 ${containerClassName}`}>
      {/* Shimmer Placeholder while image is downloading */}
      {!isLoaded && (
        <div
          data-testid="optimized-image-shimmer"
          className="absolute inset-0 w-full h-full bg-cover bg-center animate-pulse opacity-85 motion-reduce:animate-none"
          style={{
            backgroundImage: `url("${getShimmerPlaceholder(targetWidth, targetHeight || 300)}")`,
          }}
          aria-hidden="true"
        />
      )}

      {/* Actual Image */}
      <img
        ref={imgRef}
        src={optimizedSrc}
        srcSet={responsiveSrcSet}
        sizes={responsiveSrcSet ? sizes : undefined}
        alt={alt}
        width={targetWidth}
        height={targetHeight}
        loading={priority ? 'eager' : 'lazy'}
        decoding="async"
        fetchPriority={priority ? 'high' : 'auto'}
        onLoad={() => setIsLoaded(true)}
        onError={() => {
          if (!hasError && fallbackSrc && optimizedSrc !== fallbackSrc) {
            setHasError(true);
            setIsLoaded(false);
          } else {
            setFallbackFailed(true);
          }
        }}
        referrerPolicy="no-referrer"
        className={`w-full h-full object-cover transition-opacity duration-300 ease-out motion-reduce:transition-none ${
          isLoaded ? 'opacity-100' : 'opacity-0'
        } ${className}`}
        style={style}
        {...rest}
      />
    </div>
  );
};
