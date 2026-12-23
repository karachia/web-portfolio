import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const baseUrl = 'https://sinakarachiani.com';
// Not /explore: it stays out of search results (see src/lib/seo.ts).
const staticPages = ['/', '/music', '/media', '/art', '/about', '/contact'];

const read = (name) => JSON.parse(fs.readFileSync(path.join(__dirname, `../static/data/${name}`), 'utf8'));
// Pictures are listed with their page, for Google Images.
const entry = (page, pictures = []) => `
  <url>
    <loc>${baseUrl}${page}</loc>${pictures.map((picture) => `
    <image:image><image:loc>${baseUrl}/images/${picture}.webp</image:loc></image:image>`).join('')}
  </url>`;

const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">${staticPages
	.map((page) => entry(page, page === '/art' ? read('art.json').map((a) => `art/${a.image}-2000`) : []))
	.join('')}${read('music.json')
	.map((piece) => entry(`/music/${piece.id}`, piece.image ? [`music/${piece.image}-1200`] : []))
	.join('')}
</urlset>
`;

fs.writeFileSync(path.join(__dirname, '../static/sitemap.xml'), sitemap);
console.log('Sitemap generated successfully!');
