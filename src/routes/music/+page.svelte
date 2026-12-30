<script lang="ts">
	import { onDestroy, onMount, tick } from 'svelte';
	import { replaceState } from '$app/navigation';
	import { page } from '$app/stores';
	import CinematicFooter from '$lib/components/CinematicFooter.svelte';
	import Tabs from '$lib/components/Tabs.svelte';
	import PerusalViewer from '$lib/components/PerusalViewer.svelte';
	import PlayerModal from '$lib/components/PlayerModal.svelte';
	import { duration, forces, hasScore, lights, matches, scorePreview, searchText, shortest, sources, written, years } from '$lib/catalog';
	import { loadMusic, pieceLink, proxiesOf, splitTitle } from '$lib/homeData';
	import { coverOf } from '$lib/images';

	const categoryOrder = ['Large Ensemble', 'Chamber', 'Solo', 'Vocal', 'Open Instrumentation'];
	const lengths: Record<string, { label: string; from: number; to: number }> = {
		'0-5': { label: 'Up to 5 min', from: 0, to: 5 },
		'5-10': { label: '5 to 10 min', from: 5, to: 10 },
		'10-15': { label: '10 to 15 min', from: 10, to: 15 },
		'15-up': { label: '15 min or more', from: 15, to: Infinity }
	};
	/** By the category and subcategory in music.json, so new pieces join by themselves. */
	const groups: Record<string, { label: string; category: string; subcategory: string }> = {
		'solo-piano': { label: 'Solo pianos', category: 'Solo', subcategory: 'Piano' },
		duo: { label: 'Duos', category: 'Chamber', subcategory: 'Duo' }
	};
	const sorts = {
		newest: { label: 'Newest', by: (a: any, b: any) => b.piece.date.localeCompare(a.piece.date) },
		oldest: { label: 'Oldest', by: (a: any, b: any) => a.piece.date.localeCompare(b.piece.date) },
		title: { label: 'Title A–Z', by: (a: any, b: any) => sortTitle(a).localeCompare(sortTitle(b)) },
		shortest: { label: 'Shortest', by: (a: any, b: any) => a.minutes - b.minutes },
		longest: { label: 'Longest', by: (a: any, b: any) => b.minutes - a.minutes }
	};
	type Sort = keyof typeof sorts;
	const sortTitle = (row: any) => row.title.latin.replace(/^(the|a|an)\s+/i, '');

	// The choices live in the address, so a filtered list can be shared and is still there on coming back.
	const params = $page.url.searchParams;
	let query = params.get('q') ?? '';
	let category = params.get('type') ?? '';
	let length = params.get('length') ?? '';
	let only = params.get('only') ?? '';
	let listen = params.has('recording');
	let score = params.has('score');
	let view = params.get('view') === 'category' ? 'By category' : 'Full list';
	$: byCategory = view === 'By category';
	let sort: Sort = (params.get('sort') ?? '') in sorts ? (params.get('sort') as Sort) : 'newest';
	if (!(length in lengths)) length = '';
	if (!(only in groups)) only = '';
	function pick(name: string) {
		only = only === name ? '' : name;
		// Another category chosen earlier would leave nothing to show.
		if (only && category !== groups[only].category) category = '';
	}

	let rows: any[] = [];
	let ready = false;
	let failed = false;

	onMount(async () => {
		try {
			rows = (await loadMusic()).map((piece: any) => ({
				piece,
				title: splitTitle(piece.title),
				forces: forces(piece),
				years: years(piece),
				minutes: shortest(piece.length) ?? 0,
				duration: duration({ default: shortest(piece.length) }),
				plays: sources(piece)[0]?.kind,
				score: hasScore(piece),
				preview: scorePreview(piece),
				thumb: coverOf(piece, 240),
				light: lights[piece.category],
				text: searchText(piece),
				proxies: proxiesOf(piece).map((proxy, i) => {
					const own = piece.proxies[i];
					return {
						piece: proxy,
						title: splitTitle(own.title),
						forces: own.format || own.for || '',
						years: own.date ? years(own) : '',
						minutes: shortest(own.length),
						duration: own.length ? duration({ default: shortest(own.length) }) : '',
						plays: sources(proxy)[0]?.kind,
						light: lights[piece.category],
						// Also found by the words of its piece, so searching for a suite lists all of it.
						text: searchText(piece) + searchText({ ...own, date: proxy.date })
					};
				})
			}));
			if (category && !rows.some((r) => r.piece.category === category)) category = '';
		} catch {
			failed = true;
			return;
		}
		ready = true;
		await tick();
		document.querySelector('.kinds [aria-pressed="true"]')?.scrollIntoView({ block: 'nearest', inline: 'center' });
		returnToPlace();
	});

	$: remember(query, category, length, only, listen, score, sort, byCategory);
	function remember(..._: unknown[]) {
		if (!ready) return;
		const url = new URL(window.location.href);
		const put = (key: string, value: string) => (value ? url.searchParams.set(key, value) : url.searchParams.delete(key));
		put('q', query.trim());
		put('type', category);
		put('length', length);
		put('only', only);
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
	// A piece is also listed when only some of its proxies fit, with just those under it. Proxies never count as pieces.
	$: inLength = (r: any) => !length || (r.minutes >= lengths[length].from && r.minutes <= lengths[length].to);
	$: fits = (r: any) => matches(r.text, query) && inLength(r) && (!listen || r.plays);
	$: found = rows
		.filter((r) => (!only || (r.piece.category === groups[only].category && r.piece.subcategory === groups[only].subcategory)) && (!score || r.score))
		.map((r) => ({ ...r, proxies: r.proxies.filter(fits), outside: !inLength(r) }))
		.filter((r) => fits(r) || r.proxies.length);
	$: categories = categoryOrder
		.filter((name) => rows.some((r) => r.piece.category === name))
		.map((name) => ({ name, count: found.filter((r) => r.piece.category === name).length }));
	$: shown = found.filter((r) => !category || r.piece.category === category).sort(sorts[sort].by);
	const group = (list: any[]): any[][] => [...list.reduce((map, r) => map.set(r.title.latin, [...(map.get(r.title.latin) ?? []), r]), new Map<string, any[]>()).values()];
	$: sections = byCategory
		? categoryOrder.map((name) => ({ name, groups: group(shown.filter((r) => r.piece.category === name)) })).filter((s) => s.groups.length)
		: [{ name: '', groups: group(shown) }];
	$: filtered = Boolean(query.trim() || category || length || only || listen || score);

	function clear() {
		query = category = length = only = '';
		listen = score = false;
	}
	// The filters panel, and a removable tag for each filter in use.
	let open = false;
	let filterBox: HTMLElement;
	let filterButton: HTMLButtonElement;
	// Large screens have room for length beside the sort menu; smaller ones keep it in the panel.
	let innerWidth = window.innerWidth;
	$: wide = innerWidth > 800;
	$: used = [
		!wide && length && { label: lengths[length].label, off: () => (length = '') },
		only && { label: groups[only].label, off: () => (only = '') },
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
	/** The piece whose flip book is open. */
	let perusing: any = null;
	// The piece in question is the one under the mouse or keyboard focus or, until a mouse is used, the one
	// nearest mid-screen. Its row glows at once. The lights hang above the screen, and the one for its
	// category swings round only after things have been still for a moment, so quick movements don't stir them.
	type Spot = { row: HTMLElement; id: string; category: string };
	let spot: Spot | null = null;
	let target: Spot | null = null;
	let aim = '';
	let mouse = false;
	let scrollY = 0;
	let lamps: HTMLElement;
	let timer: ReturnType<typeof setTimeout>;
	onDestroy(() => clearTimeout(timer));

	const moving = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
	$: lit = moving ? target?.category || category : '';
	$: shown, byCategory, clearSpot();

	function clearSpot() {
		clearTimeout(timer);
		spot = target = null;
	}
	function point(row: HTMLElement, id: string, kind: string) {
		if (spot?.row === row) return;
		spot = { row, id, category: kind };
		settle();
	}
	function leave() {
		spot = null;
		settle();
	}
	function settle() {
		clearTimeout(timer);
		if (moving) timer = setTimeout(follow, 200);
	}
	function follow() {
		target = spot;
		if (!target) return;
		const lamp = lamps?.querySelector<HTMLElement>(`[data-kind="${target.category}"]`);
		if (!lamp) return;
		const row = target.row.getBoundingClientRect();
		const dx = row.left + Math.min(130, row.width / 3) - lamp.offsetLeft - lamp.offsetWidth / 2;
		const dy = row.top + row.height / 2 - lamp.offsetTop;
		aim = `rotate(${Math.atan2(-dx, dy)}rad) scaleY(${Math.max(0.3, (Math.hypot(dx, dy) * 1.2) / lamp.offsetHeight)})`;
	}
	let queued = false;
	function scrolled() {
		settle();
		if (queued || mouse) return;
		queued = true;
		requestAnimationFrame(() => {
			queued = false;
			if (window.scrollY < 60) return leave();
			const middle = window.innerHeight * 0.45;
			let best: HTMLElement | null = null;
			let gap = Infinity;
			for (const row of document.querySelectorAll<HTMLElement>('.row')) {
				const r = row.getBoundingClientRect();
				const away = Math.abs((r.top + r.bottom) / 2 - middle);
				if (away < gap) [best, gap] = [row, away];
			}
			if (best && gap < 160) point(best, best.dataset.id!, best.dataset.kind!);
			else leave();
		});
	}

	/** A column heading sorts by that column, and a second press reverses it. */
	const press = (first: Sort, second: Sort = first) => () => (sort = sort === first ? second : first);
</script>

<svelte:window bind:scrollY bind:innerWidth on:scroll={scrolled} on:resize={settle} on:pointermove={(e) => e.pointerType === 'mouse' && (mouse = true)} on:pointerdown={pressAway} on:keydown={escape} />

<div class="page" class:loading={!ready && !failed}>
	<div class="lights" class:any={lit} class:away={scrollY > 200} bind:this={lamps} aria-hidden="true">
		{#each categories as c, i}<i class:lit={lit === c.name} data-kind={c.name} style={`--light:${lights[c.name]};--i:${i};${target?.category === c.name ? `transform:${aim}` : ''}`}><b></b></i>{/each}
	</div>

	<div class="controls" role="search">
		<h1>Music</h1>
		<label class="search">
			<svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="8.5" cy="8.5" r="5.5" /><path d="m13 13 4.5 4.5" /></svg>
			<input type="search" bind:value={query} placeholder="Title, instrument, or year" aria-label="Search by title, instrument, or year" autocomplete="off" spellcheck="false" />
		</label>
		<div class="views"><Tabs label="View" options={['Full list', 'By category']} bind:value={view} /></div>
		<select class="sort" bind:value={sort} aria-label="Sort">
			{#each Object.entries(sorts) as [value, s]}<option {value}>{s.label}</option>{/each}
		</select>
		{#if wide}
			<select class="by-length" class:used={length} bind:value={length} aria-label="Length">
				<option value="">Any length</option>
				{#each Object.entries(lengths) as [value, l]}<option {value}>{l.label}</option>{/each}
			</select>
		{/if}
		<div class="kinds" role="group" aria-label="Category">
			{#each categories as c}
				<button type="button" class:none={!c.count} aria-pressed={category === c.name} style={`--light:${lights[c.name]}`} on:click={() => (category = category === c.name ? '' : c.name)}>{c.name}<small>{c.count}</small></button>
			{/each}
		</div>
		<div class="filters" bind:this={filterBox}>
			<button type="button" class="round" class:used={used.length} bind:this={filterButton} aria-expanded={open} aria-controls="filters" aria-label={used.length ? `Filters, ${used.length} in use` : 'Filters'} title="Filters" on:click={() => (open = !open)}>
				<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M2.5 6h7M14.5 6h3M2.5 14h3M10.5 14h7" /><circle cx="12" cy="6" r="2.25" /><circle cx="8" cy="14" r="2.25" /></svg>
				{#if used.length}<span>{used.length}</span>{/if}
			</button>
			{#if open}
				<div class="panel" id="filters">
					{#if !wide}
						<fieldset>
							<legend>Length</legend>
							{#each Object.entries(lengths) as [value, l]}
								<button type="button" aria-pressed={length === value} on:click={() => (length = length === value ? '' : value)}>{l.label}</button>
							{/each}
						</fieldset>
					{/if}
					<fieldset>
						<legend>Show only</legend>
						{#each Object.entries(groups) as [name, g]}<button type="button" aria-pressed={only === name} on:click={() => pick(name)}>{g.label}</button>{/each}
					</fieldset>
					<fieldset>
						<legend>Show pieces with</legend>
						<button type="button" aria-pressed={listen} on:click={() => (listen = !listen)}>Recording</button>
						<button type="button" aria-pressed={score} on:click={() => (score = !score)}>Score</button>
					</fieldset>
				</div>
			{/if}
		</div>
		<div class="status">
			<p aria-live="polite">{#if filtered && ready && shown.length}{shown.length} of {rows.length} pieces{/if}</p>
			{#each used as u}
				<button type="button" class="tag" aria-label={`Remove filter: ${u.label}`} on:click={u.off}>{u.label}<svg viewBox="0 0 20 20" aria-hidden="true"><path d="m5 5 10 10M15 5 5 15" /></svg></button>
			{/each}
			{#if filtered && shown.length}<button type="button" class="clear" on:click={clear}>Clear</button>{/if}
		</div>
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
			<span class="c-for">Instrumentation</span>
			<span class="c-listen">Recording / Score</span>
			<button type="button" class:on={sort === 'newest' || sort === 'oldest'} class:up={sort === 'oldest'} on:click={press('newest', 'oldest')}>Year</button>
			<button type="button" class:on={sort === 'shortest' || sort === 'longest'} class:up={sort === 'shortest'} on:click={press('shortest', 'longest')}>Length</button>
		</div>
		<!-- svelte-ignore a11y_no_static_element_interactions -->
		<div class="lists" on:pointerleave={() => mouse && leave()}>
			{#each sections as section (section.name)}
				{#if section.name}<h2 style={`--light:${lights[section.name]}`}>{section.name}</h2>{/if}
				<ul class="list">
					{#each section.groups as versions (versions[0].title.latin)}
						{@const face = versions.find((r) => !r.piece.format) ?? versions[0]}
						<li>
							<span class="thumb" class:outside={face.outside} style={`--light:${face.light}`}>{#if face.thumb}<img src={face.thumb} alt="" width="48" height="48" loading="lazy" />{/if}</span>
							{#each versions as r, i (r.piece.id)}
								<div class="row" class:first={!i && versions.length > 1} class:again={i > 0} class:outside={r.outside} class:spot={spot?.id === r.piece.id} data-id={r.piece.id} data-kind={r.piece.category} style={`--light:${r.light}`} on:pointerenter={(e) => e.pointerType === 'mouse' && point(e.currentTarget, r.piece.id, r.piece.category)} on:focusin={(e) => point(e.currentTarget, r.piece.id, r.piece.category)}>
									<span class="title">
										{#if !i}
											<a href={`/music/${r.piece.id}`}>{r.title.latin}{#if r.title.persian}<span class="persian" lang="fa" dir="rtl">{r.title.persian}</span>{/if}</a>
										{/if}
									</span>
									<span class="for">
										{#if i}<a href={`/music/${r.piece.id}`}><span class="hide">{r.title.latin}, </span>{r.forces}</a>{:else}<span>{r.forces}</span>{/if}
									</span>
									<span class="listen">
										{#if r.plays}<button type="button" class="play" aria-label={`Play ${r.title.latin}, ${r.forces}`} on:click={() => (playing = r)}><svg viewBox="0 0 12 12" aria-hidden="true"><path d="M3.5 2v8l6.5-4z" /></svg></button>{/if}
										{#if r.preview?.book}<button type="button" class="play score" aria-haspopup="dialog" aria-label={`Look through the score of ${r.title.latin}, ${r.forces}`} title="Look through the score" on:click={() => (perusing = r)}><i></i></button>
										{:else if r.preview?.link}<a class="play score" href={r.preview.link} target="_blank" rel="noopener" aria-label={`Look through the score of ${r.title.latin}, ${r.forces}, in a new tab`} title="Look through the score"><i></i></a>{/if}
									</span>
									<span class="year">{r.years}</span>
									<span class="length">{r.duration}</span>
								</div>
								{#each r.proxies as x (x.piece.id)}
									<div class="row proxy" class:spot={spot?.id === x.piece.id} data-id={x.piece.id} data-kind={r.piece.category} style={`--light:${x.light}`} on:pointerenter={(e) => e.pointerType === 'mouse' && point(e.currentTarget, x.piece.id, r.piece.category)} on:focusin={(e) => point(e.currentTarget, x.piece.id, r.piece.category)}>
										<span class="title">
											<a href={pieceLink(x.piece)}><span class="hide">{`${r.title.latin}, `}</span><span aria-hidden="true">{'- '}</span>{x.title.latin}{#if x.title.persian}<span class="persian" lang="fa" dir="rtl">{x.title.persian}</span>{/if}</a>
										</span>
										<span class="for"><span>{x.forces}</span></span>
										<span class="listen">
											{#if x.plays}<button type="button" class="play" aria-label={`Play ${r.title.latin}, ${x.title.latin}`} on:click={() => (playing = x)}><svg viewBox="0 0 12 12" aria-hidden="true"><path d="M3.5 2v8l6.5-4z" /></svg></button>{/if}
										</span>
										<span class="year">{x.years}</span>
										<span class="length" class:first={!x.years}>{x.duration}</span>
									</div>
								{/each}
							{/each}
						</li>
					{/each}
				</ul>
			{/each}
		</div>
	{/if}
</div>
<div class="foot"><CinematicFooter /></div>

{#if perusing}<PerusalViewer piece={perusing.piece} title={perusing.title.latin} written={written(perusing.piece)} light={perusing.light} on:close={() => (perusing = null)} />{/if}
{#if playing}<PlayerModal piece={playing.piece} light={playing.light} on:close={() => (playing = null)} />{/if}

<style>
	.page, .foot { --dim: #a5a3a8; --line: #ffffff1f; position: relative; z-index: 2; background: #0b0b0d; color: #f4f3f1; font-weight: 300; }
	.page { overflow-x: clip; min-height: 100svh; margin-top: -5rem; padding: clamp(7rem, 11vw, 9.5rem) var(--gutter) calc(var(--footer) + clamp(4rem, 8vw, 7rem)); }
	h1 { font-size: clamp(2.6rem, 6vw, 5rem); font-weight: 200; line-height: 1.05; letter-spacing: -0.03em; }
	button { cursor: pointer; }
	a:focus-visible, button:focus-visible, select:focus-visible { outline: 2px solid #fff; outline-offset: 3px; }

	/* Stage lights, one per category, fixed above the screen. The one in use swings to its piece. */
	/* Keeps the footer below the screen, so it doesn't jump when the list arrives. */
	.loading { min-height: calc(100svh + var(--footer)); }
	.lights { position: fixed; inset: 0; overflow: hidden; pointer-events: none; }
	.lights i { position: absolute; top: -5rem; left: calc(24% + var(--i) * 18%); width: 46rem; height: 46rem; margin-left: -23rem; filter: blur(66px); opacity: 0.35; transform-origin: 50% 0; transform: rotate(calc(24deg - var(--i) * 13deg)); transition: opacity 1.4s, transform 1.5s cubic-bezier(0.4, 0, 0.2, 1); will-change: transform, opacity; animation: arrive 1.4s ease-out; }
	.lights b { position: absolute; inset: 0; background: linear-gradient(var(--light), color-mix(in srgb, var(--light) 40%, transparent) 45%, transparent 92%); clip-path: polygon(39% 0, 61% 0, 98% 100%, 2% 100%); transform-origin: 50% 0; animation: sway 14s calc(var(--i) * -4.3s) ease-in-out infinite alternate; }
	.lights.away i { opacity: 0.13; }
	.lights.any i { opacity: 0.16; }
	.lights.any .lit { opacity: 0.48; }
	@keyframes arrive { from { opacity: 0; } }
	@keyframes sway { from { transform: rotate(-2deg); } to { transform: rotate(2deg); } }
	.controls, .columns, .lists, .empty { position: relative; }

	.controls { z-index: 3; display: grid; grid-template: 'title title title title' auto 'search sort length filter' auto 'kinds kinds kinds kinds' auto 'status status status status' auto / 1fr auto auto auto; align-items: center; gap: 1rem 0.75rem; margin-bottom: 1.25rem; }
	h1 { grid-area: title; margin-bottom: clamp(0.5rem, 1.5vw, 1.25rem); }
	.sort { grid-area: sort; }
	.by-length { grid-area: length; }
	/* The original design's sliding pill. */
	.views { grid-area: title; justify-self: end; align-self: end; margin-bottom: clamp(0.5rem, 1.5vw, 1.25rem); }

	.search { grid-area: search; position: relative; min-width: 0; }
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

	.filters { grid-area: filter; position: relative; z-index: 1; }
	.round { position: relative; display: grid; place-items: center; width: 2.75rem; }
	.round svg { width: 1.25rem; stroke: currentColor; }
	.by-length.used, .round.used, .round[aria-expanded='true'] { border-color: #f4f3f1; }
	.round span { position: absolute; top: -0.35rem; right: -0.35rem; display: grid; place-items: center; min-width: 1.25rem; height: 1.25rem; border-radius: 999px; background: #f4f3f1; color: #0b0b0d; font-size: 0.75rem; font-weight: 700; }
	.panel { position: absolute; top: calc(100% + 0.6rem); right: 0; width: min(25rem, 100vw - 2 * var(--gutter)); padding: 1.4rem 1.5rem 1.5rem; border-radius: 1rem; background: #17171a; box-shadow: 0 0 0 1px #ffffff26, 0 1.5rem 4rem #000c; animation: drop 0.18s ease-out; }
	@keyframes drop { from { opacity: 0; transform: translateY(-6px); } }
	fieldset { display: flex; flex-wrap: wrap; gap: 0.5rem; }
	fieldset + fieldset { margin-top: 1.4rem; }
	legend { margin-bottom: 0.6rem; font-size: 0.9rem; color: var(--dim); }
	.panel button { --light: #a5a3a8; min-height: 2.5rem; padding: 0 1rem; border-radius: 999px; box-shadow: inset 0 0 0 1px #ffffff33; font-weight: 400; transition: background 0.2s, box-shadow 0.2s; }
	.panel button:hover { box-shadow: inset 0 0 0 1px var(--light); }
	.panel [aria-pressed='true'] { background: var(--fill); box-shadow: inset 0 0 0 1px #ffffff80; color: #fff; font-weight: 500; }
	small { margin-left: 0.4em; font-size: 0.8em; opacity: 0.75; }

	.status { grid-area: status; display: flex; flex-wrap: wrap; align-items: center; gap: 0.5rem; color: var(--dim); }
	.status:not(:has(button)) { display: none; }
	.clear { margin: -0.25rem 0; }
	/* Wide enough for the results to share the categories' row, so filtering doesn't move the list. */
	@media (min-width: 1200px) { .status { grid-area: kinds; justify-self: end; } }
	.kinds { grid-area: kinds; justify-self: start; display: flex; flex-wrap: wrap; gap: 0.5rem; min-height: 2.25rem; max-width: 100%; }
	.kinds button { min-height: 2.25rem; padding: 0 0.95rem; border-radius: 999px; box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--light) 65%, transparent); color: #f4f3f1; font-size: 0.95rem; font-weight: 400; transition: background 0.2s, color 0.2s, box-shadow 0.2s; }
	.kinds button:hover { box-shadow: inset 0 0 0 1.5px var(--light); }
	.kinds [aria-pressed='true'] { background: var(--fill); box-shadow: inset 0 0 0 1.5px var(--light); color: #fff; font-weight: 500; }
	.kinds .none:not([aria-pressed='true']) { opacity: 0.5; }
	.status p:not(:empty) { margin-right: 0.5rem; }
	.tag { display: flex; align-items: center; gap: 0.4rem; min-height: 2rem; padding: 0 0.6rem 0 0.9rem; border-radius: 999px; background: #ffffff1a; color: #f4f3f1; font-size: 0.9rem; }
	.tag:hover { background: #ffffff33; }
	.tag svg { width: 0.9rem; stroke: currentColor; }
	.clear { height: 2.75rem; padding: 0 0.6rem; color: #f4f3f1; text-decoration: underline; text-decoration-color: #ffffff66; text-underline-offset: 0.35em; }

	.columns, .row { display: grid; grid-template-columns: minmax(0, 1.25fr) minmax(0, 1fr) 8rem 8.5rem 5.5rem; column-gap: 1.5rem; align-items: center; }
	.columns, li { padding-left: 4.5rem; }
	.columns { border-bottom: 1px solid #ffffff40; font-size: 0.875rem; color: var(--dim); }
	.columns button { justify-self: start; min-height: 2.5rem; font-weight: 400; transition: color 0.2s; }
	.columns button:hover, .columns .on { color: #fff; }
	.columns .on::after { content: ''; display: inline-block; width: 0.4em; height: 0.4em; margin-left: 0.5em; border: solid currentColor; border-width: 0 1.5px 1.5px 0; transform: translateY(-0.2em) rotate(45deg); }
	.columns .up::after { transform: translateY(0.05em) rotate(225deg); }
	.columns button:last-child, .length { justify-self: end; }

	h2 { margin-top: 3.5rem; padding-bottom: 0.75rem; border-bottom: 1px solid color-mix(in srgb, var(--light) 60%, transparent); font-size: clamp(1.6rem, 2.6vw, 2.1rem); font-weight: 200; letter-spacing: -0.015em; color: var(--light); }
	h2:first-child { margin-top: 2rem; }
	li { position: relative; padding-block: 0.4rem; border-bottom: 1px solid var(--line); }
	.thumb { position: absolute; left: 0; top: 0.4rem; width: 3rem; height: 3rem; border-radius: 0.3rem; overflow: hidden; background: repeating-linear-gradient(transparent 0 5px, color-mix(in srgb, var(--light) 45%, transparent) 5px 6px) 0 8px / 100% 30px no-repeat #17171a; }
	.thumb img { width: 100%; height: 100%; object-fit: cover; }
	/* The whole row opens the piece: its link is stretched over it, and the play button sits on top. */
	.row { position: relative; min-height: 3rem; transition: opacity 0.25s; }
	.row.again { min-height: 2.5rem; }
	/* Listed only for its parts: the piece itself isn't of the chosen length. */
	.outside { opacity: 0.5; }
	.row.outside:hover, .row.outside:focus-within { opacity: 1; }
	/* Parts of the piece above them. */
	.row.proxy { min-height: 2.25rem; }
	.proxy .title { font-size: 1.05rem; font-weight: 300; }
	.title a::after, .for a::after { content: ''; position: absolute; inset: 0; }
	.title, .for { display: flex; align-items: center; gap: 0.75rem; min-width: 0; }
	.title { font-size: 1.25rem; font-weight: 400; line-height: 1.3; }
	.title a, .for a { transition: color 0.25s; }
	.persian { margin-left: 0.6rem; color: var(--dim); }
	.hide { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
	.play { position: relative; z-index: 1; flex: none; display: grid; place-items: center; width: 1.75rem; height: 1.75rem; border-radius: 50%; color: var(--light); box-shadow: inset 0 0 0 1.25px color-mix(in srgb, var(--light) 70%, transparent); transition: background 0.2s, color 0.2s, transform 0.2s; }
	.play::before { content: ''; position: absolute; inset: -0.5rem; }
	.play svg { width: 0.8rem; fill: currentColor; }
	.play:hover { transform: scale(1.12); }
	/* Two fixed places, so each kind of button lines up from row to row. */
	.listen { display: grid; grid-template-columns: 1.75rem 1.75rem; gap: 1rem; }
	.score { grid-column: 2; }
	.score i { width: 1.15rem; height: 1.15rem; background: currentColor; -webkit-mask: url(/assets/media-features/score.webp) center / contain no-repeat; mask: url(/assets/media-features/score.webp) center / contain no-repeat; }
	.year, .length { font-variant-numeric: tabular-nums; color: #cfcdca; white-space: nowrap; }
	/* Pointing at a line lets the others step back, and its own takes on its light. */
	@media (hover: hover) {
		.lists:has(.row:hover) .row:not(:hover) { opacity: 0.5; }
	}
	/* Where the light lands. */
	.row::before { content: ''; position: absolute; inset: -0.4rem -4rem -0.4rem -9rem; background: linear-gradient(to right, transparent, color-mix(in srgb, var(--light) 24%, transparent) 22%, transparent 85%); opacity: 0; transition: opacity 0.6s; pointer-events: none; }
	.spot::before { opacity: 1; }
	.spot a { color: var(--light); }

	.empty { padding: clamp(2rem, 6vw, 5rem) 0; }
	.empty p { font-size: clamp(1.5rem, 3vw, 2.25rem); font-weight: 200; }
	.empty div { display: flex; flex-wrap: wrap; gap: 0.75rem; margin-top: 1.75rem; }
	.empty button, .empty a { padding: 0.8rem 1.5rem; border-radius: 999px; background: #f4f3f1; color: #0b0b0d; font-weight: 600; }
	.empty a { background: #000; color: #f4f3f1; box-shadow: inset 0 0 0 1.5px #f4f3f1; }


	/* As the window narrows, year and length close up to leave room for the words... */
	@media (max-width: 1300px) {
		.columns, .row { grid-template-columns: minmax(0, 1.05fr) minmax(0, 1fr) 8rem clamp(7.4rem, 10.5vw, 8.5rem) 4.5rem; column-gap: clamp(1rem, 1.85vw, 1.5rem); }
	}
	/* ...and then "for" moves under the title. */
	@media (min-width: 801px) and (max-width: 1130px) {
		.columns, .row { grid-template-columns: minmax(0, 1fr) 8rem 7.4rem 4.5rem; column-gap: 1.5rem; }
		.c-for { display: none; }
		.row { grid-template-areas: 'title listen year length' 'for listen year length'; row-gap: 0.1rem; padding: 0.15rem 0; }
		/* With several versions, each year and length sits beside its own instrumentation. */
		.row.first { grid-template-areas: 'title title title title' 'for listen year length'; }
		.row.again { grid-template-areas: 'for listen year length'; }
		.again .title { display: none; }
		.title { grid-area: title; }
		.row.proxy { grid-template-rows: 1fr auto; row-gap: 0; }
		.for { grid-area: for; color: #cfcdca; }
		.listen { grid-area: listen; }
		.year { grid-area: year; }
		.length { grid-area: length; }
		.thumb { top: 0.7rem; }
	}
	@media (max-width: 800px) {
		.lights i { width: 24rem; margin-left: -12rem; height: 35rem; left: calc(14% + var(--i) * 24%); filter: blur(44px); }
		.controls { grid-template: 'title title title' auto 'search search search' auto 'views sort sort' auto 'kinds kinds filter' auto 'status status status' auto / auto 1fr auto; gap: 0.6rem; }
		.views { grid-area: views; margin: 0; }
		select { width: 100%; min-width: 0; padding: 0 2rem 0 1rem; }
		/* One line that scrolls sideways, fading where there's more. */
		.kinds { justify-self: stretch; min-width: 0; min-height: 2.8rem; flex-wrap: nowrap; margin-left: calc(-1 * var(--gutter)); padding: 0.2rem 1.5rem 0.2rem var(--gutter); max-width: none; overflow-x: auto; scrollbar-width: none; -webkit-mask-image: linear-gradient(to right, transparent, #000 1.25rem, #000 calc(100% - 2rem), transparent); mask-image: linear-gradient(to right, transparent, #000 1.25rem, #000 calc(100% - 2rem), transparent); }
		.kinds button { flex: none; min-height: 2.4rem; padding: 0 0.85rem; }
		.columns { display: none; }
		.list { border-top: 1px solid var(--line); }
		h2 + .list { border-top: 0; }
		.thumb { top: 0.85rem; }
		li { padding: 0.75rem 0 0.75rem 4rem; }
		/* Year and length share the last line, so the words get the width beside the buttons. */
		.row { grid-template: 'title title listen' 'for for listen' 'year length listen' / auto minmax(0, 1fr) auto; gap: 0.1rem 0; min-height: 0; }
		.row.first { grid-template: 'title title title' 'for for listen' 'year length listen' / auto minmax(0, 1fr) auto; }
		.row.again { grid-template: 'for for listen' 'year length listen' / auto minmax(0, 1fr) auto; min-height: 0; margin-top: 0.75rem; }
		.row.proxy { min-height: 0; margin-top: 0.75rem; }
		.title { grid-area: title; font-size: 1.15rem; }
		.again .title { display: none; }
		.for { grid-area: for; color: #cfcdca; }
		.listen { grid-area: listen; align-self: center; gap: 0.75rem; margin-left: 1rem; }
		.year, .length { font-size: 0.9rem; color: var(--dim); }
		.year { grid-area: year; }
		.length { grid-area: length; justify-self: start; }
		.length:not(:empty, .first)::before { content: '·'; margin: 0 0.45em; }
	}
	@media (max-width: 380px) {
		.persian { display: inline-block; }
		select { padding: 0 1.75rem 0 0.8rem; background-position: right 0.35rem center; }
	}
	@media (prefers-reduced-motion: reduce) {
		.lights i, .lights b, .panel { animation: none; }
		.lights i, .row, .row::before, .play { transition: none; }
	}
</style>
