/**
 * Every image size on the site, by section. scripts/images.js makes them, and src/lib/images.ts points the pages to them.
 * After changing a size, run: npm run images -- --all
 *
 * A name ending in "-small" is only made in the section's smallest size.
 * An original smaller than "enough" gets a note.
 *
 * moving: an animated GIF stays animated in the largest size. The other sizes, and other sections, get a still of it.
 *
 * fit "square": cropped to a square. "inside": the longest side gets this size. "width": the width does.
 */
export const sections = {
	// Covers: the piece's page, cards (Home, Recordings), and small ones (the Music list, Explore, the strings on Home).
	music: { sizes: [1200, 800, 240], fit: 'square', enough: 1000, quality: 82 },
	// Drawings: opened on the Art page, on the About page, and in the Art page's grid.
	art: { sizes: [2000, 1200, 800], fit: 'inside', enough: 1200, quality: 80, moving: true },
	// Photos: large screens, laptops, and phones. "finer" gives single pictures a higher quality: these two are small originals
	// shown large, where every bit of detail counts.
	home: { sizes: [2400, 1500, 900], fit: 'width', enough: 900, quality: 76, finer: { portrait: 92, 'intro-software': 95 } },
	about: { sizes: [1600, 900], fit: 'width', enough: 900, quality: 80 },
	// Photos and logos in the articles on a piece's page. The largest is for wide pictures that fill the page on sharp screens.
	articles: { sizes: [2400, 1200, 600], fit: 'width', enough: 500, quality: 78 },
	// The logo, with its see-through background and without its empty margins.
	site: { sizes: [200], fit: 'width', enough: 200, quality: 90, transparent: true }
};

/**
 * Where an image is on the site: imagePath('music', 'orison', 800)
 * @param {string} section
 * @param {string} name
 * @param {number} size
 */
export const imagePath = (section, name, size) => `/images/${section}/${name}-${size}.webp`;
