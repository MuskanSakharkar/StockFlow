import { Resvg } from '@resvg/resvg-js';
import fs from 'fs';
import path from 'path';

function getIconSvg(size = 512, rxRatio = 0.24, isRound = false) {
  const rx = isRound ? size / 2 : Math.round(size * rxRatio);
  return `<svg width="${size}" height="${size}" viewBox="0 0 512 512" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <radialGradient id="sfLogoBg" cx="50%" cy="45%" r="65%">
        <stop offset="0%" stop-color="#08142a" />
        <stop offset="60%" stop-color="#040916" />
        <stop offset="100%" stop-color="#02050e" />
      </radialGradient>

      <linearGradient id="sfTopLeftFlap" x1="15%" y1="10%" x2="85%" y2="90%">
        <stop offset="0%" stop-color="#00B8FF" />
        <stop offset="45%" stop-color="#0088FF" />
        <stop offset="100%" stop-color="#0066EE" />
      </linearGradient>

      <linearGradient id="sfTopRightFlap" x1="20%" y1="15%" x2="90%" y2="95%">
        <stop offset="0%" stop-color="#008CEE" />
        <stop offset="55%" stop-color="#0062D6" />
        <stop offset="100%" stop-color="#0048B8" />
      </linearGradient>

      <linearGradient id="sfLeftFace" x1="10%" y1="0%" x2="90%" y2="100%">
        <stop offset="0%" stop-color="#0064E6" />
        <stop offset="40%" stop-color="#004ECC" />
        <stop offset="100%" stop-color="#002888" />
      </linearGradient>

      <linearGradient id="sfRightFace" x1="10%" y1="0%" x2="90%" y2="100%">
        <stop offset="0%" stop-color="#0047C4" />
        <stop offset="50%" stop-color="#00329E" />
        <stop offset="100%" stop-color="#001C66" />
      </linearGradient>

      <linearGradient id="sfCenterTab" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stop-color="#002B78" />
        <stop offset="100%" stop-color="#004DB8" />
      </linearGradient>

      <linearGradient id="sfCheckFront" x1="0%" y1="100%" x2="100%" y2="0%">
        <stop offset="0%" stop-color="#00E599" />
        <stop offset="50%" stop-color="#10F0AB" />
        <stop offset="100%" stop-color="#26E8B6" />
      </linearGradient>

      <linearGradient id="sfCheckHighlight" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="#7EFFF0" />
        <stop offset="100%" stop-color="#10F0AB" />
      </linearGradient>

      <linearGradient id="sfCheckSide" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="#00A86B" />
        <stop offset="100%" stop-color="#005436" />
      </linearGradient>
    </defs>

    <!-- Background Squircle / Mask -->
    <rect width="512" height="512" rx="${rx}" fill="url(#sfLogoBg)" stroke="#0d1b33" stroke-width="4" />

    <!-- 3D Box Main Body -->
    <!-- Left Face -->
    <path d="M 122 182 L 256 256 L 256 398 L 122 324 Z" fill="url(#sfLeftFace)" />

    <!-- Center Tab / Tape Crease on Left Face -->
    <path d="M 238 246 L 238 296 L 256 308 L 262 292 L 262 250 Z" fill="#001C54" />
    <path d="M 238 246 L 238 292 L 256 304 L 256 256 Z" fill="url(#sfCenterTab)" />

    <!-- Right Face -->
    <path d="M 256 256 L 390 182 L 390 324 L 256 398 Z" fill="url(#sfRightFace)" />

    <!-- Top Left Flap -->
    <path d="M 256 110 L 122 182 L 238 246 L 374 174 Z" fill="url(#sfTopLeftFlap)" />

    <!-- Central Flap Seam Gap / Shadow -->
    <path d="M 256 110 L 374 174 L 368 178 L 250 114 Z" fill="#001A4A" />

    <!-- Top Right Flap -->
    <path d="M 280 132 L 256 145 L 370 208 L 390 182 Z" fill="#003D9E" />
    <path d="M 256 145 L 262 250 L 390 182 L 374 174 Z" fill="url(#sfTopRightFlap)" />

    <!-- Top Edge Crisp Highlights -->
    <path d="M 122 182 L 256 110 L 390 182" fill="none" stroke="#55CCFF" stroke-width="2" stroke-opacity="0.5" />

    <!-- 3D Checkmark badge - Bottom & Right 3D Extrusion -->
    <path d="M 276 344 L 296 372 L 332 392 L 426 274 L 404 256 L 328 352 L 298 330 Z" fill="url(#sfCheckSide)" />
    <path d="M 296 372 L 332 392 L 426 274 L 416 264 L 328 372 L 290 354 Z" fill="#00472D" />

    <!-- Checkmark Front Face -->
    <path d="M 276 344 L 328 384 L 424 266 L 394 246 L 328 330 L 298 308 Z" fill="url(#sfCheckFront)" />

    <!-- Checkmark Top Bevel Highlight -->
    <path d="M 298 308 L 328 330 L 394 246 L 404 254 L 328 342 L 288 314 Z" fill="url(#sfCheckHighlight)" fill-opacity="0.7" />
  </svg>`;
}

