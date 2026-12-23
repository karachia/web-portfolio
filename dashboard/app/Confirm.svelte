<!-- A question in the middle of the screen. "ask" answers with the "value" of the pressed button, or undefined. -->
<script>
	let box;
	let now = { title: '', text: '', buttons: [] };
	let done;
	export function ask(question) {
		now = question;
		box.returnValue = '';
		box.showModal();
		return new Promise((resolve) => (done = resolve));
	}
</script>

<dialog bind:this={box} on:close={() => done?.(box.returnValue || undefined)}>
	<h2>{now.title}</h2>
	{#if now.text}<p class="dim text">{now.text}</p>{/if}
	<div class="row end">
		<button type="button" class="button" on:click={() => box.close()}>{now.cancel ?? 'Cancel'}</button>
		{#each now.buttons as b}<button type="button" class="button {b.look ?? ''}" on:click={() => box.close(b.value)}>{b.label}</button>{/each}
	</div>
</dialog>

<style>
	.text { white-space: pre-line; font-size: inherit; text-decoration: none; }
	.text:hover { color: var(--dim); }
</style>
