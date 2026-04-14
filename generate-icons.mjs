// ═══════════════════════════════════════════════════════════
//  generate-icons.mjs — Generate Quick Cuts app icons
//  from the actual logof.png logo file
//  Run: node generate-icons.mjs
// ═══════════════════════════════════════════════════════════
import sharp from 'sharp';
import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const RES = path.join(__dirname, 'apps/mobile/android/app/src/main/res');
const ASSETS = path.join(__dirname, 'apps/mobile/src/assets');
const LOGO_SRC = path.join(__dirname, 'logof.png');

// Icon sizes for Android mipmap densities
const MIPMAP_SIZES = {
  'mipmap-mdpi': 48,
  'mipmap-hdpi': 72,
  'mipmap-xhdpi': 96,
  'mipmap-xxhdpi': 144,
  'mipmap-xxxhdpi': 192,
};

async function generate() {
  console.log('🎨 Generating Quick Cuts app icons from logof.png...\n');

  if (!fs.existsSync(LOGO_SRC)) {
    console.error('❌ logof.png not found at:', LOGO_SRC);
    process.exit(1);
  }

  fs.mkdirSync(ASSETS, { recursive: true });

  const meta = await sharp(LOGO_SRC).metadata();
  console.log(`📐 Source: ${meta.width}x${meta.height} ${meta.format}\n`);

  // ─── Trim whitespace around the logo ───
  const trimmedBuf = await sharp(LOGO_SRC).trim().png().toBuffer();

  // ─── Generate high-res logo for React Native splash screen (transparent bg) ───
  await sharp(trimmedBuf)
    .resize(1024, 1024, {
      fit: 'contain',
      background: { r: 0, g: 0, b: 0, alpha: 0 },
    })
    .png()
    .toFile(path.join(ASSETS, 'logo.png'));
  console.log('✅ Generated src/assets/logo.png (1024x1024, transparent bg)');

  // ─── Generate mipmap icons for each density ───
  for (const [folder, size] of Object.entries(MIPMAP_SIZES)) {
    const dir = path.join(RES, folder);
    fs.mkdirSync(dir, { recursive: true });

    const logoPad = Math.round(size * 0.15);
    const logoInner = size - logoPad * 2;

    const logoBuf = await sharp(trimmedBuf)
      .resize(logoInner, logoInner, {
        fit: 'contain',
        background: { r: 0, g: 0, b: 0, alpha: 0 },
      })
      .png()
      .toBuffer();

    // Square icon: logo on dark navy background
    await sharp({
      create: {
        width: size,
        height: size,
        channels: 4,
        background: { r: 13, g: 10, b: 46, alpha: 255 }, // #0D0A2E
      },
    })
      .composite([{ input: logoBuf, top: logoPad, left: logoPad }])
      .png()
      .toFile(path.join(dir, 'ic_launcher.png'));

    // Round icon: circular mask
    const roundMask = Buffer.from(
      `<svg width="${size}" height="${size}"><circle cx="${size / 2}" cy="${size / 2}" r="${size / 2}" fill="white"/></svg>`,
    );

    const squareBuf = await sharp({
      create: {
        width: size,
        height: size,
        channels: 4,
        background: { r: 13, g: 10, b: 46, alpha: 255 },
      },
    })
      .composite([{ input: logoBuf, top: logoPad, left: logoPad }])
      .png()
      .toBuffer();

    await sharp(squareBuf)
      .composite([{ input: roundMask, blend: 'dest-in' }])
      .png()
      .toFile(path.join(dir, 'ic_launcher_round.png'));

    console.log(`✅ ${folder}: ${size}x${size}px (square + round)`);
  }

  // ─── Play Store icon (512x512) ───
  const storeLogoBuf = await sharp(trimmedBuf)
    .resize(384, 384, {
      fit: 'contain',
      background: { r: 0, g: 0, b: 0, alpha: 0 },
    })
    .png()
    .toBuffer();

  await sharp({
    create: {
      width: 512,
      height: 512,
      channels: 4,
      background: { r: 13, g: 10, b: 46, alpha: 255 },
    },
  })
    .composite([{ input: storeLogoBuf, top: 64, left: 64 }])
    .png()
    .toFile(path.join(ASSETS, 'ic_launcher_playstore.png'));
  console.log('✅ Generated Play Store icon (512x512)');

  console.log('\n🎉 All icons generated from logof.png!');
}

generate().catch(console.error);
