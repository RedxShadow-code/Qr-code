/**
 * Zero-Dependency Batch Table QR Downloader Utility
 *
 * Supports:
 * 1. Standards-compliant ZIP archive generation (STORE method + CRC32) for downloading
 *    all dining table QR standees/codes in one file without extra npm dependencies.
 * 2. Sequential individual PNG downloads with progress & cancel support.
 * 3. Self-contained printable A4 HTML sheet download (vector SVG QRs, print-shop ready).
 * 4. CSV URL manifest export for spreadsheets & signage vendors.
 */

import QRCode from 'qrcode';
import {
  TABLE_QR_THEMES,
  QrThemePreset,
  buildTableMenuAccessUrl,
  generateTableQrSvg
} from './tableQrUtility';

export interface BatchTableEntry {
  tableNumber: string;
  floorId: string;
  floorName: string;
}

export interface BatchQrExportOptions {
  restaurantName: string;
  restaurantTagline?: string;
  logoUrl?: string;
  tenantSlug?: string;
  customDomain?: string;
  subdomain?: string;
  baseUrl?: string;
  route?: 'menu' | 'welcome' | 'reserve';
  theme?: QrThemePreset;
  centerBadge?: 'none' | 'logo' | 'table-number';
  includeWifi?: boolean;
  wifiSsid?: string;
  wifiPassword?: string;
  callToActionText?: string;
  exportMode?: 'standee' | 'qr-only';
  onProgress?: (completed: number, total: number, currentLabel: string) => void;
  signal?: AbortSignal;
}

export interface ZipFileEntry {
  name: string;
  data: Uint8Array;
}

/**
 * Sanitize arbitrary strings for safe filenames across OSes
 */
export function sanitizeFilenameSegment(input: string, fallback: string = 'item'): string {
  const cleaned = input
    .trim()
    .replace(/[^a-zA-Z0-9_-]+/g, '_')
    .replace(/^_+|_+$/g, '');
  return cleaned || fallback;
}

/**
 * Escape HTML special characters before interpolating into printable templates
 */
export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Derive compact 1-2 character tenant initials for fallback standee monogram
 */
