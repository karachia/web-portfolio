/**
 * The dashboard: edits music.json and makes flip books. It runs on this computer only, and isn't part of the website.
 * Start it with: npm run dashboard
 */
import { execFile, spawn } from 'child_process';
import crypto from 'crypto';
import fs from 'fs';
import http from 'http';
import os from 'os';
import path from 'path';
import { fileURLToPath } from 'url';
import { promisify } from 'util';
import { svelte, vitePreprocess } from '@sveltejs/vite-plugin-svelte';
import { build } from 'vite';
import { checkHomeData } from '../scripts/check-home-data.js';
import { addImage, makeAll, nameOf } from '../scripts/images.js';
import { defaults, preparePages, savePages, scoresFolder } from '../scripts/perusal-pages.js';
import { makeCalendar } from './calendar.js';
import { changeOpportunity, openPrivate, readOpportunities, readText } from './opportunities.js';

const run = promisify(execFile);
const here = path.dirname(fileURLToPath(import.meta.url));
const project = path.dirname(here);
process.chdir(project);
const port = Number(process.env.PORT) || 4400;
const sitePort = Number(process.env.SITE_PORT) || 5173;
const musicFile = path.join(project, 'static/data/music.json');
/** Where each score's PDF is, and how its pages were made. Git ignores it, because the repository is public. */
const scoresFile = path.join(here, 'scores.local.json');
/** Says where the private folder is, { "folder": "/Users/…" }, and how to reach Google Calendar. Git ignores it, too. */
const adminFile = path.join(here, 'admin.local.json');

const git = async (...args) => (await run('git', args, { cwd: project, maxBuffer: 5e7 })).stdout;
/** A mistake to show to the person, not a crash. */
class Problem extends Error {}

// ---------------------------------------------------------------- music.json

const hashOf = (text) => crypto.createHash('sha1').update(text).digest('hex');
const readMusic = () => {
	const text = fs.readFileSync(musicFile, 'utf8');
	return { music: JSON.parse(text), hash: hashOf(text) };
};
function write(file, text) {
	fs.writeFileSync(`${file}.new`, text);
	fs.renameSync(`${file}.new`, file);
}
/** Checks everything the way the website's build does, and only then replaces the file. */
function saveMusic(music) {
	try {
		checkHomeData(undefined, music);
	} catch (error) {
		throw new Problem(error.message);
	}
	const text = JSON.stringify(music, null, '\t') + '\n';
	write(musicFile, text);
	return hashOf(text);
}
function freshMusic(hash) {
	const now = readMusic();
	if (now.hash !== hash) throw new Problem('music.json was changed somewhere else since you opened it here. Reload the page to get the latest version. What you typed since your last save will be lost, so copy it first.');
	return now.music;
}

const musicAt = async (ref) => JSON.parse(await git('show', `${ref}:static/data/music.json`).catch(() => '[]'));
const readJson = (name) => JSON.parse(fs.readFileSync(path.join(project, 'static/data', name), 'utf8'));

/** The fields in which a piece lists others. */
const links = ['otherVersions', 'relatedPieces'];
function addLink(piece, list, id) {
	if (!piece[list]?.includes(id)) piece[list] = [id, ...(piece[list] ?? [])];
}
function dropLink(piece, list, id) {
	if (!piece[list]?.includes(id)) return;
	piece[list] = piece[list].filter((x) => x !== id);
	if (!piece[list].length) delete piece[list];
}

