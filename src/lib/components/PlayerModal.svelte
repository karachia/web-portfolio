<script lang="ts">
	import Chevron from '$lib/components/Chevron.svelte';
	import { sources, streamingLinks, written as line, type Source } from '$lib/catalog';
	import RecordingPlayer from '$lib/components/RecordingPlayer.svelte';
	import StreamingIcons from '$lib/components/StreamingIcons.svelte';
	import StageDialog from '$lib/components/StageDialog.svelte';
	import Tabs from '$lib/components/Tabs.svelte';
	import { pieceLink, splitTitle } from '$lib/homeData';

	export let piece: any;
	export let light = '#f4f3f1';
	/** What it opens on: the released album or single, or the audio recording. Otherwise the first one, which is a video if there is any. */
	export let start: '' | 'album' | 'audio' = '';

	const options = sources(piece);
	const title = splitTitle(piece.title).latin;
	// A film isn't written "for" anything.
	const written = piece.part ?? line(piece);
	const wanted = { '': [], album: ['album'], audio: ['soundcloud', 'file'] }[start] as string[];
	let current = options.find((o) => wanted.includes(o.kind)) ?? options[0];
	// The streaming links belong to the release: they go under its player, or under any audio when it has none here.
	const release = options.some((o) => o.kind === 'album') ? 'album' : '';
	const linked = streamingLinks(piece).length > 0;
	const hasLinks = (o: Source) => linked && (release ? o.kind === release : o.kind !== 'video');
	$: links = hasLinks(current);

	// How tall each recording makes the pop-up, so its top can stay put when switching between them.
	// On phones the cover sits above the audio players, which adds to their height.
	const stacked = 'max(0px, min(8.5rem, (600px - 100vw) * 999))';
	const heightOf = (o: Source) => {
		if (o.kind === 'video') return 'var(--width) * 9 / 16';
		const player = o.kind === 'file' ? 260 : (o.height ?? 180);
		return `${player}px + ${hasLinks(o) ? 4.5 : 1.5}rem${o.kind === 'album' ? '' : ` + ${stacked}`}`;
	};
	const tallest = options.length > 1 ? `calc(8.5rem + max(${options.map(heightOf).join(', ')}))` : '';
</script>

<StageDialog {light} {tallest} width="60rem, (100svh - 14rem) * 16 / 9" label={`${title}, recording`} on:close>
	<header>
		<h2>{title}</h2>
		<div class="details" class:tabbed={options.length > 1}>
			<p class="dim">{written}</p>
			<a href={pieceLink(piece)}><span>About <span class="rest">this piece</span></span><Chevron /></a>
			{#if options.length > 1}
				<div class="tabs"><Tabs size="small" color={light} label="Recording" options={options.map((o) => ({ value: o, label: o.label }))} bind:value={current} /></div>
			{/if}
		</div>
	</header>

	{#key current}
		<RecordingPlayer {piece} {title} source={current} autoplay cover />
	{/key}
	{#if links}<div class="links"><StreamingIcons {piece} {title} /></div>{/if}
</StageDialog>

<style>
	/* No borders on focus. Moving with the keyboard shows an underline instead. */
	a { outline: none; }
	a:focus-visible span { text-decoration: underline; text-underline-offset: 0.3em; }
	header { padding: 1rem 1.25rem 0.75rem; }
	h2 { min-height: 2.5rem; padding-right: 2.5rem; font-size: clamp(1.5rem, 3vw, 1.9rem); font-weight: 300; letter-spacing: -0.02em; line-height: 1.25; }
	.details { display: flex; flex-wrap: wrap; align-items: center; gap: 0 1.25rem; }
	.details p { flex-basis: 100%; margin-bottom: 0.4rem; font-style: italic; line-height: 1.4; }
	.details a { display: flex; align-items: center; min-height: 2.5rem; white-space: nowrap; }
	.tabs { margin-left: auto; }
	.links { margin-top: -0.6rem; padding: 0 1.25rem 0.8rem; }
	.dim { color: #a5a3a8; }
	@media (max-width: 480px) {
		.tabbed { column-gap: 0.5rem; }
		.tabbed .rest { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
	}
</style>
