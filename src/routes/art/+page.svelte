<script lang="ts">
	import { picture } from '$lib/images';
	import { onMount } from 'svelte';
	import { replaceState } from '$app/navigation';
	import StageDialog from '$lib/components/StageDialog.svelte';
	import StagePage from '$lib/components/StagePage.svelte';

	let art: any[] = [];
	let state: 'loading' | 'ready' | 'failed' = 'loading';
	let open = -1;
	$: shown = art[open];

	// A drawing added without running "npm run images" still works, as a square.
	const ratio = (a: any) => (a.width && a.height ? a.width / a.height : 1);
	const small = (a: any) => picture('art', a.image, 800);
	// The largest size of an animated drawing moves, and the others are stills.
	const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
	const large = (a: any) => picture('art', a.image, a.animated && calm ? 1200 : 2000);

	onMount(async () => {
		try {
			art = await (await fetch('/data/art.json', { cache: 'no-cache' })).json();
			state = 'ready';
		} catch {
			state = 'failed';
			return;
		}
		// /art?piece=artwork-4 opens that piece, for example from the home page.
		const wanted = new URLSearchParams(location.search).get('piece');
		open = art.findIndex((a) => a.id === wanted);
	});

	function show(i: number) {
		open = (i + art.length) % art.length;
		replaceState(`/art?piece=${art[open].id}`, {});
		// The drawings on both sides are ready before they are asked for.
		for (const n of [open + 1, open - 1 + art.length]) new Image().src = large(art[n % art.length]);
	}
	function close() {
		const id = shown?.id;
		open = -1;
		replaceState('/art', {});
		document.getElementById(id)?.focus({ preventScroll: true });
	}
	function keys(e: KeyboardEvent) {
		if (open < 0) return;
		if (e.key === 'ArrowRight') show(open + 1);
		else if (e.key === 'ArrowLeft') show(open - 1);
	}
	let start: { x: number; y: number } | null = null;
	const touchstart = (e: TouchEvent) => (start = e.touches.length === 1 && (visualViewport?.scale ?? 1) < 1.05 ? { x: e.touches[0].clientX, y: e.touches[0].clientY } : null);
	function touchend(e: TouchEvent) {
		if (!start) return;
		const dx = e.changedTouches[0].clientX - start.x;
		const dy = e.changedTouches[0].clientY - start.y;
		start = null;
		if (Math.abs(dx) > 45 && Math.abs(dx) > 1.5 * Math.abs(dy)) show(open + (dx < 0 ? 1 : -1));
	}
</script>

<svelte:window on:keydown={keys} />

