import { duration, written, years } from '$lib/catalog';
import { splitTitle } from '$lib/homeData';
import { coverOf } from '$lib/images';

/**
 * What search engines and link previews read about each page. hooks.server.ts writes it into the HTML when the site is built, and
 * +layout.svelte updates it when the visitor moves to another page. A new page needs a line in "pages".
 */
export const site = 'https://sinakarachiani.com';

type Seo = { title: string; description: string; path?: string; hidden?: boolean; image?: string; data?: object[] };

const text = (html: string) =>
	html.replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/&nbsp;/g, ' ').replace(/&quot;/g, '"').replace(/\s+/g, ' ').trim();
/** Ends at a whole word. Google shows about 155 characters. */
const short = (s: string, max = 158) => (s.length <= max ? s : `${s.slice(0, max - 1).replace(/[\s,;:.—–-]+\S*$/, '')}…`);

const me = { '@type': 'Person', '@id': `${site}/#person`, name: 'Sina Karachiani', url: `${site}/` };
const person = {
	...me,
	image: `${site}/images/about/portrait-1600.webp`,
	description: 'Composer, artist, pianist, and software engineer based in San Francisco, CA',
	jobTitle: ['Composer', 'Artist', 'Pianist', 'Software Engineer'],
	worksFor: { '@type': 'Organization', name: 'Apple' },
	address: { '@type': 'PostalAddress', addressLocality: 'San Francisco', addressRegion: 'CA', addressCountry: 'US' },
	sameAs: [
		'https://www.linkedin.com/in/sina-karachiani-5b9b8593/',
		'https://github.com/karachia',
		'https://www.instagram.com/skarachiani/',
		'https://soundcloud.com/sinakarachiani',
		'https://www.youtube.com/@SinaKarachianiMusic',
		'https://www.instagram.com/sina.karachiani.music/'
	]
};

const pages: Record<string, Omit<Seo, 'path'>> = {
	'/': {
		title: 'Sina Karachiani - Composer, Artist, Pianist, Engineer',
		description: 'Sina Karachiani is an Iranian-American composer, artist, pianist, and software engineer in San Francisco. Listen to his music, find scores, and get in touch.',
		data: [person, { '@type': 'WebSite', '@id': `${site}/#website`, name: 'Sina Karachiani', url: `${site}/`, publisher: { '@id': me['@id'] } }]
	},
	'/music': {
		title: 'Music Catalog - Sina Karachiani',
		description: 'Every composition by Sina Karachiani: orchestra, chamber, solo, and vocal music, with recordings, scores, and program notes.'
	},
	'/media': {
		title: 'Recordings - Sina Karachiani',
		description: 'Listen to and watch the music of Sina Karachiani: releases, live performances, score videos, and a dance film.'
	},
	'/art': { title: 'Art - Sina Karachiani', description: 'Drawings, digital paintings, cartoons, and cards by Sina Karachiani.' },
	'/about': {
		title: 'About - Sina Karachiani',
		description: 'Sina Karachiani is an Iranian-American composer, pianist, artist, and software engineer based in San Francisco. Read his story, and a bio for programs and press.',
		data: [{ '@type': 'ProfilePage', url: `${site}/about`, mainEntity: person }]
	},
	'/contact': { title: 'Contact - Sina Karachiani', description: 'Contact Sina Karachiani about commissions, scores, collaborations, performances, or questions.' },
	// The links page for social media. It repeats what is elsewhere, so it stays out of search results.
	'/explore': { title: 'Explore - Sina Karachiani', description: 'Watch, stream, and follow the music of Sina Karachiani.', hidden: true }
};

function pieceSeo(piece: any): Seo {
	const { latin, persian } = splitTitle(piece.title);
	// Versions of a piece share its title, so the instrumentation is what tells them apart in search results.
	const forWhat = piece.format ? ` (${piece.format})` : piece.for && !latin.includes(piece.for) ? ` ${written(piece)}` : '';
	const url = `${site}/music/${piece.id}`;
	const note = text(piece.description ?? '');
	const length = duration(piece.length);
	const cover = coverOf(piece, 1200);
	return {
		title: `${latin}${persian ? ` (${persian})` : ''}${forWhat} - Sina Karachiani`,
		description: short(`${latin}${forWhat} by Sina Karachiani (${years(piece)}${length ? `, ${length}` : ''}). ${note}`.trim()),
		path: `/music/${piece.id}`,
		image: cover,
		data: [
			{
				'@type': 'MusicComposition',
				'@id': url,
				name: latin,
				...(persian && { alternateName: persian }),
				url,
				composer: me,
				dateCreated: piece.date.slice(0, 4),
				genre: 'Contemporary classical',
				musicCompositionForm: piece.subcategory,
				...(note && { description: short(note, 500) }),
				...(cover && { image: site + cover }),
				...(piece.tags?.length && { keywords: piece.tags.join(', ') })
			},
			{
				'@type': 'BreadcrumbList',
				itemListElement: [
					{ '@type': 'ListItem', position: 1, name: 'Music', item: `${site}/music` },
					{ '@type': 'ListItem', position: 2, name: `${latin}${forWhat}`, item: url }
				]
			}
		]
	};
}

/** The id in the address of a piece's page. */
export const pieceId = (path: string) => path.match(/^\/music\/([^/]+)\/?$/)?.[1];

/** The piece a page is about. The address of a proxy leads to its piece, so search engines are told about that one. */
export const pieceAt = (id: string | undefined, music: any[]) => music.find((p) => p.id === id || p.proxies?.some((x: any) => x.id && x.id === id));

/** Everything about the page at this address. Without a match it's the "Page not found" page. */
export function seoFor(address: string, music: any[]): Seo {
	const path = address.replace(/\/+$/, '') || '/';
	const id = pieceId(path);
	const piece = id && pieceAt(id, music);
	if (piece) return pieceSeo(piece);
	if (pages[path]) return { ...pages[path], path };
	return { title: 'Page not found - Sina Karachiani', description: 'This page may have moved.', hidden: true };
}

const safe = (s: string) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

/** The tags for the page's <head>, all but the title marked with data-seo so they can be replaced. */
export function seoTags({ title, description, path, hidden, image, data }: Seo) {
	const meta = (key: 'name' | 'property', name: string, content: string) => `<meta data-seo ${key}="${name}" content="${safe(content)}" />`;
	const url = path && site + path;
	return [
		meta('name', 'description', description),
		meta('name', 'robots', hidden ? 'noindex, follow' : 'index, follow, max-image-preview:large'),
		...(url ? [`<link data-seo rel="canonical" href="${safe(url)}" />`, meta('property', 'og:url', url)] : []),
		meta('property', 'og:type', 'website'),
		meta('property', 'og:title', title),
		meta('property', 'og:description', description),
		meta('property', 'og:image', site + (image ?? '/images/site/preview.jpg')),
		meta('property', 'og:image:alt', image ? `Cover of ${title}` : 'Sina Karachiani sitting at a piano'),
		...(data ? [`<script data-seo type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@graph': data }).replace(/</g, '\\u003c')}</script>`] : [])
	].join('\n\t\t');
}
