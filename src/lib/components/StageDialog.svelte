<script lang="ts">
	import { createEventDispatcher, onMount } from 'svelte';

	/** What the pop-up is, for screen readers. */
	export let label: string;
	export let light = '#f4f3f1';
	export let width = '34rem';
	/** Take up nearly the whole window, and all of it on phones. */
	export let filling = false;
	/** For contents that change height: the tallest they get, as a CSS length. The top then stays put, where that height would be centered. */
	export let tallest = '';

	const dispatch = createEventDispatcher();
	let dialog: HTMLDialogElement;

	onMount(() => {
		dialog.showModal();
		dialog.focus({ preventScroll: true }); // otherwise the browser highlights the first button
		// A pop-up can open over another one, which still needs the page to stay put afterwards.
		const before = document.body.style.overflow;
		document.body.style.overflow = 'hidden';
		return () => (document.body.style.overflow = before);
	});
</script>

<!-- Escape already closes a dialog; the click handler adds closing by pressing outside it. -->
<!-- svelte-ignore a11y_click_events_have_key_events -->
<!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
<dialog class:filling class:anchored={tallest} bind:this={dialog} tabindex="-1" style={`--light:${light};--width:min(${width}, 100vw - 2rem);${tallest ? `--tallest:${tallest}` : ''}`} aria-label={label} on:close={() => dispatch('close')} on:click={(e) => e.target === dialog && dialog.close()}>
	<div class="box">
		<slot />
		<button type="button" class="close" aria-label="Close" on:click={() => dialog.close()}><svg viewBox="0 0 20 20" aria-hidden="true"><path d="m4 4 12 12M16 4 4 16" /></svg></button>
	</div>
</dialog>

<style>
	/* Pages set a position on everything directly inside them, which would make the pop-up scroll along with the page. */
	dialog { position: fixed !important; width: var(--width); min-width: min(22rem, 100vw - 2rem); max-width: none; margin: auto; padding: 0; border: 0; border-radius: 0.75rem; overflow: hidden; background: radial-gradient(ellipse 65% 11rem at 50% 0, color-mix(in srgb, var(--light) 9%, transparent), color-mix(in srgb, var(--light) 4%, transparent) 50%, transparent) #0b0b0d; color: #f4f3f1; font-weight: 300; box-shadow: 0 -2rem 8rem -2rem color-mix(in srgb, var(--light) 18%, transparent); animation: rise 0.3s ease-out; }
	dialog::backdrop { background: rgb(5 5 7 / 0.82); -webkit-backdrop-filter: blur(6px); backdrop-filter: blur(6px); }
	/* The frame. The spotlight catches the top edge, brightest in the middle, and spills softly around the corners. */
	dialog::after { content: ''; position: absolute; inset: 0; padding: 1px; border-radius: inherit; pointer-events: none; background: radial-gradient(ellipse 72% 8rem at 50% 0, color-mix(in srgb, var(--light) 38%, transparent), color-mix(in srgb, var(--light) 20%, transparent) 60%, transparent), #ffffff1c; -webkit-mask: linear-gradient(#000 0 0) content-box exclude, linear-gradient(#000 0 0); mask: linear-gradient(#000 0 0) content-box exclude, linear-gradient(#000 0 0); }
	@keyframes rise { from { opacity: 0; transform: translateY(12px); } }
	/* No borders on focus. Moving with the keyboard shows a soft fill instead. */
	dialog, button { outline: none; }
	.box { max-height: calc(100svh - 2rem); overflow-y: auto; }
	.anchored { --top: max(1rem, (100svh - var(--tallest)) / 2); margin-top: var(--top); margin-bottom: 0; }
	.anchored .box { max-height: calc(100svh - var(--top) - 1rem); }
	.filling { width: calc(100vw - 2rem); height: calc(100svh - 2rem); max-height: none; }
	.filling .box { height: 100%; max-height: none; overflow: hidden; }
	@media (max-width: 640px) { .filling { width: 100vw; height: 100svh; border-radius: 0; } }
	.close:focus-visible { background: #ffffff2e; }
	.close { position: absolute; z-index: 1; top: 0.75rem; right: 0.5rem; display: grid; place-items: center; width: 2.75rem; height: 2.75rem; border-radius: 50%; cursor: pointer; transition: background 0.2s; }
	.close:hover { background: #ffffff1a; }
	.close svg { width: 1.1rem; fill: none; stroke: currentColor; stroke-width: 1.5; stroke-linecap: round; }
	@media (prefers-reduced-motion: reduce) { dialog { animation: none; } }
</style>
