<script lang="ts">
	import { onMount } from 'svelte';
	import Chevron from '$lib/components/Chevron.svelte';
	import PlayerModal from '$lib/components/PlayerModal.svelte';
	import StagePage from '$lib/components/StagePage.svelte';
	import { baseTitle, forces, lights, sources } from '$lib/catalog';
	import { coverOf, loadMusic, splitTitle } from '$lib/homeData';

	let watch: any[] = [];
	let listen: any[] = [];
	let soon: any[] = [];
	let state: 'loading' | 'ready' | 'failed' = 'loading';
	let playing: any = null;

	const describe = (piece: any) => {
		const options = sources(piece, false);
		const written = forces(piece);
		return {
			piece,
			light: lights[piece.category] ?? '#f4f3f1',
			title: splitTitle(baseTitle(piece)),
			written: written === 'Dance film' ? written : `for ${written}`,
			// A still from the middle of the video, in its largest size.
			still: options.find((o) => o.picture)?.picture?.replace('mq2', 'maxres2'),
			video: options.some((o) => o.kind === 'video'),
			// "Audio" on its own, as some of these are live and others aren't.
			names: [...new Set(options.map((o) => (o.name === 'Audio recording' ? 'Audio' : o.name)))].filter((name) => name.toLowerCase() !== written.toLowerCase()).join(' · '),
			count: options.length,
			cover: coverOf(piece)
		};
	};

	onMount(async () => {
		try {
			// PREVIEW ONLY: the made-up test pieces stay out of this page.
			const music = (await loadMusic()).filter((p) => !/^test/.test(p.id)).sort((a, b) => b.date.localeCompare(a.date));
			const all = music.map(describe);
			watch = all.filter((c) => c.video);
			listen = all.filter((c) => c.count && !c.video);
			soon = all.filter((c) => !c.count && c.piece.recordings?.comingSoon);
			state = 'ready';
		} catch {
			state = 'failed';
		}
	});
</script>

<svelte:head>
	<title>Recordings - Sina Karachiani</title>
	<meta name="description" content="Listen to and watch performances of music by Sina Karachiani." />
</svelte:head>

