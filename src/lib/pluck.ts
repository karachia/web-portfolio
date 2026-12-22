/** Plucked-string sound made in the browser (Karplus-Strong), so no audio files are needed. */
let ctx: AudioContext | null = null;
const cache = new Map<number, AudioBuffer>();

function render(ac: AudioContext, hz: number) {
	const rate = ac.sampleRate;
	const buffer = ac.createBuffer(1, rate * 2.2, rate);
	const out = buffer.getChannelData(0);
	// Averaging neighbours adds half a sample of delay; interpolating the rest keeps every pitch in tune.
	const period = rate / hz - 0.5;
	const size = Math.floor(period);
	const mix = period - size;
	for (let i = 0; i < out.length; i++) {
		if (i <= size) out[i] = Math.random() * 2 - 1;
		else {
			const a = out[i - size];
			const b = out[i - size - 1];
			const c = i - size - 2 >= 0 ? out[i - size - 2] : 0;
			out[i] = 0.996 * (0.5 * (1 - mix) * (a + b) + 0.5 * mix * (b + c));
		}
	}
	for (let i = 0; i < 200; i++) out[i] *= i / 200;
	for (let i = 0; i < 4000; i++) out[out.length - 1 - i] *= i / 4000;
	return buffer;
}

export async function unlockSound() {
	ctx ??= new AudioContext();
	if (ctx.state === 'suspended') await ctx.resume();
}

export function pluck(hz: number, strength = 0.5) {
	if (!ctx || ctx.state !== 'running') return;
	if (!cache.has(hz)) cache.set(hz, render(ctx, hz));
	const source = ctx.createBufferSource();
	source.buffer = cache.get(hz)!;
	const gain = ctx.createGain();
	gain.gain.value = 0.12 + 0.3 * Math.min(1, strength);
	source.connect(gain).connect(ctx.destination);
	source.start();
}
