import sharp from 'sharp';
import { readdir, stat } from 'fs/promises';
import { join } from 'path';

const IMAGES_DIR = './Imagens';
const MAX_PX = 1600;
const QUALITY = 82;
const SKIP_UNDER_KB = 400;

const files = await readdir(IMAGES_DIR);
const images = files.filter(f => /\.(jpe?g|png|webp)$/i.test(f));

for (const file of images) {
  const fullPath = join(IMAGES_DIR, file);
  const { size } = await stat(fullPath);
  const kb = Math.round(size / 1024);

  if (size < SKIP_UNDER_KB * 1024) {
    console.log(`  skip  ${file} (${kb} KB — already small)`);
    continue;
  }

  const img = sharp(fullPath);
  const meta = await img.metadata();
  const longest = Math.max(meta.width, meta.height);
  const scale = longest > MAX_PX ? MAX_PX / longest : 1;
  const w = Math.round(meta.width * scale);
  const h = Math.round(meta.height * scale);

  await img
    .resize(w, h)
    .jpeg({ quality: QUALITY, mozjpeg: true })
    .toFile(fullPath + '.tmp');

  // Replace original
  const { rename, unlink } = await import('fs/promises');
  await rename(fullPath + '.tmp', fullPath);

  const { size: newSize } = await stat(fullPath);
  const saved = Math.round((1 - newSize / size) * 100);
  console.log(`  ✓  ${file}: ${kb} KB → ${Math.round(newSize/1024)} KB  (−${saved}%)`);
}

console.log('\nDone.');
