<script lang="ts">
	import { onMount, tick } from 'svelte';
	import { replaceState } from '$app/navigation';
	import { page } from '$app/stores';
	import CinematicFooter from '$lib/components/CinematicFooter.svelte';
	import { baseTitle, duration, forces, matches, offers, searchText, span, years } from '$lib/catalog';
	import { loadMusic, splitTitle } from '$lib/homeData';

	const categoryOrder = ['Large Ensemble', 'Chamber', 'Solo', 'Vocal', 'Open Instrumentation'];
	const lengths: Record<string, { label: string; from: number; to: number }> = {
		'0-5': { label: 'Up to 5 minutes', from: 0, to: 5 },
		'5-10': { label: '5 to 10 minutes', from: 5, to: 10 },
		'10-15': { label: '10 to 15 minutes', from: 10, to: 15 },
		'15': { label: '15 minutes or more', from: 15, to: Infinity }
	};
	const sorts = {
		newest: { label: 'Newest first', by: (a: any, b: any) => b.piece.date.localeCompare(a.piece.date) },
		oldest: { label: 'Oldest first', by: (a: any, b: any) => a.piece.date.localeCompare(b.piece.date) },
		title: { label: 'Title, A to Z', by: (a: any, b: any) => sortTitle(a).localeCompare(sortTitle(b)) },
		shortest: { label: 'Shortest first', by: (a: any, b: any) => middle(a) - middle(b) },
		longest: { label: 'Longest first', by: (a: any, b: any) => middle(b) - middle(a) }
	};
	type Sort = keyof typeof sorts;
	const sortTitle = (row: any) => row.title.latin.replace(/^(the|a|an)\s+/i, '');
	const middle = (row: any) => row.piece.length?.default ?? (row.span[0] + row.span[1]) / 2;

	// The choices live in the address, so a filtered list can be shared and is still there on coming back.
	const params = $page.url.searchParams;
	let query = params.get('q') ?? '';
	let category = params.get('type') ?? '';
	let length = params.get('length') ?? '';
	let listen = params.has('recording');
	let score = params.has('score');
	let sort: Sort = (params.get('sort') ?? '') in sorts ? (params.get('sort') as Sort) : 'newest';
	if (!(length in lengths)) length = '';

	let rows: any[] = [];
	let ready = false;
	let failed = false;

	onMount(async () => {
		try {
			rows = (await loadMusic()).map((piece: any) => ({
				piece,
				title: splitTitle(baseTitle(piece)),
				forces: forces(piece),
				years: years(piece),
				duration: duration(piece.length),
				span: span(piece.length),
				offers: offers(piece),
				text: searchText(piece)
			}));
			if (category && !rows.some((r) => r.piece.category === category)) category = '';
		} catch {
			failed = true;
			return;
		}
		ready = true;
		await tick();
		returnToPlace();
	});

	$: remember(query, category, length, listen, score, sort);
	function remember(..._: unknown[]) {
		if (!ready) return;
		const url = new URL(window.location.href);
		const put = (key: string, value: string) => (value ? url.searchParams.set(key, value) : url.searchParams.delete(key));
		put('q', query.trim());
		put('type', category);
		put('length', length);
		put('recording', listen ? '1' : '');
		put('score', score ? '1' : '');
		put('sort', sort === 'newest' ? '' : sort);
		replaceState(url, {});
	}

	// The list is empty until its data arrives, so going back restores the scroll position after that.
	let place: number | null = null;
	function returnToPlace() {
		if (!ready || place === null) return;
		window.scrollTo({ top: place, behavior: 'instant' });
		place = null;
	}
	export const snapshot = {
		capture: () => window.scrollY,
		restore: (y: number) => {
			place = y;
			returnToPlace();
		}
	};

	// Everything but the category, so each category can show how many pieces it would list.
	$: found = rows.filter(
		(r) =>
			matches(r.text, query) &&
			(!length || (r.span[1] >= lengths[length].from && r.span[0] <= lengths[length].to)) &&
			(!listen || r.offers.audio || r.offers.video) &&
			(!score || r.offers.score)
	);
	$: categories = categoryOrder
		.filter((name) => rows.some((r) => r.piece.category === name))
		.map((name) => ({ name, count: found.filter((r) => r.piece.category === name).length }));
	$: shown = found.filter((r) => !category || r.piece.category === category).sort(sorts[sort].by);
	$: groups = [...shown.reduce((map, r) => map.set(r.title.latin, [...(map.get(r.title.latin) ?? []), r]), new Map<string, any[]>()).values()];
	$: filtered = Boolean(query.trim() || category || length || listen || score);

	function clear() {
		query = category = length = '';
		listen = score = false;
	}
	/** A column heading sorts by that column, and a second press reverses it. */
	const press = (first: Sort, second: Sort = first) => () => (sort = sort === first ? second : first);
