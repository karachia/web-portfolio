<!-- The connection to Google Calendar: a line that says how it is, and a pop-up to set it up. -->
<script>
	import { onMount } from 'svelte';
	import { api } from './tools.js';

	export let say;
	/** Changes whenever the list was loaded or changed. */
	export let list;

	let state;
	let box;
	let code = '';
	let url = '';
	let busy = false;
	let problem = '';
	let timer;

	onMount(() => () => clearTimeout(timer));
	$: later(list);
	/** Waits for a moment, so ticking several things is one update. */
	function later() {
		clearTimeout(timer);
		timer = setTimeout(update, 1500);
	}
	async function update() {
		state = await api('update-calendar', {}).catch((error) => ({ ...state, error: error.message }));
	}
	async function run(name, body, done) {
		busy = true;
		problem = '';
		try {
			state = await api(name, body);
			problem = state.error;
			if (!problem) say(done);
		} catch (error) {
			problem = error.message;
		} finally {
			busy = false;
		}
	}
	async function open() {
		problem = state?.error ?? '';
		box.showModal();
		// Loaded now, because Safari only allows copying right at the click.
		if (!state?.on) code = (await api('calendar-script').catch((error) => ((problem = error.message), {}))).code ?? '';
	}
	const copy = () => navigator.clipboard.writeText(code).then(() => say('The script is copied.'), () => (problem = "The script couldn't be copied."));
	const when = (at) => new Date(at).toLocaleString('en-US', { month: 'long', day: 'numeric', hour: 'numeric', minute: '2-digit' });
</script>

{#if state}<button type="button" class="text" class:late={state.error} on:click={open}>{state.error ? "Google Calendar wasn't updated" : state.on ? 'In Google Calendar' : 'Add to Google Calendar'}</button>{/if}

<dialog bind:this={box} aria-labelledby="calendar">
	<h2 id="calendar">Google Calendar</h2>
	{#if state?.on}
		<p>The dates are in your calendar "Opportunities". They're updated when you open this tab or change something in it.</p>
		<p class="dim">Last updated {when(state.at)}. Changes made in Google Calendar don't come back here.</p>
		{#if problem}<p class="problem" role="alert">{problem}</p>{/if}
		<div class="row end">
			<button type="button" class="button" disabled={busy} on:click={() => run('disconnect-calendar', {}, 'Disconnected. The calendar itself is still in Google.')}>Disconnect</button>
			<button type="button" class="button" disabled={busy} on:click={() => run('update-calendar', { always: true }, 'Google Calendar is up to date.')}>{busy ? 'Updating…' : 'Update now'}</button>
			<button type="button" class="button main" on:click={() => box.close()}>Done</button>
		</div>
	{:else}
		<ol>
			<li><button type="button" class="button" disabled={!code} on:click={copy}>Copy the script</button></li>
			<li><a href="https://script.google.com/home/projects/create" target="_blank" rel="noopener">Make a new project in Google Apps Script</a>, replace everything in it with the script, and save.</li>
			<li>Choose Deploy &gt; New deployment. Next to "Select type", choose Web app. "Execute as" is Me, and "Who has access" is Anyone. Only this dashboard has the key that the script asks for.</li>
			<li>Click Deploy, and allow it to use your calendar. Google warns that it hasn't checked the app, because it's your own: choose Advanced, then "Go to…".</li>
			<li><label for="calendar-url">Paste the web app's address here:</label><input id="calendar-url" type="url" placeholder="https://script.google.com/macros/s/…/exec" bind:value={url} /></li>
		</ol>
		{#if problem}<p class="problem" role="alert">{problem}</p>{/if}
		<div class="row end">
			{#if busy}<span class="dim">The first time can take a few minutes.</span>{/if}
			<button type="button" class="button" on:click={() => box.close()}>Cancel</button>
			<button type="button" class="button main" disabled={busy || !url.trim()} on:click={() => run('connect-calendar', { url }, 'The dates are in Google Calendar.')}>{busy ? 'Connecting…' : 'Connect'}</button>
		</div>
	{/if}
</dialog>

<style>
	dialog > :global(* + *) { margin-top: 0.8rem; }
	ol { display: grid; gap: 0.9rem; padding-left: 1.3rem; }
	li::marker { color: var(--dim); }
	li a { text-underline-offset: 0.2em; }
	input { margin-top: 0.5rem; }
	.late { color: var(--red); }
</style>
