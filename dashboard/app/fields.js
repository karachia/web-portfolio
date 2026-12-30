/**
 * The form for a piece, section by section. A field here appears in the form without other changes.
 * Fields that aren't listed are kept as they are when a piece is saved.
 */
export const categories = ['Large Ensemble', 'Chamber', 'Solo', 'Vocal', 'Open Instrumentation'];

const listTitle = (usual) => ({ key: 'listTitle', label: 'Name in the list of recordings', hint: `Without it: "${usual}".` });

export const sections = [
	{
		name: 'Basics',
		fields: [
			{ key: 'title', label: 'Title', required: true, hint: 'A Farsi title goes in parentheses at the end. Versions of one piece need exactly the same title.' },
			{ key: 'for', label: 'For', half: true, hint: 'What comes after "for": Viola & Piano' },
			{ key: 'format', label: 'Or a format', half: true, hint: 'Shown instead of "for …": Dance film' },
			{ key: 'id', label: 'Web address', type: 'id', required: true },
			{ key: 'category', label: 'Category', type: 'select', options: categories, required: true, half: true },
			{ key: 'subcategory', label: 'Subcategory', type: 'suggest', required: true, half: true, hint: 'The filters for solo pianos and duos use "Piano" and "Duo".' },
			{ key: 'date', label: 'Date', type: 'date', required: true, half: true },
			{ key: 'end_date', label: 'End date', type: 'date', half: true, hint: 'Only for a range: the year then reads 2024–2026, and Date is the start.' },
			{ key: 'origional_date', label: 'Original date', type: 'date', half: true, hint: 'For a revised piece. The year then reads 2017 / rev. 2026.' },
			{ key: 'length', label: 'Length', type: 'length', required: true }
		]
	},
	{ name: 'Cover', fields: [
		{ key: 'image', label: 'Cover', type: 'image', section: 'music', hint: 'Square, 1200 x 1200 or larger.' },
		{ key: 'smallImage', label: 'Simpler cover for small places', type: 'image', section: 'music', small: true, hint: 'Only when the words on the cover get too tiny.' }
	] },
	{ name: 'Program note', fields: [{ key: 'description', label: 'Program note', type: 'rich', bare: true }] },
	{ name: 'Instrumentation and credits', fields: [
		{ key: 'shorthand_instrumentation', label: 'Instrumentation in shorthand', type: 'area', hint: 'For orchestras and other large ensembles: 2222 - 4231 - timp.perc(4) - hp.pno - str. Shown as written, with its line breaks, and not searched.' },
		{ key: 'detailed_instrumentation', label: 'Detailed instrumentation', type: 'area', hint: 'The instruments by name, which the search finds. Line breaks are kept.' },
		{ key: 'commissionedBy', label: 'Commission', hint: 'Shown as written: Commissioned by …', half: true },
		{ key: 'dedication', label: 'Dedication', hint: 'Shown as written: Dedicated to …', half: true }
	] },
	{ name: 'Movements', fields: [
		{ key: 'movements', type: 'list', one: 'movement', title: (x) => x.name, fields: [
			{ key: 'name', label: 'Name' },
			{ key: 'duration', label: 'Length', type: 'time', half: true },
			{ key: 'numbered', label: 'Put its number before the name', type: 'yes', half: true }
		] }
	] },
	{ name: 'Videos', fields: [
		{ key: 'videos', type: 'list', one: 'video', title: (x) => x.title, fields: [
			{ key: 'title', label: 'Name', hint: 'Performance, Score video, …' },
			{ key: 'url', label: 'YouTube link', type: 'embed', site: 'youtube', hint: 'Any YouTube link or embed code works.' },
			{ key: 'related', label: 'Not a recording of the piece itself', type: 'yes', hint: "It then comes last, and stays out of the Music page's player." }
		] }
	] },
	{ name: 'Streaming release', fields: [
		{ key: 'recordings', type: 'group', fields: [
			{ key: 'preview', label: 'Spotify player', type: 'embed', site: 'spotify', hint: 'The Spotify link or embed code.' },
			{ key: 'spotify', label: 'Spotify link', half: true },
			{ key: 'appleMusic', label: 'Apple Music link', half: true },
			{ key: 'youtubeMusic', label: 'YouTube Music link', half: true },
			{ key: 'amazonMusic', label: 'Amazon Music link', half: true },
			{ key: 'soundcloud', label: 'SoundCloud link', half: true },
			{ ...listTitle('Streaming'), half: true },
			{ key: 'credit', label: 'Credit', type: 'rich', inline: true, hint: 'A line under the player, such as who recorded it and for which album.' },
			{ key: 'comingSoon', label: 'Announce that a recording is coming soon', type: 'yes' }
		] }
	] },
	{ name: 'SoundCloud', fields: [
		{ key: 'soundcloud', type: 'group', fields: [
			{ key: 'url', label: 'SoundCloud player', type: 'embed', site: 'soundcloud', hint: 'On SoundCloud, choose Share, then Embed, and paste the code here.' },
			{ key: 'link', label: 'SoundCloud link', half: true },
			{ key: 'height', label: 'Player height', type: 'number', half: true, hint: '180 for one track, 340 for a playlist.' },
			{ ...listTitle('Audio recording') }
		] }
	] },
	{ name: 'Audio file', fields: [
		{ key: 'customRecording', type: 'group', fields: [
			{ key: 'url', label: 'Address of the audio file' },
			{ key: 'title', label: 'Title', half: true },
			{ key: 'subtitle', label: 'Subtitle', half: true },
			{ key: 'description', label: 'Text on large screens', type: 'area' },
			{ key: 'shortDescription', label: 'Text on phones', type: 'area' },
			{ key: 'link', label: 'Link', half: true },
			{ key: 'linkText', label: 'Words on the link', half: true, hint: 'Without it: "Read the article".' },
			{ ...listTitle('Audio recording') },
			{ key: 'legalNote', label: 'Legal note', type: 'area', hint: 'Says where the recording is hosted. Shown in full, and may contain HTML.' }
		] }
	] },
	{ name: 'Score', fields: [
		{ key: 'score', type: 'group', fields: [
			{ key: 'perusalPages', type: 'flipbook' },
			{ key: 'scoreOptions', type: 'list', one: 'score', title: (x) => x.name, fields: [
				{ key: 'name', label: 'Name', hint: 'Score (PDF), Score & Parts (PDF), …', half: true },
				{ key: 'price', label: 'Price in dollars', type: 'number', half: true, hint: '0 shows as a free download. Empty, and without a Payhip product, shows as "Upon request".' },
				{ key: 'productId', label: 'Payhip product', half: true, hint: 'The letters at the end of its Payhip link. Without it, people are sent to the contact form.' },
				{ key: 'variantId', label: 'Payhip variant', half: true, hint: 'Only for products with variants.' },
				{ key: 'preview', label: 'Preview PDF link', hint: 'Used when there is no flip book.' }
			] },
			{ key: 'payhipPage', label: 'Payhip page' }
		] }
	] },
	{ name: 'Articles', fields: [
		{ key: 'customSections', type: 'list', one: 'article', title: (x) => x.title || (x.description ?? '').replace(/<\/h2>.*/s, '').replace(/<[^>]*>/g, ''), fields: [
			{ key: 'title', label: 'Section title', hint: 'Only the first of several articles needs one, such as Spotlight.' },
			{ key: 'description', label: 'Text', type: 'rich', heading: true },
			{ key: 'video', label: 'Video above the text', type: 'embed', site: 'youtube', hint: 'Any YouTube link or embed code works.' },
			{ key: 'bannerImage', label: 'Logo or picture beside the text', type: 'image', section: 'articles' },
			{ key: 'link', label: 'Link', half: true },
			{ key: 'linkText', label: 'Words on the link', half: true, hint: 'Without it: "Read the article".' },
			{ key: 'images', label: 'Photos', type: 'images', section: 'articles' },
			{ key: 'caption', label: 'Caption under the photos', type: 'rich', inline: true },
			{ key: 'id', label: 'Short name for links', hint: 'Only for a proxy that opens the page at this article. Letters, numbers and dashes: dance-film' }
		] }
	] },
	{ name: 'Performances', fields: [
		{ key: 'performances', type: 'list', one: 'performance', title: (x) => [x.date, x.performers, x.event || x.venue].filter(Boolean).join(' · '), fields: [
			{ key: 'date', label: 'Date', half: true, hint: 'As much as you know: 2025-02-09, 2025-02 or 2025.' },
			{ key: 'performers', label: 'Performed by', half: true },
			{ key: 'event', label: 'Concert, festival or series', half: true },
			{ key: 'venue', label: 'Venue', half: true },
			{ key: 'location', label: 'City', half: true, hint: 'Memphis, TN' },
			{ key: 'note', label: 'Note', half: true, hint: 'Premiere, Reading, Recording, …' }
		] }
	] },
	{ name: 'Other versions and related pieces', fields: [
		{ key: 'otherVersions', type: 'pieces', label: 'Other versions', hint: 'The same piece for other instruments, or in another form. Saving also adds this piece to theirs, or removes it.' },
		{ key: 'relatedPieces', type: 'pieces', label: 'Related pieces', hint: 'Other pieces to suggest at the end of the page. Saving also adds this piece to theirs, or removes it.' }
	] },
	{ name: 'Search and Recordings page', fields: [
		{ key: 'tags', label: 'Tags', type: 'tags', hint: 'Not shown. They help people find the piece. Separate them with commas.' },
		{ key: 'summary', label: 'Summary', type: 'area', hint: 'Not shown. Also helps the search.' },
		{ key: 'showOnRecordingsPage', label: 'Keep it off the Recordings page', type: 'off', hint: 'For example, when another version has the same recording.' },
		{ key: 'heroOnRecordingsPage', label: 'Large video at the top of the Recordings page', type: 'yes', hint: 'Only one piece can have it, so the earlier one loses it.' }
	] }
];

