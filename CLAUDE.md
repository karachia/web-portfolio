# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

Portfolio site for composer/artist Sina Karachiani (sinakarachiani.com): SvelteKit + Tailwind CSS 4, built as a static site and hosted on GitHub Pages. The repository is public.

**Cost constraint:** the domain is the only thing the owner pays for. Hosting stays on GitHub Pages, and any backend or third-party service must be free.

**No custom code for single pieces:** a piece added to `music.json` must render properly without code changes. When a piece needs something special, add a general field and document it in `music.template.json`.

Planned work is in `TODO.md`.

## Commands

```bash
npm run dev                 # dev server
npm run build               # static build into build/ (stops when the data has mistakes)
npm run preview             # serve the production build
npm run check               # svelte-kit sync + svelte-check
npm run lint                # prettier --check + eslint
npm run images              # make the web versions of new or changed pictures
npm run generate-sitemap    # rewrite static/sitemap.xml from music.json
```

There is no test suite. `check` passes with 0 errors and 0 warnings. `lint` doesn't pass: Prettier flags most files and ESLint reports 150+ errors, so compare against that baseline, and avoid `npm run format`, which would reformat nearly the whole repo.

## Deployment

Pushing to `main` deploys to production through `.github/workflows/deploy.yml` (Node 18, regenerates the sitemap, then builds). The workflow also triggers on pull requests to `main`, and its deploy job has no branch condition. While Settings > Pages > Source is "Deploy from a branch", GitHub also publishes the raw repo on every push, so the workflow waits for that to finish before deploying. The design before the 2026 redesign is kept in the `classic-design` branch.

## Architecture

**Content lives in JSON, not in routes.** Most changes are edits to `static/data/`:

- `music.json`: every composition. `music.template.json` explains every field; keep it current.
- `home.json`: which pieces the home page shows (fixed ones, random ones, recordings), its player and the dance film.
- `about.json`, `art.json`, `explore.json`: the milestones, the drawings, and the Explore page (the links page for social media).

The long and short bios are in `src/lib/bios.ts`.

`scripts/check-home-data.js` runs at the start of every build, from `svelte.config.js`. It stops the build on unknown piece ids, missing pictures and other mistakes in the data. Extend it when adding a field that can be filled in wrongly.

**Rendering is client-side.** `src/routes/+layout.js` sets `ssr = false`, so prerendered pages are shells and each page fetches its JSON in `onMount` (`src/lib/homeData.ts`). Per-page `<svelte:head>` tags are likewise only applied in the browser, so link previews always use the ones in `app.html`. Pieces are typed as `any`.

**Prerendered routes are listed explicitly.** `svelte.config.js` generates the `/music/<id>` entries from `music.json`. A new top-level page must be added to both the `entries` list there and `staticPages` in `scripts/generate-sitemap.js`.

**Components use Svelte 4 syntax on Svelte 5**: `export let`, `$:`, `on:click`, `<slot />`. No runes are used.

**Shared logic is in `src/lib/catalog.ts`**: everything playable for a piece (`sources`), streaming links, purchase links, search, and each category's light color. `StagePage` is the frame of the inner pages, and `StageDialog` that of every pop-up.

### Pictures

One original becomes every size the site needs. Originals go in `static/assets/originals/<section>/`, which git ignores, so they exist only on the owner's computer. `npm run images` writes WebP versions to `static/images/`, and those are committed. This doesn't happen on GitHub. Data files use the bare name (`"image": "orison"`), and code uses the helpers in `src/lib/images.ts`. Sizes and quality are in `src/lib/imageSizes.js`, and the guide is `scripts/IMAGES.md`.

### music.json

- `id` is the public URL (`/music/<id>`), and the other data files refer to it. Renaming one breaks links.
- Versions of one piece share the same `title` and are grouped by it.
- `category` must be one of `categoryOrder` in `src/routes/music/+page.svelte`.
- On the Recordings page, a piece with `recordings` is in the Discography, one with a video in Watch, and one with its own audio (`soundcloud` or `customRecording`) in Listen unless it's a release. The same piece can be in both Watch and Listen.
- Descriptions, custom sections and `legalNote` are rendered with `{@html}`. The wording about where a recording is hosted is there for legal reasons: don't change it.

### Scores

Purchase links open `https://payhip.com/buy?link=<productId>` in a new tab. Payhip's embed script always redirects the page, so don't bring it back. An option without a `productId` leads to the contact form.

`score.perusalPages` turns on the flip book. Its page images are not in this repo: `scripts/perusal-pages.js` makes them from a PDF, and they're hosted on Cloudflare at `perusalHost` in `catalog.ts`. See `scripts/README.md`.

### Contact form and Google Apps Script

`/contact` posts JSON to a deployed Google Apps Script web app, using `Content-Type: text/plain`. It accepts `?type=<messageType>&piece=<music id>` to preselect a form. Never submit the real form in tests.

`scripts/Apps Script.js` (contact form backend) and `scripts/ScorePurchased.js` (Payhip purchase webhook) are copies of scripts that run in Google Apps Script, with placeholder credentials. Editing them here does not change the live backend, so form field or message type changes must be made on both sides. reCAPTCHA is intentionally off.

### Motion

The owner tests in Safari. Animated pictures there need `will-change: filter, transform`, and `brightness(1)` instead of `none`, or they shift when hovered.
