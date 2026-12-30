/** Words, dates and plain text for the Opportunities tab. */

/** What each stored status is called on the page. */
export const statusNames = { new: 'Looking at', planning: 'Will apply', applied: 'Applied', 'semi-finalist': 'Semi-finalist', finalist: 'Finalist', 'honorable mention': 'Honorable mention', accepted: 'Accepted', won: 'Won', rejected: 'Not chosen', skipped: 'Skipped' };
export const eligibleNames = { yes: 'Eligible', check: 'Check eligibility', no: 'Not eligible' };
export const ruleNames = { fees: 'Fees', anonymous: 'Anonymous', maxSubmissions: 'Applications allowed', piecesPerSubmission: 'Pieces to send', age: 'Age', residence: 'Residence', work: 'The work', categories: 'Categories', instruments: 'Instruments', materials: 'Materials' };
/** Still to be sent. */
export const isOpen = (x) => x.status === 'new' || x.status === 'planning';
/** Nothing will happen with it anymore. */
export const isOver = (x) => x.status === 'skipped' || x.status === 'rejected';
export const capital = (t) => t.charAt(0).toUpperCase() + t.slice(1);

const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
export const today = () => {
	const d = new Date();
	return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
/** "2027-01-07" -> "Jan 7", or "January 7, 2027" when long. "2027-05" -> "May 2027". */
export function showDate(date, { long = false } = {}) {
	const [y, m, d] = date.split('-').map(Number);
	const month = long ? months[m - 1] : months[m - 1].slice(0, 3);
	if (!d) return `${month} ${y}`;
	return `${month} ${d}${long ? `, ${y}` : ''}`;
}
export const weekday = (date) => (date.length > 7 ? new Date(`${date}T12:00`).toLocaleDateString('en-US', { weekday: 'long' }) : '');
/** Whole days from today. A month counts from its first day, and is only over when the month is. */
export function daysUntil(date, now) {
	if (date.length === 7) {
		if (date === now.slice(0, 7)) return 0;
		date += '-01';
	}
	return Math.round((Date.parse(date) - Date.parse(now)) / 864e5);
}
export function inWords(days) {
	if (days < 0) return days === -1 ? 'Yesterday' : `${-days} days ago`;
	return days === 0 ? 'Today' : days === 1 ? 'Tomorrow' : `${days} days`;
}

const priced = (words) => words.replace(/^none\b/i, 'Free');
/** The fee to apply. "None" is free, and nothing means that the call doesn't say. */
export const feeOf = (x) => (x.rules.fees ? priced(x.rules.fees) : 'Not stated');
/** The same after a deadline: "Free to apply", "$20 for each work", "Fee not stated". */
export const feeInLine = (x) => (!x.rules.fees ? 'Fee not stated' : /^none$/i.test(x.rules.fees) ? 'Free to apply' : `Fee: ${priced(x.rules.fees)}`);
/** What taking part costs. Empty for calls where nobody goes anywhere, such as grants. */
export const tuitionOf = (x) => (x.rules.tuition ? priced(x.rules.tuition) : ['festival', 'residency', 'workshop', 'conference'].includes(x.type) ? 'Not stated' : '');

/** The deadline, or the day it was due last time. */
export const due = (x) => x.deadline || x.expected || '';
export const left = (x) => (x.requirements ?? []).filter((r) => !r.done).length;

/** Everything with a date that still matters, soonest first. */
export function agenda(list, now) {
	const all = [];
	for (const entry of list) {
		if (isOver(entry)) continue;
		if (isOpen(entry) && due(entry)) all.push({ entry, date: due(entry), kind: 'deadline', text: entry.deadline ? 'Due' : 'Probably due, going by last year', time: entry.deadline ? entry.time : '' });
		for (const d of entry.dates ?? []) if (!d.done) all.push({ entry, ...d });
	}
	return all.filter((d) => daysUntil(d.date, now) >= 0 || d.kind === 'todo' || d.kind === 'deadline').sort((a, b) => a.date.localeCompare(b.date));
}

const escape = (t) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const inline = (t) =>
	escape(t)
		.replace(/`([^`]+)`/g, '<code>$1</code>')
		.replace(/\[([^\]]+)\]\((?:&lt;)?(.+?)(?:&gt;)?\)(?=[^)]|$)/g, (all, text, link) => (/^https?:\/\//.test(link) ? `<a href="${link}" target="_blank" rel="noopener">${text}</a>` : text))
		.replace(/\*\*(.+?)\*\*/g, '<b>$1</b>')
		.replace(/(^|[^\w*])\*(?!\s)(.+?)\*(?!\w)/g, '$1<i>$2</i>');
/** Markdown as HTML: headings, lists, check boxes, tables and quotes. Anything else in it is shown as text. */
export function markdown(text) {
	const lines = text.replace(/\r/g, '').split('\n');
	const list = /^(\s*)(?:[-*]|\d+\.)\s+(.*)$/;
	const special = /^(#{1,6}\s|>|\||---+$)/;
	let out = '';
	for (let i = 0; i < lines.length; ) {
		const line = lines[i];
		const heading = line.match(/^(#{1,6})\s+(.*)$/);
		if (!line.trim() || /^---+$/.test(line)) i++;
		else if (heading) (out += `<h${Math.min(heading[1].length + 2, 6)}>${inline(heading[2])}</h${Math.min(heading[1].length + 2, 6)}>`), i++;
		else if (line.startsWith('>')) {
			const quote = [];
			while (lines[i]?.startsWith('>')) quote.push(lines[i++].replace(/^>\s?/, ''));
			out += `<blockquote>${markdown(quote.join('\n'))}</blockquote>`;
		} else if (line.startsWith('|')) {
			const rows = [];
			while (lines[i]?.startsWith('|')) rows.push(lines[i++].replace(/^\||\|\s*$/g, '').split('|').map((c) => c.trim()));
			out += `<div class="table"><table>${rows.filter((r) => !r.every((c) => /^:?-+:?$/.test(c))).map((r) => `<tr>${r.map((c) => `<td>${inline(c)}</td>`).join('')}</tr>`).join('')}</table></div>`;
		} else if (list.test(line)) {
			const tag = /^\s*\d/.test(line) ? 'ol' : 'ul';
			out += `<${tag}${tag === 'ol' ? ` start="${parseInt(line)}"` : ''}>`;
			for (let m; (m = lines[i]?.match(list)); i++) {
				const box = m[2].match(/^\[([ x])\]\s+(.*)$/i);
				out += `<li${m[1] ? ' class="in"' : ''}>${box ? `${box[1] === ' ' ? '☐' : '☑'} ${inline(box[2])}` : inline(m[2])}</li>`;
			}
			out += `</${tag}>`;
		} else {
			const words = [];
			do words.push(inline(lines[i++]));
			while (lines[i]?.trim() && !special.test(lines[i]) && !list.test(lines[i]));
			out += `<p>${words.join('<br>')}</p>`;
		}
	}
	return out;
}
