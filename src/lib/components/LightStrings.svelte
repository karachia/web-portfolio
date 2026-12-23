<script lang="ts" context="module">
	export type StringNote = {
		title: string;
		forces: string;
		image: string;
		href: string;
		string: number;
		x: number;
		mobileString: number;
		mobileX: number;
		stemDown?: boolean;
	};
</script>

<script lang="ts">
	import Chevron from '$lib/components/Chevron.svelte';
	// Five playable strings, drawn as thin lines of light that glow in color when plucked.
	import { onMount } from 'svelte';
	import { pluck, unlockSound } from '$lib/pluck';

	// Top to bottom: A, G, F, E half-flat (koron), D, the opening notes of the Persian mode Shur.
	const pitches = [440, 392, 349.23, 320.24, 293.66];
	const colors = ['#ff6b57', '#ffc233', '#2fd0b8', '#7ba3ff', '#f27ac4'];
	const TOP = 0.16;
	const GAP = 0.17;
	const lineY = (i: number) => TOP + GAP * i;

	export let notes: StringNote[] = [];
	export let strung = true;

	let field: HTMLDivElement;
	let canvas: HTMLCanvasElement;
	let sound = false;
	let inView = false;
	let still = false;
	let frame = 0;
	let last: { x: number; y: number } | null = null;
	let timers: ReturnType<typeof setTimeout>[] = [];
	const strings = pitches.map(() => ({ at: 0.5, amp: 0, start: 0 }));

	function strike(i: number, at = 0.5, strength = 0.6) {
		if (!strung) return;
		strings[i] = {
			at: Math.min(0.97, Math.max(0.03, at)),
			amp: 10 + 26 * Math.min(1, strength),
			start: performance.now()
		};
		if (sound) pluck(pitches[i], strength);
		if (!frame) frame = requestAnimationFrame(draw);
	}

	function strum() {
		timers.forEach(clearTimeout);
		timers = [4, 3, 2, 1, 0].map((s, n) => setTimeout(() => strike(s, 0.25, 0.6), n * 120));
	}

	function draw(now: number) {
		const g = canvas.getContext('2d')!;
		const dpr = Math.min(2, window.devicePixelRatio || 1);
		const w = canvas.clientWidth;
		const h = canvas.clientHeight;
		if (canvas.width !== Math.round(w * dpr)) canvas.width = Math.round(w * dpr);
		if (canvas.height !== Math.round(h * dpr)) canvas.height = Math.round(h * dpr);
		g.setTransform(dpr, 0, 0, dpr, 0, 0);
		g.clearRect(0, 0, w, h);
		let moving = false;
		strings.forEach((s, i) => {
			const t = Math.max(0, now - s.start) / 1000;
			const life = s.amp ? Math.exp(-1.7 * t) : 0;
			const active = life > 0.012;
			if (active) moving = true;
			g.beginPath();
			for (let x = 0; x <= w + 6; x += 6) {
				let y = 0;
				if (active && !still) {
					// Real plucked-string shape: harmonics weighted by where it was plucked.
					for (let n = 1; n <= 6; n++)
						y += (Math.sin(n * Math.PI * s.at) / (n * n)) * Math.sin((n * Math.PI * x) / w) * Math.cos(n * 34 * t) * Math.exp(-0.7 * n * t);
				}
				g.lineTo(x, lineY(i) * h + y * s.amp * life);
			}
			g.lineWidth = 1;
			g.strokeStyle = 'rgb(244 243 241 / 0.5)';
			g.stroke();
			if (active) {
				// Color and glow fade out over the resting line.
				g.save();
				g.globalAlpha = Math.min(1, life * 1.6);
				g.strokeStyle = colors[i];
				g.lineWidth = 8;
				g.globalAlpha *= 0.22;
				g.stroke();
				g.globalAlpha = Math.min(1, life * 1.6);
				g.lineWidth = 1.5 + life;
				g.stroke();
				g.restore();
			}
		});
		frame = moving ? requestAnimationFrame(draw) : 0;
	}

	const place = (e: PointerEvent) => {
		const r = field.getBoundingClientRect();
		return { x: (e.clientX - r.left) / r.width, y: (e.clientY - r.top) / r.height };
	};

	function move(e: PointerEvent) {
		const p = place(e);
		if (last) {
			for (let i = 0; i < 5; i++) {
				const y = lineY(i);
				if (last.y < y !== p.y < y) strike(i, p.x, Math.abs(p.y - last.y) * 9);
			}
		}
		last = p;
	}

	async function tap(e: MouseEvent) {
		if (!strung || (e.target as HTMLElement).closest('a')) return;
		const r = field.getBoundingClientRect();
		const i = Math.round(((e.clientY - r.top) / r.height - TOP) / GAP);
		if (i < 0 || i > 4) return;
		await unlockSound();
		sound = true;
		strike(i, (e.clientX - r.left) / r.width, 0.7);
	}

	async function toggleSound() {
		sound = !sound;
		if (sound) {
			await unlockSound();
			strum();
		}
	}

	function key(e: KeyboardEvent) {
		if (!inView || e.metaKey || e.ctrlKey || e.altKey || e.repeat) return;
		const i = Number(e.key) - 1;
		if (i >= 0 && i < 5) strike(4 - i, 0.3, 0.7);
	}

	onMount(() => {
		still = matchMedia('(prefers-reduced-motion: reduce)').matches;
		const resize = new ResizeObserver(() => {
			if (!frame) frame = requestAnimationFrame(draw);
		});
		resize.observe(canvas);
		// The first time it scrolls into view, one strum shows the lines are strings.
		let greeted = false;
		const watch = new IntersectionObserver(
			([entry]) => {
				inView = entry.isIntersecting;
				if (inView && !greeted) {
					greeted = true;
					if (!still) strum();
				}
			},
			{ threshold: 0.4 }
		);
		watch.observe(field);
		return () => {
			resize.disconnect();
			watch.disconnect();
			cancelAnimationFrame(frame);
			timers.forEach(clearTimeout);
		};
	});
