<!-- A text box with bold, italic, lists, alignment and links. The text only changes when something is typed or pressed. -->
<script>
	import { tick } from 'svelte';
	import { clean, fromStored } from './tools.js';

	export let value = '';
	export let set;
	export let label;
	/** One line of text inside another: no lists or alignment. */
	export let inline = false;
	/** Offers headings, for articles. */
	export let heading = false;

	let box;
	let last;
	let on = {};
	let linking = false;
	let address = '';
	let addressBox;
	let place;

	$: if (box && (value ?? '') !== last) {
		last = value ?? '';
		box.innerHTML = fromStored(last, { inline, heading });
	}
	function changed() {
		last = clean(box.innerHTML, { inline, heading });
		set(last || undefined);
		look();
	}
	const blocks = 'p, div, li, h2';
	const lineAt = () => {
		const node = getSelection().anchorNode;
		const line = (node?.nodeType === 1 ? node : node?.parentElement)?.closest(blocks);
		return line && line !== box && box.contains(line) ? line : null;
	};
	/** Starts an empty box with a real paragraph. */
	function begin() {
		document.execCommand('defaultParagraphSeparator', false, 'p');
		if (box.textContent.trim() || box.querySelector(blocks)) return;
		box.innerHTML = '<p><br></p>';
		getSelection().collapse(box.firstChild, 0);
	}
	function look() {
		const selection = getSelection();
		if (!box || !selection.anchorNode || !box.contains(selection.anchorNode)) return;
		const is = (name) => document.queryCommandState(name);
		const start = selection.anchorNode.nodeType === 1 ? selection.anchorNode : selection.anchorNode.parentElement;
		on = { bold: is('bold'), italic: is('italic'), insertUnorderedList: is('insertUnorderedList'), insertOrderedList: is('insertOrderedList'), justifyCenter: is('justifyCenter'), justifyRight: is('justifyRight'), justifyFull: is('justifyFull'), heading: !!start.closest('h2'), rtl: !!start.closest('[dir="rtl"]'), link: !!start.closest('a') };
		on.justifyLeft = !on.justifyCenter && !on.justifyRight && !on.justifyFull;
	}
	function run(name, extra) {
		box.focus();
		document.execCommand('styleWithCSS', false, false);
		document.execCommand('defaultParagraphSeparator', false, 'p');
		document.execCommand(name, false, extra);
		changed();
	}
	function turn() {
		const range = getSelection().rangeCount ? getSelection().getRangeAt(0) : null;
		if (!range || !box.contains(range.startContainer)) return;
		if (!lineAt()) run('formatBlock', 'p');
		const rtl = !on.rtl;
		const selected = getSelection().getRangeAt(0);
		// The lines themselves: browsers sometimes put a list inside a paragraph.
		for (const line of box.querySelectorAll(blocks))
			if (!line.querySelector(blocks) && selected.intersectsNode(line)) {
				line.style.textAlign = '';
				rtl ? line.setAttribute('dir', 'rtl') : line.removeAttribute('dir');
			}
		changed();
	}
	async function link() {
		const selection = getSelection();
		if (!selection.rangeCount || !box.contains(selection.anchorNode)) return;
		const start = selection.anchorNode.nodeType === 1 ? selection.anchorNode : selection.anchorNode.parentElement;
		const old = start.closest('a');
		if (old) selection.selectAllChildren(old);
		place = getSelection().getRangeAt(0).cloneRange();
		address = old?.getAttribute('href') ?? '';
		linking = true;
		await tick();
		addressBox.focus();
	}
	function finishLink() {
		linking = false;
		box.focus();
		const selection = getSelection();
		selection.removeAllRanges();
		selection.addRange(place);
		let url = address.trim();
		if (!url) return run('unlink');
		if (!/^(https?:|mailto:|\/)/.test(url)) url = url.includes('@') ? `mailto:${url}` : `https://${url}`;
		if (place.collapsed) run('insertHTML', `<a href="${url.replace(/"/g, '%22')}">${url.replace(/[<&]/g, '')}</a>`);
		else run('createLink', url);
	}
	function paste(event) {
		event.preventDefault();
		const html = event.clipboardData.getData('text/html');
		const text = event.clipboardData.getData('text/plain').replace(/&/g, '&amp;').replace(/</g, '&lt;');
		let result = html ? clean(html, { inline, heading }) : fromStored(text, { inline });
		// A few words stay in the paragraph they are pasted into.
		if (/^<p>(?:(?!<\/?p\b).)*<\/p>$/s.test(result)) result = result.slice(3, -4);
		run('insertHTML', result);
	}
	const lines = { justifyLeft: 'M3 4.5h14M3 8.5h8M3 12.5h14M3 16.5h8', justifyCenter: 'M3 4.5h14M6 8.5h8M3 12.5h14M6 16.5h8', justifyRight: 'M3 4.5h14M9 8.5h8M3 12.5h14M9 16.5h8', justifyFull: 'M3 4.5h14M3 8.5h14M3 12.5h14M3 16.5h14' };
	const names = { justifyLeft: 'Align left', justifyCenter: 'Center', justifyRight: 'Align right', justifyFull: 'Justify: both edges straight' };
