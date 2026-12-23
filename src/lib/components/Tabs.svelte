<!--
	A row of tabs with a fill that glides to the chosen one.

	<Tabs label="View" options={['Full list', 'By category']} bind:value={view} />
	<Tabs label="Recording" options={[{ value: a, label: 'Video' }, { value: b, label: 'Audio' }]} bind:value={current} size="small" color="#b592ff" />

	Tabs are as wide as the longest one while there's room, and then shrink to fit their text.
	Four or more form two columns on phones.
	The parent can set --tabs-width: 100% to fill its width.
-->
<script lang="ts">
	import { onMount, tick } from 'svelte';

	/** Any number of tabs: plain text, or a value with the text to show for it. */
	export let options: (string | { value: any; label: string })[];
	/** The chosen value. Use bind:value. */
	export let value: any;
	/** What the tabs choose, for screen readers. */
	export let label: string;
	export let size: 'medium' | 'small' = 'medium';
	/** Color of the fill. Frosted white when left out. */
	export let color = '';

	$: tabs = options.map((o) => (typeof o === 'string' ? { value: o, label: o } : o));

	let box: HTMLElement;
	let fill = '';
	let ready = false;
	function measure() {
		const chosen = box?.querySelector<HTMLElement>('[aria-pressed="true"]');
		fill = chosen ? `width:${chosen.offsetWidth}px;height:${chosen.offsetHeight}px;transform:translate(${chosen.offsetLeft}px, ${chosen.offsetTop}px)` : 'opacity:0';
	}
	$: (value, tabs, tick().then(measure));
	onMount(() => {
		// Also follows changes in width, such as a turned phone or a font that arrives late.
		const watch = new ResizeObserver(measure);
		for (const b of [box, ...box.querySelectorAll('button')]) watch.observe(b);
		// The fill starts in place, and glides only from then on.
		const timer = setTimeout(() => (ready = true), 100);
		return () => (watch.disconnect(), clearTimeout(timer));
	});
</script>

<div class="tabs {size}" class:ready class:tinted={color} class:many={tabs.length > 3} style={`--count:${tabs.length};${color ? `--color:${color}` : ''}`} role="group" aria-label={label} bind:this={box}>
	<i style={fill} aria-hidden="true"></i>
	{#each tabs as t}<button type="button" aria-pressed={t.value === value} on:click={() => (value = t.value)}>{t.label}</button>{/each}
</div>

<style>
	.tabs { --height: 2.4rem; --space: 1.1rem; --least: 8.3rem; --color: #fff; --amount: 15%; position: relative; display: grid; grid-auto-flow: column; grid-auto-columns: 1fr; width: var(--tabs-width, fit-content); min-width: min(100%, var(--count) * var(--least)); max-width: 100%; padding: 0.3rem; border-radius: 999px; background: rgb(20 20 23 / 0.7); box-shadow: inset 0 0 0 1px #ffffff33; -webkit-backdrop-filter: blur(12px); backdrop-filter: blur(12px); }
	.small { --height: 2.1rem; --space: 0.95rem; --least: 0rem; font-size: 0.95rem; }
	.tinted { --amount: 36%; }
	i { position: absolute; top: 0; left: 0; border-radius: 999px; background: color-mix(in srgb, var(--color) var(--amount), transparent); box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--color) calc(var(--amount) + 3%), transparent); }
	.ready i { transition: transform 0.3s cubic-bezier(0.3, 0.9, 0.3, 1), width 0.3s cubic-bezier(0.3, 0.9, 0.3, 1); }
	button { position: relative; height: var(--height); padding: 0 var(--space); border-radius: 999px; font-weight: 500; color: #cfcdca; white-space: nowrap; cursor: pointer; outline: none; transition: color 0.3s; }
	button:hover, [aria-pressed='true'] { color: #fff; }
	/* Moving with the keyboard shows a soft fill instead of a border. */
	button:focus-visible { background: #ffffff2e; color: #fff; }
	[aria-pressed='true']:focus-visible { background: #fff; color: #0b0b0d; }

	@media (max-width: 800px) {
		.tabs { --least: 0rem; --space: 0.75rem; }
		.medium { --height: 2.35rem; font-size: 0.9rem; }
	}
	@media (max-width: 480px) { .tabs { --space: 0.5rem; font-size: 0.875rem; } }
	@media (max-width: 360px) { .tabs { --space: 0.25rem; font-size: 0.82rem; } }
	/* Too narrow for equal tabs: each takes what its own words need. */
	@media (max-width: 360px) { .small { --space: 0.2rem; grid-auto-columns: auto; font-size: 0.75rem; } }
	/* Four or more don't fit in one row on a phone, so they go two by two. */
	@media (max-width: 560px) { .many { grid-auto-flow: row; grid-template-columns: 1fr 1fr; width: 100%; border-radius: 1.4rem; } }
	@media (prefers-reduced-motion: reduce) { .ready i { transition: none; } }
</style>
