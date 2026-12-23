<script lang="ts">
	import { onMount } from 'svelte';
	import Chevron from '$lib/components/Chevron.svelte';
	import PlayerModal from '$lib/components/PlayerModal.svelte';
	import StagePage from '$lib/components/StagePage.svelte';
	import { baseTitle, forces, lights, sources } from '$lib/catalog';
	import { coverOf, loadMusic, splitTitle } from '$lib/homeData';

	let releases: any[] = [];
	let watch: any[] = [];
	let listen: any[] = [];
	let state: 'loading' | 'ready' | 'failed' = 'loading';
	let playing: any = null;
	let album = false;
	const play = (c: any, release = false) => ((album = release), (playing = c));

	const services = { spotify: ['Spotify', 'spotify'], appleMusic: ['Apple Music', 'apple-music'], youtubeMusic: ['YouTube Music', 'youtube-music'], amazonMusic: ['Amazon Music', 'amazon-music'], soundcloud: ['SoundCloud', 'soundcloud'] };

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
			// Anything with "recordings" in music.json is a release. The ones still to come go last.
			const coming = (c: any) => Number(!!c.piece.recordings.comingSoon);
			releases = all.filter((c) => Object.keys(c.piece.recordings ?? {}).length).sort((a, b) => coming(a) - coming(b));
			watch = all.filter((c) => c.video);
			listen = all.filter((c) => c.count && !c.video && !releases.includes(c));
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

