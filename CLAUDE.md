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
npm run dashboard           # edit music.json and make flip books, on this computer only
npm run documents           # make the PDFs for applications, in the private folder
npm run generate-sitemap    # rewrite static/sitemap.xml from music.json
```

There is no test suite. `check` passes with 0 errors and 0 warnings. `lint` doesn't pass: Prettier flags most files and ESLint reports 150+ errors, so compare against that baseline, and avoid `npm run format`, which would reformat nearly the whole repo.

## Deployment

Pushing to `main` deploys to production through `.github/workflows/deploy.yml` (Node 18, regenerates the sitemap, then builds). The workflow also triggers on pull requests to `main`, and its deploy job has no branch condition. Settings > Pages > Source must be "GitHub Actions". With "Deploy from a branch", GitHub also publishes the raw repo on every push, and once that replaced the site with the README. The workflow waits for such a run, in case the setting is ever changed back. The design before the 2026 redesign is kept in the `classic-design` branch.

## Architecture

**Content lives in JSON, not in routes.** Most changes are edits to `static/data/`:

- `music.json`: every composition. `music.template.json` explains every field; keep it current.
- `home.json`: which pieces the home page shows (fixed ones, random ones, recordings), its player and the dance film.
- `about.json`, `art.json`, `explore.json`: the milestones, the drawings, and the Explore page (the links page for social media).

The long and short bios are in `src/lib/bios.ts`.

`scripts/check-home-data.js` runs at the start of every build, from `svelte.config.js`. It stops the build on unknown piece ids, missing pictures and other mistakes in the data. Extend it when adding a field that can be filled in wrongly.

**Rendering is client-side.** `src/routes/+layout.js` sets `ssr = false`, so prerendered pages are shells and each page fetches its JSON in `onMount` (`src/lib/homeData.ts`). While its data loads, a page keeps the footer below the screen (`loading` on `StagePage`, or the `.loading` class) and doesn't show half-filled sections, so nothing jumps. Pieces are typed as `any`.

**Prerendered routes are listed explicitly.** `svelte.config.js` generates the `/music/<id>` entries from `music.json`. A new top-level page must be added to both the `entries` list there and `staticPages` in `scripts/generate-sitemap.js`, and to `pages` in `src/lib/seo.ts`.

**Components use Svelte 4 syntax on Svelte 5**: `export let`, `$:`, `on:click`, `<slot />`. No runes are used.

**Shared logic is in `src/lib/catalog.ts`**: everything playable for a piece (`sources`), streaming links, purchase links, search, and each category's light color. `StagePage` is the frame of the inner pages, and `StageDialog` that of every pop-up.

### Search engines and link previews

`src/lib/seo.ts` is the only place for titles, descriptions, canonical addresses, `noindex` and structured data. `src/hooks.server.ts` writes them into each page's HTML at build time, with the page's text in a `<noscript>`, and `+layout.svelte` replaces them when moving between pages. Don't add `<svelte:head>` tags to pages: they'd be duplicates. A new page needs a line in `pages` there, or it counts as not found.

- Pieces need no work: everything comes from `music.json`. Versions share a title, so the instrumentation is part of the page title.
- `/explore` and the not-found page are `noindex`, and not in the sitemap.
- The adapter's `fallback` is `404.html`, which GitHub Pages shows for unknown addresses. It must not be `index.html`, which would replace the home page's HTML.

### Fonts, footer and page fade

Manrope and Zen Kurenaido are in `static/fonts` and declared in `app.css` (nothing loads from Google). The footer's height (`--footer`) and the space at the sides (`--gutter`) are in `app.css`. Safari on iPhone paints the space around the clock and its own bar in the page's background color, and pages can't draw there, so the menu and the footer fade into that color. `+layout.svelte` fades between pages with opacity only: a transform or filter there would break the pages' fixed elements.

### Pictures

One original becomes every size the site needs. Originals go in `static/assets/originals/<section>/`, which git ignores, so they exist only on the owner's computer. `npm run images` writes WebP versions to `static/images/`, and those are committed. This doesn't happen on GitHub. Data files use the bare name (`"image": "orison"`), and code uses the helpers in `src/lib/images.ts`. Sizes and quality are in `src/lib/imageSizes.js`, and the guide is `scripts/IMAGES.md`.

### music.json

- `id` is the public URL (`/music/<id>`), and the other data files refer to it. Renaming one breaks links.
- Versions of one piece share the same `title`, and the Music page groups them by it. A piece's own page shows what it lists in `otherVersions` and `relatedPieces`.
- `proxies` are parts of a piece (movements of a suite, a dance film) with their own line under it on the Music page. They aren't pieces: no page, no score, not counted. `proxiesOf`, `findPiece` and `pieceLink` in `src/lib/homeData.ts` make them work in players and lists. One with an `id` can be named in the other data files, and `/music/<id>` leads to its piece.
- `category` must be one of `categoryOrder` in `src/routes/music/+page.svelte`.
- On the Recordings page, a piece with `recordings` is in the Discography, one with a video in Watch, and one with its own audio (`soundcloud` or `customRecording`) in Listen unless it's a release. The same piece can be in both Watch and Listen.
- `performances` isn't shown on the website, but the file itself is public.
- Descriptions, custom sections and `legalNote` are rendered with `{@html}`. The wording about where a recording is hosted is there for legal reasons: don't change it.

### Scores

Purchase links open `https://payhip.com/buy?link=<productId>` in a new tab. Payhip's embed script always redirects the page, so don't bring it back. An option without a `productId` leads to the contact form.

`score.perusalPages` turns on the flip book. Its page images are not in this repo: `scripts/perusal-pages.js` makes them from a PDF, and they're hosted on Cloudflare at `perusalHost` in `catalog.ts`. See `scripts/README.md`.

### Dashboard

`dashboard/` is a local tool, not part of the website: `server.js` (Node, only reachable from this computer) builds and serves the page in `app/`. It uses the website's own code: `scripts/check-home-data.js`, `images.js`, `perusal-pages.js` and `src/lib/catalog.ts`. A new field in `music.json` also needs a line in `dashboard/app/fields.js`. `dashboard/scores.local.json` (PDF locations, removed pages) must never be committed. The Profile tab edits `profile.json` in a private iCloud folder, whose place is in `dashboard/admin.local.json` (also never committed). The Opportunities tab shows that folder's `opportunities.json` and the files of each application, and only changes an entry's status and ticks. `dashboard/calendar.js` sends its dates to Google Calendar, one way, through `scripts/OpportunitiesCalendar.js`, which runs in the owner's Google account. Nothing from that folder may end up in this public repository. `scripts/documents.js` makes PDFs (list of works, résumés in three lengths) from `music.json` and that profile, into the same folder. Test on a copy of the project with its own git remote, since Save, Commit and Publish are real. See `dashboard/README.md`.

### Contact form and Google Apps Script

`/contact` posts JSON to a deployed Google Apps Script web app, using `Content-Type: text/plain`. It accepts `?type=<messageType>&piece=<music id>` to preselect a form. Never submit the real form in tests.

`scripts/Apps Script.js` (contact form backend) and `scripts/ScorePurchased.js` (Payhip purchase webhook) are copies of scripts that run in Google Apps Script, with placeholder credentials. Editing them here does not change the live backend, so form field or message type changes must be made on both sides. reCAPTCHA is intentionally off.

### Motion

The owner tests in Safari. Animated pictures there need `will-change: filter, transform`, and `brightness(1)` instead of `none`, or they shift when hovered.
