<script lang="ts">
	import { onMount } from 'svelte';
	import Chevron from '$lib/components/Chevron.svelte';
	import StagePage from '$lib/components/StagePage.svelte';
	import Tabs from '$lib/components/Tabs.svelte';
	import { bios } from '$lib/bios';
	import { loadMusic, splitTitle } from '$lib/homeData';

	/** "Along the way", from static/data/about.json. */
	let milestones: any[] = [];
	onMount(async () => {
		try {
			const [about, music] = await Promise.all([fetch('/data/about.json', { cache: 'no-cache' }).then((r) => r.json()), loadMusic()]);
			milestones = about.milestones.flatMap((m: any) => {
				const piece = music.find((p) => p.id === m.piece);
				return piece ? [{ ...m, id: piece.id, piece: splitTitle(piece.title).latin }] : [];
			});
		} catch {
			// The section stays away without its list.
		}
	});

	let bio = bios[2];
	let bioBox: HTMLElement;
	let copied = '';
	let timer: ReturnType<typeof setTimeout>;
	/** With the italics for documents and email, and as plain text for everything else. */
	async function copy() {
		const html = bio.paragraphs.map((p) => `<p>${p}</p>`).join('');
		const text = bio.paragraphs.join('\n\n').replace(/<[^>]+>/g, '');
		try {
			await navigator.clipboard.write([new ClipboardItem({ 'text/plain': new Blob([text], { type: 'text/plain' }), 'text/html': new Blob([html], { type: 'text/html' }) })]);
			copied = 'Copied';
		} catch {
			// Older browsers, and pages without https: select the bio and copy the selection.
			const selection = getSelection();
			selection?.selectAllChildren(bioBox);
			copied = document.execCommand('copy') ? 'Copied' : 'Press and hold the text to copy it';
			if (copied === 'Copied') selection?.removeAllRanges();
		}
		clearTimeout(timer);
		timer = setTimeout(() => (copied = ''), 2500);
	}

</script>

