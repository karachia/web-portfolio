<!-- Calls, grants and competitions: what is coming up, and everything about each one. The list is in the private folder. -->
<script>
	import { onMount } from 'svelte';
	import { written } from '$lib/catalog';
	import { agenda, capital, daysUntil, due, eligibleNames, feeInLine, feeOf, inWords, isOpen, isOver, left, markdown, ruleNames, showDate, statusNames, today, tuitionOf, weekday } from './opportunities.js';
	import Calendar from './Calendar.svelte';
	import { api } from './tools.js';

	export let music;
	export let say;

	let list;
	let statuses = [];
	let failed = '';
	let busy = false;
	let now = today();
	let selected = '';
	let panel;

	function take(answer) {
		list = answer.list;
		statuses = answer.statuses ?? [];
	}
	async function load() {
		now = today();
		if (busy) return;
		try {
			take(await api('opportunities'));
			failed = '';
		} catch (error) {
			failed = error.message;
		}
	}
	onMount(load);
	async function change(entry, body) {
		busy = true;
		try {
			take(await api('change-opportunity', { id: entry.id, ...body }));
			if (body.status) say(`${entry.name}: ${statusNames[body.status]}`);
		} catch (error) {
			say(error.message);
			list = list;
		} finally {
			busy = false;
		}
	}
	const tick = (entry, name, item, done) => change(entry, { tick: { list: name, text: item.text, done } });
	const open = (path) => api('open-private', { path }).catch((error) => say(error.message));
	function choose(id) {
		selected = id;
		shown = {};
		panel?.scrollTo(0, 0);
	}

	// ---- the list on the left
	const groups = { open: 'To do', sent: 'Sent', over: 'Closed' };
	let query = '';
	let type = '';
	let status = '';
	let eligible = '';
	$: types = [...new Set((list ?? []).map((x) => x.type).filter(Boolean))].sort();
	$: used = statuses.filter((s) => (list ?? []).some((x) => x.status === s));
	$: found = (list ?? []).filter((x) => (!type || x.type === type) && (!status || x.status === status) && (!eligible || x.eligible === eligible) && `${x.name} ${(x.proposals ?? []).map((p) => p.name).join(' ')} ${titles(x).join(' ')}`.toLowerCase().includes(query.trim().toLowerCase()));
	const groupOf = (x) => (isOpen(x) ? 'open' : isOver(x) ? 'over' : 'sent');
	$: sections = Object.keys(groups).map((g) => ({ name: groups[g], items: found.filter((x) => groupOf(x) === g).sort((a, b) => (due(a) || '9').localeCompare(due(b) || '9') || a.name.localeCompare(b.name)) })).filter((g) => g.items.length);
	const reset = () => ((query = ''), (type = status = eligible = ''));
	$: filtered = query || type || status || eligible;

	// ---- what's coming up
	$: coming = agenda(list ?? [], now);
	$: spans = [
		{ name: 'Overdue', items: coming.filter((d) => daysUntil(d.date, now) < 0) },
		{ name: 'Next 7 days', items: coming.filter((d) => between(d, 0, 7)) },
		{ name: 'Next 30 days', items: coming.filter((d) => between(d, 8, 30)) },
		{ name: 'Later', items: coming.filter((d) => daysUntil(d.date, now) > 30) }
	].filter((s) => s.items.length);
	const between = (d, from, to) => daysUntil(d.date, now) >= from && daysUntil(d.date, now) <= to;
	$: nextUp = (list ?? []).filter((x) => isOpen(x) && x.deadline && daysUntil(x.deadline, now) >= 0).sort((a, b) => a.deadline.localeCompare(b.deadline))[0];

	// ---- one opportunity
	$: entry = list?.find((x) => x.id === selected);
	const pieceOf = (id) => music.find((p) => p.id === id);
	const idsOf = (x) => [...new Set([...(x.pieces ?? []), ...x.submissions.flatMap((s) => s.pieces)])];
	const titles = (x) => idsOf(x).map((id) => pieceOf(id)?.title ?? id);
	const rulesOf = (x) => Object.entries(x.rules).filter(([key]) => key !== 'fees' && key !== 'tuition' && !(x.eligibility?.length && (key === 'age' || key === 'residence'))).map(([key, value]) => [ruleNames[key] ?? capital(key), value === true ? 'Yes' : value === false ? 'No' : value]);
	/** Texts that are open, by path. */
	let shown = {};
	async function show(file) {
		if (shown[file.path] !== undefined) return (shown = { ...shown, [file.path]: undefined });
		try {
			const { text } = await api(`private-text?path=${encodeURIComponent(file.path)}`);
			shown = { ...shown, [file.path]: text === null ? '<p>This file is gone.</p>' : /\.txt$/i.test(file.path) ? `<pre>${text.replace(/&/g, '&amp;').replace(/</g, '&lt;')}</pre>` : markdown(text) };
		} catch (error) {
			say(error.message);
		}
	}
