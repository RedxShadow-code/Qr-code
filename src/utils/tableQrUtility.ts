import QRCode from 'qrcode';
import { buildQrTargetUrl, QrRenderOptions } from './qrUtils';

export type QrThemePreset = 'forest' | 'saffron' | 'sandalwood' | 'slate' | 'crimson';

export interface TableQrThemeOption {
  id: QrThemePreset;
  name: string;
  qrColor: string;
  bgColor: string;
  accentColor: string;
  badgeBg: string;
  badgeText: string;
  description: string;
}

export const TABLE_QR_THEMES: Record<QrThemePreset, TableQrThemeOption> = {
  forest: {
    id: 'forest',
    name: 'Imperial Forest',
    qrColor: '#1E3D2F',
    bgColor: '#FFFFFF',
    accentColor: '#D97706',
    badgeBg: '#1E3D2F',
    badgeText: '#FFFDF9',
    description: 'Signature sattvic deep forest green with gold trim'
  },
  saffron: {
    id: 'saffron',
    name: 'Royal Saffron',
    qrColor: '#B45309',
    bgColor: '#FFFDF9',
    accentColor: '#F59E0B',
    badgeBg: '#B45309',
    badgeText: '#FFFFFF',
    description: 'Warm sacred ochre with rich royal warmth'
  },
  sandalwood: {
    id: 'sandalwood',
    name: 'Sandalwood Amber',
    qrColor: '#78350F',
    bgColor: '#FFFFFF',
    accentColor: '#B45309',
    badgeBg: '#78350F',
    badgeText: '#FFFFFF',
    description: 'Earthy premium sandalwood tone for wooden stands'
  },
  slate: {
    id: 'slate',
    name: 'Midnight Charcoal',
    qrColor: '#18181B',
    bgColor: '#FFFFFF',
    accentColor: '#52525B',
    badgeBg: '#18181B',
    badgeText: '#FFFFFF',
    description: 'Crisp, modern, high-contrast monochrome finish'
  },
  crimson: {
    id: 'crimson',
    name: 'Festive Crimson',
    qrColor: '#991B1B',
    bgColor: '#FFFDF9',
    accentColor: '#DC2626',
    badgeBg: '#991B1B',
    badgeText: '#FFFFFF',
    description: 'Vibrant celebratory red for banquets & weddings'
  }
};

export interface TableItemMeta {
  id: string;
  tableNumber: string;
  floorId: string;
  floorName: string;
  floorLevel?: string;
  seats: number;
  locationNotes?: string;
  status?: 'available' | 'occupied' | 'reserved' | 'cleaning';
  isActive: boolean;
}

export interface TableQrGeneratorOptions {
  tableNumber: string;
  floorName?: string;
  tenantSlug?: string;
  customDomain?: string;
  subdomain?: string;
  route?: 'menu' | 'welcome' | 'reserve';
  baseUrl?: string;
  theme?: QrThemePreset;
  customQrColor?: string;
  customBgColor?: string;
  centerBadge?: 'none' | 'logo' | 'table-number';
  logoUrl?: string;
  restaurantName?: string;
  restaurantTagline?: string;
  wifiSsid?: string;
  wifiPassword?: string;
  errorCorrectionLevel?: 'L' | 'M' | 'Q' | 'H';
  resolution?: number; // 600, 1200, 2400
}

/**
 * Builds the canonical scan URL for a specific table.
 */
export function buildTableMenuAccessUrl(options: {
  tableNumber: string;
  floorName?: string;
  tenantSlug?: string;
  customDomain?: string;
  subdomain?: string;
  route?: 'menu' | 'welcome' | 'reserve';
  baseUrl?: string;
}): string {
  const {
    tableNumber,
    floorName = 'Main Dining Hall',
    tenantSlug = 'default',
    customDomain,
    subdomain,
    route = 'menu',
    baseUrl
  } = options;

  return buildQrTargetUrl({
    route,
    tableNumber,
    floor: floorName,
    tenant: tenantSlug,
    customDomain,
    subdomain,
    source: 'table_qr_standee',
    baseUrl
  });
}

/**
 * Generates an SVG string representation of the table QR code.
 */
export async function generateTableQrSvg(
  targetUrl: string,
  options: {
    color?: string;
    bgColor?: string;
    errorCorrectionLevel?: 'L' | 'M' | 'Q' | 'H';
  } = {}
): Promise<string> {
  const {
    color = '#1E3D2F',
    bgColor = '#FFFFFF',
    errorCorrectionLevel = 'H'
  } = options;

  return QRCode.toString(targetUrl, {
    type: 'svg',
    margin: 2,
    color: {
      dark: color,
      light: bgColor
    },
    errorCorrectionLevel
  });
}

/**
 * Downloads a vector SVG file of the table QR code.
 */
export async function downloadTableQrSvg(
  targetUrl: string,
  filename: string,
  options: {
    color?: string;
    bgColor?: string;
    errorCorrectionLevel?: 'L' | 'M' | 'Q' | 'H';
  } = {}
): Promise<void> {
  try {
    const svgString = await generateTableQrSvg(targetUrl, options);
    const blob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename.endsWith('.svg') ? filename : `${filename}.svg`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  } catch (err) {
    console.error('Failed to download SVG QR code:', err);
    throw err;
  }
}

