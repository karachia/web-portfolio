# Perusal score pages

`perusal-pages.js` turns a score PDF into the page images shown in the flip book on a piece's page.

## Setting up a new computer

You need a Mac, because the script uses macOS to read PDFs.

1. Install [Node.js](https://nodejs.org) (the LTS version). To check that it's there, run `node -v` in Terminal. It should be 22 or newer.
2. Download this project, then open its folder in Terminal:
   ```
   cd ~/web-portfolio
   ```
3. Install what the project needs. This is only necessary once:
   ```
   npm install
   ```

## Running it

The [dashboard](../dashboard/README.md) does all of this with buttons: `npm run dashboard`. These are the commands behind it.

Run it from the project folder:

```
node scripts/perusal-pages.js "path/to/Score.pdf" <piece id>
```

- **The PDF:** type `node scripts/perusal-pages.js ` and drag the file from Finder into Terminal to fill in its path, without adding quotes. If you type the path yourself, put quotes around it. Keep the PDF outside this project.
- **The piece id:** the `id` in `static/data/music.json`, which is also the end of the piece's web address (`/music/carolyn` → `carolyn`). A wrong id prints the full list.

The images are saved next to the PDF, in `perusal-scores/<piece id>`. Running it again for the same piece replaces them.

Keep all your score PDFs in one folder, or always use the same `--out` folder. That way every piece ends up in the same `perusal-scores` folder, which is what you upload.

## Options

| Option | What it does |
| --- | --- |
| `--remove 4` | Leaves out 4 random pages, never the first 5 |
| `--remove 20%` | The same, as a share of all pages |
| `--keep-first 7` | Protects the first 7 pages instead of 5 (can't be lower than 5) |
| `--remove-pages 9,14` | Leaves out exactly these pages, even among the first 5 |
| `--note "TEXT"` | Uses this red text at the top of each page instead of "Preview score. Some pages have been removed." It only appears when pages are left out |
| `--no-note` | Leaves out the red text |
| `--no-watermark` | Adds no watermark, for a PDF that already has one |
| `--watermark "TEXT"` | Uses this text instead of "FOR PERUSAL ONLY" |
| `--darkness 35` | Makes the watermark darker or lighter, from 5 (faint) to 100 (black). Normally 30 |
| `--out <folder>` | Saves in this folder instead of `perusal-scores` next to the PDF (not inside this project) |

Pages are counted from the cover, not by the number printed on them.

## Examples

Every page, with a watermark:

```
node scripts/perusal-pages.js ~/Documents/Carolyn.pdf carolyn
```

A PDF that already has a watermark:

```
node scripts/perusal-pages.js ~/Documents/Saharnaz.pdf saharnazforviolaandpiano --no-watermark
```

Leave out 4 random pages, but keep the first 7:

```
node scripts/perusal-pages.js ~/Documents/Carolyn.pdf carolyn --remove 4 --keep-first 7
```

A darker watermark, saved in a folder of your choice:

```
node scripts/perusal-pages.js ~/Documents/Carolyn.pdf carolyn --darkness 35 --out ~/Desktop/perusal-scores
```

An updated score, leaving out the same pages as last time. The script prints this option after each random choice. Reuse it, or someone could collect the missing pages over time:

```
node scripts/perusal-pages.js ~/Documents/Carolyn.pdf carolyn --remove-pages 9,12,15,18
```

## Adding a new score to the website

1. **Make the pages.** Run the script with the new PDF:
   ```
   node scripts/perusal-pages.js "path/to/Score.pdf" <piece id>
   ```
   They must end up in the same `perusal-scores` folder as the scores already online. The script prints where it saved them.
2. **Look through the images.** Check the watermark, and any pages you left out.
3. **Upload them.** In the [Cloudflare dashboard](https://dash.cloudflare.com), open **Workers & Pages** → **sk-perusal** → **New deployment**, and drag in the whole `perusal-scores` folder. Each upload replaces the one before, so a score missing from the folder disappears from the website.
4. **Check that it's online.** Open this address with the piece's id in it. You should see the cover:
   ```
   https://sk-perusal.sinakarachiani.workers.dev/<piece id>/1.webp
   ```
5. **Turn on the flip book.** In `static/data/music.json`, find the piece and add the line the script printed at the top of its `score`, with your number of pages:
   ```json
   "score": {
     "perusalPages": 24,
     "scoreOptions": [ ... ]
   }
   ```
   Keep the comma at the end of the line. Without `perusalPages`, "Preview" opens the piece's PDF link instead.
6. **Try it.** Run `npm run dev`, open the piece's page and press **Preview**. Then publish the website as usual.

**Updating a score that's already online:** follow the same steps, and change `perusalPages` only if the number of pages changed. To leave out the same pages as before, use `--remove-pages`.

The Cloudflare address is set once for all scores, as `perusalHost` in `src/lib/catalog.ts`. It only needs changing if the Cloudflare project or account name changes.

Never put PDFs or page images in this project: its repository is public.
