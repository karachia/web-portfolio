<script lang="ts">
	import '../app.css';
	import CinematicNav from '$lib/components/CinematicNav.svelte';
	import { afterNavigate, onNavigate } from '$app/navigation';
	import { page } from '$app/stores';

	// Create canonical URL based on current page
	$: canonicalUrl = `https://sinakarachiani.com${$page.url.pathname}`;

	// Going to another page: the old one quickly fades to black, then the new one fades in. The menu stays.
	let view: HTMLElement;
	let leaving: Animation | null = null;
	onNavigate(async ({ from, to, complete }) => {
		if (from?.url.pathname === to?.url.pathname || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
		const out = (leaving = view.animate({ opacity: [1, 0] }, { duration: 150, easing: 'ease-in', fill: 'forwards' }));
		complete.catch(() => out.cancel());
		// The timer is for tabs in the background, where animations stand still.
		await Promise.race([out.finished.catch(() => {}), new Promise((done) => setTimeout(done, 250))]);
	});
	afterNavigate(() => {
		if (!leaving) return;
		leaving.cancel();
		leaving = null;
		view.animate({ opacity: [0, 1] }, { duration: 450, easing: 'ease-out' });
	});

</script>

<CinematicNav />
<div class="pt-20" bind:this={view}>
	<slot />
</div>

<svelte:head>
	<title>Sina Karachiani</title>
	<meta name="description" content="Portfolio of Sina Karachiani, composer, artist, and software engineer." />
	<link rel="canonical" href={canonicalUrl} />
	<meta property="og:url" content="https://sinakarachiani.com/" />
	<meta name="robots" content="index, follow" />
	<meta name="googlebot" content="index, follow" />
	<meta name="author" content="Sina Karachiani" />
	<meta name="keywords" content="Sina Karachiani, composer, artist, pianist, software engineer, San Francisco, music, art, portfolio, new music, composition, piano, apple, AR, VR, Augmented Reality, Virtual Reality, Mixed Reality, Music Technology, Painter, illustrator, paint, illustration, Sina, Karachiani, Persian, American, Iranian, Iranian-American, Iranian-American Artist, Iranian-American Composer, Iranian-American Pianist, Iranian-American Software Engineer, Iranian-American Artist, Iranian-American Composer, Iranian-American Pianist, Iranian-American Software Engineer" />
	<meta name="language" content="en" />
	<meta name="revisit-after" content="7 days" />
	<script type="application/ld+json">
		{
			"@context": "https://schema.org",
			"@type": "Person",
			"name": "Sina Karachiani",
			"url": "https://sinakarachiani.com/",
			"description": "Composer, artist, pianist, and software engineer based in San Francisco, CA",
			"jobTitle": "Composer, Artist, Pianist, Software Engineer",
			"worksFor": {
				"@type": "Organization",
				"name": "Apple"
			},
			"address": {
				"@type": "PostalAddress",
				"addressLocality": "San Francisco",
				"addressRegion": "CA",
				"addressCountry": "US"
			},
			"sameAs": [
				"https://www.linkedin.com/in/sina-karachiani-5b9b8593/",
				"https://github.com/karachia",
				"https://www.instagram.com/skarachiani/",
				"https://soundcloud.com/sinakarachiani",
				"https://www.youtube.com/@SinaKarachianiMusic",
				"https://www.instagram.com/sina.karachiani.music/"
			]
		}
	</script>
	<script type="application/ld+json">
		{
			"@context": "https://schema.org",
			"@type": "WebSite",
			"name": "Sina Karachiani Portfolio",
			"url": "https://sinakarachiani.com/",
			"description": "Portfolio website of Sina Karachiani, composer, artist, and software engineer",
			"author": {
				"@type": "Person",
				"name": "Sina Karachiani"
			},
			"potentialAction": {
				"@type": "SearchAction",
				"target": "https://sinakarachiani.com/search?q={search_term_string}",
				"query-input": "required name=search_term_string"
			}
		}
	</script>
</svelte:head>
