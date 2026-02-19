import sharp from 'sharp';
import path from 'path';
import { fileURLToPath } from 'url';
import { Buffer } from 'buffer';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const publicDir = path.resolve(__dirname, '../public');

// Icon sizes needed for PWA
const sizes = [192, 512];

// Primary color from theme
const primaryColor = '#0d9488';
const primaryActive = '#0f766e';

// Create a simple SVG with the "H" logo
function createLogoSvg(size) {
  const fontSize = size * 0.55;
  return `
    <svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="grad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" style="stop-color:${primaryColor};stop-opacity:1" />
          <stop offset="100%" style="stop-color:${primaryActive};stop-opacity:1" />
        </linearGradient>
      </defs>
      <rect width="${size}" height="${size}" rx="${size * 0.15}" fill="url(#grad)"/>
      <text 
        x="50%" 
        y="50%" 
        dominant-baseline="central" 
        text-anchor="middle" 
        font-family="Arial, sans-serif" 
        font-weight="700" 
        font-size="${fontSize}" 
        fill="white"
      >H</text>
    </svg>
  `;
}

// Create apple touch icon (no transparency, specific styling)
function createAppleTouchIconSvg(size) {
  const fontSize = size * 0.55;
  return `
    <svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" xmlns="http://www.w3.org/2000/svg">
      <rect width="${size}" height="${size}" fill="${primaryColor}"/>
      <text 
        x="50%" 
        y="50%" 
        dominant-baseline="central" 
        text-anchor="middle" 
        font-family="Arial, sans-serif" 
        font-weight="700" 
        font-size="${fontSize}" 
        fill="white"
      >H</text>
    </svg>
  `;
}

async function generateIcons() {
  console.log('Generating PWA icons...');
  
  for (const size of sizes) {
    const svg = createLogoSvg(size);
    const outputPath = path.join(publicDir, `pwa-${size}x${size}.png`);
    
    await sharp(Buffer.from(svg))
      .png()
      .toFile(outputPath);
    
    console.log(`✓ Generated ${outputPath}`);
  }
  
  // Generate apple touch icon (180x180)
  const appleSvg = createAppleTouchIconSvg(180);
  const applePath = path.join(publicDir, 'apple-touch-icon.png');
  
  await sharp(Buffer.from(appleSvg))
    .png()
    .toFile(applePath);
  
  console.log(`✓ Generated ${applePath}`);
  
  // Generate favicon (32x32)
  const faviconSvg = createLogoSvg(32);
  const faviconPath = path.join(publicDir, 'favicon.png');
  
  await sharp(Buffer.from(faviconSvg))
    .png()
    .toFile(faviconPath);
  
  console.log(`✓ Generated ${faviconPath}`);
  
  console.log('All icons generated successfully!');
}

generateIcons().catch(console.error);
