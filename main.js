// Scroll drives everything here: the camera over the surface, the gold ball, and each section's scene.
{
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, k) => a + (b - a) * k;
const seg = (x, a, b) => clamp((x - a) / (b - a)), ease = k => k * k * (3 - 2 * k), out = k => 1 - Math.pow(1 - k, 3);
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, root = document.documentElement;
if (calm) root.classList.add('still');

/* ---------- surface ---------- */
let sf = null;
try { sf = new Surface($('#surface')); } catch (e) { $('#surface').remove(); }
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
const base = { uGround: rgb('#0a1a15'), uNear: rgb('#1b3a2c'), uLine: rgb('#9cc9ad'), uHaze: rgb('#1c332f'), uTop: rgb('#07110f'), uSun: rgb('#ff9a62') };
const dawn = { uGround: rgb('#14211f'), uNear: rgb('#2f4a3c'), uLine: rgb('#d8d3b4'), uHaze: rgb('#6d4a45'), uTop: rgb('#101f2c'), uSun: rgb('#ff9a62') };
const col = {}, tint = [['uLine', .8, 1], ['uNear', .72, .3], ['uHaze', .75, .34], ['uGround', .55, .12], ['uTop', .5, .09]];

/* ---------- split text ---------- */
const letters = [];
$$('#name .w').forEach(w => { const t = w.textContent; w.textContent = ''; for (const c of t) { const i = document.createElement('i'); i.textContent = c; i.setAttribute('aria-hidden', 'true'); w.append(i); letters.push(i); } });
const words = (() => { const p = $('#line'), t = p.textContent.split(' '); p.setAttribute('aria-label', p.textContent); p.setAttribute('role', 'text'); p.textContent = '';
  return t.map((w, i) => { const s = document.createElement('span'); s.textContent = w; s.setAttribute('aria-hidden', 'true'); p.append(s, i < t.length - 1 ? ' ' : ''); return s; }); })();

/* ---------- retention chart: role, rate, 95% range, and how many people left out of how many ---------- */
const leavers = [['Sales Representative', 39.8, 29.9, 50.5, 33, 83], ['Laboratory Technician', 23.9, 19.1, 29.5, 62, 259], ['Human Resources', 23.1, 13.7, 36.1, 12, 52], ['Sales Executive', 17.5, 13.7, 22, 57, 326], ['Research Scientist', 16.1, 12.3, 20.7, 47, 292],
  ['Manufacturing Director', 6.9, 3.8, 12.2, 10, 145], ['Healthcare Representative', 6.9, 3.7, 12.5, 9, 131], ['Manager', 4.9, 2.1, 11, 5, 102], ['Research Director', 2.5, .7, 8.7, 2, 80]];
const chart = el => {
  const rest = 'Dashed line: average, 16.1%. Thin lines: 95% range.';
  el.innerHTML = `<h4>How often people leave, by job role</h4><div class="crows" role="table" aria-label="Share of people who left, by job role">${leavers.map(([r, v, a, b, k, n], i) => `<div class="crow" role="row" tabindex="0" data-i="${i}" aria-label="${r}: ${v}% left, ${k} of ${n} people"><span role="rowheader">${r}</span><span class="cbar" role="cell" style="--v:${v};--a:${a};--b:${b};--i:${i};--c:${v > 16.2 ? '#cf8f2c' : '#2f9d77'}"><i></i><u></u><b>${v}%</b></span></div>`).join('')}<div class="cavg"></div></div><p class="cnote">${rest}</p>`;
  const note = $('.cnote', el), say = e => { const w = e.target.closest?.('.crow'); if (!w) return; const [r, , a, b, k, n] = leavers[w.dataset.i]; note.textContent = `${r}: ${k} of ${n} people left. 95% range ${Math.round(a)}% to ${Math.round(b)}%.`; }, hush = () => { note.textContent = rest; };
  el.addEventListener('pointerover', say); el.addEventListener('focusin', say); el.addEventListener('pointerleave', hush); el.addEventListener('focusout', hush);
};
$$('.chart').forEach(chart);

