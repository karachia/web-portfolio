<script lang="ts">
	import { onMount } from 'svelte';
	import { picture, pictures } from '$lib/images';

	/** Photos shown whole, in rows with even edges. On wide screens, two landscape photos in a row are stacked. */
	/** Names of pictures in the "articles" section. */
	export let images: string[];

	type Photo = { name: string; ratio: number };
	let photos: Photo[] | undefined;
	let wall: HTMLElement;
	let width = 0;

	onMount(() => {
		// Their shapes are needed before arranging them, so they load a little before coming into view.
		const near = new IntersectionObserver(
			async ([entry]) => {
				if (!entry.isIntersecting) return;
				near.disconnect();
				const found = await Promise.all(
					images.map(async (name) => {
						const img = new Image();
						img.src = picture('articles', name, 600);
						await img.decode().catch(() => {});
						return { name, ratio: img.naturalWidth / img.naturalHeight };
					})
				);
				photos = found.filter((p) => p.ratio); // leaves out any that failed to load
			},
			{ rootMargin: '900px' }
		);
		near.observe(wall);
		return () => near.disconnect();
	});

	const sum = (numbers: number[]) => numbers.reduce((a, b) => a + b, 0);
	// Width divided by height. A stack is as wide as one photo and as tall as both.
	const shape = (column: Photo[]) => 1 / sum(column.map((p) => 1 / p.ratio));

	function arrange(all: Photo[], wide: boolean) {
		const columns: Photo[][] = [];
		for (const p of all) {
			const last = columns[columns.length - 1];
			if (wide && all.length > 2 && p.ratio > 1.1 && last?.length === 1 && last[0].ratio > 1.1) last.push(p);
			else columns.push([p]);
		}
		const rows: Photo[][][] = [];
		for (const c of columns) {
			const last = rows[rows.length - 1];
			if (last && sum(last.map(shape)) < (wide ? 2 : 1.5)) last.push(c);
			else rows.push([c]);
		}
		return rows;
	}
	$: wide = width > 640;
	$: rows = photos ? arrange(photos, wide) : [];
</script>

<div class="wall" bind:this={wall} bind:clientWidth={width} class:waiting={!photos}>
	{#each rows as row}
		{@const total = sum(row.map(shape))}
		<!-- Growth is times 100 because values adding up to less than 1 wouldn't fill the space. -->
		<!-- A row with little in it stays narrower instead of growing very tall. -->
		<div class="photos" style={`aspect-ratio:${total};max-width:${total * 41}rem`}>
			{#each row as column}
				<div style={`flex-grow:${100 * shape(column)}`}>{#each column as p}<img src={picture('articles', p.name, 600)} srcset={pictures('articles', p.name, [600, 1200, 2400])} sizes={`${Math.ceil((Math.min(width, total * 656) * shape(column)) / total)}px`} alt="" style={`flex-grow:${100 / p.ratio}`} />{/each}</div>
			{/each}
		</div>
	{/each}
</div>

<style>
	.wall { --gap: 0.75rem; display: grid; gap: var(--gap); margin-top: 1.75rem; }
	.waiting { aspect-ratio: 2.25; }
	.photos { display: flex; gap: var(--gap); width: 100%; animation: appear 0.5s ease-out; }
	.photos > div { display: flex; flex-direction: column; flex-basis: 0; gap: var(--gap); min-width: 0; min-height: 0; }
	img { flex-basis: 0; width: 100%; min-height: 0; object-fit: cover; border-radius: 0.375rem; }
	@keyframes appear { from { opacity: 0; } }
	@media (max-width: 640px) { .wall { --gap: 0.5rem; } .waiting { aspect-ratio: 0.9; } }
	@media (prefers-reduced-motion: reduce) { .photos { animation: none; } }
</style>
