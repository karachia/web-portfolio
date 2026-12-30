<script>
	import { onMount } from 'svelte';
	import Tabs from '$lib/components/Tabs.svelte';
	import Confirm from './Confirm.svelte';
	import FlipBook from './FlipBook.svelte';
	import Music from './Music.svelte';
	import Opportunities from './Opportunities.svelte';
	import Profile from './Profile.svelte';
	import Review from './Review.svelte';
	import { api } from './tools.js';

	let data;
	let failed = '';
	/** Each tab has its own address, such as #opportunities, so it can be bookmarked. */
	const tabs = ['Music', 'Flip book', 'Opportunities', 'Profile'];
	const address = (name) => name.toLowerCase().replace(' ', '-');
	const fromAddress = () => tabs.find((t) => address(t) === location.hash.slice(1));
	let tab = fromAddress() ?? 'Music';
	$: history.replaceState(null, '', `#${address(tab)}`);
	let changes;
	let dirty = false;
	let profileDirty = false;
	let music;
	let review;
	let confirm;
	let message = '';
	let timer;

	async function load() {
		try {
			data = await api('state');
			count();
		} catch (error) {
			failed = error.message;
		}
	}
	onMount(load);
	const count = () => api('changes').then((c) => (changes = c), () => {});
	function update({ music, hash, images, scores }) {
		data = { ...data, music, hash, ...(images && { images }), ...(scores && { scores }) };
		count();
	}
	function say(text) {
		message = text;
		clearTimeout(timer);
		timer = setTimeout(() => (message = ''), 3500 + text.length * 45);
	}
	const flipBookChanged = async (id) => {
		await Promise.resolve();
		music.flipBookChanged(id);
	};
	$: waiting = changes ? changes.pieces.length || changes.files.length || changes.commits.length : 0;
</script>

<svelte:window on:hashchange={() => (tab = fromAddress() ?? tab)} on:beforeunload={(e) => (dirty || profileDirty) && e.preventDefault()} />

<div class="app">
	<nav>
		<b>Dashboard</b>
		<Tabs label="Section" options={tabs} bind:value={tab} size="small" />
		<button type="button" class="button" disabled={!data} on:click={async () => (await music.leave()) && review.open()}>Review changes{#if waiting}<i>{waiting}</i>{/if}</button>
	</nav>
	{#if failed}<p class="problem">{failed}</p>{/if}
	{#if data}
		<!-- Each stays as it is while another one is open. -->
		<main hidden={tab !== 'Music'}><Music {data} {update} {say} ask={(q) => confirm.ask(q)} bind:dirty bind:this={music} /></main>
		<main hidden={tab !== 'Flip book'}><FlipBook {data} {update} {say} changed={flipBookChanged} /></main>
		<main hidden={tab !== 'Opportunities'}><Opportunities music={data.music} {say} /></main>
		<main hidden={tab !== 'Profile'}><Profile music={data.music} {say} bind:dirty={profileDirty} /></main>
		<Review music={data.music} bind:changes {say} published={load} bind:this={review} />
	{/if}
	<Confirm bind:this={confirm} />
	{#if message}<button type="button" class="toast" on:click={() => (message = '')}><span role="status">{message}</span></button>{/if}
</div>

<style>
	.app { display: grid; grid-template-rows: auto minmax(0, 1fr); height: 100%; }
	nav { display: grid; grid-template-columns: 1fr auto 1fr; align-items: center; gap: 1rem; padding: 0.6rem 1rem; border-bottom: 1px solid var(--line); }
	nav > button { justify-self: end; }
	nav b { font-weight: 500; }
	nav i { min-width: 1.3rem; padding: 0 0.35rem; border-radius: 999px; background: #f4f3f1; color: #0b0b0d; font-style: normal; font-size: 0.75rem; line-height: 1.3rem; }
	@media (max-width: 760px) { nav { grid-template-columns: 1fr auto; } nav > :global(.tabs) { grid-row: 2; grid-column: 1 / -1; justify-self: center; } }
	main { min-height: 0; }
	main[hidden] { display: none; }
	.toast { position: fixed; bottom: 1.5rem; left: 50%; z-index: 5; max-width: min(36rem, calc(100vw - 2rem)); padding: 0.75rem 1.2rem; border-radius: 0.9rem; background: #f4f3f1; color: #0b0b0d; text-align: left; translate: -50% 0; box-shadow: 0 0.6rem 2rem #0009; }
</style>
