<!-- One recording of a piece: a video, a Spotify or SoundCloud player, or an audio file. -->
<script lang="ts">
	import AudioPlayer from '$lib/components/AudioPlayer.svelte';
	import type { Source } from '$lib/catalog';
	import { coverOf } from '$lib/homeData';

	export let piece: any;
	export let title: string;
	export let source: Source;
	export let autoplay = false;
	/** Show the piece's cover beside the SoundCloud player. */
	export let cover = false;
</script>

{#if source.kind === 'video'}
	<iframe class="video" src={source.url} title={`${title}, video`} loading="lazy" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe>
{:else if source.kind === 'file'}
	<div class="file"><AudioPlayer recording={source.recording} image={source.recording.image ?? coverOf(piece)} {autoplay} /></div>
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
	.file { display: flex; align-items: flex-start; gap: 1.5rem; padding: var(--player-pad, 0.25rem 1.25rem 1.25rem); }
	.album { width: var(--album-width, calc(100% - 2.5rem)); margin: var(--player-pad, 0.25rem 1.25rem 1.25rem); border-radius: 12px; background: none; }
	img { flex: none; width: 10rem; aspect-ratio: 1; object-fit: cover; }
	.file > :global(.player) { flex: 1; min-width: 0; }
	@media (max-width: 600px) { .cloud { flex: none; } .file { flex-direction: column; align-items: stretch; } img { width: 7rem; } }
</style>
