<!-- PREVIEW ONLY: switches a page between the new and previous design. -->
<script lang="ts">
	import { page } from '$app/stores';
	/** Whether the page has an old version to compare with. */
	export let compare = true;
	/** Sits below the menu instead of at the bottom, where the home page has its player. */
	export let high = false;
	$: path = $page.url.pathname.replace(/\/$/, '');
	$: old = path.endsWith('/classic');
	$: current = path.replace(/\/classic$/, '');
</script>

<nav aria-label="Design preview" class:high>
	<slot />
	{#if compare}
		<a href={current} aria-current={!old}>New design</a>
		<a href={`${current}/classic`} aria-current={old}>Old design</a>
	{/if}
</nav>

<style>
	nav { position: fixed; right: 1rem; bottom: calc(1rem + env(safe-area-inset-bottom)); z-index: 45; display: flex; flex-wrap: wrap; justify-content: center; max-width: calc(100vw - 2rem); padding: 0.25rem; border-radius: 1.3rem; white-space: nowrap; background: #1d1d21; box-shadow: 0 0 0 1px #ffffff33, 0 0.5rem 1.5rem #0006; color: #cfcdca; font-size: 0.85rem; }
	nav :global(button) { margin-right: 0.35rem; padding: 0.4rem 0.85rem; border-right: 1px solid #ffffff33; cursor: pointer; }
	.high { top: 5.5rem; bottom: auto; }
	nav :global(button:last-child) { margin-right: 0; border-right: 0; }
	nav :global(button:hover) { color: #fff; }
	a { padding: 0.4rem 0.85rem; border-radius: 999px; }
	a[aria-current='true'] { background: #ffffff2b; color: #fff; }
</style>
