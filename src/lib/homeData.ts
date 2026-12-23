export type HomeItem = {
	title: string;
	description: string;
	image: string;
	href: string;
	external: boolean;
	piece: any | null;
};

/** Latest releases (featured_items.json order), each joined to its piece in music.json. */
async function fetchHomeData(): Promise<{ latest: HomeItem[]; music: any[] }> {
	const [featured, music] = await Promise.all(
		['/data/featured_items.json', '/data/music.json'].map((url) => fetch(url).then((r) => r.json()))
	);
	const latest = featured.map((item: any) => {
		const external = item.link.startsWith('http');
		return {
			...item,
			external,
			href: external ? item.link : `/${item.link}`,
			piece: music.find((m: any) => item.link === `music/${m.id}`) ?? null
		};
	});
	return { latest, music };
}

/** Kept for the visit, so coming back to the home page fills it in at once. */
let cached: ReturnType<typeof fetchHomeData> | null = null;
export function loadHomeData() {
	cached ??= fetchHomeData().catch((err) => {
		cached = null;
		throw err;
	});
	return cached;
}

export const year = (piece: any) => piece.date.slice(0, 4);

/** "Saharnaz (سحرناز)" -> { latin: "Saharnaz", persian: "سحرناز" } */
export function splitTitle(title: string) {
	const match = title.match(/^(.*?)\s*\(([\u0600-\u06FF\s\u200c]+)\)\s*$/);
	return match ? { latin: match[1], persian: match[2] } : { latin: title, persian: '' };
}

// The Music row on the home page: these four always, then four picked at random from the rest.
const ALWAYS = ['ihateandiloveforstringquartet', 'saharnazforviolaandpiano', 'transients', 'orisonForStringQuartet'];
const ROTATING = [
	'coolAndGoodEnsemble',
	'whirlingOnward',
	'carolyn',
	'persistenceOfMemory',
	'aulosInWonderland',
	'StrangerOfKinForOrchestra',
	'ForAva'
];

function shuffled<T>(items: T[]) {
	const deck = [...items];
	for (let i = deck.length - 1; i > 0; i--) {
		const j = Math.floor(Math.random() * (i + 1));
		[deck[i], deck[j]] = [deck[j], deck[i]];
	}
	return deck;
}

// Drawn once per visit, so going back to the home page shows the same row.
const drawn = [...ALWAYS, ...shuffled(ROTATING).slice(0, 4)];
export const musicRow = (music: any[]) => drawn.map((id) => music.find((p) => p.id === id)).filter(Boolean);
