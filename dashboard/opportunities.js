/**
 * The Opportunities tab: reads opportunities.json in the private folder, and the files each application has there.
 * Only an entry's status and its ticks can be changed from the page.
 */
import { execFile } from 'child_process';
import fs from 'fs';
import path from 'path';
import { promisify } from 'util';

const run = promisify(execFile);
export const statuses = ['new', 'planning', 'applied', 'semi-finalist', 'finalist', 'honorable mention', 'accepted', 'won', 'rejected', 'skipped'];
const readable = ['.md', '.txt'];
/** What may be opened from the page. Programs aren't on this list on purpose. */
const openable = [...readable, '.pdf', '.pages', '.numbers', '.docx', '.xlsx', '.csv', '.png', '.jpg', '.jpeg', '.mp3', '.wav', '.m4a', '.mp4', '.mov', '.dorico'];
/** The parts of the private folder that this tab may show. */
const parts = ['Opportunities', 'Proposals', 'submissions'];

/** The full path of something in those parts. Undefined when it's anywhere else, also through a link. */
function inside(folder, name) {
	if (typeof name !== 'string' || !name) return;
	const file = path.resolve(folder, name);
	if (!fs.existsSync(file)) return;
	const real = fs.realpathSync(file);
	return parts.some((p) => fs.existsSync(path.join(folder, p)) && real.startsWith(fs.realpathSync(path.join(folder, p)) + path.sep)) ? real : undefined;
}

function filesIn(folder, name) {
	const root = inside(folder, name);
	if (!root || !fs.statSync(root).isDirectory()) return [];
	return fs
		.readdirSync(root, { withFileTypes: true })
		.filter((f) => !/^[.~]/.test(f.name))
		.map((f) => {
			const type = path.extname(f.name).toLowerCase();
			return { name: f.name, path: path.join(name, f.name), read: f.isFile() && readable.includes(type), open: f.isDirectory() || openable.includes(type) };
		})
		.sort((a, b) => b.read - a.read || a.name.localeCompare(b.name, undefined, { numeric: true }));
}

export function readOpportunities(folder) {
	const file = folder && path.join(folder, 'opportunities.json');
	if (!file || !fs.existsSync(file)) return { list: null };
	const proposal = (name) => ({ name, path: path.join('Proposals', `${name}.md`), read: !!inside(folder, path.join('Proposals', `${name}.md`)) });
	const list = JSON.parse(fs.readFileSync(file, 'utf8')).filter((x) => x.added);
	return { statuses, list: list.map((x) => ({ ...x, proposals: (x.proposals ?? []).map(proposal), files: x.folder ? filesIn(folder, x.folder) : [] })) };
}

/** Changes one thing in the latest version of the file, so nothing that was changed elsewhere gets lost. */
export function changeOpportunity(folder, { id, status, tick }, write, Problem) {
	const file = path.join(folder, 'opportunities.json');
	const list = JSON.parse(fs.readFileSync(file, 'utf8'));
	const entry = list.find((x) => x.id === id);
	if (!entry) throw new Problem("This opportunity isn't in the list anymore. Reload the page.");
	if (status !== undefined) {
		if (!statuses.includes(status)) throw new Problem(`"${status}" isn't a status.`);
		entry.status = status;
	}
	if (tick) {
		const item = ['requirements', 'dates'].includes(tick.list) && entry[tick.list]?.find((x) => x.text === tick.text && 'done' in x);
		if (!item) throw new Problem('This was changed somewhere else. Reload the page.');
		item.done = !!tick.done;
	}
	write(file, JSON.stringify(list, null, '\t') + '\n');
	return readOpportunities(folder);
}

export function readText(folder, name) {
	const file = folder && inside(folder, name);
	return { text: file && readable.includes(path.extname(file).toLowerCase()) ? fs.readFileSync(file, 'utf8') : null };
}

/** Opens a file in its own app, or a folder in Finder. */
export async function openPrivate(folder, name, Problem) {
	const file = folder && inside(folder, name);
	if (!file) throw new Problem('This file is gone. Reload the page.');
	if (fs.statSync(file).isDirectory()) await run('open', ['-a', 'Finder', file]);
	else if (openable.includes(path.extname(file).toLowerCase())) await run('open', [file]);
	else throw new Problem("This kind of file can't be opened from here.");
	return {};
}