function getAdaptiveForegroundSvg(canvasSize = 432) {
  const iconSize = Math.round(canvasSize * 0.70);
  const offset = Math.round((canvasSize - iconSize) / 2);

  return `<svg width="${canvasSize}" height="${canvasSize}" viewBox="0 0 ${canvasSize} ${canvasSize}" xmlns="http://www.w3.org/2000/svg">
    <g transform="translate(${offset}, ${offset}) scale(${iconSize / 512})">
      <defs>
        <linearGradient id="afTopLeftFlap" x1="15%" y1="10%" x2="85%" y2="90%">
          <stop offset="0%" stop-color="#00B8FF" />
          <stop offset="45%" stop-color="#0088FF" />
          <stop offset="100%" stop-color="#0066EE" />
        </linearGradient>

        <linearGradient id="afTopRightFlap" x1="20%" y1="15%" x2="90%" y2="95%">
          <stop offset="0%" stop-color="#008CEE" />
          <stop offset="55%" stop-color="#0062D6" />
          <stop offset="100%" stop-color="#0048B8" />
        </linearGradient>

        <linearGradient id="afLeftFace" x1="10%" y1="0%" x2="90%" y2="100%">
          <stop offset="0%" stop-color="#0064E6" />
          <stop offset="40%" stop-color="#004ECC" />
          <stop offset="100%" stop-color="#002888" />
        </linearGradient>

        <linearGradient id="afRightFace" x1="10%" y1="0%" x2="90%" y2="100%">
          <stop offset="0%" stop-color="#0047C4" />
          <stop offset="50%" stop-color="#00329E" />
          <stop offset="100%" stop-color="#001C66" />
        </linearGradient>

        <linearGradient id="afCenterTab" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stop-color="#002B78" />
          <stop offset="100%" stop-color="#004DB8" />
        </linearGradient>

        <linearGradient id="afCheckFront" x1="0%" y1="100%" x2="100%" y2="0%">
          <stop offset="0%" stop-color="#00E599" />
          <stop offset="50%" stop-color="#10F0AB" />
          <stop offset="100%" stop-color="#26E8B6" />
        </linearGradient>

        <linearGradient id="afCheckHighlight" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#7EFFF0" />
          <stop offset="100%" stop-color="#10F0AB" />
        </linearGradient>

        <linearGradient id="afCheckSide" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#00A86B" />
          <stop offset="100%" stop-color="#005436" />
        </linearGradient>
      </defs>

      <!-- 3D Box Main Body -->
      <path d="M 122 182 L 256 256 L 256 398 L 122 324 Z" fill="url(#afLeftFace)" />

      <!-- Center Tab / Tape Crease on Left Face -->
      <path d="M 238 246 L 238 296 L 256 308 L 262 292 L 262 250 Z" fill="#001C54" />
      <path d="M 238 246 L 238 292 L 256 304 L 256 256 Z" fill="url(#afCenterTab)" />

      <!-- Right Face -->
      <path d="M 256 256 L 390 182 L 390 324 L 256 398 Z" fill="url(#afRightFace)" />

      <!-- Top Left Flap -->
      <path d="M 256 110 L 122 182 L 238 246 L 374 174 Z" fill="url(#afTopLeftFlap)" />

      <!-- Central Flap Seam Gap / Shadow -->
      <path d="M 256 110 L 374 174 L 368 178 L 250 114 Z" fill="#001A4A" />

      <!-- Top Right Flap -->
      <path d="M 280 132 L 256 145 L 370 208 L 390 182 Z" fill="#003D9E" />
      <path d="M 256 145 L 262 250 L 390 182 L 374 174 Z" fill="url(#afTopRightFlap)" />

      <!-- Top Edge Crisp Highlights -->
      <path d="M 122 182 L 256 110 L 390 182" fill="none" stroke="#55CCFF" stroke-width="2" stroke-opacity="0.5" />

      <!-- 3D Checkmark badge - Bottom & Right 3D Extrusion -->
      <path d="M 276 344 L 296 372 L 332 392 L 426 274 L 404 256 L 328 352 L 298 330 Z" fill="url(#afCheckSide)" />
      <path d="M 296 372 L 332 392 L 426 274 L 416 264 L 328 372 L 290 354 Z" fill="#00472D" />

      <!-- Checkmark Front Face -->
      <path d="M 276 344 L 328 384 L 424 266 L 394 246 L 328 330 L 298 308 Z" fill="url(#afCheckFront)" />

      <!-- Checkmark Top Bevel Highlight -->
      <path d="M 298 308 L 328 330 L 394 246 L 404 254 L 328 342 L 288 314 Z" fill="url(#afCheckHighlight)" fill-opacity="0.7" />
    </g>
  </svg>`;
}

