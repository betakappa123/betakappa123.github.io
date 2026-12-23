// The music: three crates of records. Pick a sleeve and its record slides out, flies to the player, and the needle drops. The pictures are original artwork, one per song.
{
const $ = s => document.querySelector(s), clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, k) => a + (b - a) * k;
const seg = (x, a, b) => clamp((x - a) / (b - a)), ease = k => k * k * (3 - 2 * k), out = k => 1 - Math.pow(1 - k, 3), wait = ms => new Promise(r => setTimeout(r, ms));
const root = document.documentElement, calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const road = $('#music'), stage = $('#music .stage'), crates = $('#crates'), platter = $('#platter'), arm = $('#arm'), now = $('#now'), recs = [...document.querySelectorAll('.rec')];
const songs = [...crates.querySelectorAll('li')].map((li, i) => { const q = s => li.querySelector(s), [m, s] = (li.dataset.t || '3:30').split(':'), n = [...li.parentElement.children].indexOf(li);
  li.style.setProperty('--n', n); const disc = document.createElement('i'); disc.className = 'disc'; q('button').prepend(disc); const src = q('img').getAttribute('src'); disc.style.backgroundImage = `url(${src})`;
  return { li, n, btn: q('button'), disc, art: src.replace('-s.', '.'), t: q('b').textContent, by: q('.by').textContent, len: +m * 60 + +s, find: 'https://open.spotify.com/' + li.dataset.id, frame: `https://open.spotify.com/embed/${li.dataset.id}?theme=0`, hue: [1, 3, 5].map(k => parseInt(li.dataset.c.slice(k, k + 2), 16) / 255) }; });

/* ---------- grooves, drawn once and laid over every picture ---------- */
const press = () => { const Q = innerWidth < 820 ? 1000 : 1500, C = Q / 2, one = recs[0].querySelector('canvas'); recs.forEach(r => { const c = r.querySelector('canvas'); c.width = c.height = Q; }); const g = one.getContext('2d'); g.translate(C, C); g.lineWidth = Q / 1500;
  for (let r = .985; r > .33; r -= .0064) { const v = Math.sin(r * 310) * Math.sin(r * 47); g.strokeStyle = `rgba(4,10,8,${.2 + .1 * v})`; g.beginPath(); g.arc(0, 0, r * C, 0, 7); g.stroke(); g.strokeStyle = `rgba(255,255,255,${.055 + .035 * v})`; g.beginPath(); g.arc(0, 0, (r - .0026) * C, 0, 7); g.stroke(); }
  g.strokeStyle = 'rgba(4,10,8,.5)'; g.lineWidth = Q * .009; g.beginPath(); g.arc(0, 0, C * .991, 0, 7); g.stroke(); g.lineWidth = Q * .004; g.beginPath(); g.arc(0, 0, C * .33, 0, 7); g.stroke();
  recs[1].querySelector('canvas').getContext('2d').drawImage(one, 0, 0); };
new IntersectionObserver((e, o) => { if (e.some(x => x.isIntersecting)) { o.disconnect(); press(); } }, { rootMargin: '150% 0px' }).observe(road);
const get = src => new Promise(r => { const i = new Image(); i.onload = i.onerror = () => (i.decode ? i.decode() : Promise.resolve()).catch(() => {}).then(r); i.src = src; });

/* ---------- the needle: a fixed arm that swings to whatever radius is playing ---------- */
const P = [97, -80], L = 106, d = Math.hypot(...P), home = Math.atan2(-P[1], -P[0]) * 180 / Math.PI, park = 64, R0 = .9, R1 = .37;
arm.style.transformOrigin = P.map(x => (x + 150) / 3 + '%').join(' ');
const swing = r => home + Math.acos(clamp((d * d + L * L - r * r) / (2 * d * L), -1, 1)) * 180 / Math.PI;

