# مكتبة المجالس

https://bachkoutou.github.io/majalis/

An Arabic reading app for the phone. Each book is split into short sessions of large cards to swipe through. «وقفت هنا» bookmarks where a reading stopped, one bookmark per book. The app installs from the browser and works offline.

This repository holds cards, summaries and explanations, with short quoted passages. **Book files (PDF and the like) and full extracted text never go in it.**

## Run it

```
node build.mjs          # checks every book, writes the app to dist/
npm start               # the same, then serves dist/ locally
npm install && npx playwright install chromium && npm test   # phone-size walk-through, including offline
```

Every push to `main` updates the site through GitHub Pages. `dist/` is a plain static site, so it can move: any static host works, with `node build.mjs` as the build command and `dist` as the folder. Installing needs HTTPS.

## Add a book

1. Make `books/<id>/` (`a-z`, `0-9`) with `book.json` and `cover.svg`; copy an existing book as a start.
2. Add the id to `books/index.json`.
3. Run `node build.mjs`. It lists anything missing.

`book.json`: `title`, `subtitle`, `short`, `theme` (`teal` or `night`, colours in `src/app.css`), `unit` and `labels` (what a session is called), `sessions`, and optionally `road` (the path of stations), `about`, `plan`, `notes`, `views`.

`intro.json` is the «عن الكتاب» page, shown before the first session: `o` what the book is, `chain` who says what `[[name, detail]]`, `s` sections `[{h, p, x}]`, `src` sources.

A session: `id` (never change or reuse it, bookmarks point to it), `t` title, `p` pages, `g` group, `o` opening line, `c` cards. Optional: `n` note, `ask` question to read with, `art` picture from `art/`.

| Card `k` | What it is | Fields |
|---|---|---|
| `a` | Quran verse | `v` [[text, number]], `r`, `n` |
| `r` `s` `h` | book passage, story, hadith (exact words) | `h`, `p`, `x`; `h` cards also `s` source |
| `w` | short quotation | `p`, `x`, `s` who said it |
| `m` | our prose explanation or summary | `h`, `p`, `x`; blank line = new paragraph |
| `i` `l` | one idea, a list | `h`, `p`, `x` or `i` [items] |
| `v` | step diagram | `h`, `p`, `s` [[step, detail]] |
| `q` | question with hidden answer | `q`, `x` |
| `d` `e` | practical step, closing card | `x`; `i` [3 points] and `d` |

Any card can carry `m`, our explanation shown in its own box, and `ms`, its sources.

Saved places are card numbers. When cards of a published book are added, moved or removed, `rev` goes up by one and `moves` records where each old card went, so bookmarks follow. The import scripts do this (`tools/moves.mjs`); by hand, run them or add both.

## Visuals

What stays the same in every book: navigation, type, card layout, bookmark, colours from the theme. What can differ: the visuals, listed in `views` as `{id, type, t, d, data}`, where `data` is a JSON file in the book's folder.

- Shared types, in `src/visuals.js`: `map` (mind map) and `deck` (picture cards and self-test; without `items` it collects the book's `q` cards).
- A book can bring its own in `books/<id>/visuals.js` and `visuals.css`, loaded only when opened. See `day` in `books/yawm`.

## Saved reading

Kept in the browser's `localStorage` under `majalis-v1`, on that device only. The format is described at the top of `src/app.js`.
