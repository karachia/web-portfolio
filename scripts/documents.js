/**
 * Makes PDFs for applications from music.json and the private profile, and puts them in the private folder.
 * Run it with: npm run documents
 * Each document is a file in scripts/documents, and they share style.css. The private folder is named in dashboard/admin.local.json.
 */
import { execFile } from 'child_process';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { fileURLToPath, pathToFileURL } from 'url';
import { promisify } from 'util';
import { createServer } from 'vite';
import * as resume from './documents/resume.js';
import * as workList from './documents/work-list.js';

const run = promisify(execFile);
const here = path.dirname(fileURLToPath(import.meta.url));
const project = path.dirname(here);
const chrome = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
/** `name` is the file's name, `title` what the page says when that's different, and `pages` the most pages it may have. */
const documents = { 'work-list': workList, 'resume-1': resume.onePage, 'resume-2': resume.twoPages, 'resume-full': resume.full };

/** Percent. The text of a résumé is 8.5 points at 100. */
const smallest = 86;

const text = (value = '') => String(value).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
/** 2025-02-09 as "Feb 9, 2025", 2025-02 as "Feb 2025". */
function date(value = '') {
	const [year, month, day] = value.split('-');
	return month ? `${months[month - 1]} ${day ? `${+day}, ` : ''}${year}` : year;
}

/** The website's own code for years, lengths and so on, so that both always say the same. */
let code;
const websiteCode = () => (code ??= loadCode());
async function loadCode() {
	const vite = await createServer({ configFile: false, root: project, logLevel: 'error', server: { middlewareMode: true, hmr: false, ws: false }, appType: 'custom', optimizeDeps: { noDiscovery: true }, resolve: { alias: { $lib: path.join(project, 'src/lib') } }, esbuild: { tsconfigRaw: '{}' } });
	try {
		return { ...(await vite.ssrLoadModule('/src/lib/homeData.ts')), ...(await vite.ssrLoadModule('/src/lib/catalog.ts')) };
	} finally {
		await vite.close();
	}
}

export async function makeDocument(which) {
	const document = documents[which];
	if (!document) throw new Error(`There is no document "${which}". There is: ${Object.keys(documents).join(', ')}`);
	const setting = path.join(project, 'dashboard/admin.local.json');
	const folder = fs.existsSync(setting) && JSON.parse(fs.readFileSync(setting, 'utf8')).folder;
	if (!folder || !fs.existsSync(path.join(folder, 'profile.json'))) throw new Error('The private folder with profile.json was not found. See "Profile" in dashboard/README.md.');
	if (!fs.existsSync(chrome)) throw new Error('Google Chrome is needed to make PDFs.');
	const profile = JSON.parse(fs.readFileSync(path.join(folder, 'profile.json'), 'utf8'));
	const music = JSON.parse(fs.readFileSync(path.join(project, 'static/data/music.json'), 'utf8'));
	const me = profile.personal;
	const site = me.website.replace(/\/$/, '');
	const kind = document.title ?? document.name;
	const title = `${me.name} - ${kind}`;
	const style = fs.readFileSync(path.join(here, 'documents/style.css'), 'utf8').replaceAll('FONTS', pathToFileURL(path.join(here, 'documents/fonts')).href).replace('FOOTER', title.replace(' - ', ' · ').replace(/['\\]/g, '\\$&'));
	const content = document.body({ music, profile, text, date, site, catalog: await websiteCode() });
	const html = (size) => `<!doctype html><html lang="en" style="--size: ${size}"><meta charset="utf-8"><title>${text(title)}</title><style>${style}${document.pages ? '@page { margin: 0.55in 0.7in 0.65in; }' : ''}${document.pages === 1 ? '.kind { display: none; } .resume h2 { margin-top: 9pt; padding-bottom: 2.5pt; } .resume .row { padding-top: 2pt; line-height: 1.36; } @page { margin-bottom: 0.5in; @bottom-left { content: none; } @bottom-right { content: none; } }' : ''}</style>
		<header><img src="${pathToFileURL(path.join(project, 'static/images/site/logo-200.webp')).href}" alt=""><div><h1>${text(me.name)}</h1><p>${text(me.roles)}</p></div>
		<div><a href="${site}">${site.replace(/^https?:\/\//, '')}</a><br><a href="mailto:${me.email}">${text(me.email)}</a><br>${text(me.phone)}<br>${text([me.city, me.state].filter(Boolean).join(', '))}</div></header>
		<p class="kind">${text(kind)}</p><main>${content}</main></html>`;

	const out = path.join(folder, 'Documents');
	const file = path.join(out, `${me.name} - ${document.name}.pdf`);
	const work = fs.mkdtempSync(path.join(os.tmpdir(), 'documents-'));
	try {
		const print = async (size) => {
			fs.writeFileSync(path.join(work, 'page.html'), html(size));
			await run(chrome, ['--headless', '--disable-gpu', '--no-first-run', `--user-data-dir=${path.join(work, 'chrome')}`, '--no-pdf-header-footer', `--print-to-pdf=${path.join(work, 'page.pdf')}`, pathToFileURL(path.join(work, 'page.html')).href], { timeout: 60000 });
			return fs.readFileSync(path.join(work, 'page.pdf'), 'latin1').match(/\/Type\s*\/Page\b/g).length;
		};
		// A document with a page limit gets as small as it has to be, but never too small to read.
		const most = document.pages ?? Infinity;
		if ((await print(1)) > most) {
			let [low, high] = [smallest, 100];
			if ((await print(low / 100)) > most) throw new Error(`"${document.name}" has too much for ${most === 1 ? 'one page' : `${most} pages`}. Choose fewer pieces, awards or festivals for it in the dashboard's Profile tab.`);
			while (high - low > 1) {
				const middle = Math.floor((low + high) / 2);
				if ((await print(middle / 100)) > most) high = middle;
				else low = middle;
			}
			await print(low / 100);
			if (process.env.DEBUG) console.log(`${document.name}: ${low}%`);
		}
		fs.mkdirSync(out, { recursive: true });
		fs.copyFileSync(path.join(work, 'page.pdf'), file);
	} finally {
		fs.rmSync(work, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
	}
	return file;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
	try {
		const wanted = process.argv.length > 2 ? process.argv.slice(2) : Object.keys(documents);
		await Promise.all(wanted.map(async (which) => console.log(`Made ${await makeDocument(which)}`)));
	} catch (error) {
		console.error(error.message);
		process.exit(1);
	}
}
