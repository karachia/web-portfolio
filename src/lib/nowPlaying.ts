import { writable } from 'svelte/store';

/** Lets the menu bar pause the home page recording after its player has scrolled away. */
export const nowPlaying = writable<{ title: string; playing: boolean; toggle: () => void } | null>(null);
