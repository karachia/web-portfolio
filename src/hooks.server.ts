import { readFileSync } from 'node:fs';
import type { Handle } from '@sveltejs/kit';
import { bios } from '$lib/bios';
import { duration, written, years } from '$lib/catalog';
import { pieceId, seoFor, seoTags } from '$lib/seo';

/** The page's words, for search engines and visitors without JavaScript. Everyone else sees the real page. */
function plainPage(path: string, title: string, music: any[]) {
	const piece = music.find((p) => p.id === pieceId(path));
	const link = (p: any) => `<li><a href="/music/${p.id}">${p.title}, ${written(p)} (${years(p)})</a></li>`;
	const parts = [`<h1>${piece ? piece.title : title.replace(' - Sina Karachiani', '')}</h1>`];
	if (piece) {
		parts.push(`<p>${written(piece)}, by Sina Karachiani. ${years(piece)}${piece.length ? `, ${duration(piece.length)}` : ''}</p>`);
		if (piece.dedication) parts.push(`<p>${piece.dedication}</p>`);
		if (piece.shorthand_instrumentation) parts.push(`<p>${piece.shorthand_instrumentation}</p>`);
		if (piece.detailed_instrumentation) parts.push(`<p>${piece.detailed_instrumentation}</p>`);
		if (piece.description) parts.push(`<div>${piece.description}</div>`);
		const others = [...(piece.otherVersions ?? []), ...(piece.relatedPieces ?? [])].map((id: string) => music.find((p) => p.id === id)).filter(Boolean);
		if (others.length) parts.push(`<ul>${others.map(link).join('')}</ul>`);
	}
	if (path === '/music') parts.push(`<ul>${music.map(link).join('')}</ul>`);
	if (path === '/' || path === '/about') parts.push(...bios[path === '/' ? bios.length - 1 : 0].paragraphs.map((p) => `<p>${p}</p>`));
	const menu = [['/', 'Home'], ['/music', 'Music'], ['/media', 'Recordings'], ['/art', 'Art'], ['/about', 'About'], ['/contact', 'Contact']];
	return `<noscript><div style="max-width: 44rem; margin: auto; padding: 2rem; color: #f4f3f1">${parts.join('\n')}<p>${menu.map(([href, name]) => `<a href="${href}">${name}</a>`).join(' · ')}</p></div></noscript>`;
}

/** Pages are built without their content (see +layout.js), so this puts what search engines need into each file. */
export const handle: Handle = ({ event, resolve }) => {
	const path = event.url.pathname;
	const music = JSON.parse(readFileSync('static/data/music.json', 'utf8'));
	const seo = seoFor(path, music);
	return resolve(event, {
		transformPageChunk: ({ html }) =>
			// Functions, because "$" has a meaning in a replacement text.
			html
				.replace('<!--seo-->', () => `<title>${seo.title.replace(/&/g, '&amp;').replace(/</g, '&lt;')}</title>\n\t\t${seoTags(seo)}`)
				.replace('<!--plain-->', () => plainPage(path, seo.title, music))
	});
};
