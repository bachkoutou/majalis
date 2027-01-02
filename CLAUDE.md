# Rules for this repository

- Never commit book files (PDF, EPUB, Word) or full text extracted from them, not even temporarily: history counts. Short quoted passages in cards are fine.
- Quoted cards (`a`, `r`, `s`, `h`, `w`) hold exact words with a page. Anything we wrote goes around them in `b` and `m`, or in our own cards. The quoted words must stay visually apart, with their speaker or source under them.
- Never change or reuse a session `id`, and when cards of a published session move, record it with `rev` and `moves` (`tools/moves.mjs`): bookmarks point at them.
- Every book has the same structure and navigation. Visuals go inside sessions as `g` cards, never on separate pages.
- App text is Arabic, right to left. Run `node build.mjs` and `npm test` before pushing.
- README.md has the book format.
