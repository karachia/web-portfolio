/** The form for the profile, section by section. Like fields.js, a field here appears without other changes. */
const people = (key, name, more = []) => ({ name, fields: [{ key, type: 'list', one: 'person', title: (x) => x.name, fields: [{ key: 'name', label: 'Name', half: true }, { key: 'institution', label: 'School or organization', half: true }, ...more] }] });
const honors = (key, name, one) => ({
	name,
	fields: [{ key, type: 'list', one, title: (x) => [x.year, x.title, x.detail].filter(Boolean).join(' · '), fields: [
		{ key: 'title', label: 'Name' },
		{ key: 'year', label: 'Year', half: true },
		{ key: 'detail', label: 'Details', half: true, hint: '2nd place, Composer in residence, …' },
		{ key: 'pieces', label: 'Pieces', type: 'pieces' },
		{ key: 'shortResume', label: 'Also in the one-page résumé', type: 'yes' }
	] }]
});

export const sections = [
	{ name: 'Personal', fields: [{ key: 'personal', type: 'group', fields: [
		{ key: 'name', label: 'Name', half: true },
		{ key: 'roles', label: 'Under the name', half: true, hint: 'Composer, Pianist, Artist' },
		{ key: 'email', label: 'Email', half: true },
		{ key: 'phone', label: 'Phone', half: true },
		{ key: 'website', label: 'Website', half: true },
		{ key: 'pronouns', label: 'Pronouns', half: true },
		{ key: 'street', label: 'Street address' },
		{ key: 'city', label: 'City', half: true },
		{ key: 'state', label: 'State', half: true },
		{ key: 'postalCode', label: 'ZIP code', half: true },
		{ key: 'country', label: 'Country of residence', half: true },
		{ key: 'birthDate', label: 'Date of birth', half: true, hint: 'YYYY-MM-DD. Many calls have an age limit.' },
		{ key: 'birthPlace', label: 'Place of birth', half: true },
		{ key: 'citizenship', label: 'Citizenship', half: true, hint: 'All of them, separated by commas.' },
		{ key: 'residency', label: 'Residency status', half: true, hint: 'Only if a call may ask for it.' },
		{ key: 'affiliation', label: 'Performing rights organization', half: true },
		{ key: 'notes', label: 'Anything else applications ask for', type: 'area' }
	] }] },
	{ name: 'Work', fields: [{ key: 'work', type: 'list', one: 'job', title: (x) => [x.title, x.organization].filter(Boolean).join(', '), fields: [
		{ key: 'title', label: 'Title', half: true },
		{ key: 'organization', label: 'Organization', half: true },
		{ key: 'years', label: 'Years', half: true },
		{ key: 'detail', label: 'Details' }
	] }] },
	{ name: 'Education', fields: [{ key: 'education', type: 'list', one: 'school', title: (x) => x.school, fields: [
		{ key: 'school', label: 'School' },
		{ key: 'degrees', label: 'Degrees' },
		{ key: 'graduated', label: 'Graduated', half: true, hint: 'YYYY-MM' },
		{ key: 'gpa', label: 'GPA', half: true },
		{ key: 'honors', label: 'Honors', type: 'area' }
	] }] },
	honors('awards', 'Awards and scholarships', 'award'),
	honors('festivals', 'Festivals, residencies, and conferences', 'festival'),
	{ name: 'Pieces in the résumés', fields: [{ key: 'selectedWorks', type: 'group', fields: [
		{ key: 'onePage', label: 'One page', type: 'pieces' },
		{ key: 'twoPages', label: 'Two pages', type: 'pieces', hint: 'The full résumé has every piece.' }
	] }] },
	people('compositionTeachers', 'Composition teachers'),
	people('masterClasses', 'Lessons and master classes'),
	people('pianoTeachers', 'Piano teachers'),
	people('conducting', 'Conducting', [{ key: 'detail', label: 'Details', hint: 'The pieces you conducted.' }])
];
