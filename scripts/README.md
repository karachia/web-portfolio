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
| `--no-watermark` | Adds no watermark, for a PDF that already has one |
| `--watermark "TEXT"` | Uses this text instead of "PERUSAL SCORE" |
| `--darkness 35` | Makes the watermark darker or lighter, from 5 (faint) to 100 (black). Normally 25 |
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

## Afterwards

1. Look through the images. The script prints where it saved them.
2. Upload the whole `perusal-scores` folder to Cloudflare, not only the new piece. Each upload replaces the one before.
3. In `static/data/music.json`, add the `perusalPages` line the script printed inside the piece's `score`.

Never put PDFs or page images in this project: its repository is public.
