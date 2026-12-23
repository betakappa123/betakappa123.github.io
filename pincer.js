// The temporal pincer, told with data: many noisy signals become one decision. The red team works from the data forward, the blue team
// from the decision backward, and they meet at the insight. It shares its scroll with the photobook above it.
{
const $ = s => document.querySelector(s), clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, k) => a + (b - a) * k;
const seg = (x, a, b) => clamp((x - a) / (b - a)), ease = k => k * k * (3 - 2 * k), out = k => 1 - Math.pow(1 - k, 3);
const root = document.documentElement, road = $('#book'), cv = $('#pincer'), g = cv.getContext('2d'), say = $('#say'), box = $('.tenet'), marks = [...document.querySelectorAll('#steps li')];
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const RED = '255,94,72', BLUE = '82,170,255', GOLD = '246,189,98', PALE = '214,230,219';
const texts = [
  'Christopher Nolan calls it a temporal pincer: two teams, one problem, opposite ends of time.',
  'The red team starts with raw data and works forward. The blue team starts with the decision and works backward.',
  'They meet at the insight, and each side already has the half the other one needs.',
  'Now scroll back up. You’re on the blue team.',
  'You’re inverted now. The decision came first, and the data is catching up.'];

/* ---------- the signals: x runs from raw data (0) to the decision (1), y is a share of the band's height ---------- */
let N = 0, S = 150, base = [], jag = [], strays = [], dots = [];
let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const build = n => { if (n === N) return; N = n; seed = 11; const rank = [...Array(N).keys()]; for (let i = N - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [rank[i], rank[j]] = [rank[j], rank[i]]; }
  base = []; jag = []; dots = [];
  for (let i = 0; i < N; i++) { const p = (i + .5) / N - .5, q = (rank[i] + .5) / N - .5, b = Math.min(2, Math.floor(i / N * 3)), c = (b - 1) * .3, inb = ((i / N * 3) % 1 - .5) * .19, row = new Float32Array(S + 1), nz = new Float32Array(S + 1); let w = 0;
    for (let s = 0; s <= S; s++) { const x = s / S, sort = ease(seg(x, .16, .37)), group = ease(seg(x, .6, .76)), last = ease(seg(x, .82, .995)); w = w * .55 + (rnd() - .5); row[s] = mix(mix(mix(q, p, sort) * mix(.94, .8, sort), c + inb, group), 0, last); nz[s] = w * .17 * (1 - ease(seg(x, .14, .33))); if (x < .3 && s % 5 === i % 5) dots.push([i, s, .6 + rnd() * .9]); }
    base.push(row); jag.push(nz); }
  strays = [...Array(Math.round(N * .7))].map(() => [.01 + rnd() * .24, (rnd() - .5) * 1.12, 1 + rnd() * 1.4]); };

let vw, vh, ch, top, len, phone, X0, X1, cy, H, R, flat, done = false;
const measure = () => { flat = root.classList.contains('flat'); vw = root.clientWidth; vh = innerHeight; phone = vw < 820; R = Math.min(2, devicePixelRatio || 1); ch = cv.clientHeight; cv.width = Math.round(cv.clientWidth * R); cv.height = Math.round(ch * R);
  const b = road.getBoundingClientRect(), p = $('#steps').offsetLeft + 2; top = b.top + scrollY; len = b.height / vh - 1; X0 = p; X1 = vw - p; H = flat ? ch * .62 : vh * (phone ? .15 : .205); cy = flat ? ch * .46 : vh * (phone ? .845 : .83); build(phone ? 26 : 42); done = false; };
const well = (x, p) => { const dx = (x - .5) * (X1 - X0) / H, q = (dx * dx + p * p) / .05; return .2 / Math.pow(1 + q, 1.25); };                // the lines sink around the insight, like the surface does around the ball
const Y = (i, s, T, sink) => { const x = s / S, y = base[i][s]; return cy + H * (y + jag[i][s] * (1 + .16 * Math.sin(T * 1.7 + i * 2.1 + s * .4)) + well(x, y) * sink); };
const X = x => mix(X0, X1, x);