</script>

<svelte:window on:keydown={key} />

<section class="strings">
	<div class="head">
		<div>
			<h2>Latest Recordings</h2>
			<a class="all" href="/media">Explore all recordings<Chevron /></a>
		</div>
		{#if strung}
			<div class="sound">
				<p id="strum-hint">Go on, strum me :)</p>
				<button type="button" role="switch" aria-checked={sound} aria-describedby="strum-hint" on:click={toggleSound}>
					Sound <i></i>
				</button>
			</div>
		{/if}
	</div>

	<!-- svelte-ignore a11y_click_events_have_key_events -->
	<!-- svelte-ignore a11y_no_static_element_interactions -->
	<div class="field" class:plain={!strung} bind:this={field} on:pointermove={move} on:click={tap} on:pointerleave={() => (last = null)}>
		<canvas bind:this={canvas} aria-hidden="true"></canvas>
		{#each notes as note (note.href)}
			<a
				href={note.href}
				class="note"
				class:down={note.stemDown}
				style={`--x:${note.x}%;--y:${lineY(note.string) * 100}%;--mx:${note.mobileX}%;--my:${lineY(note.mobileString) * 100}%;--c:${colors[note.string]}`}
				on:mouseenter={() => strike(note.string, note.x / 100, 0.6)}
				on:focus={() => strike(note.string, note.x / 100, 0.4)}
			>
				<span class="stem"></span>
				<img src={note.image} alt="" draggable="false" />
				<span class="label"><strong>{note.title}</strong><span>for {note.forces}</span></span>
			</a>
		{/each}
	</div>
</section>

<style>
	.strings { margin-top: clamp(4rem, 8vw, 7rem); }
	.head { display: flex; flex-wrap: wrap; align-items: flex-end; justify-content: space-between; gap: 1.25rem 2rem; padding: 0 var(--gutter); }
	h2 { font-size: clamp(2rem, 4vw, 3.5rem); font-weight: 200; line-height: 1.1; letter-spacing: -0.02em; }
	.all { display: inline-block; margin-top: 0.75rem; text-decoration: underline; text-decoration-color: #ffffff66; text-underline-offset: 0.35em; }
	.all { position: relative; }
	.all::before { content: ''; position: absolute; inset: -0.7rem -0.5rem; }
	.all:hover { text-decoration-color: #fff; }
	a:focus-visible, button:focus-visible { outline: 2px solid #fff; outline-offset: 4px; }

	.sound { display: flex; flex-direction: column; align-items: flex-end; margin-left: auto; }
	.sound p { font-family: 'Zen Kurenaido', sans-serif; font-size: 1.05rem; color: #cfcdca; }
	.sound button { display: flex; align-items: center; gap: 0.6rem; min-height: 2.75rem; font-size: 0.9rem; cursor: pointer; }
	.sound i { position: relative; width: 2.4rem; height: 1.35rem; border-radius: 999px; box-shadow: inset 0 0 0 1px #ffffff80; transition: background 0.2s; }
	.sound i::after { content: ''; position: absolute; top: 0.225rem; left: 0.25rem; width: 0.9rem; height: 0.9rem; border-radius: 50%; background: #f4f3f1; transition: transform 0.2s ease-out, background 0.2s; }
	[aria-checked='true'] i { background: #f4f3f1; }
	[aria-checked='true'] i::after { transform: translateX(1rem); background: #0b0b0d; }

	.field { position: relative; height: clamp(26rem, 62svh, 36rem); touch-action: pan-y; user-select: none; cursor: crosshair; }
	canvas { position: absolute; inset: 0; width: 100%; height: 100%; }
	.note { --size: clamp(4.5rem, 7.2vw, 7rem); --stem: clamp(6rem, 9.5vw, 9rem); position: absolute; left: var(--x); top: var(--y); width: var(--size); height: var(--size); margin: calc(var(--size) / -2) 0 0 calc(var(--size) / -2); cursor: pointer; }
	.note:focus-visible { outline: none; }
	.note img { position: relative; width: 100%; height: 100%; object-fit: cover; border-radius: 50%; box-shadow: 0 0 0 2px #f4f3f1; transition: transform 0.35s cubic-bezier(0.2, 0.9, 0.3, 1), box-shadow 0.2s; }
	.stem { position: absolute; right: -2px; bottom: 50%; width: 2px; height: var(--stem); background: #f4f3f1; }
	.label { position: absolute; left: calc(100% + 6px); bottom: calc(50% + var(--stem) - 2.5rem); padding: 0 0.4rem; background: #0b0b0d; line-height: 1.3; white-space: nowrap; }
	.label strong { display: block; font-weight: 500; font-size: 1.05rem; }
	.label span { display: block; font-size: 0.88rem; color: #a5a3a8; }
	.down .stem { right: auto; left: -2px; bottom: auto; top: 50%; }
	.down .label { left: 4px; bottom: auto; top: calc(50% + var(--stem) - 2.5rem); }
	.note:hover img, .note:focus-visible img { transform: scale(1.1); box-shadow: 0 0 0 4px var(--c); }
	.note:hover strong, .note:focus-visible strong { color: var(--c); }

	/* Strings switched off: the same pieces in a simple row. */
	.plain { display: grid; grid-template-columns: repeat(6, 1fr); gap: 1.5rem; height: auto; padding: 2.5rem var(--gutter) 0; cursor: auto; }
	.plain canvas, .plain .stem { display: none; }
	.plain .note { position: static; width: auto; height: auto; margin: 0; }
	.plain .note img { height: auto; aspect-ratio: 1; }
	.plain .label { position: static; display: block; margin-top: 0.9rem; padding: 0; white-space: normal; text-align: center; }

	@media (max-width: 900px) {
		.field:not(.plain) { height: 32rem; }
		.field:not(.plain) .note { --size: 4.4rem; --stem: 3.9rem; left: var(--mx); top: var(--my); }
		.field:not(.plain) .label { left: 50%; top: calc(100% + 6px); bottom: auto; padding: 0 0.2rem; transform: translateX(-50%); text-align: center; }
		.down .stem { left: auto; right: -2px; top: auto; bottom: 50%; }
		.label strong { font-size: 0.92rem; }
		.label span { font-size: 0.8rem; }
		.plain { grid-template-columns: repeat(3, 1fr); }
	}
	@media (prefers-reduced-motion: reduce) { .note img, .sound i, .sound i::after { transition: none; } }
</style>
