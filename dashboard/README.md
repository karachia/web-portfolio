# Dashboard

A page for editing the pieces in `music.json`, making flip books, and keeping track of applications. It runs only on your computer, and isn't part of the website.

## Opening it

In Terminal, from the project folder:

```
npm run dashboard
```

It opens in your browser at http://localhost:4400. To close it, press Control-C in Terminal. On a new computer, run `npm install` once first.

## Music

- Choose a piece on the left, or press **New piece**. **Duplicate** starts a new version of a piece, linked to the one it came from.
- Fields with a red * are required. A piece's web address is locked once it's on the website.
- Pictures: choose or drop one. When you save, the original goes to `static/assets/originals` and the web sizes are made. A picture that gets replaced is kept in the `discard` folder.
- Links: paste any YouTube or Spotify link. For SoundCloud, paste the code from Share > Embed.
- **View** opens the saved piece on your local website.

A piece that is used on the home, About or Explore page can't be deleted before it's taken out of that page's file.

## Flip book

Choose the piece and its PDF, set the options, press **Make the pages**, look through them, and press **Save these pages**. This also turns the flip book on. Then upload the folder to Cloudflare, with the steps shown there.

`dashboard/scores.local.json` remembers where each PDF is, the options, and which pages were left out. Git ignores it, because the repository is public. **Back it up together with your originals.** Leaving out the same pages every time matters: otherwise someone could collect the missing ones.

## Profile

Your personal details, education, awards and so on, for résumés and applications. They're kept in `profile.json` in a private folder, not in this project, so Review changes and Publish never include them. The tab saves right to that file.

To set it up on another computer, make `dashboard/admin.local.json` (Git ignores it) with the folder's full path:

```json
{ "folder": "/Users/you/Library/Mobile Documents/com~apple~CloudDocs/Composer_Admin" }
```

## Opportunities

Calls, grants and competitions, with what's coming up. Bookmark http://localhost:4400/#opportunities to open it directly.

- It shows the entries of `opportunities.json` in the private folder that have an `added` date. Nothing from it is in this project.
- You can change an entry's status and tick what's done, which saves right away. Everything else is edited in the file, and that folder's `CLAUDE.md` explains the fields.
- The application fee, and the tuition of a workshop, conference, festival or residency, are next to the deadline. "Not stated" means that the call doesn't say.
- **Read** shows a Markdown or text file on the page, and **Open** opens any file in its own app. Files come from the entry's folder, so new drafts appear by themselves.
- The page gets the latest version whenever you come back to it.
- **Add to Google Calendar**, below the list, puts every deadline, task and result in a calendar called "Opportunities", with reminders a week and a day before each deadline. It shows the steps to set it up. The calendar is updated when you open the tab or change something in it, and changes made in Google don't come back. The script is `scripts/OpportunitiesCalendar.js`. After changing it, paste it again in Google Apps Script and choose Deploy > Manage deployments > Edit > New version.

## Documents

`npm run documents` makes PDFs from `music.json` and the profile, and puts them in `Documents` in the private folder. It replaces the last ones, so make changes in the dashboard, not in the PDFs. It needs Google Chrome.

- `npm run documents work-list` makes only the list of works. The résumés are `resume-1`, `resume-2` (one and two pages) and `resume-full`.
- In the Profile tab, "Pieces in the résumés" has the pieces for the two short ones, and "Also in the one-page résumé" is on each award and festival. A résumé with a page limit gets smaller until it fits, and says so when there's too much.
- Each document is a file in `scripts/documents`, listed in `scripts/documents.js`. They share the look in `style.css`.

## Review changes

**Commit** saves your data and pictures in git, and nothing else. **Publish** sends everything that is committed to GitHub, including commits made elsewhere, which updates the website in about two minutes.

## Adding a field

Add it to `app/fields.js`, and explain it in `static/data/music.template.json`. Fields that aren't in the form are kept when a piece is saved.
