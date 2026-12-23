<!-- Small arrowhead after a link's text; it slides forward when the link is hovered or focused. -->
<svg viewBox="0 0 8 12" aria-hidden="true"><path d="M1.5 1.5 6 6l-4.5 4.5" /></svg>

<style>
	svg { display: inline-block; width: 0.45em; height: 0.7em; margin-left: 0.5em; vertical-align: -0.02em; fill: none; stroke: currentColor; stroke-width: 1.5; stroke-linecap: round; stroke-linejoin: round; transition: transform 0.2s ease-out; }
	:global(a:hover) > svg, :global(a:focus-visible) > svg { transform: translateX(0.25em); }
	@media (prefers-reduced-motion: reduce) { svg { transition: none; } }
</style>
