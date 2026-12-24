<!-- The facts that résumés and applications need. They're kept in a private folder, never in the website's project. -->
<script>
	import { onMount, setContext } from 'svelte';
	import { writable } from 'svelte/store';
	import Field from './Field.svelte';
	import { sections } from './profile.js';
	import { api, copy, same } from './tools.js';

	export let music;
	export let say;
	export let dirty = false;

	const pieces = writable([]);
	$: $pieces = music;
	setContext('form', { music: pieces, live: writable(false), problems: writable({}), own: writable('') });

	let profile;
	let original;
	let hash;
	let folder = '';
	let failed = '';
	let busy = false;
	let area;
	$: dirty = !!profile && !same(profile, original);

	onMount(async () => {
		try {
			const answer = await api('profile');
			folder = answer.folder;
			if (!answer.profile) return;
			({ hash } = answer);
			original = copy(answer.profile);
			profile = answer.profile;
		} catch (error) {
			failed = error.message;
		}
	});
	function change(key, value) {
		const next = { ...profile };
		if (value === undefined) delete next[key];
		else next[key] = value;
		profile = next;
	}
	export async function save() {
		// A field that is still being typed in counts, too.
		if (area?.contains(document.activeElement)) document.activeElement.blur();
		await Promise.resolve();
		if (busy || !dirty) return;
		busy = true;
		failed = '';
		try {
			// Entries that were added and left blank aren't kept.
			const sent = copy(profile);
			for (const key in sent) if (Array.isArray(sent[key])) sent[key] = sent[key].filter((x) => Object.keys(x).length);
			({ hash } = await api('save-profile', { profile: sent, hash }));
			original = copy(sent);
			profile = sent;
			say('Saved.');
		} catch (error) {
			failed = error.message;
		} finally {
			busy = false;
		}
	}
	/** Sections opened or closed by hand. They stay that way while editing. */
	let opened = {};
	const keys = (e) => {
		if ((e.metaKey || e.ctrlKey) && e.key === 's' && area?.offsetParent) {
			e.preventDefault();
			save();
		}
	};
	const count = (section, p) => (section.fields[0].type === 'list' ? (p[section.fields[0].key]?.length ?? 0) : '');
</script>

<svelte:window on:keydown={keys} />

<div class="work" bind:this={area}>
	{#if profile}
		<header>
			<div><h1>Profile</h1><p class="dim">Private. Kept in {folder}{#if dirty}<span>Unsaved changes</span>{/if}</p></div>
			<button type="button" class="button main" disabled={!dirty || busy} on:click={save}>{busy ? 'Saving…' : 'Save'}</button>
		</header>
		<div class="form">
			{#if failed}<p class="problem" role="alert">{failed}</p>{/if}
			{#each sections as section, i (section.name)}
				<details class="card" open={opened[section.name] ?? i === 0} on:toggle={(e) => (opened[section.name] = e.currentTarget.open)}>
					<summary><h2>{section.name}</h2><span class="dim">{count(section, profile)}</span></summary>
					<div class="fields">{#each section.fields as field (field.key)}<Field {field} value={profile[field.key]} set={(v) => change(field.key, v)} />{/each}</div>
				</details>
			{/each}
		</div>
	{:else if failed}<p class="problem">{failed}</p>
	{:else}<p class="dim empty">{folder ? `There is no profile.json in ${folder}.` : 'The private folder isn\'t set up on this computer. See "Profile" in dashboard/README.md.'}</p>{/if}
</div>

<style>
	.work { height: 100%; overflow-y: auto; }
	header { position: sticky; top: 0; z-index: 2; display: flex; align-items: center; justify-content: space-between; gap: 0.8rem; padding: 0.9rem 1.6rem; border-bottom: 1px solid var(--line); background: #0b0b0d; }
	h1 { font-size: 1.25rem; }
	header p { font-size: 0.85rem; }
	header span { margin-left: 0.7rem; color: #e8c98a; }
	.form { display: grid; gap: 0.9rem; max-width: 58rem; margin: auto; padding: 1.2rem 1.6rem 5rem; }
	.card { padding: 0; }
	summary { display: flex; align-items: center; gap: 0.7rem; padding: 0.95rem 1.3rem; cursor: pointer; list-style: none; border-radius: inherit; }
	summary::-webkit-details-marker { display: none; }
	summary::after { content: ''; width: 0.45rem; height: 0.45rem; margin: 0 0.2rem 0 auto; border: solid var(--dim); border-width: 0 1.5px 1.5px 0; transform: rotate(45deg) translate(-0.15rem, -0.15rem); transition: transform 0.2s; }
	details[open] > summary::after { transform: rotate(225deg) translate(-0.1rem, -0.1rem); }
	h2 { font-size: 1.02rem; }
	summary span { font-size: 0.85rem; }
	.fields { display: grid; grid-template-columns: 1fr 1fr; gap: 1.1rem; padding: 0.2rem 1.3rem 1.4rem; }
	.empty { padding: 3rem; text-align: center; }
	@media (max-width: 700px) { .fields { grid-template-columns: minmax(0, 1fr); } }
</style>
