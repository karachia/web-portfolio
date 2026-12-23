<!-- One recording of a piece: a video, a Spotify or SoundCloud player, or an audio file. -->
<script lang="ts">
	import Chevron from '$lib/components/Chevron.svelte';
	import type { Source } from '$lib/catalog';
	import { coverOf } from '$lib/homeData';

	export let piece: any;
	export let title: string;
	export let source: Source;
	export let autoplay = false;
	/** Show an audio file's description and link. */
	export let details = false;
	/** Show the piece's cover beside audio players. */
	export let cover = false;
</script>

{#if source.kind === 'video'}
	<iframe class="video" src={source.url} title={`${title}, video`} loading="lazy" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe>
{:else if source.kind === 'file'}
	<div class="file">
		{#if cover}<img src={coverOf(piece)} alt="" />{/if}
		<div>
			<p>{source.recording.title}</p>
			{#if source.recording.subtitle}<p class="dim">{source.recording.subtitle}</p>{/if}
			<audio src={source.url} controls {autoplay} preload="metadata"></audio>
			{#if details && source.recording.description}
				<p class="about"><span class:long={source.recording.shortDescription}>{source.recording.description}</span>{#if source.recording.shortDescription}<span class="short">{source.recording.shortDescription}</span>{/if}</p>
			{/if}
			{#if details && source.recording.link}<a href={source.recording.link} target="_blank" rel="noopener">More about this recording<Chevron /></a>{/if}
			{#if source.recording.legalNote}<p class="note">{@html source.recording.legalNote}</p>{/if}
		</div>
	</div>
{:else if source.kind === 'soundcloud'}
	<div class="file">
		{#if cover && (piece.cover ?? piece.image)}<img src={coverOf(piece)} alt="" />{/if}
		<iframe class="cloud" src={source.url} height={source.height ?? 180} title={`${title}, audio`} allow="autoplay"></iframe>
	</div>
{:else}
	<iframe class="album" src={source.url} height={source.height ?? 180} title={`${title}, audio`} allow="autoplay; encrypted-media; clipboard-write"></iframe>
{/if}

<style>
	iframe { display: block; width: 100%; background: #000; }
	/* SoundCloud's player only comes in white, so its colors are flipped: white turns black and hues stay put. */
	.cloud { flex: 1; min-width: 0; background: #fff; filter: invert(0.955) hue-rotate(180deg); }
	.video { aspect-ratio: 16 / 9; }
	.file { display: flex; align-items: center; gap: 1.5rem; padding: var(--player-pad, 0.25rem 1.25rem 1.25rem); }
	.album { width: var(--album-width, calc(100% - 2.5rem)); margin: var(--player-pad, 0.25rem 1.25rem 1.25rem); border-radius: 12px; background: none; }
	img { flex: none; width: 10rem; aspect-ratio: 1; object-fit: cover; }
	.file > div { flex: 1; min-width: 0; }
	audio { width: 100%; margin-top: 1rem; color-scheme: dark; }
	.about { max-width: 40rem; margin-top: 1rem; line-height: 1.6; color: #dddbd8; }
	.short { display: none; }
	.file a { display: table; margin-top: 0.4rem; padding: 0.4rem 0; color: var(--light); font-weight: 500; }
	.note :global(a) { display: inline; margin: 0; padding: 0; color: inherit; font-weight: inherit; }
	.dim, .note { color: #a5a3a8; }
	.note { margin-top: 0.75rem; font-size: 0.875rem; }
	.note :global(a) { text-decoration: underline; }
	@media (max-width: 600px) { .long { display: none; } .short { display: inline; } .cloud { flex: none; } .file { flex-direction: column; align-items: stretch; } img { width: 7rem; } }
</style>
