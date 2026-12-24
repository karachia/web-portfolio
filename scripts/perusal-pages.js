/**
 * Turns a score PDF into the page images the flip book on a piece's page shows. macOS only: it uses the system's PDF reader.
 * The dashboard (npm run dashboard) does the same with buttons, using the functions below.
 *
 *   node scripts/perusal-pages.js "Score.pdf" <piece id>
 *
 *   --remove 4            leave out 4 random pages (or a share of them: --remove 20%)
 *   --remove-pages 9,14   leave out exactly these pages
 *   --keep-first 5        protect more pages at the start from being picked at random (5 at least)
 *   --note "TEXT"         different red text at the top of each page when pages are left out
 *   --no-note             no red text
 *   --no-watermark        for a PDF that already has one
 *   --watermark "TEXT"    different watermark text (default "FOR PERUSAL ONLY")
 *   --darkness 30         how dark the watermark is, from 5 (faint) to 100 (black); default 30
 *   --out <folder>        where to save; default: a "perusal-scores" folder next to the PDF
 *
 * A removed page is replaced by a notice, so the others keep their number and their side of the book.
 * The original page is never written anywhere. The images must stay out of this repository, which is public.
 */
import { execFile } from 'child_process';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { fileURLToPath } from 'url';
import { parseArgs } from 'util';
import { randomInt } from 'crypto';
import sharp from 'sharp';

const WIDTH = 1500; // sharp on screens, soft in print
const project = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

export const defaults = { keepFirst: 5, watermark: 'FOR PERUSAL ONLY', darkness: 30, note: 'Preview score. Some pages have been removed.' };

// The PDF is drawn by macOS, one PNG per page.
const drawPages = `
ObjC.import('Quartz'); ObjC.import('AppKit');
function run([file, folder, width]) {
	const doc = $.PDFDocument.alloc.initWithURL($.NSURL.fileURLWithPath(file));
	if (doc.isNil()) return JSON.stringify({ error: 'This file could not be read as a PDF.' });
	if (doc.isLocked) return JSON.stringify({ error: 'This PDF needs a password. Save a copy without one first.' });
	const pages = [];
	for (let i = 0; i < doc.pageCount; i++) {
		const page = doc.pageAtIndex(i), size = page.boundsForBox($.kPDFDisplayBoxCropBox).size;
		const turned = page.rotation % 180 !== 0;
		const w = turned ? size.height : size.width, h = turned ? size.width : size.height;
		const W = +width, H = Math.round((W * h) / w);
		const bitmap = $.NSBitmapImageRep.alloc.initWithBitmapDataPlanesPixelsWidePixelsHighBitsPerSampleSamplesPerPixelHasAlphaIsPlanarColorSpaceNameBytesPerRowBitsPerPixel(null, W, H, 8, 4, true, false, $.NSDeviceRGBColorSpace, 0, 0);
		const context = $.NSGraphicsContext.graphicsContextWithBitmapImageRep(bitmap), c = context.CGContext;
		$.CGContextSetRGBFillColor(c, 1, 1, 1, 1);
		$.CGContextFillRect(c, $.CGRectMake(0, 0, W, H));
		$.CGContextScaleCTM(c, W / w, H / h);
		page.drawWithBoxToContext($.kPDFDisplayBoxCropBox, c);
		context.flushGraphics;
		bitmap.representationUsingTypeProperties($.NSBitmapImageFileTypePNG, $({})).writeToFileAtomically(folder + '/' + (i + 1) + '.png', true);
		pages.push({ width: W, height: H, blank: /blank page/i.test(ObjC.unwrap(page.string) || '') });
	}
	return JSON.stringify({ pages });
}`;

const readPdf = (pdf, folder) =>
	new Promise((resolve, reject) => {
		const child = execFile('osascript', ['-l', 'JavaScript', '-', path.resolve(pdf), folder, String(WIDTH)], { encoding: 'utf8', maxBuffer: 1e8 }, (error, out) => {
			if (error) return reject(new Error('macOS could not read this PDF.'));
			const result = JSON.parse(out);
			if (result.error) reject(new Error(result.error));
			else resolve(result.pages);
		});
		child.stdin.end(drawPages);
	});