let side = 1, tag = 1, sy = scrollY, last = performance.now(), T = 0, prevY = scrollY, run = 0, seen = false, told = -1, tellAt = 0;
const tell = (k, now) => { if (k === told || now < tellAt) return; const first = told < 0; told = k; if (first || calm) { say.textContent = texts[k]; return; } say.style.opacity = 0; tellAt = now + 320; setTimeout(() => { say.textContent = texts[told]; say.style.opacity = 1; }, 240); };
const frame = now => { requestAnimationFrame(frame);
  const dt = Math.min(.05, (now - last) / 1000); last = now; T += dt; const y = scrollY; sy = Math.abs(y - sy) < .2 ? y : mix(sy, y, 1 - Math.exp(-dt * 9)); const v = (sy - top) / vh;
  if (y !== prevY) { run = Math.sign(y - prevY) === Math.sign(run) ? run + y - prevY : y - prevY; prevY = y; if (Math.abs(run) > 24) side = Math.sign(run); }
  if (flat !== root.classList.contains('flat')) measure();
  if (flat) { if (!done) { done = true; paint(.5, 1, 1, 0); tell(2, now); } return; }
  if (v < -1.05 || v > len + 1.05) { if (seen) { seen = false; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height); window.pin = null; } return; } seen = true;
  tag = mix(tag, side, 1 - Math.exp(-dt * 7));
  const x = seg(v, .5, len - .16), u = x + .66 * Math.sin(2 * Math.PI * x) / (2 * Math.PI), inn = ease(seg(v, -.75, -.1)), go = seg(v, .3, .55);
  window.pin = [X(u) / vw, X(1 - u) / vw, .62 * go, side]; paint(u, inn, go, 1);
  tell(side < 0 && v < len + .3 && u > .04 && u < .93 ? 4 : u < .02 ? 0 : u < .42 ? 1 : u < .86 ? 2 : 3, now);
  const f = (1 - seg(v, len - .02, len + .1)).toFixed(3); if (f !== frame.f) { frame.f = f; road.style.setProperty('--floor', f); } };

