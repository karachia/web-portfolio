<!-- A perusal score as a book: two pages side by side when there is room, otherwise one. Pages are separate images,
     loaded a few at a time, so the visitor never receives a PDF. -->
<script lang="ts">
	import { onMount } from 'svelte';
	import ScoreDialog from '$lib/components/ScoreDialog.svelte';
	import StageDialog from '$lib/components/StageDialog.svelte';
	import { perusalHost, scoreLink } from '$lib/catalog';

	export let piece: any;
	export let title: string;
	export let written = '';
	export let light = '#f4f3f1';

	/** The folder holding 1.webp, 2.webp and so on. */
	const folder = `${perusalHost}/${piece.id}`;
	const pages: number = piece.score.perusalPages;
	// One score has its own link. Several are chosen in the same pop-up as on the piece's page.
	const scores: any[] = piece.score.scoreOptions ?? [];
	let choosing = false;

	let viewer: HTMLElement;
	let stage: HTMLElement;
	let stageWidth = 0;
	let stageHeight = 0;
	let ratio = 8.5 / 11;
	let page = 1;
	let zoomed = false;
	let full = false;
	let canFill = false;
	/** The sheet in the air: where the book goes when it lands. */
	let turn: { to: number; forward: boolean } | null = null;

	$: two = stageWidth > stageHeight && stageWidth >= 760;
	// A phone held sideways is too low for a whole page, so pages fill the width and scroll.
	$: low = two && stageHeight < 420;
	$: fit = Math.max(120, Math.min(stageWidth / (two ? 2 : 1), low ? Infinity : stageHeight * ratio));
	$: width = Math.floor(fit * (zoomed ? (two ? 1.7 : 2.2) : 1));
	// In a book, even pages are on the left and odd pages on the right. The cover stands alone.
	$: left = page - (page % 2);
	$: shown = two ? [left, left + 1].filter((p) => p >= 1 && p <= pages) : [page];
	$: goal = turn ? turn.to - (turn.to % 2) : left;
	$: shift = two && !zoomed ? (goal < 1 ? -0.5 : goal + 1 > pages ? 0.5 : 0) * width : 0;
	$: first = two ? left <= 1 && page <= 1 : page <= 1;
	$: last = two ? left + 1 >= pages : page >= pages;

	const src = (p: number) => `${folder}/${p}.webp`;
	const exists = (p: number) => p >= 1 && p <= pages;
	/** Pages that arrived. One that fails is asked for twice more before giving up. */
	let ready: Record<number, boolean> = {};
	let broken: Record<number, boolean> = {};
	const asked = new Set<number>();
	function load(p: number, tries = 3) {
		if (!exists(p) || (asked.has(p) && tries === 3)) return;
		asked.add(p);
		const img = new Image();
		img.onload = () => {
			if (p === 1) ratio = img.naturalWidth / img.naturalHeight;
			ready[p] = true;
		};
		img.onerror = () => {
			if (tries > 1) setTimeout(() => load(p, tries - 1), 700);
			else broken[p] = true;
		};
		img.src = src(p);
	}
	function retry() {
		for (const p of shown) {
			broken[p] = false;
			load(p, 2);
		}
	}
	// The next pages are ready before they are asked for.
	$: for (let p = page - 3; p <= page + 5; p++) load(p);

	function land() {
		if (turn) page = turn.to;
		turn = null;
	}
	function go(to: number) {
		land();
		to = Math.max(1, Math.min(pages, to));
		if (two ? to - (to % 2) === page - (page % 2) : to === page) return;
		for (const p of [to - 1, to, to + 1]) load(p);
		stage.scrollTop = 0;
		if (matchMedia('(prefers-reduced-motion: reduce)').matches) page = to;
		else turn = { to, forward: to > page };
	}
	const step = (by: 1 | -1) => {
		land();
		go(two ? page - (page % 2) + (by > 0 ? 2 : -1) : page + by);
	};

	function fill() {
		if (document.fullscreenElement) document.exitFullscreen();
		else viewer.requestFullscreen().catch(() => {});
	}
	function keys(e: KeyboardEvent) {
		if (choosing || e.metaKey || e.ctrlKey || e.altKey || e.target instanceof HTMLInputElement) return;
		if (e.key === 'ArrowRight' || e.key === 'PageDown') step(1);
		else if (e.key === 'ArrowLeft' || e.key === 'PageUp') step(-1);
		else if (e.key === 'Home') go(1);
		else if (e.key === 'End') go(pages);
		else if (e.key === 'f' && canFill) fill();
		else if (e.key === 'z') zoomed = !zoomed;
		else return;
		e.preventDefault();
	}

	// A sideways swipe turns the page. Two fingers are for zooming, and a zoomed page is for moving around.
	let start: { x: number; y: number } | null = null;
	const touchstart = (e: TouchEvent) => (start = e.touches.length === 1 && !zoomed && (visualViewport?.scale ?? 1) < 1.05 ? { x: e.touches[0].clientX, y: e.touches[0].clientY } : null);
	/** The page turns as soon as the finger has gone far enough, once per swipe. */
	function touchmove(e: TouchEvent) {
		if (!start) return;
		const dx = e.changedTouches[0].clientX - start.x;
		const dy = e.changedTouches[0].clientY - start.y;
		if (Math.abs(dx) < 36 || Math.abs(dx) < 1.5 * Math.abs(dy)) return;
		start = null;
		step(dx < 0 ? 1 : -1);
	}

	// Two fingers sideways on a trackpad do the same. The browser keeps sending movement after the fingers have left,
	// so the next turn waits for a pause, or for the movement to speed up again, which is a new swipe.
	let travel = 0;
	let spent = false;
	let turnedAt = 0;
	let wheelAt = 0;
	let slowest = Infinity;
	function wheel(e: WheelEvent) {
		const size = Math.abs(e.deltaX);
		if (zoomed || e.ctrlKey || (visualViewport?.scale ?? 1) > 1.05 || size <= Math.abs(e.deltaY)) return;
		e.preventDefault(); // or the browser would go back a page
		if (e.timeStamp - wheelAt > 140 || (spent && size > slowest * 2 + 15)) {
			spent = false;
			travel = 0;
		}
		wheelAt = e.timeStamp;
		if (spent) {
			if (wheelAt - turnedAt > 350) slowest = Math.min(slowest, size);
			return;
		}
		travel += e.deltaX;
		if (Math.abs(travel) < 30) return;
		spent = true;
		slowest = Infinity;
		turnedAt = wheelAt;
		step(travel > 0 ? 1 : -1);
	}

	onMount(() => {
		canFill = document.fullscreenEnabled;
	});

	// What lies flat, and what is printed on the two sides of the turning sheet.
	$: from = left;
	$: to = turn ? turn.to - (turn.to % 2) : left;
	$: flat = two ? (turn ? (turn.forward ? [from, to + 1] : [to, from + 1]) : [left, left + 1]) : [turn?.forward ? turn.to : page];
	$: sheet = !turn ? null : two ? (turn.forward ? [from + 1, to] : [to + 1, from]) : [turn.forward ? page : turn.to];
