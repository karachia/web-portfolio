<script lang="ts">
	import { createEventDispatcher } from 'svelte';
	import { fade, scale } from 'svelte/transition';
	import Icon from 'svelte-awesome';
	import eyeIcon from 'svelte-awesome/icons/eye';
	
    export let pieceId: string;
	export let isOpen: boolean = false;
	export let scoreData: any = null; // Now expects the full score object with payhipPage and scoreOptions
	export let pieceTitle: string = '';
	export let pieceFor: string = '';
	export let category: string = '';
	
	$: scores = scoreData?.scoreOptions || [];
	
	const dispatch = createEventDispatcher();
	
	$: scoreLabel = category?.toLowerCase() === 'solo' ? 'sheet music' : 'score';
	
	// Prevent background scrolling when modal is open
	$: if (typeof document !== 'undefined') {
		if (isOpen) {
			document.body.style.overflow = 'hidden';
		} else {
			document.body.style.overflow = '';
		}
	}
	
	function closeModal() {
		isOpen = false;
		dispatch('close');
	}
	
	function handleBackdropClick(event: MouseEvent) {
		if (event.target === event.currentTarget) {
			closeModal();
		}
	}
	
	function handleEscapeKey(event: KeyboardEvent) {
		if (event.key === 'Escape') {
			closeModal();
		}
	}
	
	function openPreview(previewUrl: string) {
		window.open(previewUrl, '_blank');
	}

    function getPieceString() {
        return pieceId;
    }
	
</script>

<svelte:window on:keydown={handleEscapeKey} />

{#if isOpen}
	<!-- Backdrop -->
	<div 
		class="modal-backdrop fixed inset-0 bg-black/85 flex items-center z-50 justify-center px-4 sm:px-8"
		on:click={handleBackdropClick}
		in:fade={{ duration: 200 }}
	>
		<!-- Modal Content -->
		<div 
			class="bg-white rounded-2xl shadow-2xl max-w-2xl w-full max-h-[90vh] flex flex-col"
			in:scale={{ duration: 200 }}
		>
			<!-- Header -->
			<div class="flex items-center justify-between p-6 border-gray-200 border-b flex-shrink-0">
				<h2 class="text-lg md:text-xl font-semibold text-zinc-800">
					{pieceTitle}{pieceFor ? ` for ${pieceFor}` : ''}

				</h2>

				<button
					on:click={closeModal}
					class="text-gray-400 hover:text-gray-600 transition-colors"
					aria-label="Close modal"
				>
					<svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
						<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"></path>
					</svg>
				</button>
			</div>
			
			<!-- Content -->
			<div class="flex-1 overflow-y-auto">
				<div class="p-6">
					<p class="text-sm text-gray-600 mb-6">
						Access the {scoreLabel} in PDF format. Print and shipping is <b>NOT</b> available.<br />Checkout opens in a new tab on Payhip.
					</p>
					
					{#if scores.length > 0}
						<div class="space-y-4">
							{#each scores as score, index}
							<div class="border border-gray-200 rounded-2xl p-4 hover:shadow-md transition-shadow">
								<div class="flex items-start justify-between">
									<div class="flex-1">
										<h3 class="text-lg font-semibold text-gray-900 mb-2">
											{score.name}
										</h3>
										<p class="text-2xl text-zinc-700 mb-3">
                                            {#if score.price}
												{score.price === 0 ? 'Free' : `$${score.price.toFixed(2)}`}
                                            {/if}
										</p>
										{#if !score.productId && !score.price}
											<p class="text-gray-500 text-xs mt-0 mb-3">Item and pricing are only available upon request.</p>
                                        {:else if !score.productId && score.price}
                                        <p class="text-gray-500 text-sm mt-0 mb-3">Item is only available upon request.</p>
                                        {/if}
										<div class="flex space-x-3">
											{#if score.preview}
												<button
													on:click={() => openPreview(score.preview)}
													class="inline-flex items-center px-4 py-2 border border-gray-300 rounded-xl shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
												>
													<Icon data={eyeIcon} class="w-4 h-4 mr-2" />
													Preview
												</button>
											{/if}
                                            {#if score.productId && score.price}
                                                <!-- Payhip no longer allows its checkout inside other sites -->
                                                <a
                                                href={`https://payhip.com/buy?link=${score.productId}`}
                                                target="_blank"
                                                rel="noopener"
                                                class="inline-flex items-center px-4 py-2 border border-transparent rounded-xl shadow-sm text-sm font-medium text-white bg-zinc-800 hover:bg-zinc-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-zinc-500 transition-colors duration-200"
                                                >
                                                Purchase
                                                </a>
                                            {:else}
                                                <button
                                                on:click={() => window.open(`/contact?type=scorePurchase&piece=${getPieceString()}`, '_blank')}
                                                class="inline-flex items-center px-4 py-2 border border-transparent rounded-xl shadow-sm text-sm font-medium text-white bg-zinc-800 hover:bg-zinc-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-zinc-500 transition-colors duration-200"
                                                >
                                                Contact Me
                                                </button>
                                            {/if}
										</div>
									</div>
								</div>
							</div>
						{/each}
						</div>
					{:else}
						<!-- The main score button should not even show if there are no options but this is just for safety  -->
						<div class="text-center py-8">
							<p class="text-gray-500">No scores currently available. Please contact me for more information.</p>
						</div>
					{/if}
                </div>
			</div>
		</div>
	</div>
{/if} 

<style>
	.modal-backdrop {
		/* Only apply safe area insets for top/bottom to extend backdrop behind system UI */
		/* Left/right padding is handled by Tailwind classes for proper modal spacing */
		padding-top: calc(env(safe-area-inset-top) + 1rem);
		padding-bottom: calc(env(safe-area-inset-bottom) + 1rem);
	}
</style>