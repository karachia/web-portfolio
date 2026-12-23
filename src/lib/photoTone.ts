import { writable } from 'svelte/store';

// PREVIEW ONLY: lets us compare portraits, in color and black and white. Remove once one is chosen.
// 'tint' is photo 3's original black and white, which keeps some blue; 'bw' is fully gray.
export type Tone = 'color' | 'bw' | 'tint';
export type Shot = 1 | 2 | 3;

export function createTone(fallback: Tone) {
	const fromUrl = new URLSearchParams(window.location.search).get('photo');
	return writable<Tone>(fromUrl === 'color' || fromUrl === 'bw' || fromUrl === 'tint' ? fromUrl : fallback);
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

export const showHeroSocial = writable<boolean>(
	!(typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('social') === 'off')
);

// Size of the hero logo, name, roles and social icons, as a percentage of the first design.
export const TITLE_MIN = 50;
export const TITLE_MAX = 130;
export const validScale = (n: number) => Number.isFinite(n) && n >= TITLE_MIN && n <= TITLE_MAX;
const scaleFromUrl = typeof window !== 'undefined' ? Number(new URLSearchParams(window.location.search).get('title')) : NaN;
export const titleScale = writable<number>(validScale(scaleFromUrl) ? scaleFromUrl : 80);

export type MusicShot = 1 | 2 | 3;
const musicFromUrl = typeof window !== 'undefined' ? Number(new URLSearchParams(window.location.search).get('music')) : NaN;
export const musicShot = writable<MusicShot>(musicFromUrl === 1 || musicFromUrl === 2 ? musicFromUrl : 3);