/** The places outside the piece itself that name it. */
function usesOf(id, music) {
	const home = readJson('home.json');
	const uses = [];
	// The other files can also name one of its proxies.
	const ids = [id, ...(music.find((p) => p.id === id)?.proxies ?? []).map((x) => x.id).filter(Boolean)];
	const named = (list) => list.some((x) => ids.includes(x));
	if (named(home.music.always) || named(home.music.random)) uses.push('the Music section of the home page (home.json)');
	if (named(home.recordings)) uses.push('the strings on the home page (home.json)');
	if (named([home.player])) uses.push('the player on the home page (home.json)');
	if (named([home.film.piece])) uses.push('the dance film on the home page (home.json)');
	if (named(readJson('explore.json').map((x) => x.piece))) uses.push('the Explore page (explore.json)');
	if (named(readJson('about.json').milestones.map((x) => x.piece))) uses.push('the milestones on the About page (about.json)');
	return { fixed: uses, pieces: music.filter((p) => links.some((list) => p[list]?.includes(id))).map((p) => p.id) };
}

function imageNames(section) {
	const folder = path.join(project, 'static/images', section);
	return fs.existsSync(folder) ? [...new Set(fs.readdirSync(folder).filter((f) => f.endsWith('.webp')).map((f) => f.replace(/-\d+\.webp$/, '')))].sort() : [];
}

async function state() {
	const { music, hash } = readMusic();
	const live = (await musicAt('origin/main')).map((p) => p.id);
	return {
		music,
		hash,
		live,
		help: readJson('music.template.json')[0]._help,
		template: Object.keys(readJson('music.template.json')[1]),
		images: { music: imageNames('music'), articles: imageNames('articles') },
		scores: readScores(),
		defaults,
		home: os.homedir()
	};
}

async function savePiece({ was, piece, hash, linked = {} }) {
	const music = freshMusic(hash);
	const index = was ? music.findIndex((p) => p.id === was) : -1;
	if (was && index < 0) throw new Problem(`"${was}" isn't in music.json anymore. Reload the page.`);
	if (music.some((p, i) => p.id === piece.id && i !== index)) throw new Problem(`Another piece already has the web address "${piece.id}".`);
	const notes = [];
	if (was && was !== piece.id) {
		if ((await musicAt('origin/main')).some((p) => p.id === was)) throw new Problem("This piece is already on the website, so its web address can't change: links to it would break.");
		for (const p of music) for (const list of links) if (p[list]) p[list] = p[list].map((id) => (id === was ? piece.id : id));
		const scores = readScores();
		if (scores.pieces[was]) {
			scores.pieces[piece.id] = scores.pieces[was];
			delete scores.pieces[was];
			writeScores(scores);
		}
	}
	if (index < 0) music.unshift(piece);
	else music[index] = piece;
	if (piece.heroOnRecordingsPage)
		for (const p of music)
			if (p !== piece && p.heroOnRecordingsPage) {
				delete p.heroOnRecordingsPage;
				notes.push(`${p.title} no longer has the large spot on the Recordings page.`);
			}
	// A piece that was added or taken out here gets the same change on its side.
	for (const list of links)
		for (const other of music) {
			if (other === piece) continue;
			if (linked[list]?.added.includes(other.id)) addLink(other, list, piece.id);
			if (linked[list]?.removed.includes(other.id)) dropLink(other, list, piece.id);
		}
	const next = saveMusic(music);
	// Also catches originals that were put in their folder by hand.
	const made = (await makeAll()).flatMap((r) => r.made).length;
	if (made) notes.push(`${made} web versions of pictures made.`);
	return { hash: next, music, notes, images: { music: imageNames('music'), articles: imageNames('articles') } };
}

function removePiece({ id, hash }) {
	const music = freshMusic(hash);
	const { fixed } = usesOf(id, music);
	if (fixed.length) throw new Problem(`This piece is still used in ${fixed.join(', and in ')}. Take it out there first.`);
	const rest = music.filter((p) => p.id !== id);
	for (const p of rest) for (const list of links) dropLink(p, list, id);
	return { hash: saveMusic(rest), music: rest };
}

