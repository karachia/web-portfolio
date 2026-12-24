<!-- The second tab: turns a score PDF into the pages of the flip book. -->
<script>
	import { splitTitle } from '$lib/homeData';
	import { written } from '$lib/catalog';
	import Tabs from '$lib/components/Tabs.svelte';
	import PieceList from './PieceList.svelte';
	import { api } from './tools.js';

	export let data;
	export let update;
	export let say;
	export let changed;

	let id = '';
	let pdf = '';
	let mode = 'None';
	let amount = 4;
	let unit = 'pages';
	let exact = '';
	let keepFirst = 5;
	let mark = true;
	let watermark = '';
	let darkness = 30;
	let red = true;
	let note = '';
	let out = '';

	let busy = '';
	let failed = '';
	let made = null;
	/** The options the pages were made with, to notice later changes. */
	let madeWith = '';
	let saved = null;
	let online = '';
	/** What the check found: its color and its words. */
	const results = {
		same: ['good', 'Online, and the same as the pages on this computer.'],
		alone: ['warn', 'Online, but the pages are not in the folder on this computer, so they could not be compared.'],
		older: ['warn', 'Online, but an earlier version. Upload the folder to update it.'],
		missing: ['problem', 'Not online yet, or not every page. Upload the folder.'],
		off: ['care', 'This piece has no flip book.'],
		unknown: ['problem', 'The address could not be reached. Try again in a moment.']
	};
	let large = 0;
	let viewer;

	$: piece = data.music.find((p) => p.id === id);
	$: known = data.scores.pieces[id];
	$: options = JSON.stringify([pdf, mode, amount, unit, exact, keepFirst, mark, watermark, darkness, red, note]);
	$: stale = !!made && options !== madeWith;
	$: chosen = exact.split(/[\s,]+/).filter(Boolean).map(Number);

	function open(next) {
		if (busy) return;
		id = next;
		const before = data.scores.pieces[id];
		const o = before?.options ?? data.defaults;
		pdf = before?.pdf ?? '';
		mode = before?.removed.length ? 'Exact' : 'None';
		exact = before?.removed.join(', ') ?? '';
		keepFirst = o.keepFirst;
		mark = !!o.watermark;
		watermark = o.watermark || data.defaults.watermark;
		darkness = o.darkness;
		red = !!o.note;
		note = o.note || data.defaults.note;
		out = data.scores.folder;
		made = saved = null;
		failed = online = '';
	}
	const short = (path) => (path.startsWith(data.home) ? `~${path.slice(data.home.length)}` : path);

	async function attempt(what, action) {
		busy = what;
		failed = '';
		try {
			await action();
		} catch (error) {
			failed = error.message;
		} finally {
			busy = '';
		}
	}
	const choose = (kind) => attempt('choose', async () => {
		const { path } = await api('choose', { kind });
		if (path) kind === 'folder' ? (out = path) : (pdf = path);
	});
	const make = () => attempt('make', async () => {
		if (mode === 'Exact' && (!chosen.length || chosen.some((n) => !Number.isInteger(n) || n < 1))) throw new Error('Write the pages to leave out as numbers with commas, such as 9, 14.');
		if (mode === 'Random' && !(amount > 0)) throw new Error('How many pages should be left out?');
		if (mark && !watermark.trim()) throw new Error('Write the text of the watermark, or turn it off.');
		if (mode !== 'None' && red && !note.trim()) throw new Error('Write the red text, or turn it off.');
		const using = options;
		made = await api('prepare', { id, pdf, keepFirst: +keepFirst, watermark: mark ? watermark : '', darkness: +darkness, note: red ? note : '', ...(mode === 'Random' && { remove: `${amount}${unit === 'percent' ? '%' : ''}` }), ...(mode === 'Exact' && { removePages: chosen }) });
		madeWith = using;
		saved = null;
	});
	const save = () => attempt('save', async () => {
		const answer = await api('save-flip-book', { key: made.key, out, hash: data.hash });
		update(answer);
		changed(id);
		const removed = made.removed;
		saved = { ...answer, count: made.count };
		made = null;
		// From now on these pages are the ones to leave out again.
		mode = removed.length ? 'Exact' : 'None';
		exact = removed.join(', ');
		out = answer.scores.folder;
		online = '';
		say('Pages saved, and the flip book is on.');
	});
	/** Leaves one page out, or puts it back. The pages then have to be made again. */
	function toggle(n) {
		const now = stale && mode === 'Exact' ? chosen : made.removed;
		const next = now.includes(n) ? now.filter((x) => x !== n) : [...now, n].sort((a, b) => a - b);
		exact = next.join(', ');
		mode = next.length ? 'Exact' : 'None';
	}
	$: gone = !made ? [] : stale ? (mode === 'Exact' ? chosen : mode === 'None' ? [] : made.removed) : made.removed;
	const check = () => attempt('check', async () => {
		online = '';
		online = (await api(`online?id=${id}`)).status;
	});
	function enlarge(n) {
		large = n;
		if (!viewer.open) viewer.showModal();
	}
	const turn = (by) => (large = Math.min(made.count, Math.max(1, large + by)));