const fieldsOf = (name) => sections.find((s) => s.name === name).fields;
sections.splice(sections.findIndex((s) => s.name === 'Articles') + 1, 0, {
	name: 'Proxies',
	fields: [
		{ key: 'proxies', type: 'list', one: 'proxy', title: (x) => x.title, fields: [
			{ key: 'title', label: 'Title', hint: "A part of this piece with its own line under it on the Music page. It doesn't count as a piece." },
			{ key: 'for', label: 'For', half: true, hint: 'Only when it differs from the piece.' },
			{ key: 'format', label: 'Or a format', half: true, hint: 'Shown instead of "for …": Media' },
			{ key: 'section', label: 'Opens at the article', half: true, hint: 'The short name of one of the articles above. Without it, the top of the page.' },
			{ key: 'date', label: 'Date', type: 'date', half: true },
			{ key: 'length', label: 'Length', type: 'length', half: true },
			...fieldsOf('Videos'),
			...fieldsOf('SoundCloud'),
			{ key: 'image', label: 'Cover for its player', type: 'image', section: 'music', hint: "Without it, the piece's cover." },
			{ key: 'showOnRecordingsPage', label: 'Show it on the Recordings page, too', type: 'yes' }
		] }
	]
});

/** The name of a field for people, for the list of changes. */
export const labelOf = (key) => {
	const names = { movements: 'movements', videos: 'videos', recordings: 'streaming release', soundcloud: 'SoundCloud', customRecording: 'audio file', score: 'score', customSections: 'articles', proxies: 'proxies' };
	return names[key] ?? sections.flatMap((s) => s.fields).find((f) => f.key === key)?.label?.toLowerCase() ?? key;
};
