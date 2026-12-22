# diff — compare two texts and see what changed

Compare two texts side by side, line by line and word by word, in the browser. No upload and no account.

Live page: **https://shakra000.github.io/shakra-web-diff/**

> **بالعربية:** صفحة تقارن نسختين من أي نص وتُظهر ما تغيّر سطراً بسطر وكلمة بكلمة، بالعربية أو الإنجليزية، وكل شيء يجري داخل المتصفح.

**Try it:** https://shakra000.github.io/shakra-web-diff/

Paste the old version and the new version of a text, and see exactly what changed: which lines were added, which were removed, and which words inside a rewritten line moved. English or Arabic, right to left included.

## Why

Comparing two versions of something is a daily job. A CV before and after you edited it. An assignment before and after your friend "fixed" it. A paragraph a translator sent back. Word will show you the changes if you pay for Word and fight its markup. This is a page you open, paste into, and read.

Nothing is uploaded: the comparison happens in the browser tab.

## What it shows

- Every line that is unchanged, added or removed, with line numbers on both sides.
- Inside a rewritten line, only the words that actually changed are marked, so `student` to `graduate` does not read as a whole new paragraph.
- A count at the top: how many lines were added, removed and changed.
- Arabic text is laid out right to left, line by line, in the same diff.

## Two switches

- **Ignore case**: "Hello" and "hello" stop counting as a change.
- **Ignore spacing**: re-wrapped or re-indented text stops counting as a change. This is the one to turn on when a document was only reformatted.

## How it works

1. Both texts are split into lines, and Windows line endings and a trailing newline are normalised away.
2. The lines are compared with a longest common subsequence, the standard way to find what two sequences share.
3. Each block of removed lines is paired with the added lines that follow it, and those pairs are compared word by word with the same algorithm, keeping the whitespace so the text still reads normally.
4. The page draws the result: red for what left, green for what arrived, and a stronger highlight on the words that changed.

The comparison core is `docs/diff.js`. It has no dependencies and no DOM, so it runs in Node for the tests.

## Files

```
docs/index.html   the page
docs/styles.css   the dark circuit look
docs/diff.js      the comparison core, no dependencies
docs/app.js       wiring the page to the core
tests/            node tests for the core
```

## Tests

```bash
node tests/diff.test.cjs
```

Fifteen checks: identical text, added and removed lines, a rewritten line counting as changed rather than added plus removed, one removed line against two added, line numbers on both sides, the word level detail, both switches, Windows line endings and trailing newlines, Arabic text, empty inputs, and the 3000 line cap.

## One honest limit

This compares text, not meaning. Reordering two paragraphs shows as removed and added, and a word replaced by a synonym is still a change. It also does not merge a three way comparison; it is two versions, side by side.

## Ideas or something missing?

Email majidayehyashakra@gmail.com, or open an issue here.

## License

MIT. See [LICENSE](LICENSE).