<StagePage glow={0} beams={['#b592ff', '#f5b83d']} accent={['#ffc08a', '#ff7f96']}>
	<section class="hero">
		<div class="photo">
			<img srcset="/images/about/portrait-900.webp 900w, /images/about/portrait-1600.webp 1600w" sizes="(max-width: 800px) 130vw, 65vw" src="/images/about/portrait-1600.webp" alt="Sina at the piano, turning to look at the camera" />
			<i></i>
		</div>
		<div class="hello">
			<h1>Hi, I'm Sina.</h1>
			<p class="lead">I'm a composer, pianist, and artist from Esfahan, Iran, living in San Francisco. I tell stories about identity, self-discovery, and the feelings that are hard to put into words.</p>
			<p class="jump"><a class="pill" href="#story">My story</a><a class="quiet" href="#bio">Bio for programs and press</a></p>
		</div>
	</section>

	<div class="story" id="story">
		<section>
			<a class="picture" href="/art?piece=artwork-3"><img src="/images/art/artwork-3-1200.webp" alt="My drawing of a woman dancing in front of a stained-glass window" loading="lazy" width="1499" height="2000" /></a>
			<div>
				<h2>Esfahan</h2>
				<p>I was born in Esfahan in 1996. There wasn't much Western classical music around me. What I heard was mostly Iranian pop and traditional music, on TV and the radio. Then, by chance, I came across Tchaikovsky's ballets, and fell in love with the orchestra.</p>
				<p>Both worlds are still in my music. Persian melodies run through <a href="/music/orisonForStringQuartet">Orison</a> and <a href="/music/ihateandiloveforstringquartet">I Hate, and I Love</a>. <a href="/music/StrangerOfKinForOrchestra">Stranger of Kin</a> is for my grandmother, who helped raise me, and <a href="/music/saharnazforviolaandpiano">Saharnaz</a> is for my sister.</p>
			</div>
		</section>
		<section>
			<a class="picture" href="/music/whirlingOnwardDanceFilm"><img src="/images/home/dance-film-900.webp" alt="Still from the dance film of Whirling, Onward: a dancer with closed eyes in low light" loading="lazy" width="1600" height="1600" /></a>
			<div>
				<h2>California</h2>
				<p>After high school I moved to California and started studying music formally, first at Irvine Valley College and then at USC, where I took on two degrees at once: music composition and computer science.</p>
				<p>I studied composition with Andrew Norman, Donald Crockett, Frank Ticheli, and Morten Lauridsen. The USC Thornton Symphony premiered <a href="/music/whirlingOnward">Whirling, Onward…</a>, a piece about self-discovery that later became <a href="/music/whirlingOnwardDanceFilm">a dance film</a>.</p>
			</div>
		</section>
		<section>
			<a class="picture" href="/art?piece=artwork-8"><img src="/images/art/artwork-8-1200.webp" alt="My ink drawing of a giant cat curled around the San Francisco skyline" loading="lazy" width="1284" height="1603" /></a>
			<div>
				<h2>San Francisco</h2>
				<p>These days I'm a software engineer at Apple, where I design immersive experiences for AR/VR, including Apple Vision Pro.</p>
				<p>The rest of the time I compose, play the piano, and draw: cartoons, cards for friends, and the occasional <a href="/art?piece=artwork-8">very large cat</a>.</p>
			</div>
		</section>
	</div>

	<section class="plane">
		<img src="/images/art/artwork-17-2000.webp" alt="My pencil drawing of a supersonic airliner taking off" loading="lazy" width="2000" height="1456" />
		<p>I also really, really like airplanes.</p>
	</section>

	{#if milestones.length}<section class="milestones">
		<h2>Along the way</h2>
		<ul>
			{#each milestones as m}
				<li><a href={`/music/${m.id}`}><b>{m.who}</b><span>{m.what}</span><em>{m.piece}<Chevron /></em></a></li>
			{/each}
		</ul>
	</section>{/if}

	<section class="press" id="bio">
		<img src="/images/about/profile-900.webp" alt="Sina in profile, with his shadow on the wall" loading="lazy" width="1000" height="1333" />
		<div>
			<div class="tools">
				<h2>For programs and press</h2>
				<button type="button" class="copy" aria-label="Copy the bio" title="Copy the bio" on:click={copy}><svg viewBox="0 0 20 20" aria-hidden="true">{#if copied === 'Copied'}<path d="m4 10.5 4 4 8-9" />{:else}<rect x="7" y="7" width="9.5" height="9.5" rx="2" /><path d="M13 7V5.5a2 2 0 0 0-2-2H5.5a2 2 0 0 0-2 2V11a2 2 0 0 0 2 2H7" />{/if}</svg></button>
				<span class="copied" role="status">{copied}</span>
			</div>
			<!-- Tabs where they fit in one row, and a menu on phones. -->
			<div class="lengths"><Tabs label="Length of the bio" options={bios.map((b) => ({ value: b, label: b.name }))} bind:value={bio} /></div>
			<select bind:value={bio} aria-label="Length of the bio">
				{#each bios as b}<option value={b}>{b.name}</option>{/each}
			</select>
			<div class="bio" bind:this={bioBox}>
				{#each bio.paragraphs as p}<p>{@html p}</p>{/each}
			</div>
			<p class="ask">Need a photo, or something else? <a class="quiet" href="/contact?type=general">Write to me</a></p>
		</div>
	</section>

	<section class="end">
		<p>Let's make something together.</p>
		<div><a class="pill" href="/contact?type=musicCommission">Commission a Piece</a><a class="pill filled" href="/contact">Get in touch</a></div>
	</section>
</StagePage>

<style>
	a { transition: text-decoration-color 0.2s; }
	section > img { display: block; }

	.hero { display: flex; align-items: center; min-height: min(100svh - 9rem, 46rem); }
	/* The portrait reaches the window's right edge and sinks into the dark on its other sides. */
	.photo { position: absolute; top: calc(-1 * clamp(7rem, 11vw, 9.5rem)); right: calc(-1 * max(var(--gutter), (100vw - 82rem) / 2)); width: min(66vw, 62rem); height: calc(100% + clamp(7rem, 11vw, 9.5rem) + 5rem); --m: linear-gradient(to right, transparent, #0005 22%, #000 48%), linear-gradient(#0006, #000 22%, #000 66%, transparent); -webkit-mask-image: var(--m); mask-image: var(--m); -webkit-mask-composite: source-in; mask-composite: intersect; }
	.photo img { width: 100%; height: 100%; object-fit: cover; object-position: 60% 30%; filter: brightness(0.86) contrast(1.05); }
	/* The two stage lights reach into the photo: violet from the left, amber from the right. */
	.photo i { position: absolute; inset: 0; background: radial-gradient(ellipse 60% 80% at 12% 10%, #8f63ff, transparent 75%), radial-gradient(ellipse 60% 90% at 100% 5%, #f5a93d, transparent 72%); mix-blend-mode: soft-light; opacity: 0.5; transition: opacity 0.6s; }
	/* Without the lights, the photo is plain black and white. */
	:global(.unlit) .photo i { opacity: 0; }
	.hello { position: relative; max-width: 31rem; }
	.lead { margin-top: 1.5rem; font-size: clamp(1.2rem, 1.7vw, 1.45rem); line-height: 1.55; text-wrap: pretty; }
	.jump { display: flex; flex-wrap: wrap; align-items: center; gap: 0.75rem 1.75rem; margin-top: 2rem; }

	.story { display: grid; gap: clamp(4rem, 9vw, 8rem); padding-top: clamp(5rem, 10vw, 9rem); scroll-margin-top: 1rem; }
	.story section { display: grid; grid-template-columns: minmax(0, 24rem) minmax(0, 34rem); justify-content: center; align-items: center; gap: clamp(2rem, 7vw, 6.5rem); }
	.story section:nth-child(even) { grid-template-columns: minmax(0, 34rem) minmax(0, 24rem); }
	.story section:nth-child(even) .picture { order: 1; }
	/* The light behind a picture: barely there at rest, and it comes up on hover. */
	.picture { display: block; border-radius: 0.5rem; overflow: hidden; box-shadow: 0 0 0 1px #ffffff14, 0 1.5rem 5rem -1rem color-mix(in srgb, var(--light) 11%, transparent); transition: box-shadow 0.5s; }
	.story .picture:hover, .story .picture:focus-visible { box-shadow: 0 0 0 1px #ffffff14, 0 1.5rem 5rem -1rem color-mix(in srgb, var(--light) 27%, transparent); }
	/* will-change keeps Safari from moving a picture to a new layer for each animation, which makes it jump. */
	.picture img { width: 100%; height: auto; max-height: 34rem; object-fit: cover; filter: brightness(0.9); transition: filter 0.4s; will-change: filter; }
	.picture:hover img { filter: brightness(1); }
	.story h2 { font-size: clamp(2rem, 4vw, 3.2rem); font-weight: 200; }
	.story p { margin-top: 1.1rem; font-size: 1.15rem; line-height: 1.75; color: #dddbd8; }
	.story p a { color: #fff; text-decoration: underline; text-decoration-color: #ffffff4d; text-underline-offset: 0.25em; }
	.story p a:hover { text-decoration-color: var(--accent); }

	/* The drawing is on light gray paper, so it is fades into the dark on every side. */
	.plane { margin: clamp(5rem, 10vw, 9rem) auto 0; max-width: 64rem; }
	.plane img { width: 100%; aspect-ratio: 2.1; object-fit: cover; object-position: 50% 72%; filter: brightness(0.86); --m: linear-gradient(to right, transparent, #000 16%, #000 84%, transparent), linear-gradient(transparent, #000 24%, #000 72%, transparent); -webkit-mask-image: var(--m); mask-image: var(--m); -webkit-mask-composite: source-in; mask-composite: intersect; }
	.plane p { margin-top: 1.25rem; font-family: 'Zen Kurenaido', sans-serif; font-size: clamp(1.5rem, 3.2vw, 2.4rem); text-align: center; }

	.milestones, .press { margin-top: clamp(5rem, 10vw, 9rem); }
	.milestones ul { margin-top: 1.25rem; border-top: 1px solid var(--line); }
	.milestones a { display: grid; grid-template-columns: minmax(0, 1.1fr) minmax(0, 1.1fr) minmax(0, 0.7fr); align-items: baseline; gap: 0.15rem 1.5rem; padding: 1.05rem 0; border-bottom: 1px solid var(--line); transition: background 0.25s; }
	.milestones a:hover { background: linear-gradient(to right, transparent, color-mix(in srgb, var(--light) 16%, transparent) 30%, transparent); }
	.milestones b { font-size: 1.2rem; font-weight: 400; }
	.milestones span { color: #cfcdca; }
	.milestones em { justify-self: end; white-space: nowrap; }

	.press { display: grid; grid-template-columns: minmax(0, 22rem) minmax(0, 42rem); justify-content: space-between; align-items: start; gap: clamp(2rem, 6vw, 5rem); scroll-margin-top: 6rem; }
	.press > img { width: 100%; height: auto; border-radius: 0.5rem; filter: brightness(0.86); }
	.tools { display: flex; align-items: center; gap: 0.5rem; }
	/* The same button as beside a program note, and the same menu as on the Music page. */
	.copy { flex: none; display: grid; place-items: center; width: 2.75rem; height: 2.75rem; margin: -0.4rem 0; border-radius: 50%; color: var(--accent-2); cursor: pointer; transition: background 0.2s, color 0.2s; }
	.copy:hover { background: #ffffff1a; color: var(--accent); }
	.copy svg { width: 1.875rem; fill: none; stroke: currentColor; stroke-width: 1.15; stroke-linecap: round; stroke-linejoin: round; }
	.copied { font-size: 0.95rem; line-height: 1.3; color: #dddbd8; }
	.lengths { margin-top: 1.1rem; }
	select { display: none; height: 2.75rem; margin-top: 1.1rem; padding: 0 2.6rem 0 1.1rem; border: 1px solid #ffffff40; border-radius: 999px; background-color: rgb(15 15 18 / 0.7); background-image: url("data:image/svg+xml,%3csvg xmlns='http://www.w3.org/2000/svg' fill='none' viewBox='0 0 20 20'%3e%3cpath stroke='%23cfcdca' stroke-linecap='round' stroke-linejoin='round' stroke-width='1.5' d='M6 8l4 4 4-4'/%3e%3c/svg%3e"); color: #f4f3f1; font-size: 1rem; font-weight: 400; color-scheme: dark; cursor: pointer; transition: border-color 0.2s; }
	select:hover { border-color: #ffffff99; }
	select:focus-visible { outline: 2px solid #fff; outline-offset: 3px; }
	option { background: #1a1a1d; color: #f4f3f1; }
	.bio p { margin-top: 1.25rem; font-size: 1.1rem; line-height: 1.75; color: #dddbd8; }
	.ask { margin-top: 2rem; color: var(--dim); }
	.ask a { color: #f4f3f1; }

	.end { margin-top: clamp(5rem, 11vw, 10rem); text-align: center; }
	.end p { font-size: clamp(2rem, 4.6vw, 3.6rem); font-weight: 200; line-height: 1.15; letter-spacing: -0.02em; text-wrap: balance; }
	.end div { display: flex; flex-wrap: wrap; justify-content: center; align-items: center; gap: 0.75rem 1rem; margin-top: 2rem; }

	@media (max-width: 560px) { .lengths { display: none; } select { display: block; } }
	@media (max-width: 1000px) { .press { grid-template-columns: minmax(0, 15rem) minmax(0, 1fr); gap: 2rem; } }
	@media (max-width: 800px) {
		.hero { min-height: 0; padding-top: 78vw; }
		.photo { left: calc(-1 * var(--gutter)); right: auto; width: 100vw; height: 118vw; --m: linear-gradient(#0008, #000 22%, #000 58%, transparent 96%), linear-gradient(#000, #000); }
		.photo img { object-position: 62% 0; }
		.story section, .story section:nth-child(even) { grid-template-columns: minmax(0, 1fr); gap: 1.75rem; }
		.story section:nth-child(even) .picture { order: 0; }
		.picture img { max-height: 110vw; }
		.plane img { aspect-ratio: 1.5; }
		.milestones a { grid-template-columns: minmax(0, 1fr); padding: 0.9rem 0; }
		.milestones em { justify-self: start; }
		.press { grid-template-columns: minmax(0, 1fr); }
		.press > img { max-height: 110vw; object-fit: cover; object-position: 50% 30%; }
	}
</style>
