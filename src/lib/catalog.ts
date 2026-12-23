import { splitTitle } from '$lib/homeData';

const list = (value: any): any[] => (Array.isArray(value) ? value.filter(Boolean) : []);

/** What a visitor can hear, see or buy on a piece's page. */
export function offers(piece: any) {
	const audio = piece.recordings?.preview || list(piece.recordings).length || piece.soundcloud?.url || (typeof piece.soundcloud === 'string' && piece.soundcloud.trim()) || piece.customRecording?.url;
	return { audio: Boolean(audio), video: list(piece.videos).length > 0, score: list(piece.score?.scoreOptions).length > 0 };
}

/** Versions of one piece share a title: "Cool & Good (Duo Version)" and "Dance Film: Whirling, Onward…" drop the extra words. */
export const baseTitle = (piece: any) => piece.title.replace(/^Dance Film:\s*/i, '').replace(/\s*\([^)]*\bversion\)$/i, '');

export const forces = (piece: any): string =>
	/^Dance Film:/i.test(piece.title) ? 'Dance film' : piece.for || piece.detailed_instrumentation || piece.subcategory;

export function years(piece: any) {
	const latest = piece.date.slice(0, 4);
	return piece.origional_date ? `${piece.origional_date.slice(0, 4)}, rev. ${latest}` : latest;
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
