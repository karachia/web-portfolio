<!-- One picture: choose, drop, rename, reuse or remove. A new one is only stored when the piece is saved. -->
<script>
	import { getContext } from 'svelte';
	import { pictureName } from './tools.js';

	export let value = '';
	export let set;
	export let section;
	export let label;
	export let small = false;

	const { waiting, images, fresh } = getContext('pictures');
	let input;
	let over = false;
	let problem = '';

	$: key = `${section}/${value}`;
	$: file = $waiting[key];
	$: exists = $images[section].includes(value);
	$: source = file?.url ?? (value && exists ? `/images/${section}/${value}-${section === 'music' ? 240 : 600}.webp?${$fresh}` : '');
	const ending = (name) => (small && name && !name.endsWith('-small') ? `${name}-small` : name);

	function take(chosen) {
		if (!chosen) return;
		problem = '';
		if (!/\.(jpe?g|png|webp|tiff?|avif)$/i.test(chosen.name)) return (problem = 'Use a jpg, png, webp, tiff or avif picture.');
		drop();
		const name = ending(pictureName(chosen.name)) || 'picture';
		$waiting = { ...$waiting, [`${section}/${name}`]: { file: chosen, section, name, url: URL.createObjectURL(chosen) } };
		set(name);
	}
	function drop() {
		if (!file) return;
		const { [key]: gone, ...rest } = $waiting;
		$waiting = rest;
	}
	function rename(text) {
		const name = ending(pictureName(`${text}.x`));
		if (!name || name === value) return;
		const moved = { ...file, name };
		drop();
		$waiting = { ...$waiting, [`${section}/${name}`]: moved };
		set(name);
	}
</script>

<!-- svelte-ignore a11y_no_static_element_interactions -->
<div class="picture" class:over on:dragover|preventDefault={() => (over = true)} on:dragleave={() => (over = false)} on:drop|preventDefault={(e) => ((over = false), take(e.dataTransfer.files[0]))}>
	<button type="button" class="frame" class:square={section === 'music'} aria-label="Choose a picture: {label}" on:click={() => input.click()}>
		{#if source}<img src={source} alt="" />{:else}<span class="hint">{value ? 'Missing' : 'Drop a picture'}</span>{/if}
	</button>
	<div class="side">
		<div class="row">
			<button type="button" class="button" on:click={() => input.click()}>{value ? 'Replace…' : 'Choose…'}</button>
			{#if value}<button type="button" class="text" on:click={() => (drop(), set(undefined))}>Remove</button>{/if}
		</div>
		{#if file}
			<label class="hint">Name <input value={value} on:change={(e) => rename(e.target.value)} /></label>
			{#if exists}<p class="hint warn">There is already a picture with this name, and this one will replace it everywhere. Change the name to keep both.</p>{:else}<p class="hint">Stored when you save.</p>{/if}
		{:else}
			<select aria-label="Pictures already on the site: {label}" value={value ?? ''} on:change={(e) => set(e.target.value || undefined)}>
				<option value="">{value ? 'None' : 'Or one already on the site'}</option>
				{#if value && !exists}<option value={value}>{value}</option>{/if}
				{#each $images[section].filter((n) => section !== 'music' || n.endsWith('-small') === small) as name}<option value={name}>{name}</option>{/each}
			</select>
		{/if}
		{#if problem}<p class="hint warn">{problem}</p>{/if}
	</div>
	<input type="file" hidden accept=".jpg,.jpeg,.png,.webp,.tif,.tiff,.avif" bind:this={input} on:change={(e) => (take(e.target.files[0]), (e.target.value = ''))} />
</div>

<style>
	.picture { display: flex; gap: 1rem; padding: 0.7rem; border: 1px dashed transparent; border-radius: 0.7rem; background: #ffffff08; }
	.over { border-color: #ffffff90; background: #ffffff14; }
	.frame { flex: none; display: grid; place-items: center; width: 8rem; height: 8rem; overflow: hidden; border-radius: 0.5rem; background: var(--field); }
	.frame img { width: 100%; height: 100%; object-fit: contain; }
	.square img { object-fit: cover; }
	.side { flex: 1; min-width: 0; display: grid; align-content: start; gap: 0.6rem; }
	label { display: grid; gap: 0.2rem; }
	label input { font-size: 0.95rem; color: #f4f3f1; }
	.warn { color: #ffb4b4; }
</style>