export function getTenantInitials(name: string): string {
  const parts = (name || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return 'QR';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

/**
 * RFC-4180 CSV cell escaping
 */
function escapeCsvCell(value: string): string {
  if (/[",\r\n]/.test(value)) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

/**
 * Resolve canonical scan URL for a single table entry
 */
export function resolveEntryScanUrl(entry: BatchTableEntry, options: BatchQrExportOptions): string {
  return buildTableMenuAccessUrl({
    tableNumber: entry.tableNumber,
    floorName: entry.floorName,
    tenantSlug: options.tenantSlug,
    customDomain: options.customDomain,
    subdomain: options.subdomain,
    route: options.route || 'menu',
    baseUrl: options.baseUrl
  });
}

/**
 * Build CSV manifest string of all table QR scan links
 */
export function buildTableQrCsvManifest(
  tables: BatchTableEntry[],
  options: BatchQrExportOptions
): string {
  const route = options.route || 'menu';
  const rows = [
    ['Table Number', 'Floor', 'Route', 'Scan URL'].map(escapeCsvCell).join(',')
  ];

  for (const table of tables) {
    const url = resolveEntryScanUrl(table, options);
    rows.push([table.tableNumber, table.floorName, route, url].map(escapeCsvCell).join(','));
  }

  return rows.join('\r\n');
}

// Precompute CRC32 lookup table once
const CRC32_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let j = 0; j < 8; j++) {
      c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
    }
    table[i] = c >>> 0;
  }
  return table;
})();

/**
 * Compute standard IEEE 802.3 CRC-32 checksum for a byte array
 */
export function crc32(bytes: Uint8Array): number {
  let crc = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) {
    crc = CRC32_TABLE[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

/**
 * Build an uncompressed (STORE) ZIP archive byte array from named byte entries.
 * Universally readable by macOS Archive Utility, Windows Explorer, 7-Zip, and unzip.
 */
export function buildZipArchive(files: ZipFileEntry[]): Uint8Array {
  const encoder = new TextEncoder();
  const localParts: Uint8Array[] = [];
  const centralParts: Uint8Array[] = [];
  let offset = 0;

  // Encode DOS date/time from current clock
  const now = new Date();
  const dosTime =
    ((now.getHours() & 0x1f) << 11) |
    ((now.getMinutes() & 0x3f) << 5) |
    ((Math.floor(now.getSeconds() / 2)) & 0x1f);
  const dosDate =
    (((Math.max(1980, now.getFullYear()) - 1980) & 0x7f) << 9) |
    (((now.getMonth() + 1) & 0x0f) << 5) |
    (now.getDate() & 0x1f);

  for (const file of files) {
    const nameBytes = encoder.encode(file.name);
    const dataBytes = file.data;
    const checksum = crc32(dataBytes);

    // Local file header (30 bytes + filename)
    const localHeader = new Uint8Array(30 + nameBytes.length);
    const localView = new DataView(localHeader.buffer);
    localView.setUint32(0, 0x04034b50, true); // Local file header signature
    localView.setUint16(4, 20, true);         // Version needed (2.0)
    localView.setUint16(6, 0x0800, true);     // UTF-8 filename flag
    localView.setUint16(8, 0, true);          // Compression method: STORE
    localView.setUint16(10, dosTime, true);
    localView.setUint16(12, dosDate, true);
    localView.setUint32(14, checksum, true);
    localView.setUint32(18, dataBytes.length, true); // Compressed size
    localView.setUint32(22, dataBytes.length, true); // Uncompressed size
    localView.setUint16(26, nameBytes.length, true);
    localView.setUint16(28, 0, true);         // Extra field length
    localHeader.set(nameBytes, 30);

    localParts.push(localHeader, dataBytes);

    // Central directory header (46 bytes + filename)
    const centralHeader = new Uint8Array(46 + nameBytes.length);
    const centralView = new DataView(centralHeader.buffer);
    centralView.setUint32(0, 0x02014b50, true); // Central directory signature
    centralView.setUint16(4, 20, true);         // Version made by
    centralView.setUint16(6, 20, true);         // Version needed
    centralView.setUint16(8, 0x0800, true);     // UTF-8 flag
    centralView.setUint16(10, 0, true);         // Compression method: STORE
    centralView.setUint16(12, dosTime, true);
    centralView.setUint16(14, dosDate, true);
    centralView.setUint32(16, checksum, true);
    centralView.setUint32(20, dataBytes.length, true);
    centralView.setUint32(24, dataBytes.length, true);
    centralView.setUint16(28, nameBytes.length, true);
    centralView.setUint16(30, 0, true);         // Extra length
    centralView.setUint16(32, 0, true);         // Comment length
    centralView.setUint16(34, 0, true);         // Disk number start
    centralView.setUint16(36, 0, true);         // Internal attrs
    centralView.setUint32(38, 0, true);         // External attrs
    centralView.setUint32(42, offset, true);    // Relative offset of local header
    centralHeader.set(nameBytes, 46);

    centralParts.push(centralHeader);
    offset += localHeader.length + dataBytes.length;
  }

  let centralSize = 0;
  for (const part of centralParts) centralSize += part.length;

  // End of central directory record (22 bytes)
  const eocd = new Uint8Array(22);
  const eocdView = new DataView(eocd.buffer);
  eocdView.setUint32(0, 0x06054b50, true);
  eocdView.setUint16(4, 0, true);
  eocdView.setUint16(6, 0, true);
  eocdView.setUint16(8, files.length, true);
  eocdView.setUint16(10, files.length, true);
  eocdView.setUint32(12, centralSize, true);
  eocdView.setUint32(16, offset, true);
  eocdView.setUint16(20, 0, true);

  const totalLength = offset + centralSize + eocd.length;
  const output = new Uint8Array(totalLength);
  let cursor = 0;

  for (const part of localParts) {
    output.set(part, cursor);
    cursor += part.length;
  }
  for (const part of centralParts) {
    output.set(part, cursor);
    cursor += part.length;
  }
  output.set(eocd, cursor);

  return output;
}

function triggerBlobDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function canvasToUint8Array(canvas: HTMLCanvasElement): Promise<Uint8Array> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (!blob) {
        reject(new Error('Failed to encode QR canvas as PNG'));
        return;
      }
      blob.arrayBuffer().then((buf) => resolve(new Uint8Array(buf))).catch(reject);
    }, 'image/png');
  });
}

