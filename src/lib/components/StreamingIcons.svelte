<!-- A row of icons linking to a release on each streaming service it's on, from "recordings" in music.json. -->
<script lang="ts">
	import { streamingLinks } from '$lib/catalog';

	export let piece: any;
	export let title: string;
</script>

<p>
	{#each streamingLinks(piece) as { key, name, icon, href } (key)}<a {href} target="_blank" rel="noopener" aria-label={`${title} on ${name}`} title={name}><img src={`/assets/mono/${icon}.svg`} alt="" /></a>{/each}
</p>

<style>
	p { display: flex; flex-wrap: wrap; margin: 0.35rem 0 0 -0.45rem; }
	a { display: grid; place-items: center; width: 2.5rem; height: 2.75rem; color: #dddbd8; opacity: 0.75; transition: opacity 0.2s; }
	a:hover, a:focus-visible { opacity: 1; }
	img { position: static; width: 1.5rem; height: 1.5rem; }
	/* All five services fit on one line under a small cover. */
	@media (max-width: 480px) { p { flex-wrap: nowrap; margin-left: 0; } a { flex: 0 1 2.5rem; min-width: 0; } }
</style>
