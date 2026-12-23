<!-- The frame of a dark page: stage lights from above, headings in two colors, and the glass footer. -->
<script lang="ts">
	import CinematicFooter from '$lib/components/CinematicFooter.svelte';
	import DesignSwitch from '$lib/components/DesignSwitch.svelte';

	/** Colors of the lights, from left to right. The first one also tints buttons. */
	export let beams: string[] = ['#b592ff'];
	/** The two colors headings run between. */
	export let accent: [string, string] = ['#f1cf80', '#ea9c5e'];
</script>

<div class="stage-page" style={`--light:${beams[0]};--accent:${accent[0]};--accent-2:${accent[1]}`}>
	<div class="beams" aria-hidden="true">
		{#each beams as color, i}<i style={`--beam:${color};--x:${((i + 0.5) / beams.length) * 100}%;--turn:${(i - (beams.length - 1) / 2) * -16}deg;--i:${i}`}><b></b></i>{/each}
	</div>
	<slot />
</div>
<div class="foot"><CinematicFooter /></div>
<DesignSwitch />

<style>
	.stage-page, .foot { --gutter: clamp(1.25rem, 4.5vw, 4.5rem); --footer: calc(5.5rem + env(safe-area-inset-bottom)); --dim: #a5a3a8; --line: #ffffff1f; position: relative; z-index: 2; background: #0b0b0d; color: #f4f3f1; font-weight: 300; }
	.stage-page { overflow-x: clip; min-height: 100svh; margin-top: -5rem; padding: clamp(7rem, 11vw, 9.5rem) max(var(--gutter), (100% - 82rem) / 2) calc(var(--footer) + clamp(4rem, 8vw, 7rem)); }
	.stage-page > :global(*) { position: relative; }
	:global(:where(.stage-page) h1) { font-size: clamp(2.6rem, 6vw, 5rem); font-weight: 200; line-height: 1.05; letter-spacing: -0.03em; text-wrap: balance; }
	/* The padding keeps tails like "g" from being cut. */
	:global(:where(.stage-page) h2) { width: fit-content; padding-bottom: 0.12em; font-size: clamp(1.5rem, 2.6vw, 2rem); font-weight: 300; line-height: 1.2; letter-spacing: -0.02em; background: linear-gradient(95deg, var(--accent), var(--accent-2)); -webkit-background-clip: text; background-clip: text; color: transparent; }
	:global(:where(.stage-page) a:focus-visible), :global(:where(.stage-page) button:focus-visible) { outline: 2px solid #fff; outline-offset: 3px; }
	:global(:where(.stage-page) .pill) { display: inline-flex; align-items: center; justify-content: center; min-height: 2.75rem; padding: 0 1.4rem; border-radius: 999px; background: var(--fill); box-shadow: var(--edge), 0 0.5rem 1.5rem #0006; color: #fff; font-weight: 500; white-space: nowrap; cursor: pointer; transition: background-position 0.6s ease-out; }
	:global(:where(.stage-page) .quiet) { padding: 0.6rem 0; text-decoration: underline; text-decoration-color: #ffffff4d; text-underline-offset: 0.3em; cursor: pointer; transition: text-decoration-color 0.2s; }
	:global(:where(.stage-page) .quiet:hover) { text-decoration-color: var(--light); }

	.stage-page > .beams { position: absolute; inset: 0 0 auto; height: 60rem; overflow: hidden; pointer-events: none; -webkit-mask-image: linear-gradient(#000 50%, transparent); mask-image: linear-gradient(#000 50%, transparent); }
	.beams i { position: absolute; top: -7rem; left: var(--x); width: 52rem; height: 56rem; margin-left: -26rem; filter: blur(52px); opacity: 0.46; transform-origin: 50% 0; transform: rotate(var(--turn)); animation: arrive 1.4s ease-out; }
	.beams b { position: absolute; inset: 0; background: linear-gradient(var(--beam), color-mix(in srgb, var(--beam) 38%, transparent) 42%, transparent 90%); clip-path: polygon(44% 0, 56% 0, 98% 100%, 2% 100%); transform-origin: 50% 0; animation: sway 15s calc(var(--i) * -4.3s) ease-in-out infinite alternate; }
	@keyframes arrive { from { opacity: 0; } }
	@keyframes sway { from { transform: rotate(-2.5deg); } to { transform: rotate(2.5deg); } }

	@media (max-width: 800px) {
		.stage-page, .foot { --footer: calc(8.5rem + env(safe-area-inset-bottom)); }
		.beams i { width: 28rem; margin-left: -14rem; height: 40rem; filter: blur(34px); }
	}
	@media (prefers-reduced-motion: reduce) { .beams i, .beams b { animation: none; } }
</style>