const paint = (u, inn, go, moving) => {
  g.setTransform(R, 0, 0, R, 0, 0); g.clearRect(0, 0, vw, ch); g.globalAlpha = 1; g.lineJoin = 'round';
  const a = u, b = 1 - u, met = a >= b, lo = Math.min(a, b), hi = Math.max(a, b), sink = ease(seg(u, .3, .5)), xa = X(a), xb = X(b), t = moving ? T : 3;
  const all = new Path2D(); for (let i = 0; i < N; i++) for (let s = 0; s <= S; s++) all[s ? 'lineTo' : 'moveTo'](X(s / S), Y(i, s, t, sink));
  g.lineWidth = 1; g.strokeStyle = `rgba(${PALE},${.2 * inn})`; g.stroke(all);
  const part = (p, q, c, k = 1) => { if (q - p < .001) return; g.save(); g.beginPath(); g.rect(X(p) - (p <= 0 ? 9 : 0), cy - H, X(q) - X(p) + (p <= 0 ? 9 : 0) + (q >= 1 ? 9 : 0), H * 2); g.clip(); g.lineWidth = 5; g.strokeStyle = `rgba(${c},${.07 * k})`; g.stroke(all); g.lineWidth = 1.15; g.strokeStyle = `rgba(${c},${.74 * k})`; g.stroke(all); g.restore(); };
  g.globalCompositeOperation = 'lighter'; part(0, lo, RED, go); part(hi, 1, BLUE, go); if (met) part(lo, hi, GOLD, go);
  const tint = x => { const r = x <= a, l = x >= b; return r && l ? GOLD : r ? RED : l ? BLUE : null; };
  // raw readings, and the stray ones that get thrown out on the way through
  for (const [i, s, r] of dots) { const x = s / S, c = go > .02 && tint(x); g.fillStyle = `rgba(${c || PALE},${(c ? .95 : .34) * inn})`; g.beginPath(); g.arc(X(x), Y(i, s, t, sink), r * (phone ? 1 : 1.35), 0, 7); g.fill(); }
  for (const [x, y, r] of strays) { const k = clamp((a - x) * 9), o = (1 - k) * .5 * inn; if (o < .02) continue; g.fillStyle = `rgba(${k > 0 ? RED : PALE},${o})`; g.beginPath(); g.arc(X(x), cy + H * (y - k * .25 * Math.sign(-y)), r * (phone ? 1 : 1.3), 0, 7); g.fill(); }
  // the two fronts
  const front = (x, c, o) => { if (o < .02) return; const q = g.createRadialGradient(0, 0, 0, 0, 0, H); q.addColorStop(0, `rgba(${c},${.26 * o})`); q.addColorStop(.5, `rgba(${c},${.09 * o})`); q.addColorStop(1, `rgba(${c},0)`); g.save(); g.translate(X(x), cy); g.scale(phone ? .5 : .62, flat ? .7 : 1.05); g.fillStyle = q; g.fillRect(-H, -H, 2 * H, 2 * H); g.restore();
    const s = x * S, s0 = Math.min(S - 1, Math.floor(s)), f = s - s0; for (let i = 0; i < N; i++) { const py = mix(Y(i, s0, t, sink), Y(i, s0 + 1, t, sink), f); g.fillStyle = `rgba(${c},${o})`; g.beginPath(); g.arc(X(x), py, phone ? 1.9 : 2.5, 0, 7); g.fill(); g.fillStyle = `rgba(255,255,255,${.75 * o})`; g.beginPath(); g.arc(X(x), py, phone ? .8 : 1.1, 0, 7); g.fill(); } };
  const run = go * (1 - seg(u, .985, 1)); front(b, BLUE, run); front(a, RED, run);
  // the insight: the gold ball lands where they meet
  const land = seg(u, .455, .5), flash = 1 - clamp(Math.abs(u - .5) / .06), bx = X(.5), by = cy + H * .16, r = phone ? 6 : 8.5; if (flash > 0 && moving) { const q = g.createRadialGradient(bx, by, 0, bx, by, H * 1.3); q.addColorStop(0, `rgba(${GOLD},${.6 * flash})`); q.addColorStop(.3, `rgba(${GOLD},${.15 * flash})`); q.addColorStop(1, `rgba(${GOLD},0)`); g.fillStyle = q; g.beginPath(); g.arc(bx, by, H * 1.3, 0, 7); g.fill(); }
  g.globalCompositeOperation = 'source-over';
  const ball = (x, y, r, k) => { let q = g.createRadialGradient(x, y, 0, x, y, r * 5); q.addColorStop(0, `rgba(${GOLD},${.5 * k})`); q.addColorStop(1, `rgba(${GOLD},0)`); g.fillStyle = q; g.beginPath(); g.arc(x, y, r * 5, 0, 7); g.fill(); g.globalAlpha = k; q = g.createRadialGradient(x - r * .3, y - r * .35, 0, x, y, r); q.addColorStop(0, '#fffaf0'); q.addColorStop(.45, '#ffdc98'); q.addColorStop(1, '#d98f30'); g.fillStyle = q; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.globalAlpha = 1; };
  if (land > 0) ball(bx, by - (1 - land * land) * H * .95, r, clamp(land * 3));
  const dc = go > .02 ? (met && a >= .999 ? GOLD : BLUE) : PALE; g.strokeStyle = `rgba(${dc},${inn})`; g.lineWidth = 1.6; g.fillStyle = `rgba(${dc},${inn})`; g.beginPath(); g.arc(X1, cy, r * .62, 0, 7); g.fill(); g.beginPath(); g.arc(X1, cy, r * 1.25, 0, 7); g.stroke();
  // the reader is on whichever team moves the normal way for them
  if (moving) { const you = (x, c, o) => { if (o < .02) return; const s = phone ? 13 : 14; g.globalAlpha = o; g.font = `600 ${s}px Mona, sans-serif`; const w = g.measureText('You').width + 18, px = clamp(X(x), X0 + w / 2, X1 - w / 2), py = cy - H * .5 - (phone ? 17 : 22); g.fillStyle = `rgb(${c})`; g.beginPath(); g.roundRect(px - w / 2, py - s / 2 - 6, w, s + 12, 99); g.fill(); g.fillStyle = '#08120f'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('You', px, py + 1); g.globalAlpha = 1; }; you(a, RED, go * clamp(tag * 2)); you(b, BLUE, go * clamp(-tag * 2)); }
  marks.forEach(m => { const x = +m.dataset.x, c = go > .5 ? tint(x) : null, k = c === RED ? 'r' : c === BLUE ? 'b' : c ? 'g' : ''; if (m.className !== k) m.className = k; }); };

if (g.roundRect) { let rt; const again = () => { clearTimeout(rt); rt = setTimeout(measure, 130); }; addEventListener('resize', again); addEventListener('load', again); new ResizeObserver(() => { const b = road.getBoundingClientRect(); if (Math.abs(b.top + scrollY - top) > 1 || Math.abs(b.height / vh - 1 - len) > .01) again(); }).observe($('main')); measure(); requestAnimationFrame(frame); }
}
