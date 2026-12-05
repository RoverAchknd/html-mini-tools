/*
 * assets/js/parser.js - finance text parser (zero dependencies)
 *
 * Input:  the full text of a .md / .txt file
 * Output: { records: [...], warnings: [...], ignored: N }
 *   records   successfully parsed rows
 *   warnings  lines that look like data but failed (line number, raw text, reason)
 *   ignored   lines with no date shape outside a table (prose), counted only, never warned
 *
 * Two notations are supported and may be mixed:
 *   1) Markdown table
 *        | Date | Category | Type | Amount | Note |
 *        | 2026-09-01 | Salary | income | 12000.00 | September pay |
 *   2) Free-form line (spaces / commas / tabs)
 *        2026-09-01 Salary 12000.00 September pay
 *        2026-09-02 Food -38.50 Canteen and supermarket
 *
 * Rules:
 *   - amount with a + sign or positive -> income; with a - sign or in parentheses (35.50) -> expense
 *   - an explicit type column, or a type word placed before the category / between category and
 *     amount, decides the direction, and the amount may then be written positive
 *   - a type word placed after the amount is treated as part of the note, so a note reading
 *     "income" cannot flip the direction
 *   - ignored: blank lines, # headings, > quotes, <!-- --> comments, // comments, |---| separators
 *   - unparseable data-like lines are never dropped; they land in warnings with a line number
 *   - prose without a date shape outside a table only bumps the ignored counter, to avoid noise
 *
 * Keyword tables below keep the Chinese spellings of the earlier Chinese build, written as
 * \uXXXX escapes so this source file stays pure ASCII while old ledgers keep importing.
 */
