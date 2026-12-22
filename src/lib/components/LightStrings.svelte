<script lang="ts">
	// Five playable strings, drawn as thin lines of light that glow in color when plucked.
	import { onMount } from 'svelte';
	import { pluck, unlockSound } from '$lib/pluck';

	// Top to bottom: A, G, F, E half-flat (koron), D, the opening notes of the Persian mode Shur.
	const pitches = [440, 392, 349.23, 320.24, 293.66];
	const colors = ['#ff6b57', '#ffc233', '#2fd0b8', '#7ba3ff', '#f27ac4'];
	const TOP = 0.16;
	const GAP = 0.17;
	const lineY = (i: number) => TOP + GAP * i;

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
			{ threshold: 0.5 }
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

<section class="strings" aria-label="Playable strings">
	<!-- svelte-ignore a11y_click_events_have_key_events -->
	<!-- svelte-ignore a11y_no_static_element_interactions -->
	<div class="field" bind:this={field} on:pointermove={move} on:click={tap} on:pointerleave={() => (last = null)}>
		<canvas bind:this={canvas} aria-hidden="true"></canvas>
	</div>
	<div class="caption">
		<p>Go on, strum it.</p>
		<button type="button" aria-pressed={sound} on:click={toggleSound}>{sound ? 'Sound is on' : 'Turn sound on'}</button>
	</div>
</section>

<style>
	.strings { margin-top: clamp(3rem, 6vw, 5rem); }
	.field { height: clamp(17rem, 46svh, 28rem); touch-action: pan-y; user-select: none; cursor: crosshair; }
	canvas { display: block; width: 100%; height: 100%; }
	.caption { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 0.75rem 2rem; padding: 1.25rem var(--gutter) 0; }
	p { font-family: 'Zen Kurenaido', sans-serif; font-size: clamp(1.4rem, 2.4vw, 2rem); }
	button { min-height: 2.75rem; padding: 0 1.25rem; border-radius: 999px; box-shadow: inset 0 0 0 1px #ffffff73; font-weight: 500; cursor: pointer; transition: background 0.2s, color 0.2s; }
	button:hover, button[aria-pressed='true'] { background: #f4f3f1; color: #0b0b0d; }
	button:focus-visible { outline: 2px solid #fff; outline-offset: 4px; }
</style>
