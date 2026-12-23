/**
 * Makes light copies of the drawings for the art page, and notes each one's size in art.json.
 * Run it after adding a drawing: node scripts/prepare-art.js
 */
import fs from 'fs';
import path from 'path';
import sharp from 'sharp';

const file = 'static/data/art.json';
const art = JSON.parse(fs.readFileSync(file, 'utf8'));
fs.mkdirSync('static/assets/art/web', { recursive: true });

for (const item of art) {
	const name = path.parse(item.image).name;
	const from = path.join('static', item.image);
	for (const [key, size, quality] of [['web', 2000, 82], ['small', 800, 78]]) {
		item[key] = `/assets/art/web/${name}${key === 'small' ? '-small' : ''}.webp`;
		const to = path.join('static', item[key]);
		if (fs.existsSync(to) && fs.statSync(to).mtimeMs > fs.statSync(from).mtimeMs) continue;
		await sharp(from).rotate().resize(size, size, { fit: 'inside', withoutEnlargement: true }).flatten({ background: '#fff' }).webp({ quality }).toFile(to);
	}
	const { width, height } = await sharp(path.join('static', item.web)).metadata();
	Object.assign(item, { width, height });
}
fs.writeFileSync(file, JSON.stringify(art, null, 2) + '\n');
console.log(`${art.length} drawings ready`);