/* ---------- layout, measured once per resize ---------- */
let vw, vh, M = {}, stops = [];
const page = el => { const r = el.getBoundingClientRect(); return { x: r.left, y: r.top + scrollY, w: r.width, h: r.height }; };
const cards = $$('.card').map(el => ({ el, pic: $('.pic', el), txt: $('.txt', el), last: -1 }));
const road = { el: $('.road'), row: $('.fair'), figs: $$('.fair figure').map(el => ({ el, img: $('.mark,img,.num', el) })), years: $$('.year').map(el => ({ el, yr: $('.yr', el) })) }, prints = $$('.lines').map(el => ({ el }));
const roles = $$('#roles li');
const track = () => {                                                                   // the gold line, bent to pass beside every job
  const b = page($('#track')); M.track = b; const L = b.w, H = b.h, ys = roles.map(r => { const q = page($('summary', r)); return q.y - b.y + q.h / 2; });
  let d = `M ${L * .82} 0`, px = L * .82, py = 0;
  ys.concat([H]).forEach((y, i) => { const x = i === ys.length ? L * .9 : L * (i % 2 ? .62 : .14), my = (py + y) / 2; d += ` C ${px} ${my} ${x} ${my} ${x} ${y}`; px = x; py = y; });
  $('#t0').setAttribute('d', d); $('#t1').setAttribute('d', d); M.len = $('#t1').getTotalLength(); $('#t1').style.strokeDasharray = M.len; M.ys = ys;
};
const measure = () => {
  vw = root.clientWidth; vh = innerHeight;
  if (sf) sf.resize();
  const run = Math.max(0, road.row.scrollWidth - vw); if (!calm) road.el.style.height = vh + run + 'px';       // one pixel down is one pixel sideways
  const keep = [...letters, ...words, ...prints.map(p => p.el)]; keep.forEach(e => e.style.transform = '');
  const hs = page($('.hero')), st = page($('.hero .stage')), off = st.y;               // letter homes, relative to the stage
  M.letters = letters.map(e => { const r = page(e); return [r.x + r.w / 2, r.y - off + r.h * .45, r.h]; });
  M.words = words.map(e => { const r = page(e); return [r.x + r.w / 2, r.y - off + r.h / 2]; });
  M.hero = hs; for (const k of ['projects', 'experience', 'about', 'golf', 'off', 'book', 'music', 'hello']) M[k] = page($('#' + k));
  prints.forEach(p => { p.box = page(p.el); p.last = -1; });
  road.box = page(road.el); road.run = run; road.figs.forEach(f => { f.x = f.el.offsetLeft + f.el.offsetParent.offsetLeft; f.w = f.el.offsetWidth; f.last = -1; });
  road.pad = parseFloat(getComputedStyle(road.row).paddingLeft);
  road.years.forEach(g => { g.x = g.el.offsetLeft; g.w = g.el.offsetWidth; g.lw = g.yr.offsetWidth; });
  M.max = root.scrollHeight - vh;
  track();
  // camera and ball at key scroll positions
  const small = vw < 820, h0 = M.hero.y, C0 = M.hello.y, C1 = M.hello.y + M.hello.h - vh;
  const S = (at, o) => ({ at, pitch: 1.18, cy: 13, amp: .95, m: 1, dim: .5, bx: .5, by: .5, D: 1.1, R: 1.5, dawn: 0, o: 1, glow: 1, s: 1, w: 0, lin: 0, ...o });
  const hp = small ? .065 : .122;
  stops = [
    S(h0, { pitch: hp, cy: 3.3, amp: .2, m: 0, dim: .8, bx: small ? .7 : .66, by: small ? .62 : .67, D: 1.05, R: 2.7, cy: 4.1 }),
    S(h0 + vh * .75, { pitch: .42, cy: 8.2, amp: .14, m: 0, dim: .9, bx: small ? .5 : .58, by: .64, D: 3.4, R: 2.5, s: 1.5, glow: 1.6 }),
    S(h0 + vh * 1.55, { dim: .34, bx: .5, by: .86, D: 1.6 }),
    S(h0 + vh * 2.4, { dim: .34, bx: small ? .85 : .9, by: .8 }),
    S(M.projects.y - vh * .3, { dim: .5, bx: .05, by: small ? .977 : .955, D: .9, s: small ? .7 : 1, lin: 1 }),
    S(M.projects.y + M.projects.h - vh * .95, { dim: .5, bx: .95, by: small ? .977 : .955, D: .9, cy: 12, s: small ? .7 : 1 }),
    S(M.experience.y - vh * .5, { dim: .3, bx: small ? .978 : .965, by: .62, D: 1.2, s: small ? .6 : 1 }),
    S(M.track.y - vh * .5, { dim: .3, track: 1, D: .8 }),
    S(M.track.y + M.track.h - vh * .5, { dim: .3, track: 1, D: .8 }),
    S(M.about.y, { dim: .34, bx: small ? .022 : .02, by: .3, D: 1.2, s: small ? .6 : 1 }),                              // down the left margin, beside the portrait
    S(road.box.y - vh * .95, { dim: .34, bx: small ? .022 : .02, by: .62, D: 1.2, s: small ? .6 : 1 }),
    S(road.box.y - vh * .22, { dim: .46, bx: small ? .022 : .02, by: small ? .92 : .9, D: 1.3, s: small ? .6 : 1 }),            // past the heading first, then onto the line
    S(road.box.y - vh * .02, { dim: .5, bx: .08, by: small ? .93 : .915, D: 1.3, s: small ? .8 : 1.1 }),
    S(road.box.y + road.box.h - vh, { dim: .5, bx: small ? .9 : .93, by: small ? .93 : .915, D: 1.3, s: small ? .8 : 1.1, lin: 1 }),
    S(road.box.y + road.box.h - vh * .7, { dim: .46, bx: small ? .9 : .93, by: small ? .63 : .615, D: 1.3, o: 0, s: .6, w: 1 }),      // it rides the line out of view before the album arrives
    S(M.book.y - vh * .35, { dim: .4, bx: small ? .5 : .3, by: small ? .46 : .56, D: 1.4, R: small ? 1.4 : 2.2, o: 0, s: .3, w: 1 }),
    S(M.book.y + vh * .5, { dim: .44, bx: small ? .5 : .3, by: small ? .47 : .585, D: 2.3, R: small ? 1.9 : 3.2, o: 0, s: .3, w: 1 }),        // the surface sinks under the album
    S(M.book.y + M.book.h - vh * 1.02, { dim: .44, bx: small ? .5 : .3, by: small ? .47 : .585, D: 2.3, R: small ? 1.9 : 3.2, o: 0, s: .3, w: 1 }),
    ...small ? [S(C0 - vh * .55, { dim: .44, bx: .5, by: .47, D: 1.4, R: 1.6, o: 0, s: .3 })] : [],                    // on a phone the covers come after the album, so the ball stays away a little longer
    S(C0 - vh * .05, { pitch: .16, cy: 3.4, amp: .2, m: 0, dim: .8, dawn: .55, bx: small ? .08 : .93, by: small ? .47 : .9, D: .5, R: .8, s: .8 }),
    S(C1, { pitch: .1, cy: 3.2, amp: .14, m: 0, dim: .85, dawn: 1, bx: small ? .72 : .74, by: small ? .47 : .64, D: .5, R: .62, s: .7 }),
  ].sort((a, b) => a.at - b.at);
};

