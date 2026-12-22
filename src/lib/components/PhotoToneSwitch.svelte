<script lang="ts">
	// PREVIEW ONLY: remove together with $lib/photoTone once a photo tone is chosen.
	import type { Writable } from 'svelte/store';
	import { navStyle, showReveal, showStrings, type Shot, type Tone } from '$lib/photoTone';
	export let tone: Writable<Tone>;
	export let shot: Writable<Shot>;
	const shots: Shot[] = [1, 2, 3];
	let open = window.innerWidth > 760;
</script>

<div class="switch" role="group" aria-label="Preview options">
	<button type="button" aria-expanded={open} on:click={() => (open = !open)}>{open ? 'Hide' : 'Options'}</button>
	{#if open}
	<hr />
	<span>Photo</span>
	{#each shots as n}
		<button type="button" aria-pressed={$shot === n} aria-label={`Photo ${n}`} on:click={() => ($shot = n)}>{n}</button>
	{/each}
	<hr />
	<button type="button" aria-pressed={$tone === 'color'} on:click={() => ($tone = 'color')}>Color</button>
	<button type="button" aria-pressed={$tone === 'bw'} on:click={() => ($tone = 'bw')}>B&amp;W</button>
	<hr />
	<span>Menu</span>
	<button type="button" aria-pressed={$navStyle === 'new'} on:click={() => ($navStyle = 'new')}>New</button>
	<button type="button" aria-pressed={$navStyle === 'old'} on:click={() => ($navStyle = 'old')}>Old</button>
	<hr />
	<span>Intro</span>
	<button type="button" aria-pressed={$showReveal} on:click={() => ($showReveal = true)}>On</button>
	<button type="button" aria-pressed={!$showReveal} on:click={() => ($showReveal = false)}>Off</button>
	<hr />
	<span>Strings</span>
	<button type="button" aria-pressed={$showStrings} on:click={() => ($showStrings = true)}>On</button>
	<button type="button" aria-pressed={!$showStrings} on:click={() => ($showStrings = false)}>Off</button>
	{/if}
</div>

<style>
	.switch {
		position: fixed;
		right: 0;
		top: 50%;
		transform: translateY(-50%);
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
	hr { width: 70%; margin: 4px 0; border-color: #ffffff40; }
	button { min-width: 100%; }
	button { padding: 6px 7px; border-radius: 8px; cursor: pointer; }
	button[aria-pressed='true'] { background: #fff; color: #18181b; }
	button:focus-visible { outline: 2px solid #fff; outline-offset: 1px; }
</style>
