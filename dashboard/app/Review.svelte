<!-- What changed since the last commit, with a button to commit it and one to publish. -->
<script>
	import { written } from '$lib/catalog';
	import { splitTitle } from '$lib/homeData';
	import { labelOf } from './fields.js';
	import { api } from './tools.js';

	export let music;
	export let changes;
	export let say;
	/** Loads everything again after publishing, because more pieces are then live. */
	export let published;

	let box;
	let message = '';
	let suggested = '';
	let busy = '';
	let failed = '';
	let sure = false;
	let done = '';
	let warnings = [];

	const nameOf = (p) => splitTitle(p.title).latin;
	export async function open() {
		failed = done = '';
		sure = false;
		box.showModal();
		await load();
	}
	async function load() {
		try {
			changes = await api('changes');
			if (message === suggested) message = suggested = suggest();
		} catch (error) {
			failed = error.message;
		}
	}
	function suggest() {
		const names = (kind) => [...new Set(changes.pieces.filter((p) => p.kind === kind).map(nameOf))];
		const parts = [['added', 'Add'], ['changed', 'Update'], ['removed', 'Remove']].flatMap(([kind, word]) => {
			const list = names(kind);
			return list.length ? [`${word} ${list.length > 3 ? `${list.length} pieces` : list.join(', ').replace(/, ([^,]*)$/, ' and $1')}`] : [];
		});
		return parts.map((p, i) => (i ? p[0].toLowerCase() + p.slice(1) : p)).join(', ') || (changes.files.length ? 'Update the website' : '');
	}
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
	const commit = () => attempt('commit', async () => {
		changes = await api('commit', { message });
		message = suggested = '';
		say('Committed. It is not on the website until you publish.');
	});
	/** The first press checks the flip books and asks. The second one publishes. */
	const publish = () => attempt('publish', async () => {
		if (!sure) {
			const books = music.filter((p) => p.score?.perusalPages);
			const states = await Promise.all(books.map((p) => api(`online?id=${p.id}`)));
			warnings = books.flatMap((p, i) => ({ missing: [`The flip book of ${nameOf(p)} isn't fully online yet, so its preview would show empty pages.`], older: [`The flip book of ${nameOf(p)} online is older than the pages on this computer.`] })[states[i].status] ?? []);
			sure = true;
			return;
		}
		changes = await api('publish', {});
		sure = false;
		done = 'Sent to GitHub. The website updates in about two minutes.';
		published();
	});
	const words = { added: 'New', changed: 'Changed', removed: 'Deleted' };
</script>

<dialog bind:this={box} aria-labelledby="review">
	<h2 id="review">Review changes</h2>
	{#if changes}
		{#if changes.files.length}
			{#if changes.pieces.length}
				<ul>
					{#each changes.pieces as p}<li><span class="kind {p.kind}">{words[p.kind]}</span><span>{nameOf(p)}, <span class="dim">{written(p)}</span>{#if p.fields}<small class="dim">{p.fields.map(labelOf).join(', ')}</small>{/if}</span></li>{/each}
				</ul>
			{/if}
			<details><summary class="text">{changes.files.length} {changes.files.length === 1 ? 'file' : 'files'}</summary><p class="hint files">{changes.files.join('\n')}</p></details>
			<form on:submit|preventDefault={commit}>
				<label for="message">What changed</label>
				<input id="message" bind:value={message} />
				<button class="button main" disabled={!!busy || !message.trim()}>{busy === 'commit' ? 'Committing…' : 'Commit'}</button>
			</form>
		{:else}<p class="dim">There are no new changes to commit.</p>{/if}
		{#if changes.others.length}
			<details><summary class="text">{changes.others.length} other changed {changes.others.length === 1 ? 'file is' : 'files are'} left out</summary><p class="hint files">These aren't data or pictures, so the dashboard doesn't commit them.{'\n'}{changes.others.join('\n')}</p></details>
		{/if}

		<section>
			{#if changes.commits.length}
				<h3>Ready to publish</h3>
				<ul>{#each changes.commits as c}<li>{c.text}</li>{/each}</ul>
				{#if sure}
					{#each warnings as w}<p class="care">{w}</p>{/each}
					{#if changes.files.length}<p class="care">The changes above aren't committed, so they won't be published.</p>{/if}
					<p>This updates sinakarachiani.com. Publish now?</p>
				{/if}
				<div class="row">
					<button type="button" class="button" class:main={sure} disabled={!!busy} on:click={publish}>{busy === 'publish' ? (sure ? 'Publishing…' : 'Checking…') : sure ? 'Yes, publish' : 'Publish…'}</button>
					{#if sure}<button type="button" class="button" disabled={!!busy} on:click={() => (sure = false)}>Not yet</button>{/if}
				</div>
			{:else if done}<p class="care">{done}{#if changes.progress}{' '}<a href={changes.progress} target="_blank" rel="noopener">See its progress</a>{/if}</p>
			{:else}<p class="dim">Everything that is committed is already published.</p>{/if}
		</section>
	{:else if !failed}<p class="dim">Looking for changes…</p>{/if}
	{#if failed}<p class="problem" role="alert">{failed}</p>{/if}
	<div class="row end"><button type="button" class="button" on:click={() => box.close()}>Close</button></div>
</dialog>

<style>
	dialog > :global(* + *) { margin-top: 1rem; }
	ul { display: grid; gap: 0.5rem; list-style: none; }
	li { display: flex; gap: 0.8rem; }
	small { display: block; font-size: 0.82rem; }
	.kind { flex: none; width: 4.6rem; color: var(--dim); }
	.added { color: #9fdcae; }
	.removed { color: #ffb4b4; }
	form { display: grid; gap: 0.5rem; justify-items: start; }
	label, h3 { font-size: 0.9rem; font-weight: 500; }
	details summary { cursor: pointer; }
	.files { padding-top: 0.4rem; white-space: pre-line; overflow-wrap: anywhere; }
	section { display: grid; gap: 0.7rem; padding-top: 1rem; border-top: 1px solid var(--line); }
</style>
