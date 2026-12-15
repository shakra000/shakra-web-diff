/* Wires the page to the diff core in diff.js. */
(function () {
  'use strict';

  var diff = window.ShakraDiff;

  var oldText = document.getElementById('old-text');
  var newText = document.getElementById('new-text');
  var statusEl = document.getElementById('status');
  var resultsEl = document.getElementById('results');
  var summaryEl = document.getElementById('summary');
  var diffEl = document.getElementById('diff');
  var ignoreCase = document.getElementById('ignore-case');
  var ignoreSpaces = document.getElementById('ignore-spaces');

  var SAMPLE_OLD = [
    'I am a computer science student at the University of the People.',
    'I build small web pages and I teach programming for free.',
    'My goal is to finish my master degree in two years.',
    'أحب تعليم البرمجة للطلاب المبتدئين.'
  ].join('\n');

  var SAMPLE_NEW = [
    'I am a computer science graduate from the University of the People.',
    'I build web pages and I teach programming for free to beginners.',
    'My goal is to finish my master degree in one year.',
    'أحب تعليم البرمجة مجاناً للطلاب المبتدئين.'
  ].join('\n');

  var timer = null;

  function escapeHtml(text) {
    return String(text)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function setStatus(text, isError) {
    statusEl.textContent = text;
    statusEl.className = 'status' + (isError ? ' error' : '');
  }

  function wordsHtml(parts) {
    return parts.map(function (part) {
      var escaped = escapeHtml(part.text);
      if (part.type === 'add') return '<span class="word-add">' + escaped + '</span>';
      if (part.type === 'del') return '<span class="word-del">' + escaped + '</span>';
      return escaped;
    }).join('');
  }

  function rowHtml(row) {
    var kind = row.type === 'same' ? 'same' : (row.type === 'add' ? 'added' : 'removed');
    var sign = row.type === 'add' ? '+' : (row.type === 'del' ? '-' : ' ');
    var body = row.words ? wordsHtml(row.words) : escapeHtml(row.text);
    if (body === '') body = '&nbsp;';
    return '<div class="row ' + kind + '" role="row">' +
      '<span class="num">' + (row.aNo || '') + '</span>' +
      '<span class="num">' + (row.bNo || '') + '</span>' +
      '<span class="sign">' + sign + '</span>' +
      '<span class="text" dir="auto">' + body + '</span>' +
      '</div>';
  }

  function plural(count, word) {
    return count + ' ' + word + (count === 1 ? '' : 's');
  }

  function render() {
    var before = oldText.value;
    var after = newText.value;

    if (!before.trim() && !after.trim()) {
      resultsEl.hidden = true;
      setStatus('Paste two versions of a text to see what changed.');
      return;
    }

    var result;
    try {
      result = diff.diffTexts(before, after, {
        ignoreCase: ignoreCase.getAttribute('aria-pressed') === 'true',
        ignoreWhitespace: ignoreSpaces.getAttribute('aria-pressed') === 'true'
      });
    } catch (error) {
      resultsEl.hidden = true;
      setStatus(error.message, true);
      return;
    }

    var stats = result.stats;
    resultsEl.hidden = false;

    if (stats.added === 0 && stats.removed === 0 && stats.changed === 0) {
      summaryEl.textContent = 'The two texts are the same.';
      diffEl.innerHTML = '<div class="empty-diff">Nothing changed: all ' +
        plural(stats.same, 'line') + ' match.</div>';
      setStatus('Compared ' + plural(stats.oldLines, 'line') + ' with ' + plural(stats.newLines, 'line') + '.');
      return;
    }

    var parts = [];
    if (stats.added) parts.push('<span class="add-count">' + plural(stats.added, 'line') + ' added</span>');
    if (stats.removed) parts.push('<span class="del-count">' + plural(stats.removed, 'line') + ' removed</span>');
    if (stats.changed) parts.push('<span class="chg-count">' + plural(stats.changed, 'line') + ' changed</span>');
    summaryEl.innerHTML = parts.join(' · ');

    diffEl.innerHTML = result.rows.map(rowHtml).join('');

    var statusText = 'Compared ' + plural(stats.oldLines, 'line') + ' with ' + plural(stats.newLines, 'line');
    statusText += stats.same ? ', ' + plural(stats.same, 'line') + ' unchanged.' : ', every line changed.';
    setStatus(statusText);
  }

  function schedule() {
    window.clearTimeout(timer);
    timer = window.setTimeout(render, 200);
  }

  function toggle(button) {
    var pressed = button.getAttribute('aria-pressed') === 'true';
    button.setAttribute('aria-pressed', pressed ? 'false' : 'true');
    render();
  }

  oldText.addEventListener('input', schedule);
  newText.addEventListener('input', schedule);
  ignoreCase.addEventListener('click', function () { toggle(ignoreCase); });
  ignoreSpaces.addEventListener('click', function () { toggle(ignoreSpaces); });

  document.getElementById('sample').addEventListener('click', function () {
    oldText.value = SAMPLE_OLD;
    newText.value = SAMPLE_NEW;
    render();
  });

  document.getElementById('clear').addEventListener('click', function () {
    oldText.value = '';
    newText.value = '';
    oldText.focus();
    render();
  });

  render();
})();
