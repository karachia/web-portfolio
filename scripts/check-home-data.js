import { existsSync, readFileSync } from 'fs';
import { join } from 'path';
import { imagePath, sections } from '../src/lib/imageSizes.js';

const read = (name) => {
	const text = readFileSync(join(process.cwd(), 'static', 'data', name), 'utf8');
	try {
		return JSON.parse(text);
	} catch (error) {
		throw new Error(`static/data/${name} is not valid JSON: ${error.message}`);
	}
};

const categories = ['Large Ensemble', 'Chamber', 'Solo', 'Vocal', 'Open Instrumentation'];

/** Says so when a picture named in one of the files hasn't been made yet. */
function checkImage(section, name, where) {
	const sizes = name.endsWith('-small') ? sections[section].sizes.slice(-1) : sections[section].sizes;
	if (sizes.every((size) => existsSync(join(process.cwd(), 'static', imagePath(section, name, size))))) return [];
	return [`${where} has the picture "${name}", which isn't on the site yet. Put the original in static/assets/originals/${section} and run: npm run images`];
}

/** Mistakes in the players of a piece or a proxy. */
function checkPlayers(piece, name) {
	const problems = [];
	for (const video of piece.videos ?? []) if (typeof video?.url !== 'string') problems.push(`${name} has a video that isn't written as { "title": "...", "url": "..." }`);
	for (const [what, url] of [...(piece.videos ?? []).map((video) => ['a video', video?.url]), ['a Spotify player', piece.recordings?.preview], ['a SoundCloud player', piece.soundcloud?.url], ['an audio file', piece.customRecording?.url]])
		if (typeof url === 'string' && url && !/^https:\/\/[^\s/]+\.[^\s]+$/.test(url)) problems.push(`${name} has ${what} with the address "${url}", which should be a link starting with https://`);
	return problems;
}
const checkDates = (piece, name) =>
	['date', 'end_date', 'origional_date'].filter((field) => piece[field] && !(/^\d{4}-\d\d-\d\d$/.test(piece[field]) && !isNaN(Date.parse(piece[field])))).map((field) => `${name} has the ${{ date: 'date', end_date: 'end date', origional_date: 'original date' }[field]} "${piece[field]}", which should look like 2026-08-01`);
const checkLength = ({ length }, name) => (length && length.default === undefined && (length.min === undefined || length.max === undefined) ? [`${name} needs a "default" length, or both "min" and "max"`] : []);

/** The parts of a piece that have their own line on the Music page, and the sections they can lead to. */
function checkProxies(piece, name, ids) {
	const problems = [];
	const sections = (piece.customSections ?? []).map((s) => s.id).filter(Boolean);
	for (const id of sections) {
		if (!/^[\w-]+$/.test(id) || id === 'recordings') problems.push(`${name} has a custom section with the "id" "${id}", which should be only letters, numbers and dashes, and not "recordings"`);
		if (sections.indexOf(id) !== sections.lastIndexOf(id)) problems.push(`${name} has two custom sections with the "id" "${id}"`);
	}
	for (const { video } of piece.customSections ?? []) if (video && !/^https:\/\/www\.youtube(-nocookie)?\.com\/embed\/[\w-]+/.test(video)) problems.push(`${name} has a custom section with the video "${video}", which should look like https://www.youtube.com/embed/VIDEO_ID`);
	for (const [i, proxy] of (piece.proxies ?? []).entries()) {
		const which = `${name}, in its proxy ${proxy.title ? `"${proxy.title}"` : `number ${i + 1}`},`;
		if (!proxy.title) problems.push(`${which} has no "title"`);
		if (proxy.section && !sections.includes(proxy.section)) problems.push(`${which} leads to the section "${proxy.section}", which is not the "id" of one of the piece's custom sections`);
		if (proxy.score) problems.push(`${which} has a "score", which belongs to the piece itself`);
		if (proxy.id && !/^[\w-]+$/.test(proxy.id)) problems.push(`${which} should have an "id" of only letters, numbers and dashes`);
		if (proxy.id && ids.has(proxy.id)) problems.push(`${which} has the "id" "${proxy.id}", which is already used`);
		ids.add(proxy.id);
		problems.push(...checkDates(proxy, which), ...checkLength(proxy, which), ...checkPlayers(proxy, which));
		if (proxy.image) problems.push(...checkImage('music', proxy.image, which));
	}
	return problems;
}