const state = y => {
  let i = 0; while (i < stops.length - 2 && y > stops[i + 1].at) i++;
  const a = stops[i], b = stops[i + 1], k = seg(y, a.at, b.at), e = ease(k), r = {};
  for (const n in a) if (typeof a[n] === 'number') r[n] = mix(a[n], b[n] ?? a[n], (n === 'bx' || n === 'by') && (a.lin || a.by === b.by) ? k : e);
  r.track = (a.track || 0) && (b.track || 0) ? 1 : a.track ? 1 - e : b.track ? e : 0;
  return r;
};
const trackPoint = y => {                                                               // the ball stays mid-screen while the track passes under it
  const p = $('#t1'), want = clamp(y + vh * .5 - M.track.y, 0, M.track.h); let lo = 0, hi = M.len;
  for (let i = 0; i < 14; i++) { const m = (lo + hi) / 2; p.getPointAtLength(m).y < want ? lo = m : hi = m; }
  const q = p.getPointAtLength(lo); return [M.track.x + q.x, M.track.y + q.y - y, lo];
};

/* ---------- pointer ---------- */
const ptr = { x: .5, y: .5, on: 0, tx: .5, ty: .5, d: 0 };
addEventListener('pointermove', e => { ptr.tx = e.clientX / vw; ptr.ty = e.clientY / innerHeight; ptr.on = e.pointerType === 'mouse' ? 1 : .6; ptr.at = performance.now(); }, { passive: true });
document.addEventListener('pointerleave', () => { ptr.on = 0; });
addEventListener('beat', e => { if (sf && !calm) sf.s.rip = [sf.s.ball[0], sf.s.ball[1], 0, e.detail]; });
addEventListener('pointerdown', e => { if (sf && !e.target.closest('button,a,dialog') && !calm) { const q = sf.ray(e.clientX / vw, e.clientY / innerHeight); sf.s.rip = [q[0], q[1], 0, sf.s.m > .5 ? .7 : .4]; } });