(function (global) {
  'use strict';

  // date: YYYY-MM-DD, YYYY/MM/DD, YYYY.MM.DD, and the CJK form with year / month / day marks
  var DATE_RE = /^(\d{4})\s*[-/.\u5E74]\s*(\d{1,2})\s*[-/.\u6708]\s*(\d{1,2})\s*\u65E5?$/;
  var DATE_LIKE_RE = /\d{4}\s*[-/.\u5E74]\s*\d{1,2}\s*[-/.\u6708]\s*\d{1,2}/;
  // noise stripped from an amount cell: currency signs, thousands separators, spaces, the CJK yuan sign
  var AMOUNT_NOISE_RE = /[\u00A5\uFFE5$\u20AC\u00A3,\uFF0C\s]|\u5143|CNY|RMB|USD/gi;

  var HEADER_KEYS = {
    // each CJK entry is the Chinese spelling of a header cell, kept for backward compatibility
    date:     ['date', 'time', 'day', '\u65E5\u671F', '\u65F6\u95F4', '\u5E74\u6708\u65E5'],
    category: ['category', 'cat', '\u5206\u7C7B', '\u7C7B\u522B', '\u79D1\u76EE'],
    type:     ['type', 'kind', 'direction', '\u7C7B\u578B', '\u6536\u652F', '\u65B9\u5411'],
    amount:   ['amount', 'value', 'money', '\u91D1\u989D', '\u6570\u989D', '\u91D1\u989D(\u5143)'],
    note:     ['note', 'remark', 'memo', 'description', '\u5907\u6CE8', '\u8BF4\u660E', '\u6458\u8981', '\u63CF\u8FF0']
  };
  var INCOME_WORDS = ['income', 'in', '\u6536\u5165', '\u5165\u8D26', '\u6536'];
  var EXPENSE_WORDS = ['expense', 'out', '\u652F\u51FA', '\u51FA\u8D26', '\u652F'];

  function trim(s) { return String(s == null ? '' : s).replace(/^\s+|\s+$/g, ''); }
  function pad2(n) { return n < 10 ? '0' + n : '' + n; }
  function lower(s) { return trim(s).toLowerCase().replace(/\s+/g, ''); }

  /* ---------- category normalisation ---------- */
  // returns { name, type, defined }
  function resolveCategory(raw, fallbackType) {
    var key = lower(raw);
    var list = global.FIN_CATEGORIES || [];
    for (var i = 0; i < list.length; i++) {
      var c = list[i];
      if (lower(c.name) === key) return { name: c.name, type: c.type, defined: true };
      var al = c.alias || [];
      for (var j = 0; j < al.length; j++) {
        if (lower(al[j]) === key) return { name: c.name, type: c.type, defined: true };
      }
    }
    return { name: trim(raw), type: fallbackType, defined: false };
  }

  /* ---------- dates ---------- */
  function normDate(raw) {
    var m = DATE_RE.exec(trim(raw));
    if (!m) return null;
    var y = +m[1], mo = +m[2], d = +m[3];
    if (mo < 1 || mo > 12 || d < 1 || d > 31) return null;
    var dt = new Date(y, mo - 1, d);
    if (dt.getFullYear() !== y || dt.getMonth() !== mo - 1 || dt.getDate() !== d) return null;
    return y + '-' + pad2(mo) + '-' + pad2(d);
  }

  /* ---------- amounts ---------- */
  function parseAmount(raw) {
    var s = trim(raw);
    if (!s) return null;
    var neg = false;
    // parentheses, ASCII or full width, mean "negative"
    if (/^\(.*\)$/.test(s) || /^\uFF08.*\uFF09$/.test(s)) { neg = true; s = s.slice(1, -1); }
    s = s.replace(AMOUNT_NOISE_RE, '');
    if (!/^[+-]?\d+(\.\d+)?$/.test(s)) return null;
    var v = parseFloat(s);
    if (!isFinite(v)) return null;
    return neg ? -Math.abs(v) : v;
  }

  function typeOfWord(raw) {
    var k = lower(raw);
    if (INCOME_WORDS.indexOf(k) >= 0) return 'income';
    if (EXPENSE_WORDS.indexOf(k) >= 0) return 'expense';
    return null;
  }

  /* ---------- header recognition ---------- */
  function matchHeaderField(cell) {
    var k = lower(cell);
    for (var field in HEADER_KEYS) {
      if (HEADER_KEYS[field].indexOf(k) >= 0) return field;
    }
    return null;
  }

  /* ---------- line splitting ---------- */
  function isTableLine(line) { return line.indexOf('|') >= 0; }

  function splitTable(line) {
    var s = line;
    if (/^\|/.test(s)) s = s.slice(1);
    if (/\|$/.test(s)) s = s.slice(0, -1);
    return s.split('|').map(trim);
  }

  function isSeparatorRow(cells) {
    if (!cells.length) return false;
    for (var i = 0; i < cells.length; i++) {
      if (!/^:?-{2,}:?$/.test(cells[i].replace(/\s/g, ''))) return false;
    }
    return true;
  }

  function splitFree(line) {
    // prefer splitting on comma / semicolon / tab, but only when the result looks like
    // "date category amount"; otherwise fall back to whitespace
    if (/[,\t;\uFF0C\uFF1B]/.test(line)) {
      var parts = line.split(/[,\t;\uFF0C\uFF1B]/).map(trim).filter(function (s) { return s !== ''; });
      if (parts.length >= 3 && normDate(parts[0]) && parseAmount(parts[2]) !== null) return parts;
      if (parts.length >= 3 && normDate(parts[0]) && parseAmount(parts[3]) !== null) return parts;
    }
    return line.split(/\s+/).filter(function (s) { return s !== ''; });
  }

  /* ---------- field location ---------- */
  // tokens: array of strings; header: optional map { date: idx, category: idx, ... }
  // returns { date, category, type, amount, note }, each a string or null
  //
  // Order of location: header map > date > category > amount > type word > note
  // A type word is adopted by position:
  //   before the category, or between category and amount -> a real "type" field, adopt it
  //   after the amount                                    -> a word inside the note, ignore it
  function locate(tokens, header) {
    var out = { date: null, category: null, type: null, amount: null, note: null };
    var used = {}, idx = {};

    function take(field, i) {
      if (i == null || i < 0 || i >= tokens.length || used[i]) return false;
      used[i] = true; out[field] = tokens[i]; idx[field] = i;
      return true;
    }
    function free(i) { return !used[i] && i !== typeIdx; }

    if (header) for (var f in header) take(f, header[f]);

    // type word candidate: found now, adopted later once category and amount are known
    var typeIdx = -1;
    if (out.type === null) {
      for (var i = 0; i < tokens.length; i++) {
        if (used[i]) continue;
        if (tokens[i].length <= 6 && typeOfWord(tokens[i])) { typeIdx = i; break; }
      }
    }

    // date
    if (out.date === null) {
      for (var j = 0; j < tokens.length; j++) {
        if (free(j) && normDate(tokens[j])) { take('date', j); break; }
      }
    }

    // category: the first token that is neither a date, nor a type word, nor purely numeric
    //           (pure numbers must be excluded, otherwise a | date | amount | category | column
    //           order would mistake the amount for the category)
    if (out.category === null) {
      var fallback = -1;
      for (var m = 0; m < tokens.length; m++) {
        if (!free(m) || tokens[m] === '') continue;
        if (fallback < 0) fallback = m;
        if (parseAmount(tokens[m]) === null) { take('category', m); break; }
      }
      if (out.category === null && fallback >= 0) take('category', fallback);
    }

    // amount: the first parseable number to the right of the category; if none, scan globally
    //         scanning left to right rather than right to left keeps a plain number inside the
    //         note (e.g. "table for 2") from being read as the amount
    if (out.amount === null) {
      var c = idx.category != null ? idx.category : -1;
      for (var q = c + 1; q < tokens.length; q++) {
        if (free(q) && parseAmount(tokens[q]) !== null) { take('amount', q); break; }
      }
      if (out.amount === null) {
        for (var k = tokens.length - 1; k >= 0; k--) {
          if (free(k) && parseAmount(tokens[k]) !== null) { take('amount', k); break; }
        }
      }
    }

    // type word: decode by position
    if (out.type === null && typeIdx >= 0) {
      var cat = idx.category, amt = idx.amount;
      var adopt;
      if (cat == null) adopt = false;                 // no category at all, most likely the note
      else if (typeIdx < cat) adopt = true;           // type word before the category
      else if (amt == null) adopt = true;
      else if (typeIdx < amt) adopt = true;           // between category and amount
      else adopt = false;                             // after the amount -> note
      if (adopt) take('type', typeIdx);
    }

    // note: whatever is left, joined
    var rest = [];
    for (var n = 0; n < tokens.length; n++) if (!used[n] && tokens[n] !== '') rest.push(tokens[n]);
    if (rest.length) out.note = rest.join(' ');
    return out;
  }

  /* ---------- entry point ---------- */
  function parse(text) {
    var records = [];
    var warnings = [];
    var ignored = 0;
    var lines = String(text == null ? '' : text).replace(/^\uFEFF/, '').split(/\r\n|\r|\n/);
    var header = null;
    var seen = {};

    for (var i = 0; i < lines.length; i++) {
      var lineNo = i + 1;
      var raw = lines[i];
      var line = trim(raw);

      if (line === '') continue;
      if (/^#{1,6}\s/.test(line) || /^#{1,6}$/.test(line)) { header = null; continue; }
      if (/^>/.test(line)) continue;
      if (/^<!--/.test(line) || /^\/\//.test(line)) continue;

      var tokens = null;
      var isTable = isTableLine(line);

      if (isTable) {
        var cells = splitTable(line);
        if (isSeparatorRow(cells)) continue;
        // header row?
        var probe = locate(cells, null);
        if (probe.date === null && probe.amount === null) {
          var map = {};
          var hit = 0;
          for (var c = 0; c < cells.length; c++) {
            var fld = matchHeaderField(cells[c]);
            if (fld && map[fld] == null) { map[fld] = c; hit++; }
          }
          if (hit >= 2) { header = map; continue; }
        }
        tokens = cells;
      } else {
        tokens = splitFree(line);
      }

      var loc = locate(tokens, isTable ? header : null);

      // "data-like" test: it carries a date shape, or sits inside a table whose header we know.
      // Anything else without a date shape is prose: counted as noise, never warned, to avoid noise.
      var looksLikeData = DATE_LIKE_RE.test(line) || (isTable && !!header);

      if (loc.date === null) {
        if (looksLikeData) {
          warnings.push({ line: lineNo, text: line, reason: 'no valid date (expected YYYY-MM-DD, YYYY/MM/DD, YYYY.MM.DD or the CJK date form, and the date must exist)' });
        } else {
          ignored++;
        }
        continue;
      }
      var date = normDate(loc.date);
      if (!date) {
        warnings.push({ line: lineNo, text: line, reason: 'date "' + loc.date + '" does not exist' });
        continue;
      }
      if (loc.category === null || trim(loc.category) === '') {
        warnings.push({ line: lineNo, text: line, reason: 'category is missing' });
        continue;
      }
      if (loc.amount === null) {
        warnings.push({ line: lineNo, text: line, reason: 'no parseable amount' });
        continue;
      }
      var amt = parseAmount(loc.amount);
      if (amt === null || amt === 0) {
        warnings.push({ line: lineNo, text: line, reason: amt === 0 ? 'amount is 0, skipped' : 'amount "' + loc.amount + '" cannot be parsed' });
        continue;
      }

      // explicit type (type column / leading type word) wins; otherwise judge by the sign
      var explicit = loc.type ? typeOfWord(loc.type) : null;
      var type = explicit || (amt > 0 ? 'income' : 'expense');
      var cat = resolveCategory(loc.category, type);

      // a defined category whose direction contradicts the row wins, with a warning
      if (cat.defined && cat.type !== type) {
        warnings.push({
          line: lineNo, text: line,
          reason: 'category "' + cat.name + '" is defined as ' + (cat.type === 'income' ? 'income' : 'expense') +
                  ' in config/categories.js, which contradicts this row; reclassified to match the config'
        });
        type = cat.type;
      }

      var amount = Math.abs(amt);
      var rec = {
        line: lineNo,
        date: date,
        month: date.slice(0, 7),
        category: cat.name,
        rawCategory: trim(loc.category),
        defined: cat.defined,
        type: type,
        amount: amount,
        signed: type === 'income' ? amount : -amount,
        note: loc.note ? trim(loc.note) : ''
      };

      var sig = rec.date + '|' + rec.category + '|' + rec.type + '|' + rec.amount.toFixed(2) + '|' + rec.note;
      if (seen[sig]) {
        warnings.push({ line: lineNo, text: line, reason: 'exact duplicate of line ' + seen[sig] + '; kept, but please verify' });
      } else {
        seen[sig] = lineNo;
      }

      records.push(rec);
    }

    return { records: records, warnings: warnings, ignored: ignored };
  }

  global.FinParser = { parse: parse, normDate: normDate, parseAmount: parseAmount };
})(window);
