import fs from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

const ROOT = process.cwd();
const SRC_DIR = path.join(ROOT, 'photos', 'unwrapped');
const OUT_DIR = path.join(ROOT, 'public', 'beers', 'unwrapped');
const MANIFEST_PATH = path.join(ROOT, 'src', 'generated', 'unwrapped.json');

const IMAGE_RE = /^0*(\d+)\.(jpe?g|png|webp|avif|tiff?)$/i;

async function main() {
  await fs.mkdir(OUT_DIR, { recursive: true });
  await fs.mkdir(path.dirname(MANIFEST_PATH), { recursive: true });

  let entries = [];
  try {
    entries = await fs.readdir(SRC_DIR, { withFileTypes: true });
  } catch (err) {
    if (err.code !== 'ENOENT') throw err;
  }

  const byDay = new Map();
  for (const entry of entries) {
    if (!entry.isFile()) continue;
    const match = entry.name.match(IMAGE_RE);
    if (!match) continue;
    const day = Number(match[1]);
    if (day < 1) continue;
    byDay.set(day, path.join(SRC_DIR, entry.name));
  }

  const days = [...byDay.keys()].sort((a, b) => a - b);
  const expectedFiles = new Set();

  for (const day of days) {
    const srcPath = byDay.get(day);
    const outName = `${String(day).padStart(2, '0')}.jpg`;
    const outPath = path.join(OUT_DIR, outName);
    expectedFiles.add(outName);

    await sharp(srcPath)
      .rotate()
      .resize(900, 1200, { fit: 'inside', withoutEnlargement: true })
      .jpeg({ quality: 82, mozjpeg: true })
      .toFile(outPath);
  }

  // Remove any stale generated files.
  const existing = await fs.readdir(OUT_DIR);
  for (const file of existing) {
    if (file.endsWith('.jpg') && !expectedFiles.has(file)) {
      await fs.unlink(path.join(OUT_DIR, file));
    }
  }

  await fs.writeFile(MANIFEST_PATH, `${JSON.stringify(days)}\n`, 'utf8');
  console.log(`Processed ${days.length} unwrapped beer photo(s): [${days.join(', ')}]`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
