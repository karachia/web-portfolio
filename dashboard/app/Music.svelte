<!-- The first tab: every piece on the left, and the form for one of them. -->
<script>
	import { setContext } from 'svelte';
	import { writable } from 'svelte/store';
	import { splitTitle } from '$lib/homeData';
	import { written } from '$lib/catalog';
	import Field from './Field.svelte';
	import PieceList from './PieceList.svelte';
	import { sections } from './fields.js';
	import { api, copy, isEmpty, isObject, same, suggestId } from './tools.js';

	export let data;
	/** Gives the app what the server answered after a change. */
	export let update;
	export let ask;
	export let say;

	const music = writable(data.music);
	const live = writable(false);
	const problems = writable({});
	const own = writable('');
	setContext('form', { music, live, problems, own });
	const waiting = writable({});
	const images = writable(data.images);
	const fresh = writable(Date.now());
	setContext('pictures', { waiting, images, fresh });
	$: $music = data.music;
	$: $images = data.images;

	/** The id of the open piece in the file. Empty for a new one. */
	let was = '';
	let original = null;
	let piece = null;
	let touchedId = false;
	let busy = false;
	let failed = '';
	let area;
	/** A new number starts the form afresh, for another piece. */
	let turn = 0;

	$: $own = was;
	$: $live = !!was && data.live.includes(was);
	export let dirty = false;
	$: dirty = !!piece && (!same(piece, original) || Object.keys($waiting).length > 0);

	function show(next, from, id) {
		for (const w of Object.values($waiting)) URL.revokeObjectURL(w.url);
		$waiting = {};
		$problems = {};
		failed = '';
		piece = next;
		original = from;
		was = id;
		touchedId = !!id;
		turn++;
		opened = {};
		area?.scrollTo(0, 0);
	}
	const open = (id) => show(copy(data.music.find((p) => p.id === id)), copy(data.music.find((p) => p.id === id)), id);

	/** Asks what to do with unsaved changes. False means: stay here. */
	export async function leave() {
		if (!dirty) return true;
		const answer = await ask({ title: 'Save your changes first?', text: `"${piece.title || 'The new piece'}" has changes that aren't saved.`, cancel: 'Keep editing', buttons: [{ label: "Don't save", value: 'drop', look: 'danger' }, { label: 'Save', value: 'save', look: 'main' }] });
		if (answer === 'save') return save();
		if (answer !== 'drop') return false;
		if (was) open(was);
		else show(null, null, '');
		return true;
	}
	async function choose(id) {
		if (id !== was && (await leave())) open(id);
	}
	async function add() {
		if (await leave()) show({ category: '', length: undefined, date: new Date().toLocaleDateString('en-CA') }, null, '');
	}
	async function duplicate() {
		if (!(await leave())) return;
		const next = copy(data.music.find((p) => p.id === was));
		const from = was;
		delete next.heroOnRecordingsPage;
		delete next.performances;
		for (const proxy of next.proxies ?? []) delete proxy.id;
		if (next.score) delete next.score.perusalPages;
		// Versions of a piece belong together.
		next.otherVersions = [from, ...(next.otherVersions ?? [])];
		delete next.id;
		show(next, null, '');
		say('This is the copy. Change what differs, such as "For" and the recordings, and save.');
	}

	function change(key, value) {
		const next = { ...piece };
		if (value === undefined) delete next[key];
		else next[key] = value;
		if (key === 'id') touchedId = !!value;
		if (!touchedId && (key === 'title' || key === 'for')) next.id = freeId(suggestId(next));
		piece = next;
		if ($problems[key]) $problems = { ...$problems, [key]: undefined };
	}
	function freeId(id) {
		let n = 1;
		while (id && data.music.some((p) => p.id === (n > 1 ? id + n : id))) n++;
		return n > 1 ? id + n : id;
	}

	/** Takes out what was left empty, except what was already empty in the file, and keeps the order of the fields. */
	function tidy(now, before) {
		if (Array.isArray(now)) return now.map((x, i) => (isObject(x) ? tidy(x, isObject(before?.[i]) ? before[i] : {}) : x)).filter((x) => !isObject(x) || !isEmpty(x));
		const result = {};
		for (const [key, value] of Object.entries(now)) {
			if (before && same(value, before[key])) result[key] = value;
			else {
				const v = isObject(value) || Array.isArray(value) ? tidy(value, isObject(before?.[key]) || Array.isArray(before?.[key]) ? before[key] : undefined) : value;
				if (v === false ? key === 'showOnRecordingsPage' : !isEmpty(v)) result[key] = v;
			}
		}
		return result;
	}
	function ordered(p) {
		const keys = Object.keys(p).filter((k) => original && k in original);
		for (const key of Object.keys(p).filter((k) => !keys.includes(k)).sort((a, b) => data.template.indexOf(a) - data.template.indexOf(b))) {
			const before = data.template.slice(0, Math.max(0, data.template.indexOf(key))).reverse().find((k) => keys.includes(k));
			keys.splice(before ? keys.indexOf(before) + 1 : data.template.includes(key) ? 0 : keys.length, 0, key);
		}
		return Object.fromEntries(keys.map((k) => [k, p[k]]));
	}

	function check() {
		const found = {};
		for (const field of sections.flatMap((s) => s.fields).filter((f) => f.required)) if (isEmpty(piece[field.key])) found[field.key] = 'This is needed.';
		const { default: usual, min, max } = piece.length ?? {};
		if (!found.length && usual === undefined && (min === undefined || max === undefined)) found.length = 'Fill in both ends of the range.';
		else if (min > max) found.length = 'The first length should be the shorter one.';
		if (!found.id && piece.id !== was && data.music.some((p) => p.id === piece.id)) found.id = 'Another piece already has this address.';
		$problems = found;
		return !Object.keys(found).length;
	}
	export async function save() {
		// A field that is still being typed in counts, too.
		if (area?.contains(document.activeElement)) document.activeElement.blur();
		await Promise.resolve();
		if (busy || !piece) return false;
		if (!dirty) return true;
		failed = '';
		if (!check()) {
			failed = 'Some required fields need your attention.';
			setTimeout(() => area.querySelector('.problem-field')?.scrollIntoView({ block: 'center', behavior: 'smooth' }));
			return false;
		}
		busy = true;
		try {
			const notes = [];
			const result = ordered(tidy(piece, original ?? undefined));
			const used = JSON.stringify(result);
			for (const w of Object.values($waiting)) {
				if (!used.includes(`"${w.name}"`)) continue;
				const { small } = await api(`image?${new URLSearchParams({ section: w.section, name: w.name, file: w.file.name })}`, w.file);
				if (small) notes.push(small.replace(/^.*?\/(\S+) is/, 'The picture $1 is'));
			}
			const linked = {};
			for (const list of ['otherVersions', 'relatedPieces']) {
				const [before, after] = [original?.[list] ?? [], result[list] ?? []];
				linked[list] = { added: after.filter((id) => !before.includes(id)), removed: before.filter((id) => !after.includes(id)) };
			}
			const answer = await api('save', { was, piece: result, hash: data.hash, linked });
			update(answer);
			$fresh = Date.now();
			const top = area?.scrollTop;
			for (const w of Object.values($waiting)) URL.revokeObjectURL(w.url);
			$waiting = {};
			original = copy(result);
			piece = copy(result);
			was = result.id;
			touchedId = true;
			area?.scrollTo(0, top);
			say(['Saved.', ...notes, ...answer.notes].join(' '));
			return true;
		} catch (error) {
			failed = error.message;
			return false;
		} finally {
			busy = false;
		}
	}

	async function remove() {
		try {
			const { fixed, pieces } = await api(`uses?id=${was}`);
			if (fixed.length) return void (await ask({ title: "This piece can't be deleted yet", text: `It is still used in:\n${fixed.map((f) => `- ${f}`).join('\n')}\n\nTake it out there first.`, cancel: 'Close', buttons: [] }));
			const lines = [$live ? 'Its page is on the website, so links to it will stop working once you publish.' : 'It is not on the website yet.'];
			if (pieces.length) lines.push(`It will also be taken off the lists of ${pieces.length === 1 ? 'one other piece' : `${pieces.length} other pieces`}.`);
			if (dirty) lines.push('Your unsaved changes are lost, too.');
			lines.push('Its pictures are kept.');
			if (!(await ask({ title: `Delete "${original.title}", ${written(original)}?`, text: lines.join('\n'), buttons: [{ label: 'Delete', value: 'yes', look: 'danger' }] }))) return;
			update(await api('remove', { id: was, hash: data.hash }));
			show(null, null, '');
			say('Deleted.');
		} catch (error) {
			failed = error.message;
		}
	}
	/** Opened before the wait, or the browser would block it. */
	async function view() {
		const id = was;
		const tab = window.open('', '_blank');
		tab?.document.write('<p style="font:16px sans-serif;color:#aaa;background:#0b0b0d;margin:0;padding:2rem;height:100vh">Starting the local website…</p>');
		try {
			const { url } = await api('site', {});
			if (tab) tab.location = `${url}/music/${id}`;
		} catch (error) {
			tab?.close();
			failed = error.message;
		}
	}
	/** Called when the Flip book tab changed the open piece. */
	export function flipBookChanged(id) {
		if (id !== was || !piece) return;
		const score = data.music.find((p) => p.id === id)?.score;
		piece = { ...piece, score: { ...piece.score, perusalPages: score?.perusalPages } };
		original = { ...original, score: copy(score) };
		if (!Object.keys($waiting).length && same({ ...piece, score: 0 }, { ...original, score: 0 })) open(id);
	}

	const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
	/** A few words beside a closed section. */
	function summary(section, p) {
		const [first] = section.fields;
		const value = p[first.key];
		if (first.type === 'list') return value?.length ? plural(value.length, first.one) : '';
		if (first.key === 'score') return [value?.scoreOptions?.length && plural(value.scoreOptions.length, 'option'), value?.perusalPages && 'flip book'].filter(Boolean).join(', ');
		if (first.key === 'otherVersions') return [value?.length && plural(value.length, 'version'), p.relatedPieces?.length && `${p.relatedPieces.length} related`].filter(Boolean).join(', ');
		return section.fields.some((f) => !isEmpty(p[f.key])) ? 'Filled in' : '';
	}
	const always = ['Basics', 'Cover', 'Program note'];
	/** Sections opened or closed by hand. They stay that way after saving. */
	let opened = {};
	const keys = (e) => {
		if ((e.metaKey || e.ctrlKey) && e.key === 's') {
			e.preventDefault();
			if (area?.offsetParent) save();
		}
	};
