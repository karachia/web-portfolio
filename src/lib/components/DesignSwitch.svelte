<!-- PREVIEW ONLY: switches a piece's page between the new and previous design. -->
<script lang="ts">
	import { page } from '$app/stores';
	$: old = $page.url.pathname.endsWith('/classic');
</script>

<nav aria-label="Design preview">
	<a href={`/music/${$page.params.id}`} aria-current={!old}>New design</a>
	<a href={`/music/${$page.params.id}/classic`} aria-current={old}>Old design</a>
</nav>

<style>
	nav { position: fixed; right: 1rem; bottom: calc(1rem + env(safe-area-inset-bottom)); z-index: 45; display: flex; padding: 0.25rem; border-radius: 999px; background: #1d1d21; box-shadow: 0 0 0 1px #ffffff33, 0 0.5rem 1.5rem #0006; color: #cfcdca; font-size: 0.85rem; }
	a { padding: 0.4rem 0.85rem; border-radius: 999px; }
	a[aria-current='true'] { background: #ffffff2b; color: #fff; }
</style>
