import { execSync } from 'child_process';
import path from 'path';
import fs from 'fs';

const sourceAsset = 'public/icon.png';

if (!fs.existsSync(sourceAsset)) {
  console.error(`Source asset ${sourceAsset} not found!`);
  process.exit(1);
}

const densities = [
  { name: 'mdpi', size: 48, fgSize: 108, iconFgSize: 76 },
  { name: 'hdpi', size: 72, fgSize: 162, iconFgSize: 114 },
  { name: 'xhdpi', size: 96, fgSize: 216, iconFgSize: 152 },
  { name: 'xxhdpi', size: 144, fgSize: 324, iconFgSize: 228 },
  { name: 'xxxhdpi', size: 192, fgSize: 432, iconFgSize: 304 }
];

console.log('Generating Android Launcher Icons directly from source image asset...');

for (const d of densities) {
  const dir = path.join('android/app/src/main/res', `mipmap-${d.name}`);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }

  // 1. Standard square/squircle launcher icon
  const launcherPath = path.join(dir, 'ic_launcher.png');
  execSync(`convert "${sourceAsset}" -resize ${d.size}x${d.size} -quality 100 "${launcherPath}"`);
  console.log(`Generated: ${launcherPath} (${d.size}x${d.size})`);

  // 2. Round launcher icon (circular clipped directly from source)
  const roundPath = path.join(dir, 'ic_launcher_round.png');
  const radius = d.size / 2;
  execSync(
    `convert "${sourceAsset}" -resize ${d.size}x${d.size} \\( -size ${d.size}x${d.size} xc:none -fill white -draw "circle ${radius},${radius} ${radius},0" \\) -alpha off -compose CopyOpacity -composite "${roundPath}"`
  );
  console.log(`Generated: ${roundPath} (${d.size}x${d.size})`);

  // 3. Adaptive foreground launcher icon (centered on transparent canvas)
  const fgPath = path.join(dir, 'ic_launcher_foreground.png');
  execSync(
    `convert -size ${d.fgSize}x${d.fgSize} xc:none \\( "${sourceAsset}" -resize ${d.iconFgSize}x${d.iconFgSize} \\) -gravity center -composite "${fgPath}"`
  );
  console.log(`Generated: ${fgPath} (${d.fgSize}x${d.fgSize})`);
}

console.log('Android Launcher Icon replacement complete.');
