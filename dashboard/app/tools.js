/** Asks the dashboard's server. Throws an Error with a message that can be shown. */
export async function api(name, body) {
	let answer;
	try {
		answer = await fetch(`/api/${name}`, body === undefined ? {} : { method: 'POST', headers: { 'x-dashboard': '1' }, body: body instanceof Blob ? body : JSON.stringify(body) });
	} catch {
		throw new Error('The dashboard is not running anymore. Start it again in Terminal with: npm run dashboard');
	}
	const result = await answer.json().catch(() => ({}));
	if (!answer.ok) throw new Error(result.error || 'Something went wrong.');
	return result;
}

export const copy = (value) => (value === undefined ? undefined : JSON.parse(JSON.stringify(value)));
export const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
export const isObject = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
export const isEmpty = (v) => v === undefined || v === null || v === '' || v === false || (Array.isArray(v) && !v.length) || (isObject(v) && Object.values(v).every(isEmpty));

/** 8.5 -> "8:30" */
export function showTime(n) {
	if (typeof n !== 'number') return '';
	const seconds = Math.round(n * 60);
	return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
}
/** "8:30", "8'30" or "8.5" -> 8.5. NaN when it isn't a length. */
export function readTime(text) {
	text = text.trim();
	const parts = text.match(/^(\d+)\s*[:'′’]\s*(\d{1,2})?\s*["″”]?$/);
	if (parts) return +(parts[2] ?? 0) < 60 ? Math.round((+parts[1] + +(parts[2] ?? 0) / 60) * 1e4) / 1e4 : NaN;
	return /^\d+(\.\d+)?$/.test(text) ? +text : NaN;
}

/** "Café Suite" + "String Quartet" -> "cafeSuiteForStringQuartet" */
export function suggestId(piece) {
	const words = [piece.title?.replace(/\([^)]*\)/g, ''), piece.for && `for ${piece.for}`]
		.filter(Boolean).join(' ').normalize('NFD').replace(/[\u0300-\u036f'’]/g, '').split(/[^A-Za-z0-9]+/).filter(Boolean);
	return words.map((w, i) => (i ? w[0].toUpperCase() + w.slice(1) : w[0].toLowerCase() + w.slice(1))).join('');
}
export const pictureName = (file) => file.replace(/\.[^.]+$/, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

/** The link inside pasted embed code, or a normal link turned into the one a player needs. */
export function embedLink(text, site) {
	const code = text.match(/<iframe[^>]*\ssrc=["']([^"']+)["']/i);
	let url = (code ? code[1] : text).trim().replace(/&amp;/g, '&');
	if (site === 'youtube') {
		const id = url.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|live\/))([\w-]{6,})/)?.[1];
		if (id) url = `https://www.youtube.com/embed/${id}`;
	}
	if (site === 'spotify') url = url.replace(/open\.spotify\.com\/(?:intl-\w+\/)?(?!embed)(track|album|playlist|artist)\//, 'open.spotify.com/embed/$1/');
	return url;
}

const blockTags = /^(P|DIV|H[1-6]|UL|OL|LI|BLOCKQUOTE|SECTION|ARTICLE|TABLE|TR|TD|PRE)$/;
const escape = (t) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
/**
 * Styled text with only what the website supports: paragraphs, headings, lists, bold, italic, underline, links,
 * alignment and right-to-left. Also cleans up what Word or Google Docs put on the clipboard.
 * "inline" is for short texts: no paragraph tags, and every new line is simply the next line.
 */
export function clean(html, { inline = false, heading = false } = {}) {
	const blocks = [];
	let now = null;
	const end = () => {
		if (now) {
			const text = now.html.replace(/<\/(b|i|u)>(\s*)<\1>/g, '$2').replace(/<\/a>(<a [^>]*>)/g, (all, a, at, whole) => (whole.lastIndexOf(a, at) >= 0 ? '' : all)).replace(/^(\s|<br>)+|(\s|<br>)+$/g, '').replace(/\s*<br>\s*/g, '<br>');
			if (text.replace(/<[^>]*>/g, '').trim()) blocks.push({ ...now, html: text });
		}
		now = null;
	};
	const walk = (node, at) => {
		if (node.nodeType === 3) {
			const text = node.data.replace(/[ \t\r\n\u00a0]+/g, ' ');
			if (!text || (!now && !text.trim())) return;
			now ??= { ...at, html: '' };
			let out = escape(text);
			if (at.u) out = `<u>${out}</u>`;
			if (at.i) out = `<i>${out}</i>`;
			if (at.b && at.tag !== 'h2') out = `<b>${out}</b>`;
			if (at.href) out = `<a href="${escape(at.href).replace(/"/g, '&quot;')}" target="_blank" rel="noopener">${out}</a>`;
			now.html += out;
			if (text.trim()) now.broke = false;
			return;
		}
		if (node.nodeType !== 1 || /^(STYLE|SCRIPT|META|TITLE)$/.test(node.tagName)) return;
		if (node.tagName === 'BR') {
			if (now?.broke) end();
			else if (now) (now.html += '<br>'), (now.broke = true);
			return;
		}
		const tag = node.tagName;
		const style = node.style;
		const next = { ...at };
		if (/^(B|STRONG)$/.test(tag)) next.b = true;
		if (/^(I|EM|CITE)$/.test(tag)) next.i = true;
		if (tag === 'U') next.u = true;
		if (style.fontWeight) next.b = style.fontWeight === 'bold' || +style.fontWeight >= 600;
		if (style.fontStyle) next.i = style.fontStyle === 'italic';
		if (tag === 'A' && /^(https?:|mailto:|\/)/.test(node.getAttribute('href') ?? '')) next.href = node.getAttribute('href');
		const block = blockTags.test(tag);
		if (block) {
			end();
			if (node.getAttribute('dir')) next.dir = node.getAttribute('dir') === 'rtl' ? 'rtl' : '';
			const align = style.textAlign || node.getAttribute('align');
			if (align) next.align = align;
			if (/^H/.test(tag)) heading ? (next.tag = 'h2') : (next.b = true);
			if (/^(UL|OL)$/.test(tag) && !at.list) (next.tag = tag.toLowerCase()), (next.list = node);
		}
		for (const child of node.childNodes) walk(child, next);
		if (block) end();
	};
	walk(new DOMParser().parseFromString(html, 'text/html').body, { tag: 'p', align: '', dir: '' });
	end();
	if (inline) return blocks.map((b) => b.html).join('<br>');
	let out = '';
	blocks.forEach((b, i) => {
		const side = b.align.replace('start', b.dir ? 'right' : 'left').replace('end', b.dir ? 'left' : 'right');
		const look = `${b.dir ? ' dir="rtl"' : ''}${side && side !== (b.dir ? 'right' : 'left') ? ` style="text-align: ${side};"` : ''}`;
		if (!b.list) return (out += `<${b.tag}${look}>${b.html}</${b.tag}>`);
		if (blocks[i - 1]?.list !== b.list) out += `<${b.tag}>`;
		out += `<li${look}>${b.html}</li>`;
		if (blocks[i + 1]?.list !== b.list) out += `</${b.tag}>`;
	});
	return out;
}
/** Older notes are plain text, where a blank line starts a paragraph. */
export const fromStored = (text = '', options = {}) => clean(options.heading ? text : text.replace(/\r/g, '').replace(/\n[ \t]*(?=\n)/g, '<br>').replace(/\n/g, '<br>'), options);