<StagePage lightSwitch waves glow={0.38} beams={['#45d1b8', '#6fb4ff', '#b592ff']} accent={['#8ff0d4', '#5cb8ff']}>
	<h1>Recordings</h1>
	<p class="lead">Releases, performances, score videos, and a dance film.</p>

	{#if state === 'failed'}
		<p class="lead">The recordings couldn't load. Refresh the page to try again.</p>
	{:else}
		{#if releases.length}
			<section>
				<div class="heading"><i style="--icon:url(/assets/media-features/recording.png)"></i><h2>Discography</h2></div>
				<ul class="releases">
					{#each releases as c (c.piece.id)}
						<li style={`--light:${c.light}`}>
							<img class="backdrop" src={c.cover} alt="" />
							{#if c.piece.recordings.comingSoon}
								<a class="release" href={`/music/${c.piece.id}`}>
									<span class="picture"><img src={c.cover} alt="" /></span>
									<span class="text"><strong>{c.title.latin}</strong><em>{c.written}</em></span>
								</a>
								<p class="soon">Coming soon</p>
							{:else}
								<button type="button" class="release" aria-haspopup="dialog" aria-label={`Play ${c.title.latin}, ${c.written}`} on:click={() => play(c, true)}>
									<span class="picture"><img src={c.cover} alt="" /><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8.5 5.5v13l10-6.5z" /></svg></span>
									<span class="text"><strong>{c.title.latin}</strong><em>{c.written}</em></span>
								</button>
								<p class="services">
									{#each Object.entries(services).filter(([key]) => c.piece.recordings[key]) as [key, [name, icon]] (key)}<a href={c.piece.recordings[key]} target="_blank" rel="noopener" aria-label={`${c.title.latin} on ${name}`} title={name}><img src={`/assets/mono/${icon}.svg`} alt="" /></a>{/each}
								</p>
							{/if}
						</li>
					{/each}
				</ul>
			</section>
		{/if}
		<section>
			<div class="heading"><i style="--icon:url(/assets/media-features/video.png)"></i><h2>Watch</h2></div>
			<ul class="watch">
				{#each watch as c, i (c.piece.id)}
					<li class:first={!i} style={`--light:${c.light}`}>
						<button type="button" aria-haspopup="dialog" aria-label={`Play ${c.title.latin}, ${c.written}`} on:click={() => play(c)}>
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
				<div class="heading"><i class="wave" style="--icon:url(/assets/media-features/audio.png)"></i><h2>Listen</h2></div>
				<ul class="listen">
					{#each listen as c (c.piece.id)}
						<li style={`--light:${c.light}`}>
							<button type="button" aria-haspopup="dialog" aria-label={`Play ${c.title.latin}, ${c.written}`} on:click={() => play(c)}>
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
		{#if state === 'ready'}<p class="more"><a class="quiet" href="/music?recording">See these in the full catalog</a></p>{/if}
	{/if}
</StagePage>

{#if playing}<PlayerModal {album} piece={playing.piece} light={playing.light} on:close={() => (playing = null)} />{/if}

<style>
	.lead { margin-top: 1rem; font-size: 1.15rem; color: #cfcdca; }
	.heading { display: flex; align-items: center; gap: 0.7rem; color: var(--accent); }
	.heading i { width: 1.6rem; height: 1.6rem; background: currentColor; -webkit-mask: var(--icon) center / contain no-repeat; mask: var(--icon) center / contain no-repeat; }
	/* Its thin lines need a little more size to match the others. */
	.heading .wave { width: 2rem; height: 2rem; }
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
	li button, .release { display: block; width: 100%; text-align: left; cursor: pointer; border-radius: 0.75rem; }
	.picture { position: relative; display: block; aspect-ratio: 16 / 9; overflow: hidden; border-radius: 0.75rem; background: #17171a; box-shadow: 0 0 0 1px #ffffff1c, 0 1rem 4rem -1rem transparent; transition: box-shadow 0.4s; }
	img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
	/* Pictures rest in half-light. Pointing at one brings its own light up, with a faint glow, outline, and play button in the piece's color.
	   Safari would move a picture to a new layer for each animation, which makes it jump. will-change keeps it on one. */
	.picture img { filter: brightness(0.74); transition: filter 0.5s, transform 0.8s ease-out; will-change: filter, transform; }
	.picture svg { position: absolute; left: 0.9rem; bottom: 0.9rem; width: 2.75rem; padding: 0.7rem; border-radius: 50%; background: rgb(11 11 13 / 0.72); box-shadow: inset 0 0 0 1px #ffffff40; fill: #fff; transition: background 0.3s, transform 0.3s; will-change: transform; }
	li button:hover .picture, li button:focus-visible .picture { box-shadow: 0 0 0 1px color-mix(in srgb, var(--light) 38%, transparent), 0 1rem 4rem -1rem color-mix(in srgb, var(--light) 20%, transparent); }
	li button:hover .picture img, li button:focus-visible .picture img { filter: brightness(1); transform: scale(1.02); }
	li button:hover .picture svg, li button:focus-visible .picture svg { background: color-mix(in srgb, var(--light) 38%, #0b0b0d); transform: scale(1.06); }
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

	.releases { grid-template-columns: repeat(4, minmax(0, 1fr)); }
	/* Each release sits on a card in the colors of its own cover: a blurred, darkened copy of it. */
	.releases { gap: clamp(0.75rem, 1.6vw, 1.5rem); }
	.releases li { position: relative; isolation: isolate; overflow: hidden; padding: clamp(0.6rem, 1.1vw, 1rem); border-radius: 1rem; background: #17171a; box-shadow: 0 0 0 1px #ffffff1c, 0 1rem 5rem -0.75rem color-mix(in srgb, var(--light) 12%, transparent); transition: box-shadow 0.4s; }
	/* Only the color of the glow changes. If its size did too, Safari would resize the card's layer on every frame, and the card would shake. */
	.releases li:has(.release:hover), .releases li:has(.release:focus-visible) { box-shadow: 0 0 0 1px color-mix(in srgb, var(--light) 38%, transparent), 0 1rem 5rem -0.75rem color-mix(in srgb, var(--light) 30%, transparent); }
	.backdrop { z-index: -1; filter: blur(40px) saturate(1.25) brightness(0.26); transform: scale(1.5); }
	/* A touch of the piece's spotlight, so black and white covers don't turn plain gray. */
	.releases li::after { content: ''; position: absolute; inset: 0; z-index: -1; background: linear-gradient(165deg, color-mix(in srgb, var(--light) 11%, transparent), #0b0b0d80 85%); }
	.releases .picture { aspect-ratio: 1; border-radius: 0.5rem; box-shadow: 0 0.5rem 1.5rem #0007; }
	.releases .release:hover .picture { box-shadow: 0 0.5rem 1.5rem #0007; }
	.releases .picture img { filter: brightness(0.9); }
	.releases .release:hover .picture img { filter: brightness(1); }
	.releases em, .releases .services a { color: #dddbd8; }
	.services { display: flex; flex-wrap: wrap; margin: 0.35rem 0 0 -0.45rem; }
	.services a { display: grid; place-items: center; width: 2.5rem; height: 2.75rem; opacity: 0.75; transition: opacity 0.2s; }
	.services a:hover, .services a:focus-visible { opacity: 1; }
	.services img { position: static; width: 1.5rem; height: 1.5rem; }
	.soon { margin: 0.6rem 0 0 0.15rem; color: var(--accent); }
	.more { margin-top: clamp(3rem, 6vw, 5rem); }

	@media (max-width: 800px) { .releases { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
	/* All five services fit on one line under a small cover. */
	@media (max-width: 480px) { .services { flex-wrap: nowrap; margin-left: 0; } .services a { flex: 0 1 2.5rem; min-width: 0; } }
	@media (max-width: 1000px) { .watch { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
	@media (max-width: 800px) {
		.first button { grid-template-columns: minmax(0, 1fr); gap: 0; }
		.first .text { padding: 1rem 0.15rem 0; }
	}
	@media (max-width: 560px) { .watch { grid-template-columns: minmax(0, 1fr); } }
	@media (prefers-reduced-motion: reduce) { .picture img, .picture svg { transition: none; } }
</style>