/* ---------- portrait made of lines ---------- */
const face = $('#face'), fctx = face.getContext('2d'), pic = new Image(); let lum = null, fw = 0, fh = 0, lastFace = -1;
const LN = 104, LC = 150;
pic.onload = () => { const c = document.createElement('canvas'); c.width = LC; c.height = LN; const x = c.getContext('2d', { willReadFrequently: true }); x.filter = 'blur(1px)'; x.drawImage(pic, 0, 0, LC, LN); const d = x.getImageData(0, 0, LC, LN).data; lum = new Float32Array(LC * LN); for (let i = 0; i < lum.length; i++) lum[i] = (d[i * 4] * .3 + d[i * 4 + 1] * .59 + d[i * 4 + 2] * .11) / 255; lastFace = -1; };
pic.src = 'img/headshot.webp';
const drawFace = (p, t) => {
  const r = Math.min(2, devicePixelRatio || 1), w = face.clientWidth, h = face.clientHeight; if (!w || !lum) return;
  if (fw !== w || fh !== h) { fw = w; fh = h; face.width = w * r; face.height = h * r; }
  const g = fctx; g.setTransform(r, 0, 0, r, 0, 0); g.clearRect(0, 0, w, h);
  const rise = out(seg(p, .0, .42)), photo = ease(seg(p, .5, .8)), amp = h * .085 * rise * (1 - photo), gap = h / LN;
  const b = face.getBoundingClientRect(), mx = (ptr.x * vw - b.left) / w * LC, my = (ptr.y * vh - b.top) / h * LN;
  if (photo > 0) { g.save(); g.beginPath(); for (let j = 0; j < LN; j++) g.rect(0, j * gap - .4, w, gap * photo + (photo > .99 ? 1 : 0)); g.clip(); g.drawImage(pic, 0, 0, w, h); g.restore(); }
  if (photo < 1) {                                                                      // an engraving: brighter parts of the photo make thicker lines
    const show = Math.ceil(LN * out(seg(p, -.12, .26))), body = ease(seg(p, .04, .42)); g.fillStyle = `rgba(190,222,200,${(.92 * (1 - photo)).toFixed(3)})`;
    for (let j = 0; j < show; j++) {
      const topY = [], th = [];
      for (let i = 0; i <= LC; i += 1) {
        const L = lum[j * LC + Math.min(LC - 1, i)], dx = i - mx, dy = (j - my) * 1.2, dip = 15 * Math.exp(-(dx * dx + dy * dy) / 120) * ptr.d;
        topY.push((j + .5) * gap - (L - .45) * amp * .16 + (dip + Math.sin(i * .07 + j * .22 + t * 1.2) * 1.6 * (1 - body * .8)) * (1 - photo)); th.push(mix(.9, Math.max(.45, Math.pow(L, 1.35) * gap * 1.02), body) / 2);
      }
      g.beginPath(); for (let i = 0; i <= LC; i++) g.lineTo(i / LC * w, topY[i] - th[i]); for (let i = LC; i >= 0; i--) g.lineTo(i / LC * w, topY[i] + th[i]); g.fill();
    }
  }
};

const pegs = road.figs.map(() => $('#pegs').appendChild(document.createElementNS('http://www.w3.org/2000/svg', 'circle'))); pegs.forEach(p => p.setAttribute('r', 5));

