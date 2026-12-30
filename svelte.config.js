import adapter from '@sveltejs/adapter-static';
import { vitePreprocess } from '@sveltejs/vite-plugin-svelte';
import { readFileSync } from 'fs';
import { join } from 'path';
import { checkHomeData } from './scripts/check-home-data.js';

checkHomeData();

// Function to get all music composition entries from music.json
function getMusicCompositionEntries() {
	try {
		const musicDataPath = join(process.cwd(), 'static', 'data', 'music.json');
		const musicData = JSON.parse(readFileSync(musicDataPath, 'utf8'));
		// A proxy with an id keeps an address of its own, which leads to its piece.
		return musicData.flatMap(piece => [piece, ...(piece.proxies ?? []).filter(proxy => proxy.id)]).map(({ id }) => `/music/${id}`);
	} catch (error) {
		console.warn('Could not read music.json, returning empty array:', error.message);
		return [];
	}
}

/** @type {import('@sveltejs/kit').Config} */
const config = {
	// Consult https://svelte.dev/docs/kit/integrations
	// for more information about preprocessors
	preprocess: vitePreprocess(),

	kit: {
		adapter: adapter({
			// default options are shown. On some platforms
			// these options are set automatically — see below
			pages: 'build',
			assets: 'build',
			// GitHub Pages shows this for addresses that don't exist. It must not be index.html, which is the home page.
			fallback: '404.html',
			precompress: true, // Enable compression for better performance
			strict: true
		}),
		prerender: {
			crawl: true,
			entries: [
				'/',
				'/about',
				'/art',
				'/contact',
				'/music',
				'/media',
				'/explore',
				...getMusicCompositionEntries()
			],
			// handleHttpError: 'warn',
			handleMissingId: 'warn'
		}
	}
};

export default config;
