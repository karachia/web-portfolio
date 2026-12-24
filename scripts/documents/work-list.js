/** The list of works: every piece in music.json, newest first in each category. */
/** Everyone knows who plays in these. */
const standard = ['String Quartet', 'Brass Quintet', 'Woodwind Quintet'];
const words = (t) => t.toLowerCase().match(/[a-z]+/g) ?? [];
const order = ['Large Ensemble', 'Chamber', 'Solo', 'Vocal', 'Open Instrumentation'];

export const name = 'List of Works';
export function body({ music, profile, text, date, catalog, site }) {
	const { duration, forces, splitTitle, years } = catalog;

	const performance = (p) => {
		const place = [p.event, p.venue, p.location].filter(Boolean).join(', ');
		return `<dt>${text(date(p.date)) || '&nbsp;'}</dt><dd>${[p.performers, place].filter(Boolean).map(text).join(' · ')}${p.note ? ` <span class="more">(${text(p.note.toLowerCase())})</span>` : ''}</dd>`;
	};
	const piece = (p) => {
		const { latin, persian } = splitTitle(p.title);
		const what = forces(p);
		const line = p.format || (/ for /.test(latin) || latin === what ? '' : `for ${what}`);
		const scoring = [p.shorthand_instrumentation, p.detailed_instrumentation].filter(Boolean).join('\n');
		// Nothing new when the line above already names every instrument.
		const known = standard.includes(what) || words(scoring).every((w) => words(line).includes(w));
		// Movements without a real name say nothing here.
		const movements = (p.movements ?? []).map((m) => m.name).filter((m) => m && !/^\W*movement \d+$/i.test(m)).map((m) => m.replace(/^[IVX]+\.\s*/, ''));
		const awards = (profile.awards ?? []).filter((a) => a.pieces?.includes(p.id)).map((a) => `${a.title}${a.detail ? `: ${a.detail.split(';')[0]}` : ''}${a.year ? ` (${a.year})` : ''}`);
		const more = [
			!known ? text(scoring).replace(/\n/g, '<br>') : '',
			movements.map((m, i) => `${['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'][i]}. ${text(m)}`).join(' &nbsp; '),
			...[p.commissionedBy, p.dedication, ...awards].filter(Boolean).map(text)
		].filter(Boolean);
		return `<article><div>
			<h3><a href="${site}/music/${p.id}">${text(latin)}${persian ? ` <span dir="rtl">${persian}</span>` : ''}</a>${line ? ` <span>${text(line)}</span>` : ''}</h3>
			${more.map((m) => `<p class="more">${m}</p>`).join('')}
			${p.performances?.length ? `<dl>${p.performances.map(performance).join('')}</dl>` : ''}
		</div><p class="when">${p.origional_date ? years(p) : date(p.date.slice(0, 7))}<br><span>${duration(p.length)}</span></p></article>`;
	};
	return order
		.map((category) => [category, music.filter((p) => p.category === category).sort((a, b) => b.date.localeCompare(a.date))])
		.filter(([, pieces]) => pieces.length)
		.map(([category, pieces]) => `<section><h2>${category}</h2>${pieces.map(piece).join('')}</section>`)
		.join('');
}
