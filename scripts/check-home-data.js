import { readFileSync } from 'fs';
import { join } from 'path';

const read = (name) => {
	const text = readFileSync(join(process.cwd(), 'static', 'data', name), 'utf8');
	try {
		return JSON.parse(text);
	} catch (error) {
		throw new Error(`static/data/${name} is not valid JSON: ${error.message}`);
	}
};

const categories = ['Large Ensemble', 'Chamber', 'Solo', 'Vocal', 'Open Instrumentation'];

/** Mistakes in music.json that would leave something missing or broken on the site. */
function checkMusic(music, ids) {
	const problems = [];
	const seen = new Set();
	for (const [i, piece] of music.entries()) {
		const name = piece.id ? `"${piece.id}"` : `Piece number ${i + 1}`;
		for (const field of ['id', 'title', 'category', 'date', 'length']) if (!piece[field]) problems.push(`${name} has no "${field}"`);
		if (seen.has(piece.id)) problems.push(`${name} is used by two pieces`);
		seen.add(piece.id);
		if (piece.category && !categories.includes(piece.category)) problems.push(`${name} has the category "${piece.category}", which should be one of: ${categories.join(', ')}`);
		if (piece.length && piece.length.default === undefined && (piece.length.min === undefined || piece.length.max === undefined)) problems.push(`${name} needs a "default" length, or both "min" and "max"`);
		for (const video of piece.videos ?? []) if (typeof video?.url !== 'string') problems.push(`${name} has a video that isn't written as { "title": "...", "url": "..." }`);
		for (const other of piece.otherVersions ?? []) if (!ids.has(other)) problems.push(`${name} lists "${other}" in "otherVersions", which is not a piece id`);
	}
	return problems;
}

const stop = (file, problems) => {
	if (problems.length) throw new Error(`Please fix static/data/${file}:\n${problems.map((p) => `  - ${p}`).join('\n')}\n`);
};

/** Stops the build, with a readable reason, when one of the files in static/data has a mistake in it. */
export function checkHomeData(home = read('home.json'), music = read('music.json'), explore = read('explore.json'), about = read('about.json')) {
	const ids = new Set(music.map((piece) => piece.id));
	stop('music.json', checkMusic(music, ids));
	const strangers = (list) => list.filter((item) => !ids.has(item.piece)).map((item) => `"${item.piece}" is not a piece id in music.json`);
	stop('explore.json', strangers(explore));
	stop('about.json', strangers(about.milestones));

	const problems = [];
	const player = music.find((piece) => piece.id === home.player);
	if (!player?.customRecording?.url) problems.push(`"player" should be the id of a piece with a "customRecording", and "${home.player}" isn't`);
	const film = music.find((piece) => piece.id === home.film?.piece);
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
