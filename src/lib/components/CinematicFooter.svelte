<script lang="ts">
	import Icon from 'svelte-awesome';
	import linkedin from 'svelte-awesome/icons/linkedin';
	import instagram from 'svelte-awesome/icons/instagram';
	import soundcloud from 'svelte-awesome/icons/soundcloud';
	import youtube from 'svelte-awesome/icons/youtube';

	const social = [
		{ name: 'YouTube', icon: youtube, scale: 1.2, href: 'https://www.youtube.com/@SinaKarachianiMusic/' },
		{ name: 'LinkedIn', icon: linkedin, scale: 1.2, href: 'https://www.linkedin.com/in/sina-karachiani-5b9b8593/' },
		{ name: 'Instagram', icon: instagram, scale: 1.2, href: 'https://www.instagram.com/sina.karachiani.music/' },
		{ name: 'SoundCloud', icon: soundcloud, scale: 1.4, href: 'https://soundcloud.com/sinakarachiani/' }
	];
</script>

<!-- The menu bar's frosted glass, laid over the end of the page. Safari paints the space around its own bar in the page's color and
     lets nothing else in, so the glass ends in that color: on an iPhone, no edge shows. Its height, --footer, is in app.css. -->
<footer>
	<a class="contact-link" href="/#contact">Contact</a>
	<div class="copy">
		<p>© {new Date().getFullYear()} Sina Karachiani. All rights reserved.</p>
		<p>Made with ❤️ by myself in San Francisco, CA</p>
	</div>
	<ul>
		{#each social as s}
			<li><a href={s.href} target="_blank" aria-label={s.name}><Icon data={s.icon} scale={s.scale} /></a></li>
		{/each}
	</ul>
</footer>

<style>
	footer { position: relative; display: grid; grid-template-columns: 1fr auto 1fr; align-items: center; gap: 0 1.5rem; height: var(--footer); margin-top: calc(-1 * var(--footer)); padding: 0 var(--gutter) env(safe-area-inset-bottom); color: #f4f3f1; background: linear-gradient(rgb(11 11 13 / 0.62), rgb(11 11 13 / 0.94) 70%, #0b0b0d); -webkit-backdrop-filter: blur(14px); backdrop-filter: blur(14px); border-top: 1px solid #ffffff1f; }
	a:focus-visible { outline: 2px solid #fff; outline-offset: 3px; }
	.contact-link { position: relative; justify-self: start; padding: 0.6rem 0; }
	.contact-link::after { content: ''; position: absolute; left: 0; right: 0; bottom: 0.4rem; height: 1px; background: currentColor; transform: scaleX(0); transform-origin: left; transition: transform 0.3s ease-out; }
	.contact-link:hover::after, .contact-link:focus-visible::after { transform: scaleX(1); }
	.copy { font-size: 0.875rem; line-height: 1.6; text-align: center; color: #dddbd8; }
	ul { display: flex; justify-self: end; margin-right: -0.75rem; }
	li a { display: grid; place-items: center; width: 2.75rem; height: 2.75rem; color: #dddbd8; transition: color 0.2s; }
	li a:hover { color: #fff; }

	@media (max-width: 800px) {
		footer { grid-template-columns: 1fr; justify-items: center; align-content: center; gap: 0.15rem; }
		.copy { order: -1; }
		.contact-link, ul { justify-self: center; margin: 0; }
	}
	@media (prefers-reduced-motion: reduce) { .contact-link::after { transition: none; } }
</style>