</script>

<svelte:window on:keydown={keys} />
<svelte:document on:fullscreenchange={() => (full = !!document.fullscreenElement)} />

<StageDialog {light} filling label={`${title}, perusal score`} on:close>
	<!-- svelte-ignore a11y_no_static_element_interactions -->
	<div class="viewer" class:full bind:this={viewer} on:wheel|nonpassive={wheel}>
		<header>
			<div>
				<h2>{title}</h2>
				<p>{#if written}<i>{written}</i><span>·</span>{/if}Perusal score</p>
			</div>
			{#if scores.length > 1}<button type="button" class="buy" aria-haspopup="dialog" on:click={() => (choosing = true)}>Get the score</button>
			{:else if scores[0]?.productId}<a class="buy" href={scoreLink(piece, scores[0])} target="_blank" rel="noopener">{scores[0].price === 0 ? 'Download the score' : 'Buy the score'}</a>
			{:else if scores.length}<a class="buy" href={scoreLink(piece, scores[0])}>Request the score</a>{/if}
			<button type="button" aria-label={zoomed ? 'Zoom out' : 'Zoom in'} title={zoomed ? 'Zoom out (Z)' : 'Zoom in (Z)'} on:click={() => (zoomed = !zoomed)}><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5" /><path d="m15.5 15.5 5 5M7.5 10.5h6" />{#if !zoomed}<path d="M10.5 7.5v6" />{/if}</svg></button>
			{#if canFill}<button type="button" aria-label={full ? 'Leave full screen' : 'Full screen'} title={full ? 'Leave full screen (F)' : 'Full screen (F)'} on:click={fill}><svg viewBox="0 0 24 24" aria-hidden="true">{#if full}<path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5" />{:else}<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" />{/if}</svg></button>{/if}
		</header>

		<!-- svelte-ignore a11y_no_static_element_interactions -->
		<div class="stage" class:zoomed class:low bind:this={stage} bind:clientWidth={stageWidth} bind:clientHeight={stageHeight} on:contextmenu|preventDefault on:dragstart|preventDefault on:touchstart|passive={touchstart} on:touchmove|passive={touchmove} on:touchend={() => (start = null)}>
			{#if stageWidth}
				<div class="book" class:two style={`--w:${width}px;--h:${Math.floor(width / ratio)}px;--shift:${shift}px`} role="img" aria-label={`Score, page ${shown.join(' and ')} of ${pages}`}>
					{#each flat as p, i (i)}
						<div class="page" class:left={two && i === 0} class:none={!exists(p)}>{#if ready[p]}{#key p}<img src={src(p)} alt="" draggable="false" />{/key}{:else if broken[p]}<p>This page didn't load.<button type="button" class="again" on:click={retry}>Try again</button></p>{/if}</div>
					{/each}
					{#if turn && sheet}
						{#key turn}
							<div class="sheet" class:back={!turn.forward} on:animationend|self={land}>
								<div class="page">{#if ready[sheet[0]]}<img src={src(sheet[0])} alt="" draggable="false" />{/if}</div>
								{#if two}<div class="page left behind">{#if ready[sheet[1]]}<img src={src(sheet[1])} alt="" draggable="false" />{/if}</div>{/if}
							</div>
						{/key}
					{/if}
				</div>
			{/if}
		</div>

		<footer>
			<button type="button" aria-label="Previous page" disabled={first} on:click={() => step(-1)}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m14.5 5-7 7 7 7" /></svg></button>
			<input type="range" min="1" max={pages} value={turn?.to ?? page} style={`--done:${(((turn?.to ?? page) - 1) / Math.max(1, pages - 1)) * 100}%`} aria-label="Page" on:change={(e) => go(+e.currentTarget.value)} />
			<span aria-live="polite">{shown.join('–')} <i>of {pages}</i></span>
			<button type="button" aria-label="Next page" disabled={last} on:click={() => step(1)}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9.5 5 7 7-7 7" /></svg></button>
		</footer>
		<p class="terms">© Sina Karachiani. For perusal only. Unauthorized downloading, copying, sharing, or use in performance is illegal.</p>
	</div>
</StageDialog>
{#if choosing}<ScoreDialog {piece} {title} {written} {light} on:close={() => (choosing = false)} />{/if}

<style>
	.viewer { display: grid; grid-template-rows: auto minmax(0, 1fr) auto auto; width: 100%; height: 100%; }
	.full { background: radial-gradient(ellipse 65% 14rem at 50% 0, color-mix(in srgb, var(--light) 13%, transparent), transparent) #0b0b0d; }
	header { display: flex; align-items: flex-start; gap: 0.25rem; padding: 0.75rem 3.5rem 0.6rem 1.25rem; }
	.full header { padding-right: 1rem; }
	header > div { flex: 1; min-width: 0; }
	h2 { overflow: hidden; font-size: clamp(1.25rem, 2.4vw, 1.6rem); font-weight: 300; letter-spacing: -0.02em; line-height: 1.25; white-space: nowrap; text-overflow: ellipsis; }
	p { font-size: 0.95rem; color: #a5a3a8; }
	p span { margin: 0 0.5em; }
	button { flex: none; display: grid; place-items: center; width: 2.75rem; height: 2.75rem; border-radius: 50%; color: #dddbd8; cursor: pointer; outline: none; transition: background 0.2s, color 0.2s; }
	button:hover, button:focus-visible { background: #ffffff1f; color: #fff; }
	button:disabled { opacity: 0.3; background: none; cursor: default; }
	svg { width: 1.4rem; fill: none; stroke: currentColor; stroke-width: 1.5; stroke-linecap: round; stroke-linejoin: round; }
	.buy, .buy:hover { margin: 0.125rem 0.5rem 0 0; display: grid; place-items: center; width: auto; height: auto; min-height: 2.5rem; padding: 0 1.15rem; border-radius: 999px; background: var(--fill); box-shadow: var(--edge); color: #fff; font-weight: 500; white-space: nowrap; outline: none; transition: background-position 0.6s ease-out; }
	.buy:focus-visible { background: #fff; color: #0b0b0d; }

	.stage { display: flex; margin: 0 1rem; overflow: hidden; touch-action: pan-y pinch-zoom; -webkit-user-select: none; user-select: none; -webkit-touch-callout: none; }
	.zoomed { overflow: auto; touch-action: auto; overscroll-behavior: contain; }
	.low { overflow-y: auto; overscroll-behavior: contain; }
	.book { position: relative; flex: none; display: flex; width: var(--w); height: var(--h); margin: auto; perspective: 2600px; transform: translateX(var(--shift)); transition: transform 0.7s cubic-bezier(0.4, 0.1, 0.3, 1); }
	.two { width: calc(2 * var(--w)); }
	.page { position: relative; flex: none; width: var(--w); height: var(--h); overflow: hidden; background: #fdfdfb; box-shadow: 0 0.6rem 2rem #0009; }
	/* The paper bends slightly toward the spine. */
	.two .page::after { content: ''; position: absolute; inset: 0; background: linear-gradient(90deg, #00000038, #0000000d 5%, transparent 14%); pointer-events: none; }
	.two .left::after { transform: scaleX(-1); }
	.none { visibility: hidden; }
	img { width: 100%; height: 100%; object-fit: contain; pointer-events: none; -webkit-user-drag: none; }
	.sheet { position: absolute; z-index: 1; top: 0; left: 0; width: var(--w); height: var(--h); transform-origin: 0 50%; transform-style: preserve-3d; animation: lift 0.45s ease-in both; }
	.two .sheet { left: var(--w); animation: over 0.75s cubic-bezier(0.45, 0.05, 0.3, 1) both; }
	.sheet.back { animation-direction: reverse; animation-timing-function: ease-in; }
	.sheet .page { position: absolute; inset: 0; backface-visibility: hidden; -webkit-backface-visibility: hidden; }
	.behind { transform: rotateY(180deg); }
	@keyframes over { from { transform: rotateY(0); } to { transform: rotateY(-180deg); } }
	@keyframes lift { from { transform: rotateY(0); opacity: 1; } 70% { opacity: 1; } to { transform: rotateY(-100deg); opacity: 0; } }
	.page p { position: absolute; inset: 0; display: grid; place-content: center; justify-items: center; gap: 0.75rem; color: #3a393e; }
	.again { width: auto; padding: 0 1.2rem; border-radius: 999px; background: #232227; }
	.again:hover { background: #3a393e; }

	footer { display: flex; align-items: center; justify-content: center; gap: 0.75rem; padding: 0.5rem 1rem 0.25rem; }
	.terms { padding: 0 1.25rem calc(0.75rem + env(safe-area-inset-bottom)); font-size: 0.8rem; line-height: 1.4; text-align: center; text-wrap: balance; }
	footer span { min-width: 6.2rem; text-align: center; font-variant-numeric: tabular-nums; }
	footer i { font-style: normal; color: #a5a3a8; }
	input { flex: 0 1 24rem; min-width: 0; height: 2rem; padding: 0; border: 0; background: none; appearance: none; cursor: pointer; outline: none; box-shadow: none; }
	input::-webkit-slider-runnable-track { height: 4px; border-radius: 2px; background: linear-gradient(var(--light), var(--light)) 0 / var(--done) 100% no-repeat #ffffff2b; }
	input::-moz-range-track { height: 4px; border-radius: 2px; background: linear-gradient(var(--light), var(--light)) 0 / var(--done) 100% no-repeat #ffffff2b; }
	input::-webkit-slider-thumb { appearance: none; width: 15px; height: 15px; margin-top: -5.5px; border-radius: 50%; background: #fff; }
	input::-moz-range-thumb { width: 15px; height: 15px; border: 0; border-radius: 50%; background: #fff; }
	input:focus-visible::-webkit-slider-thumb { transform: scale(1.3); }
	@media (max-width: 640px) { .buy { display: none; } .stage { margin: 0 0.5rem; } header { padding-left: 1rem; } footer { gap: 0.35rem; } }
	@media (max-height: 480px) { header { padding-top: 0.75rem; padding-bottom: 0; } header p { display: none; } h2 { line-height: 2.75rem; } footer { padding: 0 1rem; } .terms { padding-bottom: 0.4rem; font-size: 0.7rem; } }
	@media print { .viewer { display: none; } }
</style>
