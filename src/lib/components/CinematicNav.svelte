<script lang="ts">
	import { onDestroy } from 'svelte';
	import { page } from '$app/stores';
	import { nowPlaying } from '$lib/nowPlaying';

	const links = [
		{ name: 'Music', href: '/music' },
		{ name: 'Recordings', href: '/media' },
		{ name: 'Art', href: '/art' },
		{ name: 'About', href: '/about' },
		{ name: 'Contact', href: '/contact' }
	];

	let scrollY = 0;
	let innerHeight = 800;
	let open = false;
	let menuButton: HTMLButtonElement;

	// The home hero already shows the logo and name, so there the bar only takes them on once the hero has gone.
	$: home = $page.url.pathname === '/';
	$: past = !home || scrollY > innerHeight * 0.65;
	// The bar turns to glass at that same point on the home page, and elsewhere once the page's heading reaches it.
	// Until then it has no edge, only a gradual fade.
	let header: HTMLElement;
	$: glass = home ? past : scrollY > 0 && headingReached(scrollY);
	function headingReached(_: number) {
		const heading = document.querySelector('h1');
		return !heading || !header || heading.getBoundingClientRect().top <= header.offsetHeight;
	}
	$: document.body.style.overflow = open ? 'hidden' : '';
	onDestroy(() => (document.body.style.overflow = ''));

	function handleKey(e: KeyboardEvent) {
		if (e.key === 'Escape' && open) {
			open = false;
			menuButton.focus();
		}
	}
	function toTop(e: MouseEvent) {
		open = false;
		if (!home) return;
		e.preventDefault();
		const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
		window.scrollTo({ top: 0, behavior: still ? 'auto' : 'smooth' });
	}
</script>

<svelte:window bind:scrollY bind:innerHeight on:keydown={handleKey} on:resize={() => window.innerWidth > 760 && (open = false)} />