function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
): void {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

async function loadImageSafe(src: string): Promise<HTMLImageElement | null> {
  if (!src) return null;
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

/**
 * Render a single table QR image (either pure QR code or full branded standee card)
 */
async function renderTableQrCanvas(
  entry: BatchTableEntry,
  options: BatchQrExportOptions,
  cachedLogo: HTMLImageElement | null
): Promise<HTMLCanvasElement> {
  const theme = TABLE_QR_THEMES[options.theme || 'saffron'] || TABLE_QR_THEMES.saffron;
  const targetUrl = resolveEntryScanUrl(entry, options);
  const mode = options.exportMode || 'standee';

  if (mode === 'qr-only') {
    const size = 900;
    const canvas = document.createElement('canvas');
    await QRCode.toCanvas(canvas, targetUrl, {
      width: size,
      margin: 3,
      color: { dark: theme.qrColor, light: theme.bgColor },
      errorCorrectionLevel: 'H'
    });

    const ctx = canvas.getContext('2d');
    const centerBadge = options.centerBadge || 'table-number';
    if (ctx && centerBadge !== 'none') {
      const center = size / 2;
      const radius = size * 0.11;
      ctx.save();
      ctx.beginPath();
      ctx.arc(center, center, radius, 0, Math.PI * 2);
      ctx.fillStyle = theme.bgColor;
      ctx.fill();
      ctx.lineWidth = size * 0.012;
      ctx.strokeStyle = theme.qrColor;
      ctx.stroke();

      if (centerBadge === 'table-number') {
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = theme.qrColor;
        ctx.font = `bold ${Math.round(radius * 0.65)}px sans-serif`;
        ctx.fillText(entry.tableNumber, center, center);
      } else if (centerBadge === 'logo' && cachedLogo) {
        ctx.beginPath();
        ctx.arc(center, center, radius * 0.85, 0, Math.PI * 2);
        ctx.clip();
        ctx.drawImage(cachedLogo, center - radius * 0.85, center - radius * 0.85, radius * 1.7, radius * 1.7);
      }
      ctx.restore();
    }
    return canvas;
  }

  // Branded A6-ratio standee card (800 x 1120 px for sharp printing + fast ZIP creation)
  const canvas = document.createElement('canvas');
  canvas.width = 800;
  canvas.height = 1120;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context unavailable');

  const centerX = canvas.width / 2;

  ctx.fillStyle = '#FFFDF9';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Outer gold border & inner theme frame
  ctx.lineWidth = 10;
  ctx.strokeStyle = '#D97706';
  ctx.strokeRect(24, 24, canvas.width - 48, canvas.height - 48);

  ctx.lineWidth = 3;
  ctx.strokeStyle = theme.qrColor;
  ctx.strokeRect(36, 36, canvas.width - 72, canvas.height - 72);

  let y = 102;
  if (cachedLogo) {
    const logoSize = 86;
    ctx.save();
    ctx.beginPath();
    ctx.arc(centerX, y, logoSize / 2, 0, Math.PI * 2);
    ctx.clip();
    ctx.drawImage(cachedLogo, centerX - logoSize / 2, y - logoSize / 2, logoSize, logoSize);
    ctx.restore();
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#D97706';
    ctx.beginPath();
    ctx.arc(centerX, y, logoSize / 2 + 2, 0, Math.PI * 2);
    ctx.stroke();
    y += 78;
  } else {
    const initials = getTenantInitials(options.restaurantName);
    ctx.fillStyle = theme.qrColor;
    ctx.beginPath();
    ctx.arc(centerX, y, 36, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FCD34D';
    ctx.font = 'bold 26px serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(initials, centerX, y + 1);
    y += 74;
  }

  ctx.textBaseline = 'alphabetic';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#1C1917';
  ctx.font = 'bold 34px serif';
  ctx.fillText((options.restaurantName || 'Restaurant').toUpperCase().slice(0, 32), centerX, y);
  y += 32;

  if (options.restaurantTagline) {
    ctx.fillStyle = '#78716C';
    ctx.font = 'italic 18px sans-serif';
    ctx.fillText(options.restaurantTagline.slice(0, 56), centerX, y);
  }
  y += 42;

  // Table badge pill
  const badgeW = 520;
  const badgeH = 74;
  drawRoundedRectPath(ctx, centerX - badgeW / 2, y, badgeW, badgeH, 16);
  ctx.fillStyle = theme.qrColor;
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#D97706';
  ctx.stroke();

  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 30px sans-serif';
  ctx.fillText(`TABLE ${entry.tableNumber.toUpperCase()}`, centerX, y + 36);
  ctx.fillStyle = '#FDE68A';
  ctx.font = '600 16px sans-serif';
  ctx.fillText(entry.floorName.toUpperCase().slice(0, 36), centerX, y + 60);
  y += badgeH + 38;

  // QR Container card
  const qrCanvas = document.createElement('canvas');
  await QRCode.toCanvas(qrCanvas, targetUrl, {
    width: 440,
    margin: 2,
    color: { dark: theme.qrColor, light: '#FFFFFF' },
    errorCorrectionLevel: 'H'
  });

  const cardSize = 480;
  drawRoundedRectPath(ctx, centerX - cardSize / 2, y, cardSize, cardSize, 22);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#E7E5E4';
  ctx.stroke();
  ctx.drawImage(qrCanvas, centerX - 220, y + 20, 440, 440);
  y += cardSize + 44;

  // Call to action
  ctx.fillStyle = theme.qrColor;
  ctx.font = 'bold 21px sans-serif';
  ctx.fillText('SCAN TO VIEW LIVE MENU', centerX, y);
  y += 28;
  ctx.fillStyle = '#57534E';
  ctx.font = '15px sans-serif';
  ctx.fillText(
    (options.callToActionText || 'Point your phone camera • No app download needed').slice(0, 62),
    centerX,
    y
  );
  y += 42;

  // Optional Wi-Fi footer
  if (options.includeWifi && options.wifiSsid?.trim()) {
    const wifiW = 540;
    const wifiH = 58;
    drawRoundedRectPath(ctx, centerX - wifiW / 2, y, wifiW, wifiH, 12);
    ctx.fillStyle = '#F5F5F4';
    ctx.fill();
    ctx.fillStyle = '#44403C';
    ctx.font = '600 15px sans-serif';
    const wifiText = options.wifiPassword?.trim()
      ? `Guest Wi-Fi: ${options.wifiSsid.trim()}   |   Password: ${options.wifiPassword.trim()}`
      : `Guest Wi-Fi: ${options.wifiSsid.trim()}`;
    ctx.fillText(wifiText.slice(0, 68), centerX, y + 35);
  }

  // Subtle bottom caption
  ctx.fillStyle = '#A8A29E';
  ctx.font = '600 13px sans-serif';
  ctx.fillText('DIGITAL TABLE MENU • QR STANDEE', centerX, canvas.height - 54);

  return canvas;
}

/**
 * Download all selected dining table QR codes as a single ZIP archive (+ CSV manifest).
 */
export async function downloadBatchTableQrZip(
  tables: BatchTableEntry[],
  options: BatchQrExportOptions
): Promise<{ exportedCount: number; aborted: boolean; filename: string }> {
  if (tables.length === 0) {
    return { exportedCount: 0, aborted: false, filename: '' };
  }

  const safeTenant = sanitizeFilenameSegment(options.tenantSlug || options.restaurantName, 'restaurant');
  const cachedLogo = options.logoUrl ? await loadImageSafe(options.logoUrl) : null;
  const files: ZipFileEntry[] = [];
  const usedNames = new Set<string>();

  for (let i = 0; i < tables.length; i++) {
    if (options.signal?.aborted) {
      return { exportedCount: i, aborted: true, filename: '' };
    }
    const entry = tables[i];
    options.onProgress?.(i, tables.length, `Table ${entry.tableNumber} (${entry.floorName})`);

    const canvas = await renderTableQrCanvas(entry, options, cachedLogo);
    const pngBytes = await canvasToUint8Array(canvas);

    const floorPart = sanitizeFilenameSegment(entry.floorName, 'floor');
    const tablePart = sanitizeFilenameSegment(entry.tableNumber, String(i + 1));
    let entryName = `${safeTenant}_${floorPart}_Table_${tablePart}.png`;
    let suffix = 2;
    while (usedNames.has(entryName)) {
      entryName = `${safeTenant}_${floorPart}_Table_${tablePart}_${suffix}.png`;
      suffix++;
    }
    usedNames.add(entryName);

    files.push({ name: entryName, data: pngBytes });
    options.onProgress?.(i + 1, tables.length, `Table ${entry.tableNumber} ready`);
  }

  // Include CSV manifest inside the ZIP
  const csvContent = buildTableQrCsvManifest(tables, options);
  files.push({
    name: `${safeTenant}_table_qr_manifest.csv`,
    data: new TextEncoder().encode(csvContent)
  });

  const zipBytes = buildZipArchive(files);
  const modeLabel = options.exportMode === 'qr-only' ? 'qr_codes' : 'standees';
  const filename = `${safeTenant}_${tables.length}_tables_${modeLabel}.zip`;
  const blob = new Blob([zipBytes as unknown as BlobPart], { type: 'application/zip' });
  triggerBlobDownload(blob, filename);

  return { exportedCount: tables.length, aborted: false, filename };
}

/**
 * Download individual PNGs sequentially with throttling and cancel support.
 */
export async function downloadBatchTableQrSequentialPngs(
  tables: BatchTableEntry[],
  options: BatchQrExportOptions
): Promise<{ exportedCount: number; aborted: boolean }> {
  const safeTenant = sanitizeFilenameSegment(options.tenantSlug || options.restaurantName, 'restaurant');
  const cachedLogo = options.logoUrl ? await loadImageSafe(options.logoUrl) : null;

  for (let i = 0; i < tables.length; i++) {
    if (options.signal?.aborted) {
      return { exportedCount: i, aborted: true };
    }
    const entry = tables[i];
    options.onProgress?.(i, tables.length, `Table ${entry.tableNumber} (${entry.floorName})`);

    const canvas = await renderTableQrCanvas(entry, options, cachedLogo);
    const pngBytes = await canvasToUint8Array(canvas);
    const floorPart = sanitizeFilenameSegment(entry.floorName, 'floor');
    const tablePart = sanitizeFilenameSegment(entry.tableNumber, String(i + 1));
    triggerBlobDownload(
      new Blob([pngBytes as unknown as BlobPart], { type: 'image/png' }),
      `${safeTenant}_${floorPart}_Table_${tablePart}.png`
    );

    options.onProgress?.(i + 1, tables.length, `Saved Table ${entry.tableNumber}`);
    if (i < tables.length - 1) {
      await new Promise((res) => setTimeout(res, 180));
    }
  }

  return { exportedCount: tables.length, aborted: false };
}

/**
 * Build & download a standalone, offline-ready printable A4 HTML sheet (4 cards per page)
 * containing crisp vector SVG QR codes for every selected dining table.
 */
export async function downloadBatchTableQrSheetHtml(
  tables: BatchTableEntry[],
  options: BatchQrExportOptions
): Promise<{ exportedCount: number; aborted: boolean; filename: string }> {
  if (tables.length === 0) {
    return { exportedCount: 0, aborted: false, filename: '' };
  }

  const theme = TABLE_QR_THEMES[options.theme || 'saffron'] || TABLE_QR_THEMES.saffron;
  const safeTenant = sanitizeFilenameSegment(options.tenantSlug || options.restaurantName, 'restaurant');
  const escapedName = escapeHtml(options.restaurantName || 'Restaurant');
  const escapedTagline = escapeHtml(options.restaurantTagline || 'Digital Table Menu');
  const escapedCta = escapeHtml(options.callToActionText || 'Scan with phone camera to view live menu');
  const escapedSsid = options.wifiSsid ? escapeHtml(options.wifiSsid.trim()) : '';
  const escapedPw = options.wifiPassword ? escapeHtml(options.wifiPassword.trim()) : '';

  const cards: string[] = [];
  for (let i = 0; i < tables.length; i++) {
    if (options.signal?.aborted) {
      return { exportedCount: i, aborted: true, filename: '' };
    }
    const entry = tables[i];
    options.onProgress?.(i, tables.length, `Table ${entry.tableNumber}`);
    const url = resolveEntryScanUrl(entry, options);
    const svg = await generateTableQrSvg(url, {
      color: theme.qrColor,
      bgColor: '#FFFFFF',
      errorCorrectionLevel: 'H'
    });
    const wifiBlock =
      options.includeWifi && escapedSsid
        ? `<div class="wifi">Wi-Fi: <strong>${escapedSsid}</strong>${escapedPw ? ` &bull; PW: <strong>${escapedPw}</strong>` : ''}</div>`
        : '';
    cards.push(`
      <article class="card">
        <div class="title">${escapedName}</div>
        <div class="tagline">${escapedTagline}</div>
        <div class="badge">TABLE ${escapeHtml(entry.tableNumber)} &bull; ${escapeHtml(entry.floorName)}</div>
        <div class="qr">${svg}</div>
        <div class="cta">${escapedCta}</div>
        ${wifiBlock}
      </article>
    `);
    options.onProgress?.(i + 1, tables.length, `Prepared Table ${entry.tableNumber}`);
  }

  // Group into A4 pages of 4 cards (2x2)
  const pages: string[] = [];
  for (let i = 0; i < cards.length; i += 4) {
    pages.push(`<section class="page">${cards.slice(i, i + 4).join('')}</section>`);
  }

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>${escapedName} - Batch Table QR Print Sheet (${tables.length} Tables)</title>
  <style>
    @page { size: A4 portrait; margin: 10mm; }
    * { box-sizing: border-box; }
    body { margin: 0; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; background: #f5f0e8; color: #1c1917; }
    .toolbar { padding: 12px 20px; background: #fff; border-bottom: 1px solid #e7e5e4; display: flex; align-items: center; justify-content: space-between; }
    .toolbar button { background: ${theme.qrColor}; color: #fff; border: none; padding: 8px 16px; border-radius: 8px; font-weight: 700; cursor: pointer; }
    .page { width: 210mm; min-height: 297mm; margin: 12px auto; padding: 10mm; background: #fff; display: grid; grid-template-columns: 1fr 1fr; grid-template-rows: 1fr 1fr; gap: 8mm; page-break-after: always; }
    .card { border: 2px dashed #a8a29e; border-radius: 14px; padding: 14px; text-align: center; display: flex; flex-direction: column; align-items: center; justify-content: space-between; background: #fffdf9; }
    .title { font-size: 16px; font-weight: 800; color: ${theme.qrColor}; }
    .tagline { font-size: 10px; color: #78716c; font-style: italic; margin-top: 2px; }
    .badge { display: inline-block; margin-top: 8px; padding: 4px 12px; border-radius: 999px; background: ${theme.qrColor}; color: #fff; font-size: 11px; font-weight: 700; letter-spacing: 0.6px; }
    .qr { padding: 8px; background: #fff; border: 1px solid #e7e5e4; border-radius: 10px; margin: 8px 0; }
    .qr svg { width: 155px; height: 155px; display: block; }
    .cta { font-size: 10px; font-weight: 600; color: #44403c; }
    .wifi { font-size: 9px; color: #57534e; border-top: 1px dashed #d6d3d1; padding-top: 6px; margin-top: 6px; width: 100%; }
    @media print {
      body { background: #fff; }
      .toolbar { display: none; }
      .page { margin: 0; box-shadow: none; width: auto; min-height: auto; }
    }
  </style>
</head>
<body>
  <div class="toolbar">
    <strong>${escapedName} &mdash; ${tables.length} Table QR Standees</strong>
    <button onclick="window.print()">Print / Save as PDF</button>
  </div>
  ${pages.join('\n')}
</body>
</html>`;

  const filename = `${safeTenant}_${tables.length}_tables_print_sheet.html`;
  triggerBlobDownload(new Blob([html], { type: 'text/html;charset=utf-8' }), filename);
  return { exportedCount: tables.length, aborted: false, filename };
}

/**
 * Download CSV manifest of all selected table QR URLs
 */
export function downloadTableQrCsv(
  tables: BatchTableEntry[],
  options: BatchQrExportOptions
): string {
  const safeTenant = sanitizeFilenameSegment(options.tenantSlug || options.restaurantName, 'restaurant');
  const csv = buildTableQrCsvManifest(tables, options);
  const filename = `${safeTenant}_${tables.length}_tables_qr_urls.csv`;
  triggerBlobDownload(new Blob([csv], { type: 'text/csv;charset=utf-8' }), filename);
  return filename;
}
