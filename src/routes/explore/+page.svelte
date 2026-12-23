<!-- A short list of links, for social media profiles. -->
<script lang="ts">
	import { onMount } from 'svelte';
	import Icon from 'svelte-awesome';
	import facebook from 'svelte-awesome/icons/facebook';
	import instagram from 'svelte-awesome/icons/instagram';
	import linkedin from 'svelte-awesome/icons/linkedin';
	import soundcloud from 'svelte-awesome/icons/soundcloud';
	import youtube from 'svelte-awesome/icons/youtube';
	import Chevron from '$lib/components/Chevron.svelte';
	import StageDialog from '$lib/components/StageDialog.svelte';
	import StagePage from '$lib/components/StagePage.svelte';
	import { coverOf, loadMusic, splitTitle } from '$lib/homeData';

	const social = [
		{ name: 'YouTube', icon: youtube, href: 'https://www.youtube.com/@SinaKarachianiMusic/' },
		{ name: 'Instagram', icon: instagram, href: 'https://instagram.com/sina.karachiani.music' },
		{ name: 'LinkedIn', icon: linkedin, href: 'https://www.linkedin.com/in/sina-karachiani-5b9b8593/' },
		{ name: 'Facebook', icon: facebook, href: 'https://www.facebook.com/sina.karachiani/' },
		{ name: 'SoundCloud', icon: soundcloud, href: 'https://soundcloud.com/sinakarachiani' }
	];
	const services = { spotify: ['Spotify', 'spotify'], appleMusic: ['Apple Music', 'apple-music'], youtubeMusic: ['YouTube Music', 'youtube-music'], amazonMusic: ['Amazon Music', 'amazon-music'], soundcloud: ['SoundCloud', 'soundcloud'] };

	/** Chosen in static/data/explore.json. "streaming" opens the piece's streaming services, "link" goes elsewhere, and without either it's the piece's page. */
	let links: any[] = [];
	onMount(async () => {
		try {
			const [chosen, music] = await Promise.all([fetch('/data/explore.json').then((r) => r.json()), loadMusic()]);
			links = chosen.flatMap((l: any) => {
				const piece = music.find((p) => p.id === l.piece);
				return piece ? [{ ...l, piece, title: splitTitle(piece.title).latin, image: l.image ?? coverOf(piece), href: l.streaming ? '' : (l.link ?? `/music/${piece.id}`) }] : [];
			});
		} catch {
			// The buttons to the rest of the site are still there.
		}
	});
	let streaming: any = null;
	$: recordings = streaming?.piece.recordings ?? {};
</script>

<svelte:head>
	<title>Explore - Sina Karachiani</title>
	<meta name="description" content="Watch, stream, and follow the music of Sina Karachiani." />
</svelte:head>

<StagePage beams={['#b592ff', '#45d1b8']}>
	<div class="column">
		<header>
			<img src="/assets/home/logo.webp" alt="" width="290" height="600" />
			<h1>Sina Karachiani</h1>
			<p>Composer • Artist • Pianist • Engineer</p>
			<ul class="social">
				{#each social as s}<li><a href={s.href} target="_blank" rel="noopener" aria-label={s.name}><Icon data={s.icon} scale={s.name === 'SoundCloud' ? 1.45 : 1.2} /></a></li>{/each}
			</ul>
		</header>
		<ul class="links">
			{#each links as l}
				<li>
					{#if l.href}
						<a href={l.href} target={l.href.startsWith('http') ? '_blank' : undefined} rel="noopener"><img src={l.image} alt="" /><span><strong>{l.title}</strong>{l.text}</span><Chevron /></a>
					{:else}
						<button type="button" aria-haspopup="dialog" on:click={() => (streaming = l)}><img src={l.image} alt="" /><span><strong>{l.title}</strong>{l.text}</span><Chevron /></button>
					{/if}
				</li>
			{/each}
		</ul>
		<p class="ways"><a class="pill" href="/">Visit my website</a><a class="pill filled" href="/contact">Contact me</a></p>
	</div>
</StagePage>

{#if streaming}
	<StageDialog width="26rem" light="#b592ff" label={`Stream ${streaming.title}`} on:close={() => (streaming = null)}>
		<div class="stream">
			<h2>{streaming.title}</h2>
			<p>Stream it on</p>
			<ul>
				{#each Object.entries(services).filter(([key]) => recordings[key]) as [key, [name, icon]]}
					<li><a href={recordings[key]} target="_blank" rel="noopener"><img src={`/assets/mono/${icon}.svg`} alt="" />{name}<Chevron /></a></li>
				{:else}
					<li>The links couldn't load. <a class="plain" href={`/music/${streaming.piece.id}`}>Open the piece instead</a></li>
				{/each}
			</ul>
		</div>
	</StageDialog>
{/if}

<style>
	.column { max-width: 32rem; margin: 0 auto; }
	header { display: grid; justify-items: center; text-align: center; }
	header img { width: auto; height: 6rem; filter: invert(1); }
	header h1 { margin-top: 1rem; font-family: 'Zen Kurenaido', sans-serif; font-size: clamp(1.35rem, 6vw, 2rem); font-weight: 400; letter-spacing: 0.14em; text-transform: uppercase; }
	header p { margin-top: 0.4rem; color: #cfcdca; }
	.social { display: flex; margin-top: 0.5rem; }
	.social a { display: grid; place-items: center; width: 2.9rem; height: 2.75rem; color: #cfcdca; transition: color 0.2s; }
	.social a:hover { color: #fff; }

	.links { display: grid; gap: 0.75rem; margin-top: 1.75rem; }
	.links a, .links button { display: flex; align-items: center; gap: 1rem; width: 100%; padding: 0.6rem 1.25rem 0.6rem 0.6rem; border-radius: 0.9rem; background: rgb(24 24 28 / 0.75); box-shadow: inset 0 0 0 1px #ffffff1f; text-align: left; cursor: pointer; transition: background 0.2s, box-shadow 0.2s; }
	.links a:hover, .links button:hover { background: color-mix(in srgb, var(--light) 20%, #18181c); box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--light) 50%, transparent); }
	.links img { flex: none; width: 3.75rem; height: 3.75rem; object-fit: cover; border-radius: 0.5rem; }
	.links span { flex: 1; min-width: 0; line-height: 1.4; color: #cfcdca; }
	.links strong { display: block; font-size: 1.1rem; font-weight: 500; color: #f4f3f1; }
	.ways { display: flex; flex-wrap: wrap; justify-content: center; align-items: center; gap: 0.75rem 1rem; margin-top: 2rem; }

	.stream { padding: 1.25rem 1.25rem 1.5rem; }
	.stream h2 { padding-right: 2.5rem; font-size: 1.6rem; font-weight: 300; letter-spacing: -0.02em; }
	.stream p { color: #a5a3a8; }
	.stream ul { margin-top: 0.75rem; }
	.stream li a:not(.plain) { display: flex; align-items: center; gap: 0.9rem; min-height: 3.25rem; padding: 0 0.75rem; margin: 0 -0.75rem; border-radius: 0.6rem; outline: none; transition: background 0.2s; }
	.stream li a:not(.plain) > :global(svg) { margin-left: auto; }
	.stream li a:hover, .stream li a:focus-visible { background: #ffffff14; }
	.stream img { width: 1.9rem; height: 1.9rem; }
	.plain { text-decoration: underline; }
</style>