<StagePage loading={state === 'loading'} waves glow={0.38} beams={['#ff8370', '#f5b83d', '#b592ff']} accent={['#ffc08a', '#ff7f96']}>
	<div class="top">
		<h1>Art</h1>
		<p>I've been drawing and painting since before I could speak, and it's still a joyful, therapeutic way for me to express myself. Many of my pieces are gifts for friends and family: sketches, digital paintings, logos, cartoons, and cards.</p>
		<p class="ask"><a class="pill" href="/contact?type=artCommission">Commission a drawing</a></p>
	</div>

	{#if state === 'failed'}<p class="failed">The drawings couldn't load. Refresh the page to try again.</p>{/if}
	<!-- Every drawing keeps its own shape, and each row fills the width. -->
	<ul>
		{#each art as a, i (a.id)}
			<li style={`--r:${ratio(a)}`}>
				<button type="button" id={a.id} aria-haspopup="dialog" aria-label={`Enlarge ${a.title || 'drawing'}`} on:click={() => show(i)}>
					<img src={a.animated ? large(a) : small(a)} style={a.animated ? `background:url(${small(a)}) center / cover` : undefined} alt="" loading={i < 6 ? 'eager' : 'lazy'} />
					<span><strong dir="auto">{a.title}</strong><small>{a.medium}</small></span>
				</button>
			</li>
		{/each}
	</ul>
</StagePage>

{#if shown}
	<StageDialog filling light="#f5b83d" label={shown.title || 'Drawing'} on:close={close}>
		<!-- svelte-ignore a11y_no_static_element_interactions -->
		<div class="viewer" on:touchstart|passive={touchstart} on:touchend={touchend}>
			<div class="frame">
				{#key shown.id}<img src={large(shown)} alt={`${shown.title}. ${shown.caption}`} style={`background-image:url(${small(shown)});aspect-ratio:${ratio(shown)}`} width={shown.width} height={shown.height} />{/key}
			</div>
			<div class="label">
				<button type="button" aria-label="Previous drawing" on:click={() => show(open - 1)}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m14.5 5-7 7 7 7" /></svg></button>
				<div aria-live="polite">
					<h2 dir="auto">{shown.title}</h2>
					<p>{shown.caption}</p>
					<small>{shown.medium}</small>
				</div>
				<button type="button" aria-label="Next drawing" on:click={() => show(open + 1)}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9.5 5 7 7-7 7" /></svg></button>
			</div>
		</div>
	</StageDialog>
{/if}

<style>
	.top { max-width: 40rem; margin: 0 auto; text-align: center; }
	.top p { margin-top: 1.25rem; text-wrap: pretty; font-size: 1.15rem; line-height: 1.7; color: #dddbd8; }
	.failed { margin-top: 3rem; }

	ul { --row: 19rem; --most: 1.35; display: flex; flex-wrap: wrap; justify-content: center; gap: clamp(0.6rem, 1.2vw, 1.1rem); min-height: 60vh; align-content: flex-start; margin-top: clamp(2.5rem, 5vw, 4rem); }
	/* The last row stops growing at --most, and stays in the middle. */
	li { flex: calc(var(--r) * 100) 1 calc(var(--r) * var(--row)); max-width: calc(var(--r) * var(--row) * var(--most)); }
	li button { position: relative; display: block; width: 100%; aspect-ratio: var(--r); overflow: hidden; border-radius: 0.4rem; background: #17171a; cursor: pointer; text-align: left; }
	/* will-change keeps Safari from moving a drawing to a new layer for each animation, which makes it jump. */
	li img { width: 100%; height: 100%; object-fit: cover; filter: brightness(0.86); transition: filter 0.4s, transform 0.7s ease-out; will-change: filter, transform; }
	li span { position: absolute; inset: auto 0 0; padding: 3rem 1rem 0.85rem; background: linear-gradient(transparent, rgb(11 11 13 / 0.88)); opacity: 0; transition: opacity 0.3s; }
	li strong { display: block; font-weight: 500; line-height: 1.35; }
	li small { color: #cfcdca; }
	li button:hover img, li button:focus-visible img { filter: brightness(1); transform: scale(1.025); }
	li button:hover span, li button:focus-visible span { opacity: 1; }

	.viewer { display: grid; grid-template-rows: minmax(0, 1fr) auto; height: 100%; }
	.frame { display: grid; place-items: center; min-height: 0; padding: 1.25rem 3.75rem 0; }
	/* The small copy fills in until the large one arrives. */
	.frame img { width: auto; height: auto; max-width: 100%; max-height: 100%; min-height: 0; object-fit: contain; background-size: 100% 100%; border-radius: 0.25rem; box-shadow: 0 1rem 4rem #000a; animation: show 0.35s ease-out; }
	@keyframes show { from { opacity: 0; } }
	.label { display: flex; align-items: center; justify-content: center; gap: clamp(0.5rem, 3vw, 2.5rem); padding: 1rem 1rem 1.25rem; text-align: center; }
	.label div { flex: 0 1 36rem; min-width: 0; line-height: 1.45; }
	.label h2 { font-size: 1.35rem; font-weight: 300; }
	.label p { color: #cfcdca; }
	.label small { color: #a5a3a8; }
	.label button { flex: none; display: grid; place-items: center; width: 2.75rem; height: 2.75rem; border-radius: 50%; cursor: pointer; outline: none; transition: background 0.2s; }
	.label button:hover, .label button:focus-visible { background: #ffffff1f; }
	.label svg { width: 1.5rem; fill: none; stroke: currentColor; stroke-width: 1.5; stroke-linecap: round; stroke-linejoin: round; }

	@media (max-width: 800px) {
		ul { --row: 9.5rem; --most: 2.6; }
		.frame { padding: 4rem 0.75rem 0; }
	}
	/* Without a mouse there's nothing to point with, so tapping goes straight to the drawing and its title. */
	@media (hover: none) { li span { display: none; } }
	@media (prefers-reduced-motion: reduce) { li img { transition: none; } .frame img { animation: none; } }
</style>
