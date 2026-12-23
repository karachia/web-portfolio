<script lang="ts">
	import { onMount, tick } from 'svelte';
	import { replaceState } from '$app/navigation';
	import { page } from '$app/stores';
	import CinematicFooter from '$lib/components/CinematicFooter.svelte';
	import PlayerModal from '$lib/components/PlayerModal.svelte';
	import { baseTitle, duration, forces, hasScore, lights, matches, searchText, sources, span, years } from '$lib/catalog';
	import { coverOf, loadMusic, splitTitle } from '$lib/homeData';

	const categoryOrder = ['Large Ensemble', 'Chamber', 'Solo', 'Vocal', 'Open Instrumentation'];
	const lengths: Record<string, { label: string; from: number; to: number }> = {
		'0-5': { label: 'Up to 5 min', from: 0, to: 5 },
		'5-10': { label: '5 to 10 min', from: 5, to: 10 },
		'10-15': { label: '10 to 15 min', from: 10, to: 15 },
		'15-up': { label: '15 min or more', from: 15, to: Infinity }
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
	let byCategory = params.get('view') === 'category';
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
				plays: sources(piece)[0]?.kind,
				score: hasScore(piece),
				thumb: piece.thumb ?? coverOf(piece),
				light: lights[piece.category],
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

	$: remember(query, category, length, listen, score, sort, byCategory);
	function remember(..._: unknown[]) {
		if (!ready) return;
		const url = new URL(window.location.href);
		const put = (key: string, value: string) => (value ? url.searchParams.set(key, value) : url.searchParams.delete(key));
		put('q', query.trim());
		put('type', category);
		put('length', length);
		put('recording', listen ? '1' : '');
		put('score', score ? '1' : '');
		put('view', byCategory ? 'category' : '');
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
			(!listen || r.plays) &&
			(!score || r.score)
	);
	$: categories = categoryOrder
		.filter((name) => rows.some((r) => r.piece.category === name))
		.map((name) => ({ name, count: found.filter((r) => r.piece.category === name).length }));
	$: shown = found.filter((r) => !category || r.piece.category === category).sort(sorts[sort].by);
	const group = (list: any[]): any[][] => [...list.reduce((map, r) => map.set(r.title.latin, [...(map.get(r.title.latin) ?? []), r]), new Map<string, any[]>()).values()];
	$: sections = byCategory
		? categoryOrder.map((name) => ({ name, groups: group(shown.filter((r) => r.piece.category === name)) })).filter((s) => s.groups.length)
		: [{ name: '', groups: group(shown) }];
	$: filtered = Boolean(query.trim() || category || length || listen || score);

	function clear() {
		query = category = length = '';
		listen = score = false;
	}
	// The filters panel, and a removable tag for each filter in use.
	let open = false;
	let filterBox: HTMLElement;
	let filterButton: HTMLButtonElement;
	$: used = [
		category && { label: category, off: () => (category = '') },
		length && { label: lengths[length].label, off: () => (length = '') },
		listen && { label: 'Has a recording', off: () => (listen = false) },
		score && { label: 'Score available', off: () => (score = false) }
	].filter(Boolean) as { label: string; off: () => void }[];
	function pressAway(e: MouseEvent) {
		if (open && !filterBox.contains(e.target as Node)) open = false;
	}
	function escape(e: KeyboardEvent) {
		if (e.key !== 'Escape' || !open) return;
		open = false;
		filterButton.focus();
	}

	let playing: any = null;
	// The category being pointed at, or filtered to: its stage light comes up.
	let pointed = '';
	$: lit = pointed || category;

	// PREVIEW ONLY: compare the list with and without thumbnails, then remove.
	let thumbs = params.get('thumbs') !== 'off';

	/** A column heading sorts by that column, and a second press reverses it. */
	const press = (first: Sort, second: Sort = first) => () => (sort = sort === first ? second : first);
</script>

<svelte:head>
	<title>Music Catalog - Sina Karachiani</title>
	<meta name="description" content="Explore the complete music catalog of compositions by Sina Karachiani" />
</svelte:head>

<svelte:window on:pointerdown={pressAway} on:keydown={escape} />

<div class="page" class:thumbs>
	<div class="lights" class:any={lit} aria-hidden="true">
		{#each categories as c, i}<i class:lit={lit === c.name} style={`--light:${lights[c.name]};--i:${i}`}><b></b></i>{/each}
	</div>

	<div class="top">
		<h1>Music</h1>
		<div class="views" class:second={byCategory} role="group" aria-label="View">
			<button type="button" aria-pressed={!byCategory} on:click={() => (byCategory = false)}>Full list</button>
			<button type="button" aria-pressed={byCategory} on:click={() => (byCategory = true)}>By category</button>
		</div>
	</div>

	<div class="tools" role="search">
		<label class="search">
			<svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="8.5" cy="8.5" r="5.5" /><path d="m13 13 4.5 4.5" /></svg>
			<input type="search" bind:value={query} placeholder="Title, instrument, or year" aria-label="Search by title, instrument, or year" autocomplete="off" spellcheck="false" />
		</label>
		<div class="filters" bind:this={filterBox}>
			<button type="button" class="round" class:used={used.length} bind:this={filterButton} aria-expanded={open} aria-controls="filters" aria-label={used.length ? `Filters, ${used.length} in use` : 'Filters'} title="Filters" on:click={() => (open = !open)}>
				<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M2.5 6h7M14.5 6h3M2.5 14h3M10.5 14h7" /><circle cx="12" cy="6" r="2.25" /><circle cx="8" cy="14" r="2.25" /></svg>
				{#if used.length}<span>{used.length}</span>{/if}
			</button>
			{#if open}
				<div class="panel" id="filters">
					<fieldset>
						<legend>Category</legend>
						{#each categories as c}
							<button type="button" class:none={!c.count} aria-pressed={category === c.name} style={`--light:${lights[c.name]}`} on:click={() => (category = category === c.name ? '' : c.name)}>{c.name}<small>{c.count}</small></button>
						{/each}
					</fieldset>
					<fieldset>
						<legend>Length</legend>
						{#each Object.entries(lengths) as [value, l]}
							<button type="button" aria-pressed={length === value} on:click={() => (length = length === value ? '' : value)}>{l.label}</button>
						{/each}
					</fieldset>
					<fieldset>
						<legend>Only show pieces with</legend>
						<button type="button" aria-pressed={listen} on:click={() => (listen = !listen)}>A recording</button>
						<button type="button" aria-pressed={score} on:click={() => (score = !score)}>A score</button>
					</fieldset>
				</div>
			{/if}
		</div>
		<select bind:value={sort} aria-label="Sort">
			{#each Object.entries(sorts) as [value, s]}<option {value}>{s.label}</option>{/each}
		</select>
	</div>

	<div class="status">
		<p aria-live="polite">{#if filtered && ready && shown.length}{shown.length} of {rows.length} pieces{/if}</p>
		{#each used as u}
			<button type="button" class="tag" aria-label={`Remove filter: ${u.label}`} on:click={u.off}>{u.label}<svg viewBox="0 0 20 20" aria-hidden="true"><path d="m5 5 10 10M15 5 5 15" /></svg></button>
		{/each}
		{#if filtered && shown.length}<button type="button" class="clear" on:click={clear}>Clear</button>{/if}
	</div>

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
			<button type="button" class="c-title" class:on={sort === 'title'} on:click={press('title')}>Title</button>
			<span>For</span>
			<span></span>
			<button type="button" class:on={sort === 'newest' || sort === 'oldest'} class:up={sort === 'oldest'} on:click={press('newest', 'oldest')}>Year</button>
			<button type="button" class:on={sort === 'shortest' || sort === 'longest'} class:up={sort === 'shortest'} on:click={press('shortest', 'longest')}>Length</button>
		</div>
		<!-- svelte-ignore a11y_no_static_element_interactions -->
		<div class="lists" on:pointerleave={() => (pointed = '')}>
			{#each sections as section (section.name)}
				{#if section.name}<h2 style={`--light:${lights[section.name]}`}>{section.name}</h2>{/if}
				<ul class="list">
					{#each section.groups as versions (versions[0].title.latin)}
						<li>
							{#if thumbs}
								<span class="thumb" style={`--light:${versions[0].light}`}>{#if versions[0].thumb}<img src={versions[0].thumb} alt="" width="48" height="48" loading="lazy" />{/if}</span>
							{/if}
							{#each versions as r, i (r.piece.id)}
								<div class="row" class:again={i > 0} style={`--light:${r.light}`} on:pointerenter={(e) => e.pointerType === 'mouse' && (pointed = r.piece.category)}>
									<span class="title">
										{#if !i}
											<a href={`/music/${r.piece.id}`}>{r.title.latin}{#if r.title.persian}<span class="persian" lang="fa" dir="rtl">{r.title.persian}</span>{/if}</a>
											{#if r.plays && versions.length === 1}
												<button type="button" class="play" aria-label={`Play ${r.title.latin}`} on:click={() => (playing = r)}><svg viewBox="0 0 12 12" aria-hidden="true"><path d="M3.5 2v8l6.5-4z" /></svg></button>
											{/if}
										{/if}
									</span>
									<span class="for" class:scored={r.score}>
										{#if i}<a href={`/music/${r.piece.id}`}><span class="hide">{r.title.latin}, </span>{r.forces}</a>{:else}<span>{r.forces}</span>{/if}
										{#if r.plays && versions.length > 1}
											<button type="button" class="play" aria-label={`Play ${r.title.latin}, ${r.forces}`} on:click={() => (playing = r)}><svg viewBox="0 0 12 12" aria-hidden="true"><path d="M3.5 2v8l6.5-4z" /></svg></button>
										{/if}
									</span>
									<span class="score">{r.score ? 'Score' : ''}</span>
									<span class="year">{r.years}</span>
									<span class="length">{r.duration}</span>
								</div>
							{/each}
						</li>
					{/each}
				</ul>
			{/each}
		</div>
	{/if}
</div>
<div class="foot"><CinematicFooter /></div>

{#if playing}<PlayerModal piece={playing.piece} light={playing.light} on:close={() => (playing = null)} />{/if}

<!-- PREVIEW ONLY -->
<div class="compare">Thumbnails <button type="button" aria-pressed={thumbs} on:click={() => (thumbs = true)}>On</button><button type="button" aria-pressed={!thumbs} on:click={() => (thumbs = false)}>Off</button></div>

<style>
	.page, .foot { --gutter: clamp(1.25rem, 4.5vw, 4.5rem); --footer: calc(5.5rem + env(safe-area-inset-bottom)); --dim: #a5a3a8; --line: #ffffff1f; position: relative; z-index: 2; background: #0b0b0d; color: #f4f3f1; font-weight: 300; }
	.page { min-height: 100svh; margin-top: -5rem; padding: clamp(7rem, 11vw, 9.5rem) var(--gutter) calc(var(--footer) + clamp(4rem, 8vw, 7rem)); }
	h1 { font-size: clamp(2.6rem, 6vw, 5rem); font-weight: 200; line-height: 1.05; letter-spacing: -0.03em; }
	button { cursor: pointer; }
	a:focus-visible, button:focus-visible, select:focus-visible { outline: 2px solid #fff; outline-offset: 3px; }

	/* Stage lights over the title, one per category. Pointing at a piece brings up its light. */
	.lights { position: absolute; inset: 0 0 auto; height: min(38rem, 90vw); overflow: hidden; pointer-events: none; -webkit-mask-image: linear-gradient(#000 35%, transparent); mask-image: linear-gradient(#000 35%, transparent); }
	.lights i { position: absolute; top: -5rem; left: calc(30% + var(--i) * 17%); width: 24rem; height: 46rem; margin-left: -12rem; filter: blur(22px); mix-blend-mode: screen; opacity: 0.5; transform-origin: 50% 0; transform: rotate(calc(24deg - var(--i) * 13deg)); transition: opacity 0.7s; animation: sway 14s calc(var(--i) * -4.3s) ease-in-out infinite alternate; }
	.lights b { position: absolute; inset: 0; background: linear-gradient(var(--light), color-mix(in srgb, var(--light) 35%, transparent) 45%, transparent 88%); clip-path: polygon(47% 0, 53% 0, 88% 100%, 12% 100%); }
	.lights.any i { opacity: 0.14; }
	.lights.any .lit { opacity: 0.8; }
	@keyframes sway { from { rotate: -4deg; } to { rotate: 4deg; } }
	.top, .tools, .status, .columns, .lists, .empty { position: relative; }
	.tools { z-index: 3; }

	.top { display: flex; flex-wrap: wrap; align-items: end; justify-content: space-between; gap: 1.25rem 2rem; }
	/* The original design's sliding pill. */
	.views { position: relative; display: grid; grid-template-columns: 1fr 1fr; padding: 0.3rem; border-radius: 999px; background: rgb(20 20 23 / 0.7); box-shadow: inset 0 0 0 1px #ffffff33; -webkit-backdrop-filter: blur(12px); backdrop-filter: blur(12px); }
	.views::before { content: ''; position: absolute; inset: 0.3rem 50% 0.3rem 0.3rem; border-radius: 999px; background: #f4f3f1; transition: transform 0.3s cubic-bezier(0.3, 0.9, 0.3, 1); }
	.views.second::before { transform: translateX(100%); }
	.views button { position: relative; min-width: 8rem; height: 2.4rem; padding: 0 1.1rem; border-radius: 999px; font-weight: 500; color: #cfcdca; transition: color 0.3s; }
	.views button:hover { color: #fff; }
	.views [aria-pressed='true'], .views [aria-pressed='true']:hover { color: #0b0b0d; }

	.tools { display: flex; gap: 0.75rem; margin-top: clamp(1.5rem, 3vw, 2.25rem); }
	.search { position: relative; flex: 1; min-width: 0; }
	.search svg { position: absolute; z-index: 1; left: 1.1rem; top: 50%; width: 1.1rem; transform: translateY(-50%); stroke: var(--dim); pointer-events: none; }
	.search svg, .round svg, .tag svg { fill: none; stroke-width: 1.5; stroke-linecap: round; }
	input, select, .round { height: 2.75rem; border: 1px solid #ffffff40; border-radius: 999px; background-color: rgb(15 15 18 / 0.7); color: #f4f3f1; font-size: 1rem; font-weight: 400; transition: border-color 0.2s; }
	input { width: 100%; padding: 0 1.1rem 0 2.9rem; }
	input::placeholder { color: #b5b3b8; }
	input:focus { border-color: #fff; outline: none; box-shadow: 0 0 0 1px #fff; }
	input::-webkit-search-cancel-button { filter: invert(1) grayscale(1); cursor: pointer; }
	select { width: auto; padding: 0 2.6rem 0 1.1rem; cursor: pointer; color-scheme: dark; background-image: url("data:image/svg+xml,%3csvg xmlns='http://www.w3.org/2000/svg' fill='none' viewBox='0 0 20 20'%3e%3cpath stroke='%23cfcdca' stroke-linecap='round' stroke-linejoin='round' stroke-width='1.5' d='M6 8l4 4 4-4'/%3e%3c/svg%3e"); }
	option { background: #1a1a1d; color: #f4f3f1; }
	input:hover, select:hover, .round:hover { border-color: #ffffff99; }

	.filters { position: relative; }
	.round { position: relative; display: grid; place-items: center; width: 2.75rem; }
	.round svg { width: 1.25rem; stroke: currentColor; }
	.round.used, .round[aria-expanded='true'] { border-color: #f4f3f1; }
	.round span { position: absolute; top: -0.35rem; right: -0.35rem; display: grid; place-items: center; min-width: 1.25rem; height: 1.25rem; border-radius: 999px; background: #f4f3f1; color: #0b0b0d; font-size: 0.75rem; font-weight: 700; }
	.panel { position: absolute; top: calc(100% + 0.6rem); right: 0; width: min(25rem, 100vw - 2 * var(--gutter)); padding: 1.4rem 1.5rem 1.5rem; border-radius: 1rem; background: #17171a; box-shadow: 0 0 0 1px #ffffff26, 0 1.5rem 4rem #000c; animation: drop 0.18s ease-out; }
	@keyframes drop { from { opacity: 0; transform: translateY(-6px); } }
	fieldset { display: flex; flex-wrap: wrap; gap: 0.5rem; }
	fieldset + fieldset { margin-top: 1.4rem; }
	legend { margin-bottom: 0.6rem; font-size: 0.9rem; color: var(--dim); }
	.panel button { --light: #f4f3f1; min-height: 2.5rem; padding: 0 1rem; border-radius: 999px; box-shadow: inset 0 0 0 1px #ffffff33; font-weight: 400; transition: background 0.2s, box-shadow 0.2s; }
	.panel button:hover { box-shadow: inset 0 0 0 1px var(--light); }
	.panel [aria-pressed='true'] { background: var(--light); color: #0b0b0d; font-weight: 500; }
	.panel .none:not([aria-pressed='true']) { opacity: 0.5; }
	small { margin-left: 0.4em; font-size: 0.8em; opacity: 0.75; }

	.status { display: flex; flex-wrap: wrap; align-items: center; gap: 0.5rem; min-height: 2.75rem; margin-top: 0.75rem; color: var(--dim); }
	.status p:not(:empty) { margin-right: 0.5rem; }
	.tag { display: flex; align-items: center; gap: 0.4rem; min-height: 2rem; padding: 0 0.6rem 0 0.9rem; border-radius: 999px; background: #ffffff1a; color: #f4f3f1; font-size: 0.9rem; }
	.tag:hover { background: #ffffff33; }
	.tag svg { width: 0.9rem; stroke: currentColor; }
	.clear { height: 2.75rem; padding: 0 0.6rem; color: #f4f3f1; text-decoration: underline; text-decoration-color: #ffffff66; text-underline-offset: 0.35em; }

	.columns, .row { display: grid; grid-template-columns: minmax(0, 1.25fr) minmax(0, 1fr) 4rem 8.5rem 8rem; column-gap: 1.5rem; align-items: center; }
	.thumbs .columns, .thumbs li { padding-left: 4.5rem; }
	.columns { border-bottom: 1px solid #ffffff40; font-size: 0.875rem; color: var(--dim); }
	.columns button { justify-self: start; min-height: 2.5rem; font-weight: 400; transition: color 0.2s; }
	.columns button:hover, .columns .on { color: #fff; }
	.columns .on::after { content: ''; display: inline-block; width: 0.4em; height: 0.4em; margin-left: 0.5em; border: solid currentColor; border-width: 0 1.5px 1.5px 0; transform: translateY(-0.2em) rotate(45deg); }
	.columns .up::after { transform: translateY(0.05em) rotate(225deg); }
	.columns button:last-child, .length { justify-self: end; }

	h2 { margin-top: 3.5rem; padding-bottom: 0.75rem; border-bottom: 1px solid color-mix(in srgb, var(--light) 60%, transparent); font-size: clamp(1.6rem, 2.6vw, 2.1rem); font-weight: 200; letter-spacing: -0.015em; color: var(--light); }
	h2:first-child { margin-top: 2rem; }
	li { position: relative; padding: 0.4rem 0; border-bottom: 1px solid var(--line); }
	.thumb { position: absolute; left: 0; top: 0.4rem; width: 3rem; height: 3rem; border-radius: 0.3rem; overflow: hidden; background: repeating-linear-gradient(transparent 0 5px, color-mix(in srgb, var(--light) 45%, transparent) 5px 6px) 0 8px / 100% 30px no-repeat #17171a; }
	.thumb img { width: 100%; height: 100%; object-fit: cover; }
	/* The whole row opens the piece: its link is stretched over it, and the play button sits on top. */
	.row { position: relative; min-height: 3rem; transition: opacity 0.25s; }
	.row.again { min-height: 2.5rem; }
	.row a::after { content: ''; position: absolute; inset: 0; }
	.title, .for { display: flex; align-items: center; gap: 0.75rem; min-width: 0; }
	.title { font-size: 1.25rem; font-weight: 400; line-height: 1.3; }
	.title a, .for a { transition: color 0.25s; }
	.persian { margin-left: 0.6rem; color: var(--dim); }
	.hide { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
	.play { position: relative; z-index: 1; flex: none; display: grid; place-items: center; width: 1.75rem; height: 1.75rem; border-radius: 50%; color: var(--light); box-shadow: inset 0 0 0 1.25px color-mix(in srgb, var(--light) 70%, transparent); transition: background 0.2s, color 0.2s, transform 0.2s; }
	.play::before { content: ''; position: absolute; inset: -0.5rem; }
	.play svg { width: 0.8rem; fill: currentColor; }
	.play:hover { background: var(--light); color: #0b0b0d; transform: scale(1.12); }
	.score { font-size: 0.875rem; color: var(--dim); }
	.year, .length { font-variant-numeric: tabular-nums; color: #cfcdca; white-space: nowrap; }
	/* Pointing at a line lets the others step back, and its own takes on its light. */
	@media (hover: hover) {
		.lists:has(.row:hover) .row:not(:hover) { opacity: 0.5; }
		.row:hover a { color: var(--light); }
	}

	.empty { padding: clamp(2rem, 6vw, 5rem) 0; }
	.empty p { font-size: clamp(1.5rem, 3vw, 2.25rem); font-weight: 200; }
	.empty div { display: flex; flex-wrap: wrap; gap: 0.75rem; margin-top: 1.75rem; }
	.empty button, .empty a { padding: 0.8rem 1.5rem; border-radius: 999px; background: #f4f3f1; color: #0b0b0d; font-weight: 600; }
	.empty a { background: #000; color: #f4f3f1; box-shadow: inset 0 0 0 1.5px #f4f3f1; }

	.compare { position: fixed; right: 1rem; bottom: 1rem; z-index: 60; display: flex; align-items: center; gap: 0.25rem; padding: 0.3rem 0.4rem 0.3rem 0.9rem; border-radius: 999px; background: #1c1c20; box-shadow: 0 0 0 1px #ffffff33; color: #cfcdca; font-size: 0.8rem; }
	.compare button { padding: 0.35rem 0.7rem; border-radius: 999px; }
	.compare [aria-pressed='true'] { background: #f4f3f1; color: #0b0b0d; }

	@media (max-width: 800px) {
		.page, .foot { --footer: calc(8.5rem + env(safe-area-inset-bottom)); }
		.lights i { width: 15rem; margin-left: -7.5rem; height: 30rem; left: calc(14% + var(--i) * 24%); }
		.views { width: 100%; }
		.tools { flex-wrap: wrap; gap: 0.6rem; }
		.search { flex: 1 0 calc(100% - 3.5rem); order: 0; width: calc(100% - 3.5rem); }
		.search { flex: 1 1 0; }
		select { order: 3; width: 100%; }
		.columns { display: none; }
		.list { border-top: 1px solid var(--line); }
		h2 + .list { border-top: 0; }
		.thumbs li { padding-left: 4rem; }
		.thumb { top: 0.85rem; }
		li { padding: 0.75rem 0; }
		.row { grid-template: 'title year' 'for length' / minmax(0, 1fr) auto; gap: 0.1rem 1rem; min-height: 0; }
		.row.again { grid-template: 'for year' '. length' / minmax(0, 1fr) auto; min-height: 0; margin-top: 0.75rem; }
		.title { grid-area: title; font-size: 1.15rem; }
		.again .title, .score { display: none; }
		.for { grid-area: for; color: #cfcdca; }
		.scored::after { content: 'Score'; font-size: 0.875rem; color: var(--dim); }
		.year { grid-area: year; justify-self: end; font-size: 0.9rem; }
		.length { grid-area: length; font-size: 0.9rem; }
	}
	@media (prefers-reduced-motion: reduce) {
		.lights i, .panel { animation: none; }
		.row, .views::before, .play { transition: none; }
	}
</style>
