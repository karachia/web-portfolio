import { splitTitle, year } from '$lib/homeData';

const list = (value: any): any[] => (Array.isArray(value) ? value.filter(Boolean) : []);

export const hasScore = (piece: any) => list(piece.score?.scoreOptions).length > 0;

/** Where the pages of perusal scores are kept, outside this public repository (see scripts/README.md).
 * A piece without `perusalPages` keeps its PDF link. */
export const perusalHost = 'https://sk-perusal.sinakarachiani.workers.dev';

export const cost = (price: number) => (price ? `$${Number.isInteger(price) ? price : price.toFixed(2)}` : 'Free');
/** Payhip checkout, or the contact form for a score that isn't sold there. A variant is named the way Payhip's own buttons do it. */
export const scoreLink = (piece: any, { productId: id, variantId }: any) =>
	id ? `https://payhip.com/buy?link=${id}${variantId ? `&variant_combination[${id}]=${variantId}` : ''}` : `/contact?type=scorePurchase&piece=${piece.id}`;

/** How a score can be looked through: the flip book, or else the first preview link. */
export function scorePreview(piece: any): { book?: boolean; link?: string } | null {
	if (perusalHost && piece?.score?.perusalPages) return { book: true };
	const link = list(piece?.score?.scoreOptions).find((s: any) => s.preview)?.preview;
	return link ? { link } : null;
}

export const forces = (piece: any): string =>
	piece.format || piece.for || piece.detailed_instrumentation || piece.subcategory;
/** The line under a title: "for String Quartet", or the "format" of something else, such as "Dance film". */
export const written = (piece: any): string => piece.format || `for ${forces(piece)}`;

export function years(piece: any) {
	const latest = year(piece);
	return piece.origional_date ? `${piece.origional_date.slice(0, 4)} / rev. ${latest}` : latest;
}

const minutes = (n: number) => {
	const seconds = Math.round((n % 1) * 60);
	return `${Math.floor(n)}′${seconds ? `${String(seconds).padStart(2, '0')}″` : ''}`;
};
export function duration({ default: usual, min, max }: any = {}) {
	if (usual !== undefined) return minutes(usual);
	return min === undefined ? '' : `${minutes(min)} – ${minutes(max)}`;
}
/** The one length the catalog lists, filters and sorts by: the shorter end when a range is given. */
export const shortest = ({ default: usual, min }: any = {}): number | undefined => min ?? usual;