const escape = (text) => text.replace(/[<>&"]/g, (c) => `&#${c.charCodeAt(0)};`);
const font = 'font-family="Helvetica Neue, Helvetica, Arial, sans-serif"';

/** What lies over a page. The watermark is one line from corner to corner, see-through enough to read the notes. The red text is at the top. */
function stamp({ width: w, height: h }, { watermark, darkness, note }) {
	const length = Math.hypot(w, h) * 0.72;
	const angle = (-Math.atan2(h, w) * 180) / Math.PI;
	const mark = watermark && `<text x="${w / 2}" y="${h / 2}" transform="rotate(${angle} ${w / 2} ${h / 2})" text-anchor="middle" dominant-baseline="central" ${font} font-size="${Math.min(length / (watermark.length * 0.68), h * 0.12)}" fill="#000" fill-opacity="${darkness / 100}">${escape(watermark)}</text>`;
	const red = note && `<text x="${w / 2}" y="${w * 0.032}" text-anchor="middle" ${font} font-size="${Math.min(w * 0.0175, (w * 0.9) / (note.length * 0.5))}" fill="#d0021b">${escape(note)}</text>`;
	return Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}">${mark}${red}</svg>`);
}
function notice({ width: w, height: h }, number) {
	const line = (y, size, color, text) => `<text x="${w / 2}" y="${h / 2 + y}" text-anchor="middle" ${font} font-size="${size}" fill="${color}">${text}</text>`;
	return Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><rect width="${w}" height="${h}" fill="#fff"/><rect x="${w * 0.06}" y="${w * 0.06}" width="${w * 0.88}" height="${h - w * 0.12}" fill="none" stroke="#bbb" stroke-width="3"/>${line(-20, w * 0.032, '#222', `Page ${number} is not part of this preview`)}${line(w * 0.03, w * 0.022, '#666', 'The complete score includes every page.')}</svg>`);
}

/** Where the images go. Stops when that is inside this public project. */
export function scoresFolder(pdf, out) {
	const root = path.resolve(out || path.join(path.dirname(pdf), 'perusal-scores'));
	if (!path.relative(project, root).startsWith('..')) throw new Error("The images can't go inside this project: its repository is public. Move the PDF out of the project, or choose another folder.");
	return root;
}

/**
 * Makes the images in a temporary folder, without touching an earlier version. Follow with savePages, and discard at the end.
 * "remove" is a number of random pages or a share ("4", "20%"), and "removePages" a list of exact ones. An empty watermark or note adds none.
 */
export async function preparePages({ pdf, remove = '', removePages = [], keepFirst = defaults.keepFirst, watermark = defaults.watermark, darkness = defaults.darkness, note = defaults.note }) {
	if (process.platform !== 'darwin') throw new Error('This needs macOS.');
	if (!fs.existsSync(pdf)) throw new Error(`There is no file at ${pdf}`);
	if (!Number.isInteger(keepFirst) || keepFirst < 5) throw new Error("The protected pages at the start can't be fewer than 5. To leave out one of them on purpose, name the exact pages.");
	if (!Number.isInteger(darkness) || darkness < 5 || darkness > 100) throw new Error('The darkness goes from 5 (faint) to 100 (black).');
	if (remove && !/^\d+%?$/.test(remove)) throw new Error('The random pages need a number, such as 4, or a share, such as 20%.');
	if (remove && removePages.length) throw new Error('Use either random pages or exact pages, not both.');

	const temporary = fs.mkdtempSync(path.join(os.tmpdir(), 'perusal-'));
	try {
		const pages = await readPdf(pdf, temporary);
		const removed = [...new Set(removePages)].sort((a, b) => a - b);
		const missing = removed.filter((n) => !Number.isInteger(n) || n < 1 || n > pages.length);
		if (missing.length) throw new Error(`This score has ${pages.length} pages, so there is no page ${missing.join(' or ')}.`);
		if (remove) {
			// Leaving out a page marked "Blank Page" would hide nothing.
			const choices = pages.map((p, i) => i + 1).filter((n) => n > keepFirst && !pages[n - 1].blank);
			const count = remove.endsWith('%') ? Math.round((pages.length * parseInt(remove)) / 100) : +remove;
			if (count > choices.length) throw new Error(`Only ${choices.length} pages can be left out, not ${count}. The first ${keepFirst} always stay.`);
			for (let i = 0; i < count; i++) removed.push(...choices.splice(randomInt(choices.length), 1));
			removed.sort((a, b) => a - b);
		}

		const over = { watermark: watermark.trim(), darkness, note: removed.length ? note.trim() : '' };
		const ready = path.join(temporary, 'ready');
		fs.mkdirSync(ready);
		let bytes = 0;
		for (let i = 0; i < pages.length; i += 6) {
			const sizes = await Promise.all(
				pages.slice(i, i + 6).map(async (page, k) => {
					const number = i + k + 1;
					const gone = removed.includes(number);
					const image = gone ? sharp(notice(page, number)) : sharp(path.join(temporary, `${number}.png`));
					if (!gone && (over.watermark || over.note)) image.composite([{ input: stamp(page, over) }]);
					return (await image.flatten({ background: '#fff' }).webp({ quality: 72 }).toFile(path.join(ready, `${number}.webp`))).size;
				})
			);
			bytes += sizes.reduce((a, b) => a + b, 0);
		}
		for (let n = 1; n <= pages.length; n++) fs.rmSync(path.join(temporary, `${n}.png`));
		return { count: pages.length, bytes, removed, note: over.note, folder: ready, discard: () => fs.rmSync(temporary, { recursive: true, force: true }) };
	} catch (error) {
		fs.rmSync(temporary, { recursive: true, force: true });
		throw error;
	}
}

/** Puts prepared images in <root>/<id>, replacing an earlier version and only the numbered images in it. */
export function savePages(prepared, root, id) {
	const folder = path.join(root, id);
	fs.mkdirSync(folder, { recursive: true });
	for (const f of fs.readdirSync(folder)) if (/^\d+\.webp$/.test(f)) fs.rmSync(path.join(folder, f));
	for (const f of fs.readdirSync(prepared.folder)) fs.copyFileSync(path.join(prepared.folder, f), path.join(folder, f));
	// Cloudflare reads this file: it keeps the pages out of search engines.
	const headers = path.join(root, '_headers');
	if (!fs.existsSync(headers)) fs.writeFileSync(headers, '/*\n  X-Robots-Tag: noindex\n');
	return folder;
}

async function run() {
	const { values, positionals } = parseArgs({
		allowPositionals: true,
		options: {
			remove: { type: 'string' },
			'remove-pages': { type: 'string' },
			'keep-first': { type: 'string', default: String(defaults.keepFirst) },
			note: { type: 'string' },
			'no-note': { type: 'boolean' },
			watermark: { type: 'string' },
			darkness: { type: 'string', default: String(defaults.darkness) },
			'no-watermark': { type: 'boolean' },
			out: { type: 'string' }
		}
	});
	let [pdf, id] = positionals;
	if (positionals.length !== 2) throw new Error('Usage: node scripts/perusal-pages.js "Score.pdf" <piece id> [--remove 4] [--no-watermark]\nPut quotes around a file name with spaces.');
	// A file dragged into Terminal between quotes arrives with a backslash before each space.
	if (!fs.existsSync(pdf)) pdf = pdf.trim().replace(/\\(.)/g, '$1');
	if (!fs.existsSync(pdf)) throw new Error(`There is no file at ${pdf}`);
	const ids = JSON.parse(fs.readFileSync(path.join(project, 'static/data/music.json'), 'utf8')).map((p) => p.id);
	if (!ids.includes(id)) throw new Error(`"${id}" is not a piece in music.json. The ids are:\n  ${ids.join('\n  ')}`);
	const whole = (name, text) => {
		if (!/^\d+$/.test(text)) throw new Error(`--${name} needs a whole number, not "${text}".`);
		return +text;
	};
	const root = scoresFolder(pdf, values.out);
	const watermark = values['no-watermark'] ? '' : (values.watermark ?? defaults.watermark).trim();
	const darkness = whole('darkness', values.darkness.replace(/%$/, ''));

	console.log('Reading the PDF…');
	const prepared = await preparePages({
		pdf,
		remove: values.remove,
		removePages: values['remove-pages']?.split(',').map((n) => whole('remove-pages', n.trim())),
		keepFirst: whole('keep-first', values['keep-first']),
		watermark,
		darkness,
		note: values['no-note'] ? '' : values.note
	});
	try {
		const { count, bytes, removed, note } = prepared;
		const folder = savePages(prepared, root, id);
		console.log(`
${count} pages, ${(bytes / 1024 / 1024).toFixed(1)} MB
Watermark: ${watermark ? `${watermark}, darkness ${darkness}` : 'none added'}
Left out:  ${removed.length ? `${removed.join(', ')}   (to get the same pages again: --remove-pages ${removed.join(',')})` : 'nothing'}
Red text:  ${note || 'none'}
Saved in:  ${folder}

In music.json, inside "score" of "${id}":
  "perusalPages": ${count},
`);
	} finally {
		prepared.discard();
	}
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
	run().catch((error) => {
		console.error(`\n${error.message}\n`);
		process.exitCode = 1;
	});
}