let vw, vh, top, len; const measure = () => { vw = root.clientWidth; vh = innerHeight; const b = road.getBoundingClientRect(); top = b.top + scrollY; len = b.height / vh - 1; };
let sy = scrollY, last = performance.now(), T = 0, prev = scrollY, tilt = [34, -7], cur = -1, live = 0, busy = false, next = -1, needle = 0, want = 0, played = 0, hue = [0, 0, 0], glow = 0, seen = 0; const spin = [0, 0], fly = [null, null];
const lay = (el, x, y, s, a, b, c = 0) => { el.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0) scale(${s.toFixed(4)}) perspective(${(vh * 2).toFixed(0)}px) rotateX(${a.toFixed(2)}deg) rotateY(${c.toFixed(2)}deg) rotateZ(${b.toFixed(2)}deg)`; };

/* ---------- a flight between a sleeve and the player ---------- */
const spot = s => { const b = s.disc.getBoundingClientRect(), o = stage.getBoundingClientRect(), D = platter.offsetWidth; return { x: b.left + b.width / 2 - o.left - platter.offsetLeft - D / 2, y: b.top + b.height / 2 - o.top - platter.offsetTop - D / 2, s: b.width / D }; };
const travel = (n, from, back, ms) => new Promise(done => { fly[n] = { from, back, ms, k: 0, done }; recs[n].classList.add('air'); });
const dress = (n, s) => { const r = recs[n]; r.querySelector('img').src = s.art; r.style.setProperty('--c', s.li.dataset.c); };

const put = async i => {
  if (busy) { next = i; return; } if (i === cur) return; busy = true;
  const old = songs[cur], s = songs[i], ready = get(s.art); songs.forEach(q => q.btn.removeAttribute('aria-current')); s.btn.setAttribute('aria-current', 'true'); now.classList.add('off');
  if (calm) { await ready; recs[live].classList.add('on'); dress(live, s); if (old) old.li.classList.remove('on'); s.li.classList.add('on'); cur = i; say(s); needle = want = 1; pose(R0); busy = false; return; }
  want = 0; if (cur >= 0) await wait(260);
  const jobs = [];
  if (old) { const n = live; old.li.classList.remove('on'); old.li.classList.add('lift', 'slide', 'gone'); jobs.push((async () => { await wait(300); await travel(n, spot(old), true, 620); recs[n].classList.remove('on', 'air'); old.li.classList.remove('gone'); await wait(40); old.li.classList.remove('slide'); await wait(260); old.li.classList.remove('lift'); })()); live = 1 - live; }
  s.li.classList.add('lift', 'slide'); const n = live; await Promise.all([ready, wait(old ? 620 : 420)]); dress(n, s); await get(s.art);
  s.li.classList.add('gone'); recs[n].classList.add('on'); spin[n] = 0; cur = i; await travel(n, spot(s), false, 820); recs[n].classList.remove('air');
  s.li.classList.add('on'); s.li.classList.remove('slide', 'lift', 'gone'); played = 0; want = 1; hue = s.hue; dispatchEvent(new Event('recorddown')); say(s); await Promise.all(jobs); busy = false;
  if (next >= 0) { const q = next; next = -1; put(q); } };
// On its own address the page shows Spotify's player, which brings the real cover and the sound. Claude's pages don't allow other sites inside them, so there it stays a title and a link.
const hosted = !/claude/.test(location.hostname + [...(location.ancestorOrigins || [])].join()), plain = () => { now.classList.remove('spotify'); now.querySelector('iframe')?.remove(); plain.done = true; };
document.addEventListener('securitypolicyviolation', e => { if (/frame|child/.test(e.effectiveDirective)) plain(); });
const player = s => { if (!hosted || plain.done || !navigator.onLine) return; const f = document.createElement('iframe'); f.src = s.frame; f.title = `${s.t} on Spotify`; f.allow = 'encrypted-media; clipboard-write; fullscreen; picture-in-picture'; now.querySelector('iframe')?.remove(); now.append(f); now.classList.add('spotify'); };
const say = s => { player(s); now.querySelector('b').textContent = s.t; now.querySelector('span').textContent = s.by; const a = now.querySelector('a'); a.href = s.find; a.setAttribute('aria-label', `Listen to ${s.t} on Spotify`); now.hidden = false; void now.offsetWidth; now.classList.remove('off'); };
songs.forEach((s, i) => { s.btn.onclick = () => put(i); s.btn.addEventListener('pointerenter', () => { new Image().src = s.art; }, { once: true }); });
const pose = r => { arm.style.transform = `translateZ(${(26 - 16 * needle).toFixed(1)}px) rotate(${(mix(home + park, swing(r * 100), ease(needle)) + Math.sin(T * 5) * .05).toFixed(3)}deg)`; };

const frame = t => { requestAnimationFrame(frame); const dt = Math.min(.05, (t - last) / 1000); last = t; const y = scrollY; sy = Math.abs(y - sy) < .2 ? y : mix(sy, y, 1 - Math.exp(-dt * 9)); const v = (sy - top) / vh;
  glow = mix(glow, cur >= 0 && want ? ease(seg(v, -.7, -.1)) * (1 - ease(seg(v, len + .1, len + .7))) : 0, 1 - Math.exp(-dt * 2.2)); window.hue = glow > .004 ? [...hue, glow] : null;
  if (v < -1.1 || v > len + 1.1) { prev = sy; return; } T += dt;
  const up = out(seg(v, -.9, .05)), away = seg(v, len, len + 1); tilt = [mix(66, 34, up) + away * 18, mix(-26, -7, up)];
  crates.style.setProperty('--p', (-mix(74, 38, out(seg(v, -.8, .05)))).toFixed(2) + 'deg');                     // the view drops down into the crates, and the sleeves fall back into place one row at a time
  songs.forEach(s => { const k = mix(-16, 26, ease(seg(v, -.62 + (5 - s.n) * .07, -.3 + (5 - s.n) * .07))).toFixed(1); if (s.k !== k) { s.k = k; s.li.style.setProperty('--lean', k + 'deg'); } });
  lay(platter, 0, 0, 1, ...tilt); lay(arm.parentElement, 0, 0, 1, ...tilt);
  needle = clamp(needle + dt * (want ? 1.5 : -4.2)); if (needle === 1) played = Math.min(1, played + dt / songs[cur].len);
  recs.forEach((r, n) => { const f = fly[n]; if (f) { f.k = Math.min(1, f.k + dt * 1000 / f.ms); const k = f.back ? 1 - ease(f.k) : ease(f.k), hop = Math.sin(Math.PI * k); lay(r, f.from.x * (1 - k), f.from.y * (1 - k) - hop * vh * .1, mix(f.from.s, 1, k) * (1 + hop * .12), mix(12, tilt[0], k), mix(0, tilt[1], k), hop * -24); if (f.k === 1) { fly[n] = null; f.done(); } }
    else if (n === live) lay(r, 0, 0, 1, ...tilt); spin[n] += dt * 38 * (n === live && !f ? 1 : .4) + (n === live && !f ? (sy - prev) / vh * 50 : 0); r.firstElementChild.style.transform = `rotate(${(spin[n] % 360).toFixed(2)}deg)`; }); prev = sy;
  pose(mix(R0, R1, played));
  const fl = (1 - seg(v, len - .06, len + .1)).toFixed(3); if (fl !== frame.f) { frame.f = fl; road.style.setProperty('--floor', fl); }
  if (!seen && cur < 0 && !busy && v > .02 && v < len + .3) { seen = 1; put(0); } };                                     // the first record goes on by itself, so it is clear what the crates do
measure(); addEventListener('load', measure); let rt; addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(measure, 120); }); new ResizeObserver(() => { if (Math.abs(road.getBoundingClientRect().top + scrollY - top) > 1) measure(); }).observe($('main'));
if (calm) { [platter, ...recs, arm.parentElement].forEach(e => lay(e, 0, 0, 1, ...tilt)); pose(R0); put(0); } else { root.classList.add('spins'); requestAnimationFrame(frame); }
}
