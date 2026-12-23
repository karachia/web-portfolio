<script lang="ts">
	import { onDestroy, onMount, tick } from 'svelte';
	import Icon from 'svelte-awesome';
	import linkedin from 'svelte-awesome/icons/linkedin';
	import instagram from 'svelte-awesome/icons/instagram';
	import soundcloud from 'svelte-awesome/icons/soundcloud';
	import youtube from 'svelte-awesome/icons/youtube';
	import Chevron from '$lib/components/Chevron.svelte';
	import CinematicFooter from '$lib/components/CinematicFooter.svelte';
	import IntroReveal from '$lib/components/IntroReveal.svelte';
	import LightStrings, { type StringNote } from '$lib/components/LightStrings.svelte';
	import PhotoToneSwitch from '$lib/components/PhotoToneSwitch.svelte';
	import { nowPlaying } from '$lib/nowPlaying';
	import { createShot, createTone, showHeroSocial, showReveal, showStrings, titleScale } from '$lib/photoTone';
	import { loadHomeData, musicRow, splitTitle, year } from '$lib/homeData';

	const tone = createTone('bw');
	const shot = createShot(1);
	const alts = {
		1: 'Sina seated at the piano, one arm resting along the top',
		2: 'Sina at the piano, looking over one shoulder',
		3: 'Sina sitting at the piano, leaning forward'
	};

	const heroSocial = ['YouTube', 'Instagram', 'LinkedIn', 'SoundCloud'];
	const social = [
		{ name: 'YouTube', icon: youtube, href: 'https://www.youtube.com/@SinaKarachianiMusic/' },
		{ name: 'SoundCloud', icon: soundcloud, href: 'https://soundcloud.com/sinakarachiani/' },
		{ name: 'Instagram', icon: instagram, href: 'https://www.instagram.com/sina.karachiani.music/' },
		{ name: 'LinkedIn', icon: linkedin, href: 'https://www.linkedin.com/in/sina-karachiani-5b9b8593/' }
	];

	// Pieces on the strings. string: 0 is the top line, 4 the bottom. x: percent across.
	const onStrings = [
		{ id: 'saharnazforviolaandpiano', image: 'saharnaz_small.png', string: 3, x: 8, mobileString: 1, mobileX: 17 },
		{ id: 'StrangerOfKinForOrchestra', image: 'stranger_of_kin_small.png', string: 1, x: 24, mobileString: 0, mobileX: 50, stemDown: true },
		{ id: 'ihateandiloveforstringquartet', image: 'I_hate_and_I_love_medium.png', string: 4, x: 39, mobileString: 3, mobileX: 20 },
		{ id: 'carolyn', image: 'carolyn_small.png', string: 2, x: 56, mobileString: 1, mobileX: 83 },
		{ id: 'whirlingOnward', image: 'whirlingonward_small.png', string: 0, x: 72, mobileString: 4, mobileX: 52, stemDown: true },
		{ id: 'orisonForStringQuartet', image: 'orison_small.png', string: 3, x: 83, mobileString: 3, mobileX: 82 }
	];
	let recordings: StringNote[] = [];

	const drawings = [
		{ n: 2, title: 'Painted Lady', alt: 'A figure painted in patches of bright color, holding a cigarette' },
		{ n: 4, title: 'Woman, Life, Freedom', alt: 'A woman holding her veil over a flame' },
		{ n: 1, title: 'Soulmates', alt: 'Two figures holding hands beneath a radiant planet' },
		{ n: 8, title: 'Cat vs the City', alt: 'A giant cat curled around the San Francisco skyline' }
	];
	let reel: any[] = [];
	let excerpt: any = null;
	let film: any = null;
	let filmPlaying = false;

	let audio: HTMLAudioElement;
	let playing = false;
	let time = 0;
	let duration = 0;
	let audioError = false;
	$: $nowPlaying = excerpt ? { title: excerpt.title, playing, toggle } : null;
	onDestroy(() => nowPlaying.set(null));
	$: progress = duration ? time / duration : 0;

	// Light copies of covers whose originals are large files.
	const small: Record<string, string> = {
		whirlingOnward: '/assets/home/whirling.webp',
		aulosInWonderland: '/assets/home/cover-aulos.webp',
		carolyn: '/assets/home/cover-carolyn.webp',
		persistenceOfMemory: '/assets/home/cover-persistence.webp',
		coolAndGoodEnsemble: '/assets/home/cover-coolandgood.webp',
		StrangerOfKinForOrchestra: '/assets/home/cover-stranger.webp'
	};

	// Going back here returns to the same spot. The page is short until its data arrives, so the
	// browser's own attempt lands at the bottom; we scroll again once everything is in place.
	let filled = false;
	let place: { y: number; reel: number } | null = null;
	let reelBox: HTMLElement;
	function returnToPlace() {
		if (!filled || !place) return;
		window.scrollTo({ top: place.y, behavior: 'instant' });
		if (reelBox) reelBox.scrollLeft = place.reel;
		place = null;
	}
	export const snapshot = {
		capture: () => ({ y: window.scrollY, reel: reelBox?.scrollLeft ?? 0 }),
		restore: (saved: { y: number; reel: number }) => {
			place = saved;
			returnToPlace();
		}
	};

	onMount(async () => {
		const data = await loadHomeData();
		recordings = onStrings.flatMap(({ id, image, ...spot }) => {
			const piece = data.music.find((p) => p.id === id);
			if (!piece) return [];
			return [{ ...spot, title: splitTitle(piece.title).latin, forces: piece.for, image: `/assets/music/${image}`, href: `/music/${id}` }];
		});
		excerpt = data.music.find((p) => p.customRecording) ?? null;
		film = data.music.find((p) => p.id === 'whirlingOnwardDanceFilm') ?? null;
		reel = musicRow(data.music);
		await tick();
		filled = true;
		returnToPlace();
	});

	async function toggle() {
		if (!audio.paused) return audio.pause();
		try {
			audioError = false;
			await audio.play();
		} catch {
			audioError = true;
		}
	}
	const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
