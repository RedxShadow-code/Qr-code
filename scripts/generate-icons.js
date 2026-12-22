import fs from 'fs';
import path from 'path';
import { Resvg } from '@resvg/resvg-js';

const publicDir = path.resolve('public');
const iconsDir = path.join(publicDir, 'icons');

const iconSvg = fs.readFileSync(path.join(iconsDir, 'food-bite-icon.svg'), 'utf8');
const maskableSvg = fs.readFileSync(path.join(iconsDir, 'food-bite-maskable.svg'), 'utf8');

function renderPng(svg, width, outputPath) {
  const resvg = new Resvg(svg, {
    fitTo: { mode: 'width', value: width }
  });
  const pngData = resvg.render().asPng();
  fs.writeFileSync(outputPath, pngData);
  console.log(`Generated: ${outputPath} (${width}x${width})`);
}

// Generate Standard Icons
renderPng(iconSvg, 64, path.join(iconsDir, 'pwa-64x64.png'));
renderPng(iconSvg, 180, path.join(iconsDir, 'apple-touch-icon.png'));
renderPng(iconSvg, 180, path.join(publicDir, 'apple-touch-icon.png'));
renderPng(iconSvg, 192, path.join(iconsDir, 'pwa-192x192.png'));
renderPng(iconSvg, 192, path.join(publicDir, 'pwa-192x192.png'));
renderPng(iconSvg, 512, path.join(iconsDir, 'pwa-512x512.png'));
renderPng(iconSvg, 512, path.join(publicDir, 'pwa-512x512.png'));

// Generate Maskable Icons
renderPng(maskableSvg, 192, path.join(iconsDir, 'pwa-maskable-192x192.png'));
renderPng(maskableSvg, 512, path.join(iconsDir, 'pwa-maskable-512x512.png'));

// Generate Favicon PNGs
renderPng(iconSvg, 32, path.join(publicDir, 'favicon-32x32.png'));
renderPng(iconSvg, 48, path.join(publicDir, 'favicon.ico'));

console.log('All Food Bite PWA high-resolution icons generated successfully!');
