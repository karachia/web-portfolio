<!-- Every recording of a piece, with a picture and a name, to choose what the player beside it shows. -->
<script lang="ts">
	import type { Source } from '$lib/catalog';

	export let options: Source[];
	export let current: Source;
	/** Picture for the audio recordings. */
	export let cover = '';
	export let choose: (option: Source, button: HTMLElement) => void;
</script>

<ul>
	{#each options as o}
		<li>
			<button type="button" aria-pressed={o === current} on:click={(e) => choose(o, e.currentTarget)}>
				<span class="picture">
					{#if o.picture ?? cover}<img src={o.picture ?? cover} alt="" loading="lazy" on:error={(e) => e.currentTarget instanceof HTMLElement && e.currentTarget.remove()} />{/if}
					<svg viewBox="0 0 24 24" aria-hidden="true">{#if o.kind === 'video'}<path class="solid" d="M8.5 5.5v13l10-6.5z" />{:else}<path d="M4 10v4M8 7v10M12 4v16M16 8v8M20 10.5v3" />{/if}</svg>
				</span>
				<span class="text"><b>{o.name}</b><span>{o.kind === 'video' ? 'Video' : 'Audio'}{#if o.site}<i>·</i>{o.site}{/if}</span></span>
			</button>
		</li>
	{/each}
</ul>

<style>
	ul { display: grid; align-content: start; gap: 0.5rem; }
	button { display: flex; align-items: center; gap: 1rem; width: 100%; padding: 0.5rem; border-radius: 0.65rem; text-align: left; cursor: pointer; transition: background 0.2s; }
	button:hover { background: #ffffff12; }
	[aria-pressed='true'], [aria-pressed='true']:hover { background: linear-gradient(100deg, color-mix(in srgb, var(--light) 30%, #17171a), color-mix(in srgb, var(--light) 9%, #17171a)); box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--light) 45%, transparent); }
	.picture { position: relative; flex: none; display: grid; place-items: center; width: 6.5rem; aspect-ratio: 16 / 9; border-radius: 0.4rem; overflow: hidden; background: #232327; }
	img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; object-position: 50% 22%; }
	svg { position: relative; width: 2rem; padding: 0.4rem; border-radius: 50%; background: rgb(11 11 13 / 0.72); fill: none; stroke: #fff; stroke-width: 2; stroke-linecap: round; }
	.solid { fill: #fff; stroke: none; }
	.text { min-width: 0; display: grid; line-height: 1.4; }
	b { font-size: 1.05rem; font-weight: 400; }
	[aria-pressed='true'] b { font-weight: 500; }
	.text > span { font-size: 0.9rem; color: #b9b7bb; }
	i { margin: 0 0.4em; font-style: normal; }
</style>
