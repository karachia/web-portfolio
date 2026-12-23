<script lang="ts">
	import { onMount } from 'svelte';
	import { afterNavigate } from '$app/navigation';
	import { page } from '$app/stores';
	import Chevron from '$lib/components/Chevron.svelte';
	import CinematicFooter from '$lib/components/CinematicFooter.svelte';
	import DesignSwitch from '$lib/components/DesignSwitch.svelte';
	import RecordingPlayer from '$lib/components/RecordingPlayer.svelte';
	import { baseTitle, duration, forces, lights, pageSources, years, type Source } from '$lib/catalog';
	import { coverOf, loadMusic, splitTitle } from '$lib/homeData';

	const services = { spotify: 'Spotify', appleMusic: 'Apple Music', youtubeMusic: 'YouTube Music', amazonMusic: 'Amazon Music', soundcloud: 'SoundCloud' };

	let music: any[] = [];
	let state: 'loading' | 'ready' | 'failed' = 'loading';
	onMount(async () => {
		try {
			music = await loadMusic();
			state = 'ready';
		} catch {
			state = 'failed';
		}
	});

	// Everything follows the address, so going from one piece to another updates the page.
	$: piece = music.find((p) => p.id === $page.params.id);
	$: title = piece ? splitTitle(baseTitle(piece)) : { latin: '', persian: '' };
	$: written = !piece ? '' : /^Dance Film:/i.test(piece.title) ? 'Dance film' : piece.for ? `for ${piece.for}` : '';
	$: light = lights[piece?.category] ?? '#f4f3f1';
	$: options = piece ? pageSources(piece) : [];
	let current: Source | undefined;
	$: current = options[0];
	$: streaming = Object.entries(services).filter(([key]) => piece?.recordings?.[key]);
	$: scores = piece?.score?.scoreOptions ?? [];
	$: movements = (piece?.movements ?? []).map((m: any, i: number) => ({
		name: m.numbered ? `${i + 1}. ${m.name}` : m.name.replace(/^[-\s]+/, ''),
		length: m.duration ? duration({ default: m.duration }) : ''
	}));
	$: note = (piece?.description ?? '').replace(/(\s|<br\s*\/?>)+$/i, '');
	// Left out when it only repeats the "for" line: "Viola, Piano" says no more than "Viola & Piano".
	const words = (text = '') => text.toLowerCase().match(/[\p{L}\p{N}]+/gu)?.sort().join(' ') ?? '';
	$: instruments = words(piece?.detailed_instrumentation) !== words(piece?.for) ? piece.detailed_instrumentation : '';

	const latin = (p: any) => splitTitle(baseTitle(p)).latin;
	// music.json lists related pieces together; the ones sharing this title are versions of it.
	$: linked = (piece?.otherVersions ?? []).map((id: string) => music.find((p) => p.id === id)).filter(Boolean);
	$: groups = [
		{ name: 'Other versions', versions: true, pieces: linked.filter((p: any) => latin(p) === latin(piece)) },
		{ name: 'Related pieces', versions: false, pieces: linked.filter((p: any) => latin(p) !== latin(piece)) }
	].filter((g) => g.pieces.length);

	// A variant is named the way Payhip's own buttons do it.
	const checkout = ({ productId: id, variantId }: any) => `https://payhip.com/buy?link=${id}${variantId ? `&variant_combination[${id}]=${variantId}` : ''}`;
	const price = (n: number) => `$${Number.isInteger(n) ? n : n.toFixed(2)}`;
	const plain = (html: string) => html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();

	// Coming from the catalog, "All music" steps back to it, keeping the visitor's filters and place in the list.
	let fromCatalog = false;
	afterNavigate(({ from, type }) => (fromCatalog = type !== 'popstate' && from?.url?.pathname.replace(/\/$/, '') === '/music'));
	function back(e: MouseEvent) {
		if (!fromCatalog || e.metaKey || e.ctrlKey || e.shiftKey) return;
		e.preventDefault();
		history.back();
	}
</script>

