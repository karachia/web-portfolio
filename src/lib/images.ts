import { imagePath, sections } from '$lib/imageSizes.js';

type Section = keyof typeof sections;

/** The address of one size of an image: picture('music', 'orison', 800) */
export const picture = (section: Section, name: string, size: number): string => imagePath(section, name, size);

/** Several sizes, for the browser to choose from. Only for sections that go by width, or squares. */
export const pictures = (section: Section, name: string, sizes: number[]): string => sizes.map((size) => `${imagePath(section, name, size)} ${size}w`).join(', ');

/** A piece's cover, from the "image" in music.json. Undefined for a piece without one. */
export const coverOf = (piece: any, size: 1200 | 800 | 240 = 800): string | undefined => (piece.image ? picture('music', piece.image, size) : undefined);

/** The small cover for tight places. "smallImage" is for a cover whose words get too tiny there. */
export const smallCoverOf = (piece: any): string | undefined => (piece.image ? picture('music', piece.smallImage ?? piece.image, 240) : undefined);
