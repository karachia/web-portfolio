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
		right: 14px;
		bottom: 14px;
		z-index: 60;
		display: flex;
		align-items: center;
		gap: 2px;
		padding: 4px 4px 4px 12px;
		border-radius: 999px;
		background: #18181b;
		color: #d4d4d8;
		font: 500 12px 'Manrope', sans-serif;
		box-shadow: 0 0 0 1px #ffffff40;
	}
	span { margin-right: 6px; }
	button { padding: 6px 10px; border-radius: 999px; cursor: pointer; }
	button[aria-pressed='true'] { background: #fff; color: #18181b; }
	button:focus-visible { outline: 2px solid #fff; outline-offset: 1px; }
</style>
