import { splitTitle } from '$lib/homeData';

const list = (value: any): any[] => (Array.isArray(value) ? value.filter(Boolean) : []);

export const hasScore = (piece: any) => list(piece.score?.scoreOptions).length > 0;

/** Where the pages of perusal scores are kept, outside this public repository. While it is empty, "Preview" opens the PDF link.
 * PREVIEW ONLY: the local address stands in for storage that isn't set up yet. */
export const perusalHost = import.meta.env.DEV ? 'http://localhost:5190' : '';

export const cost = (price: number) => (price ? `$${Number.isInteger(price) ? price : price.toFixed(2)}` : 'Free');
/** Payhip checkout, or the contact form for a score that isn't sold there. A variant is named the way Payhip's own buttons do it. */
export const scoreLink = (piece: any, { productId: id, variantId }: any) =>
	id ? `https://payhip.com/buy?link=${id}${variantId ? `&variant_combination[${id}]=${variantId}` : ''}` : `/contact?type=scorePurchase&piece=${piece.id}`;

/** Versions of one piece share a title: "Cool & Good (Duo Version)" and "Dance Film: Whirling, Onward…" drop the extra words. */
export const baseTitle = (piece: any) => piece.title.replace(/^Dance Film:\s*/i, '').replace(/\s*\([^)]*\bversion\)$/i, '');

export const forces = (piece: any): string =>
	/^Dance Film:/i.test(piece.title) ? 'Dance film' : piece.for || piece.detailed_instrumentation || piece.subcategory;

export function years(piece: any) {
	const latest = piece.date.slice(0, 4);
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
/** Shortest and longest a piece can run, in minutes. */
export const span = ({ default: usual, min, max }: any = {}): [number, number] => [min ?? usual ?? 0, max ?? usual ?? 0];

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
	const { latin, persian } = splitTitle(piece.title);
	const parts = [latin, persian, piece.for, piece.detailed_instrumentation, piece.category, piece.subcategory, ...(piece.tags ?? []), years(piece), piece.summary, piece.dedication];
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

/** A video by its address, named by "recordingTitles" in music.json. The picture is a still from the middle of it. */
function video(piece: any, url: string, i: number, count: number, plain: string): Source {
	const id = url.match(/youtube\.com\/embed\/([\w-]+)/)?.[1];
	const name = piece.recordingTitles?.videos?.[i] ?? (count > 1 ? `${plain} ${i + 1}` : plain);
	return { label: name, name, site: id ? 'YouTube' : '', picture: id && `https://i.ytimg.com/vi/${id}/mq2.jpg`, kind: 'video', url };
}

/** Everything playable for a piece, videos first. */
export function sources(piece: any, autoplay = true): Source[] {
	const withParams = (url: string, params: Record<string, string>) => {
		const u = new URL(url);
		for (const key in params) u.searchParams.set(key, params[key]);
		return u.href;
	};
	// "player": "audio" in music.json keeps a piece's videos out of this player, for a video that isn't of the piece itself.
	const videos = piece.player === 'audio' ? [] : list(piece.videos);
	const found = videos.map((url, i) => ({ ...video(piece, url, i, videos.length, 'Video'), url: autoplay ? withParams(url, { autoplay: '1' }) : url }));
	const named = (key: string) => piece.recordingTitles?.[key] ?? 'Audio recording';
	const audio: Source[] = [];
	if (piece.recordings?.preview) audio.push({ label: 'Spotify', name: named('spotify'), site: 'Spotify', kind: 'album', url: withParams(piece.recordings.preview, { theme: '0' }), height: piece.recordings.preview.includes('/track/') ? 152 : 380 });
	if (piece.customRecording?.url) audio.push({ label: 'Recording', name: named('file'), site: '', kind: 'file', url: piece.customRecording.url, recording: piece.customRecording });
	if (piece.soundcloud?.url) audio.push({ label: 'SoundCloud', name: named('soundcloud'), site: 'SoundCloud', kind: 'soundcloud', url: withParams(piece.soundcloud.url, { auto_play: String(autoplay), show_artwork: 'false', color: lights[piece.category] ?? '#ff5500' }), height: piece.soundcloud.height });
	// One audio source is simply "Audio"; several go by where they come from.
	if (audio.length === 1) audio[0].label = 'Audio';
	return [...found, ...audio];
}

/** For a piece's own page: nothing starts by itself, and a video kept out of the catalog player comes last. */
export function pageSources(piece: any): Source[] {
	const own = sources(piece, false);
	if (piece.player !== 'audio') return own;
	return [...own, ...list(piece.videos).map((url, i, all) => video(piece, url, i, all.length, 'Film'))];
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