</script>

<div class="split">
	<PieceList music={data.music} selected={id} choose={open} badge={(p) => (p.score?.perusalPages ? `Flip book, ${p.score.perusalPages} pages` : '')} />
	<div class="work">
		{#if piece}
			<div class="inside">
				<div>
					<h1>{splitTitle(piece.title).latin}</h1>
					<p class="dim">{written(piece)}</p>
				</div>
				<form class="card" on:submit|preventDefault={make}>
					<div class="line">
						<label for="pdf">Score</label>
						<div class="path">
							<input id="pdf" bind:value={pdf} placeholder="Choose the PDF" spellcheck="false" />
							<button type="button" class="button" disabled={!!busy} on:click={() => choose('file')}>Choose…</button>
						</div>
					</div>
					<div class="line">
						<span class="label">Pages to leave out</span>
						<div class="stack">
							<Tabs label="Pages to leave out" options={['None', 'Random', 'Exact']} bind:value={mode} size="small" />
							{#if mode === 'Random'}
								<div class="row">
									<input class="number" type="number" min="1" aria-label="How many" bind:value={amount} />
									<select class="unit" aria-label="Unit" bind:value={unit}><option value="pages">pages</option><option value="percent">% of all pages</option></select>
									<label class="row">and never the first <input class="number" type="number" min="5" bind:value={keepFirst} /></label>
								</div>
								{#if known?.removed.length}<p class="care">Last time, pages {known.removed.join(', ')} were left out. With a new random choice, someone who kept the earlier preview could see those pages. "Exact" uses the same ones again.</p>{/if}
							{:else if mode === 'Exact'}
								<input aria-label="Page numbers" bind:value={exact} placeholder="9, 14, 20" />
								<p class="hint">Counted from the cover, not by the number printed on the page.{#if known?.removed.length}{' '}These start as the ones from last time.{/if}</p>
							{/if}
						</div>
					</div>
					{#if mode !== 'None'}
						<div class="line">
							<label class="check"><input type="checkbox" bind:checked={red} /> Red text</label>
							<div class="stack">{#if red}<input aria-label="Red text" bind:value={note} />{/if}<p class="hint">At the top of each page.</p></div>
						</div>
					{/if}
					<div class="line">
						<label class="check"><input type="checkbox" bind:checked={mark} /> Watermark</label>
						<div class="stack">
							{#if mark}
								<input aria-label="Watermark text" bind:value={watermark} />
								<label class="slider"><span class="hint">Darkness</span><input type="range" min="5" max="100" bind:value={darkness} /><span class="hint">{darkness}</span></label>
							{:else}<p class="hint">For a PDF that already has one.</p>{/if}
						</div>
					</div>
					<div class="line">
						<label for="out">Save in</label>
						<div class="stack">
							<div class="path">
								<input id="out" bind:value={out} placeholder="A perusal-scores folder next to the PDF" spellcheck="false" />
								<button type="button" class="button" disabled={!!busy} on:click={() => choose('folder')}>Choose…</button>
							</div>
							<p class="hint">Keep every score in the same folder, because each upload replaces all of them.</p>
						</div>
					</div>
					<div class="row end">
						<button class="button" class:main={!made || stale} disabled={!pdf || !!busy}>{busy === 'make' ? 'Making the pages…' : made ? 'Make them again' : 'Make the pages'}</button>
					</div>
				</form>

				{#if failed}<p class="problem" role="alert">{failed}</p>{/if}

				{#if made}
					<section class="card">
						<div class="row between">
							<div>
								<h2>Look through the pages</h2>
								<p class="dim">{made.count} pages, {(made.bytes / 1048576).toFixed(1)} MB. {made.removed.length ? `Left out: ${made.removed.join(', ')}.` : 'All pages are included.'}</p>
							</div>
							<button type="button" class="button" class:main={!stale} disabled={stale || !!busy} on:click={save}>{busy === 'save' ? 'Saving…' : 'Save these pages'}</button>
						</div>
						{#if stale}<p class="care">You changed something. Make the pages again to see it.</p>{/if}
						<ol class:stale>
							{#each Array.from({ length: made.count }, (_, i) => i + 1) as n (made.key + n)}
								<li>
									<button type="button" class="page" class:gone={gone.includes(n)} aria-label="Enlarge page {n}" on:click={() => enlarge(n)}><img src="/api/page/{made.key}/{n}" alt="" loading="lazy" /></button>
									<div><span class="hint">{n}</span><button type="button" class="text" on:click={() => toggle(n)}>{gone.includes(n) ? 'Put back' : 'Leave out'}</button></div>
								</li>
							{/each}
						</ol>
					</section>
				{/if}

				{#if !made && (saved || piece.score?.perusalPages)}
					<section class="card upload">
						<h2>{saved ? 'Saved. Now upload the pages' : 'Upload'}</h2>
						{#if saved?.missing.length}<p class="problem">These pieces have a flip book, but no pages in this folder: {saved.missing.join(', ')}. Uploading it would take theirs offline, so copy their folders here first.</p>{/if}
						<ol>
							<li>Open the folder with the pages, and Cloudflare.</li>
							<li>In Cloudflare, go to <b>Workers &amp; Pages</b>, <b>sk-perusal</b>, <b>New deployment</b>, and drag in the whole <b>perusal-scores</b> folder.</li>
							<li>Check here that the pages are online, and then publish the website with <b>Review changes</b>.</li>
						</ol>
						<div class="row">
							<button type="button" class="button" disabled={!!busy} on:click={() => attempt('open', () => api('open-folder', {}))}>Open the folder</button>
							<a class="button" href="https://dash.cloudflare.com" target="_blank" rel="noopener">Open Cloudflare</a>
							<button type="button" class="button" disabled={!!busy} on:click={check}>{busy === 'check' ? 'Checking…' : 'Check if it is online'}</button>
						</div>
						{#if online}<p class={results[online][0]} role="status">{results[online][1]}</p>{/if}
					</section>
				{/if}
				{#if known}<p class="hint">Last made on {new Date(known.made).toLocaleDateString('en-US', { dateStyle: 'long' })} from {short(known.pdf)}.</p>{/if}
			</div>
		{:else}
			<div class="empty"><p class="dim">Choose a piece on the left to make its flip book.</p></div>
		{/if}
	</div>
</div>

<!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
<dialog class="viewer" aria-label="Page" bind:this={viewer} on:click={(e) => e.target === viewer && viewer.close()} on:keydown={(e) => (e.key === 'ArrowRight' ? turn(1) : e.key === 'ArrowLeft' && turn(-1))}>
	{#if made && large}
		<img src="/api/page/{made.key}/{large}" alt="Page {large}" />
		<div class="row between">
			<button type="button" class="button" disabled={large === 1} on:click={() => turn(-1)}>Previous</button>
			<span class="dim">{large} of {made.count}</span>
			<button type="button" class="button" disabled={large === made.count} on:click={() => turn(1)}>Next</button>
			<button type="button" class="button main" on:click={() => viewer.close()}>Close</button>
		</div>
	{/if}
</dialog>

<style>
	.inside { display: grid; gap: 1.1rem; max-width: 62rem; padding: 1.3rem 1.6rem 5rem; }
	h1 { font-size: 1.25rem; }
	h2 { font-size: 1.05rem; }
	form { display: grid; gap: 1.2rem; }
	.line { display: grid; grid-template-columns: 11rem minmax(0, 1fr); gap: 1rem; align-items: start; }
	.line > label, .label { padding-top: 0.5rem; font-weight: 500; font-size: 0.9rem; }
	.check { display: flex; align-items: center; gap: 0.6rem; }
	.stack { display: grid; gap: 0.6rem; justify-items: start; }
	.stack > :global(*:not(.tabs)) { width: 100%; }
	.path { display: flex; gap: 0.5rem; }
	.number { width: 5rem !important; }
	.unit { width: 10rem; }
	.slider { display: flex; align-items: center; gap: 0.8rem; }
	.slider input { max-width: 16rem; }
	.end { justify-content: flex-end; }
	.between { justify-content: space-between; }
	section { display: grid; gap: 1rem; }
	section > ol:not([class]) { padding-left: 1.2rem; }
	.upload ol { display: grid; gap: 0.3rem; padding-left: 1.2rem; }
	section:not(.upload) ol { display: grid; grid-template-columns: repeat(auto-fill, minmax(9.5rem, 1fr)); gap: 1rem; padding: 0; list-style: none; }
	.stale img { opacity: 0.55; }
	.page { display: block; width: 100%; border-radius: 0.3rem; overflow: hidden; background: #fff; }
	.page img { width: 100%; min-height: 8rem; }
	.gone { outline: 2px solid var(--red); outline-offset: 2px; }
	li div { display: flex; justify-content: space-between; padding-top: 0.35rem; }
	.viewer { width: fit-content; padding: 1rem; overflow: hidden; }
	.viewer img { max-width: 100%; height: calc(100vh - 9rem); object-fit: contain; margin: 0 auto 0.9rem; border-radius: 0.3rem; }
	.empty { display: grid; place-items: center; height: 100%; }
	@media (max-width: 900px) { .line { grid-template-columns: minmax(0, 1fr); gap: 0.4rem; } }
</style>
