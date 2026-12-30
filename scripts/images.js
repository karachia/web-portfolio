/**
 * Makes every web version of the site's images from one original each.
 *
 *   npm run images                               make what is missing, or older than its original
 *   npm run images -- --all                      make everything again, for example after changing a size
 *   npm run images -- --add photo.jpg music orison   copy a picture into the originals as "orison", then make its versions
 *
 * Originals are in static/assets/originals/<section>/<name>.<jpg, png, webp, gif...>. That folder stays on your computer (git ignores it).
 * The web versions go to static/images/<section>/<name>-<size>.webp. Sizes are in src/lib/imageSizes.js.
 *
 * Other programs can use it too: import { addImage, makeImages } from './scripts/images.js'
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import sharp from 'sharp';
import { imagePath, sections } from '../src/lib/imageSizes.js';

const project = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const defaultFolder = path.join(project, 'static/assets/originals');
const pictures = /\.(jpe?g|png|webp|tiff?|avif|gif)$/i;

/** "I Hate & I Love.png" -> "i-hate-and-i-love" */
export const nameOf = (file) =>
	path
		.parse(file)
		.name.toLowerCase()
		.replace(/&/g, ' and ')
		.replace(/[^a-z0-9]+/g, '-')
		.replace(/^-|-$/g, '');

function sectionOf(section) {
	if (!sections[section]) throw new Error(`"${section}" is not a section. Use one of: ${Object.keys(sections).join(', ')}`);
	return sections[section];
}

/** Makes all sizes of one original. Returns what it made, and a note when the original is small. */
export async function makeImages(section, original, { all = false } = {}) {
	const { fit, quality, transparent, ...plan } = sectionOf(section);
	const name = nameOf(original);
	const small = name.endsWith('-small');
	const best = plan.finer?.[name] ?? quality;
	const sizes = small ? plan.sizes.slice(-1) : plan.sizes;
	const enough = small ? sizes[0] : plan.enough;
	const changed = fs.statSync(original).mtimeMs;
	const made = [];
	let source = sharp(original).rotate();
	source = transparent ? sharp(await source.trim().toBuffer()) : source.flatten({ background: '#fff' });
	// After turning a sideways photo, its width and height may have swapped.
	const { width, height, autoOrient, pages } = await sharp(original).metadata();
	const [w, h] = [autoOrient?.width ?? width, autoOrient?.height ?? height];
	const own = fit === 'width' ? w : fit === 'square' ? Math.min(w, h) : Math.max(w, h);
	for (const size of sizes) {
		const to = path.join(project, 'static', imagePath(section, name, size));
		if (!all && fs.existsSync(to) && fs.statSync(to).mtimeMs >= changed) continue;
		const real = Math.min(size, own); // never enlarged
		const box = fit === 'width' ? { width: real } : { width: real, height: real, fit: fit === 'square' ? 'cover' : 'inside' };
		fs.mkdirSync(path.dirname(to), { recursive: true });
		const moves = plan.moving && pages > 1 && size === sizes[0];
		const from = moves ? sharp(original, { animated: true }).flatten({ background: '#fff' }) : source.clone();
		const { size: bytes } = await from.resize(box).webp({ quality: best, effort: 6 }).toFile(to);
		made.push({ file: path.relative(project, to), bytes });
	}
	return { section, name, made, small: own < enough ? `${section}/${path.basename(original)} is ${w} x ${h}. ${enough}px or more would look sharper.` : '' };
}

/** Copies a picture into the originals and makes its web versions. Replaces an earlier one with the same name. */
export async function addImage(file, section, name = nameOf(file), { folder = defaultFolder } = {}) {
	sectionOf(section);
	if (!pictures.test(file)) throw new Error(`${path.basename(file)} is not a jpg, png, webp, tiff, avif or gif picture`);
	await sharp(file).metadata(); // stops here if it can't be read, before anything is replaced
	const to = path.join(folder, section, nameOf(`${name}.x`) + path.extname(file).toLowerCase());
	fs.mkdirSync(path.dirname(to), { recursive: true });
	const earlier = fs.readdirSync(path.dirname(to)).filter((f) => pictures.test(f) && nameOf(f) === nameOf(to)).map((f) => path.join(path.dirname(to), f));
	if (path.resolve(file) !== to) fs.copyFileSync(file, to);
	for (const old of earlier) if (old !== to && path.resolve(file) !== old) fs.rmSync(old);
	return makeImages(section, to, { all: true });
}

/** Notes the shape of each drawing in art.json, so the page can leave room for it while it loads, and whether it moves. */
async function measureArt() {
	const file = path.join(project, 'static/data/art.json');
	const before = fs.readFileSync(file, 'utf8');
	const art = JSON.parse(before);
	for (const item of art) {
		const web = path.join(project, 'static', imagePath('art', item.image, sections.art.sizes[0]));
		if (!fs.existsSync(web)) continue;
		const { width, height, pages } = await sharp(web).metadata();
		Object.assign(item, { width, height });
		if (pages > 1) item.animated = true;
		else delete item.animated;
	}
	const after = JSON.stringify(art, null, 2) + '\n';
	if (after !== before) fs.writeFileSync(file, after);
}

/** Makes what is missing for every original. */
export async function makeAll({ folder = defaultFolder, all = false } = {}) {
	const jobs = [];
	for (const section of Object.keys(sections)) {
		const from = path.join(folder, section);
		if (!fs.existsSync(from)) continue;
		const files = fs.readdirSync(from).filter((f) => pictures.test(f));
		for (const f of files) {
			const twin = files.find((other) => other !== f && nameOf(other) === nameOf(f));
			if (twin) throw new Error(`static/assets/originals/${section} has two pictures with the same name: ${f} and ${twin}. Keep one.`);
			jobs.push([section, path.join(from, f)]);
		}
	}
	const results = [];
	// A few at a time: large drawings need a lot of memory.
	await Promise.all(Array.from({ length: 3 }, async () => {
		for (let job = jobs.shift(); job; job = jobs.shift()) results.push(await makeImages(...job, { all }));
	}));
	await measureArt();
	return results;
}

function report(results) {
	const made = results.flatMap((r) => r.made);
	for (const { file, bytes } of made) console.log(`  ${file}  ${Math.round(bytes / 1024)} KB`);
	const notes = results.map((r) => r.small).filter(Boolean);
	if (notes.length) console.log(`\nSmall originals:\n${notes.map((n) => `  - ${n}`).join('\n')}`);
	console.log(`\n${results.length} originals, ${made.length ? `${made.length} web versions made` : 'nothing new to make'}.`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
	try {
		const { values, positionals } = parseArgs({ allowPositionals: true, options: { all: { type: 'boolean' }, add: { type: 'boolean' }, originals: { type: 'string' } } });
		const folder = values.originals ? path.resolve(values.originals) : defaultFolder;
		if (values.add) {
			const [file, section, name] = positionals;
			if (!file || !section) throw new Error('Usage: npm run images -- --add <picture> <section> [name]\nPut quotes around a file name with spaces.');
			const result = await addImage(file, section, name, { folder });
			await measureArt();
			report([result]);
			console.log(`In static/data, use the name "${result.name}".`);
		} else {
			if (!fs.existsSync(folder)) throw new Error(`There is no folder ${folder}. Put the original pictures there, in: ${Object.keys(sections).join(', ')}.`);
			report(await makeAll({ folder, all: values.all }));
		}
	} catch (error) {
		console.error(error.message);
		process.exit(1);
	}
}