</script>

<svelte:head>
	<title>Sina Karachiani</title>
	<meta
		name="description"
		content="Portfolio of Sina Karachiani, composer, artist, and software engineer."
	/>
</svelte:head>

<div class="page">
	<section class="hero" class:playing>
		{#key `${$shot}-${$tone}`}
			{@const src = `/assets/home/portrait-${$shot}-${$tone}.webp`}
			<div class={`photo shot-${$shot}`}>
				<img {src} alt={alts[$shot]} />
				<img class="above" {src} alt="" />
			</div>
		{/key}
		<div class="shade"></div>
		<div class="credits">
			<div class="mark" style={`--s:${$titleScale / 100}`}>
				<img src="/assets/home/logo.webp" alt="" width="290" height="600" />
				<div>
					<h1>Sina Karachiani</h1>
					<p>Composer • Artist • Pianist • Engineer</p>
					{#if $showHeroSocial}
						<ul class="hero-social">
							{#each heroSocial.flatMap((name) => social.filter((s) => s.name === name)) as s}
								<li><a href={s.href} target="_blank" aria-label={s.name}><Icon data={s.icon} scale={(s.name === 'SoundCloud' ? 1.5 : 1.2) * ($titleScale / 100)} /></a></li>
							{/each}
						</ul>
					{/if}
				</div>
			</div>
			{#if excerpt}
				<div class="player">
					<audio
						bind:this={audio}
						src={excerpt.customRecording.url}
						preload="metadata"
						bind:currentTime={time}
						bind:duration
						on:play={() => (playing = true)}
						on:pause={() => (playing = false)}
					></audio>
					<button type="button" on:click={toggle} aria-label={playing ? 'Pause' : `Play ${excerpt.title}`}>
						<svg viewBox="0 0 24 24" aria-hidden="true">
							{#if playing}<path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z" />{:else}<path d="M8 4.5v15l12-7.5z" />{/if}
						</svg>
					</button>
					<div class="now">
						<a href={`/music/${excerpt.id}`}>{excerpt.title} <span>for {excerpt.for}</span></a>
						<p>
							{#if audioError}The recording couldn't load. Open the piece to listen.
							{:else}Memphis Symphony Orchestra, excerpt{/if}
						</p>
						<div class="scrub">
							<input
								type="range"
								min="0"
								max={duration || 1}
								step="0.1"
								bind:value={time}
								disabled={!duration}
								aria-label="Position in recording"
								style={`--p:${progress * 100}%`}
							/>
							<span>{clock(time)}{duration ? ` / ${clock(duration)}` : ''}</span>
						</div>
					</div>
				</div>
			{/if}
		</div>
	</section>

	<IntroReveal reveal={$showReveal} />

	{#if reel.length}
		<section class="works">
			<div class="works-head">
				<h2>Music</h2>
				<a class="quiet" href="/music">Full catalog and scores<Chevron /></a>
			</div>
			<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
			<div class="reel" bind:this={reelBox} tabindex="0" role="region" aria-label="Pieces, scrolls sideways">
				{#each reel as piece (piece.id)}
					{@const title = splitTitle(piece.title)}
					<a href={`/music/${piece.id}`}>
						<img src={small[piece.id] ?? piece.image} alt="" loading="lazy" />
						<strong>{title.latin}</strong>
						<span>for {piece.for}, {year(piece)}</span>
						{#if piece.score}<span class="score">Score available</span>{/if}
					</a>
				{/each}
			</div>
		</section>
	{/if}

	{#if recordings.length}<LightStrings notes={recordings} strung={$showStrings} />{/if}

	{#if film}
		<section class="film">
			{#if filmPlaying}
				<iframe
					src={`${film.videos[0]}&autoplay=1`}
					title={film.title}
					allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
					allowfullscreen
				></iframe>
			{:else}
				<img src="/assets/home/dancefilm.webp" alt="Still from the dance film: a dancer with closed eyes in low light" loading="lazy" />
				<div class="film-text">
					<h2>Whirling, Onward…</h2>
					<p>A dance film for my orchestra piece.</p>
					<button class="button" type="button" on:click={() => (filmPlaying = true)}>Watch the film</button>
				</div>
			{/if}
		</section>
	{/if}

	<section class="art">
		<div class="art-head">
			<h2>I love drawing, too</h2>
			<a class="quiet" href="/art">See all the art<Chevron /></a>
		</div>
		{#each drawings as d}
			<a class="drawing" href={`/art?piece=artwork-${d.n}`} aria-label={`${d.title}, in the art gallery`}>
				<img src={`/assets/home/art-${d.n}.webp`} alt={d.alt} loading="lazy" />
			</a>
		{/each}
	</section>

	<section class="contact" id="contact">
		<div class="sky">
			<div class="drawn">
				<img src="/assets/home/girl-and-dog.webp" alt="My drawing of a girl and her dog on a small planet, looking at the stars" width="1100" height="1467" loading="lazy" />
				<img class="below" src="/assets/home/girl-and-dog.webp" alt="" loading="lazy" />
			</div>
			<i style="--blur:3px;--from:62%;--to:78%"></i>
			<i style="--blur:8px;--from:72%;--to:90%"></i>
			<i style="--blur:18px;--from:84%;--to:100%"></i>
		</div>
		<div class="contact-text">
			<h2>Anybody out there?</h2>
			<p>I'd love to hear from you, whether you have a project in mind or just want to say hello.</p>
			<div class="contact-actions">
				<a class="button" href="/contact?type=general">Message me</a>
				<a class="button outline" href="/contact?type=musicCommission">Commission a Piece</a>
			</div>
			<ul class="social">
				{#each social as s}
					<li><a href={s.href} target="_blank"><Icon data={s.icon} scale={1.25} /><span>{s.name}</span></a></li>
				{/each}
			</ul>
		</div>
	</section>

	<CinematicFooter />
</div>

<PhotoToneSwitch {tone} {shot} />

<style>
	.page { --gutter: clamp(1.25rem, 4.5vw, 4.5rem); --footer: calc(5.5rem + env(safe-area-inset-bottom)); --dim: #a5a3a8; position: relative; z-index: 2; margin-top: -5rem; background: #0b0b0d; color: #f4f3f1; font-weight: 300; }
	a:focus-visible, button:focus-visible, .reel:focus-visible { outline: 2px solid #fff; outline-offset: 4px; }
	h2 { font-size: clamp(2rem, 4vw, 3.5rem); font-weight: 200; line-height: 1.1; letter-spacing: -0.02em; }

	.hero { position: relative; height: 100svh; min-height: 38rem; overflow: hidden; display: flex; align-items: flex-end; }
	.photo { position: absolute; top: 4.25rem; left: 0; width: 100%; height: calc(100% - 4.25rem); --at: 60% 0; filter: brightness(0.72); transition: filter 3s ease, transform 14s ease-out; animation: lights 2.2s ease-out; }
	.photo.shot-2 { --at: 50% 6%; }
	.photo.shot-3 { --at: 50% 0; }
	.photo img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; object-position: var(--at); -webkit-mask-image: var(--m, none); mask-image: var(--m, none); }
	/* Continues the wall up behind the menu, so the fade has no edge to hide: the photo flipped upward and
	   stretched, so only its top sliver of bare wall shows, never a reflection of the head. */
	.photo .above { transform: scaleY(-6); transform-origin: top; }
	.playing .photo { filter: brightness(1); transform: scale(1.05); }
	@keyframes lights { from { filter: brightness(0); } }
	.shade { position: absolute; inset: 0; background: linear-gradient(to top, #0b0b0d 2%, #0b0b0dc9 26%, #0b0b0d00 62%); }
	/* Eased at both ends: a straight fade leaves a visible line where it stops. */
	.shade::before { content: ''; position: absolute; inset: 0 0 auto; height: 14rem; background: linear-gradient(#0b0b0d, #0b0b0def 15%, #0b0b0dc8 30%, #0b0b0d93 45%, #0b0b0d5a 60%, #0b0b0d28 75%, #0b0b0d0a 88%, #0b0b0d00); }
	.credits { position: relative; width: 100%; display: flex; flex-wrap: wrap; align-items: flex-end; justify-content: space-between; gap: 2rem 4rem; padding: 0 var(--gutter) clamp(2rem, 5vh, 3.5rem); }
	.mark { display: flex; align-items: center; gap: calc(clamp(0.9rem, 2vw, 2rem) * var(--s)); }
	.mark img { height: calc(clamp(5.5rem, 11vw, 10rem) * var(--s)); width: auto; filter: invert(1); }
	h1 { font-family: 'Zen Kurenaido', sans-serif; font-size: calc(clamp(1.2rem, 4.1vw, 4.2rem) * var(--s)); line-height: 1.1; letter-spacing: 0.14em; text-transform: uppercase; }
	.mark p { margin-top: calc(0.5rem * var(--s)); font-size: max(0.75rem, clamp(0.82rem, 1.4vw, 1.3rem) * var(--s)); color: #d6d4d2; }
	.hero-social { display: flex; margin: 0.15rem 0 -0.6rem -0.65rem; }
	.hero-social a { display: grid; place-items: center; min-width: 2.75rem; height: 2.75rem; color: #cfcdca; transition: color 0.2s; }
	.hero-social a:hover { color: #fff; }

	.player { display: flex; align-items: center; gap: 1.1rem; width: min(100%, 23rem); }
	.player button { flex: none; display: grid; place-items: center; width: 4.25rem; height: 4.25rem; border-radius: 50%; background: #f4f3f1; color: #0b0b0d; cursor: pointer; transition: transform 0.2s ease-out; }
	.player button:hover { transform: scale(1.06); }
	.player svg { width: 1.7rem; fill: currentColor; }
	.now { flex: 1; min-width: 0; }
	.now a { font-weight: 600; }
	.now a span { font-weight: 300; }
	.now p { font-size: 0.9rem; color: #cfcdca; }
	.scrub { display: flex; align-items: center; gap: 0.75rem; font-size: 0.8rem; font-variant-numeric: tabular-nums; color: #cfcdca; white-space: nowrap; }
	input[type='range'] { flex: 1; min-width: 0; height: 1.5rem; appearance: none; background: linear-gradient(to right, #fff var(--p), #ffffff4d var(--p)) center / 100% 2px no-repeat; cursor: pointer; }
	input[type='range']::-webkit-slider-thumb { appearance: none; width: 10px; height: 10px; border-radius: 50%; background: #fff; }
	input[type='range']::-moz-range-thumb { width: 10px; height: 10px; border: 0; border-radius: 50%; background: #fff; }

	.button { padding: 0.8rem 1.5rem; border-radius: 999px; background: #f4f3f1; color: #0b0b0d; font-weight: 600; cursor: pointer; transition: background 0.2s; }
	.button:hover { background: #cfcdca; }
	.quiet { text-decoration: underline; text-decoration-color: #ffffff66; text-underline-offset: 0.35em; }
	.quiet:hover { text-decoration-color: #fff; }

	.works-head { display: flex; flex-direction: column; align-items: flex-start; gap: 0.75rem; padding: 0 var(--gutter); }
	.reel { display: flex; gap: clamp(1rem, 2vw, 2rem); margin-top: 2rem; padding: 0.5rem var(--gutter) 2rem; overflow-x: auto; scroll-snap-type: x proximity; scroll-padding-left: var(--gutter); scrollbar-width: thin; scrollbar-color: #55545a transparent; }
	.reel a { flex: none; width: clamp(15rem, 26vw, 24rem); scroll-snap-align: start; }
	.reel img { width: 100%; aspect-ratio: 1; object-fit: cover; margin-bottom: 1rem; filter: brightness(0.82); transition: filter 0.4s; }
	.reel a:hover img, .reel a:focus-visible img { filter: none; }
	.reel strong { display: block; font-size: 1.2rem; font-weight: 500; }
	.reel span { display: block; color: var(--dim); }
	.reel .score { color: #f4f3f1; }

	.film { position: relative; margin-top: clamp(4rem, 8vw, 7rem); height: min(90svh, 56vw); min-height: 30rem; overflow: hidden; }
	.film img { width: 100%; height: 100%; object-fit: cover; object-position: 50% 32%; }
	.film iframe { width: 100%; height: 100%; }
	.film-text { position: absolute; inset: 0; display: flex; flex-direction: column; align-items: flex-start; justify-content: flex-end; padding: var(--gutter); background: linear-gradient(to top right, #0b0b0de6, #0b0b0d00 60%); }
	.film-text p { margin: 0.75rem 0 1.5rem; font-size: 1.15rem; }

	.art { margin-top: clamp(5rem, 9vw, 8rem); display: grid; grid-template-columns: repeat(4, 1fr); gap: clamp(0.75rem, 1.5vw, 1.5rem); padding: 0 var(--gutter); }
	.art img { width: 100%; aspect-ratio: 3/4; object-fit: cover; }
	.art-head { grid-column: 1 / -1; display: flex; flex-direction: column; align-items: flex-start; gap: 0.75rem; margin-bottom: 1rem; }
	.drawing img { filter: brightness(0.88); transition: filter 0.4s; }
	.drawing:hover img, .drawing:focus-visible img { filter: none; }

	/* The drawing slides under the text, getting blurrier and darker toward the edge they share. */
	.contact { --edge: to right; position: relative; display: grid; grid-template-columns: 1fr 1fr; align-items: center; min-height: calc(min(62vw, 58rem) + var(--footer)); margin-top: clamp(5rem, 11vw, 10rem); padding-bottom: var(--footer); background: #000; overflow: hidden; }
	.sky { position: absolute; inset: 0 auto 0 0; width: 66%; -webkit-mask-image: linear-gradient(var(--edge), #000 66%, #0009 82%, transparent); mask-image: linear-gradient(var(--edge), #000 66%, #0009 82%, transparent); }
	.drawn { position: absolute; inset: 0 0 var(--footer); }
	/* Carries the planet on beneath the glass footer: the drawing flipped and stretched from its bottom edge. */
	.sky .below { position: absolute; inset: 0; transform: scaleY(-5); transform-origin: bottom; }
	.sky img { width: 100%; height: 100%; object-fit: cover; object-position: 50% 100%; }
	.sky i { position: absolute; inset: 0; -webkit-backdrop-filter: blur(var(--blur)); backdrop-filter: blur(var(--blur)); -webkit-mask-image: linear-gradient(var(--edge), transparent var(--from), #000 var(--to)); mask-image: linear-gradient(var(--edge), transparent var(--from), #000 var(--to)); }
	.contact-text { position: relative; grid-column: 2; padding: 4rem var(--gutter) 4rem 0; }
	.contact h2 { font-family: 'Zen Kurenaido', sans-serif; font-size: clamp(2.4rem, 5.5vw, 4.8rem); font-weight: 400; letter-spacing: 0; }
	.contact p { max-width: 24em; margin: 1.25rem 0 2rem; font-size: 1.15rem; line-height: 1.6; }
	.contact-actions { display: flex; flex-wrap: wrap; gap: 0.9rem; }
	.button.outline { background: #000; color: #f4f3f1; box-shadow: inset 0 0 0 1.5px #f4f3f1; }
	.button.outline:hover { background: #f4f3f1; color: #0b0b0d; }
	.social { display: flex; flex-wrap: wrap; gap: 0.25rem 1.75rem; margin-top: 2.5rem; }
	.social a { display: flex; align-items: center; gap: 0.6rem; min-height: 2.75rem; color: #cfcdca; transition: color 0.2s; }
	.social a:hover { color: #fff; }
	.social a:hover span { text-decoration: underline; text-underline-offset: 0.35em; }

	/* Photo 3 sits a little higher, under a lighter shade, so the piano keys show. */
	@media (min-width: 801px) {
		.photo.shot-3 { top: calc(4.25rem - 2.8vw); height: calc(100% - 4.25rem + 2.8vw); }
		.photo.shot-3 ~ .shade { background: linear-gradient(to top, #0b0b0d 1%, #0b0b0d80 15%, #0b0b0d40 32%, #0b0b0d00 55%); }
	}

	/* Photo 2 is square: filling a wide screen would enlarge it, so show it smaller and fade its sides. */
	@media (min-width: 801px) and (min-aspect-ratio: 5/4) {
		.photo.shot-2 { --m: linear-gradient(to right, transparent, #0008 14%, #000 32%, #000 70%, #0008 87%, transparent); left: auto; right: 9%; width: min(74%, 122svh); --at: 50% 0; }
	}

	@media (max-width: 800px) {
		.photo { --at: 58% 0; height: 74%; }
		.photo.shot-2 { --at: 66% 0; }
		.photo.shot-3 { --at: 72% 0; }
		.shade::before { height: 12rem; }
		.shade { background: linear-gradient(to top, #0b0b0d 24%, #0b0b0db3 42%, #0b0b0d00 66%); }
		.contact { grid-template-columns: 1fr; }
		.contact { --edge: to top; min-height: 0; }
		.contact-text { grid-column: 1; padding: 4.5rem var(--gutter) 0; }
		.page { --footer: calc(8.5rem + env(safe-area-inset-bottom)); }
		.sky { position: relative; inset: auto; grid-row: 2; width: 100%; margin: -32vw 0 calc(-1 * var(--footer)); padding-bottom: var(--footer); }
		.drawn { position: relative; inset: auto; aspect-ratio: 3/4; }
		.art { grid-template-columns: repeat(2, 1fr); }
	}
	@media (prefers-reduced-motion: reduce) {
		.photo { animation: none; transition: none; }
		.playing .photo { transform: none; }
	}
</style>