// Different names for the same instrument, brought to one spelling on both sides of a search.
const sameThing: [RegExp, string][] = [
	[/\b(double ?bass|contrabass|string bass)(es)?\b/g, 'contrabass double bass'],
	[/\bvioloncellos?\b/g, 'cello'],
	[/&/g, ' and ']
];
const plain = (text: string) =>
	sameThing
		.reduce((t, [from, to]) => t.replace(from, to), text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''))
		.replace(/['’]/g, '')
		.replace(/[^\p{L}\p{N}]+/gu, ' ')
		.trim();

export function searchText(piece: any) {
	// Every year of a range, also the ones in between.
	const [from, to] = [piece.date, piece.end_date ?? piece.date].map((date) => +date.slice(0, 4));
	const during = Array.from({ length: Math.max(0, to - from) }, (_, i) => from + i + 1);
	const { latin, persian } = splitTitle(piece.title);
	const parts = [latin, persian, piece.for, piece.detailed_instrumentation, piece.category, piece.subcategory, ...(piece.tags ?? []), years(piece), ...during, piece.summary, piece.dedication, piece.format];
	return ` ${plain(parts.filter(Boolean).join(' '))} `;
}
/** Every word typed must start a word of the piece, so "sax" finds saxophone. A plural "s" is ignored. */
export const matches = (text: string, query: string) =>
	plain(query)
		.split(' ')
		.filter(Boolean)
		.every((word) => text.includes(` ${word.length > 3 ? word.replace(/s$/, '') : word}`));

/** `label` is for tabs. `name`, `site` and `picture` are for the list on a piece's page. */
export type Source = { label: string; name: string; site: string; picture?: string; kind: 'video' | 'soundcloud' | 'album' | 'file'; url: string; height?: number; recording?: any };

/** A video from "videos" in music.json. The picture is a still from the middle of it. */
function video({ title, url }: any, i: number, count: number): Source {
	const id = url.match(/youtube\.com\/embed\/([\w-]+)/)?.[1];
	const name = title || (count > 1 ? `Video ${i + 1}` : 'Video');
	return { label: name, name, site: id ? 'YouTube' : '', picture: id && `https://i.ytimg.com/vi/${id}/mq2.jpg`, kind: 'video', url };
}

const services = { spotify: ['Spotify', 'spotify'], appleMusic: ['Apple Music', 'apple-music'], youtubeMusic: ['YouTube Music', 'youtube-music'], amazonMusic: ['Amazon Music', 'amazon-music'], soundcloud: ['SoundCloud', 'soundcloud'] };
/** The streaming services a piece's release is on. */
export const streamingLinks = (piece: any) =>
	Object.entries(services)
		.filter(([key]) => piece?.recordings?.[key])
		.map(([key, [name, icon]]) => ({ key, name, icon, href: piece.recordings[key] as string }));

/** Everything playable for a piece, videos first. A video marked "related" isn't of the piece itself, so it's left out. */
export function sources(piece: any, autoplay = true): Source[] {
	const withParams = (url: string, params: Record<string, string>) => {
		const u = new URL(url);
		for (const key in params) u.searchParams.set(key, params[key]);
		return u.href;
	};
	const videos = list(piece.videos).filter((v) => !v.related);
	const found = videos.map((v, i) => ({ ...video(v, i, videos.length), url: autoplay ? withParams(v.url, { autoplay: '1' }) : v.url }));
	const named = (block: any, usual = 'Audio recording') => ({ label: block.listTitle || usual, name: block.listTitle || usual });
	const audio: Source[] = [];
	if (piece.recordings?.preview) audio.push({ ...named(piece.recordings, 'Streaming'), site: 'Spotify', kind: 'album', url: withParams(piece.recordings.preview, { theme: '0' }), height: piece.recordings.preview.includes('/track/') ? 152 : 380 });
	if (piece.customRecording?.url) audio.push({ ...named(piece.customRecording), site: '', kind: 'file', url: piece.customRecording.url, recording: piece.customRecording });
	if (piece.soundcloud?.url) audio.push({ ...named(piece.soundcloud), site: 'SoundCloud', kind: 'soundcloud', url: withParams(piece.soundcloud.url, { auto_play: String(autoplay), show_artwork: 'false', color: lights[piece.category] ?? '#ff5500' }), height: piece.soundcloud.height });
	// Two by the same name go by where they come from in the tabs, which don't say so otherwise.
	for (const a of audio) if (a.site && audio.some((b) => b !== a && b.name === a.name)) a.label = a.site;
	return [...found, ...audio];
}

/** For a piece's own page: nothing starts by itself, and related videos come last. */
export function pageSources(piece: any): Source[] {
	const related = list(piece.videos).filter((v) => v.related);
	return [...sources(piece, false), ...related.map((v, i) => video(v, i, related.length))];
}

/** Two colors that stand out against each category's light, for the gradient of its headings. */
export const accents: Record<string, [string, string]> = {
	'Large Ensemble': ['#cbabff', '#7089f7'],
	Chamber: ['#f1cf80', '#ea9c5e'],
	Solo: ['#ffc08a', '#ff7f96'],
	Vocal: ['#8ff0d4', '#5cb8ff'],
	'Open Instrumentation': ['#ffe07a', '#ff9f6b']
};

/** Each category's stage light. */
export const lights: Record<string, string> = {
	'Large Ensemble': '#f5b83d',
	Chamber: '#b592ff',
	Solo: '#45d1b8',
	Vocal: '#ff8370',
	'Open Instrumentation': '#6fb4ff'
};