<StagePage beams={['#45d1b8', '#6fb4ff', '#b592ff']} accent={['#8ff0d4', '#5cb8ff']}>
	<h1>Recordings</h1>
	<p class="lead">Performances, score videos, a dance film, and audio. Press one to play it.</p>

	{#if state === 'failed'}
		<p class="lead">The recordings couldn't load. Refresh the page to try again.</p>
	{:else}
		<section>
			<h2>Watch</h2>
			<ul class="watch">
				{#each watch as c, i (c.piece.id)}
					<li class:first={!i} style={`--light:${c.light}`}>
						<button type="button" aria-haspopup="dialog" aria-label={`Play ${c.title.latin}, ${c.written}`} on:click={() => (playing = c)}>
							<span class="picture">
								{#if c.still}<img src={c.still} alt="" loading={i < 4 ? 'eager' : 'lazy'} />{/if}
								<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8.5 5.5v13l10-6.5z" /></svg>
							</span>
							<span class="text">
								<strong>{c.title.latin}{#if c.title.persian}<span class="persian" lang="fa" dir="rtl">{c.title.persian}</span>{/if}</strong>
								<em>{c.written}</em>
								{#if c.names}<small>{c.names}</small>{/if}
							</span>
						</button>
					</li>
				{/each}
			</ul>
		</section>
		{#if listen.length}
			<section>
				<h2>Listen</h2>
				<ul class="listen">
					{#each listen as c (c.piece.id)}
						<li style={`--light:${c.light}`}>
							<button type="button" aria-haspopup="dialog" aria-label={`Play ${c.title.latin}, ${c.written}`} on:click={() => (playing = c)}>
								<span class="picture" class:bare={!c.cover}>
									{#if c.cover}<img src={c.cover} alt="" loading="lazy" />{/if}
									<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8.5 5.5v13l10-6.5z" /></svg>
								</span>
								<span class="text"><strong>{c.title.latin}</strong><em>{c.written}</em></span>
							</button>
						</li>
					{/each}
				</ul>
			</section>
		{/if}
		{#if soon.length}
			<div class="soon">
				<h2>Coming soon</h2>
				{#each soon as c}
					<a href={`/music/${c.piece.id}`}><img src={coverOf(c.piece)} alt="" loading="lazy" /><span><strong>{c.title.latin}</strong><em>{c.written}</em></span><Chevron /></a>
				{/each}
			</div>
		{/if}
		{#if state === 'ready'}<p class="more"><a class="quiet" href="/music?recording">See these in the full catalog</a></p>{/if}
	{/if}
</StagePage>

{#if playing}<PlayerModal piece={playing.piece} light={playing.light} on:close={() => (playing = null)} />{/if}

<style>
	.lead { margin-top: 1rem; font-size: 1.15rem; color: #cfcdca; }
	section { margin-top: clamp(2.25rem, 4.5vw, 3.5rem); }
	section + section { margin-top: clamp(3.5rem, 7vw, 6rem); }
	ul { display: grid; gap: clamp(2rem, 4vw, 3.25rem) clamp(1rem, 2.2vw, 2rem); align-content: start; margin-top: 1.25rem; }
	.watch { grid-template-columns: repeat(3, minmax(0, 1fr)); min-height: 60vh; }
	.listen { grid-template-columns: repeat(auto-fill, minmax(min(11.5rem, 42%), 1fr)); row-gap: 2rem; }
	.listen .picture { aspect-ratio: 1; border-radius: 0.5rem; }
	.listen .picture svg { width: 2.4rem; padding: 0.6rem; left: 0.7rem; bottom: 0.7rem; }
	.listen strong { font-size: 1.05rem; }
	.listen em { font-size: 0.95rem; }
	/* A piece without a cover gets an empty staff, as in the catalog. */
	.picture.bare { background: repeating-linear-gradient(transparent 0 9px, color-mix(in srgb, var(--light) 45%, transparent) 9px 10px) 0 45% / 100% 50px no-repeat, linear-gradient(140deg, color-mix(in srgb, var(--light) 16%, #17171a), #17171a); }
	li button { display: block; width: 100%; text-align: left; cursor: pointer; border-radius: 0.75rem; }
	.picture { position: relative; display: block; aspect-ratio: 16 / 9; overflow: hidden; border-radius: 0.75rem; background: #17171a; box-shadow: 0 0 0 1px #ffffff1c, 0 1rem 4rem -1rem color-mix(in srgb, var(--light) 25%, transparent); transition: box-shadow 0.4s; }
	img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
	.picture img { filter: brightness(0.8); transition: filter 0.4s, transform 0.6s ease-out; }
	.picture svg { position: absolute; left: 0.9rem; bottom: 0.9rem; width: 2.75rem; padding: 0.7rem; border-radius: 50%; background: rgb(11 11 13 / 0.72); box-shadow: inset 0 0 0 1px #ffffff40; fill: #fff; transition: background 0.3s, transform 0.3s; }
	button:hover .picture, button:focus-visible .picture { box-shadow: 0 0 0 1px color-mix(in srgb, var(--light) 60%, transparent), 0 1rem 5rem -0.5rem color-mix(in srgb, var(--light) 50%, transparent); }
	button:hover img { filter: none; }
	button:hover svg { background: color-mix(in srgb, var(--light) 45%, #0b0b0d); transform: scale(1.08); }
	.text { display: block; padding: 0.9rem 0.15rem 0; line-height: 1.45; }
	strong { display: block; font-size: 1.2rem; font-weight: 400; }
	.persian { margin-left: 0.6rem; color: var(--dim); }
	em { display: block; color: #cfcdca; }
	small { display: block; margin-top: 0.15rem; font-size: 0.9rem; color: var(--dim); }

	/* The newest recording takes the whole row, with its words beside it. */
	.first { grid-column: 1 / -1; }
	.first button { display: grid; grid-template-columns: minmax(0, 1.9fr) minmax(0, 1fr); align-items: center; gap: clamp(1.5rem, 3.5vw, 3.5rem); }
	.first .text { padding: 0; }
	.first strong { font-size: clamp(2rem, 3.8vw, 3.2rem); font-weight: 200; line-height: 1.15; letter-spacing: -0.02em; }
	.first .persian { display: block; margin: 0.35rem 0 0; font-size: 0.6em; text-align: left; letter-spacing: 0; }
	.first em { margin-top: 0.75rem; font-size: 1.2rem; }
	.first small { margin-top: 0.5rem; font-size: 1rem; }
	.first svg { width: 4rem; padding: 1.05rem; left: 1.25rem; bottom: 1.25rem; }

	.soon { margin-top: clamp(3.5rem, 7vw, 6rem); }
	.soon a { display: flex; align-items: center; gap: 1rem; width: fit-content; margin-top: 1rem; }
	.soon img { position: static; width: 4.5rem; height: 4.5rem; border-radius: 0.4rem; filter: brightness(0.8); }
	.more { margin-top: clamp(3rem, 6vw, 5rem); }

	@media (max-width: 1000px) { .watch { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
	@media (max-width: 800px) {
		.first button { grid-template-columns: minmax(0, 1fr); gap: 0; }
		.first .text { padding: 1rem 0.15rem 0; }
	}
	@media (max-width: 560px) { .watch { grid-template-columns: minmax(0, 1fr); } }
	@media (prefers-reduced-motion: reduce) { .picture img, .picture svg { transition: none; } }
</style>
