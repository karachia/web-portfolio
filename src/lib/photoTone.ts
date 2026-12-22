import { writable } from 'svelte/store';

// PREVIEW ONLY: lets us compare color and black-and-white portraits. Remove once one is chosen.
export type Tone = 'color' | 'bw';

export function createTone(fallback: Tone) {
	const fromUrl = new URLSearchParams(window.location.search).get('photo');
	return writable<Tone>(fromUrl === 'color' || fromUrl === 'bw' ? fromUrl : fallback);
}
