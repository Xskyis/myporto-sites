import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';

const PROJECTS_DIR = path.resolve('public/projects');
const THUMBNAILS_DIR = path.resolve('public/projects/thumbnails');
fs.mkdirSync(THUMBNAILS_DIR, { recursive: true });
const PREVIEWS_DIR = path.resolve('public/projects/previews');

if (!fs.existsSync(PREVIEWS_DIR)) {
  fs.mkdirSync(PREVIEWS_DIR, { recursive: true });
}

const files = fs
  .readdirSync(PROJECTS_DIR)
  .filter((f) => f.endsWith('.webp') && !f.includes('previews'));

console.log(`Optimizing ${files.length} project images...`);

for (const file of files) {
  const inputPath = path.join(PROJECTS_DIR, file);
  const baseName = path.parse(file).name;
  const avifPath = path.join(PROJECTS_DIR, `${baseName}.avif`);
  const previewWebpPath = path.join(PREVIEWS_DIR, `${baseName}.webp`);
  const previewAvifPath = path.join(PREVIEWS_DIR, `${baseName}.avif`);

  const metadata = await sharp(inputPath).metadata();
  console.log(`\nProcessing: ${file} (${metadata.width}x${metadata.height})`);

  // 1. Full-size AVIF
  await sharp(inputPath)
    .avif({ quality: 75, effort: 6 })
    .toFile(avifPath);

  // 2. 640px Preview WebP & AVIF for hover cards
  await sharp(inputPath)
    .resize(640, null, { withoutEnlargement: true })
    .webp({ quality: 80, effort: 6 })
    .toFile(previewWebpPath);

  await sharp(inputPath)
    .resize(640, null, { withoutEnlargement: true })
    .avif({ quality: 75, effort: 6 })
    .toFile(previewAvifPath);

  // Small mobile row artwork (112-120 CSS px, up to ~3x density).
  await sharp(inputPath).resize(320, null, { withoutEnlargement: true })
    .webp({ quality: 75, effort: 6 }).toFile(path.join(THUMBNAILS_DIR, `${baseName}.webp`));
  await sharp(inputPath).resize(320, null, { withoutEnlargement: true })
    .avif({ quality: 65, effort: 6 }).toFile(path.join(THUMBNAILS_DIR, `${baseName}.avif`));

  const origSize = fs.statSync(inputPath).size;
  const avifSize = fs.statSync(avifPath).size;
  const prevWebpSize = fs.statSync(previewWebpPath).size;
  const prevAvifSize = fs.statSync(previewAvifPath).size;

  console.log(`  Full: WebP ${(origSize / 1024).toFixed(1)} kB | AVIF ${(avifSize / 1024).toFixed(1)} kB`);
  console.log(`  Preview (640px): WebP ${(prevWebpSize / 1024).toFixed(1)} kB | AVIF ${(prevAvifSize / 1024).toFixed(1)} kB`);
}

console.log('\nOptimization complete!');
