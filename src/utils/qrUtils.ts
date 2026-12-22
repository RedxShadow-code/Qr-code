import QRCode from 'qrcode';
import {
  resolveTenantPublicBaseUrl,
  getPlatformBaseDomain,
  DEFAULT_PLATFORM_DOMAIN,
  normalizeHostname,
} from './domainUtils';

export interface QrUrlOptions {
  route?: 'welcome' | 'menu' | 'office-box' | 'reserve' | 'home' | 'portal';
  tenant?: string;
  tableNumber?: string;
  floor?: string;
  source?: string;
  customPath?: string;
  baseUrl?: string;
  customDomain?: string;
  subdomain?: string;
}

export interface QrRenderOptions {
  color?: string; // Hex color e.g. #1E3D2F
  bgColor?: string; // Background color e.g. #FFFFFF
  width?: number; // Pixel width
  margin?: number; // Quiet zone margin
  errorCorrectionLevel?: 'L' | 'M' | 'Q' | 'H';
}

/**
 * Builds the canonical and scan-proof QR code URL for the application.
 * Generates clean branded domain URLs (e.g. https://sri-harivansh.foodiebite.app/welcome?tenant=...)
 * and never exposes ephemeral AI Studio preview origins by default.
 */
export function buildQrTargetUrl(options: QrUrlOptions = {}): string {
  const {
    route = 'welcome',
    tenant = '',
    tableNumber = '',
    floor = '',
    source = 'qr_standee',
    customPath,
    baseUrl,
    customDomain,
    subdomain
  } = options;

  const origin = resolveTenantPublicBaseUrl(
    {
      slug: tenant || undefined,
      id: tenant || undefined,
      customDomain,
      subdomain
    },
    baseUrl
  );

  let targetRoute = `/${route}`;
  if (customPath) {
    targetRoute = customPath.startsWith('/') ? customPath : `/${customPath}`;
  }

  // Construct query parameters
  const params = new URLSearchParams();
  if (tenant && tenant.trim()) {
    params.set('tenant', tenant.trim());
  }
  if (tableNumber && tableNumber.trim()) {
    params.set('table', tableNumber.trim());
  }
  if (floor && floor.trim()) {
    params.set('floor', floor.trim());
  }
  if (source) {
    params.set('source', source);
  }

  const queryString = params.toString() ? `?${params.toString()}` : '';

  return `${origin}${targetRoute}${queryString}`;
}

/**
 * Parses any scanned QR code URL or text payload to extract tenant, destination, floor, and table metadata.
 */
export function parseQrScannedPayload(payload: string): {
  isValid: boolean;
  tenant?: string;
  table?: string;
  floor?: string;
  route?: string;
  source?: string;
  targetUrl: string;
} {
  if (!payload || !payload.trim()) {
    return { isValid: false, targetUrl: '' };
  }

  const clean = payload.trim();
  let tenant: string | undefined;
  let table: string | undefined;
  let floor: string | undefined;
  let route: string | undefined;
  let source: string | undefined;

  try {
    // If it's a full URL
    if (clean.startsWith('http://') || clean.startsWith('https://')) {
      const url = new URL(clean);

      // Check standard pathname route e.g. /menu or /welcome
      const cleanPath = url.pathname.replace(/^\/+/, '');
      if (cleanPath) {
        route = cleanPath;
      }

      // Check standard search params
      tenant = url.searchParams.get('tenant') || url.searchParams.get('r') || url.searchParams.get('restaurant') || undefined;
      table = url.searchParams.get('table') || url.searchParams.get('t') || undefined;
      floor = url.searchParams.get('floor') || url.searchParams.get('f') || undefined;
      source = url.searchParams.get('source') || undefined;

      // Extract tenant slug from path routes (/qr/:slug, /menu/:slug, /m/:slug, /r/:slug) when ?tenant= is absent
      if (!tenant && cleanPath) {
        const pathParts = cleanPath.split('/').filter(Boolean);
        if (
          pathParts.length >= 2 &&
          ['qr', 'menu', 'm', 'r'].includes(pathParts[0].toLowerCase())
        ) {
          tenant = decodeURIComponent(pathParts[1]);
        }
      }

      // Extract tenant slug from branded subdomain host when ?tenant= is absent
      if (!tenant) {
        const host = normalizeHostname(url.hostname);
        const activeRoot = getPlatformBaseDomain();
        for (const root of [activeRoot, DEFAULT_PLATFORM_DOMAIN]) {
          if (root && host.endsWith(`.${root}`)) {
            const sub = host.slice(0, -(root.length + 1));
            if (sub && sub !== 'www') {
              tenant = sub;
              break;
            }
          }
        }
      }

      // Check legacy hash params if scanned from an older QR code
      if (url.hash) {
        const hashPart = url.hash.startsWith('#') ? url.hash.slice(1) : url.hash;
        const [hashRoute, hashQuery] = hashPart.split('?');
        if (hashRoute && hashRoute.replace(/^\/+/, '')) {
          route = hashRoute.replace(/^\/+/, '');
        }

        if (hashQuery) {
          const hashParams = new URLSearchParams(hashQuery);
          tenant = hashParams.get('tenant') || hashParams.get('r') || hashParams.get('restaurant') || tenant;
          table = hashParams.get('table') || hashParams.get('t') || table;
          floor = hashParams.get('floor') || hashParams.get('f') || floor;
          source = hashParams.get('source') || source;
        }
      }

      return {
        isValid: true,
        tenant,
        table,
        floor,
        route,
        source,
        targetUrl: clean
      };
    }

    // If it's a relative link or table string
    if (clean.startsWith('/') || clean.startsWith('#')) {
      const cleanPath = clean.startsWith('#') ? clean.slice(1) : clean;
      const normalizedPath = cleanPath.startsWith('/') ? cleanPath : `/${cleanPath}`;
      const baseOrigin = resolveTenantPublicBaseUrl();
      const targetUrl = `${baseOrigin}${normalizedPath}`;
      const relUrl = new URL(targetUrl);
      const relPath = relUrl.pathname.replace(/^\/+/, '');
      const relParts = relPath.split('/').filter(Boolean);
      const relTenant =
        relUrl.searchParams.get('tenant') ||
        relUrl.searchParams.get('r') ||
        relUrl.searchParams.get('restaurant') ||
        (relParts.length >= 2 && ['qr', 'menu', 'm', 'r'].includes(relParts[0].toLowerCase())
          ? decodeURIComponent(relParts[1])
          : undefined);
      return {
        isValid: true,
        tenant: relTenant,
        table: relUrl.searchParams.get('table') || relUrl.searchParams.get('t') || undefined,
        floor: relUrl.searchParams.get('floor') || relUrl.searchParams.get('f') || undefined,
        route: relPath || undefined,
        source: relUrl.searchParams.get('source') || undefined,
        targetUrl
      };
    }

    // If it's just raw table text like "Table 04" or "T4"
    if (clean.toLowerCase().includes('table') || /^\d+$/.test(clean)) {
      return {
        isValid: true,
        table: clean,
        targetUrl: buildQrTargetUrl({ tableNumber: clean })
      };
    }

    return {
      isValid: false,
      targetUrl: clean
    };
  } catch {
    return {
      isValid: false,
      targetUrl: clean
    };
  }
}