/* ---------- frame ---------- */
const ball = $('#ball'), bar = $('#bar'), intro = $('.intro'), flag = $('#flag'), cloth = $('#cloth');
let sy = scrollY, last = performance.now(), vel = 0, up = 0, prevY = scrollY, intro0 = calm ? 1 : 0, drop = calm ? 1 : -1, holed = false, T = 0;
const frame = now => {
  requestAnimationFrame(frame);
  const dt = Math.min(.05, (now - last) / 1000); last = now; T += dt;
  const Y = scrollY, k = calm ? 1 : 1 - Math.exp(-dt * 9); sy = Math.abs(Y - sy) < .2 ? Y : mix(sy, Y, k);
  vel = mix(vel, clamp((Y - sy) / vh, -1, 1), .2);
  if (Y !== prevY) { up = Math.sign(Y - prevY) === Math.sign(up) ? up + Y - prevY : Y - prevY; prevY = Y; }
  bar.classList.toggle('up', Y > vh * .6 && up > 60 && M.max - Y > 4); if (up < -30 || Y < vh * .6) bar.classList.remove('up'); root.classList.toggle('past', Y > vh * .7);
  ptr.x = mix(ptr.x, ptr.tx, 1 - Math.exp(-dt * 7)); ptr.y = mix(ptr.y, ptr.ty, 1 - Math.exp(-dt * 7)); ptr.d = mix(ptr.d, ptr.on, 1 - Math.exp(-dt * 4));
  if (drop >= 0 && drop < 1) drop = Math.min(1, drop + dt / .62);
  const st = state(sy);

  /* surface and ball */
  let bx = st.bx * vw, by = st.by * vh, bs = st.s, bo = st.o;
  if (st.track > 0) { const q = trackPoint(sy); bx = mix(bx, q[0], st.track); by = mix(by, q[1], st.track); $('#t1').style.strokeDashoffset = M.len - q[2];
    const line = sy + by - M.track.y; roles.forEach((r, i) => r.classList.toggle('on', line > M.ys[i] - 60 || calm)); }
  else $('#t1').style.strokeDashoffset = sy > M.track.y ? 0 : M.len;
  const hole = seg(sy, M.max - vh * .16, M.max - 6);
  if (sf) {
    const s = sf.s; s.t = calm ? 3 : T; s.pitch = st.pitch; s.cy = st.cy; s.amp = st.amp; s.m = st.m; s.dim = st.dim * (.25 + .75 * intro0); s.dawn = st.dawn; s.vel = clamp(vel * .5, -.16, .16);
    s.glow = st.glow * (drop < 0 ? 0 : drop >= 1 ? 1 : .15) * bo * (1 - hole * .6);
    const sunk = drop < 0 ? .15 : drop < 1 ? .15 : 1 - Math.exp(-(T - (frame.land ?? -9)) * 5) * Math.cos((T - (frame.land ?? -9)) * 9);
    const d0 = st.D * sunk * Math.max(bo, st.w), dep = d0 * (1 + hole * 1.2), q = sf.ray(bx / vw, by / vh, -d0); s.ball = [q[0], q[1], dep, st.R]; const c = sf.ray(ptr.x, ptr.y);
    s.cur = [c[0], c[1], ptr.d * mix(.75, .9, st.m) * (1 - .4 * st.track), mix(1.25, 1.5, st.m)]; s.rip[2] += dt;
    for (const n in base) col[n] = base[n].map((v, i) => mix(v, dawn[n][i], st.dawn)); const h = window.hue; if (h) for (const [n, q, lum] of tint) col[n] = col[n].map((v, i) => mix(v, h[i] * lum, h[3] * q));      // the song that is on lights the room
    sf.draw(col);
    const r = sf.project(q[0], sf.height(q[0], q[1]) + .08, q[1]); bx = r[0] * vw; by = r[1] * vh;
  }
  const fall = drop < 0 ? -60 : drop < 1 ? mix(-60, by, drop * drop) : by;
  const gone = hole > 0 ? 1 - ease(hole) : 1;
  ball.style.transform = `translate3d(${bx.toFixed(1)}px,${(fall + hole * 10).toFixed(1)}px,0) scale(${(bs * (.3 + .7 * gone)).toFixed(3)})`; ball.style.opacity = bo * gone;
  if (drop >= 1 && frame.land === undefined) { frame.land = T; if (sf && !calm) sf.s.rip = [sf.s.ball[0], sf.s.ball[1], 0, .9]; }
  M.bx = bx; M.by = by;

  /* flag at the last hole */
  if (sy > M.hello.y - vh) { const end = stops[stops.length - 1]; let hx = end.bx * vw, hy = end.by * vh; if (sf) { const q = sf.ray(end.bx, end.by, -end.D), r = sf.project(q[0], -.12, q[1]); hx = r[0] * vw; hy = r[1] * vh; }
    const lift = page($('.hello .stage')).y - sy, up1 = out(seg(sy, M.hello.y - vh * .1, M.hello.y + vh * .55)); flag.style.transform = `translate(${hx - 8}px,${hy - 196 - lift}px) scale(${mix(.8, 1.05, up1)},${up1})`;
    const a = Math.sin(T * 2.1) * 3, b = Math.sin(T * 2.7 + 1) * 4; cloth.setAttribute('d', `M8 8 Q 24 ${8 + a} 50 ${20 + b} Q 26 ${28 + a} 8 36Z`); }

  /* opening: letters fall into the well, then a sentence comes back out */
  if (!calm && sy < M.hero.y + M.hero.h) {
    const v = (sy - M.hero.y) / vh;
    letters.forEach((e, i) => {
      const h = M.letters[i], enter = out(clamp(intro0 * 1.7 - i * .06)), far = 1 - Math.abs(h[0] - bx) / vw, q = Math.pow(seg(v, .06 + (1 - far) * .28, .62 + (1 - far) * .3), 1.9);
      const dx = bx - h[0], dy = by - h[1], sw = Math.sin(q * Math.PI) * .22;
      const near = Math.exp(-(((ptr.x * vw - h[0]) / (vw * .09)) ** 2 + ((ptr.y * vh - h[1]) / (vh * .2)) ** 2)) * ptr.d * (1 - q);
      e.style.transform = `translate3d(${dx * q - dy * sw * .5}px,${dy * q + dx * sw * .35 + (1 - enter) * h[2] * 1.05 + near * h[2] * .13}px,0) rotate(${q * (dx > 0 ? 70 : -70)}deg) scale(${1 - q * .985},${(1 - q * .985) * (1 + Math.sin(q * Math.PI) * .9 + near * .1)})`;
      e.style.opacity = q > .985 ? 0 : enter < .02 ? 0 : 1;
    });
    const io = clamp(intro0 * 2 - 1) * (1 - seg(v, .12, .42)); intro.style.opacity = io; intro.style.transform = `translateY(${(1 - clamp(intro0 * 2 - 1)) * 18 - seg(v, 0, .5) * 60}px)`; intro.style.visibility = io < .01 ? 'hidden' : '';
    words.forEach((e, i) => { const q = 1 - out(seg(v, 1.02 + i * .032, 1.5 + i * .032)), h = M.words[i];
      e.style.transform = `translate3d(${(bx - h[0]) * q}px,${(by - h[1]) * q}px,0) scale(${1 - q * .96})`; e.style.opacity = clamp((1 - q) * 1.6); });
  }

  /* projects: the three pictures stand up out of the lines, one after another */
  if (!calm && sy > M.projects.y - vh * 1.1 && sy < M.projects.y + M.projects.h) {
    const v = (sy - M.projects.y) / vh;
    cards.forEach((p, i) => { const o = ease(seg(v, -.66 + i * .11, -.26 + i * .11)); if (o === p.last) return; p.last = o;
      p.pic.classList.toggle('cut', o < .997); p.pic.style.setProperty('--o', o.toFixed(4)); p.el.style.transform = o < 1 ? `translateY(${((1 - o) * 12).toFixed(2)}vh) rotateX(${((1 - o) * 48).toFixed(2)}deg)` : ''; p.txt.style.opacity = seg(o, .55, 1).toFixed(3); });
  }

  /* golf timeline: scrolling down moves the strip sideways, the year stays put until the next one, and the line sags under the ball */
  if (!calm && sy > road.box.y - vh * 1.1 && sy < road.box.y + road.box.h) {
    const x = clamp(sy - road.box.y, 0, road.run), small = vw < 820, pad = road.pad;
    const top = sy < road.box.y ? road.box.y - sy : Math.min(0, road.box.y + road.run - sy), rise = seg(sy, road.box.y - vh * .9, road.box.y - vh * .1);
    road.row.style.transform = `translate3d(${-x.toFixed(1)}px,0,0)`;
    road.years.forEach(g => { g.yr.style.transform = `translateX(${clamp(x + pad - g.x, 0, Math.max(0, g.w - g.lw)).toFixed(1)}px)`; });
    const gx = sy > road.box.y + road.run ? Math.max(bx, vw * (small ? .9 : .93)) : bx, rest = vh * (small ? .93 : .915), dip = vh * .034, base = rest + 11 - dip, R = small ? 58 : 92, near = (M.by - top - rest) / (vh * .06), sag = dip * Math.exp(-near * near) * bo, Y = px => base + sag * Math.exp(-(((px - gx) / R) ** 2));
    const x0 = Math.max(0, pad - x), x1 = Math.min(vw, road.run + vw - x), draw = (a, b) => { if (b <= a) return ''; let d = `M${a.toFixed(1)} ${Y(a).toFixed(1)}`; for (let i = 1; i <= 26; i++) { const t = gx <= a ? a + 3 * R * i / 26 : b - 3 * R * (1 - i / 26); if (t > a && t < b) d += `L${t.toFixed(1)} ${Y(t).toFixed(1)}`; } return d + `L${b.toFixed(1)} ${Y(b).toFixed(1)}`; };
    $('#a1').setAttribute('d', draw(x0, gx)); $('#a0').setAttribute('d', draw(gx, x1));
    road.figs.forEach((f, i) => {
      const px = f.x - x + 5, l = (f.x - x) / vw, c = clamp(l + f.w / vw / 2 - .5, -.85, .85), peg = pegs[i];
      peg.setAttribute('cx', px.toFixed(1)); peg.setAttribute('cy', Y(px).toFixed(1)); peg.classList.toggle('on', px < gx);
      if (l > 1.1 || l + f.w / vw < -.1) return;
      f.el.style.transform = `translateY(${(-c * c * 9).toFixed(2)}vh) rotateY(${(-c * 26).toFixed(2)}deg) rotate(${(-c * 2.4).toFixed(2)}deg)`;
      const o = ease(Math.min(rise, seg(1 - l, .02, small ? .7 : .34))); if (o !== f.last) { f.last = o; f.img.classList.toggle('cut', o < .997); f.img.style.setProperty('--o', o.toFixed(4)); }
    });
  }

  /* photos further down open from lines as they come up the screen */
  if (!calm) {
    prints.forEach(p => { const { y, h } = p.box, v = sy + vh; if (v < y - 80 || sy > y + h + 80) return; const o = ease(seg(v, y + vh * .04, y + vh * .5)); if (o === p.last) return; p.last = o;
      p.el.classList.toggle('cut', o < .997); p.el.style.setProperty('--o', o.toFixed(4)); p.el.style.transform = o < 1 ? `perspective(1200px) rotateX(${((1 - o) * 26).toFixed(2)}deg)` : ''; });
  }

  /* portrait */
  const fp = calm ? 1 : seg(sy, M.about.y - vh * .8, M.about.y + vh * .2);
  if (sy > M.about.y - vh && sy < M.about.y + M.about.h && (fp < 1 || lastFace !== 1)) { drawFace(fp, T); lastFace = lum ? fp : -1; }
};

