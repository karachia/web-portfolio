<!-- The pieces on the left, newest first, with a search. -->
<script>
	import { lights, matches, searchText, written, years } from '$lib/catalog';

	export let music;
	export let selected;
	export let choose;
	/** Extra words for a piece, such as "Flip book". */
	export let badge = () => '';
	/** Changes when pictures do, so that they load again. */
	export let fresh = 0;

	let query = '';
	$: sorted = [...music].sort((a, b) => (b.date ?? '').localeCompare(a.date ?? ''));
	$: shown = query.trim() ? sorted.filter((p) => matches(searchText(p), query)) : sorted;
</script>

<aside>
	<div class="top">
		<input type="search" placeholder="Search {music.length} pieces" aria-label="Search pieces" bind:value={query} />
		<slot />
	</div>
	<ul>
		{#each shown as p (p.id)}
			<li>
				<button type="button" aria-current={p.id === selected} on:click={() => choose(p.id)}>
					{#if p.image}<img src="/images/music/{p.image}-240.webp?{fresh}" alt="" loading="lazy" />{:else}<i style="--light:{lights[p.category] ?? '#888'}"></i>{/if}
					<span><b>{p.title}</b><small>{written(p)} · {years(p)}</small>{#if badge(p)}<small class="badge">{badge(p)}</small>{/if}</span>
				</button>
			</li>
		{:else}<li class="hint none">No pieces found.</li>{/each}
	</ul>
</aside>

<style>
	aside { display: flex; flex-direction: column; min-height: 0; border-right: 1px solid var(--line); background: #0f0f11; }
	.top { display: grid; gap: 0.6rem; padding: 0.9rem; }
	ul { flex: 1; min-height: 0; overflow-y: auto; padding: 0 0.5rem 1rem; list-style: none; }
	button { display: flex; align-items: center; gap: 0.7rem; width: 100%; padding: 0.45rem 0.5rem; border-radius: 0.6rem; text-align: left; }
	button:hover { background: #ffffff0d; }
	button[aria-current='true'] { background: #ffffff1f; }
	button:focus-visible { outline-offset: -2px; }
	img, i { flex: none; width: 2.5rem; height: 2.5rem; border-radius: 0.35rem; object-fit: cover; }
	i { background: linear-gradient(140deg, color-mix(in srgb, var(--light) 45%, #17171a), #17171a); }
	span { min-width: 0; line-height: 1.35; }
	b { display: block; font-weight: 500; font-size: 0.9rem; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
	small { display: block; font-size: 0.78rem; color: var(--dim); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
	.badge { color: #e2e0dc; }
	.none { padding: 0.5rem; }
</style>