</script>

<svelte:head>
	<title>Music Catalog - Sina Karachiani</title>
	<meta name="description" content="Explore the complete music catalog of compositions by Sina Karachiani" />
</svelte:head>

<div class="page">
	<h1>Music</h1>

	<div class="tools" role="search">
		<div class="kinds" role="group" aria-label="Category">
			<button type="button" aria-pressed={!category} on:click={() => (category = '')}>All<span>{found.length}</span></button>
			{#each categories as c}
				<button type="button" class:none={!c.count} aria-pressed={category === c.name} on:click={() => (category = c.name)}>{c.name}<span>{c.count}</span></button>
			{/each}
		</div>
		<div class="fields">
			<label class="search">
				<svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="8.5" cy="8.5" r="5.5" /><path d="m13 13 4.5 4.5" /></svg>
				<input type="search" bind:value={query} placeholder="Title, instrument, or year" aria-label="Search by title, instrument, or year" autocomplete="off" spellcheck="false" />
			</label>
			<select bind:value={length} aria-label="Length">
				<option value="">Any length</option>
				{#each Object.entries(lengths) as [value, l]}<option {value}>{l.label}</option>{/each}
			</select>
			<select class="sort" bind:value={sort} aria-label="Sort">
				{#each Object.entries(sorts) as [value, s]}<option {value}>{s.label}</option>{/each}
			</select>
			<button type="button" class="toggle" aria-pressed={listen} on:click={() => (listen = !listen)}>Has a recording</button>
			<button type="button" class="toggle" aria-pressed={score} on:click={() => (score = !score)}>Score available</button>
		</div>
	</div>

	<p class="status" aria-live="polite">
		{#if filtered && ready && shown.length}
			{shown.length} of {rows.length} pieces <button type="button" on:click={clear}>Clear</button>
		{/if}
	</p>

	{#if failed}
		<div class="empty"><p>The catalog couldn't load. Refresh the page to try again.</p></div>
	{:else if ready && !shown.length}
		<div class="empty">
			<p>Nothing here matches that, yet.</p>
			<div>
				<button type="button" on:click={clear}>Show all music</button>
				<a href="/contact?type=musicCommission">Commission a Piece</a>
			</div>
		</div>
	{:else if ready}
		<div class="columns">
			<button type="button" class:on={sort === 'title'} on:click={press('title')}>Title</button>
			<span>For</span>
			<span></span>
			<button type="button" class:on={sort === 'newest' || sort === 'oldest'} class:up={sort === 'oldest'} on:click={press('newest', 'oldest')}>Year</button>
			<button type="button" class:on={sort === 'shortest' || sort === 'longest'} class:up={sort === 'shortest'} on:click={press('shortest', 'longest')}>Length</button>
		</div>
		<ul class="list">
			{#each groups as versions (versions[0].title.latin)}
				<li>
					{#each versions as r, i (r.piece.id)}
						<a href={`/music/${r.piece.id}`} class:again={i > 0}>
							<span class="title"><span class:hide={i > 0}>{r.title.latin}</span>{#if r.title.persian && !i}<span class="persian" lang="fa" dir="rtl">{r.title.persian}</span>{/if}</span>
							<span class="for">{r.forces}</span>
							<span class="offers">
								{#if r.offers.audio}<span>Audio</span>{/if}
								{#if r.offers.video}<span>Video</span>{/if}
								{#if r.offers.score}<span>Score</span>{/if}
							</span>
							<span class="year">{r.years}</span>
							<span class="length">{r.duration}</span>
						</a>
					{/each}
				</li>
			{/each}
		</ul>
	{/if}
</div>
<div class="foot"><CinematicFooter /></div>

<style>
	.page, .foot { --gutter: clamp(1.25rem, 4.5vw, 4.5rem); --footer: calc(5.5rem + env(safe-area-inset-bottom)); --dim: #a5a3a8; --line: #ffffff1f; position: relative; z-index: 2; background: #0b0b0d; color: #f4f3f1; font-weight: 300; }
	.page { min-height: 100svh; margin-top: -5rem; padding: clamp(7rem, 11vw, 9.5rem) var(--gutter) calc(var(--footer) + clamp(4rem, 8vw, 7rem)); }
	h1 { font-size: clamp(2.6rem, 6vw, 5rem); font-weight: 200; line-height: 1.05; letter-spacing: -0.03em; }
	button { cursor: pointer; }
	a:focus-visible, button:focus-visible, select:focus-visible { outline: 2px solid #fff; outline-offset: 3px; }

	.tools { margin-top: clamp(1.5rem, 3vw, 2.5rem); }
	.kinds { display: flex; flex-wrap: wrap; gap: 0 clamp(1.25rem, 2.4vw, 2.25rem); }
	.kinds button { min-height: 2.75rem; font-size: 1.1rem; color: var(--dim); text-decoration: underline transparent; text-decoration-thickness: 1px; text-underline-offset: 0.45em; transition: color 0.2s, text-decoration-color 0.2s; }
	.kinds span { display: inline-block; margin-left: 0.4em; font-size: 0.8rem; color: var(--dim); }
	.kinds button:hover, .kinds [aria-pressed='true'] { color: #fff; }
	.kinds [aria-pressed='true'] { text-decoration-color: #fff; }
	.kinds .none:not([aria-pressed='true']) { opacity: 0.5; }

	.fields { display: flex; flex-wrap: wrap; gap: 0.75rem; margin-top: 1rem; }
	.search { position: relative; flex: 1 1 18rem; }
	.search svg { position: absolute; left: 1.1rem; top: 50%; width: 1.1rem; transform: translateY(-50%); fill: none; stroke: var(--dim); stroke-width: 1.5; stroke-linecap: round; pointer-events: none; }
	input, select, .toggle { height: 2.75rem; border: 1px solid #ffffff40; border-radius: 999px; background-color: transparent; color: #f4f3f1; font-size: 1rem; font-weight: 400; transition: border-color 0.2s, background-color 0.2s, color 0.2s; }
	input { width: 100%; padding: 0 1.1rem 0 2.9rem; }
	input::placeholder { color: var(--dim); }
	input:focus { border-color: #fff; outline: none; box-shadow: 0 0 0 1px #fff; }
	input::-webkit-search-cancel-button { filter: invert(1) grayscale(1); cursor: pointer; }
	select { padding: 0 2.6rem 0 1.1rem; cursor: pointer; color-scheme: dark; background-image: url("data:image/svg+xml,%3csvg xmlns='http://www.w3.org/2000/svg' fill='none' viewBox='0 0 20 20'%3e%3cpath stroke='%23a5a3a8' stroke-linecap='round' stroke-linejoin='round' stroke-width='1.5' d='M6 8l4 4 4-4'/%3e%3c/svg%3e"); }
	option { background: #1a1a1d; color: #f4f3f1; }
	.toggle { padding: 0 1.25rem; }
	input:hover, select:hover, .toggle:hover { border-color: #ffffff99; }
	.toggle[aria-pressed='true'] { background-color: #f4f3f1; border-color: #f4f3f1; color: #0b0b0d; }

	.status { min-height: 2.75rem; margin-top: 0.75rem; line-height: 2.75rem; color: var(--dim); }
	.status button { height: 2.75rem; padding: 0 0.6rem; color: #f4f3f1; text-decoration: underline; text-decoration-color: #ffffff66; text-underline-offset: 0.35em; }

	.columns, .list a { display: grid; grid-template-columns: minmax(0, 1.25fr) minmax(0, 1fr) 9.5rem 8.5rem 8rem; column-gap: 1.5rem; align-items: baseline; }
	.columns { border-bottom: 1px solid #ffffff40; font-size: 0.875rem; color: var(--dim); }
	.columns button { justify-self: start; min-height: 2.5rem; font-weight: 400; transition: color 0.2s; }
	.columns button:hover, .columns .on { color: #fff; }
	.columns .on::after { content: ''; display: inline-block; width: 0.4em; height: 0.4em; margin-left: 0.5em; border: solid currentColor; border-width: 0 1.5px 1.5px 0; transform: translateY(-0.2em) rotate(45deg); }
	.columns .up::after { transform: translateY(0.05em) rotate(225deg); }
	.columns button:last-child, .length { justify-self: end; }

	.list li { padding: 0.35rem 0; border-bottom: 1px solid var(--line); }
	.list a { padding: 0.5rem 0; transition: opacity 0.25s; }
	.list a.again { padding-top: 0.25rem; }
	.title { font-size: 1.25rem; font-weight: 400; line-height: 1.35; }
	.title > span:first-child { text-decoration: underline transparent; text-decoration-thickness: 1px; text-underline-offset: 0.3em; transition: text-decoration-color 0.25s; }
	.persian { margin-left: 0.6rem; color: var(--dim); }
	.hide { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
	.for { text-decoration: underline transparent; text-underline-offset: 0.35em; text-decoration-thickness: 1px; transition: text-decoration-color 0.25s; }
	.offers { display: flex; gap: 0.9rem; font-size: 0.875rem; color: var(--dim); }
	.year, .length { font-variant-numeric: tabular-nums; color: #cfcdca; white-space: nowrap; }
	/* Pointing at a line lets the others step back, like a spotlight. */
	@media (hover: hover) {
		.list:has(a:hover) a:not(:hover) { opacity: 0.45; }
		.list a:hover .title > span:first-child, .list a.again:hover .for { text-decoration-color: #ffffff99; }
	}

	.empty { padding: clamp(2rem, 6vw, 5rem) 0; }
	.empty p { font-size: clamp(1.5rem, 3vw, 2.25rem); font-weight: 200; }
	.empty div { display: flex; flex-wrap: wrap; gap: 0.75rem; margin-top: 1.75rem; }
	.empty button, .empty a { padding: 0.8rem 1.5rem; border-radius: 999px; background: #f4f3f1; color: #0b0b0d; font-weight: 600; }
	.empty a { background: #000; color: #f4f3f1; box-shadow: inset 0 0 0 1.5px #f4f3f1; }

	@media (min-width: 801px) { .sort { display: none; } }
	@media (max-width: 800px) {
		.page, .foot { --footer: calc(8.5rem + env(safe-area-inset-bottom)); }
		.kinds { flex-wrap: nowrap; margin: 0 calc(-1 * var(--gutter)); padding: 0 var(--gutter); overflow-x: auto; scrollbar-width: none; }
		.kinds button { flex: none; }
		.fields { display: grid; grid-template-columns: 1fr 1fr; gap: 0.6rem; }
		.search { grid-column: 1 / -1; }
		select, .toggle { width: 100%; min-width: 0; padding-left: 0.9rem; font-size: 0.95rem; }
		.toggle { padding: 0; }
		.columns { display: none; }
		.list { border-top: 1px solid var(--line); }
		.list a { grid-template: 'title year' 'for length' 'offers offers' / minmax(0, 1fr) auto; gap: 0.1rem 1rem; }
		.list a.again { grid-template: 'for year' 'offers length' / minmax(0, 1fr) auto; padding-top: 0.5rem; }
		.title { grid-area: title; font-size: 1.15rem; }
		.again .title { display: contents; }
		.for { grid-area: for; color: #cfcdca; }
		.year { grid-area: year; justify-self: end; font-size: 0.9rem; }
		.length { grid-area: length; font-size: 0.9rem; }
		.offers { grid-area: offers; }
		.offers:not(:has(span)) { display: none; }
	}
	@media (prefers-reduced-motion: reduce) { .list a, .title > span:first-child, .for { transition: none; } }
</style>