<svelte:head>
	{#if piece}
		<title>{piece.title} - Sina Karachiani</title>
		<meta name="description" content={`${title.latin} ${written} by Sina Karachiani (${years(piece)}). ${plain(note).slice(0, 150)}`.trim()} />
		<meta property="og:title" content={`${piece.title} - Sina Karachiani`} />
		<meta property="og:type" content="music.song" />
		<meta property="og:url" content={`https://sinakarachiani.com/music/${piece.id}`} />
		{#if piece.image}<meta property="og:image" content={`https://sinakarachiani.com${piece.image}`} />{/if}
	{:else}
		<title>Music - Sina Karachiani</title>
	{/if}
</svelte:head>

<div class="page" style={`--light:${light}`}>
	{#if piece}
		{#key piece.id}
			<div class="lamp" aria-hidden="true"><i><b></b></i></div>

			<a class="back" href="/music" on:click={back}><svg viewBox="0 0 8 12" aria-hidden="true"><path d="M6.5 1.5 2 6l4.5 4.5" /></svg>All music</a>

			<header class:pictured={piece.image}>
				{#if piece.image}<img class="cover" src={coverOf(piece)} alt={`Cover of ${title.latin}`} />{/if}
				<div class="intro">
					<h1>{title.latin}{#if title.persian}<span class="persian" lang="fa" dir="rtl">{title.persian}</span>{/if}</h1>
					{#if written}<p class="written">{written}</p>{/if}
					{#if piece.dedication}<p class="dim">{piece.dedication}</p>{/if}
					{#if piece.commissionedBy}<p class="dim">{piece.commissionedBy}</p>{/if}
					<p class="facts"><span>{years(piece)}</span><span>{duration(piece.length)}</span><a href={`/music?type=${encodeURIComponent(piece.category)}`}>{piece.category}</a></p>

					{#if scores.length}
						<ul class="scores" aria-label="Scores">
							{#each scores as s}
								<li>
									<span class="name">{s.name}{#if s.price !== undefined}<b>{s.price ? price(s.price) : 'Free'}</b>{/if}</span>
									{#if s.preview}<a class="quiet" href={s.preview} target="_blank" rel="noopener">Preview</a>{/if}
									{#if s.productId}
										<a class="buy" href={checkout(s)} target="_blank" rel="noopener">{s.price === 0 ? 'Download' : 'Buy'}</a>
									{:else}
										<a class="buy ask" href={`/contact?type=scorePurchase&piece=${piece.id}`}>Request</a>
									{/if}
								</li>
							{/each}
						</ul>
						<p class="small">Scores are PDF downloads, not printed copies.<br />Checkout opens in a new tab on Payhip.</p>
					{/if}
				</div>
			</header>

			{#if current}
				<section aria-labelledby="recordings">
					<div class="heading">
						<h2 id="recordings">{options.some((o) => o.kind === 'video') ? (options.some((o) => o.kind !== 'video') ? 'Watch and listen' : 'Watch') : 'Listen'}</h2>
						{#if options.length > 1}
							<div class="tabs" class:many={options.length > 3} role="group" aria-label="Recording">
								{#each options as o}<button type="button" aria-pressed={o === current} on:click={() => (current = o)}>{o.label}</button>{/each}
							</div>
						{/if}
					</div>
					<div class="player" class:framed={current.kind === 'video'}>
						{#key current}<RecordingPlayer {piece} title={title.latin} source={current} details />{/key}
					</div>
					{#if streaming.length}
						<p class="streaming"><span class="dim">Also on</span>{#each streaming as [key, name]}<a href={piece.recordings[key]} target="_blank" rel="noopener">{name}</a>{/each}</p>
					{/if}
				</section>
			{:else if piece.recordings?.comingSoon}
				<section>
					<h2>Listen</h2>
					<p class="soon dim">A recording is coming soon.</p>
				</section>
			{/if}

			{#if note || movements.length || instruments}
				<section class="about" class:both={note && (movements.length || instruments)}>
					{#if note}
						<div>
							<h2>Program note</h2>
							<div class="note">{@html note}</div>
						</div>
					{/if}
					{#if movements.length || instruments}
						<div class="details">
							{#if movements.length}
								<div>
									<h2>Movements</h2>
									<ol>{#each movements as m}<li><span>{m.name}</span><span class="dim">{m.length}</span></li>{/each}</ol>
								</div>
							{/if}
							{#if instruments}
								<div>
									<h2>Instrumentation</h2>
									<p>{instruments}</p>
								</div>
							{/if}
						</div>
					{/if}
				</section>
			{/if}

			{#each piece.customSections ?? [] as s}
				<section class="press">
					{#if s.title}<h2>{s.title}</h2>{/if}
					<div class="story">
						{#if s.bannerImage}<img src={s.bannerImage} alt="" loading="lazy" />{/if}
						<div>
							{@html (s.description ?? '').replace(/&nbsp;?/g, ' ')}
							{#if s.link}<a class="more" href={s.link} target="_blank" rel="noopener">{s.linkText || 'Read the article'}<Chevron /></a>{/if}
						</div>
					</div>
					{#if s.images?.length}<div class="photos">{#each s.images as src}<img {src} alt="" loading="lazy" />{/each}</div>{/if}
				</section>
			{/each}

			{#each groups as g}
				<section>
					<h2>{g.name}</h2>
					<ul class="linked">
						{#each g.pieces as p}
							<li style={`--light:${lights[p.category]}`}>
								<a href={`/music/${p.id}`}>
									{#if p.thumb ?? p.image}<img src={p.thumb ?? coverOf(p)} alt="" loading="lazy" />{:else}<i class="blank"></i>{/if}
									<span class="what">
										{#if g.versions}<b>{forces(p)}</b>{:else}<b>{splitTitle(baseTitle(p)).latin}</b><span class="dim">{forces(p)}</span>{/if}
									</span>
									<span class="dim">{years(p)}</span>
								</a>
							</li>
						{/each}
					</ul>
				</section>
			{/each}

			<section class="touch">
				<h2>Performing this piece?</h2>
				<p class="dim">I'd love to hear about it. Questions and collaborations are welcome, too.</p>
				<a class="pill" href={`/contact?piece=${piece.id}`}>Get in touch</a>
			</section>
		{/key}
	{:else if state !== 'loading'}
		<div class="missing">
			<h1>{state === 'failed' ? "This page didn't load" : 'Piece not found'}</h1>
			<p class="dim">{state === 'failed' ? 'Check your connection and reload the page.' : 'It may have moved. Every piece is listed in the catalog.'}</p>
			<a class="pill" href="/music">All music</a>
		</div>
	{/if}
</div>
<div class="foot"><CinematicFooter /></div>
<DesignSwitch />

<style>
	.page, .foot { --gutter: clamp(1.25rem, 4.5vw, 4.5rem); --footer: calc(5.5rem + env(safe-area-inset-bottom)); --dim: #a5a3a8; --line: #ffffff1f; position: relative; z-index: 2; background: #0b0b0d; color: #f4f3f1; font-weight: 300; }
	.page { overflow-x: clip; min-height: 100svh; margin-top: -5rem; padding: clamp(6.5rem, 9vw, 8rem) max(var(--gutter), (100% - 82rem) / 2) calc(var(--footer) + clamp(4rem, 8vw, 7rem)); }
	.page > :global(*) { position: relative; }
	a:focus-visible, button:focus-visible { outline: 2px solid #fff; outline-offset: 3px; border-radius: 4px; }
	h1 { font-size: clamp(2.5rem, 6.2vw, 5rem); font-weight: 200; line-height: 1.05; letter-spacing: -0.03em; text-wrap: balance; }
	h2 { font-size: clamp(1.5rem, 2.6vw, 2rem); font-weight: 300; letter-spacing: -0.02em; line-height: 1.2; }
	.dim, .small { color: var(--dim); }
	.persian { display: inline-block; margin-left: 0.4em; font-size: 0.6em; color: var(--dim); letter-spacing: 0; }

	/* The piece's own stage light, falling from above onto its cover and title. */
	.page > .lamp { position: absolute; inset: 0 0 auto; height: 58rem; overflow: hidden; pointer-events: none; -webkit-mask-image: linear-gradient(#000 55%, transparent); mask-image: linear-gradient(#000 55%, transparent); }
	.lamp i { position: absolute; top: -8rem; left: 50%; width: 74rem; height: 62rem; margin-left: -30rem; filter: blur(56px); opacity: 0.55; animation: arrive 1.4s ease-out; }
	.lamp b { position: absolute; inset: 0; background: linear-gradient(var(--light), color-mix(in srgb, var(--light) 38%, transparent) 42%, transparent 90%); clip-path: polygon(44% 0, 56% 0, 98% 100%, 2% 100%); transform-origin: 50% 0; animation: sway 16s ease-in-out infinite alternate; }
	@keyframes arrive { from { opacity: 0; } }
	@keyframes sway { from { transform: rotate(2.5deg); } to { transform: rotate(-2.5deg); } }

	.back { display: inline-flex; align-items: center; gap: 0.6rem; margin-bottom: clamp(1.25rem, 3vw, 2.25rem); padding: 0.5rem 0; color: #cfcdca; transition: color 0.2s; }
	.back:hover { color: #fff; }
	.back svg { width: 0.45em; fill: none; stroke: currentColor; stroke-width: 1.5; stroke-linecap: round; stroke-linejoin: round; transition: transform 0.2s ease-out; }
	.back:hover svg { transform: translateX(-0.25em); }

	header { display: grid; gap: clamp(2rem, 5vw, 5rem); align-items: center; }
	.pictured { grid-template-columns: minmax(0, 1fr) minmax(0, 25rem); }
	.cover { grid-column: 2; grid-row: 1; width: 100%; aspect-ratio: 1; object-fit: cover; border-radius: 0.5rem; box-shadow: 0 1.5rem 5rem -1rem color-mix(in srgb, var(--light) 38%, transparent), 0 1rem 2.5rem #0008; }
	.intro { min-width: 0; }
	.written { margin-top: 0.6rem; font-size: clamp(1.2rem, 2vw, 1.5rem); font-style: italic; color: #dddbd8; }
	.written + .dim { margin-top: 0.4rem; }
	.facts { display: flex; flex-wrap: wrap; margin-top: 1.4rem; }
	.facts > :not(:last-child)::after { content: '·'; margin: 0 0.7em; color: var(--dim); }
	.facts a { text-decoration: underline; text-decoration-color: #ffffff4d; text-underline-offset: 0.3em; transition: text-decoration-color 0.2s; }
	.facts a:hover, .streaming a:hover { text-decoration-color: var(--light); }

	.scores { max-width: 32rem; margin-top: 2rem; border-top: 1px solid #ffffff2e; }
	.scores li { display: flex; align-items: center; gap: 1.25rem; min-height: 4rem; border-bottom: 1px solid #ffffff2e; }
	.name { flex: 1; min-width: 0; }
	.name b { margin-left: 0.75rem; font-weight: 500; }
	.quiet { padding: 0.6rem 0; text-decoration: underline; text-decoration-color: #ffffff4d; text-underline-offset: 0.3em; }
	.quiet:hover { text-decoration-color: var(--light); }
	.buy, .pill { display: inline-flex; align-items: center; justify-content: center; min-height: 2.75rem; padding: 0 1.4rem; border-radius: 999px; background: var(--light); color: #0b0b0d; font-weight: 500; white-space: nowrap; transition: filter 0.2s; }
	.buy:hover, .pill:hover { filter: brightness(1.12); }
	.ask { background: none; box-shadow: inset 0 0 0 1px var(--light); color: #f4f3f1; }
	.small { margin-top: 0.9rem; font-size: 0.9rem; line-height: 1.5; }

	section { margin-top: clamp(4rem, 8vw, 6.5rem); }
	.heading { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 0.9rem 1.5rem; margin-bottom: 1.25rem; }
	.tabs { display: flex; max-width: 100%; overflow-x: auto; scrollbar-width: none; padding: 0.2rem; border-radius: 999px; background: rgb(20 20 23 / 0.7); box-shadow: inset 0 0 0 1px #ffffff33; }
	.tabs button { min-height: 2.35rem; padding: 0 1.05rem; border-radius: 999px; color: #cfcdca; font-weight: 400; white-space: nowrap; cursor: pointer; transition: background 0.2s, color 0.2s; }
	.tabs button:hover { color: #fff; }
	.tabs [aria-pressed='true'], .tabs [aria-pressed='true']:hover { background: var(--light); color: #0b0b0d; font-weight: 500; }
	.player { --player-pad: 0; --album-width: 100%; }
	.soon { margin-top: 0.75rem; }
	.framed { overflow: hidden; border-radius: 0.75rem; box-shadow: 0 0 0 1px #ffffff1c, 0 -1rem 6rem -2rem color-mix(in srgb, var(--light) 28%, transparent); }
	.streaming { display: flex; flex-wrap: wrap; align-items: baseline; gap: 0.4rem 1.4rem; margin-top: 1.1rem; }
	.streaming a { padding: 0.3rem 0; text-decoration: underline; text-decoration-color: #ffffff4d; text-underline-offset: 0.3em; }

	.both { display: grid; grid-template-columns: minmax(0, 40rem) minmax(0, 1fr); gap: 3rem clamp(3rem, 8vw, 7rem); }
	.note { max-width: 40rem; margin-top: 1.25rem; font-size: 1.1rem; line-height: 1.75; color: #dddbd8; white-space: pre-line; overflow-wrap: break-word; }
	.note :global(b), .note :global(strong) { font-weight: 600; color: #f4f3f1; }
	.note :global([dir='rtl']) { line-height: 2; }
	.note :global(a) { text-decoration: underline; }
	.details { display: grid; align-content: start; gap: 2.5rem; max-width: 40rem; }
	.details h2 { font-size: 1.25rem; font-weight: 400; letter-spacing: -0.01em; }
	.details p { margin-top: 0.75rem; line-height: 1.65; color: #dddbd8; }
	ol { margin-top: 0.5rem; }
	ol li { display: flex; justify-content: space-between; gap: 1rem; padding: 0.6rem 0; border-bottom: 1px solid var(--line); }

	.story { display: grid; grid-template-columns: minmax(0, 13rem) minmax(0, 40rem); gap: clamp(1.5rem, 4vw, 3.5rem); align-items: start; }
	.story:not(:has(> img)) { grid-template-columns: minmax(0, 40rem); }
	h2 + .story { margin-top: 1.5rem; }
	.press:not(:has(> h2)) { margin-top: clamp(3rem, 6vw, 4.5rem); }
	.story img { width: 100%; border-radius: 0.5rem; }
	.story > div { line-height: 1.7; color: #dddbd8; }
	.story :global(h2) { margin-bottom: 0.5rem; font-size: 1.25rem; font-weight: 400; color: #f4f3f1; }
	.story :global(strong) { font-weight: 500; }
	.story :global(i) { font-style: normal; }
	.more { display: table; margin-top: 1rem; padding: 0.4rem 0; color: #f4f3f1; }
	.photos { display: grid; grid-template-columns: repeat(4, 1fr); gap: 0.75rem; margin-top: 1.75rem; }
	.photos img { width: 100%; aspect-ratio: 4 / 3; object-fit: cover; border-radius: 0.375rem; }

	.linked { margin-top: 1.1rem; border-top: 1px solid var(--line); }
	.linked li { border-bottom: 1px solid var(--line); }
	.linked a { display: flex; align-items: center; gap: 1.25rem; padding: 0.7rem 0; transition: background 0.2s; }
	.linked a:hover b { color: var(--light); }
	.linked img, .blank { flex: none; width: 3.25rem; height: 3.25rem; border-radius: 4px; object-fit: cover; }
	.blank { background: repeating-linear-gradient(transparent 0 6px, color-mix(in srgb, var(--light) 45%, transparent) 6px 7px) #17171a; }
	.what { flex: 1; min-width: 0; display: grid; }
	.what b { font-size: 1.15rem; font-weight: 400; transition: color 0.2s; }

	.touch { padding-top: clamp(3rem, 6vw, 4.5rem); border-top: 1px solid var(--line); }
	.touch p { margin: 0.6rem 0 1.5rem; }
	.missing { padding-top: 12vh; }
	.missing p { margin: 1rem 0 2rem; }

	@media (max-width: 800px) {
		.page, .foot { --footer: calc(8.5rem + env(safe-area-inset-bottom)); }
		.lamp i { width: 40rem; margin-left: -20rem; height: 46rem; filter: blur(36px); }
		.pictured { grid-template-columns: minmax(0, 1fr); gap: 1.5rem; }
		.cover { grid-column: 1; width: 10rem; }
		.both, .story { grid-template-columns: minmax(0, 1fr); }
		.story img { max-width: 10rem; }
		.photos { grid-template-columns: 1fr 1fr; }
		.note { font-size: 1.05rem; }
	}
	@media (max-width: 480px) {
		.scores li { gap: 0.9rem; }
		.tabs { width: 100%; }
		/* More tabs than fit slide sideways, fading at the edge. */
		.many { padding-right: 2rem; -webkit-mask-image: linear-gradient(to left, transparent, #000 3rem); mask-image: linear-gradient(to left, transparent, #000 3rem); }
		.tabs button { flex: 1 0 auto; padding: 0 0.8rem; }
	}
	@media (prefers-reduced-motion: reduce) { .lamp i, .lamp b { animation: none; } }
</style>
