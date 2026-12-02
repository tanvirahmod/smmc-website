// Regenerates src/lib/crest.ts from public/logo.png.
// The certificate embeds the crest so it never depends on a network fetch.
const fs = require('node:fs');
const sharp = require('sharp');

(async () => {
  const input = fs.readFileSync('public/logo.png');
  const meta = await sharp(input).metadata();
  const ratio = meta.width / meta.height;
  const buffer = await sharp(input)
    .resize({ width: 256, height: 256, fit: 'inside', withoutEnlargement: true })
    .flatten({ background: '#ffffff' })
    .jpeg({ quality: 92, chromaSubsampling: '4:4:4' })
    .toBuffer();
  const base64 = buffer.toString('base64');
  const out = [
    '/**',
    ' * The college crest, ready to embed in the testimonial PDF.',
    ' *',
    ' * Generated from `public/logo.png` by `scripts/make-crest.cjs`: 256 px,',
    ' * flattened onto paper white and encoded as a baseline JPEG, so the bytes',
    ' * can be dropped straight into jsPDF without a network request.',
    ' */',
    '',
    `export const CREST_ASPECT_RATIO = ${ratio.toFixed(6)};`,
    '',
    `export const CREST_JPEG_DATA_URL =`,
    '  ' + JSON.stringify('data:image/jpeg;base64,' + base64) + ';',
    '',
  ].join('\n');
  fs.writeFileSync('src/lib/crest.ts', out);
  console.log('wrote src/lib/crest.ts', buffer.length, 'bytes, ratio', ratio.toFixed(6));
})();