<header class:past class:glass class:open class:soft={!home && !glass} bind:this={header}>
	<a class="brand" href="/" on:click={toTop} inert={!past && !open} aria-label={home ? 'Sina Karachiani, back to top' : 'Sina Karachiani, home'}>
		<img src="/images/site/logo-200.webp" alt="" width="290" height="600" />
		<span>Sina Karachiani</span>
	</a>

	{#if $nowPlaying?.playing && past && !open}
		<button class="playing" type="button" on:click={$nowPlaying.toggle} aria-label={`Pause ${$nowPlaying.title}`}>
			<i></i><i></i><i></i>
			<span>{$nowPlaying.title}</span>
		</button>
	{/if}

	<nav class="bar" aria-label="Main">
		{#each links as link}<a href={link.href} aria-current={$page.url.pathname === link.href ? 'page' : $page.url.pathname.startsWith(`${link.href}/`) ? 'true' : undefined}>{link.name}</a>{/each}
	</nav>

	<button
		class="menu"
		type="button"
		bind:this={menuButton}
		aria-expanded={open}
		aria-controls="full-menu"
		on:click={() => (open = !open)}>{open ? 'Close' : 'Menu'}</button
	>
</header>

{#if open}
	<nav class="full" id="full-menu" aria-label="Main">
		{#each links as link, i}
			<a href={link.href} style={`--i:${i}`} on:click={() => (open = false)}>{link.name}</a>
		{/each}
	</nav>
{/if}

<style>
	header { position: fixed; inset: 0 0 auto; z-index: 70; display: flex; align-items: center; gap: 2rem; height: calc(4.5rem + env(safe-area-inset-top)); padding: env(safe-area-inset-top) var(--gutter) 0; color: #f4f3f1; }
	header::before { content: ''; position: absolute; inset: 0; z-index: -1; background: rgb(11 11 13 / 0.6); -webkit-backdrop-filter: blur(20px); backdrop-filter: blur(20px); border-bottom: 1px solid #ffffff1f; opacity: 0; transition: opacity 0.35s; }
	.glass:not(.open)::before { opacity: 1; }
	header::after { content: ''; position: absolute; inset: 0 0 auto; z-index: -1; height: 170%; pointer-events: none; background: linear-gradient(rgb(11 11 13 / 0.9), rgb(11 11 13 / 0.62) 35%, rgb(11 11 13 / 0.25) 68%, transparent); -webkit-backdrop-filter: blur(14px); backdrop-filter: blur(14px); -webkit-mask-image: linear-gradient(#000 35%, transparent); mask-image: linear-gradient(#000 35%, transparent); opacity: 0; transition: opacity 0.35s; }
	.soft:not(.open)::after { opacity: 1; }
	/* Phones and tablets: Safari paints the space around the clock in the page's color and lets nothing else in, so the glass
	   starts in that color and clears up below. No edge shows between the two. */
	@media (hover: none) {
		header::before { background-image: linear-gradient(#0b0b0d, rgb(11 11 13 / 0.6) 25%, transparent 60%); }
		header::after { background: linear-gradient(#0b0b0d, rgb(11 11 13 / 0.62) 35%, rgb(11 11 13 / 0.25) 68%, transparent); }
	}
	a:focus-visible, button:focus-visible { outline: 2px solid #fff; outline-offset: 5px; }

	.brand { display: flex; align-items: center; gap: 0.8rem; opacity: 0; transform: translateY(6px); transition: opacity 0.35s, transform 0.35s; }
	.past .brand, .open .brand { opacity: 1; transform: none; }
	.brand img { height: 2.6rem; width: auto; filter: invert(1); }
	.brand span { font-family: 'Zen Kurenaido', sans-serif; font-size: 1.05rem; letter-spacing: 0.14em; text-transform: uppercase; white-space: nowrap; }

	.bar { display: flex; gap: clamp(1.5rem, 2.8vw, 2.75rem); margin-left: auto; }
	.bar a { position: relative; padding: 0.6rem 0; }
	.bar a::after { content: ''; position: absolute; left: 0; right: 0; bottom: 0.4rem; height: 1px; background: currentColor; transform: scaleX(0); transform-origin: left; transition: transform 0.3s ease-out; }
	.bar a:hover::after, .bar a:focus-visible::after, .bar [aria-current]::after { transform: scaleX(1); }

	.playing { display: flex; align-items: center; gap: 3px; height: 2.75rem; font-size: 0.9rem; color: #cfcdca; cursor: pointer; white-space: nowrap; }
	.playing:hover { color: #fff; }
	.playing span { margin-left: 0.5rem; }
	.playing i { width: 2px; height: 14px; background: currentColor; transform-origin: 50% 100%; animation: level 0.9s ease-in-out infinite alternate; }
	.playing i:nth-child(2) { animation-duration: 0.65s; }
	.playing i:nth-child(3) { animation-duration: 1.1s; }
	@keyframes level { from { transform: scaleY(0.25); } }

	.menu { display: none; margin-left: auto; height: 2.75rem; cursor: pointer; }
	.full { position: fixed; inset: 0; z-index: 65; display: flex; flex-direction: column; justify-content: center; gap: 0.35rem; padding: calc(5rem + env(safe-area-inset-top)) var(--gutter) calc(2rem + env(safe-area-inset-bottom)); background: #0b0b0d; color: #f4f3f1; overflow-y: auto; }
	.full a { width: fit-content; padding: 0.3rem 0; font-size: clamp(2.6rem, 13vw, 4rem); font-weight: 200; line-height: 1.15; letter-spacing: -0.03em; animation: arrive 0.45s calc(var(--i) * 45ms) cubic-bezier(0.2, 0.8, 0.2, 1) backwards; }
	@keyframes arrive { from { opacity: 0; transform: translateY(16px); } }

	@media (max-width: 760px) {
		.bar { display: none; }
		.menu { display: block; }
		header { gap: 1rem; height: calc(3.5rem + env(safe-area-inset-top)); }
		.brand img { height: 2.2rem; }
		.brand span, .playing span { display: none; }
		.open .brand span { display: inline; }
		.playing { padding: 0 0.75rem; }
	}
	@media (max-width: 980px) { .playing span { display: none; } }
	@media (prefers-reduced-motion: reduce) {
		.playing i, .full a { animation: none; }
		.brand, .bar a::after, header::before, header::after { transition: none; }
	}
</style>
