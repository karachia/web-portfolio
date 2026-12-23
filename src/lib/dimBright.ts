/** Bright covers glare on the dark pages. This measures how light the picture inside is on average, and sets --dim to
 * match: 1 (unchanged) for anything up to medium, down to 0.84 for pure white. Nothing to set by hand for a piece. */
export function dimBright(box: HTMLElement) {
	const image = box.querySelector('img');
	if (!image) return;
	const measure = () => {
		const size = 16;
		const canvas = Object.assign(document.createElement('canvas'), { width: size, height: size });
		const context = canvas.getContext('2d', { willReadFrequently: true });
		if (!context) return;
		try {
			context.drawImage(image, 0, 0, size, size);
			const { data } = context.getImageData(0, 0, size, size);
			let total = 0;
			for (let i = 0; i < data.length; i += 4) total += (0.2126 * data[i] + 0.7152 * data[i + 1] + 0.0722 * data[i + 2]) * (data[i + 3] / 255);
			const light = total / (size * size) / 255;
			box.style.setProperty('--dim', String(1 - 0.16 * Math.min(1, Math.max(0, (light - 0.55) / 0.4))));
		} catch {
			// A picture from another site can't be measured, and stays as it is.
		}
	};
	if (image.complete && image.naturalWidth) measure();
	image.addEventListener('load', measure);
	return { destroy: () => image.removeEventListener('load', measure) };
}
