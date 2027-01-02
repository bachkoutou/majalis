# Rules for this repository

- Never commit book files (PDF, EPUB, Word) or full text extracted from them, not even temporarily: history counts. Short quoted passages in cards are fine.
- Quoted cards (`a`, `r`, `s`, `h`, `w`) hold exact words with a page. Anything we wrote goes in `m`, `v`, `i`, `l`, `q`, `d`, `e`, and the app labels it as ours.
- Never change or reuse a session `id`, and when cards of a published session move, record it with `rev` and `moves` (`tools/moves.mjs`): bookmarks point at them.
- Keep the shared reading experience the same across books; put differences in a book's `views`.
- App text is Arabic, right to left. Run `node build.mjs` and `npm test` before pushing.
- README.md has the book format.
