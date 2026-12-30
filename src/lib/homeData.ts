type HomeFile = {
	music: { always: string[]; alwaysCount: number; random: string[]; randomCount: number };
	recordings: string[];
	player: string;
	film: { piece: string; text: string; image: string; imageDescription: string };
};

/** Every piece, fetched once per visit. */
let music: Promise<any[]> | null = null;
export function loadMusic() {
	// Everywhere in the site, "no-cache" asks if the file has changed. Otherwise browsers show an old copy for 10 minutes after publishing.
	music ??= fetch('/data/music.json', { cache: 'no-cache' })
		.then((r) => r.json())
		.catch((err) => {
			music = null;
			throw err;
		});
	return music;
}

const partOf = (proxy: any): string => (proxy.for && !proxy.format ? `${proxy.title}, for ${proxy.for}` : proxy.title);
/**
 * A proxy: a part of a piece with its own line on the Music page, from "proxies" in music.json. This makes it look like a piece for the
 * players and lists: it has the piece's title, and its own title takes the place of "for ...", unless it has a "format". "part" is what the player calls it.
 */
export const proxyPiece = (piece: any, proxy: any, i: number) => ({
	category: piece.category,
	subcategory: piece.subcategory,
	image: piece.image,
	date: piece.date,
	...proxy,
	id: proxy.id ?? `${piece.id}-${i + 1}`,
	title: piece.title,
	format: proxy.format || partOf(proxy),
	part: partOf(proxy),
	page: `/music/${piece.id}${proxy.section ? `#${proxy.section}` : ''}`
});
export const proxiesOf = (piece: any): any[] => (piece.proxies ?? []).map((proxy: any, i: number) => proxyPiece(piece, proxy, i));
/** The piece with this id, or the proxy. */
export const findPiece = (music: any[], id: string) => music.find((p) => p.id === id) ?? music.flatMap(proxiesOf).find((p) => p.id === id);
export const pieceLink = (piece: any): string => piece.page ?? `/music/${piece.id}`;

/** What the home page shows, chosen in static/data/home.json and looked up in music.json. */
async function fetchHomeData() {
	const [home, music]: [HomeFile, any[]] = await Promise.all([
		fetch('/data/home.json', { cache: 'no-cache' }).then((r) => r.json()),
		loadMusic()
	]);
	const pieces = (ids: string[]) => ids.map((id) => findPiece(music, id)).filter(Boolean);
	const { always, alwaysCount, random, randomCount } = home.music;
	return {
		player: pieces([home.player])[0],
		film: { ...home.film, piece: pieces([home.film.piece])[0] },
		musicRow: pieces([...always.slice(0, alwaysCount), ...shuffled(random).slice(0, randomCount)]),
		recordings: pieces(home.recordings)
	};
}

function shuffled<T>(items: T[]) {
	const deck = [...items];
	for (let i = deck.length - 1; i > 0; i--) {
		const j = Math.floor(Math.random() * (i + 1));
		[deck[i], deck[j]] = [deck[j], deck[i]];
	}
	return deck;
}

/** Kept for the visit, so coming back to the home page fills it in at once, with the same random picks. */
let cached: ReturnType<typeof fetchHomeData> | null = null;
export function loadHomeData() {
	cached ??= fetchHomeData().catch((err) => {
		cached = null;
		throw err;
	});
	return cached;
}

/** "2026", or "2024–2026" for a piece with an "end_date" in a later year. */
export function year({ date, end_date }: any): string {
	const [from, to] = [date.slice(0, 4), end_date?.slice(0, 4)];
	return to && to !== from ? `${from}–${to}` : from;
}

/** "Saharnaz (سحرناز)" -> { latin: "Saharnaz", persian: "سحرناز" } */
export function splitTitle(title: string) {
	const match = title.match(/^(.*?)\s*\(([\u0600-\u06FF\s\u200c]+)\)\s*$/);
	return match ? { latin: match[1], persian: match[2] } : { latin: title, persian: '' };
}