function getSplashSvg(width, height) {
  const isPortrait = height >= width;
  const iconSize = isPortrait ? Math.round(width * 0.40) : Math.round(height * 0.42);
  const rx = Math.round(iconSize * 0.24);
  const x = Math.round((width - iconSize) / 2);
  const y = Math.round((height - iconSize) / 2);

  return `<svg width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" xmlns="http://www.w3.org/2000/svg">
    <!-- Full-screen Dark Navy Background -->
    <rect width="${width}" height="${height}" fill="#08142a" />

    <!-- Centered Complete StockFlow Icon with Rounded Outer Corners Presentation -->
    <g transform="translate(${x}, ${y}) scale(${iconSize / 512})">
      <defs>
        <radialGradient id="spLogoBg" cx="50%" cy="45%" r="65%">
          <stop offset="0%" stop-color="#08142a" />
          <stop offset="60%" stop-color="#040916" />
          <stop offset="100%" stop-color="#02050e" />
        </radialGradient>

        <linearGradient id="spTopLeftFlap" x1="15%" y1="10%" x2="85%" y2="90%">
          <stop offset="0%" stop-color="#00B8FF" />
          <stop offset="45%" stop-color="#0088FF" />
          <stop offset="100%" stop-color="#0066EE" />
        </linearGradient>

        <linearGradient id="spTopRightFlap" x1="20%" y1="15%" x2="90%" y2="95%">
          <stop offset="0%" stop-color="#008CEE" />
          <stop offset="55%" stop-color="#0062D6" />
          <stop offset="100%" stop-color="#0048B8" />
        </linearGradient>

        <linearGradient id="spLeftFace" x1="10%" y1="0%" x2="90%" y2="100%">
          <stop offset="0%" stop-color="#0064E6" />
          <stop offset="40%" stop-color="#004ECC" />
          <stop offset="100%" stop-color="#002888" />
        </linearGradient>

        <linearGradient id="spRightFace" x1="10%" y1="0%" x2="90%" y2="100%">
          <stop offset="0%" stop-color="#0047C4" />
          <stop offset="50%" stop-color="#00329E" />
          <stop offset="100%" stop-color="#001C66" />
        </linearGradient>

        <linearGradient id="spCenterTab" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stop-color="#002B78" />
          <stop offset="100%" stop-color="#004DB8" />
        </linearGradient>

        <linearGradient id="spCheckFront" x1="0%" y1="100%" x2="100%" y2="0%">
          <stop offset="0%" stop-color="#00E599" />
          <stop offset="50%" stop-color="#10F0AB" />
          <stop offset="100%" stop-color="#26E8B6" />
        </linearGradient>

        <linearGradient id="spCheckHighlight" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#7EFFF0" />
          <stop offset="100%" stop-color="#10F0AB" />
        </linearGradient>

        <linearGradient id="spCheckSide" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#00A86B" />
          <stop offset="100%" stop-color="#005436" />
        </linearGradient>
      </defs>

      <!-- Rounded-Corner Square Presentation Mask -->
      <rect width="512" height="512" rx="124" fill="url(#spLogoBg)" stroke="#0d1b33" stroke-width="4" />

      <!-- 3D Box Main Body -->
      <path d="M 122 182 L 256 256 L 256 398 L 122 324 Z" fill="url(#spLeftFace)" />

      <!-- Center Tab / Tape Crease on Left Face -->
      <path d="M 238 246 L 238 296 L 256 308 L 262 292 L 262 250 Z" fill="#001C54" />
      <path d="M 238 246 L 238 292 L 256 304 L 256 256 Z" fill="url(#spCenterTab)" />

      <!-- Right Face -->
      <path d="M 256 256 L 390 182 L 390 324 L 256 398 Z" fill="url(#spRightFace)" />

      <!-- Top Left Flap -->
      <path d="M 256 110 L 122 182 L 238 246 L 374 174 Z" fill="url(#spTopLeftFlap)" />

      <!-- Central Flap Seam Gap / Shadow -->
      <path d="M 256 110 L 374 174 L 368 178 L 250 114 Z" fill="#001A4A" />

      <!-- Top Right Flap -->
      <path d="M 280 132 L 256 145 L 370 208 L 390 182 Z" fill="#003D9E" />
      <path d="M 256 145 L 262 250 L 390 182 L 374 174 Z" fill="url(#spTopRightFlap)" />

      <!-- Top Edge Crisp Highlights -->
      <path d="M 122 182 L 256 110 L 390 182" fill="none" stroke="#55CCFF" stroke-width="2" stroke-opacity="0.5" />

      <!-- 3D Checkmark badge - Bottom & Right 3D Extrusion -->
      <path d="M 276 344 L 296 372 L 332 392 L 426 274 L 404 256 L 328 352 L 298 330 Z" fill="url(#sfCheckSide)" />
      <path d="M 296 372 L 332 392 L 426 274 L 416 264 L 328 372 L 290 354 Z" fill="#00472D" />

      <!-- Checkmark Front Face -->
      <path d="M 276 344 L 328 384 L 424 266 L 394 246 L 328 330 L 298 308 Z" fill="url(#sfCheckFront)" />

      <!-- Checkmark Top Bevel Highlight -->
      <path d="M 298 308 L 328 330 L 394 246 L 404 254 L 328 342 L 288 314 Z" fill="url(#sfCheckHighlight)" fill-opacity="0.7" />
    </g>
  </svg>`;
}