/**
 * Downloads high-resolution PNG of the table QR code with optional center badge.
 */
export async function downloadTableQrPng(
  targetUrl: string,
  filename: string,
  options: {
    color?: string;
    bgColor?: string;
    width?: number;
    errorCorrectionLevel?: 'L' | 'M' | 'Q' | 'H';
    centerBadge?: 'none' | 'logo' | 'table-number';
    tableNumber?: string;
    logoUrl?: string;
  } = {}
): Promise<void> {
  const {
    color = '#1E3D2F',
    bgColor = '#FFFFFF',
    width = 1200,
    errorCorrectionLevel = 'H',
    centerBadge = 'none',
    tableNumber = '',
    logoUrl
  } = options;

  try {
    // 1. Generate base QR code canvas
    const baseCanvas = document.createElement('canvas');
    await QRCode.toCanvas(baseCanvas, targetUrl, {
      width,
      margin: 3,
      color: {
        dark: color,
        light: bgColor
      },
      errorCorrectionLevel
    });

    // 2. If center badge is requested, render badge over canvas
    if (centerBadge !== 'none') {
      const ctx = baseCanvas.getContext('2d');
      if (ctx) {
        const center = width / 2;
        const badgeRadius = width * 0.11; // 22% of QR size

        // Background circle
        ctx.save();
        ctx.beginPath();
        ctx.arc(center, center, badgeRadius, 0, 2 * Math.PI, false);
        ctx.fillStyle = bgColor;
        ctx.fill();
        ctx.lineWidth = width * 0.012;
        ctx.strokeStyle = color;
        ctx.stroke();
        ctx.restore();

        if (centerBadge === 'table-number' && tableNumber) {
          ctx.save();
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillStyle = color;
          ctx.font = `bold ${Math.round(badgeRadius * 0.72)}px sans-serif`;
          ctx.fillText(tableNumber, center, center);
          ctx.restore();
        } else if (centerBadge === 'logo' && logoUrl) {
          try {
            await new Promise<void>((resolve) => {
              const img = new Image();
              img.crossOrigin = 'anonymous';
              img.onload = () => {
                ctx.save();
                ctx.beginPath();
                ctx.arc(center, center, badgeRadius * 0.85, 0, 2 * Math.PI, false);
                ctx.clip();
                const drawSize = badgeRadius * 1.7;
                ctx.drawImage(img, center - drawSize / 2, center - drawSize / 2, drawSize, drawSize);
                ctx.restore();
                resolve();
              };
              img.onerror = () => resolve(); // graceful fallback if logo fails
              img.src = logoUrl;
            });
          } catch {
            // ignore image error, base QR remains pristine
          }
        }
      }
    }

    // 3. Trigger download
    const dataUrl = baseCanvas.toDataURL('image/png');
    const link = document.createElement('a');
    link.href = dataUrl;
    link.download = filename.endsWith('.png') ? filename : `${filename}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  } catch (err) {
    console.error('Failed to download PNG QR code:', err);
    throw err;
  }
}

/**
 * Generates and downloads a complete, beautiful printable Table Standee Card (A6 / 4x6 inch standard).
 * Includes Restaurant Logo, Header, Table Badge, QR Code, Scan CTA, and Wi-Fi credentials.
 */
export async function generateAndDownloadTableStandee(options: {
  restaurantName: string;
  restaurantTagline?: string;
  logoUrl?: string;
  tableNumber: string;
  floorName: string;
  targetUrl: string;
  theme?: QrThemePreset;
  wifiSsid?: string;
  wifiPassword?: string;
}): Promise<void> {
  const {
    restaurantName,
    restaurantTagline = 'Digital Table Menu',
    logoUrl = '',
    tableNumber,
    floorName,
    targetUrl,
    theme = 'forest',
    wifiSsid,
    wifiPassword
  } = options;

  const themeOption = TABLE_QR_THEMES[theme] || TABLE_QR_THEMES.forest;

  // 1. Create high-resolution print canvas (A6 at 300 DPI: 1240 x 1748 px)
  const canvas = document.createElement('canvas');
  canvas.width = 1240;
  canvas.height = 1748;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Failed to get canvas 2d context');

  // Background
  ctx.fillStyle = '#FFFDF9'; // Sattvic parchment light
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Outer Decorative Royal Border
  ctx.lineWidth = 14;
  ctx.strokeStyle = '#E5C158'; // Gold
  ctx.strokeRect(40, 40, canvas.width - 80, canvas.height - 80);

  // Inner Thin Border
  ctx.lineWidth = 3;
  ctx.strokeStyle = themeOption.qrColor;
  ctx.strokeRect(55, 55, canvas.width - 110, canvas.height - 110);

  // Top Restaurant Header
  const centerX = canvas.width / 2;

  // Load and draw Logo if available
  let headerY = 160;
  if (logoUrl) {
    try {
      await new Promise<void>((resolve) => {
        const logoImg = new Image();
        logoImg.crossOrigin = 'anonymous';
        logoImg.onload = () => {
          ctx.save();
          const logoSize = 130;
          ctx.beginPath();
          ctx.arc(centerX, headerY, logoSize / 2, 0, 2 * Math.PI);
          ctx.clip();
          ctx.drawImage(logoImg, centerX - logoSize / 2, headerY - logoSize / 2, logoSize, logoSize);
          ctx.restore();

          // Logo ring
          ctx.lineWidth = 4;
          ctx.strokeStyle = '#E5C158';
          ctx.beginPath();
          ctx.arc(centerX, headerY, logoSize / 2 + 3, 0, 2 * Math.PI);
          ctx.stroke();
          headerY += 95;
          resolve();
        };
        logoImg.onerror = () => {
          headerY += 20;
          resolve();
        };
        logoImg.src = logoUrl;
      });
    } catch {
      headerY += 20;
    }
  }

  // Restaurant Name
  ctx.fillStyle = '#222222';
  ctx.font = 'bold 54px serif';
  ctx.textAlign = 'center';
  ctx.fillText(restaurantName.toUpperCase(), centerX, headerY);
  headerY += 46;

  // Tagline
  ctx.fillStyle = '#78716C';
  ctx.font = 'italic 26px sans-serif';
  ctx.fillText(restaurantTagline, centerX, headerY);
  headerY += 70;

  // Prominent Table Badge Box
  const badgeWidth = 720;
  const badgeHeight = 110;
  const badgeX = centerX - badgeWidth / 2;
  const badgeY = headerY;

  ctx.fillStyle = themeOption.qrColor;
  ctx.beginPath();
  ctx.roundRect(badgeX, badgeY, badgeWidth, badgeHeight, 20);
  ctx.fill();

  ctx.strokeStyle = '#E5C158';
  ctx.lineWidth = 4;
  ctx.stroke();

  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 50px sans-serif';
  ctx.fillText(`TABLE  ${tableNumber.toUpperCase()}`, centerX, badgeY + 54);

  ctx.fillStyle = '#E5C158';
  ctx.font = '600 24px sans-serif';
  ctx.fillText(floorName.toUpperCase(), centerX, badgeY + 88);

  headerY += badgeHeight + 50;

  // Generate QR code into a temporary canvas
  const qrCanvas = document.createElement('canvas');
  await QRCode.toCanvas(qrCanvas, targetUrl, {
    width: 620,
    margin: 2,
    color: {
      dark: themeOption.qrColor,
      light: '#FFFFFF'
    },
    errorCorrectionLevel: 'H'
  });

  // QR Container Card with Subtle Shadow & Border
  const qrCardSize = 680;
  const qrCardX = centerX - qrCardSize / 2;
  const qrCardY = headerY;

  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.roundRect(qrCardX, qrCardY, qrCardSize, qrCardSize, 28);
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#E7E5E4';
  ctx.stroke();

  // Draw QR in center of white card
  ctx.drawImage(qrCanvas, centerX - 310, qrCardY + 30, 620, 620);
  headerY += qrCardSize + 55;

  // Call to Action Instruction
  ctx.fillStyle = themeOption.qrColor;
  ctx.font = 'bold 34px sans-serif';
  ctx.fillText('SCAN TO VIEW LIVE MENU & ORDER', centerX, headerY);
  headerY += 40;

  ctx.fillStyle = '#57534E';
  ctx.font = '24px sans-serif';
  ctx.fillText('Point your phone camera • No app download required', centerX, headerY);
  headerY += 55;

  // Wi-Fi Details Box (if provided)
  if (wifiSsid) {
    const wifiBoxWidth = 720;
    const wifiBoxHeight = 85;
    const wifiBoxX = centerX - wifiBoxWidth / 2;
    const wifiBoxY = headerY;

    ctx.fillStyle = '#F5F5F4';
    ctx.beginPath();
    ctx.roundRect(wifiBoxX, wifiBoxY, wifiBoxWidth, wifiBoxHeight, 14);
    ctx.fill();

    ctx.fillStyle = '#44403C';
    ctx.font = '600 22px sans-serif';
    const wifiText = wifiPassword 
      ? `Guest Wi-Fi:  ${wifiSsid}   |   Password:  ${wifiPassword}`
      : `Guest Wi-Fi:  ${wifiSsid} (Free)`;
    ctx.fillText(wifiText, centerX, wifiBoxY + 52);
    headerY += wifiBoxHeight + 35;
  }

  // Footer Badge
  ctx.fillStyle = themeOption.qrColor;
  ctx.font = 'bold 22px sans-serif';
  ctx.fillText('DIGITAL TABLE MENU • SCAN ANYTIME', centerX, canvas.height - 85);

  // Trigger Download
  const safeRest = restaurantName.replace(/[^a-zA-Z0-9]/g, '_');
  const safeTable = tableNumber.replace(/[^a-zA-Z0-9]/g, '_');
  const filename = `${safeRest}_Standee_Table_${safeTable}.png`;

  const dataUrl = canvas.toDataURL('image/png');
  const link = document.createElement('a');
  link.href = dataUrl;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}
