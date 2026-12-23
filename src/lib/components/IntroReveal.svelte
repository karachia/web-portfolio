<script lang="ts">
	import { picture, pictures } from '$lib/images';

	// The sentence proves itself: each underlined word shows a matching image beside it.
	type Word = 'music' | 'art' | 'software' | 'intersect';
	const images = [
		{ name: 'music', src: picture('home', 'intro-music', 1500), srcset: pictures('home', 'intro-music', [900, 1500, 2400]) },
		{ name: 'art', src: picture('art', 'artwork-3', 2000) },
		{ name: 'software', src: picture('home', 'intro-software', 900) }
	];
	const ensembles = ['Memphis Symphony Orchestra', 'Bergamot Quartet', 'Salastina'];
	let active: Word = 'music';

	const hover = (word: Word) => (e: PointerEvent) => {
		if (e.pointerType === 'mouse') active = word;
	};
</script>

<section class="intro">
	<div class="pictures" class:all={active === 'intersect'} aria-hidden="true">
		{#each images as { name, src, srcset }}
			<img
				class={name}
				class:on={active === name || active === 'intersect'}
				{srcset}
				sizes="(max-width: 800px) 125vw, 75vw"
				{src}
				alt=""
			/>
		{/each}
	</div>

	<div class="words">
		<p class="sentence">
			I love collaborating with people to bring fresh ideas to life across
			<button type="button" aria-pressed={active === 'music'} on:pointerenter={hover('music')} on:focus={() => (active = 'music')} on:click={() => (active = 'music')}>music</button>,
				<button type="button" aria-pressed={active === 'art'} on:pointerenter={hover('art')} on:focus={() => (active = 'art')} on:click={() => (active = 'art')}>art</button>,
				<button type="button" aria-pressed={active === 'software'} on:pointerenter={hover('software')} on:focus={() => (active = 'software')} on:click={() => (active = 'software')}>software</button>, and where they
				<button type="button" aria-pressed={active === 'intersect'} on:pointerenter={hover('intersect')} on:focus={() => (active = 'intersect')} on:click={() => (active = 'intersect')}>intersect</button>.
		</p>
		<nav class="links" aria-label="Explore">
			<a class="more" href="/about">More about me</a>
			<a href="/music">Music</a>
			<a href="/media">Recordings</a>
			<a href="/art">Art</a>
		</nav>
	</div>

	<div class="heard">
		<p>Performed by</p>
		<ul>
			{#each ensembles as name}<li>{name}</li>{/each}
		</ul>
	</div>
</section>

<style>
	.intro { min-height: min(56vw, 52rem); position: relative; display: flex; flex-direction: column; justify-content: space-between; gap: clamp(3.5rem, 7vw, 6rem); padding: clamp(5rem, 11vw, 10rem) var(--gutter) clamp(4rem, 7vw, 6rem); overflow: hidden; }
	.words, .heard { position: relative; }
	.sentence { max-width: 17em; font-size: clamp(1.75rem, 3.5vw, 3.2rem); font-weight: 200; line-height: 1.28; letter-spacing: -0.015em; text-wrap: pretty; }
	button { display: inline; font: inherit; letter-spacing: inherit; cursor: pointer; text-decoration: underline; text-decoration-thickness: 1px; text-decoration-color: #ffffff66; text-underline-offset: 0.2em; transition: text-decoration-color 0.3s; }
	button[aria-pressed='true'] { text-decoration-color: #fff; text-decoration-thickness: 2px; }
	button:focus-visible, a:focus-visible { outline: 2px solid #fff; outline-offset: 4px; }
	.links { display: flex; flex-wrap: wrap; gap: 0.75rem; margin-top: 2.25rem; }
	.links a { padding: 0.8rem 1.5rem; border-radius: 999px; background: #f4f3f1; color: #0b0b0d; font-weight: 600; transition: background 0.2s, color 0.2s; }
	.links a:hover { background: #cfcdca; }
	.links .more { background: #000; color: #f4f3f1; box-shadow: inset 0 0 0 1.5px #f4f3f1; }
	.links .more:hover { background: #f4f3f1; color: #0b0b0d; }

	.pictures { --m: linear-gradient(to right, transparent, #0003 24%, #0006 42%, #000 66%), linear-gradient(transparent, #000 16%, #000 80%, transparent); position: absolute; inset: 0 0 0 auto; width: 64%; -webkit-mask-image: var(--m); mask-image: var(--m); -webkit-mask-composite: source-in; mask-composite: intersect; }
	.pictures img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; opacity: 0; filter: brightness(0.78); transition: opacity 0.7s ease; }
	.pictures .on { opacity: 1; }
	.pictures .music { object-position: 100% 50%; }
	.pictures .art { object-position: 50% 42%; }
	.pictures .software { object-position: 50% 30%; }
	/* "intersect": three slanted slices side by side. The first is widest, as the sentence covers part of it. */
	.pictures.all { --m: linear-gradient(to right, transparent, #0003 20%, #0009 38%, #000 52%), linear-gradient(transparent, #000 16%, #000 80%, transparent); }
	.all .music { clip-path: polygon(0 0, 55% 0, 43% 100%, 0 100%); object-position: 0 50%; }
	.all .art { left: 9%; clip-path: polygon(46.5% 0, 68% 0, 56% 100%, 34.5% 100%); }
	.all .software { left: 38%; clip-path: polygon(39.5% 0, 100% 0, 100% 100%, 27.5% 100%); }

	.heard { width: fit-content; max-width: 100%; }
	.heard::before { content: ''; display: block; height: 1px; margin-bottom: 1.75rem; background: linear-gradient(to right, transparent, #ffffff80 22%, #ffffff80 78%, transparent); }
	.heard p { font-size: 0.95rem; color: #a5a3a8; }
	.heard ul { display: flex; flex-wrap: wrap; gap: 0.35rem clamp(1.75rem, 4vw, 4rem); margin-top: 0.5rem; }
	.heard li { font-size: clamp(1.1rem, 1.7vw, 1.5rem); font-weight: 300; }

	@media (max-width: 800px) {
		.intro { min-height: 0; padding-top: 74vw; }
		.pictures { --m: linear-gradient(transparent, #000 18%, #000 60%, transparent); inset: 0 0 auto; width: 100%; height: 92vw; -webkit-mask-composite: source-over; mask-composite: add; }
		.pictures.all { --m: linear-gradient(transparent, #000 18%, #000 60%, transparent); }
		.sentence { max-width: none; }
		.links { gap: 0.6rem; }
		.links a { padding-inline: 1.25rem; }
		.links .more { margin-right: 35%; }
		.heard ul { flex-direction: column; }
	}
	@media (prefers-reduced-motion: reduce) { .pictures img { transition: none; } }
</style>