/** Mistakes in music.json that would leave something missing or broken on the site. */
function checkMusic(music, ids) {
	const problems = [];
	const seen = new Set();
	const taken = new Set(ids);
	for (const [i, piece] of music.entries()) {
		const name = piece.id ? `"${piece.id}"` : `Piece number ${i + 1}`;
		for (const field of ['id', 'title', 'category', 'subcategory', 'date', 'length']) if (!piece[field]) problems.push(`${name} has no "${field}"`);
		if (piece.id && !/^[\w-]+$/.test(piece.id)) problems.push(`${name} should have an "id" of only letters, numbers and dashes, as it's part of the web address`);
		problems.push(...checkDates(piece, name));
		if (piece.end_date && piece.end_date < piece.date) problems.push(`${name} has an "end_date" before its "date"`);
		if (seen.has(piece.id)) problems.push(`${name} is used by two pieces`);
		seen.add(piece.id);
		if (piece.category && !categories.includes(piece.category)) problems.push(`${name} has the category "${piece.category}", which should be one of: ${categories.join(', ')}`);
		problems.push(...checkLength(piece, name));
		for (const old of ['cover', 'thumb', 'coverRound']) if (piece[old]) problems.push(`${name} has "${old}", which is no longer used: "image" is enough`);
		problems.push(...checkPlayers(piece, name), ...checkProxies(piece, name, taken));
		for (const image of [piece.image, piece.smallImage]) if (image) problems.push(...checkImage('music', image, name));
		for (const s of piece.customSections ?? []) for (const image of [s.bannerImage, ...(s.images ?? [])]) if (image) problems.push(...checkImage('articles', image, name));
		for (const show of piece.performances ?? []) {
			if (show.date && !/^\d{4}(-(0[1-9]|1[0-2])(-(0[1-9]|[12]\d|3[01]))?)?$/.test(show.date)) problems.push(`${name} has a performance with the date "${show.date}", which should be like 2025-02-09, 2025-02 or 2025`);
			if (!show.performers && !show.event && !show.venue) problems.push(`${name} has a performance${show.date ? ` on ${show.date}` : ''} without performers, event or venue: fill in at least one`);
		}
		for (const list of ['otherVersions', 'relatedPieces'])
			for (const other of piece[list] ?? []) {
				if (!ids.has(other)) problems.push(`${name} lists "${other}" in "${list}", which is not a piece id`);
				if (other === piece.id) problems.push(`${name} lists itself in "${list}"`);
			}
		for (const other of piece.relatedPieces ?? []) if (piece.otherVersions?.includes(other)) problems.push(`${name} lists "${other}" both in "otherVersions" and in "relatedPieces": keep it in one of them`);
	}
	const heroes = music.filter((piece) => piece.heroOnRecordingsPage);
	if (heroes.length > 1) problems.push(`Only one piece can have "heroOnRecordingsPage": true, but these do: ${heroes.map((piece) => `"${piece.id}"`).join(', ')}`);
	for (const piece of heroes) if (!piece.videos?.some((video) => !video.related) || piece.showOnRecordingsPage === false) problems.push(`"${piece.id}" has "heroOnRecordingsPage", but no video on that page to show there`);
	return problems;
}

const stop = (file, problems) => {
	if (problems.length) throw new Error(`Please fix static/data/${file}:\n${problems.map((p) => `  - ${p}`).join('\n')}\n`);
};

/** Stops the build, with a readable reason, when one of the files in static/data has a mistake in it. */
export function checkHomeData(home = read('home.json'), music = read('music.json'), explore = read('explore.json'), about = read('about.json'), art = read('art.json')) {
	const ids = new Set(music.map((piece) => piece.id));
	stop('music.json', checkMusic(music, ids));
	// The other files can also name a proxy that has an id.
	const proxies = music.flatMap((piece) => piece.proxies ?? []).filter((proxy) => proxy.id);
	for (const { id } of proxies) ids.add(id);
	const strangers = (list) => list.filter((item) => !ids.has(item.piece)).map((item) => `"${item.piece}" is not a piece id in music.json`);
	stop('explore.json', [...strangers(explore), ...explore.flatMap((item) => (item.image ? checkImage('music', item.image, `"${item.piece}"`) : []))]);
	stop('about.json', strangers(about.milestones));
	stop('art.json', art.flatMap((item) => checkImage('art', item.image, `"${item.id}"`)));

	const problems = [];
	const player = music.find((piece) => piece.id === home.player);
	if (!player?.customRecording?.url) problems.push(`"player" should be the id of a piece with a "customRecording", and "${home.player}" isn't`);
	const film = [...music, ...proxies].find((piece) => piece.id === home.film?.piece);
	if (!film?.videos?.some((video) => !video.related)) problems.push(`"film.piece" should be the id of a piece with a video, and "${home.film?.piece}" isn't`);
	const lists = {
		'music.always': home.music?.always,
		'music.random': home.music?.random,
		recordings: home.recordings
	};
	for (const [name, list] of Object.entries(lists)) {
		if (!Array.isArray(list)) {
			problems.push(`"${name}" should be a list of piece ids`);
			continue;
		}
		for (const id of list) if (!ids.has(id)) problems.push(`"${id}" in "${name}" is not a piece id in music.json`);
		for (const id of new Set(list.filter((id, i) => list.indexOf(id) !== i))) problems.push(`"${id}" is in "${name}" twice`);
	}
	for (const [list, count] of [['always', 'alwaysCount'], ['random', 'randomCount']]) {
		const n = home.music?.[count];
		const most = lists[`music.${list}`]?.length;
		if (!Number.isInteger(n) || n < 0) problems.push(`"music.${count}" should be a whole number, 0 or more`);
		else if (n > most) problems.push(`"music.${count}" is ${n}, but "music.${list}" has only ${most} pieces`);
	}
	if (home.recordings?.length > 6) problems.push(`"recordings" has ${home.recordings.length} pieces, but the strings hold 6`);
	if (Array.isArray(lists['music.always']) && Array.isArray(lists['music.random']))
		for (const id of lists['music.always']) if (lists['music.random'].includes(id)) problems.push(`"${id}" is in both "music.always" and "music.random"`);

	stop('home.json', problems);
}