</script>

<svelte:window on:focus={load} />

{#if list}
	<div class="split">
		<aside>
			<div class="top">
				<button type="button" class="overview" aria-current={!entry} on:click={() => choose('')}>Coming up</button>
				<input type="search" placeholder="Search {list.length} opportunities" aria-label="Search opportunities" bind:value={query} />
				<div class="filters">
					<select aria-label="Type" class:on={type} bind:value={type}><option value="">Any type</option>{#each types as t}<option value={t}>{capital(t)}</option>{/each}</select>
					<select aria-label="Status" class:on={status} bind:value={status}><option value="">Any status</option>{#each used as s}<option value={s}>{statusNames[s]}</option>{/each}</select>
					<select aria-label="Eligibility" class="wide" class:on={eligible} bind:value={eligible}><option value="">Any eligibility</option>{#each Object.entries(eligibleNames) as [key, name]}<option value={key}>{name}</option>{/each}</select>
				</div>
				{#if filtered}<p class="hint">{found.length} of {list.length} <button type="button" class="text" on:click={reset}>Show all</button></p>{/if}
			</div>
			<div class="list">
				{#each sections as group (group.name)}
					<h2 class="dim">{group.name}</h2>
					<ul>
						{#each group.items as x (x.id)}
							<li>
								<button type="button" aria-current={x.id === selected} on:click={() => choose(x.id)}>
									<b>{x.name}</b>
									<small>
										<i class="dot {x.eligible}" title={eligibleNames[x.eligible]}></i>
										{statusNames[x.status]}{isOpen(x) ? ` · ${x.deadline ? showDate(x.deadline) : x.expected ? `about ${showDate(x.expected)}` : 'No date yet'}` : ''}
									</small>
								</button>
							</li>
						{/each}
					</ul>
				{:else}<p class="hint none">Nothing matches.</p>{/each}
			</div>
			<div class="bottom"><Calendar {list} {say} /></div>
		</aside>

		<div class="work" bind:this={panel}>
			{#if failed}<p class="problem" role="alert">{failed}</p>{/if}
			{#if entry}
				<article>
					<header>
						<p class="dim">{[capital(entry.type || 'opportunity'), entry.amount].filter(Boolean).join(' · ')}</p>
						<h1>{entry.name}</h1>
						<div class="row">
							<select aria-label="Status of {entry.name}" value={entry.status} disabled={busy} on:change={(e) => change(entry, { status: e.currentTarget.value })}>{#each statuses as s}<option value={s}>{statusNames[s]}</option>{/each}</select>
							{#if entry.eligible}<span class="flag {entry.eligible}">{eligibleNames[entry.eligible]}</span>{/if}
							{#if entry.link}<a class="button" href={entry.link} target="_blank" rel="noopener">Website</a>{/if}
							{#if entry.folder}<button type="button" class="button" on:click={() => open(entry.folder)}>Open folder</button>{/if}
						</div>
					</header>

					<section class="card when">
						{#if entry.deadline}
							<b>{showDate(entry.deadline, { long: true })}</b>
							<span class="dim">{weekday(entry.deadline)}{#if entry.time}, {entry.time}{/if}</span>
							{#if isOpen(entry)}<em class:soon={daysUntil(entry.deadline, now) <= 14}>{inWords(daysUntil(entry.deadline, now))}{daysUntil(entry.deadline, now) > 1 ? ' left' : ''}</em>{/if}
						{:else if entry.expected}<b>About {showDate(entry.expected, { long: true })}</b><span class="dim">Going by last year. The real date isn't published yet.</span>
						{:else}<b>No deadline yet</b>{/if}
						<p class="costs"><span><span class="dim">Application fee</span> {feeOf(entry)}</span>{#if tuitionOf(entry)}<span><span class="dim">Tuition</span> {tuitionOf(entry)}</span>{/if}</p>
					</section>

					{#if entry.requirements?.length}
						<section class="card">
							<h2>What to prepare and send <span class="dim">{left(entry) ? `${left(entry)} left` : 'All done'}</span></h2>
							<ul class="ticks">{#each entry.requirements as r (r.text)}<li><label class:done={r.done}><input type="checkbox" checked={r.done} disabled={busy} on:change={(e) => tick(entry, 'requirements', r, e.currentTarget.checked)} />{r.text}</label></li>{/each}</ul>
						</section>
					{/if}

					{#if idsOf(entry).length || entry.proposals.length}
						<section class="card">
							<h2>{isOpen(entry) ? 'Applying with' : 'Applied with'}</h2>
							<ul class="files">
								{#each idsOf(entry) as id}
									<li><div><span><b>{pieceOf(id)?.title ?? id}</b>{#if pieceOf(id)}<small>{written(pieceOf(id))}</small>{/if}</span><a class="text" href="https://sinakarachiani.com/music/{id}" target="_blank" rel="noopener">See the piece</a></div></li>
								{/each}
								{#each entry.proposals as p}
									<li>
										<div><span><b>{p.name}</b><small>Proposal for a new piece</small></span>{#if p.read}<button type="button" class="text" aria-expanded={shown[p.path] !== undefined} on:click={() => show(p)}>{shown[p.path] === undefined ? 'Read' : 'Close'}</button><button type="button" class="text" on:click={() => open(p.path)}>Open</button>{/if}</div>
										{#if shown[p.path] !== undefined}<div class="reading">{@html shown[p.path]}</div>{/if}
									</li>
								{/each}
							</ul>
						</section>
					{/if}

					{#if entry.files.length}
						<section class="card">
							<h2>Drafts, answers and files</h2>
							<ul class="files">
								{#each entry.files as f (f.path)}
									<li>
										<div><span><b>{f.name.replace(/\.(md|txt)$/, '')}</b></span>{#if f.read}<button type="button" class="text" aria-expanded={shown[f.path] !== undefined} on:click={() => show(f)}>{shown[f.path] === undefined ? 'Read' : 'Close'}</button>{/if}{#if f.open}<button type="button" class="text" on:click={() => open(f.path)}>Open</button>{/if}</div>
										{#if shown[f.path] !== undefined}<div class="reading">{@html shown[f.path]}</div>{/if}
									</li>
								{/each}
							</ul>
						</section>
					{/if}

					{#if entry.eligibility?.length}
						<section class="card">
							<h2>Eligibility</h2>
							<ul class="rules">{#each entry.eligibility as e}<li><i class="mark {e.ok}" role="img" aria-label={{ yes: 'Yes', check: 'To check', no: 'No' }[e.ok]}>{{ yes: '✓', check: '?', no: '✕' }[e.ok]}</i><span>{e.rule}{#if e.note}<small>{e.note}</small>{/if}</span></li>{/each}</ul>
						</section>
					{/if}

					{#if entry.dates?.length}
						<section class="card">
							<h2>Other dates</h2>
							<ul class="ticks">
								{#each entry.dates as d (d.date + d.text)}
									<li>
										{#if d.kind === 'todo'}<label class:done={d.done}><input type="checkbox" checked={d.done} disabled={busy} on:change={(e) => tick(entry, 'dates', d, e.currentTarget.checked)} /><span class="day">{showDate(d.date)}</span>{d.text}</label>
										{:else}<p class:done={d.date.length > 7 && d.date < now}><span class="day">{showDate(d.date)}</span>{d.text}</p>{/if}
									</li>
								{/each}
							</ul>
						</section>
					{/if}

					{#if entry.check.length}<section class="card"><h2>Still to find out</h2><ul class="plain">{#each entry.check as c}<li>{c}</li>{/each}</ul></section>{/if}
					{#if rulesOf(entry).length}<section class="card"><h2>Rules</h2><dl>{#each rulesOf(entry) as [name, value]}<dt>{name}</dt><dd>{value}</dd>{/each}</dl></section>{/if}
					{#if entry.notes}<section class="card"><h2>Notes</h2><p class="notes">{entry.notes}</p></section>{/if}
				</article>
			{:else}
				<article>
					<header><h1>Coming up</h1><p class="dim">{weekday(now)}, {showDate(now, { long: true })}</p></header>
					{#if nextUp}
						<button type="button" class="card next" on:click={() => choose(nextUp.id)}>
							<span><small class="dim">Next deadline</small><b>{nextUp.name}</b><small class="dim">{weekday(nextUp.deadline)}, {showDate(nextUp.deadline, { long: true })}{nextUp.time ? `, ${nextUp.time}` : ''} · {feeInLine(nextUp)}{tuitionOf(nextUp) ? ` · Tuition: ${tuitionOf(nextUp)}` : ''}</small></span>
							<span class="count"><b class:soon={daysUntil(nextUp.deadline, now) <= 14}>{inWords(daysUntil(nextUp.deadline, now))}</b>{#if left(nextUp)}<small class="dim">{left(nextUp)} {left(nextUp) === 1 ? 'thing' : 'things'} to do</small>{/if}</span>
						</button>
					{/if}
					{#each spans as span (span.name)}
						<section>
							<h2 class:late={span.name === 'Overdue'}>{span.name}</h2>
							<ul class="agenda">
								{#each span.items as d (d.entry.id + d.date + d.text)}
									<li class={d.kind}>
										<span class="day">{showDate(d.date)}<small>{d.date.length > 7 ? inWords(daysUntil(d.date, now)) : ''}</small></span>
										{#if d.kind === 'todo'}<input type="checkbox" checked={false} disabled={busy} aria-label="Done: {d.text}" on:change={() => tick(d.entry, 'dates', d, true)} />{:else}<i aria-hidden="true"></i>{/if}
										<button type="button" on:click={() => choose(d.entry.id)}><b>{d.kind === 'deadline' ? d.entry.name : d.text}</b><small>{d.kind === 'deadline' ? `${d.text}${d.time ? `, ${d.time}` : ''} · ${feeInLine(d.entry)}${tuitionOf(d.entry) ? ` · Tuition: ${tuitionOf(d.entry)}` : ''}${left(d.entry) ? ` · ${left(d.entry)} to do` : ''}` : d.entry.name}</small></button>
									</li>
								{/each}
							</ul>
						</section>
					{:else}<p class="dim">Nothing is coming up.</p>{/each}
				</article>
			{/if}
		</div>
	</div>
{:else}<p class={failed ? 'problem' : 'dim empty'}>{failed || (list === null ? 'There is no opportunities.json in the private folder, or the folder isn\'t set up on this computer. See "Profile" in dashboard/README.md.' : '')}</p>{/if}

<style>
	.split { --yes: #7fd6a0; --check: #f0c36c; --no: #ff8a8a; }
	aside { display: flex; flex-direction: column; min-height: 0; border-right: 1px solid var(--line); background: #0f0f11; }
	.top { display: grid; gap: 0.5rem; padding: 0.9rem; border-bottom: 1px solid var(--line); }
	.bottom { padding: 0.7rem 1.1rem; border-top: 1px solid var(--line); }
	.filters { display: grid; grid-template-columns: 1fr 1fr; gap: 0.5rem; }
	.filters select { min-height: 2.1rem; padding-block: 0.3rem; font-size: 0.85rem; color: var(--dim); }
	.filters .on { border-color: #ffffff80; color: #f4f3f1; }
	.wide { grid-column: 1 / -1; }
	.list { flex: 1; min-height: 0; overflow-y: auto; padding: 0.3rem 0.5rem 1rem; }
	.list h2 { padding: 0.8rem 0.6rem 0.3rem; font-size: 0.8rem; }
	ul { list-style: none; }
	.list button, .overview { display: block; width: 100%; padding: 0.5rem 0.6rem; border-radius: 0.6rem; text-align: left; line-height: 1.35; }
	.overview { font-weight: 500; }
	.list button:hover, .overview:hover { background: #ffffff0d; }
	[aria-current='true'] { background: #ffffff1f !important; }
	.list button:focus-visible { outline-offset: -2px; }
	b { font-weight: 500; }
	.list b { display: block; font-size: 0.9rem; }
	small { display: block; font-size: 0.8rem; color: var(--dim); }
	.dot { display: inline-block; width: 0.5rem; height: 0.5rem; margin-right: 0.2rem; border-radius: 50%; background: #ffffff40; }
	.dot.yes { background: var(--yes); }
	.dot.check { background: var(--check); }
	.dot.no { background: var(--no); }
	.none { padding: 0.8rem 0.6rem; }

	article { display: grid; gap: 0.9rem; max-width: 52rem; margin: auto; padding: 1.8rem 1.6rem 5rem; }
	h1 { font-size: 1.5rem; }
	header .row { margin-top: 0.9rem; }
	header select { width: auto; min-width: 9.5rem; min-height: 2.3rem; border-radius: 999px; padding-left: 1rem; font-size: 0.9rem; font-weight: 500; }
	.flag { padding: 0.35rem 0.9rem; border-radius: 999px; font-size: 0.88rem; font-weight: 500; }
	.flag.yes { background: #7fd6a01f; color: var(--yes); }
	.flag.check { background: #f0c36c1f; color: var(--check); }
	.flag.no { background: #ff8a8a1f; color: var(--no); }
	.card h2 { display: flex; justify-content: space-between; gap: 1rem; margin-bottom: 0.8rem; font-size: 1rem; }
	.card h2 span { font-weight: 400; font-size: 0.85rem; }
	.when { display: flex; flex-wrap: wrap; align-items: baseline; gap: 0.2rem 0.8rem; padding-block: 1rem; }
	.when b { font-size: 1.1rem; }
	.when em { margin-left: auto; font-style: normal; font-weight: 500; }
	.costs { display: flex; flex-wrap: wrap; gap: 0.2rem 1.6rem; width: 100%; }
	.costs .dim { margin-right: 0.35rem; }
	.soon { color: var(--check); }
	.ticks, .rules, .plain { display: grid; gap: 0.6rem; }
	.ticks label, .ticks p { display: flex; gap: 0.7rem; }
	.ticks label { cursor: pointer; }
	.ticks input { margin-top: 0.2rem; }
	.done { color: #83817d; }
	label.done { text-decoration: line-through; text-decoration-color: #ffffff40; }
	.day { flex: none; min-width: 4.6rem; color: var(--dim); font-variant-numeric: tabular-nums; }
	.rules li { display: flex; gap: 0.7rem; }
	.mark { flex: none; display: grid; place-items: center; width: 1.35rem; height: 1.35rem; margin-top: 0.05rem; border-radius: 50%; font-style: normal; font-size: 0.75rem; font-weight: 700; }
	.mark.yes { background: #7fd6a026; color: var(--yes); }
	.mark.check { background: #f0c36c26; color: var(--check); }
	.mark.no { background: #ff8a8a26; color: var(--no); }
	.plain li { padding-left: 1rem; text-indent: -1rem; }
	.plain li::before { content: '–'; display: inline-block; width: 1rem; text-indent: 0; color: var(--dim); }
	.files li + li { border-top: 1px solid var(--line); }
	.files li > div:first-child { display: flex; align-items: center; gap: 1rem; padding: 0.55rem 0; }
	.files li > div > span { flex: 1; min-width: 0; overflow-wrap: anywhere; }
	dl { display: grid; grid-template-columns: 9rem minmax(0, 1fr); gap: 0.5rem 1rem; }
	dt { color: var(--dim); }
	.notes { overflow-wrap: anywhere; }

	.reading { max-height: 36rem; margin: 0.2rem 0 0.9rem; padding: 1.1rem 1.3rem; overflow-y: auto; border-radius: 0.6rem; background: #0b0b0d; font-size: 0.92rem; line-height: 1.6; overflow-wrap: anywhere; }
	.reading :global(* + *) { margin-top: 0.7rem; }
	.reading :global(:is(h3, h4, h5, h6)) { margin-top: 1.3rem; font-weight: 600; font-size: 1rem; }
	.reading :global(h3) { margin-top: 0; font-size: 1.15rem; }
	.reading :global(:is(ul, ol)) { padding-left: 1.2rem; }
	.reading :global(ul) { list-style: disc; }
	.reading :global(li) { margin-top: 0.25rem; }
	.reading :global(li.in) { margin-left: 1.2rem; }
	.reading :global(:is(b, i, a, code, br, tr, td)) { margin-top: 0; }
	.reading :global(b) { font-weight: 600; }
	.reading :global(blockquote) { padding-left: 1rem; border-left: 2px solid #ffffff38; color: #cfcdca; }
	.reading :global(.table) { overflow-x: auto; }
	.reading :global(table) { border-collapse: collapse; }
	.reading :global(td) { padding: 0.4rem 0.9rem 0.4rem 0; border-top: 1px solid var(--line); vertical-align: top; }
	.reading :global(pre) { font: inherit; white-space: pre-wrap; }

	.next { display: flex; align-items: center; justify-content: space-between; gap: 1.5rem; margin-bottom: 0.6rem; text-align: left; transition: background 0.2s; }
	.next:hover { background: #1b1b1f; }
	.next b { display: block; font-size: 1.15rem; }
	.count { flex: none; text-align: right; }
	.count b { font-size: 1.5rem; line-height: 1.2; }
	section > h2 { font-size: 1rem; }
	.late { color: var(--no); }
	section:not(.card) { margin-top: 0.6rem; }
	.agenda { margin-top: 0.4rem; }
	.agenda li { display: grid; grid-template-columns: 6.2rem 1.05rem minmax(0, 1fr); align-items: center; gap: 0.8rem; border-top: 1px solid var(--line); }
	.agenda .day { color: inherit; }
	.agenda i { justify-self: center; width: 0.5rem; height: 0.5rem; border-radius: 50%; background: #ffffff59; }
	.agenda .deadline i { width: 0.7rem; height: 0.7rem; background: var(--check); }
	.agenda .result i { background: var(--yes); }
	.agenda button { padding: 0.65rem 0.4rem; text-align: left; line-height: 1.4; }
	.agenda button:hover b { text-decoration: underline; text-decoration-color: #ffffff60; text-underline-offset: 0.2em; }
	.agenda b { display: block; }
	.empty { padding: 3rem; text-align: center; }
	@media (max-width: 760px) {
		.split { grid-template-rows: 20rem minmax(0, 1fr); }
		article { padding-inline: 1rem; }
		.agenda li { grid-template-columns: 4.6rem 1.05rem minmax(0, 1fr); gap: 0.5rem; }
		dl { grid-template-columns: minmax(0, 1fr); gap: 0.1rem; }
		dd { margin-bottom: 0.6rem; }
	}
</style>
