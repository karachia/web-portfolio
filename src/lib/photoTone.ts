import { writable } from 'svelte/store';

// PREVIEW ONLY: lets us compare portraits, in color and black and white. Remove once one is chosen.
export type Tone = 'color' | 'bw';
export type Shot = 1 | 2 | 3;

export function createTone(fallback: Tone) {
	const fromUrl = new URLSearchParams(window.location.search).get('photo');
	return writable<Tone>(fromUrl === 'color' || fromUrl === 'bw' ? fromUrl : fallback);
}

export function createShot(fallback: Shot) {
	const fromUrl = Number(new URLSearchParams(window.location.search).get('shot'));
	return writable<Shot>(fromUrl === 1 || fromUrl === 2 || fromUrl === 3 ? fromUrl : fallback);
}

export type NavStyle = 'new' | 'old';
export const navStyle = writable<NavStyle>(
	typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('nav') === 'old' ? 'old' : 'new'
);

export const showStrings = writable<boolean>(
	!(typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('strings') === 'off')
);

export const showReveal = writable<boolean>(
	!(typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('intro') === 'off')
);
