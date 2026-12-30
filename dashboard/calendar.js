/**
 * Sends the dates of the Opportunities tab to a Google calendar, through scripts/OpportunitiesCalendar.js, which runs
 * in the owner's own Google account. It only goes one way. The address and the key are in admin.local.json.
 */
import crypto from 'crypto';
import fs from 'fs';
import { agenda, feeOf, isOpen, statusNames, today, tuitionOf } from './app/opportunities.js';

const address = /^https:\/\/script\.google\.com\/(a\/macros\/[\w.-]+|macros)\/s\/[\w-]+\/exec$/;
const hashOf = (value) => crypto.createHash('sha1').update(JSON.stringify(value)).digest('hex');
/** Google's numbers for orange, green, blue and grey. */
const colors = { deadline: '6', result: '10', other: '9', maybe: '8' };

/** The events that the calendar should have from today on. */
export function eventsOf(list, now = today()) {
	return agenda(list, now)
		.map((d) => ({ ...d, date: d.date.length === 7 ? `${d.date}-01` : d.date }))
		// While it isn't decided, what would follow from applying only gets in the way.
		.filter((d) => d.date >= now && !(d.entry.status === 'new' && /^if /i.test(d.text)))
		.map(({ entry, date, kind, text, time }) => {
			const deadline = kind === 'deadline';
			const todo = isOpen(entry) ? (entry.requirements ?? []).filter((r) => !r.done).map((r) => `• ${r.text}`) : [];
			const event = {
				id: deadline ? `${entry.id}|deadline` : `${entry.id}|${kind}|${text}`,
				date,
				title: deadline ? `${entry.deadline ? 'Due' : 'Probably due'}: ${entry.name}${/^\d/.test(time ?? '') ? `, ${time}` : ''}` : `${entry.name}: ${text}`,
				text: [
					statusNames[entry.status],
					deadline && time && !/^\d/.test(time) ? `Time: ${time}` : '',
					deadline ? `Application fee: ${feeOf(entry)}` : '',
					deadline && tuitionOf(entry) ? `Tuition: ${tuitionOf(entry)}` : '',
					deadline && todo.length ? `\nStill to do:\n${todo.join('\n')}` : '',
					entry.link ? `\n${entry.link}` : ''
				].filter(Boolean).join('\n'),
				color: entry.status === 'new' ? colors.maybe : colors[kind] ?? colors.other,
				remind: deadline
			};
			return { ...event, mark: hashOf(event) };
		});
}

export function makeCalendar({ settingsFile, scriptFile, write, Problem, getList, ask = fetch }) {
	const settings = () => (fs.existsSync(settingsFile) ? JSON.parse(fs.readFileSync(settingsFile, 'utf8')) : {});
	const keep = (change) => {
		const all = settings();
		all.calendar = { ...all.calendar, ...change };
		write(settingsFile, JSON.stringify(all, null, '\t') + '\n');
	};
	const show = (error = '') => ({ on: !!settings().calendar?.url, at: settings().calendar?.at ?? null, error });

	async function send(url, key, events) {
		let text;
		try {
			const answer = await ask(url, { method: 'POST', headers: { 'content-type': 'text/plain' }, body: JSON.stringify({ key, events }), signal: AbortSignal.timeout(290000) });
			text = await answer.text();
		} catch {
			throw new Problem("Google couldn't be reached. Check the internet connection, and try again.");
		}
		let result;
		try {
			result = JSON.parse(text);
		} catch {
			throw new Problem('Google answered with a page instead of the script. In Deploy > Manage deployments, "Who has access" must be "Anyone".');
		}
		if (result.error) throw new Problem(`Google Calendar: ${result.error}`);
	}

	/** One at a time, so two updates never add the same event twice. */
	let last = Promise.resolve();
	const inTurn = (work) => (last = last.then(work, work));

	return {
		/** The script with this dashboard's own key in it. */
		script() {
			if (!settings().calendar?.key) keep({ key: crypto.randomBytes(24).toString('hex') });
			return { code: fs.readFileSync(scriptFile, 'utf8').replace("'<key>'", `'${settings().calendar.key}'`) };
		},
		connect: ({ url }) =>
			inTurn(async () => {
				url = String(url ?? '').trim();
				if (!address.test(url)) throw new Problem('This isn\'t the address of a web app. It starts with https://script.google.com/macros/s/ and ends with /exec.');
				const key = settings().calendar?.key;
				if (!key) throw new Problem('Copy the script first.');
				const events = eventsOf(getList());
				await send(url, key, events);
				keep({ url, sent: hashOf(events), at: Date.now() });
				return show();
			}),
		/** Sends the dates when something changed since the last time. */
		update: ({ always } = {}) =>
			inTurn(async () => {
				const { url, key, sent } = settings().calendar ?? {};
				if (!url) return show();
				try {
					const events = eventsOf(getList());
					if (!always && hashOf(events) === sent) return show();
					await send(url, key, events);
					keep({ sent: hashOf(events), at: Date.now() });
					return show();
				} catch (error) {
					if (!(error instanceof Problem)) throw error;
					return show(error.message);
				}
			}),
		disconnect: () =>
			inTurn(async () => {
				const all = settings();
				delete all.calendar;
				write(settingsFile, JSON.stringify(all, null, '\t') + '\n');
				return show();
			})
	};
}