/**
 * Generates a high-quality data URL (base64 PNG) for any target URL or payload.
 */
export async function generateQrDataUrl(
  text: string,
  options: QrRenderOptions = {}
): Promise<string> {
  const {
    color = '#1E3D2F',
    bgColor = '#FFFFFF',
    width = 600,
    margin = 2,
    errorCorrectionLevel = 'H'
  } = options;

  return QRCode.toDataURL(text, {
    width,
    margin,
    color: {
      dark: color,
      light: bgColor
    },
    errorCorrectionLevel
  });
}

/**
 * Generates an SVG string representation of the QR code.
 */
export async function generateQrSvg(
  text: string,
  options: QrRenderOptions = {}
): Promise<string> {
  const {
    color = '#1E3D2F',
    bgColor = '#FFFFFF',
    margin = 2,
    errorCorrectionLevel = 'H'
  } = options;

  return QRCode.toString(text, {
    type: 'svg',
    margin,
    color: {
      dark: color,
      light: bgColor
    },
    errorCorrectionLevel
  });
}

/**
 * Downloads a high-resolution QR code PNG image.
 */
export async function downloadQrCodePng(
  text: string,
  filename: string = 'restaurant-qr.png',
  options: QrRenderOptions = {}
): Promise<void> {
  try {
    const dataUrl = await generateQrDataUrl(text, {
      width: 1000,
      margin: 3,
      ...options
    });

    const link = document.createElement('a');
    link.href = dataUrl;
    link.download = filename.endsWith('.png') ? filename : `${filename}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  } catch (err) {
    console.error('Failed to download QR PNG:', err);
  }
}

export interface UpiUriOptions {
  vpa: string;
  name: string;
  amount: number;
  note?: string;
  transactionRef?: string;
}

/**
 * Builds a standard NPCI compliant UPI Intent URI.
 * Generates upi://pay?pa=...&pn=...&am=...&cu=INR&tn=...
 * Supported by Google Pay, PhonePe, Paytm, BHIM, Navi, Cred, and all Indian banking apps.
 */
export function buildUpiUri(options: UpiUriOptions): string {
  const { vpa, name, amount, note = 'Restaurant Table Order', transactionRef } = options;
  const cleanVpa = (vpa || 'sriharivansh@icici').trim();
  const cleanName = (name || 'Sri Harivansh Kitchens').trim();
  const cleanAmount = Math.max(0, amount).toFixed(2);
  
  const params = new URLSearchParams();
  params.set('pa', cleanVpa);
  params.set('pn', cleanName);
  params.set('am', cleanAmount);
  params.set('cu', 'INR');
  if (note) {
    params.set('tn', note.slice(0, 50));
  }
  if (transactionRef) {
    params.set('tr', transactionRef);
  }

  return `upi://pay?${params.toString()}`;
}
