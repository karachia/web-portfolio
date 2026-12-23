/**
 * Turns a score PDF into the page images the flip book on a piece's page shows. macOS only: it uses the system's PDF reader.
 *
 *   node scripts/perusal-pages.js "Score.pdf" <piece id>
 *
 *   --remove 4            leave out 4 random pages (or a share of them: --remove 20%)
 *   --remove-pages 9,14   leave out exactly these pages
 *   --keep-first 5        protect more pages at the start from being picked at random (5 at least)
 *   --no-watermark        for a PDF that already has one
 *   --watermark "TEXT"    different watermark text (default "PERUSAL SCORE")
 *   --darkness 25         how dark the watermark is, from 5 (faint) to 100 (black); default 25
 *   --out <folder>        where to save; default: a "perusal-scores" folder next to the PDF
 *
 * A removed page is replaced by a notice, so the others keep their number and their side of the book.
 * The original page is never written anywhere. The images must stay out of this repository, which is public.
 */
import { execFileSync } from 'child_process';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { fileURLToPath } from 'url';
import { parseArgs } from 'util';
import { randomInt } from 'crypto';
import sharp from 'sharp';

const WIDTH = 1500; // sharp on screens, soft in print
const project = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

function stop(message) {
	console.error(`\n${message}\n`);
	process.exit(1);
}

let args;
try {
	args = parseArgs({
		allowPositionals: true,
		options: {
			remove: { type: 'string' },
			'remove-pages': { type: 'string' },
			'keep-first': { type: 'string', default: '5' },
			watermark: { type: 'string' },
			darkness: { type: 'string', default: '25' },
			'no-watermark': { type: 'boolean' },
			out: { type: 'string' }
		}
	});
} catch (e) {
	stop(e.message);
}
const { values, positionals } = args;
let [pdf, id] = positionals;
if (positionals.length !== 2) stop('Usage: node scripts/perusal-pages.js "Score.pdf" <piece id> [--remove 4] [--no-watermark]\nPut quotes around a file name with spaces.');
if (process.platform !== 'darwin') stop('This script needs macOS.');
// A file dragged into Terminal between quotes arrives with a backslash before each space.
if (!fs.existsSync(pdf)) pdf = pdf.trim().replace(/\\(.)/g, '$1');
if (!fs.existsSync(pdf)) stop(`There is no file at ${pdf}`);
const ids = JSON.parse(fs.readFileSync(path.join(project, 'static/data/music.json'), 'utf8')).map((p) => p.id);
if (!ids.includes(id)) stop(`"${id}" is not a piece in music.json. The ids are:\n  ${ids.join('\n  ')}`);

const whole = (name, text) => (/^\d+$/.test(text) ? +text : stop(`--${name} needs a whole number, not "${text}".`));
const keepFirst = whole('keep-first', values['keep-first']);
if (keepFirst < 5) stop('--keep-first can\'t be lower than 5. To leave out one of the first pages on purpose, use --remove-pages.');
if (values.remove && values['remove-pages']) stop('Use either --remove or --remove-pages, not both.');
if (values.remove && !/^\d+%?$/.test(values.remove)) stop('--remove needs a number of pages, such as 4, or a share, such as 20%.');
const watermark = values['no-watermark'] ? '' : (values.watermark ?? 'PERUSAL SCORE').trim();

const darkness = whole('darkness', values.darkness.replace(/%$/, ''));
if (darkness < 5 || darkness > 100) stop('--darkness goes from 5 (faint) to 100 (black).');

const root = path.resolve(values.out ?? path.join(path.dirname(pdf), 'perusal-scores'));
const isInside = (folder, parent) => !path.relative(parent, folder).startsWith('..');
if (isInside(root, project)) stop('The images can\'t go inside this project: its repository is public. Move the PDF out of the project, or choose another folder with --out.');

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

