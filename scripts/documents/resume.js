/** The résumé in three lengths. The one- and two-page ones have the pieces chosen in the profile, and the full one has every piece. */
import { heading } from './shared.js';

const list = (names) => (names.length < 3 ? names.join(' and ') : `${names.slice(0, -1).join(', ')}, and ${names.at(-1)}`);
const unique = (names) => [...new Set(names.filter(Boolean))];
const sentence = (t) => (t ? t.replace(/\.?$/, '.') : '');

/** "Commissioned and performed by …. Also performed at …. Read by …." */
function played(piece, me, most) {
	const today = new Date().toISOString();
	// The premiere comes first.
	const all = [...(piece.performances ?? [])].reverse();
	const commissioner = piece.commissionedBy?.replace(/^Commissioned by /, '');
	const players = (some) => unique(some.map((p) => p.performers?.split(', conducted by')[0].replace(me, 'the composer')));
	const say = (verb, some) => {
		const by = players(some).filter((name) => name !== commissioner).slice(0, most);
		const at = unique(some.filter((p) => !p.performers).map((p) => p.event && !/concert|showcase/i.test(p.event) ? p.event : p.venue || p.event)).slice(0, Math.max(0, most - by.length));
		return by.length || at.length ? `${verb} ${[by.length && `by ${list(by)}`, at.length && `at ${list(at)}`].filter(Boolean).join(', and ')}.` : '';
	};
	const past = all.filter((p) => !p.date || p.date <= today);
	const next = all.filter((p) => !past.includes(p));
	const read = (p) => /\breading\b/i.test(p.note ?? '');
	const reading = (p) => read(p) || /^recording/i.test(p.note ?? '');
	const performed = past.filter((p) => !reading(p));
	const both = players(performed).includes(commissioner);
	return [both ? `Commissioned and performed by ${commissioner}.` : sentence(piece.commissionedBy), say(both ? 'Also performed' : 'Performed', performed), say('Read', past.filter(read)), say('Upcoming performance', next.filter((p) => !read(p))), say('Upcoming reading', next.filter(read))].filter(Boolean).join(' ');
}

function make(length) {
	const short = length === 'onePage';
	const full = length === 'full';
	return ({ music, profile, text, site, catalog }) => {
		const section = (title, content) => (content ? `<section><h2>${title}</h2>${content}</section>` : '');
		const row = (when, what, more = '', between = ' · ') => `<div class="row"><span>${text(when)}</span><p>${what}${more ? `<span class="more">${between}${more}</span>` : ''}</p></div>`;

		const work = (profile.work ?? []).map((w) => row(w.years, `<b>${text(w.title)}</b>${w.organization ? `, ${text(w.organization)}` : ''}`, short && w.organization === '' ? '' : text(w.detail))).join('');
		const education = (profile.education ?? []).map((e) => row(e.graduated?.slice(0, 4), `<b>${text(e.school)}</b>, ${text(e.degrees)}`, [e.gpa && `GPA ${text(e.gpa)}`, text(e.honors)].filter(Boolean).join('. '))).join('');

		const people = (key) => {
			const all = profile[key] ?? [];
			if (short) return text(all.map((p) => p.name).join(', '));
			return unique(all.map((p) => p.institution)).map((where) => {
				const there = all.filter((p) => p.institution === where);
				return `${text(there.map((p) => p.name).join(', '))} <span class="more">(${text(where)})</span>${there.map((p) => p.detail && `<br><span class="more">${text(p.detail)}</span>`).filter(Boolean).join('')}`;
			}).join(key === 'masterClasses' ? ', ' : '<br>');
		};
		const studies = [['Composition', 'compositionTeachers'], ['Master classes', 'masterClasses'], ['Piano', 'pianoTeachers'], ['Conducting', 'conducting']].filter(([, key]) => profile[key]?.length).map(([name, key]) => row(name, people(key))).join('');

		const event = (x) => row(x.year, `<b>${text(x.title)}</b>`, text(x.detail));
		const newest = (all) => [...all].sort((a, b) => (b.year ?? '').localeCompare(a.year ?? ''));
		const festivals = profile.festivals ?? [];
		/** "Winner with Orison", unless the piece is named already. */
		const won = (a, already = '') => {
			const names = unique((a.pieces ?? []).map((id) => music.find((p) => p.id === id)).map((p) => p && heading(p, catalog).latin)).filter((name) => !`${a.detail} ${already}`.includes(name));
			if (!names.length) return a.detail;
			const [result, ...rest] = (a.detail ?? '').split(';');
			return [`${result || 'Selected'} with ${list(names)}`, ...rest].join(';');
		};
		const awards = profile.awards ?? [];
		let honors;
		if (short) {
			// A festival that was also an award is one line here.
			const same = (f, a) => f.year === a.year && a.title.startsWith(f.title);
			const both = festivals.filter((f) => f.shortResume).map((f) => {
				const award = awards.find((a) => a.shortResume && same(f, a));
				return award?.detail && !f.detail?.toLowerCase().includes(award.detail.toLowerCase()) ? { ...f, detail: [won(award, f.detail), f.detail].filter(Boolean).join('. ') } : f;
			});
			honors = section('Festivals, Residencies, and Awards', newest([...both, ...awards.filter((a) => a.shortResume && !both.some((f) => same(f, a))).map((a) => ({ ...a, detail: won(a) }))]).map(event).join(''));
		} else honors = section('Festivals and Residencies', newest(festivals).map(event).join('')) + section('Awards and Scholarships', newest(awards).map((a) => event({ ...a, detail: won(a) })).join(''));

		const chosen = profile.selectedWorks?.[length];
		const pieces = music.filter((p) => full || !chosen || chosen.includes(p.id)).sort((a, b) => b.date.localeCompare(a.date));
		const works = pieces.map((p) => {
			const { latin, line } = heading(p, catalog);
			const time = catalog.duration(p.length);
			return row(catalog.years(p), `<a href="${site}/music/${p.id}"><b>${text(latin)}</b></a>${line ? (p.format ? `, ${text(line)}` : ` ${text(line)}`) : ''}${time ? `, ${time}` : ''}.`, text(played(p, profile.personal.name, short ? 3 : full ? 99 : 5)), ' ');
		}).join('');

		return `<div class="resume">${section('Experience', work)}${section('Education', education)}${section('Studies', studies)}${honors}${section(full ? 'Works' : 'Selected Works', works)}</div>`;
	};
}

export const onePage = { name: 'Resume - 1 Page', title: 'Résumé', pages: 1, body: make('onePage') };
export const twoPages = { name: 'Resume - 2 Pages', title: 'Résumé', pages: 2, body: make('twoPages') };
export const full = { name: 'Resume - Full', title: 'Résumé', body: make('full') };
