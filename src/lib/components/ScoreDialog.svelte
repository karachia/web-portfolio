<script lang="ts">
	import StageDialog from '$lib/components/StageDialog.svelte';
	import { cost, scoreLink } from '$lib/catalog';

	export let piece: any;
	export let title: string;
	export let written = '';
	export let light = '#f4f3f1';

	const options = piece.score.scoreOptions;
	// With one preview, the link on the page is enough. With several, each option shows its own.
	const previews = options.filter((s: any) => s.preview).length > 1;
</script>

<StageDialog {light} label={`${title}, scores`} on:close>
	<div class="body">
		<h2>{title}</h2>
		{#if written}<p class="written">{written}</p>{/if}
		<ul>
			{#each options as s}
				<li>
					<span class="name">{s.name}{#if s.price !== undefined}<b>{cost(s.price)}</b>{:else if !s.productId}<b>Upon request</b>{/if}</span>
					{#if previews && s.preview}<a class="quiet" href={s.preview} target="_blank" rel="noopener">Preview</a>{/if}
					{#if s.productId}
						<a class="buy" href={scoreLink(piece, s)} target="_blank" rel="noopener">{s.price === 0 ? 'Download' : 'Buy'}</a>
					{:else}
						<a class="buy ask" href={scoreLink(piece, s)}>Request</a>
					{/if}
				</li>
			{/each}
		</ul>
		<p class="small">Scores are PDF downloads, not printed copies.<br />Checkout opens in a new tab on Payhip.</p>
	</div>
</StageDialog>

<style>
	.body { padding: 1rem 1.25rem 1.4rem; }
	h2 { padding-right: 2.5rem; font-size: clamp(1.5rem, 3vw, 1.9rem); font-weight: 300; letter-spacing: -0.02em; line-height: 1.25; }
	.written { font-style: italic; }
	.written, .small { color: #a5a3a8; }
	ul { display: grid; gap: 0.5rem; margin: 1.25rem 0 1.1rem; }
	li { display: flex; align-items: center; gap: 1rem; min-height: 4.25rem; padding: 0.6rem 0.75rem 0.6rem 1.1rem; border-radius: 0.6rem; background: #ffffff0d; }
	.name { flex: 1; min-width: 0; line-height: 1.4; }
	.name b { display: block; font-weight: 500; }
	.quiet { padding: 0.6rem 0; text-decoration: underline; text-decoration-color: #ffffff4d; text-underline-offset: 0.3em; }
	.buy { display: grid; place-items: center; min-width: 7.25rem; min-height: 2.75rem; padding: 0 1.2rem; border-radius: 999px; background: var(--fill); box-shadow: var(--edge); color: #fff; font-weight: 500; transition: background-position 0.6s ease-out; }
	.ask { background: none; box-shadow: inset 0 0 0 1px #ffffff4d; }
	a { outline: none; }
	.buy:focus-visible { background: #fff; color: #0b0b0d; }
	.quiet:focus-visible, .quiet:hover { text-decoration-color: var(--light); }
	.small { font-size: 0.9rem; line-height: 1.5; }
</style>