</script>

<svelte:window on:keydown={keys} />

<div class="split">
	<PieceList music={data.music} selected={was} {choose} fresh={$fresh}><button type="button" class="button" on:click={add}>New piece</button></PieceList>
	<div class="work" bind:this={area}>
		{#if piece}
			<header>
				<div class="name">
					<h1>{piece.title ? splitTitle(piece.title).latin : 'New piece'}</h1>
					<p class="dim">{was ? written(piece) : 'Not saved yet'}{#if dirty && was}<span>Unsaved changes</span>{:else if was && !$live}<span>Not on the website yet</span>{/if}</p>
				</div>
				<div class="row">
					{#if was}
						<button type="button" class="button" disabled={dirty} title={dirty ? 'Save first' : ''} on:click={view}>View</button>
						<button type="button" class="button" on:click={duplicate}>Duplicate</button>
						<button type="button" class="button danger" on:click={remove}>Delete</button>
					{:else}<button type="button" class="button" on:click={() => show(null, null, '')}>Cancel</button>{/if}
					<button type="button" class="button main" disabled={!dirty || busy} on:click={save}>{busy ? 'Saving…' : 'Save'}</button>
				</div>
			</header>
			<div class="form">
				{#if failed}<p class="problem" role="alert">{failed}</p>{/if}
				<p class="hint">Fields with a red <b class="star">*</b> are required.</p>
				{#key turn}
					{#each sections as section (section.name)}
						<details class="card" open={opened[section.name] ?? always.includes(section.name)} on:toggle={(e) => (opened[section.name] = e.currentTarget.open)}>
							<summary><h2>{section.name}</h2><span class="dim">{summary(section, piece)}</span></summary>
							<div class="fields">
								{#each section.fields as field (field.key)}<Field {field} value={piece[field.key]} set={(v) => change(field.key, v)} />{/each}
							</div>
						</details>
					{/each}
				{/key}
			</div>
		{:else}
			<div class="empty"><p class="dim">Choose a piece on the left, or add a new one.</p></div>
		{/if}
	</div>
</div>

<style>
	header { position: sticky; top: 0; z-index: 2; display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 0.8rem; padding: 0.9rem 1.6rem; border-bottom: 1px solid var(--line); background: #0b0b0d; }
	.name { min-width: 0; }
	h1 { font-size: 1.25rem; }
	.name p { font-size: 0.85rem; }
	.name span { margin-left: 0.7rem; color: #e8c98a; }
	.form { display: grid; gap: 0.9rem; max-width: 58rem; padding: 1.2rem 1.6rem 5rem; }
	.star { color: var(--red); }
	.card { padding: 0; }
	summary { display: flex; align-items: center; gap: 0.7rem; padding: 0.95rem 1.3rem; cursor: pointer; list-style: none; border-radius: inherit; }
	summary::-webkit-details-marker { display: none; }
	summary::after { content: ''; width: 0.45rem; height: 0.45rem; margin: 0 0.2rem 0 auto; border: solid var(--dim); border-width: 0 1.5px 1.5px 0; transform: rotate(45deg) translate(-0.15rem, -0.15rem); transition: transform 0.2s; }
	details[open] > summary span { display: none; }
	details[open] > summary::after { transform: rotate(225deg) translate(-0.1rem, -0.1rem); }
	summary:hover h2 { color: #fff; }
	h2 { font-size: 1.02rem; }
	summary span { font-size: 0.85rem; }
	.fields { display: grid; grid-template-columns: 1fr 1fr; gap: 1.1rem; padding: 0.2rem 1.3rem 1.4rem; }
	.empty { display: grid; place-items: center; height: 100%; }
	@media (max-width: 1000px) { .fields { grid-template-columns: minmax(0, 1fr); } }
</style>
