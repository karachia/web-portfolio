<script lang="ts">
	import { onMount, tick } from 'svelte';
	import { afterNavigate, goto } from '$app/navigation';
	import { page } from '$app/stores';
	import Chevron from '$lib/components/Chevron.svelte';
	import CinematicFooter from '$lib/components/CinematicFooter.svelte';
	import PerusalViewer from '$lib/components/PerusalViewer.svelte';
	import PhotoWall from '$lib/components/PhotoWall.svelte';
	import RecordingList from '$lib/components/RecordingList.svelte';
	import RecordingPlayer from '$lib/components/RecordingPlayer.svelte';
	import ScoreDialog from '$lib/components/ScoreDialog.svelte';
	import { accents, cost, duration, forces, lights, pageSources, scoreLink, scorePreview, streamingLinks, years, type Source } from '$lib/catalog';
	import { dimBright } from '$lib/dimBright';
	import { findPiece, loadMusic, pieceLink, splitTitle } from '$lib/homeData';
	import { coverOf, picture, pictures } from '$lib/images';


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
	// The address of a proxy leads to its place on the piece's page.
	$: moved = !piece && findPiece(music, $page.params.id ?? '');
	$: if (moved) goto(pieceLink(moved), { replaceState: true });
	$: title = piece ? splitTitle(piece.title) : { latin: '', persian: '' };
	$: written = !piece ? '' : piece.format ? piece.format : piece.for ? `for ${piece.for}` : '';
	$: light = lights[piece?.category] ?? '#f4f3f1';
	$: accent = accents[piece?.category] ?? ['#f4f3f1', '#cfcdca'];
	$: options = piece ? pageSources(piece) : [];
	let current: Source | undefined;
	$: current = options[0];
	/** Players differ in height, so the page scrolls along to keep the pressed button in place. */
	async function choose(option: Source, button: HTMLElement) {
		const before = button.getBoundingClientRect().top;
		current = option;
		await tick();
		scrollBy({ top: button.getBoundingClientRect().top - before, behavior: 'instant' });
	}
	$: streaming = streamingLinks(piece);
	$: scores = piece?.score?.scoreOptions ?? [];
	$: preview = scorePreview(piece);
	let choosing = false;
	let perusing = false;
	$: movements = (piece?.movements ?? []).map((m: any, i: number) => ({
		name: m.numbered ? `${i + 1}. ${m.name}` : m.name.replace(/^[-\s]+/, ''),
		length: m.duration ? duration({ default: m.duration }) : ''
	}));
	$: note = (piece?.description ?? '').replace(/(\s|<br\s*\/?>)+$/i, '');
	$: instruments = [piece?.shorthand_instrumentation, piece?.detailed_instrumentation].filter(Boolean);

	const latin = (p: any) => splitTitle(p.title).latin;
	const listed = (ids: string[] = [], all: any[]) => ids.map((id) => all.find((p) => p.id === id)).filter(Boolean);
	$: versions = listed(piece?.otherVersions, music);
	$: related = listed(piece?.relatedPieces, music);

	/** Nothing goes beside the program note. */
	$: alone = !movements.length && !instruments.length && !versions.length;
	// Real paragraphs, so that a column never ends with the first line of one.
	$: paragraphs = alone && !/<(div|p|ul|ol)\b/i.test(note) ? note.split(/\n\s*\n/).map((p: string) => `<p>${p.trim()}</p>`).join('') : note;
	$: long = plain(note).split(/\s+/).length > 50;
	let noteBox: HTMLElement;
	let copied = '';
	let copiedTimer: ReturnType<typeof setTimeout>;
	/** Copies the note with its bold and italics for documents and email, and as plain text for everything else. */
	async function copyNote() {
		const text = noteBox.innerText.trim();
		try {
			const html = note.replace(/\n/g, '<br>');
			await navigator.clipboard.write([new ClipboardItem({ 'text/plain': new Blob([text], { type: 'text/plain' }), 'text/html': new Blob([html], { type: 'text/html' }) })]);
			copied = 'Copied';
		} catch {
			// Older browsers, and pages without https: select the note and copy the selection.
			const selection = getSelection();
			selection?.selectAllChildren(noteBox);
			copied = document.execCommand('copy') ? 'Copied' : 'Press and hold the text to copy it';
			if (copied === 'Copied') selection?.removeAllRanges();
		}
		clearTimeout(copiedTimer);
		copiedTimer = setTimeout(() => (copied = ''), 2500);
	}

	const plain = (html: string) => html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();

	// Coming from the catalog, "All music" steps back to it, keeping the visitor's filters and place in the list.
	let fromCatalog = false;
	afterNavigate(({ from, type }) => {
		fromCatalog = type !== 'popstate' && from?.url?.pathname.replace(/\/$/, '') === '/music';
		choosing = false;
		perusing = false;
		copied = '';
	});
	// The sections come with the data, so an address like #dance-film finds its section only after that.
	let arriving = false;
	afterNavigate(({ type }) => (arriving = type !== 'popstate'));
	$: if (piece && arriving) toSection();
	async function toSection() {
		arriving = false;
		await tick();
		const id = decodeURIComponent($page.url.hash.slice(1));
		if (id) document.getElementById(id)?.scrollIntoView({ behavior: 'instant' });
	}
	function back(e: MouseEvent) {
		if (!fromCatalog || e.metaKey || e.ctrlKey || e.shiftKey) return;
		e.preventDefault();
		history.back();
	}
