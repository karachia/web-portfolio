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
	// A film isn't written "for" anything.
	const written = forces(piece) === 'Dance film' ? 'Dance film' : `for ${forces(piece)}`;
	let current = options[0];
	let dialog: HTMLDialogElement;

	onMount(() => {
		dialog.showModal();
		dialog.focus(); // otherwise the browser highlights the first button
		document.body.style.overflow = 'hidden';
		return () => (document.body.style.overflow = '');
	});
</script>

<!-- Escape already closes a dialog; the click handler adds closing by pressing outside it. -->
<!-- svelte-ignore a11y_click_events_have_key_events -->
<!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
<dialog bind:this={dialog} tabindex="-1" style={`--light:${light}`} aria-label={`${title}, recording`} on:close={() => dispatch('close')} on:click={(e) => e.target === dialog && dialog.close()}>
	<div class="box">
		<header>
			<h2>{title}</h2>
			<button type="button" class="close" aria-label="Close" on:click={() => dialog.close()}><svg viewBox="0 0 20 20" aria-hidden="true"><path d="m4 4 12 12M16 4 4 16" /></svg></button>
			<div class="details" class:tabbed={options.length > 1}>
				<p class="dim">{written}</p>
				{#if options.length > 1}
					<div class="tabs" role="group" aria-label="Recording">
						{#each options as o}<button type="button" aria-pressed={o === current} on:click={() => (current = o)}>{o.label}</button>{/each}
					</div>
				{/if}
				<a href={`/music/${piece.id}`}><span>About <span class="rest">this piece</span></span><Chevron /></a>
			</div>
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
	dialog { width: min(60rem, 100vw - 2rem, (100svh - 14rem) * 16 / 9); min-width: min(22rem, 100vw - 2rem); max-width: none; margin: auto; padding: 0; border: 0; border-radius: 0.75rem; overflow: hidden; background: radial-gradient(ellipse 65% 11rem at 50% 0, color-mix(in srgb, var(--light) 15%, transparent), color-mix(in srgb, var(--light) 6%, transparent) 50%, transparent) #0b0b0d; color: #f4f3f1; font-weight: 300; box-shadow: 0 -2rem 8rem -2rem color-mix(in srgb, var(--light) 35%, transparent); animation: rise 0.3s ease-out; }
	dialog::backdrop { background: rgb(5 5 7 / 0.82); -webkit-backdrop-filter: blur(6px); backdrop-filter: blur(6px); }
	/* The frame. The spotlight catches the top edge, brightest in the middle, and spills softly around the corners. */
	dialog::after { content: ''; position: absolute; inset: 0; padding: 1px; border-radius: inherit; pointer-events: none; background: radial-gradient(ellipse 72% 8rem at 50% 0, color-mix(in srgb, var(--light) 62%, transparent), color-mix(in srgb, var(--light) 34%, transparent) 60%, transparent), #ffffff1c; -webkit-mask: linear-gradient(#000 0 0) content-box exclude, linear-gradient(#000 0 0); mask: linear-gradient(#000 0 0) content-box exclude, linear-gradient(#000 0 0); }
	@keyframes rise { from { opacity: 0; transform: translateY(12px); } }
	/* No borders on focus. Moving with the keyboard shows a soft fill or an underline instead. */
	dialog, a, button { outline: none; }
	.close:focus-visible { background: #ffffff2e; }
	.tabs button:focus-visible { background: #ffffff2e; color: #fff; }
	.tabs [aria-pressed='true']:focus-visible { background: #fff; color: #0b0b0d; }
	a:focus-visible span { text-decoration: underline; text-underline-offset: 0.3em; }
	header { display: grid; grid-template-columns: minmax(0, 1fr) auto; align-items: start; padding: 1rem 1.25rem 0.9rem; }
	h2 { font-size: clamp(1.5rem, 3vw, 1.9rem); font-weight: 300; letter-spacing: -0.02em; line-height: 1.25; }
	.details { grid-column: 1 / -1; display: flex; flex-wrap: wrap; align-items: baseline; gap: 0 1.25rem; }
	.details p { flex: 1; min-width: 0; font-style: italic; line-height: 1.4; }
	.details a { margin: -0.6rem 0 -0.6rem auto; padding: 0.6rem 0; white-space: nowrap; }
	/* With several recordings, the tabs and link sit on a lower line. */
	.tabbed p { flex-basis: 100%; margin-bottom: 0.9rem; }
	.dim, .note { color: #a5a3a8; }
	.close { margin: -0.25rem -0.75rem 0 0; display: grid; place-items: center; width: 2.75rem; height: 2.75rem; border-radius: 50%; cursor: pointer; transition: background 0.2s; }
	.close:hover { background: #ffffff1a; }
	.close svg { width: 1.1rem; fill: none; stroke: currentColor; stroke-width: 1.5; stroke-linecap: round; }
	iframe { display: block; width: 100%; background: #000; }
	/* SoundCloud's player only comes in white, so its colors are flipped: white turns black and hues stay put. */
	.cloud { flex: 1; min-width: 0; background: #fff; filter: invert(0.955) hue-rotate(180deg); }
	.video { aspect-ratio: 16 / 9; }
	.file { display: flex; align-items: center; gap: 1.5rem; padding: 0.25rem 1.25rem 1.25rem; }
	.album { width: calc(100% - 2.5rem); margin: 0.25rem 1.25rem 1.25rem; border-radius: 12px; background: none; }
	.file img { flex: none; width: 10rem; aspect-ratio: 1; object-fit: cover; }
	.file > div { flex: 1; min-width: 0; }
	audio { width: 100%; margin-top: 1rem; color-scheme: dark; }
	.note { margin-top: 0.75rem; font-size: 0.875rem; }
	.note :global(a) { text-decoration: underline; }
	.tabs { display: flex; padding: 0.2rem; border-radius: 999px; box-shadow: inset 0 0 0 1px #ffffff33; }
	.tabs button { min-height: 2.1rem; padding: 0 0.95rem; border-radius: 999px; font-size: 0.95rem; font-weight: 400; color: #cfcdca; white-space: nowrap; cursor: pointer; transition: background 0.2s, color 0.2s; }
	.tabs button:hover { color: #fff; }
	.tabs [aria-pressed='true'], .tabs [aria-pressed='true']:hover { background: var(--light); color: #0b0b0d; font-weight: 500; }
	@media (max-width: 480px) {
		.tabbed { column-gap: 0.5rem; }
		.tabs button { padding: 0 0.65rem; }
		.tabbed .rest { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
	}
	@media (max-width: 600px) { .cloud { flex: none; } .file { flex-direction: column; align-items: stretch; } .file img { width: 7rem; } }
	@media (prefers-reduced-motion: reduce) { dialog { animation: none; } }
</style>
