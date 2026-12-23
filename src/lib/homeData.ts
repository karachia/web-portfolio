type HomeFile = {
	music: { always: string[]; alwaysCount: number; random: string[]; randomCount: number };
	recordings: string[];
	player: string;
	film: { piece: string; text: string; image: string; imageDescription: string };
};

/** Every piece, fetched once per visit. */
let music: Promise<any[]> | null = null;
export function loadMusic() {
	music ??= fetch('/data/music.json')
		.then((r) => r.json())
		// PREVIEW ONLY: two made-up pieces that use every option. Never part of the built site.
		.then(async (all) => (import.meta.env.DEV ? [...all, ...(await import('$lib/testPieces.json')).default] : all))
		.catch((err) => {
			music = null;
			throw err;
		});
	return music;
}

/** What the home page shows, chosen in static/data/home.json and looked up in music.json. */
async function fetchHomeData() {
	const [home, music]: [HomeFile, any[]] = await Promise.all([
		fetch('/data/home.json').then((r) => r.json()),
		loadMusic()
	]);
	const pieces = (ids: string[]) => ids.map((id) => music.find((p) => p.id === id)).filter(Boolean);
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

/** A piece's light cover if it has one, otherwise its full image. */
export const coverOf = (piece: any): string => piece.cover ?? piece.image;

export const year = (piece: any) => piece.date.slice(0, 4);

/** "Saharnaz (سحرناز)" -> { latin: "Saharnaz", persian: "سحرناز" } */
export function splitTitle(title: string) {
	const match = title.match(/^(.*?)\s*\(([\u0600-\u06FF\s\u200c]+)\)\s*$/);
	return match ? { latin: match[1], persian: match[2] } : { latin: title, persian: '' };
}