const escape = (text) => text.replace(/[<>&"]/g, (c) => `&#${c.charCodeAt(0)};`);
const font = 'font-family="Helvetica Neue, Helvetica, Arial, sans-serif"';

/** One line from corner to corner. It lies over the notes, see-through enough to read them. */
function stamp({ width: w, height: h }) {
	const length = Math.hypot(w, h) * 0.72;
	const angle = (-Math.atan2(h, w) * 180) / Math.PI;
	return Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><text x="${w / 2}" y="${h / 2}" transform="rotate(${angle} ${w / 2} ${h / 2})" text-anchor="middle" dominant-baseline="central" ${font} font-size="${Math.min(length / (watermark.length * 0.68), h * 0.12)}" fill="#000" fill-opacity="${darkness / 100}">${escape(watermark)}</text></svg>`);
}
function notice({ width: w, height: h }, number) {
	const line = (y, size, color, text) => `<text x="${w / 2}" y="${h / 2 + y}" text-anchor="middle" ${font} font-size="${size}" fill="${color}">${text}</text>`;
	return Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><rect width="${w}" height="${h}" fill="#fff"/><rect x="${w * 0.06}" y="${w * 0.06}" width="${w * 0.88}" height="${h - w * 0.12}" fill="none" stroke="#bbb" stroke-width="3"/>${line(-20, w * 0.032, '#222', `Page ${number} is not part of this preview`)}${line(w * 0.03, w * 0.022, '#666', 'The complete score includes every page.')}</svg>`);
}

const temporary = fs.mkdtempSync(path.join(os.tmpdir(), 'perusal-'));
try {
	console.log('Reading the PDF…');
	const { error, pages } = JSON.parse(execFileSync('osascript', ['-l', 'JavaScript', '-', path.resolve(pdf), temporary, String(WIDTH)], { input: drawPages, encoding: 'utf8', maxBuffer: 1e8 }));
	if (error) throw new Error(error);

	let removed = [];
	if (values['remove-pages']) {
		removed = [...new Set(values['remove-pages'].split(',').map((n) => whole('remove-pages', n.trim())))].sort((a, b) => a - b);
		const missing = removed.filter((n) => n < 1 || n > pages.length);
		if (missing.length) throw new Error(`This score has ${pages.length} pages, so there is no page ${missing.join(' or ')}.`);
	} else if (values.remove) {
		// Leaving out a page marked "Blank Page" would hide nothing.
		const choices = pages.map((p, i) => i + 1).filter((n) => n > keepFirst && !pages[n - 1].blank);
		const count = values.remove.endsWith('%') ? Math.round((pages.length * parseInt(values.remove)) / 100) : +values.remove;
		if (count > choices.length) throw new Error(`Only ${choices.length} pages can be left out, not ${count}. The first ${keepFirst} always stay.`);
		for (let i = 0; i < count; i++) removed.push(...choices.splice(randomInt(choices.length), 1));
		removed.sort((a, b) => a - b);
	}

	const ready = path.join(temporary, 'ready');
	fs.mkdirSync(ready);
	let bytes = 0;
	for (let i = 0; i < pages.length; i += 6) {
		const sizes = await Promise.all(
			pages.slice(i, i + 6).map(async (page, k) => {
				const number = i + k + 1;
				const image = removed.includes(number) ? sharp(notice(page, number)) : sharp(path.join(temporary, `${number}.png`));
				if (watermark && !removed.includes(number)) image.composite([{ input: stamp(page) }]);
				return (await image.flatten({ background: '#fff' }).webp({ quality: 72 }).toFile(path.join(ready, `${number}.webp`))).size;
			})
		);
		bytes += sizes.reduce((a, b) => a + b, 0);
	}

	// Only now replace an earlier version, and only the numbered images in it.
	const folder = path.join(root, id);
	fs.mkdirSync(folder, { recursive: true });
	for (const f of fs.readdirSync(folder)) if (/^\d+\.webp$/.test(f)) fs.rmSync(path.join(folder, f));
	for (const f of fs.readdirSync(ready)) fs.copyFileSync(path.join(ready, f), path.join(folder, f));
	// Cloudflare reads this file: it keeps the pages out of search engines.
	const headers = path.join(root, '_headers');
	if (!fs.existsSync(headers)) fs.writeFileSync(headers, '/*\n  X-Robots-Tag: noindex\n');

	console.log(`
${pages.length} pages, ${(bytes / 1024 / 1024).toFixed(1)} MB
Watermark: ${watermark ? `${watermark}, darkness ${darkness}` : 'none added'}
Left out:  ${removed.length ? `${removed.join(', ')}   (to get the same pages again: --remove-pages ${removed.join(',')})` : 'nothing'}
Saved in:  ${folder}

In music.json, inside "score" of "${id}":
  "perusalPages": ${pages.length},
`);
} catch (e) {
	// Not stop(): leaving at once would skip the cleaning up below.
	console.error(`\n${e.message}\n`);
	process.exitCode = 1;
} finally {
	fs.rmSync(temporary, { recursive: true, force: true });
}
