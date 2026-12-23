<!-- Plays an audio file, with its picture, texts and link. The hosting note is there for legal reasons: always show it in full. -->
<script lang="ts">
	import Chevron from '$lib/components/Chevron.svelte';

	/** A piece's "customRecording" from music.json. */
	export let recording: any;
	export let image: string | undefined = undefined;
	export let autoplay = false;

	let paused = true;
	let time = 0;
	let length = 0;
	let failed = false;

	const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
	const jump = (to: number) => (time = Math.max(0, Math.min(length, to)));

	function keys(e: KeyboardEvent) {
		if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') jump(time - 5);
		else if (e.key === 'ArrowRight' || e.key === 'ArrowUp') jump(time + 5);
		else if (e.key === ' ' || e.key === 'Enter') paused = !paused;
		else return;
		e.preventDefault();
	}
</script>

<div class="player">
	<audio src={recording.url} preload="metadata" {autoplay} bind:paused bind:currentTime={time} bind:duration={length} on:error={() => (failed = true)}></audio>
	{#if image}<img src={image} alt="" />{/if}
	<div class="top">
		<button type="button" aria-label={paused ? 'Play' : 'Pause'} on:click={() => (paused = !paused)}>
			<svg viewBox="0 0 24 24" aria-hidden="true">{#if paused}<path d="M7.5 4.2v15.6a.9.9 0 0 0 1.4.75l11.6-7.8a.9.9 0 0 0 0-1.5L8.9 3.45a.9.9 0 0 0-1.4.75Z" />{:else}<path d="M6 4h4.2v16H6zM13.8 4H18v16h-4.2z" />{/if}</svg>
		</button>
		<div>
			<p class="title">{recording.title}</p>
			{#if recording.subtitle}<p class="subtitle">{recording.subtitle}</p>{/if}
		</div>
	</div>
	{#if failed}
		<p class="time">This recording didn't load. Try reloading the page.</p>
	{:else}
		<div class="time">
			<span>{clock(time)}</span>
			<input type="range" min="0" max={length || 1} step="any" value={time} style={`--done:${length ? (time / length) * 100 : 0}%`} aria-label="Position in the recording" aria-valuetext={`${clock(time)} of ${clock(length || 0)}`} on:input={(e) => jump(+e.currentTarget.value)} on:keydown={keys} />
			<span>{clock(length || 0)}</span>
		</div>
	{/if}
	{#if recording.description || recording.shortDescription || recording.link}
		<div class="about">
			{#if recording.description}<p class:long={recording.shortDescription}>{recording.description}</p>{/if}
			{#if recording.shortDescription}<p class:short={recording.description}>{recording.shortDescription}</p>{/if}
			{#if recording.link}<a href={recording.link} target="_blank" rel="noopener">{recording.linkText || 'Read the article'}<Chevron /></a>{/if}
		</div>
	{/if}
	{#if recording.legalNote}<p class="legal">{@html recording.legalNote.replace(/<a /g, '<a target="_blank" rel="noopener" ')}</p>{/if}
</div>

<style>
	.player { display: grid; grid-template-columns: auto minmax(0, 1fr); gap: 1rem 1.75rem; padding: 1.5rem; border-radius: 0.75rem; background: radial-gradient(circle at 100% 0, color-mix(in srgb, var(--light) 18%, transparent), transparent 55%) #17171a; font-weight: 300; }
	.player > :not(img) { grid-column: 2; }
	.player:not(:has(> img)) > * { grid-column: 1 / -1; }
	img { grid-row: 1 / span 3; width: 10.5rem; aspect-ratio: 1; object-fit: cover; border-radius: 0.5rem; }
	.top { display: flex; align-items: center; gap: 1.1rem; }
	.title { font-size: 1.15rem; font-weight: 400; line-height: 1.35; }
	.subtitle { font-style: italic; color: #cfcdca; line-height: 1.45; }
	button { flex: none; display: grid; place-items: center; width: 3.5rem; height: 3.5rem; border-radius: 50%; background: var(--fill); box-shadow: var(--edge); color: #fff; cursor: pointer; outline: none; transition: transform 0.2s ease-out, background-position 0.6s ease-out; }
	button:hover { transform: scale(1.05); }
	button:focus-visible, a:focus-visible { background: #fff; color: #0b0b0d; }
	button svg { width: 1.4rem; fill: currentColor; }
	.time { display: flex; align-items: center; gap: 0.9rem; font-size: 0.9rem; font-variant-numeric: tabular-nums; color: #cfcdca; }
	input { flex: 1; min-width: 0; height: 1.75rem; padding: 0; border: 0; background: none; appearance: none; cursor: pointer; outline: none; box-shadow: none; }
	input::-webkit-slider-runnable-track { height: 5px; border-radius: 3px; background: linear-gradient(var(--light), var(--light)) 0 / var(--done) 100% no-repeat #ffffff2b; }
	input::-moz-range-track { height: 5px; border-radius: 3px; background: linear-gradient(var(--light), var(--light)) 0 / var(--done) 100% no-repeat #ffffff2b; }
	input::-webkit-slider-thumb { appearance: none; width: 15px; height: 15px; margin-top: -5px; border: 0; border-radius: 50%; background: #fff; transition: transform 0.15s; }
	input::-moz-range-thumb { width: 15px; height: 15px; border: 0; border-radius: 50%; background: #fff; }
	input:focus-visible::-webkit-slider-thumb, input:hover::-webkit-slider-thumb { transform: scale(1.25); }
	.about { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 0.9rem 2rem; line-height: 1.6; color: #dddbd8; }
	.about p { flex: 1 1 18rem; max-width: 38rem; }
	.short { display: none; }
	a { display: inline-flex; align-items: center; min-height: 2.5rem; padding: 0 1.15rem; border-radius: 999px; background: var(--fill); box-shadow: var(--edge); color: #fff; font-weight: 500; white-space: nowrap; outline: none; transition: background-position 0.6s ease-out; }
	.player > .legal { grid-column: 1 / -1; font-size: 0.9rem; line-height: 1.5; color: #b9b7bb; }
	.legal :global(a) { color: #f4f3f1; text-decoration: underline; text-underline-offset: 0.2em; }
	.legal :global(b) { font-weight: 500; }
	@media (max-width: 640px) {
		.player { gap: 0.9rem 1rem; padding: 1.1rem; }
		.player > :not(img) { grid-column: 1 / -1; }
		img { display: none; }
		.long { display: none; }
		.short { display: block; }
		.about p { flex-basis: 100%; }
	}
	@media (prefers-reduced-motion: reduce) { button { transition: none; } button:hover { transform: none; } }
</style>
