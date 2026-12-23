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
