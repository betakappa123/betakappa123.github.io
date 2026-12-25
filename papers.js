/* The long article inside each project page: its charts, number tables and contents list. */
(() => {
const GOLD = '#cf8f2c', GREEN = '#2f9d77', BLUE = '#5b8fd6';
const pct = v => v + '%', usd = v => (v < 0 ? '−$' : '$') + Math.abs(v).toFixed(2), signed = v => (v < 0 ? '−' : '') + Math.abs(v).toFixed(2);
const money = v => { const a = Math.abs(v), s = v < 0 ? '−$' : '$'; return a >= 1e6 ? s + (a / 1e6).toFixed(2) + ' million' : s + Math.round(a / 1e3) + ',000'; };
const seasons = ['2014-15', '2015-16', '2016-17', '2017-18', '2018-19', '2019-20', '2020-21', '2021-22', '2022-23', '2023-24', '2024-25', '2025-26'];
const steps = (a, b, s) => Array.from({ length: Math.round((b - a) / s) + 1 }, (_, i) => +(a + i * s).toFixed(4));

/* profit in the Yunnan model: 50 tonnes, minus beans, roasting, shipping, tariff and marketing */
const profit = (price, ship, tariff, ads) => 50000 * (price * (1 - tariff) - 11.5 - ship) - ads;
const prices = steps(15, 30, .5), help = steps(0, 40, 1);

const figs = {
  'nba-stakes': { kind: 'bars', max: 4, fmt: v => v + '×', head: ['Kind of possession', 'Counts for'], note: 'Average over 12 seasons.',
    rows: [['Garbage time', .09, GREEN, 'Fourth quarter or overtime, with one team at least 97% sure to win.'], ['Average', 1, GREEN, 'Every season is scaled so its average possession counts once.'], ['Clutch', 3.4, GOLD, 'Last five minutes or overtime, with the score within five points.']] },
  'nba-top': { kind: 'bars', max: 300, fmt: v => v, range: true, head: ['Season', 'Points added'], note: 'Thin lines: 80% range. Traded players count once per team.',
    rows: [['Patty Mills, 2018-19', 208, GOLD, 120, 296], ['Alex Caruso, 2025-26', 189, GREEN, 132, 245], ['Patty Mills, 2020-21', 188, GOLD, 98, 278], ['Patty Mills, 2019-20', 183, GOLD, 106, 261], ['Patty Mills, 2016-17', 180, GOLD, 102, 257], ['Immanuel Quickley, 2022-23', 177, GREEN, 113, 241], ['Immanuel Quickley, 2021-22', 175, GREEN, 98, 252], ['Patrick Patterson, 2016-17', 169, GREEN, 105, 233], ['Chris Paul, 2023-24', 157, GREEN, 109, 206], ['Lou Williams, 2018-19', 154, GREEN, 63, 245]] },
  'nba-repeat': { kind: 'dots', min: -.2, max: 1, fmt: signed, head: ['What we checked', 'Correlation with next season'], note: 'Overall value is partly steady by design, because each rating also uses the two seasons before it.',
    rows: [['Overall value', .88, GOLD], ['Extra when trailing by 10+', .03, GREEN], ['Extra in high-stakes moments', -.02, GREEN], ['Extra at home', -.03, GREEN], ['Extra away', -.03, GREEN], ['Extra on a back-to-back', -.03, GREEN], ['Extra in the clutch', -.04, GREEN], ['Extra when leading by 10+', -.05, GREEN]] },
  'nba-trust': { kind: 'bars', max: 62, fmt: pct, head: ['Coach’s trust', 'Dropped out of the rotation'], note: '915 bench players on playoff teams, split into three equal groups. Dropped out means under five minutes a game, from injury or by choice.',
    rows: [['Least trusted', 55, GOLD], ['In the middle', 38, GREEN], ['Most trusted', 11, GREEN]] },
  'nba-trend': { kind: 'lines', x: seasons, xt: [0, 5, 11], y: [30, 46], yt: [30, 35, 40, 45], fmt: pct, xn: 'Season', note: 'Close means the score is within 10 points. The scale starts at 30%.',
    s: [['Close, late minutes', GOLD, [43.8, 44.1, 44, 43.6, 41.2, 40.2, 39.4, 37.7, 36.8, 35.7, 36.1, 36.8]], ['All minutes', GREEN, [37.3, 38, 38.2, 38.3, 38, 38.2, 37.2, 36.5, 35.8, 35.9, 36.7, 38.4]]] },

  'yun-kilo': { kind: 'stack', max: 28, fmt: usd, parts: [['Beans, roasting, shipping and marketing', GREEN], ['Tariff', BLUE], ['Left over as profit', GOLD]], head: ['Market', 'Selling price'], note: 'Planning assumptions, not quotes. Profit is before overhead, tax and a distributor’s cut.',
    rows: [['Australia', [14.3, 0, 13.7]], ['Japan', [13.5, 0, 12.5]], ['Germany', [15.5, 1.35, 10.15]], ['United States', [15.7, 7, 5.3]], ['China, at home', [12.6, 0, 3.9]]] },
  'yun-rank': { kind: 'bars', max: 88, fmt: v => v.toFixed(1), ref: [80, 'Priority: 80'], head: ['Market', 'Score'], note: 'The score mixes one measured number, growth, with assumptions about cost, tariffs, shipping and taste.',
    rows: [['Australia', 77.8, GOLD], ['Japan', 77.3, GOLD], ['China, at home', 64.4, GREEN], ['Germany', 56, GREEN], ['United States', 32.9, GREEN], ['South Korea', null], ['Singapore', null]] },
  'yun-price': { kind: 'lines', x: prices, xt: [0, 10, 20, 30], xf: v => '$' + v, y: [-3e5, 9e5], yt: [-3e5, 0, 3e5, 6e5, 9e5], yf: v => v ? (v < 0 ? '−$' : '$') + Math.abs(v / 1e3) + 'K' : '$0', fmt: money, xn: 'Price per kilo', every: 4, ref: [195000, 'Selling at home: $195,000'], note: 'Assumes the same 50 tonnes sell at every price, which a real buyer may not agree with.',
    s: [['Japan', GOLD, prices.map(p => profit(p, .8, 0, 6e4))], ['United States', GREEN, prices.map(p => profit(p, 2.2, .25, 1e5))]] },

  'hr-gaps': { kind: 'pairs', max: 40, fmt: pct, head: ['Group', 'Share who left'], note: 'Average for everyone: 16.1%.',
    rows: [['First year or so', 34.9, 'Ten years or more', 10.4], ['Worked overtime', 30.5, 'No overtime', 10.4], ['Lowest-paid 25%', 29.3, 'Best-paid 25%', 10.4], ['No stock options', 24.4, 'Level 2 options', 7.6], ['Least satisfied', 22.8, 'Most satisfied', 11.3]] },
  'hr-line': { kind: 'lines', x: steps(.1, .85, .05), xt: [0, 5, 10, 15], xf: v => v.toFixed(2), y: [0, 100], yt: [0, 25, 50, 75, 100], fmt: pct, xn: 'Risk score needed to be flagged', mark: [.31, 'Our line: 0.31'], note: 'Measured on the training side, so the drawer stayed locked.',
    s: [['Flags that were right', GOLD, [26, 31, 38, 44, 51, 54, 60, 70, 76, 80, 88, 95, 93, 97, 100, 100]], ['Leavers found', GREEN, [86, 81, 76, 69, 62, 55, 51, 47, 41, 39, 32, 27, 23, 17, 11, 5]]] },
  'hr-pay': { kind: 'lines', x: help, xt: [0, 10, 20, 30, 40], xf: pct, y: [-8e6, 8e6], yt: [-8e6, -4e6, 0, 4e6, 8e6], yf: v => v ? (v < 0 ? '−$' : '$') + Math.abs(v / 1e6) + 'M' : '$0', fmt: money, xn: 'How often a check-in keeps a leaver', every: 5, zero: true, note: 'A made-up company of 5,000 people. None of these savings happened.',
    s: [['Check in with flagged people', GOLD, help.map(e => 806.12 * .5319 * 45000 * e / 100 - 1560061.5)], ['Check in with everybody', GREEN, help.map(e => 806.12 * 45000 * e / 100 - 7.5e6)]] },
  'hr-miss': { kind: 'bars', max: 80, fmt: pct, head: ['Group', 'Leavers found'], note: 'Held-out people only. Hover over or tap a bar for the counts.',
    rows: [['Under 40', 65, GREEN, '20 of the 31 people who left.'], ['40 and over', 31, GOLD, '5 of the 16 people who left.'], ['Women', 63, GREEN, '10 of the 16 people who left.'], ['Men', 48, GREEN, '15 of the 31 people who left.']] }
};

const make = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
const key = list => `<ul class="key">${list.map(([n, c]) => c ? `<li style="--c:${c}">${n}</li>` : `<li class="dash">${n}</li>`).join('')}</ul>`;

/* rows of bars, dots, pairs or stacked parts, in plain HTML so the text never shrinks */
const rowsOf = d => {
  const lo = d.min || 0, at = v => ((v - lo) / (d.max - lo)).toFixed(4);
  return d.rows.map((r, i) => {
    if (d.kind === 'pairs') return [`<b style="--c:${GOLD}">${r[0]}</b><b style="--c:${GREEN}">${r[2]}</b>`, `<u style="--a:${at(r[3])};--b:${at(r[1])}"></u><i class="dot" style="--a:${at(r[3])};--c:${GREEN}"></i><i class="dot" style="--a:${at(r[1])};--c:${GOLD}"></i><em class="lo" style="--a:${at(r[3])}">${d.fmt(r[3])}</em><em style="--a:${at(r[1])}">${d.fmt(r[1])}</em>`, `${r[0]}: ${d.fmt(r[1])} left. ${r[2]}: ${d.fmt(r[3])}.`];
    if (d.kind === 'stack') { let x = 0; const sum = r[1].reduce((a, b) => a + b); return [r[0], r[1].map((v, k) => { const h = v ? `<i class="part" style="--a:${at(x)};--w:${at(v)};--c:${d.parts[k][1]}">${v > 3 ? d.fmt(v) : ''}</i>` : ''; x += v; return h; }).join('') + `<em style="--a:${at(sum)}">${d.fmt(sum)}</em>`, `${r[0]}: sells at ${d.fmt(sum)}. ${d.parts.map((p, k) => `${p[0]}: ${d.fmt(r[1][k])}`).join('. ')}.`]; }
    if (r[1] == null) return [r[0], '<em class="none" style="--a:0">No data, so no score</em>', `${r[0]}: the market data does not cover it, so the tool does not rank it.`];
    if (d.kind === 'dots') return [r[0], `<u style="--a:${at(Math.min(0, r[1]))};--b:${at(Math.max(0, r[1]))}"></u><i class="dot" style="--a:${at(r[1])};--c:${r[2]}"></i><em style="--a:${at(Math.max(0, r[1]))}">${d.fmt(r[1])}</em>`, `${r[0]}: ${d.fmt(r[1])}.`];
    const tip = d.range ? `${r[0]}: ${d.fmt(r[1])} points. 80% range ${r[3]} to ${r[4]}.` : `${r[0]}: ${d.fmt(r[1])}. ${r[3] || ''}`;
    return [r[0].replace(/\d{4}-\d\d$/, '<span class="nw">$&</span>'), `<i class="fill" style="--w:${at(r[1])};--c:${r[2]}"></i>${d.range ? `<u class="rng" style="--a:${at(r[3])};--b:${at(r[4])}"></u>` : ''}<em style="--a:${at(d.range ? r[4] : d.ref && r[1] > d.ref[0] - 12 ? d.ref[0] : r[1])}">${d.fmt(r[1])}</em>`, tip];
  });
};
const htmlChart = (box, d, say) => {
  const list = rowsOf(d), zero = d.kind === 'dots' ? `<s style="--a:${((0 - d.min) / (d.max - d.min)).toFixed(4)}"></s>` : '', ref = d.ref ? `<s class="ref" style="--a:${(d.ref[0] / d.max).toFixed(4)}"><small>${d.ref[1]}</small></s>` : '';
  box.innerHTML = (d.parts ? key(d.parts) : '') + `<div class="rows ${d.kind}${d.ref ? ' refd' : ''}">${list.map(([n, t], i) => `<div class="r" tabindex="0" role="img" aria-label="${list[i][2]}" data-i="${i}"><span class="n">${n}</span><span class="t">${zero}${ref && i ? ref.replace(/<small>.*<\/small>/, '') : ref}${t}</span></div>`).join('')}</div>`;
  const fit = () => box.querySelectorAll('.part').forEach(p => p.classList.toggle('mute', p.scrollWidth > p.clientWidth)); if (d.parts) new ResizeObserver(fit).observe(box);
  const on = e => { const r = e.target.closest?.('.r'); if (r) say(list[r.dataset.i][2]); };
  box.addEventListener('pointerover', on); box.addEventListener('focusin', on); box.addEventListener('pointerleave', () => say()); box.addEventListener('focusout', () => say());
};

/* line charts, redrawn at the real width so the labels keep their size */
const lineChart = (box, d, say) => {
  box.innerHTML = key(d.ref ? [...d.s, [d.ref[1], 0]] : d.s) + '<div class="plot" tabindex="0" role="img"></div><p class="xn"></p>'; const plot = box.querySelector('.plot'); box.querySelector('.xn').textContent = d.xn; plot.setAttribute('aria-label', `Line chart of ${d.s.map(s => s[0]).join(' and ')} by ${d.xn.toLowerCase()}. Use the arrow keys to read values.`);
  const xf = d.xf || (v => v), yf = d.yf || d.fmt, n = d.x.length, num = typeof d.x[0] === 'number'; let W = 0, X, Y, cur = -1;
  const draw = () => {
    const w = plot.clientWidth; if (!w || w === W) return; W = w; const H = w < 460 ? 250 : 310, l = 14 + 8.4 * Math.max(...d.yt.map(v => String(yf(v)).length)), r = 14, t = 12, b = 26;
    X = i => l + (w - l - r) * (num ? (d.x[i] - d.x[0]) / (d.x[n - 1] - d.x[0]) : i / (n - 1)); Y = v => t + (H - t - b) * (1 - (v - d.y[0]) / (d.y[1] - d.y[0])); const mx = d.mark && l + (w - l - r) * (d.mark[0] - d.x[0]) / (d.x[n - 1] - d.x[0]);
    plot.innerHTML = `<svg width="${w}" height="${H}" aria-hidden="true">${d.yt.map(v => `<path class="grid${d.zero && !v ? ' base' : ''}" d="M${l} ${Y(v).toFixed(1)}H${w - r}"/><text x="${l - 8}" y="${(Y(v) + 4).toFixed(1)}" text-anchor="end">${yf(v)}</text>`).join('')}${d.xt.map((i, k) => `<text x="${X(i).toFixed(1)}" y="${H - 5}" text-anchor="${k === 0 ? 'start' : k === d.xt.length - 1 ? 'end' : 'middle'}">${xf(d.x[i])}</text>`).join('')}${d.ref ? `<path class="dash" d="M${l} ${Y(d.ref[0]).toFixed(1)}H${w - r}"/>` : ''}${mx ? `<path class="dash" d="M${mx.toFixed(1)} ${t}V${H - b}"/><text class="lab" x="${(mx + 8).toFixed(1)}" y="${H - b - 10}">${d.mark[1]}</text>` : ''}${d.s.map(([, c, v]) => `<path class="ln" pathLength="1" stroke="${c}" d="M${v.map((y, i) => `${X(i).toFixed(1)} ${Y(y).toFixed(1)}`).join('L')}"/>`).join('')}<g class="cur" visibility="hidden"><path class="hair" d="M0 ${t}V${H - b}"/>${d.s.map(([, c]) => `<circle r="5" fill="${c}"/>`).join('')}</g></svg>`; if (cur >= 0) mark(cur);
  };
  const mark = i => { cur = i; const g = plot.querySelector('.cur'); if (!g) return; if (i < 0) { g.setAttribute('visibility', 'hidden'); say(); return; } g.setAttribute('visibility', 'visible'); g.firstChild.setAttribute('transform', `translate(${X(i)} 0)`); [...g.querySelectorAll('circle')].forEach((c, k) => { c.setAttribute('cx', X(i)); c.setAttribute('cy', Y(d.s[k][2][i])); }); say(`${xf(d.x[i])}. ${d.s.map(s => `${s[0]}: ${d.fmt(s[2][i])}`).join('. ')}.`); };
  const near = e => { const x = e.clientX - plot.getBoundingClientRect().left; let k = 0; for (let i = 1; i < n; i++) if (Math.abs(X(i) - x) < Math.abs(X(k) - x)) k = i; if (k !== cur) mark(k); };
  plot.addEventListener('pointermove', near); plot.addEventListener('pointerdown', near); plot.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') mark(-1); }); plot.addEventListener('blur', () => mark(-1));
  plot.addEventListener('keydown', e => { const s = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (!s) return; e.preventDefault(); mark(cur < 0 ? (s > 0 ? 0 : n - 1) : Math.max(0, Math.min(n - 1, cur + s))); });
  new ResizeObserver(draw).observe(plot); draw();
};

/* every chart also comes as a plain table */
const table = d => {
  let head = d.head, rows;
  if (d.kind === 'lines') { const xf = d.xf || (v => v); head = [d.xn, ...d.s.map(s => s[0])]; rows = d.x.map((x, i) => [xf(x), ...d.s.map(s => d.fmt(s[2][i]))]).filter((_, i) => !d.every || i % d.every === 0 || i === d.x.length - 1); }
  else if (d.kind === 'pairs') rows = d.rows.flatMap(r => [[r[0], d.fmt(r[1])], [r[2], d.fmt(r[3])]]);
  else if (d.kind === 'stack') { head = [d.head[0], ...d.parts.map(p => p[0]), d.head[1]]; rows = d.rows.map(r => [r[0], ...r[1].map(d.fmt), d.fmt(r[1].reduce((a, b) => a + b))]); }
  else if (d.range) { head = [...head, '80% range']; rows = d.rows.map(r => [r[0], d.fmt(r[1]), `${r[3]} to ${r[4]}`]); }
  else rows = d.rows.map(r => [r[0], r[1] == null ? 'No data' : d.fmt(r[1])]);
  return `<details class="nums"><summary>Show the numbers</summary><div class="tbl"><table><thead><tr>${head.map(h => `<th scope="col">${h}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.map(c => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div></details>`;
};

/* fills in one project page after it opens */
window.paper = (body, dlg) => {
  const art = body.querySelector('.paper'); if (!art) return; const calm = matchMedia('(prefers-reduced-motion:reduce)').matches, go = el => el.scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'start' });
  const seen = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('on'); seen.unobserve(e.target); } }), { root: dlg, rootMargin: '0px 0px -12% 0px' });
  art.querySelectorAll('.fig').forEach(f => {
    const d = figs[f.dataset.fig], box = make('div', 'box'), note = make('p', 'cnote'); note.textContent = d.note; f.append(box, note); f.insertAdjacentHTML('beforeend', table(d));
    (d.kind === 'lines' ? lineChart : htmlChart)(box, d, s => { note.textContent = s || d.note; }); seen.observe(f);
  });
  const nav = make('nav', 'toc'), parts = [...art.querySelectorAll('.ptext section')]; nav.setAttribute('aria-label', 'In this article');
  const links = parts.map(s => { const b = make('button'); b.type = 'button'; b.textContent = s.querySelector('h4').textContent; b.onclick = () => go(s); nav.append(b); return b; }); art.querySelector('.phead').after(nav);
  const spy = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) links.forEach((b, i) => parts[i] === e.target ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current')); }), { root: dlg, rootMargin: '-18% 0px -76% 0px' }); parts.forEach(s => spy.observe(s));
  const read = make('button', 'btn'); read.type = 'button'; read.textContent = 'Read the full article'; read.onclick = () => go(art); body.querySelector('.btns').firstElementChild.after(read);
};
})();