/** Keeps a picture as an original and makes its web versions. A picture it replaces is moved to the "discard" folder. */
async function saveImage(section, name, filename, body) {
	if (!['music', 'articles'].includes(section)) throw new Problem('Pictures can only be added to pieces and their articles here.');
	name = nameOf(`${name}.x`);
	if (!name || !/^[\w-]+$/.test(name)) throw new Problem('A picture needs a name of letters, numbers and dashes.');
	const folder = path.join(project, 'static/assets/originals', section);
	const work = fs.mkdtempSync(path.join(os.tmpdir(), 'dashboard-'));
	try {
		const file = path.join(work, `new${path.extname(filename).toLowerCase()}`);
		fs.writeFileSync(file, body);
		const earlier = fs.existsSync(folder) ? fs.readdirSync(folder).filter((f) => nameOf(f) === name) : [];
		for (const f of earlier) {
			fs.mkdirSync(path.join(project, 'discard'), { recursive: true });
			fs.copyFileSync(path.join(folder, f), path.join(project, 'discard', `${Date.now()}-${f}`));
		}
		const { small } = await addImage(file, section, name);
		return { name, small };
	} catch (error) {
		throw new Problem(`This picture could not be used: ${error.message}`);
	} finally {
		fs.rmSync(work, { recursive: true, force: true });
	}
}

// ---------------------------------------------------------------- the profile, in the private folder

const privateFolder = () => (fs.existsSync(adminFile) ? JSON.parse(fs.readFileSync(adminFile, 'utf8')).folder : '');
function readProfile() {
	const folder = privateFolder();
	const file = folder && path.join(folder, 'profile.json');
	if (!file || !fs.existsSync(file)) return { folder, file };
	const text = fs.readFileSync(file, 'utf8');
	return { folder, file, profile: JSON.parse(text), hash: hashOf(text) };
}
function saveProfile({ profile, hash }) {
	const now = readProfile();
	if (!now.profile) throw new Problem('The profile is gone from the private folder.');
	if (now.hash !== hash) throw new Problem('profile.json was changed somewhere else since you opened it here. Copy what you typed, and reload the page.');
	if (!profile?.personal) throw new Problem('The profile is empty, so it was not saved.');
	const text = JSON.stringify(profile, null, '\t') + '\n';
	write(now.file, text);
	return { hash: hashOf(text) };
}

// ---------------------------------------------------------------- flip books

const readScores = () => ({ folder: '', pieces: {}, ...(fs.existsSync(scoresFile) ? JSON.parse(fs.readFileSync(scoresFile, 'utf8')) : {}) });
const writeScores = (scores) => write(scoresFile, JSON.stringify(scores, null, '\t') + '\n');
const perusalHost = () => fs.readFileSync(path.join(project, 'src/lib/catalog.ts'), 'utf8').match(/perusalHost = '([^']*)'/)?.[1];

/** The pages made last, waiting to be looked through and saved. */
let prepared = null;
const forget = () => (prepared?.discard(), (prepared = null));

async function prepare({ id, pdf, remove, removePages, keepFirst, watermark, darkness, note }) {
	const made = await preparePages({ pdf, remove, removePages, keepFirst, watermark, darkness, note }).catch((error) => {
		throw new Problem(error.message);
	});
	forget();
	prepared = { ...made, id, key: crypto.randomUUID(), pdf, options: { keepFirst, watermark, darkness, note } };
	return { key: prepared.key, count: made.count, bytes: made.bytes, removed: made.removed, note: made.note };
}

function saveFlipBook({ key, out, hash }) {
	if (!prepared || prepared.key !== key) throw new Problem('These pages are gone. Make them again.');
	const { id, pdf, count, removed, options } = prepared;
	const music = freshMusic(hash);
	const piece = music.find((p) => p.id === id);
	if (!piece) throw new Problem(`"${id}" isn't in music.json anymore.`);
	let root;
	try {
		root = scoresFolder(pdf, out);
	} catch (error) {
		throw new Problem(error.message);
	}
	const folder = savePages(prepared, root, id);
	piece.score = { ...piece.score, perusalPages: count };
	const next = saveMusic(music);
	const scores = readScores();
	scores.folder = root;
	scores.pieces[id] = { pdf, pages: count, removed, options, made: new Date().toISOString() };
	writeScores(scores);
	forget();
	return { hash: next, music, scores, folder, missing: missingFrom(root, music) };
}
/** Each upload replaces everything on Cloudflare, so every score that is turned on has to be in the folder. */
const missingFrom = (root, music) => music.filter((p) => p.score?.perusalPages && !fs.existsSync(path.join(root, p.id, '1.webp'))).map((p) => p.id);

