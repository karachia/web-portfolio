<!-- One field of the form, of any type listed in fields.js. "set" gets the new value, or undefined for nothing. -->
<script>
	import { getContext } from 'svelte';
	import { written, years } from '$lib/catalog';
	import Picture from './Picture.svelte';
	import RichText from './RichText.svelte';
	import { embedLink, isObject, readTime, showTime } from './tools.js';

	export let field;
	export let value;
	export let set;
	/** Fills in the neighbours of a pasted player. */
	export let more = undefined;

	const { music, live, problems, own } = getContext('form');
	const name = `f${Math.random().toString(36).slice(2)}`;
	$: type = field.type ?? 'text';
	$: group = isObject(value) ? value : {};
	$: list = Array.isArray(value) ? value : [];
	$: problem = field.required && $problems[field.key];

	function part(key, next) {
		const result = { ...group };
		if (next === undefined) delete result[key];
		else result[key] = next;
		set(Object.keys(result).length ? result : undefined);
	}
	function neighbours(site, text, url) {
		if (site === 'spotify' && !group.spotify && url.includes('/embed/')) set({ ...group, preview: url, spotify: url.replace('/embed/', '/').replace(/\?.*/, '') });
		if (site === 'soundcloud' && /<iframe/i.test(text)) {
			const link = [...text.matchAll(/href=["'](https:\/\/soundcloud\.com\/[^"'?]+)/g)].map((m) => m[1]).pop();
			set({ ...group, url, height: /playlists/.test(url) ? 340 : 180, ...(link && { link }) });
		}
	}
	const item = (i, next) => set(list.map((x, k) => (k === i ? (next ?? (isObject(x) ? {} : '')) : x)));
	const remove = (i) => set(list.length > 1 ? list.filter((_, k) => k !== i) : undefined);
	function move(i, by) {
		const next = [...list];
		next.splice(i + by, 0, ...next.splice(i, 1));
		set(next);
		if (opened === i) opened = i + by;
	}
	let opened = -1;
	function add() {
		opened = list.length;
		set([...list, {}]);
	}

	let wrong = '';
	function time(event, done) {
		const text = event.target.value.trim();
		const n = readTime(text);
		wrong = text && isNaN(n) ? 'Write it as minutes and seconds, such as 8:30.' : '';
		if (!wrong) done(text ? n : undefined);
	}
	let range;
	$: range ??= group.min !== undefined || group.max !== undefined;

	const splitTags = (text) => { const tags = text.split(',').map((t) => t.trim()).filter(Boolean); return tags.length ? tags : undefined; };
	$: pickable = [...$music].filter((p) => p.id !== $own && !list.includes(p.id)).sort((a, b) => a.title.localeCompare(b.title));
	const pieceName = (p) => `${p.title}, ${written(p)} (${years(p)})`;
	$: subcategories = [...new Set($music.map((p) => p.subcategory).filter(Boolean))].sort();
</script>

{#if type === 'group'}
	{#each field.fields as f (f.key)}<svelte:self field={f} value={group[f.key]} set={(v) => part(f.key, v)} more={f.type === 'embed' ? (text, url) => neighbours(f.site, text, url) : undefined} />{/each}
{:else if type === 'list'}
	<div class="full list">
		{#each list as x, i}
			<details open={opened === i} on:toggle={(e) => { if (e.target === e.currentTarget) { if (e.target.open) opened = i; else if (opened === i) opened = -1; } }}>
				<summary><b>{field.title(x) || `New ${field.one}`}</b>
					<button type="button" class="tool" title="Move up" aria-label="Move up" disabled={i === 0} on:click|preventDefault={() => move(i, -1)}>↑</button>
					<button type="button" class="tool" title="Move down" aria-label="Move down" disabled={i === list.length - 1} on:click|preventDefault={() => move(i, 1)}>↓</button>
					<button type="button" class="text" on:click|preventDefault={() => remove(i)}>Remove</button>
				</summary>
				<div class="grid">
					{#each field.fields as f (f.key)}
						<svelte:self field={f} value={x[f.key]} set={(v) => { const next = { ...list[i] }; if (v === undefined) delete next[f.key]; else next[f.key] = v; item(i, next); }} />
					{/each}
				</div>
			</details>
		{/each}
		<button type="button" class="button" on:click={add}>Add {'aeiou'.includes(field.one[0]) ? 'an' : 'a'} {field.one}</button>
	</div>
{:else if type === 'flipbook'}
	<div class="full care row">
		{#if value}<span>The flip book is on, with {value} pages.</span><button type="button" class="text" on:click={() => set(undefined)}>Turn it off</button>
		{:else}<span class="dim">No flip book. Make one in the Flip book tab.</span>{/if}
	</div>
{:else if type === 'yes' || type === 'off'}
	<label class="check" class:full={!field.half}>
		<input type="checkbox" checked={type === 'yes' ? !!value : value === false} on:change={(e) => set(e.target.checked ? type === 'yes' : undefined)} />
		<span>{field.label}{#if field.hint}<small class="hint">{field.hint}</small>{/if}</span>
	</label>
{:else}
	<div class="field" class:full={!field.half} class:problem-field={problem || wrong} data-key={field.key}>
		{#if !field.bare}<label for={name}>{field.label}{#if field.required}<em aria-label="required">*</em>{/if}</label>{/if}
		{#if type === 'text'}
			<input id={name} value={value ?? ''} on:input={(e) => set(e.target.value || undefined)} on:change={(e) => set(e.target.value.trim() || undefined)} />
		{:else if type === 'area'}
			<textarea id={name} value={value ?? ''} on:input={(e) => set(e.target.value || undefined)}></textarea>
		{:else if type === 'rich'}
			<RichText {value} {set} label={field.label} inline={field.inline} heading={field.heading} />
		{:else if type === 'id'}
			<div class="address"><span class="dim">/music/</span><input id={name} value={value ?? ''} disabled={$live} spellcheck="false" autocapitalize="off" on:input={(e) => set(e.target.value.replace(/[^\w-]/g, '') || undefined)} /></div>
			<p class="hint">{$live ? 'Locked, because this piece is already on the website and links to it would break.' : 'Letters, numbers and dashes. It can be changed until the piece is published.'}</p>
		{:else if type === 'select'}
			<select id={name} value={value ?? ''} on:change={(e) => set(e.target.value || undefined)}>
				<option value="">Choose…</option>
				{#each field.options as o}<option value={o}>{o}</option>{/each}
			</select>
		{:else if type === 'suggest'}
			<input id={name} list="{name}-list" value={value ?? ''} on:input={(e) => set(e.target.value || undefined)} />
			<datalist id="{name}-list">{#each subcategories as s}<option value={s}></option>{/each}</datalist>
		{:else if type === 'date'}
			<input id={name} type="date" value={value ?? ''} on:change={(e) => set(e.target.value || undefined)} />
		{:else if type === 'number'}
			<input id={name} type="number" min="0" step="any" value={value ?? ''} on:input={(e) => set(e.target.value === '' ? undefined : +e.target.value)} />
		{:else if type === 'time'}
			<input id={name} value={showTime(value)} placeholder="8:30" on:change={(e) => time(e, set)} />
		{:else if type === 'length'}
			<div class="row lengths">
				{#if range}
					<input id={name} aria-label="Shortest" value={showTime(group.min)} placeholder="8:00" on:change={(e) => time(e, (n) => part('min', n))} /> to
					<input aria-label="Longest" value={showTime(group.max)} placeholder="10:00" on:change={(e) => time(e, (n) => part('max', n))} />
				{:else}
					<input id={name} value={showTime(group.default)} placeholder="8:30" on:change={(e) => time(e, (n) => part('default', n))} />
				{/if}
				<button type="button" class="text" on:click={() => { const n = group.default ?? group.min; range = !range; set(n === undefined ? undefined : range ? { min: n } : { default: n }); }}>{range ? 'Use one length' : 'Use a range'}</button>
			</div>
			<p class="hint">Minutes and seconds.</p>
		{:else if type === 'tags'}
			<input id={name} value={list.join(', ')} on:change={(e) => set(splitTags(e.target.value))} />
		{:else if type === 'embed'}
			<input id={name} value={value ?? ''} on:input={(e) => { const text = e.target.value; const url = embedLink(text, field.site); set(url || undefined); if (url !== text) e.target.value = url; if (more) more(text, url); }} />
		{:else if type === 'image'}
			<Picture {value} {set} section={field.section} label={field.label} small={field.small} />
		{:else if type === 'images'}
			<div class="photos">
				{#each list as x, i}<Picture value={x} set={(v) => (v === undefined ? remove(i) : item(i, v))} section={field.section} label="Photo {i + 1}" />{/each}
				<Picture value="" set={(v) => v && set([...list, v])} section={field.section} label="New photo" />
			</div>
		{:else if type === 'pieces'}
			{#if list.length}
				<ul class="pieces">{#each list as id, i}{@const p = $music.find((x) => x.id === id)}<li><span>{p ? pieceName(p) : id}</span><button type="button" class="text" on:click={() => remove(i)}>Remove</button></li>{/each}</ul>
			{/if}
			<select aria-label={`Add to ${field.label.toLowerCase()}`} value="" on:change={(e) => { if (e.target.value) set([...list, e.target.value]); e.target.value = ''; }}>
				<option value="">Add a piece…</option>
				{#each pickable as p}<option value={p.id}>{pieceName(p)}</option>{/each}
			</select>
		{/if}
		{#if wrong}<p class="hint bad">{wrong}</p>{:else if problem}<p class="hint bad">{problem}</p>{/if}
		{#if field.hint}<p class="hint">{field.hint}</p>{/if}
	</div>
{/if}

<style>
	.field { display: grid; align-content: start; gap: 0.35rem; min-width: 0; }
	.full { grid-column: 1 / -1; }
	label { font-size: 0.88rem; font-weight: 500; }
	em { margin-left: 0.2rem; font-style: normal; color: var(--red); }
	.problem-field :global(input), .problem-field :global(select) { border-color: var(--red); }
	.bad { color: var(--red); }
	.check { display: flex; gap: 0.6rem; align-items: start; font-weight: 400; font-size: 0.92rem; }
	.check:not(.full) { align-self: center; padding-top: 1rem; }
	.check input { margin-top: 0.18rem; }
	.check small { display: block; }
	.address { display: flex; align-items: center; gap: 0.4rem; }
	.address input:disabled { opacity: 0.6; }
	.lengths input { width: 6rem; }
	.list { display: grid; gap: 0.6rem; justify-items: start; }
	details { width: 100%; border: 1px solid var(--line); border-radius: 0.7rem; background: #ffffff06; }
	summary { display: flex; align-items: center; gap: 0.6rem; padding: 0.6rem 0.9rem; cursor: pointer; list-style: none; }
	summary::-webkit-details-marker { display: none; }
	summary b { flex: 1; min-width: 0; font-weight: 500; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
	.tool { width: 1.7rem; height: 1.7rem; border-radius: 0.4rem; color: var(--dim); }
	.tool:hover:not(:disabled) { background: #ffffff14; color: #fff; }
	.grid { display: grid; grid-template-columns: 1fr 1fr; gap: 1rem; padding: 0.4rem 0.9rem 1.1rem; }
	.photos { display: grid; grid-template-columns: repeat(auto-fill, minmax(19rem, 1fr)); gap: 0.7rem; }
	.pieces { display: grid; gap: 0.3rem; list-style: none; }
	.pieces li { display: flex; gap: 1rem; justify-content: space-between; padding: 0.45rem 0.8rem; border-radius: 0.5rem; background: var(--field); }
	@media (max-width: 1000px) { .grid { grid-template-columns: minmax(0, 1fr); } }
</style>