/* ---------- loader ---------- */
const loader = $('#loader'), vid = $('#swing');
let started = false;
const reveal = fast => { if (reveal.done) return; reveal.done = true; loader.classList.add('out'); root.classList.remove('loading'); setTimeout(() => { loader.hidden = true; }, 800);
  setTimeout(() => { drop = 0; }, fast ? 0 : 160); const t0 = performance.now() + (fast ? 100 : 520); const go = n => { intro0 = out(clamp((n - t0) / 1500)); if (intro0 < 1) requestAnimationFrame(go); }; requestAnimationFrame(go);
  try { sessionStorage.setItem('shot', '1'); } catch (e) {} };
const swing = () => { if (started) return; started = true; vid.currentTime = 0; const p = vid.play(); if (p) p.catch(() => reveal(true)); setTimeout(() => reveal(), 4200); };
vid.addEventListener('timeupdate', () => { if (vid.duration && vid.currentTime > vid.duration - .32) reveal(); }); vid.addEventListener('ended', () => reveal()); vid.addEventListener('error', () => reveal(true));
$('#skip').onclick = () => reveal(true);
$('#replay').onclick = () => { scrollTo({ top: 0, behavior: 'instant' }); sy = 0; loader.hidden = false; loader.classList.remove('out'); root.classList.add('loading'); reveal.done = started = false; drop = -1; frame.land = undefined; intro0 = 0; swing(); };
const boot = () => { measure(); sy = scrollY; requestAnimationFrame(frame);
  let seen = false; try { seen = sessionStorage.getItem('shot') === '1'; } catch (e) {}
  if (calm) { loader.hidden = true; intro0 = 1; drop = 1; return; }
  if (seen || scrollY > vh * .3 || /^#[a-z]/.test(location.hash)) { loader.hidden = true; reveal(true); return; }
  root.classList.add('loading'); vid.readyState >= 3 ? swing() : (vid.addEventListener('canplay', swing, { once: true }), setTimeout(() => started || reveal(true), 5000)); };
(document.fonts?.ready || Promise.resolve()).then(boot);
/* jobs slide open and shut, and the gold line stretches with them */
roles.forEach(li => {
  const d = $('details', li), more = $('.more', d); let run; d.addEventListener('toggle', track);
  $('summary', d).addEventListener('click', e => {
    if (calm) return; e.preventDefault(); const open = !d.open || d.classList.contains('shut'), from = d.open ? more.offsetHeight : 0; run?.cancel(); d.open = true; d.classList.toggle('shut', !open);
    const a = run = more.animate({ height: [from + 'px', (open ? more.scrollHeight : 0) + 'px'], opacity: open ? [from ? 1 : 0, 1] : [1, 0] }, { duration: 420, easing: 'cubic-bezier(.3,.7,.2,1)' });
    a.onfinish = () => { if (!open) { d.open = false; d.classList.remove('shut'); } run = null; track(); };
    const step = () => { track(); if (run === a) requestAnimationFrame(step); }; step();
  });
});
let rt; const again = () => { clearTimeout(rt); rt = setTimeout(measure, 120); }; addEventListener('resize', again); addEventListener('load', again); const ro = new ResizeObserver(again); ro.observe($('main'));

/* ---------- case studies ---------- */
const dlg = $('#case'), inn = $('#casein'); let back = 'projects';
const show = id => { const t = document.getElementById(id); if (!t || t.tagName !== 'TEMPLATE') return false;
  const n = document.getElementById(t.dataset.next); inn.innerHTML = ''; const head = document.createElement('div'); head.className = 'chead'; head.style.setProperty('--img', `url(${t.dataset.img})`); if (t.dataset.pos) head.style.setProperty('--pos', t.dataset.pos);
  const x = document.createElement('button'); x.className = 'btn close'; x.type = 'button'; x.textContent = 'Close'; x.onclick = () => dlg.close();
  const b = document.createElement('div'); b.className = 'cbody'; b.append(t.content.cloneNode(true)); $('h2', b).id = 'case-t';
  const a = document.createElement('a'); a.className = 'next'; a.href = '#' + n.id; a.innerHTML = `<span></span><small>Next project</small>`; a.firstChild.textContent = $('h2', n.content).textContent; b.append(a);
  $$('.chart', b).forEach(chart); inn.append(head, x, b); if (!dlg.open) dlg.showModal(); window.paper?.(b, dlg); dlg.scrollTop = 0; root.classList.add('loading'); return true; };
const names = $$('template').map(t => t.id);
document.addEventListener('click', e => { const a = e.target.closest('a[href^="#"]'); if (!a) return; const id = a.getAttribute('href').slice(1); if (names.includes(id)) { e.preventDefault(); show(id); try { history.replaceState(null, '', '#' + id); } catch (er) {} } });
dlg.addEventListener('close', () => { root.classList.remove('loading'); try { history.replaceState(null, '', '#projects'); } catch (e) {} });
addEventListener('hashchange', () => { const id = location.hash.slice(1); if (names.includes(id)) show(id); else if (dlg.open) dlg.close(); });
if (names.includes(location.hash.slice(1))) show(location.hash.slice(1));

/* ---------- copy ---------- */
$('#copy').onclick = async e => { const b = e.currentTarget; try { await navigator.clipboard.writeText($('#mail').textContent); b.textContent = 'Copied'; } catch (er) { const r = document.createRange(); r.selectNodeContents($('#mail')); const s = getSelection(); s.removeAllRanges(); s.addRange(r); b.textContent = 'Selected'; } setTimeout(() => b.textContent = 'Copy', 1800); };
}