/** Compares the pages online with the ones in the folder. */
async function online(id) {
	const pages = readMusic().music.find((p) => p.id === id)?.score?.perusalPages;
	if (!pages) return { status: 'off' };
	const { folder } = readScores();
	const numbers = Array.from({ length: pages }, (_, i) => i + 1);
	let status = 'same';
	while (numbers.length && status === 'same') {
		await Promise.all(
			numbers.splice(0, 8).map(async (n) => {
				const answer = await fetch(`${perusalHost()}/${id}/${n}.webp`, { cache: 'no-store', signal: AbortSignal.timeout(15000) }).catch(() => null);
				const there = answer?.ok ? Buffer.from(await answer.arrayBuffer()) : null;
				const file = folder && path.join(folder, id, `${n}.webp`);
				if (!answer) status = 'unknown';
				else if (!there) status = 'missing';
				else if (status !== 'same') return;
				else if (!file || !fs.existsSync(file)) status = 'alone';
				else if (!there.equals(fs.readFileSync(file))) status = 'older';
			})
		);
	}
	return { status };
}

/** The Mac's own window for choosing a file or folder. A web page isn't told where a file is, so the browser's can't be used. */
async function choose(kind) {
	const what = kind === 'folder' ? 'choose folder with prompt "Where should the pages go?"' : 'choose file with prompt "Choose the score" of type {"com.adobe.pdf"}';
	try {
		return { path: (await run('osascript', ['-e', 'activate', '-e', `POSIX path of (${what})`])).stdout.trim().replace(/(.)\/$/, '$1') };
	} catch {
		return { path: '' }; // cancelled
	}
}

// ---------------------------------------------------------------- git

const content = ['static/data', 'static/images', 'static/sitemap.xml'];
const isContent = (file) => content.some((c) => file === c || file.startsWith(`${c}/`));

async function changes() {
	const entries = (await git('status', '--porcelain', '-z', '--untracked-files=all', '--no-renames')).split('\0').filter(Boolean).map((l) => l.slice(3));
	const before = await musicAt('HEAD');
	const { music } = readMusic();
	const pieces = [];
	for (const p of music) {
		const old = before.find((x) => x.id === p.id);
		if (!old) pieces.push({ id: p.id, title: p.title, for: p.for ?? p.format, kind: 'added' });
		else {
			const fields = [...new Set([...Object.keys(old), ...Object.keys(p)])].filter((k) => JSON.stringify(old[k]) !== JSON.stringify(p[k]));
			if (fields.length) pieces.push({ id: p.id, title: p.title, for: p.for ?? p.format, kind: 'changed', fields });
		}
	}
	for (const p of before) if (!music.some((x) => x.id === p.id)) pieces.push({ id: p.id, title: p.title, for: p.for ?? p.format, kind: 'removed' });
	const log = await git('log', '--format=%h%x09%s', 'origin/main..HEAD').catch(() => '');
	const remote = (await git('remote', 'get-url', 'origin').catch(() => '')).trim().match(/github\.com[:/](.+?)(?:\.git)?$/)?.[1];
	return {
		pieces,
		files: entries.filter(isContent),
		others: entries.filter((f) => !isContent(f)),
		commits: log.split('\n').filter(Boolean).map((l) => ({ id: l.split('\t')[0], text: l.split('\t').slice(1).join('\t') })),
		branch: (await git('branch', '--show-current')).trim(),
		progress: remote ? `https://github.com/${remote}/actions` : ''
	};
}