</script>

<div class="page" class:loading={state === 'loading' || moved} style={`--light:${light};--accent:${accent[0]};--accent-2:${accent[1]}`}>
	{#if piece}
		{#key piece.id}
			<div class="lamp" aria-hidden="true"><i><b></b></i></div>

			<a class="back" href="/music" on:click={back}><svg viewBox="0 0 8 12" aria-hidden="true"><path d="M6.5 1.5 2 6l4.5 4.5" /></svg>All music</a>

			<header class:pictured={piece.image}>
				{#if piece.image}<div class="cover" use:dimBright><img src={coverOf(piece)} srcset={pictures('music', piece.image, [800, 1200])} sizes="(max-width: 900px) 100vw, 25rem" alt={`Cover of ${title.latin}`} /><img class="echo" src={coverOf(piece)} srcset={pictures('music', piece.image, [800, 1200])} sizes="(max-width: 900px) 100vw, 25rem" alt="" /></div>{/if}
				<div class="intro">
					<h1>{title.latin}{#if title.persian}<span class="persian" lang="fa" dir="rtl">{title.persian}</span>{/if}</h1>
					{#if written}<p class="written">{written}</p>{/if}
					{#if piece.dedication}<p class="dim">{piece.dedication}</p>{/if}
					{#if piece.commissionedBy}<p class="dim">{piece.commissionedBy}</p>{/if}
					<p class="facts"><span>{years(piece)}</span><span>{duration(piece.length)}</span></p>

					{#if scores.length || preview?.book}
						<!-- One score goes straight to checkout. Several are chosen in a pop-up. With none for sale, there's only the preview. -->
						<div class="score">
							{#if scores.length > 1}
								<button type="button" class="pill" aria-haspopup="dialog" on:click={() => (choosing = true)}><i class="clef"></i>Get the score</button>
							{:else if scores[0]?.productId}
								<a class="pill" href={scoreLink(piece, scores[0])} target="_blank" rel="noopener"><i class="clef"></i>{scores[0].price === 0 ? 'Download the score' : 'Buy the score'}{#if scores[0].price}<span class="price">{cost(scores[0].price)}</span>{/if}</a>
							{:else if scores.length}
								<a class="pill" href={scoreLink(piece, scores[0])}><i class="clef"></i>Request the score{#if scores[0].price}<span class="price">{cost(scores[0].price)}</span>{/if}</a>
							{/if}
							{#if preview?.book}<button type="button" class="quiet" aria-haspopup="dialog" on:click={() => (perusing = true)}>{scores.length ? 'Preview' : 'Preview the score'}</button>{:else if preview?.link}<a class="quiet" href={preview.link} target="_blank" rel="noopener">Preview</a>{/if}
						</div>
						{#if scores.length === 1}<p class="small">{scores[0].name}, not a printed copy.{#if scores[0].productId}<br />Checkout opens in a new tab on Payhip.{/if}</p>{/if}
					{/if}
				</div>
			</header>

			{#if current}
				<section aria-labelledby="recordings">
					<div class="heading">
						<h2 id="recordings">{options.some((o) => o.kind === 'video') ? (options.some((o) => o.kind !== 'video') ? 'Watch and listen' : 'Watch') : 'Listen'}</h2>
					</div>
					<div class="stage" class:several={options.length > 1}>
						<div class="player" class:framed={current.kind === 'video'}>
							{#key current}<RecordingPlayer {piece} title={title.latin} source={current} />{/key}
						</div>
						{#if piece.recordings?.credit || streaming.length}
							<div class="under">
								{#if piece.recordings?.credit}<p class="credit linked">{@html piece.recordings.credit}</p>{/if}
								{#if streaming.length}
									<p class="streaming">{#each streaming as { name, icon, href }}<a {href} target="_blank" rel="noopener"><img src={`/assets/mono/${icon}.svg`} alt="" /><span>{name}</span></a>{/each}</p>
								{/if}
							</div>
						{/if}
						{#if options.length > 1}<RecordingList {options} {current} {choose} cover={coverOf(piece, 240)} />{/if}
					</div>
				</section>
			{:else if piece.recordings?.comingSoon}
				<section>
					<h2>Listen</h2>
					<p class="soon dim">A recording is coming soon.</p>
				</section>
			{/if}

			{#if note || !alone}
				<section class="about" class:both={note && !alone} class:alone class:long>
					{#if movements.length || instruments.length}
						<div class="details">
							{#if instruments.length}
								<div>
									<h2>Instrumentation</h2>
									{#each instruments as text}<p>{text}</p>{/each}
								</div>
							{/if}
							{#if movements.length}
								<div>
									<h2>Movements</h2>
									<ol>{#each movements as m}<li><span>{m.name}</span><span class="dim">{m.length}</span></li>{/each}</ol>
								</div>
							{/if}
						</div>
					{/if}
					{#if note}
						<div class="program">
							<div class="title">
								<h2>Program note</h2>
								<span class="copied" role="status">{copied}</span>
								<button type="button" class="copy" aria-label="Copy the program note" title="Copy the program note" on:click={copyNote}>
									<svg viewBox="0 0 20 20" aria-hidden="true">{#if copied === 'Copied'}<path d="m4 10.5 4 4 8-9" />{:else}<rect x="7" y="7" width="9.5" height="9.5" rx="2" /><path d="M13 7V5.5a2 2 0 0 0-2-2H5.5a2 2 0 0 0-2 2V11a2 2 0 0 0 2 2H7" />{/if}</svg>
								</button>
							</div>
							<div class="note linked" bind:this={noteBox}>{@html paragraphs}</div>
						</div>
					{/if}
					{#if versions.length}
						<!-- Under the details on large screens, and after the note on small ones. -->
						<div class="others">
							<h2>Other versions</h2>
							<ul class="versions">
								{#each versions as p}
									<li style={`--light:${lights[p.category]}`}><a href={`/music/${p.id}`}><b>{forces(p)}</b><span class="dim">{years(p)}{#if p.length}<span class="dot">·</span>{duration(p.length)}{/if}</span></a></li>
								{/each}
							</ul>
						</div>
					{/if}
				</section>
			{/if}

			{#each piece.customSections ?? [] as s}
				<section class="press" id={s.id}>
					{#if s.title}<h2>{s.title}</h2>{/if}
					{#if s.video}<div class="framed film"><iframe src={s.video} title={`${s.title || title.latin}, video`} loading="lazy" allow="encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe></div>{/if}
					{#if s.description || s.bannerImage || s.link}
					<div class="story linked">
						{#if s.bannerImage}<img src={picture('articles', s.bannerImage, 600)} alt="" loading="lazy" />{/if}
						<div>
							{@html (s.description ?? '').replace(/&nbsp;?/g, ' ')}
							{#if s.link}<a class="outlined" href={s.link} target="_blank" rel="noopener">{s.linkText || 'Read the article'}<Chevron /></a>{/if}
						</div>
					</div>
					{/if}
					{#if s.images?.length}<PhotoWall images={s.images} />{/if}
					{#if s.caption}<p class="caption dim linked">{@html s.caption}</p>{/if}
				</section>
			{/each}

			<section class="touch">
				<h2>Performing this piece?</h2>
				<p class="dim">I'd love to hear about it. Questions and collaborations are welcome, too.</p>
				<a class="outlined" href={`/contact?piece=${piece.id}`}>Get in touch</a>
			</section>

			<!-- Last, because it leads away from this piece. -->
			{#if related.length}
				<section class="onward">
					<h2>Related pieces</h2>
					<ul class="related">
						{#each related as p}
							<li style={`--light:${lights[p.category]}`}>
								<a href={`/music/${p.id}`}>
									<span class="frame">{#if p.image}<img src={coverOf(p)} alt="" loading="lazy" />{:else}<i class="blank"></i>{/if}</span>
									<b>{splitTitle(p.title).latin}</b>
									<span class="dim">{forces(p)}</span>
								</a>
							</li>
						{/each}
					</ul>
				</section>
			{/if}
			{#if perusing && preview?.book}<PerusalViewer {piece} title={title.latin} {written} {light} on:close={() => (perusing = false)} />{/if}
			{#if choosing}<ScoreDialog {piece} title={title.latin} {written} {light} on:close={() => (choosing = false)} />{/if}
		{/key}
	{:else if state !== 'loading' && !moved}
		<div class="missing">
			<h1>{state === 'failed' ? "This page didn't load" : 'Piece not found'}</h1>
			<p class="dim">{state === 'failed' ? 'Check your connection and reload the page.' : 'It may have moved. Every piece is listed in the catalog.'}</p>
			<a class="pill" href="/music">All music</a>
		</div>
	{/if}
</div>
<div class="foot"><CinematicFooter /></div>

<style>
	.page, .foot { --dim: #a5a3a8; --line: #ffffff1f; position: relative; z-index: 2; background: #0b0b0d; color: #f4f3f1; font-weight: 300; }
	.page { overflow-x: clip; min-height: 100svh; margin-top: -5rem; padding: clamp(6.5rem, 9vw, 8rem) max(var(--gutter), (100% - 82rem) / 2) calc(var(--footer) + clamp(4rem, 8vw, 7rem)); }
	/* Keeps the footer below the screen, so it doesn't jump when the piece arrives. */
	.loading { min-height: calc(100svh + var(--footer)); }
	.page > :global(*) { position: relative; }
	a:focus-visible, button:focus-visible { outline: 2px solid #fff; outline-offset: 3px; border-radius: 4px; }
	h1 { font-size: clamp(2.5rem, 6.2vw, 5rem); font-weight: 200; line-height: 1.05; letter-spacing: -0.03em; text-wrap: balance; }
	h2 { font-size: clamp(1.5rem, 2.6vw, 2rem); font-weight: 300; letter-spacing: -0.02em; line-height: 1.2; }
	/* Headings run between two colors that contrast with the spotlight. The padding keeps tails like "g" from being cut. */
	h2, .story :global(h2) { width: fit-content; padding-bottom: 0.12em; background: linear-gradient(95deg, var(--accent), var(--accent-2)); -webkit-background-clip: text; background-clip: text; color: transparent; }
	.dim, .small { color: var(--dim); }
	.persian { display: inline-block; margin-left: 0.4em; font-size: 0.6em; color: var(--dim); letter-spacing: 0; }

	/* The piece's own stage light, falling from above onto its cover and title. */
	.page > .lamp { position: absolute; inset: 0 0 auto; height: 58rem; overflow: hidden; pointer-events: none; -webkit-mask-image: linear-gradient(#000 55%, transparent); mask-image: linear-gradient(#000 55%, transparent); }
	.lamp i { position: absolute; top: -8rem; left: 50%; width: 74rem; height: 62rem; margin-left: -30rem; filter: blur(60px); opacity: 0.44; animation: arrive 1.4s ease-out; }
	.lamp b { position: absolute; inset: 0; background: linear-gradient(var(--light), color-mix(in srgb, var(--light) 38%, transparent) 42%, transparent 90%); clip-path: polygon(44% 0, 56% 0, 98% 100%, 2% 100%); transform-origin: 50% 0; animation: sway 16s ease-in-out infinite alternate; }
	@keyframes arrive { from { opacity: 0; } }
	@keyframes sway { from { transform: rotate(2.5deg); } to { transform: rotate(-2.5deg); } }

	.back { display: inline-flex; align-items: center; gap: 0.6rem; margin-bottom: clamp(1.25rem, 3vw, 2.25rem); padding: 0.5rem 0; color: #cfcdca; transition: color 0.2s; }
	.back:hover { color: #fff; }
	.back svg { width: 0.45em; fill: none; stroke: currentColor; stroke-width: 1.5; stroke-linecap: round; stroke-linejoin: round; transition: transform 0.2s ease-out; }
	.back:hover svg { transform: translateX(-0.25em); }

	header { display: grid; gap: clamp(2rem, 5vw, 5rem); align-items: center; }
	.pictured { grid-template-columns: minmax(0, 1fr) minmax(0, 25rem); }
	.cover { position: relative; grid-column: 2; grid-row: 1; aspect-ratio: 1; border-radius: 0.5rem; box-shadow: 0 0 6rem -1rem color-mix(in srgb, var(--light) 34%, transparent); }
	.cover img { width: 100%; height: 100%; border-radius: inherit; object-fit: cover; filter: brightness(var(--dim, 1)); }
	/* The cover stands on a dark, polished stage floor: a mirrored copy, blurred and quickly lost in the dark. */
	.cover .echo { position: absolute; top: calc(100% + 3px); left: 0; transform: scaleY(-1); filter: brightness(var(--dim, 1)) blur(3px); pointer-events: none; -webkit-mask-image: linear-gradient(to top, rgb(0 0 0 / 0.34), rgb(0 0 0 / 0.12) 11%, rgb(0 0 0 / 0.03) 20%, transparent 26%); mask-image: linear-gradient(to top, rgb(0 0 0 / 0.34), rgb(0 0 0 / 0.12) 11%, rgb(0 0 0 / 0.03) 20%, transparent 26%); }
	.intro { position: relative; min-width: 0; }
	.written { margin-top: 0.6rem; font-size: clamp(1.2rem, 2vw, 1.5rem); font-style: italic; color: #dddbd8; }
	.written + .dim { margin-top: 0.4rem; }
	.facts { display: flex; flex-wrap: wrap; margin-top: 1.4rem; }
	.facts > :not(:last-child)::after { content: '·'; margin: 0 0.7em; color: var(--dim); }

	.score { display: flex; flex-wrap: wrap; align-items: center; gap: 0.75rem 1.5rem; margin-top: 2rem; }
	.clef { width: 1.5rem; height: 1.5rem; margin: 0 0.5rem 0 -0.35rem; background: currentColor; -webkit-mask: url(/assets/media-features/score.webp) center / contain no-repeat; mask: url(/assets/media-features/score.webp) center / contain no-repeat; }
	.price { margin-left: 0.75rem; padding-left: 0.75rem; border-left: 1px solid #ffffff40; }
	.quiet { padding: 0.6rem 0; cursor: pointer; text-decoration: underline; text-decoration-color: #ffffff4d; text-underline-offset: 0.3em; }
	.quiet:hover { text-decoration-color: var(--light); }
	.pill { display: inline-flex; align-items: center; justify-content: center; min-height: 2.75rem; padding: 0 1.4rem; border-radius: 999px; background: var(--fill); box-shadow: var(--edge), 0 0.5rem 1.5rem #0006; color: #fff; font-weight: 500; white-space: nowrap; cursor: pointer; transition: background-position 0.6s ease-out; }
	.small { margin-top: 0.9rem; font-size: 0.9rem; line-height: 1.5; }

	section { margin-top: clamp(4rem, 8vw, 6.5rem); }
	.heading { margin-bottom: 1.1rem; }
	.stage { display: grid; gap: 1.25rem; align-items: start; }
	.several { grid-template-columns: minmax(0, 1fr) minmax(0, 20rem); }
	.stage > .player { min-width: 0; }
	.player { --player-pad: 0; --album-width: 100%; }
	.soon { margin-top: 0.75rem; }
	.framed { overflow: hidden; border-radius: 0.75rem; box-shadow: 0 0 0 1px #ffffff1c, 0 -1rem 6rem -2rem color-mix(in srgb, var(--light) 28%, transparent); }
	/* The links stay right under the player, however long the list beside them is. */
	.stage { grid-template-rows: auto 1fr; row-gap: 0.6rem; }
	.stage > :global(ul) { grid-column: -2; grid-row: 1 / span 2; }
	.credit { margin-top: 0.4rem; line-height: 1.6; color: #dddbd8; }
	.credit + .streaming { margin-top: 0.2rem; }
	.streaming { display: flex; flex-wrap: wrap; align-items: center; gap: 0 1.5rem; }
	.streaming a { display: flex; align-items: center; gap: 0.45rem; min-height: 2.75rem; color: #dddbd8; transition: color 0.2s; }
	.streaming a:hover { color: #fff; }
	.streaming img { width: 1.75rem; height: 1.75rem; transition: transform 0.2s ease-out; }
	.streaming a:hover img { transform: scale(1.1); }

	.about { display: grid; grid-template-columns: minmax(0, 1fr); gap: 3rem clamp(3rem, 8vw, 7rem); }
	/* The note on the left. The details and the other versions share the column on its right. */
	.both { grid-template-columns: minmax(0, 40rem) minmax(15rem, 1fr); grid-template-rows: auto 1fr; row-gap: 2.5rem; }
	.title { display: flex; align-items: center; justify-content: space-between; gap: 0.5rem; max-width: 40rem; }
	.title h2 { white-space: nowrap; }
	.copy { flex: none; display: grid; place-items: center; width: 2.75rem; height: 2.75rem; margin: -0.4rem -0.75rem -0.4rem 0; border-radius: 50%; color: var(--accent-2); cursor: pointer; transition: background 0.2s, color 0.2s; }
	.copy:hover { background: #ffffff1a; color: var(--accent); }
	.copy svg { width: 1.875rem; fill: none; stroke: currentColor; stroke-width: 1.15; stroke-linecap: round; stroke-linejoin: round; }
	.copied { flex: 1; font-size: 0.95rem; line-height: 1.3; text-align: right; color: #dddbd8; }
	.both .details { grid-column: 2; grid-row: 1; }
	.both .program { grid-column: 1; grid-row: 1 / span 2; }
	.both .others { grid-column: 2; }
	.note { max-width: 40rem; margin-top: 1.25rem; font-size: 1.1rem; line-height: 1.75; color: #dddbd8; white-space: pre-line; overflow-wrap: break-word; }
	/* With nothing beside it, the note fills the page in two columns, like a printed program. One column that wide would be hard to read. */
	@media (min-width: 1000px) { .alone.long .note { max-width: none; columns: 2; column-gap: clamp(3rem, 6vw, 5.5rem); orphans: 3; widows: 3; } }
	/* Across the full width, the copy button stays beside the heading instead of at the far end. */
	.alone .title { justify-content: flex-start; }
	.alone .copied { order: 1; }
	.note :global(p + p) { margin-top: 1.75em; }
	.note :global(b), .note :global(strong) { font-weight: 600; color: #f4f3f1; }
	.note :global([dir='rtl']) { line-height: 2; }
	.details { display: grid; align-content: start; gap: 2.5rem; max-width: 40rem; }
	.both .details, .both .others:nth-child(2) { padding-top: 0.45rem; }
	.details h2, .both .others h2 { font-size: 1.25rem; font-weight: 400; letter-spacing: -0.01em; }
	.details p { margin-top: 0.75rem; line-height: 1.65; color: #dddbd8; white-space: pre-line; overflow-wrap: break-word; }
	ol { margin-top: 0.5rem; }
	ol li { display: flex; justify-content: space-between; gap: 1rem; padding: 0.6rem 0; border-bottom: 1px solid var(--line); }

	.story { display: grid; grid-template-columns: minmax(0, 13rem) minmax(0, 40rem); gap: clamp(1.5rem, 4vw, 3.5rem); align-items: start; }
	.story:not(:has(> img)) { grid-template-columns: minmax(0, 40rem); }
	h2 + .story, .film + .story { margin-top: 1.5rem; }
	.film { max-width: 64rem; margin-top: 1.5rem; }
	.film iframe { display: block; width: 100%; aspect-ratio: 16 / 9; background: #000; }
	.press { scroll-margin-top: 6rem; }
	.caption { max-width: 40rem; margin-top: 0.9rem; line-height: 1.6; }
	.press:not(:has(> h2)) { margin-top: clamp(3rem, 6vw, 4.5rem); }
	.story img { width: 100%; border-radius: 0.5rem; }
	.story > div { line-height: 1.7; color: #dddbd8; }
	.story :global(h2) { margin-bottom: 0.5rem; font-size: 1.25rem; font-weight: 400; }
	.story :global(strong) { font-weight: 500; }
	.story :global(p + p) { margin-top: 1em; }
	/* Bullets in program notes and articles. */
	.note :global(ul), .note :global(ol), .story :global(ul), .story :global(ol) { padding-inline-start: 1.3em; list-style: disc; white-space: normal; }
	.note :global(ol), .story :global(ol) { list-style: decimal; }
	.note :global(* + ul), .note :global(* + ol), .note :global(ul + *), .note :global(ol + *) { margin-top: 1.25em; }
	.story :global(* + ul), .story :global(* + ol), .story :global(ul + *), .story :global(ol + *) { margin-top: 0.75em; }
	.note :global(li + li), .story :global(li + li) { margin-top: 0.35em; }
	/* The outlined button from the home page. */
	.outlined { display: inline-flex; align-items: center; min-height: 2.75rem; margin-top: 1.1rem; padding: 0 1.4rem; border-radius: 999px; background: #0b0b0d; box-shadow: inset 0 0 0 1.5px #f4f3f1; color: #f4f3f1; font-weight: 600; line-height: 1.4; transition: background 0.2s, color 0.2s; }
	.outlined:hover { background: #f4f3f1; color: #0b0b0d; }

	.versions { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(17rem, 100%), 1fr)); gap: 0.75rem; margin-top: 1.25rem; }
	/* A quiet tile, lit from one corner in the color of that version's category. */
	.versions a { display: grid; gap: 0.2rem; height: 100%; padding: 1.1rem 1.3rem 1.2rem; border-radius: 0.6rem; background: radial-gradient(circle at 100% 0, color-mix(in srgb, var(--light) 20%, transparent), transparent 62%) #17171a; transition: background-color 0.2s; }
	.versions b { font-size: 1.2rem; font-weight: 400; }
	.dot { margin: 0 0.5em; }
	.versions a:hover { background-color: #242428; }
	.related { display: grid; grid-template-columns: repeat(auto-fill, minmax(12rem, 1fr)); gap: 2rem 1.5rem; max-width: 66rem; margin-top: 1.5rem; }
	.related a { display: grid; line-height: 1.45; }
	/* As on the Recordings page: only the shadow's color changes, and will-change keeps Safari from moving the picture between layers. */
	.frame { aspect-ratio: 1; margin-bottom: 0.8rem; border-radius: 0.5rem; overflow: hidden; box-shadow: 0 0 0 1px #ffffff1c, 0 1rem 4rem -1rem transparent; transition: box-shadow 0.4s; }
	.frame > * { display: block; width: 100%; height: 100%; object-fit: cover; filter: brightness(0.86); transition: filter 0.5s, transform 0.8s ease-out; will-change: filter, transform; }
	.related a:hover .frame, .related a:focus-visible .frame { box-shadow: 0 0 0 1px color-mix(in srgb, var(--light) 38%, transparent), 0 1rem 4rem -1rem color-mix(in srgb, var(--light) 20%, transparent); }
	.related a:hover .frame > *, .related a:focus-visible .frame > * { filter: brightness(1); transform: scale(1.02); }
	/* No picture: an empty staff in the category's color. */
	.blank { background: repeating-linear-gradient(transparent 0 11px, color-mix(in srgb, var(--light) 45%, transparent) 11px 12px) center / 100% 60px no-repeat #17171a; }
	.related b { font-size: 1.1rem; font-weight: 400; transition: color 0.2s; }
	.related a:hover b { color: color-mix(in srgb, var(--light) 60%, #f4f3f1); }

	.touch, .onward { padding-top: clamp(3rem, 6vw, 4.5rem); border-top: 1px solid var(--line); }
	.touch p { margin: 0.6rem 0 1.5rem; }
	.missing { padding-top: 12vh; }
	.missing p { margin: 1rem 0 2rem; }

	@media (max-width: 960px) { .several { grid-template-columns: minmax(0, 1fr); } .stage { grid-template-rows: none; } .stage > :global(ul) { grid-column: 1; grid-row: auto; margin-top: 0.4rem; } }
	/* Before the lines under the title would have to break, the cover moves above them. It fills the width,
	   and its lower part blurs and fades into the dark, where the title overlaps it. */
	@media (max-width: 900px) {
		.pictured { --overlap: clamp(5.5rem, 17vw, 8.5rem); grid-template-columns: minmax(0, 1fr); gap: 0; }
		.cover { --edge: 0.6rem; grid-column: 1; margin-inline: calc(var(--edge) - var(--gutter)); height: min(100vw - 2 * var(--edge), 34rem, 75svh); overflow: hidden; aspect-ratio: auto; box-shadow: none; -webkit-mask-image: linear-gradient(#000 38%, rgb(0 0 0 / 0.72) 54%, rgb(0 0 0 / 0.27) 72%, rgb(0 0 0 / 0.07) 88%, transparent); mask-image: linear-gradient(#000 38%, rgb(0 0 0 / 0.72) 54%, rgb(0 0 0 / 0.27) 72%, rgb(0 0 0 / 0.07) 88%, transparent); }
		.cover::after { content: ''; position: absolute; inset: 45% 0 0; -webkit-backdrop-filter: blur(12px); backdrop-filter: blur(12px); -webkit-mask-image: linear-gradient(transparent, #000 60%); mask-image: linear-gradient(transparent, #000 60%); }
		.pictured .intro { margin-top: calc(-1 * var(--overlap)); }
		.cover img { object-position: top; }
		.cover .echo { display: none; }
		.pictured .persian { color: #dddbd8; }
		.pictured h1, .pictured .written { text-shadow: 0 0 1.25rem #0b0b0dcc; }
	}
	/* Very narrow phones: slightly smaller type keeps these on one line. */
	@media (max-width: 480px) { .intro > .dim, .facts { font-size: min(1rem, 4.1vw); } }
	@media (max-width: 800px) {
		.lamp i { width: 40rem; margin-left: -20rem; height: 46rem; filter: blur(36px); }
		.both, .story { grid-template-columns: minmax(0, 1fr); }
		.both { grid-template-rows: none; row-gap: 3rem; }
		.both .details, .both .program, .both .others { grid-column: 1; grid-row: auto; }
		.both .others h2 { font-size: clamp(1.5rem, 2.6vw, 2rem); font-weight: 300; letter-spacing: -0.02em; }
		.story img { max-width: 10rem; }
		.note { font-size: 1.05rem; }
	}
	@media (max-width: 480px) {
		.related { grid-template-columns: 1fr 1fr; gap: 1.5rem 1rem; }
		/* Logos alone fit on one line; their names stay for screen readers. */
		/* The first icon lines up with the text above it. */
		.streaming { gap: 0.25rem; margin-left: -0.5rem; }
		.streaming a { justify-content: center; width: 2.75rem; }
		.streaming a span { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
	}
	@media (prefers-reduced-motion: reduce) { .pill, .outlined { transition: none; } .lamp i, .lamp b { animation: none; } .frame > * { transition: none; } .related a:hover .frame > * { transform: none; } }
</style>
