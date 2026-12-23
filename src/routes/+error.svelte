<!-- Shown for addresses that don't exist. -->
<script lang="ts">
	import { page } from '$app/stores';
	import StagePage from '$lib/components/StagePage.svelte';

	$: missing = $page.status === 404;
</script>

<svelte:head>
	<title>{missing ? 'Page not found' : 'Something went wrong'} - Sina Karachiani</title>
	<meta name="robots" content="noindex" />
</svelte:head>

<StagePage>
	<h1>{missing ? 'Page not found' : 'Something went wrong'}</h1>
	<p>{missing ? 'It may have moved. The menu above leads everywhere.' : 'Please try again in a moment.'}</p>
	<a class="pill" href="/">Home</a>
</StagePage>

<style>
	p { margin: 1rem 0 2rem; color: var(--dim); }
</style>