async function commit({ message }) {
	if (!message?.trim()) throw new Problem('Write a few words about what changed.');
	try {
		checkHomeData();
	} catch (error) {
		throw new Problem(error.message);
	}
	await run(process.execPath, ['scripts/generate-sitemap.js'], { cwd: project });
	await git('add', '-A', '--', ...content);
	if (!(await git('diff', '--cached', '--name-only', '--', ...content)).trim()) throw new Problem('There is nothing new to commit.');
	// Only these folders, so nothing else that happens to be changed comes along.
	await git('commit', '-m', message.trim(), '--', ...content);
	return changes();
}

async function publish() {
	const { branch, commits } = await changes();
	if (branch !== 'main') throw new Problem(`The project is on the branch "${branch}". Publishing works from "main".`);
	if (!commits.length) throw new Problem('Everything is already published.');
	await git('fetch', 'origin').catch(() => {
		throw new Problem('GitHub could not be reached. Check your connection.');
	});
	if (+(await git('rev-list', '--count', 'HEAD..origin/main'))) throw new Problem('GitHub has newer changes that are not on this computer. Get them first with: git pull --rebase');
	try {
		await git('push', 'origin', 'main');
	} catch (error) {
		throw new Problem(`GitHub did not accept it: ${error.stderr || error.message}`);
	}
	return changes();
}

// ---------------------------------------------------------------- the website, for looking at a piece

let site = null;
const siteAnswers = () => fetch(`http://localhost:${sitePort}/`, { signal: AbortSignal.timeout(2000) }).then((r) => r.ok, () => false);
async function openSite() {
	if (!(await siteAnswers())) {
		site ??= spawn(process.execPath, ['node_modules/vite/bin/vite.js', 'dev', '--port', String(sitePort), '--strictPort'], { cwd: project, stdio: 'ignore' }).on('exit', () => (site = null));
		for (let i = 0; i < 60 && !(await siteAnswers()); i++) await new Promise((r) => setTimeout(r, 250));
	}
	if (!(await siteAnswers())) throw new Problem('The local website did not start. Try "npm run dev" in Terminal to see why.');
	return { url: `http://localhost:${sitePort}` };
}

const calendar = makeCalendar({ settingsFile: adminFile, scriptFile: path.join(project, 'scripts/OpportunitiesCalendar.js'), write, Problem, getList: () => readOpportunities(privateFolder()).list ?? [] });

// ---------------------------------------------------------------- server

const posts = {
	save: savePiece,
	remove: removePiece,
	'save-profile': saveProfile,
	'change-opportunity': (change) => changeOpportunity(privateFolder(), change, write, Problem),
	'connect-calendar': calendar.connect,
	'update-calendar': calendar.update,
	'disconnect-calendar': calendar.disconnect,
	'open-private': ({ path: name }) => openPrivate(privateFolder(), name, Problem),
	prepare,
	'save-flip-book': saveFlipBook,
	choose: ({ kind }) => choose(kind),
	'open-folder': async () => {
		const { folder } = readScores();
		if (!folder || !fs.existsSync(folder)) throw new Problem('There is no folder with pages yet.');
		await run('open', [folder]);
		return {};
	},
	commit,
	publish,
	site: openSite
};
const gets = {
	state,
	changes,
	profile: () => {
		const { folder, profile, hash } = readProfile();
		return { folder: folder.replace(os.homedir(), '~').replace('~/Library/Mobile Documents/com~apple~CloudDocs', 'iCloud Drive'), profile, hash };
	},
	opportunities: () => readOpportunities(privateFolder()),
	'calendar-script': calendar.script,
	'private-text': (q) => readText(privateFolder(), q.get('path')),
	uses: (q) => usesOf(q.get('id'), readMusic().music),
	online: (q) => online(q.get('id'))
};

