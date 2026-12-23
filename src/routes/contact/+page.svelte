<script lang="ts">
  import StagePage from '$lib/components/StagePage.svelte';
  // Contact page content
  import { onMount } from 'svelte';
  import { pushState, replaceState } from '$app/navigation';
  import MusicPieceDropdown from '$lib/components/MusicPieceDropdown.svelte';
  import { page } from '$app/stores';
  import { get } from 'svelte/store';
  import { loadMusic } from '$lib/homeData';
  
  let submitted = false;
  let sending = false;
  let errorMsg = '';
  let messageType = '';
  let selectedPiece: any = null;
  
  // Form data for different message types
  let musicCommissionData = {
    duration: '',
    estimatedDate: '',
    instrumentation: '',
    performer: '',
    performanceLocation: ''
  };
  
  let artCommissionData = {
    dateNeeded: '',
    size: '',
    delivery: ''
  };
  
  let performanceNoticeData = {
    date: '',
    location: '',
    performer: ''
  };
  
  let scorePurchaseData = {
    purchaseType: ''
  };
  
  // Browser history management
  let hasNavigatedToForm = false;

  // --- Preselect message type and piece from URL params ---
  $: urlParams = get(page).url.searchParams;
  $: preselectedType = urlParams.get('type');
  $: preselectedPiece = urlParams.get('piece');
  
  // Captured values that can be cleared after user interaction
  let capturedType: string | null = null;
  let capturedPiece: string | null = null;

  // Load music data for preselection
  let allMusic: any[] = [];

  // The piece the visitor came from, for messages that have no piece menu
  $: linkedPiece = allMusic.find((piece) => piece.id === capturedPiece);
  $: linkedName = linkedPiece ? `${linkedPiece.title}${linkedPiece.for ? ` for ${linkedPiece.for}` : ''}` : '';

  // Reactive preselection when data is loaded
  $: if (allMusic.length > 0 && capturedPiece && !selectedPiece && 
         ((capturedType === 'scorePurchase' || messageType === 'scorePurchase') || 
          (capturedType === 'performanceNotice' || messageType === 'performanceNotice'))) {
    const foundPiece = allMusic.find(piece => piece.id === capturedPiece);
    if (foundPiece) {
      // Add a small delay to ensure the dropdown component is ready
      setTimeout(() => {
        selectedPiece = foundPiece;
      }, 100);
    }
  }

  async function loadMusicData() {
    try {
      allMusic = await loadMusic();
    } catch (error) {
      console.error('Error loading music data:', error);
    }
  }

  onMount(() => {
    // Capture URL parameters once on load
    capturedType = preselectedType;
    capturedPiece = preselectedPiece;

    // Load music data for preselection
    loadMusicData();

    // Hide the fax honeypot field with JavaScript
    const faxField = document.querySelector('input[name="fax"]') as HTMLInputElement;
    if (faxField) {
      faxField.style.display = 'none';
    }

    // Preselect message type if present in URL
    if (capturedType && !messageType) {
      messageType = capturedType;
      // Mark as already navigated to form since we're loading directly into it
      hasNavigatedToForm = true;
      // Load reCAPTCHA when form is actually used
      // loadRecaptcha();
    }

    // Handle browser back button
    const handlePopState = (event: PopStateEvent) => {
      if (messageType && hasNavigatedToForm) {
        // If we're on the form and back is pressed, go back to message type selection
        event.preventDefault();
        clearMessageType();
        // Update URL without adding to history using SvelteKit's replaceState
        replaceState(window.location.pathname, { replace: true });
      }
    };

    window.addEventListener('popstate', handlePopState);

    return () => {
      window.removeEventListener('popstate', handlePopState);
    };
  });

  // Function to handle message type selection
  function selectMessageType(type: string) {
    submitted = false;
    errorMsg = '';
    messageType = type;
    // The piece from the link is kept, so it fills in whichever form is chosen
    capturedType = null;
    selectedPiece = null;
    if (!hasNavigatedToForm) {
      // When message type is selected, add to history
      pushState(window.location.pathname, { replace: false });
      hasNavigatedToForm = true;
    }
    // Load reCAPTCHA when form is actually used
    // loadRecaptcha();
  }

  // Function to clear message type
  function clearMessageType() {
    messageType = '';
    capturedType = null;
    selectedPiece = null;
    if (hasNavigatedToForm) {
      hasNavigatedToForm = false;
    }
  }
  

  // Hide honeypot when form is rendered
  $: if (messageType) {
    // Hide fax field when form is rendered
    setTimeout(() => {
      const faxField = document.querySelector('input[name="fax"]') as HTMLInputElement;
      if (faxField) {
        faxField.style.display = 'none';
      }
    }, 0);
    
    // Also hide it after a longer delay to ensure it's hidden even if form loads slowly
    setTimeout(() => {
      const faxField = document.querySelector('input[name="fax"]') as HTMLInputElement;
      if (faxField) {
        faxField.style.display = 'none';
      }
    }, 100);
  }

  // Load reCAPTCHA only when form is actually used
  function loadRecaptcha() {
    if (!document.querySelector('script[src*="recaptcha"]')) {
      const script = document.createElement('script');
      script.src = 'https://www.google.com/recaptcha/api.js';
      script.async = true;
      script.defer = true;
      document.head.appendChild(script);
    }
  }

  function getSelectedPieceString() {
    if (selectedPiece) {
      return `${selectedPiece.title} ${selectedPiece.for ? `for ${selectedPiece.for}` : selectedPiece.format ? `(${selectedPiece.format})` : ''}`;
    }
    return '';
  }

  function getPieceString() {
    if (selectedPiece) {
      return selectedPiece.id;
    }
    return '';
  }

  async function handleSubmit(event: Event) {
    const form = event.target as HTMLFormElement;
    const formData = new FormData(form);

    // The piece menu isn't a real form field, so the browser can't require it.
    if ((messageType === 'performanceNotice' || messageType === 'scorePurchase') && !selectedPiece) {
      errorMsg = 'Please choose a piece.';
      return;
    }
    
    // Get reCAPTCHA token
    //TODO: Uncomment this when before production
    // const recaptchaToken = (window as any).grecaptcha?.getResponse();
    // if (!recaptchaToken) {
    //   errorMsg = "Please complete the reCAPTCHA verification.";
    //   return;
    // }
    
    const url = "https://script.google.com/macros/s/AKfycbzAnaEDN39XCkW1oJ9rHbXHZ8Z01YMn73GmhdJ1AWno48M5KtcVhxHyoprkOfzFx8nr/exec";
    
    // Convert FormData to JSON string
    const formDataObj: Record<string, string> = {};
    for (const [key, value] of formData.entries()) {
      formDataObj[key] = value.toString();
    }
    
    // Add message type and conditional data
    formDataObj.messageType = messageType;
    
    if (messageType === 'musicCommission') {
      Object.assign(formDataObj, musicCommissionData);
    } else if (messageType === 'artCommission') {
      Object.assign(formDataObj, artCommissionData);
    } else if (messageType === 'performanceNotice') {
      Object.assign(formDataObj, performanceNoticeData);
      formDataObj.selectedPiece = getSelectedPieceString();

    } else if (messageType === 'scorePurchase') {
      Object.assign(formDataObj, scorePurchaseData);
      formDataObj.selectedPiece = getSelectedPieceString();
    }
    
    // Add reCAPTCHA token
    //TODO: Uncomment this when before production
    // formDataObj.recaptchaToken = recaptchaToken;
    
    const jsonData = JSON.stringify(formDataObj);
    
    try {
      sending = true;
      errorMsg = '';
      const response = await fetch(url, {
        redirect: "follow",
        method: "POST",
        body: jsonData,
        headers: {
          "Content-Type": "text/plain;charset=utf-8",
        },
      });
      const result = await response.json();
      if (result.status === "success") {
        submitted = true;
        form.reset();
        // Reset all data
        clearMessageType();
        capturedPiece = null;
        musicCommissionData = { duration: '', estimatedDate: '', instrumentation: '', performer: '', performanceLocation: '' };
        artCommissionData = { dateNeeded: '', size: '', delivery: '' };
        performanceNoticeData = { date: '', location: '', performer: '' };
        scorePurchaseData = { purchaseType: '' };
      } else {
        errorMsg = result.error || "There was an error with the submitted form. Please try again.";
      }
      sending = false;
    } catch (error) {
      sending = false;
      errorMsg = "There was an error submitting the form. Please try again.";
      console.error(error);
    }
  }

  // The colors are the stage lights used across the site.
  const types: Record<string, { name: string; note: string; light: string }> = {
    musicCommission: { name: 'Music commission', note: 'A new piece, or a collaboration', light: '#b592ff' },
    artCommission: { name: 'Art commission', note: 'A drawing, a design, or a collaboration', light: '#ff8370' },
    performanceNotice: { name: 'Performance notice', note: "You're performing my music. Tell me about it!", light: '#45d1b8' },
    scorePurchase: { name: 'Score purchase', note: 'Scores and parts', light: '#f5b83d' },
    general: { name: 'Anything else', note: 'Questions, ideas, or just hello', light: '#6fb4ff' }
  };
  $: type = types[messageType];
