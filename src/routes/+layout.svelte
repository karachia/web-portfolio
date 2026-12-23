<script lang="ts">
	import '../app.css';
	import CinematicNav from '$lib/components/CinematicNav.svelte';
	import { afterNavigate, onNavigate } from '$app/navigation';
	import { page } from '$app/stores';
	import { loadMusic } from '$lib/homeData';
	import { pieceId, seoFor, seoTags } from '$lib/seo';

	// The HTML arrives with the details of its own page (hooks.server.ts). Moving to another page replaces them.
	let described = typeof location === 'undefined' ? '' : location.pathname;
	async function describe(path: string) {
		if (path === described) return;
		described = path;
		const music = pieceId(path) ? await loadMusic().catch(() => []) : [];
		if (path !== described) return;
		const seo = seoFor(path, music);
		document.title = seo.title;
		for (const old of document.head.querySelectorAll('[data-seo]')) old.remove();
		document.head.insertAdjacentHTML('beforeend', seoTags(seo));
	}
	$: describe($page.url.pathname);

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