async function read(request) {
	const parts = [];
	let size = 0;
	for await (const part of request) {
		size += part.length;
		if (size > 200e6) throw new Problem('This file is too large.');
		parts.push(part);
	}
	return Buffer.concat(parts);
}

const server = http.createServer();
// The page is put together once, at the start.
const pageFolder = path.join(project, 'node_modules/.dashboard', String(port));
await build({
	configFile: false,
	root: here,
	publicDir: false,
	logLevel: 'error',
	plugins: [svelte({ configFile: false, preprocess: vitePreprocess() })],
	resolve: { alias: { $lib: path.join(project, 'src/lib') } },
	esbuild: { tsconfigRaw: '{}' },
	build: { outDir: pageFolder, emptyOutDir: true, chunkSizeWarningLimit: 5000 }
});
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.webp': 'image/webp' };
/** The page itself, and the website's fonts and pictures. Nothing else on the computer can be asked for. */
function sendFile(pathname, response) {
	const name = pathname === '/' ? 'index.html' : pathname.slice(1);
	const root = /^(fonts|images)\//.test(name) ? path.join(project, 'static') : pageFolder;
	const file = path.join(root, name);
	const type = types[path.extname(file)];
	if (!/^[\w./-]+$/.test(name) || !file.startsWith(root + path.sep) || !type || !fs.existsSync(file)) return response.writeHead(404).end();
	response.writeHead(200, { 'content-type': type, 'cache-control': 'no-cache' });
	fs.createReadStream(file).pipe(response);
}

const allowed = [`localhost:${port}`, `127.0.0.1:${port}`];
server.on('request', async (request, response) => {
	const url = new URL(request.url, `http://localhost:${port}`);
	// Other websites open in the browser must not be able to reach this.
	if (!allowed.includes(request.headers.host)) return response.writeHead(403).end();
	if (!url.pathname.startsWith('/api/')) return sendFile(url.pathname, response);
	const send = (status, body) => response.writeHead(status, { 'content-type': 'application/json', 'cache-control': 'no-store' }).end(JSON.stringify(body));
	const name = url.pathname.slice(5);
	try {
		if (request.method === 'GET') {
			const page = name.match(/^page\/([\w-]+)\/(\d+)$/);
			if (page) {
				if (prepared?.key !== page[1]) return response.writeHead(404).end();
				response.writeHead(200, { 'content-type': 'image/webp', 'cache-control': 'no-store' });
				return fs.createReadStream(path.join(prepared.folder, `${page[2]}.webp`)).on('error', () => response.end()).pipe(response);
			}
			if (!Object.hasOwn(gets, name)) return send(404, {});
			return send(200, await gets[name](url.searchParams));
		}
		if (request.method !== 'POST' || request.headers['x-dashboard'] !== '1') return send(403, {});
		const body = await read(request);
		if (name === 'image') return send(200, await saveImage(url.searchParams.get('section'), url.searchParams.get('name'), url.searchParams.get('file'), body));
		if (!Object.hasOwn(posts, name)) return send(404, {});
		return send(200, await posts[name](body.length ? JSON.parse(body) : {}));
	} catch (error) {
		if (!(error instanceof Problem)) console.error(error);
		send(error instanceof Problem ? 400 : 500, { error: error.message });
	}
});
server.on('error', (error) => {
	if (error.code !== 'EADDRINUSE') throw error;
	console.log(`The dashboard is already running: http://localhost:${port}`);
	if (!process.env.NO_OPEN) spawn('open', [`http://localhost:${port}`], { detached: true, stdio: 'ignore' }).unref();
	process.exit();
});
server.listen(port, '127.0.0.1', () => {
	console.log(`\nThe dashboard is at http://localhost:${port}\nTo close it, press Control-C here.\n`);
	if (!process.env.NO_OPEN) execFile('open', [`http://localhost:${port}`]);
});
function close() {
	forget();
	site?.kill();
	process.exit();
}
process.on('SIGINT', close);
process.on('SIGTERM', close);
process.on('SIGHUP', close);
