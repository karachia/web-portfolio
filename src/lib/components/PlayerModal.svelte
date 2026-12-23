<script lang="ts">
	import Chevron from '$lib/components/Chevron.svelte';
	import { baseTitle, forces, sources } from '$lib/catalog';
	import RecordingPlayer from '$lib/components/RecordingPlayer.svelte';
	import StageDialog from '$lib/components/StageDialog.svelte';
	import { splitTitle } from '$lib/homeData';

	export let piece: any;
	export let light = '#f4f3f1';
	/** Opens on the released album or single instead of the first video. */
	export let album = false;

	const options = sources(piece);
	const title = splitTitle(baseTitle(piece)).latin;
	// A film isn't written "for" anything.
	const written = forces(piece) === 'Dance film' ? 'Dance film' : `for ${forces(piece)}`;
	let current = (album && options.find((o) => o.kind === 'album')) || options[0];
</script>

<StageDialog {light} width="60rem, (100svh - 14rem) * 16 / 9" label={`${title}, recording`} on:close>
	<header>
		<h2>{title}</h2>
		<div class="details" class:tabbed={options.length > 1}>
			<p class="dim">{written}</p>
			<a href={`/music/${piece.id}`}><span>About <span class="rest">this piece</span></span><Chevron /></a>
			{#if options.length > 1}
				<div class="tabs" role="group" aria-label="Recording">
					{#each options as o}<button type="button" aria-pressed={o === current} on:click={() => (current = o)}>{o.label}</button>{/each}
				</div>
			{/if}
		</div>
	</header>

	{#key current}
		<RecordingPlayer {piece} {title} source={current} autoplay cover />
	{/key}
</StageDialog>

<style>
	/* No borders on focus. Moving with the keyboard shows a soft fill or an underline instead. */
	a, button { outline: none; }
	.tabs button:focus-visible { background: #ffffff2e; color: #fff; }
	.tabs [aria-pressed='true']:focus-visible { background: #fff; color: #0b0b0d; }
	a:focus-visible span { text-decoration: underline; text-underline-offset: 0.3em; }
	header { padding: 1rem 1.25rem 0.75rem; }
	h2 { min-height: 2.5rem; padding-right: 2.5rem; font-size: clamp(1.5rem, 3vw, 1.9rem); font-weight: 300; letter-spacing: -0.02em; line-height: 1.25; }
	.details { display: flex; flex-wrap: wrap; align-items: center; gap: 0 1.25rem; }
	.details p { flex-basis: 100%; margin-bottom: 0.4rem; font-style: italic; line-height: 1.4; }
	.details a { display: flex; align-items: center; min-height: 2.5rem; white-space: nowrap; }
	.tabs { margin-left: auto; }
	.dim { color: #a5a3a8; }
	.tabs { display: flex; padding: 0.2rem; border-radius: 999px; box-shadow: inset 0 0 0 1px #ffffff33; }
	.tabs button { min-height: 2.1rem; padding: 0 0.95rem; border-radius: 999px; font-size: 0.95rem; font-weight: 400; color: #cfcdca; white-space: nowrap; cursor: pointer; transition: background 0.2s, color 0.2s; }
	.tabs button:hover { color: #fff; }
	.tabs [aria-pressed='true'], .tabs [aria-pressed='true']:hover { background: var(--fill); box-shadow: var(--edge); color: #fff; font-weight: 500; }
	@media (max-width: 480px) {
		.tabbed { column-gap: 0.5rem; }
		.tabs button { padding: 0 0.65rem; }
		.tabbed .rest { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
	}
</style>
