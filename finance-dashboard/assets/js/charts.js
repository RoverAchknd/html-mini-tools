/*
 * assets/js/charts.js - dependency-free charts (SVG drawn by hand)
 *
 * No CDN, no third-party library: renders offline and on file:// as well.
 *
 * API:
 *   FinCharts.donut(el, items, opts)        donut chart (share per category)
 *   FinCharts.bars(el, rows, opts)          horizontal grouped bars (actual vs planned)
 *   FinCharts.lines(el, cfg)                line chart (month-end comparison)
 */
(function (global) {
  'use strict';

  var NS = 'http://www.w3.org/2000/svg';

  function svgEl(name, attrs) {
    var n = document.createElementNS(NS, name);
    if (attrs) for (var k in attrs) n.setAttribute(k, attrs[k]);
    return n;
  }
  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }
  function clear(node) { while (node.firstChild) node.removeChild(node.firstChild); }
  function f(n) { return Math.round(n * 100) / 100; }

  /* compact form of an amount, used on axes: 980, 1.2k, 12k, 120k */
  function shortNum(v) {
    var a = Math.abs(v);
    if (a >= 10000) return (v / 1000).toFixed(0) + 'k';
    if (a >= 1000) return (v / 1000).toFixed(1).replace(/\.0$/, '') + 'k';
    return String(Math.round(v));
  }

  /* axis ticks: cut the range into even steps */
  function niceScale(min, max, count) {
    min = Math.min(min, 0);
    max = Math.max(max, 0);
    if (min === max) { max = min + 1; }
    var span = max - min;
    var raw = span / (count || 4);
    var mag = Math.pow(10, Math.floor(Math.log(raw) / Math.LN10));
    var norm = raw / mag;
    var step = (norm <= 1 ? 1 : norm <= 2 ? 2 : norm <= 2.5 ? 2.5 : norm <= 5 ? 5 : 10) * mag;
    return { min: Math.floor(min / step) * step, max: Math.ceil(max / step) * step, step: step };
  }

  /* ================= donut chart ================= */
  function donut(host, items, opts) {
    opts = opts || {};
    clear(host);
    var total = 0, i;
    for (i = 0; i < items.length; i++) total += items[i].value;

    var wrap = el('div', 'donut-wrap');
    if (!items.length || total <= 0) {
      wrap.appendChild(el('p', 'empty-note', 'No data to show in the current range'));
      host.appendChild(wrap);
      return;
    }

    var W = 240, cx = 120, cy = 120, R = 112, r = 72;
    var svg = svgEl('svg', { viewBox: '0 0 ' + W + ' ' + W, class: 'donut-svg', role: 'img' });
    svg.appendChild(svgEl('title')).textContent = opts.title || 'Share per category';

    var start = -Math.PI / 2;
    for (i = 0; i < items.length; i++) {
      var it = items[i];
      if (it.value <= 0) continue;
      var ang = it.value / total * Math.PI * 2;
      var end = start + ang;
      var node;
      if (ang >= Math.PI * 2 - 1e-4) {
        // one category fills the whole circle: an arc cannot express 360 degrees,
        // so fall back to a stroked circle
        node = svgEl('circle', {
          cx: cx, cy: cy, r: (R + r) / 2,
          fill: 'none', stroke: it.color, 'stroke-width': R - r
        });
      } else {
        var large = ang > Math.PI ? 1 : 0;
        var p0 = [cx + R * Math.cos(start), cy + R * Math.sin(start)];
        var p1 = [cx + R * Math.cos(end), cy + R * Math.sin(end)];
        var p2 = [cx + r * Math.cos(end), cy + r * Math.sin(end)];
        var p3 = [cx + r * Math.cos(start), cy + r * Math.sin(start)];
        var d = 'M' + f(p0[0]) + ' ' + f(p0[1]) +
                ' A' + R + ' ' + R + ' 0 ' + large + ' 1 ' + f(p1[0]) + ' ' + f(p1[1]) +
                ' L' + f(p2[0]) + ' ' + f(p2[1]) +
                ' A' + r + ' ' + r + ' 0 ' + large + ' 0 ' + f(p3[0]) + ' ' + f(p3[1]) + ' Z';
        node = svgEl('path', { d: d, fill: it.color });
      }
      var tip = svgEl('title');
      tip.textContent = it.label + ': ' + opts.fmt(it.value) + ' (' + (it.value / total * 100).toFixed(1) + '%)';
      node.appendChild(tip);
      svg.appendChild(node);
      start = end;
    }

    // centre text
    var t1 = svgEl('text', { x: cx, y: cy - 8, 'text-anchor': 'middle', class: 'donut-center-label' });
    t1.textContent = opts.centerLabel || '';
    var t2 = svgEl('text', { x: cx, y: cy + 18, 'text-anchor': 'middle', class: 'donut-center-value' });
    t2.textContent = opts.centerValue || '';
    svg.appendChild(t1); svg.appendChild(t2);
    wrap.appendChild(svg);

    // legend
    var legend = el('ul', 'donut-legend');
    for (i = 0; i < items.length; i++) {
      var li = el('li');
      var sw = el('span', 'swatch');
      sw.style.backgroundColor = items[i].color;
      li.appendChild(sw);
      li.appendChild(el('span', 'lg-name', items[i].label));
      li.appendChild(el('span', 'lg-val', opts.fmt(items[i].value)));
      li.appendChild(el('span', 'lg-pct', (items[i].value / total * 100).toFixed(1) + '%'));
      legend.appendChild(li);
    }
    wrap.appendChild(legend);
    host.appendChild(wrap);
  }

  /* ================= horizontal grouped bars ================= */
  function bars(host, rows, opts) {
    opts = opts || {};
    clear(host);
    if (!rows.length) {
      host.appendChild(el('p', 'empty-note', 'No data to show in the current range'));
      return;
    }
    var max = 0, i;
    for (i = 0; i < rows.length; i++) {
      max = Math.max(max, rows[i].actual || 0, rows[i].plan || 0);
    }
    if (max <= 0) max = 1;

    var legend = el('div', 'bar-legend');
    var lg1 = el('span', 'lg-item');
    var s1 = el('span', 'swatch'); s1.style.backgroundColor = '#0b0b0b';
    lg1.appendChild(s1); lg1.appendChild(el('span', null, 'Actual'));
    var lg2 = el('span', 'lg-item');
    var s2 = el('span', 'swatch'); s2.style.backgroundColor = '#cfd3d8';
    lg2.appendChild(s2); lg2.appendChild(el('span', null, 'Planned'));
    legend.appendChild(lg1); legend.appendChild(lg2);
    host.appendChild(legend);

    var list = el('div', 'bar-rows');
    for (i = 0; i < rows.length; i++) {
      var row = rows[i];
      var line = el('div', 'bar-row');

      var label = el('div', 'bar-label', row.label);
      if (row.undefined) label.appendChild(el('span', 'tag-undef', 'undefined'));
      line.appendChild(label);

      var track = el('div', 'bar-track');
      var a = el('div', 'bar-fill actual' + (row.over ? ' over' : ''));
      a.style.width = (row.actual > 0 ? Math.max(row.actual / max * 100, 0.6) : 0) + '%';
      a.appendChild(el('span', 'bar-tip', row.label + ' actual ' + opts.fmt(row.actual)));
      track.appendChild(a);
      if (row.plan != null) {
        var p = el('div', 'bar-fill plan');
        p.style.width = (row.plan > 0 ? Math.max(row.plan / max * 100, 0.6) : 0) + '%';
        p.appendChild(el('span', 'bar-tip', row.label + ' planned ' + opts.fmt(row.plan)));
        track.appendChild(p);
      } else {
        // no plan: keep an equal-height placeholder so rows stay aligned; the value column
        // on the right explains the gap with a dash
        track.appendChild(el('div', 'bar-noplan'));
      }
      line.appendChild(track);

      var val = el('div', 'bar-value');
      val.appendChild(el('span', 'bv-actual' + (row.over ? ' over' : ''), opts.fmt(row.actual)));
      val.appendChild(el('span', 'bv-sep', ' / '));
      val.appendChild(el('span', 'bv-plan', row.plan != null ? opts.fmt(row.plan) : '-'));
      line.appendChild(val);

      list.appendChild(line);
    }
    host.appendChild(list);

    // X axis ticks (values at 0, 25, 50, 75, 100 percent)
    var axis = el('div', 'bar-axis');
    var spacer = el('div', 'bar-label');
    var ticks = el('div', 'bar-ticks');
    [0, 0.25, 0.5, 0.75, 1].forEach(function (t) {
      var tk = el('span', null, opts.fmtShort ? opts.fmtShort(max * t) : shortNum(max * t));
      tk.style.left = (t * 100) + '%';
      ticks.appendChild(tk);
    });
    var tail = el('div', 'bar-value');
    axis.appendChild(spacer); axis.appendChild(ticks); axis.appendChild(tail);
    host.appendChild(axis);
  }

  /* ================= line chart (month-end comparison) ================= */
  function lines(host, cfg) {
    clear(host);
    var labels = cfg.labels || [];
    var series = cfg.series || [];
    if (labels.length < 2) {
      host.appendChild(el('p', 'empty-note', 'The month-end line chart needs at least 2 calendar months of data'));
      return;
    }

    // legend
    var legend = el('div', 'bar-legend');
    series.forEach(function (s) {
      var item = el('span', 'lg-item');
      var sw = el('span', 'swatch'); sw.style.backgroundColor = s.color;
      item.appendChild(sw); item.appendChild(el('span', null, s.name));
      legend.appendChild(item);
    });
    host.appendChild(legend);

    var W = 720, H = 300, L = 62, R = 20, T = 18, B = 42;
    var pw = W - L - R, ph = H - T - B;

    var min = 0, max = 0;
    series.forEach(function (s) {
      s.values.forEach(function (v) { if (v < min) min = v; if (v > max) max = v; });
    });
    var sc = niceScale(min, max, 4);

    function x(i) { return L + (labels.length === 1 ? pw / 2 : pw * i / (labels.length - 1)); }
    function y(v) { return T + ph - (v - sc.min) / (sc.max - sc.min) * ph; }

    var svg = svgEl('svg', { viewBox: '0 0 ' + W + ' ' + H, class: 'line-svg', role: 'img' });
    svg.appendChild(svgEl('title')).textContent = cfg.title || 'Month-end comparison';

    // highlight the month currently filtered on
    if (cfg.highlight != null && cfg.highlight >= 0 && cfg.highlight < labels.length) {
      var hx = x(cfg.highlight);
      var bw = Math.min(56, pw / labels.length);
      svg.appendChild(svgEl('rect', {
        x: f(hx - bw / 2), y: T, width: f(bw), height: ph, class: 'line-highlight'
      }));
    }

    // grid and Y axis ticks
    for (var v = sc.min; v <= sc.max + sc.step / 2; v += sc.step) {
      var gy = y(v);
      var zero = Math.abs(v) < sc.step / 1000;
      svg.appendChild(svgEl('line', { x1: L, y1: f(gy), x2: W - R, y2: f(gy), class: zero ? 'grid-zero' : 'grid' }));
      var tx = svgEl('text', { x: L - 10, y: f(gy + 4), 'text-anchor': 'end', class: 'axis-text' });
      tx.textContent = shortNum(v);
      svg.appendChild(tx);
    }

    // X axis labels
    labels.forEach(function (lb, i) {
      var t = svgEl('text', {
        x: f(x(i)), y: H - B + 22, 'text-anchor': 'middle',
        class: 'axis-text' + (cfg.highlight === i ? ' axis-strong' : '')
      });
      t.textContent = lb;
      svg.appendChild(t);
    });

    // lines and data points
    series.forEach(function (s) {
      var d = '';
      s.values.forEach(function (val, i) { d += (i ? ' L' : 'M') + f(x(i)) + ' ' + f(y(val)); });
      svg.appendChild(svgEl('path', { d: d, fill: 'none', stroke: s.color, 'stroke-width': 2, class: 'line-path' }));
      s.values.forEach(function (val, i) {
        var c = svgEl('circle', { cx: f(x(i)), cy: f(y(val)), r: cfg.highlight === i ? 5 : 4, fill: '#fff', stroke: s.color, 'stroke-width': 2 });
        var tip = svgEl('title');
        tip.textContent = labels[i] + ' / ' + s.name + ': ' + cfg.fmt(val);
        c.appendChild(tip);
        svg.appendChild(c);
      });
    });

    host.appendChild(svg);
  }

  global.FinCharts = { donut: donut, bars: bars, lines: lines, shortNum: shortNum };
})(window);