</script>

<svelte:document on:selectionchange={look} />

<div class="rich" class:inline>
	<!-- Pressing a button keeps the text selected. -->
	<!-- svelte-ignore a11y_no_static_element_interactions -->
	<div class="bar" on:mousedown={(e) => e.target.closest('button') && e.preventDefault()}>
		<button type="button" title="Bold" aria-label="Bold" aria-pressed={!!on.bold} on:click={() => run('bold')}><b>B</b></button>
		<button type="button" title="Italic" aria-label="Italic" aria-pressed={!!on.italic} on:click={() => run('italic')}><i>I</i></button>
		{#if heading}<button type="button" title="Heading" aria-label="Heading" aria-pressed={!!on.heading} on:click={() => run('formatBlock', on.heading ? 'p' : 'h2')}>H</button>{/if}
		<button type="button" title="Link" aria-label="Link" aria-pressed={!!on.link} on:click={link}><svg viewBox="0 0 20 20"><path d="M8.5 11.5a3.2 3.2 0 0 0 4.6 0l2.6-2.6a3.25 3.25 0 0 0-4.6-4.6l-1 1M11.5 8.5a3.2 3.2 0 0 0-4.6 0l-2.6 2.6a3.25 3.25 0 0 0 4.6 4.6l1-1" /></svg></button>
		{#if !inline}
			<span></span>
			<button type="button" title="Bullets" aria-label="Bullets" aria-pressed={!!on.insertUnorderedList} on:click={() => run('insertUnorderedList')}><svg viewBox="0 0 20 20"><path d="M8 5h9M8 10h9M8 15h9" /><circle cx="4" cy="5" r="1.1" /><circle cx="4" cy="10" r="1.1" /><circle cx="4" cy="15" r="1.1" /></svg></button>
			<button type="button" title="Numbers" aria-label="Numbers" aria-pressed={!!on.insertOrderedList} on:click={() => run('insertOrderedList')}><small>1.</small></button>
			<span></span>
			{#each Object.keys(lines) as name}<button type="button" title={names[name]} aria-label={names[name]} aria-pressed={!!on[name]} on:click={() => run(name)}><svg viewBox="0 0 20 20"><path d={lines[name]} /></svg></button>{/each}
			<button type="button" class="wide" title="Right to left, for Farsi" aria-pressed={!!on.rtl} on:click={turn}>Farsi</button>
		{/if}
	</div>
	{#if linking}
		<form class="link" on:submit|preventDefault={finishLink}>
			<!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
			<input placeholder="https://… (leave empty to remove the link)" aria-label="Link address" bind:this={addressBox} bind:value={address} on:keydown={(e) => e.key === 'Escape' && (linking = false)} />
			<button class="button">Apply</button>
		</form>
	{/if}
	<div class="box" contenteditable="true" role="textbox" tabindex="0" aria-multiline="true" aria-label={label} bind:this={box} on:input={changed} on:paste={paste} on:focus={begin}></div>
</div>

<style>
	.rich { border: 1px solid var(--line); border-radius: 0.6rem; background: var(--field); transition: border-color 0.2s; }
	.rich:focus-within { border-color: #ffffff60; }
	.bar { display: flex; flex-wrap: wrap; align-items: center; gap: 0.15rem; padding: 0.3rem; border-bottom: 1px solid var(--line); }
	.bar button { display: grid; place-items: center; min-width: 2rem; height: 2rem; border-radius: 0.4rem; color: #cfcdca; }
	.bar button:hover { background: #ffffff14; }
	.bar button[aria-pressed='true'] { background: #ffffff2b; color: #fff; }
	.bar b { font-weight: 800; }
	.bar i { font-family: Georgia, serif; font-size: 1.05rem; }
	.bar span { width: 1px; height: 1.2rem; margin: 0 0.3rem; background: var(--line); }
	.wide { padding: 0 0.6rem; font-size: 0.82rem; }
	svg { width: 1.15rem; fill: none; stroke: currentColor; stroke-width: 1.5; stroke-linecap: round; stroke-linejoin: round; }
	circle { fill: currentColor; stroke: none; }
	.link { display: flex; gap: 0.5rem; padding: 0.5rem; border-bottom: 1px solid var(--line); }
	.box { min-height: 11rem; max-height: 32rem; overflow-y: auto; padding: 0.9rem 1rem; outline: none; line-height: 1.7; overflow-wrap: break-word; }
	.inline .box { min-height: 3.5rem; padding: 0.6rem 0.8rem; }
	.box :global(p + *), .box :global(ul + *), .box :global(ol + *) { margin-top: 1em; }
	.box :global(h2) { margin-bottom: 0.4em; font-size: 1.2rem; }
	.box :global(ul), .box :global(ol) { padding-inline-start: 1.4em; }
	.box :global(b) { font-weight: 700; color: #fff; }
	.box :global([dir='rtl']) { line-height: 2; }
</style>
