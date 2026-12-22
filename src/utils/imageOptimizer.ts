/**
 * High-Performance Image Optimization Utility
 * 
 * Accelerates image delivery across the digital menu platform:
 * 1. CDN Dynamic Transformations: Enforces optimal resolution & WebP/AVIF format
 * 2. Low-Quality Image Placeholders (LQIP): Zero cumulative layout shift (CLS)
 * 3. In-Memory Preload & Cache: Instantaneous instant-switch for key thalis
 */

export interface ImageOptimizationOptions {
  width?: number;
  height?: number;
  quality?: number;
  format?: 'webp' | 'auto';
  fit?: 'crop' | 'cover' | 'fill';
}

/**
 * Optimizes an image URL by applying CDN transform parameters.
 * Automatically downscales multi-megabyte external photos to exact card dimensions
 * and requests compressed WebP/auto format.
 */
export function optimizeImageUrl(
  url: string | undefined | null,
  options: ImageOptimizationOptions = {}
): string {
  if (!url) return '';

  const {
    width = 600,
    quality = 75,
    format = 'auto',
    fit = 'crop'
  } = options;

  // 1. Unsplash CDN Optimization
  if (url.includes('images.unsplash.com')) {
    try {
      const parsed = new URL(url);
      parsed.searchParams.set('w', width.toString());
      parsed.searchParams.set('q', quality.toString());
      parsed.searchParams.set('auto', format);
      parsed.searchParams.set('fit', fit);
      if (options.height) {
        parsed.searchParams.set('h', options.height.toString());
      }
      return parsed.toString();
    } catch {
      return url;
    }
  }

  // 2. Pexels CDN Optimization
  if (url.includes('images.pexels.com')) {
    try {
      const parsed = new URL(url);
      parsed.searchParams.set('auto', 'compress');
      parsed.searchParams.set('cs', 'tinysrgb');
      parsed.searchParams.set('w', width.toString());
      if (options.height) {
        parsed.searchParams.set('h', options.height.toString());
        parsed.searchParams.set('fit', 'crop');
      }
      return parsed.toString();
    } catch {
      return url;
    }
  }

  // 3. Cloudinary CDN Optimization (skip if transform already present)
  if (url.includes('res.cloudinary.com') && url.includes('/upload/')) {
    const afterUpload = url.split('/upload/')[1] || '';
    const hasTransform = /^([a-z]{1,2}_[^/,]+,?)+\//.test(afterUpload);
    if (hasTransform) return url;
    const transform = options.height
      ? `c_${fit},w_${width},h_${options.height},q_${quality},f_auto`
      : `c_${fit},w_${width},q_${quality},f_auto`;
    return url.replace('/upload/', `/upload/${transform}/`);
  }

  // 4. Already compressed local bundled assets or data URLs: return as-is
  return url;
}

/**
 * Generates a responsive `srcSet` string for supported image CDNs so mobile
 * viewports fetch compact thumbnails instead of desktop-resolution photos.
 */
export function buildResponsiveSrcSet(
  url: string | undefined | null,
  widths: number[] = [360, 600, 960],
  options: Omit<ImageOptimizationOptions, 'width'> = {}
): string | undefined {
  if (!url) return undefined;
  const isResizableCdn =
    url.includes('images.unsplash.com') ||
    url.includes('images.pexels.com') ||
    (url.includes('res.cloudinary.com') && url.includes('/upload/'));
  if (!isResizableCdn) return undefined;

  const uniqueWidths = Array.from(new Set(widths)).sort((a, b) => a - b);
  return uniqueWidths
    .map((w) => {
      const scaledHeight =
        options.height && widths[1]
          ? Math.round((options.height / widths[1]) * w)
          : undefined;
      const candidate = optimizeImageUrl(url, {
        ...options,
        width: w,
        height: scaledHeight,
      });
      return `${candidate} ${w}w`;
    })
    .join(', ');
}

// Memoized shimmer SVG URIs by dimension to prevent repeated btoa allocations while scrolling
const shimmerCache = new Map<string, string>();

/**
 * Generates an SVG shimmer data URI for instant placeholder rendering
 * with warm parchment tones.
 */
export function getShimmerPlaceholder(width = 400, height = 260): string {
  const key = `${width}x${height}`;
  const cached = shimmerCache.get(key);
  if (cached) return cached;

  const svg = `<svg width="${width}" height="${height}" version="1.1" xmlns="http://www.w3.org/2000/svg"><defs><linearGradient id="shimmer" x1="0%" y1="0%" x2="100%" y2="0%"><stop stop-color="#fdfbf7" offset="0%" /><stop stop-color="#f5ede0" offset="50%" /><stop stop-color="#fdfbf7" offset="100%" /></linearGradient></defs><rect width="${width}" height="${height}" fill="#fbf7ee" /><rect width="${width}" height="${height}" fill="url(#shimmer)"><animate attributeName="x" from="-${width}" to="${width}" dur="1.4s" repeatCount="indefinite" /></rect></svg>`;
  const uri = `data:image/svg+xml;base64,${btoa(svg)}`;
  shimmerCache.set(key, uri);
  return uri;
}

// In-memory cache for preloaded image URLs
const preloadedImageCache = new Set<string>();

/**
 * Preload high-priority images into the browser cache
 */
export function preloadImage(url: string): Promise<void> {
  if (!url || preloadedImageCache.has(url)) {
    return Promise.resolve();
  }

  return new Promise((resolve) => {
    const img = new Image();
    img.src = url;
    img.onload = () => {
      preloadedImageCache.add(url);
      resolve();
    };
    img.onerror = () => {
      // Gracefully resolve to not block callers
      resolve();
    };
  });
}

/**
 * Preload multiple priority images (e.g. first batch of menu dishes)
 */
export function preloadPriorityImages(urls: string[]): void {
  if (typeof window === 'undefined') return;
  
  // Use requestIdleCallback or setTimeout to avoid blocking main thread
  const schedule = window.requestIdleCallback || ((cb) => setTimeout(cb, 100));
  schedule(() => {
    urls.slice(0, 6).forEach((url) => {
      if (url) preloadImage(url);
    });
  });
}
