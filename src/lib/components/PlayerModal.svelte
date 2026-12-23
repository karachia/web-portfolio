<script lang="ts">
	import { createEventDispatcher, onMount } from 'svelte';
	import Chevron from '$lib/components/Chevron.svelte';
	import { baseTitle, forces, sources } from '$lib/catalog';
	import { coverOf, splitTitle } from '$lib/homeData';

	export let piece: any;
	export let light = '#f4f3f1';

	const dispatch = createEventDispatcher();
	const options = sources(piece);
	const title = splitTitle(baseTitle(piece)).latin;
	let current = options[0];
	let dialog: HTMLDialogElement;

	onMount(() => {
		dialog.showModal();
		document.body.style.overflow = 'hidden';
		return () => (document.body.style.overflow = '');
	});
</script>

<!-- Escape already closes a dialog; the click handler adds closing by pressing outside it. -->
<!-- svelte-ignore a11y_click_events_have_key_events -->
<!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
<dialog bind:this={dialog} style={`--light:${light}`} aria-label={`${title}, recording`} on:close={() => dispatch('close')} on:click={(e) => e.target === dialog && dialog.close()}>
	<div class="box">
		<header class:tabbed={options.length > 1}>
			<p><strong>{title}</strong> <span>{forces(piece)}</span></p>
			{#if options.length > 1}
				<div class="tabs" role="group" aria-label="Recording">
					{#each options as o}<button type="button" aria-pressed={o === current} on:click={() => (current = o)}>{o.label}</button>{/each}
				</div>
			{/if}
			<a href={`/music/${piece.id}`}><span>About <span class="rest">this piece</span></span><Chevron /></a>
			<button type="button" class="close" aria-label="Close" on:click={() => dialog.close()}><svg viewBox="0 0 20 20" aria-hidden="true"><path d="m4 4 12 12M16 4 4 16" /></svg></button>
		</header>

		{#key current}
			{#if current.kind === 'video'}
				<iframe class="video" src={current.url} title={`${title}, video`} allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe>
			{:else if current.kind === 'file'}
				<div class="file">
					<img src={coverOf(piece)} alt="" />
					<div>
						<p>{current.recording.title}</p>
						{#if current.recording.subtitle}<p class="dim">{current.recording.subtitle}</p>{/if}
						<audio src={current.url} controls autoplay></audio>
						{#if current.recording.legalNote}<p class="note">{@html current.recording.legalNote}</p>{/if}
					</div>
				</div>
			{:else if current.kind === 'soundcloud'}
				<div class="file">
					{#if piece.cover ?? piece.image}<img src={coverOf(piece)} alt="" />{/if}
					<iframe class="cloud" src={current.url} height={current.height ?? 180} title={`${title}, audio`} allow="autoplay"></iframe>
				</div>
			{:else}
				<iframe class="album" src={current.url} height={current.height ?? 180} title={`${title}, audio`} allow="autoplay; encrypted-media; clipboard-write"></iframe>
			{/if}
		{/key}
	</div>
</dialog>

<style>
	dialog { width: min(60rem, 100vw - 2rem, (100svh - 11rem) * 16 / 9); min-width: min(22rem, 100vw - 2rem); max-width: none; margin: auto; padding: 0; border: 1px solid #ffffff26; border-top-color: var(--light); border-radius: 0.75rem; overflow: hidden; background: #0b0b0d; color: #f4f3f1; font-weight: 300; box-shadow: 0 -2rem 8rem -2rem color-mix(in srgb, var(--light) 35%, transparent); animation: rise 0.3s ease-out; }
	dialog::backdrop { background: rgb(5 5 7 / 0.82); -webkit-backdrop-filter: blur(6px); backdrop-filter: blur(6px); }
	@keyframes rise { from { opacity: 0; transform: translateY(12px); } }
	a:focus-visible, button:focus-visible { outline: 2px solid #fff; outline-offset: -2px; }
	header { display: flex; align-items: center; gap: 0.5rem 1.25rem; padding: 0.5rem 0.5rem 0.5rem 1.25rem; }
	header p { flex: 1; min-width: 0; padding: 0.4rem 0; line-height: 1.35; }
	header a span { color: inherit; }
	header a { white-space: nowrap; padding: 0.6rem 0; }
	strong { margin-right: 0.5rem; font-weight: 600; }
	header span, .dim, .note { color: #a5a3a8; }
	.close { margin-left: -0.5rem; display: grid; place-items: center; flex: none; width: 2.75rem; height: 2.75rem; cursor: pointer; }
	.close svg { width: 1.1rem; fill: none; stroke: currentColor; stroke-width: 1.5; stroke-linecap: round; }
	iframe { display: block; width: 100%; background: #000; }
	/* SoundCloud's player only comes in white, so its colors are flipped: white turns black and hues stay put. */
	.cloud { flex: 1; min-width: 0; background: #fff; filter: invert(0.955) hue-rotate(180deg); }
	.video { aspect-ratio: 16 / 9; }
	.file { display: flex; align-items: center; gap: 1.5rem; padding: 0.5rem 1.25rem 1.25rem; }
	.album { width: calc(100% - 2.5rem); margin: 0.5rem 1.25rem 1.25rem; border-radius: 12px; background: none; }
	.file img { flex: none; width: 10rem; aspect-ratio: 1; object-fit: cover; }
	.file > div { flex: 1; min-width: 0; }
	audio { width: 100%; margin-top: 1rem; color-scheme: dark; }
	.note { margin-top: 0.75rem; font-size: 0.875rem; }
	.note :global(a) { text-decoration: underline; }
	.tabs { display: flex; padding: 0.2rem; border-radius: 999px; box-shadow: inset 0 0 0 1px #ffffff33; }
	.tabs button { min-height: 2.1rem; padding: 0 0.95rem; border-radius: 999px; font-size: 0.95rem; font-weight: 400; color: #cfcdca; white-space: nowrap; cursor: pointer; transition: background 0.2s, color 0.2s; }
	.tabs button:hover { color: #fff; }
	.tabs [aria-pressed='true'], .tabs [aria-pressed='true']:hover { background: var(--light); color: #0b0b0d; font-weight: 500; }
	/* With tabs: title and close on the first line, tabs and link on the second. */
	@media (max-width: 700px) {
		.tabbed { flex-wrap: wrap; }
		.tabbed p { flex-basis: calc(100% - 4rem); }
		.tabbed .close { order: 1; }
		.tabs { order: 2; margin-left: -0.25rem; }
		.tabbed a { order: 3; margin-left: auto; margin-right: 0.75rem; }
	}
	@media (max-width: 480px) {
		.tabbed { column-gap: 0.5rem; }
		.tabbed a { margin-right: 0.5rem; }
		.tabs button { padding: 0 0.65rem; }
		.rest { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
	}
	@media (max-width: 600px) { .cloud { flex: none; } .file { flex-direction: column; align-items: stretch; } .file img { width: 7rem; } }
	@media (prefers-reduced-motion: reduce) { dialog { animation: none; } }
</style>
