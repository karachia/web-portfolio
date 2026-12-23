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

/** Stops the build, with a readable reason, when static/data/home.json has a mistake in it. */
export function checkHomeData(home = read('home.json'), music = read('music.json')) {
	const ids = new Set(music.map((piece) => piece.id));
	const problems = [];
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

	if (problems.length) throw new Error(`Please fix static/data/home.json:\n${problems.map((p) => `  - ${p}`).join('\n')}\n`);
}
