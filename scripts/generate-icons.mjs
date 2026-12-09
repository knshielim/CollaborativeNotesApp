// Generates PNG favicons, PWA icons and the Open Graph image from the brand SVGs.
import sharp from 'sharp';
import { readFile } from 'node:fs/promises';

const mark = await readFile('public/favicon.svg');
const maskable = await readFile('public/maskable.svg');
const og = await readFile('public/og-image.svg');

const jobs = [
  [mark, 192, 'public/pwa-192.png'],
  [mark, 512, 'public/pwa-512.png'],
  [maskable, 512, 'public/pwa-maskable-512.png'],
  [maskable, 180, 'public/apple-touch-icon.png'],
  [mark, 32, 'public/favicon-32.png'],
];
for (const [svg, size, out] of jobs) {
  await sharp(svg, { density: 384 }).resize(size, size).png().toFile(out);
  console.log('wrote', out);
}
await sharp(mark, { density: 384 }).resize(48, 48).toFormat('png').toFile('public/favicon.ico');
await sharp(og).resize(1200, 630).png().toFile('public/og-image.png');
console.log('wrote public/og-image.png');