function renderAndSave(svgStr, outputPath) {
  const dir = path.dirname(outputPath);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  const resvg = new Resvg(svgStr);
  const pngData = resvg.render();
  fs.writeFileSync(outputPath, pngData.asPng());
  console.log(`Saved: ${outputPath}`);
}

// 1. Web public icons
renderAndSave(getIconSvg(512, 0.24), 'public/icon.png');
renderAndSave(getIconSvg(180, 0.24), 'public/apple-touch-icon.png');
renderAndSave(getSplashSvg(1280, 1920), 'public/splash.png');

// 2. Android Mipmap App Icons
const densities = [
  { name: 'mdpi', size: 48, fgSize: 108 },
  { name: 'hdpi', size: 72, fgSize: 162 },
  { name: 'xhdpi', size: 96, fgSize: 216 },
  { name: 'xxhdpi', size: 144, fgSize: 324 },
  { name: 'xxxhdpi', size: 192, fgSize: 432 }
];

for (const d of densities) {
  const base = `android/app/src/main/res/mipmap-${d.name}`;
  renderAndSave(getIconSvg(d.size, 0.24, false), path.join(base, 'ic_launcher.png'));
  renderAndSave(getIconSvg(d.size, 0.5, true), path.join(base, 'ic_launcher_round.png'));
  renderAndSave(getAdaptiveForegroundSvg(d.fgSize), path.join(base, 'ic_launcher_foreground.png'));
}

// 3. Android Splash Screens
const splashes = [
  { path: 'android/app/src/main/res/drawable/splash.png', w: 480, h: 320 },
  { path: 'android/app/src/main/res/drawable-land-mdpi/splash.png', w: 480, h: 320 },
  { path: 'android/app/src/main/res/drawable-land-hdpi/splash.png', w: 800, h: 480 },
  { path: 'android/app/src/main/res/drawable-land-xhdpi/splash.png', w: 1280, h: 720 },
  { path: 'android/app/src/main/res/drawable-land-xxhdpi/splash.png', w: 1600, h: 960 },
  { path: 'android/app/src/main/res/drawable-land-xxxhdpi/splash.png', w: 1920, h: 1280 },
  { path: 'android/app/src/main/res/drawable-port-mdpi/splash.png', w: 320, h: 480 },
  { path: 'android/app/src/main/res/drawable-port-hdpi/splash.png', w: 480, h: 800 },
  { path: 'android/app/src/main/res/drawable-port-xhdpi/splash.png', w: 720, h: 1280 },
  { path: 'android/app/src/main/res/drawable-port-xxhdpi/splash.png', w: 960, h: 1600 },
  { path: 'android/app/src/main/res/drawable-port-xxxhdpi/splash.png', w: 1280, h: 1920 }
];

for (const s of splashes) {
  renderAndSave(getSplashSvg(s.w, s.h), s.path);
}

console.log('All icons and splash screens generated successfully!');
