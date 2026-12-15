/*!
 * Shakra diff core
 * Compare two texts and say what changed, line by line and word by word.
 * No dependencies. Works in the browser and in Node.
 */
(function (root) {
  'use strict';

  var MAX_LINES = 3000;

  function splitLines(text) {
    var normalized = String(text == null ? '' : text).replace(/\r\n?/g, '\n');
    if (normalized.charAt(normalized.length - 1) === '\n') normalized = normalized.slice(0, -1);
    return normalized === '' ? [] : normalized.split('\n');
  }

  function normalizeLine(line, options) {
    var value = line;
    if (options.ignoreCase) value = value.toLowerCase();
    if (options.ignoreWhitespace) value = value.replace(/\s+/g, ' ').trim();
    return value;
  }

  /* Longest common subsequence table, built from the end so the walk is forward. */
  function lcsTable(a, b) {
    var rows = [];
    for (var i = 0; i <= a.length; i++) rows.push(new Int32Array(b.length + 1));
    for (var x = a.length - 1; x >= 0; x--) {
      for (var y = b.length - 1; y >= 0; y--) {
        rows[x][y] = a[x] === b[y]
          ? rows[x + 1][y + 1] + 1
          : Math.max(rows[x + 1][y], rows[x][y + 1]);
      }
    }
    return rows;
  }

  /* same / del / add operations over two arrays. */
  function diffSequence(a, b) {
    var table = lcsTable(a, b);
    var ops = [];
    var i = 0;
    var j = 0;
    while (i < a.length && j < b.length) {
      if (a[i] === b[j]) {
        ops.push({ type: 'same', ai: i, bi: j });
        i += 1;
        j += 1;
      } else if (table[i + 1][j] >= table[i][j + 1]) {
        ops.push({ type: 'del', ai: i });
        i += 1;
      } else {
        ops.push({ type: 'add', bi: j });
        j += 1;
      }
    }
    while (i < a.length) { ops.push({ type: 'del', ai: i }); i += 1; }
    while (j < b.length) { ops.push({ type: 'add', bi: j }); j += 1; }
    return ops;
  }

  /* Words inside one changed line, whitespace kept so the spacing survives. */
  function diffWords(oldLine, newLine, options) {
    var a = oldLine.split(/(\s+)/).filter(function (part) { return part !== ''; });
    var b = newLine.split(/(\s+)/).filter(function (part) { return part !== ''; });
    var left = a.map(function (part) { return normalizeLine(part, options); });
    var right = b.map(function (part) { return normalizeLine(part, options); });
    var ops = diffSequence(left, right);
    var oldParts = [];
    var newParts = [];
    ops.forEach(function (op) {
      if (op.type === 'same') {
        oldParts.push({ type: 'same', text: a[op.ai] });
        newParts.push({ type: 'same', text: b[op.bi] });
      } else if (op.type === 'del') {
        oldParts.push({ type: 'del', text: a[op.ai] });
      } else {
        newParts.push({ type: 'add', text: b[op.bi] });
      }
    });
    return { oldParts: mergeParts(oldParts), newParts: mergeParts(newParts) };
  }

  /* Neighbouring pieces of the same kind become one, so the page renders fewer spans. */
  function mergeParts(parts) {
    var merged = [];
    parts.forEach(function (part) {
      var last = merged[merged.length - 1];
      if (last && last.type === part.type) last.text += part.text;
      else merged.push({ type: part.type, text: part.text });
    });
    return merged;
  }

  function diffTexts(oldText, newText, options) {
    var settings = { ignoreCase: false, ignoreWhitespace: false };
    if (options) {
      if (options.ignoreCase) settings.ignoreCase = true;
      if (options.ignoreWhitespace) settings.ignoreWhitespace = true;
    }

    var a = splitLines(oldText);
    var b = splitLines(newText);
    if (a.length > MAX_LINES || b.length > MAX_LINES) {
      throw new Error('That is a lot of text: keep each side under ' + MAX_LINES + ' lines.');
    }

    var left = a.map(function (line) { return normalizeLine(line, settings); });
    var right = b.map(function (line) { return normalizeLine(line, settings); });
    var ops = diffSequence(left, right);

    var rows = ops.map(function (op) {
      if (op.type === 'same') {
        return { type: 'same', text: a[op.ai], aNo: op.ai + 1, bNo: op.bi + 1 };
      }
      if (op.type === 'del') return { type: 'del', text: a[op.ai], aNo: op.ai + 1, paired: false };
      return { type: 'add', text: b[op.bi], bNo: op.bi + 1, paired: false };
    });

    /* Pair each removed line with the added line that follows its block,
       so a rewritten line shows word by word instead of as two whole lines. */
    var index = 0;
    while (index < rows.length) {
      if (rows[index].type !== 'del') { index += 1; continue; }
      var delStart = index;
      while (index < rows.length && rows[index].type === 'del') index += 1;
      var addStart = index;
      while (index < rows.length && rows[index].type === 'add') index += 1;
      var delCount = addStart - delStart;
      var addCount = index - addStart;
      var pairs = Math.min(delCount, addCount);
      for (var k = 0; k < pairs; k++) {
        var delRow = rows[delStart + k];
        var addRow = rows[addStart + k];
        var words = diffWords(delRow.text, addRow.text, settings);
        delRow.words = words.oldParts;
        addRow.words = words.newParts;
        delRow.paired = true;
        addRow.paired = true;
      }
    }

    var added = rows.filter(function (row) { return row.type === 'add'; }).length;
    var removed = rows.filter(function (row) { return row.type === 'del'; }).length;
    var changed = rows.filter(function (row) { return row.paired; }).length / 2;
    var same = rows.filter(function (row) { return row.type === 'same'; }).length;

    return {
      rows: rows,
      stats: {
        added: added - changed,
        removed: removed - changed,
        changed: changed,
        same: same,
        oldLines: a.length,
        newLines: b.length
      }
    };
  }

  var api = { diffTexts: diffTexts, diffWords: diffWords, splitLines: splitLines, MAX_LINES: MAX_LINES };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root) root.ShakraDiff = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
