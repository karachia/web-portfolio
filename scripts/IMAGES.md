# Images

You keep one original of each picture. A script makes every size the site needs, as light WebP files.

## Adding or replacing a picture

1. Put the original in the right folder, with a short name in lower case:

   | Folder | For | Good size |
   | --- | --- | --- |
   | `static/assets/originals/music` | covers of pieces | square, 1200px or more |
   | `static/assets/originals/art` | drawings on the Art page | 2000px or more |
   | `static/assets/originals/home`, `static/assets/originals/about` | photos on those pages | 1500px wide or more |
   | `static/assets/originals/articles` | photos and logos in the articles on a piece's page | 1200px wide or more |

2. Run this in the project folder:

   ```
   npm run images
   ```

3. Use the name in the data file. For `static/assets/originals/music/orison.png`, that is `"image": "orison"` in `static/data/music.json`.

The script only makes what is new or changed. It tells you when an original is small. To do steps 1 and 2 at once, from a file anywhere:

```
npm run images -- --add "~/Desktop/My Cover.png" music orison
```

## Good to know

- `static/assets/originals` stays on your computer: git ignores it, so it's not on GitHub or the live site. **Keep a backup of it somewhere else.**
- An animated GIF in the `art` folder stays animated on the Art page, as a much lighter WebP. Everywhere else a GIF becomes a still.
- A build made on your computer does include it, because everything in `static` is copied. The live site is built on GitHub, where the folder doesn't exist.
- `static/images` is what visitors get. Commit it together with the data file.
- The build stops with an explanation when a data file names a picture that hasn't been made.
- One cover feeds the piece's page, the Music list, Recordings, Explore and the home page.
- When the words on a cover are too tiny for small places, add a second picture whose name ends in `-small`, and name it in `"smallImage"`.
- Sizes are in `src/lib/imageSizes.js`. After changing one, run `npm run images -- --all`.