</script>

<svelte:head>
  <title>Contact - Sina Karachiani</title>
  <meta name="description" content="Contact Sina Karachiani for commissions, collaborations, performances, or questions." />
</svelte:head>

<StagePage glow={0.33} beams={[type?.light ?? '#6fb4ff', '#b592ff']} accent={['#cbabff', '#7089f7']}>
  <div class="drawing" aria-hidden="true"><img src="/images/art/artwork-11-2000.webp" srcset="/images/art/artwork-11-1200.webp 900w, /images/art/artwork-11-2000.webp 1500w" sizes="(max-width: 800px) 130vw, 66vw" alt="" width="1100" height="1467" /></div>
  <div class="side" class:writing={type}>
    <h1>Say hello</h1>
    {#if submitted && !messageType}
      <div role="status">
        <p class="lead">Thank you for your message! I'll get back to you soon.</p>
        <p class="after"><button type="button" class="quiet" on:click={() => (submitted = false)}>Send another message</button></p>
      </div>
    {:else if !type}
      <p class="lead">Want to collaborate or get in touch? What would you like to write about?</p>
      {#if linkedName}<p class="about">About <i>{linkedPiece.title}</i>{linkedPiece.for ? ` for ${linkedPiece.for}` : ''}</p>{/if}
      <ul>
        {#each Object.entries(types) as [key, t]}
          <li><button type="button" style={`--light:${t.light}`} on:click={() => selectMessageType(key)}><strong>{t.name}</strong><span>{t.note}</span></button></li>
        {/each}
      </ul>
    {:else}
      <p class="lead">Fill this in and I'll get back to you within 48 hours{messageType === 'scorePurchase' ? ' to complete the order' : ''}.</p>
      <form autocomplete="off" on:submit|preventDefault={handleSubmit}>
        <div class="kind"><h2>{type.name}</h2><button type="button" class="quiet" on:click={clearMessageType}>Change</button></div>
        {#if messageType === 'scorePurchase'}
          <p class="hint wide">Scores and parts are digital only (PDF). Printing and shipping aren't available, and not every piece has a score and parts ready.</p>
        {/if}

        <label>First name *<input name="firstName" type="text" required /></label>
        <label>Last name *<input name="lastName" type="text" required /></label>
        <label>Email *<input name="email" type="email" required /></label>
        <label>Phone (optional)<input name="phone" type="tel" placeholder="+1 (555) 123-4567" /></label>
        <label class="wide">Subject *<input name="subject" type="text" required value={messageType === 'general' && linkedName ? `About ${linkedName}` : ''} /></label>

        {#if messageType === 'musicCommission'}
          <label>Duration in minutes *<input type="number" min="0" step="any" bind:value={musicCommissionData.duration} required /></label>
          <label>Estimated performance date *<input type="text" bind:value={musicCommissionData.estimatedDate} required /></label>
          <label>Instrumentation *<input type="text" bind:value={musicCommissionData.instrumentation} required /></label>
          <label>Performer *<input type="text" bind:value={musicCommissionData.performer} required /></label>
          <label class="wide">Venue and location (optional)<input type="text" bind:value={musicCommissionData.performanceLocation} /></label>
        {:else if messageType === 'artCommission'}
          <label>Date needed *<input type="text" bind:value={artCommissionData.dateNeeded} required /></label>
          <label>Size *<input type="text" bind:value={artCommissionData.size} required /></label>
          <label class="wide">Delivery *<select bind:value={artCommissionData.delivery} required>
            <option value="">Select delivery type…</option>
            <option value="digital">Digital</option>
            <option value="physical">Physical</option>
            <option value="both">Both digital and physical</option>
          </select></label>
        {:else if messageType === 'performanceNotice'}
          <div class="wide picker" role="group" aria-label="Piece"><span>Piece *</span><MusicPieceDropdown bind:selectedPiece placeholder="Select a piece…" on:pieceCleared={() => (capturedPiece = null)} /></div>
          <label>Date *<input type="date" bind:value={performanceNoticeData.date} required /></label>
          <label>Performer *<input type="text" bind:value={performanceNoticeData.performer} required /></label>
          <label class="wide">Venue and location *<input type="text" bind:value={performanceNoticeData.location} required /></label>
        {:else if messageType === 'scorePurchase'}
          <div class="wide picker" role="group" aria-label="Piece"><span>Piece *</span><MusicPieceDropdown bind:selectedPiece placeholder="Select a piece…" on:pieceCleared={() => (capturedPiece = null)} /></div>
          <label class="wide">What do you need? *<select bind:value={scorePurchaseData.purchaseType} required>
            <option value="">Select purchase type…</option>
            <option value="score">Score only</option>
            <option value="parts">Parts only (if applicable)</option>
            <option value="both">Score and parts (if applicable)</option>
          </select></label>
        {/if}

        <label class="wide">Message *<textarea name="message" rows="6" required placeholder={messageType === 'musicCommission' || messageType === 'artCommission' ? 'Include any other details and requirements' : ''}></textarea></label>

        <!-- Two traps for spam robots. People never see them, and the Google script rejects messages that fill them in. -->
        <div class="trap" aria-hidden="true">
          <input type="text" name="website" tabindex="-1" autocomplete="off" />
          <input type="text" name="fax" tabindex="-1" autocomplete="off" />
        </div>
        {#if errorMsg}<p class="error wide" role="alert">{errorMsg}</p>{/if}
        <button type="submit" class="pill wide" disabled={sending}>{sending ? 'Sending…' : 'Send message'}</button>
      </form>
    {/if}
  </div>
</StagePage>

<style>
  /* The drawing stands in the dark on the left, and the words come forward on the right. */
  .drawing { position: absolute; top: 0; left: 0; bottom: 0; width: 46%; pointer-events: none; }
  .drawing img { position: sticky; top: 0; width: 100%; height: 100svh; object-fit: cover; object-position: 50% 100%; opacity: 0.85; --m: linear-gradient(to right, #000 55%, transparent), linear-gradient(transparent, #000 25%, #000 80%, transparent); -webkit-mask-image: var(--m); mask-image: var(--m); -webkit-mask-composite: source-in; mask-composite: intersect; mix-blend-mode: lighten; }
  .side { width: min(100%, 38rem); margin-left: auto; }
  .lead { margin-top: 1rem; font-size: 1.15rem; line-height: 1.6; color: #dddbd8; }
  .about { margin-top: 0.75rem; color: var(--dim); }
  .after { margin-top: 1.5rem; }

  ul { display: grid; gap: 0.75rem; margin-top: 2rem; }
  li button { width: 100%; padding: 1.05rem 1.3rem; border-radius: 0.9rem; background: linear-gradient(100deg, color-mix(in srgb, var(--light) 15%, #141317), #141317 75%); box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--light) 27%, #ffffff14); text-align: left; cursor: pointer; transition: box-shadow 0.25s, transform 0.25s ease-out; }
  li button:hover { box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--light) 65%, transparent), 0 0.75rem 3rem -1rem color-mix(in srgb, var(--light) 32%, transparent); transform: translateY(-2px); }
  li strong { display: block; font-size: 1.2rem; font-weight: 500; }
  li span { color: #cfcdca; }

  form { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 1.1rem 1rem; margin-top: 1.75rem; }
  .wide, .kind { grid-column: 1 / -1; }
  .kind { display: flex; align-items: center; justify-content: space-between; gap: 1rem; border-bottom: 1px solid var(--line); }
  .hint { color: #cfcdca; line-height: 1.6; }
  label, .picker > span { display: block; font-size: 0.95rem; color: #cfcdca; }
  input, select, textarea, .picker :global(button.w-full), .picker :global(input) { display: block; width: 100%; min-height: 2.9rem; margin-top: 0.4rem; padding: 0.6rem 0.95rem; border: 1px solid #ffffff38; border-radius: 0.65rem; background-color: rgb(20 20 24 / 0.82); color: #f4f3f1; font-size: 1rem; font-weight: 400; color-scheme: dark; box-shadow: none; transition: border-color 0.2s; }
  input::placeholder, textarea::placeholder { color: #8f8d93; }
  textarea { resize: vertical; }
  input:hover, select:hover, textarea:hover { border-color: #ffffff80; }
  input:focus, select:focus, textarea:focus { border-color: var(--light); outline: none; box-shadow: 0 0 0 1px var(--light); }
  option { background: #1a1a1d; }

  /* The piece menu was made for the light design. */
  .picker :global(button.w-full) { padding-right: 2.75rem; }
  .picker :global(button.right-2) { color: #cfcdca; }
  .picker :global(.max-h-60) { background: #17171a; border-color: #ffffff38; border-radius: 0.65rem; color: #f4f3f1; }
  .picker :global(.max-h-60 button), .picker :global(.max-h-60 input) { margin: 0; border: 0; border-radius: 0; background: none; }
  .picker :global(.max-h-60 input) { position: sticky; top: 0; background: #202024; }
  .picker :global(.max-h-60 button:hover), .picker :global(.max-h-60 button:focus) { background: #ffffff1a; outline: none; }
  .picker :global(.text-gray-600), .picker :global(.text-gray-500) { color: #a5a3a8; }

  .trap { position: absolute; left: -9999px; }
  .error { padding: 0.8rem 1rem; border-radius: 0.65rem; background: #ff837024; box-shadow: inset 0 0 0 1px #ff837080; }
  form .pill { min-height: 3.1rem; }
  .pill:disabled { opacity: 0.6; cursor: default; }

  @media (max-width: 1000px) {
    .drawing { bottom: auto; width: 100%; height: min(133vw, 46rem); }
    .drawing img { position: static; height: 100%; object-position: 50% 100%; --m: linear-gradient(transparent, #000 20%, #000 58%, transparent 84%), linear-gradient(#000, #000); }
    .side { margin: 0 auto; padding-top: min(92vw, 33rem); }
    /* With a form to fill in, the drawing makes way. */
    .writing { padding-top: 0; }
    .drawing:has(+ .writing) { opacity: 0.35; }
  }
  @media (max-width: 520px) { form { grid-template-columns: minmax(0, 1fr); } }
</style>
