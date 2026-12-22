<script lang="ts">
	// PREVIEW ONLY: remove together with $lib/photoTone once a photo tone is chosen.
	import type { Writable } from 'svelte/store';
	import type { Tone } from '$lib/photoTone';
	export let tone: Writable<Tone>;
</script>

<div class="switch" role="group" aria-label="Preview photo in color or black and white">
	<span>Photo</span>
	<button type="button" aria-pressed={$tone === 'color'} on:click={() => ($tone = 'color')}>Color</button>
	<button type="button" aria-pressed={$tone === 'bw'} on:click={() => ($tone = 'bw')}>B&amp;W</button>
</div>

<style>
	.switch {
		position: fixed;
		right: 0;
		top: 42%;
		z-index: 60;
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 2px;
		padding: 6px 4px 4px;
		border-radius: 12px 0 0 12px;
		background: #18181b;
		color: #d4d4d8;
		font: 500 11px 'Manrope', sans-serif;
		box-shadow: 0 0 0 1px #ffffff40;
	}
	span { margin-bottom: 2px; }
	button { padding: 6px 7px; border-radius: 8px; cursor: pointer; }
	button[aria-pressed='true'] { background: #fff; color: #18181b; }
	button:focus-visible { outline: 2px solid #fff; outline-offset: 1px; }
</style>
