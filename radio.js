// The music, as a radio. Scrolling or dragging turns the dial. Between stations there is only static; on a station the cover and the player come live from Spotify, shown whole and untouched. Nothing of theirs is stored here.
{
const $ = s => document.querySelector(s), clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, k) => a + (b - a) * k;
const seg = (x, a, b) => clamp((x - a) / (b - a)), ease = k => k * k * (3 - 2 * k);
const root = document.documentElement, calm = matchMedia('(prefers-reduced-motion: reduce)').matches, SPOT = 'https://open.spotify.com/';
const road = $('#music'), now = $('#now'), link = now.querySelector('a'), power = $('#power'), mhz = $('#mhz'), dial = $('#dial'), knob = $('#knob'), snow = $('#snow');
const FM = [88.7, 89.9, 90.9, 92.1, 93.3, 94.3, 95.5, 96.5, 97.9, 98.9, 100.1, 101.1, 102.3, 103.5, 104.5, 105.7, 106.7, 107.5];
const songs = [...document.querySelectorAll('#stations li')].map(li => { const c = li.style.getPropertyValue('--c').trim(), id = li.dataset.id;
  return { btn: li.querySelector('button'), name: li.querySelector('.name'), t: li.querySelector('b').textContent, by: li.querySelector('p span').textContent, url: SPOT + id, uri: 'spotify:' + id.replace('/', ':'), hue: [1, 3, 5].map(k => parseInt(c.slice(k, k + 2), 16) / 255) }; }), N = songs.length - 1;
// Claude's pages can't load anything from other sites, so there each cover stays a plain colored sleeve and the player is a link.
const live = !/claude/.test(location.hostname + [...(location.ancestorOrigins || [])].join());

/* ---------- covers and player, fetched when the section is close ---------- */
let player = null, playing = false, lit = false, on = -1, offAt = -9e9;
const cover = async s => { try { const j = await (await fetch(SPOT + 'oembed?url=' + s.url)).json(); if (!/^https:/.test(j.thumbnail_url)) return; const i = new Image(300, 300); i.alt = ''; i.onload = () => s.btn.replaceChildren(i); i.src = j.thumbnail_url; } catch (e) { /* the plain sleeve stays */ } };
window.onSpotifyIframeApiReady = api => api.createController($('#slot'), { uri: songs[Math.max(0, on)].uri, width: '100%', height: 80 }, c => {
  c.addListener('ready', () => { if (player) return; player = c; now.classList.add('spotify'); if (!calm) power.hidden = false; if (on >= 0) { c.loadUri(songs[on].uri); if (lit) c.play(); } });
  c.addListener('playback_update', e => { playing = !e.data.isPaused; if (playing && !lit && performance.now() - offAt > 1500) turn(true, true); }); });
if (live) new IntersectionObserver((e, o) => { if (!e.some(x => x.isIntersecting)) return; o.disconnect(); songs.forEach(cover); const s = document.createElement('script'); s.src = SPOT + 'embed/iframe-api/v1'; s.async = true; document.body.append(s); }, { rootMargin: '200% 0px' }).observe(road);

/* ---------- the hiss between stations, only once the radio is on ---------- */
let ac, hiss; const air = () => { if (ac) return ac.resume(); try { ac = new AudioContext(); const n = ac.sampleRate * 2, b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (Math.random() < .002 ? 3 : 1);
  const s = ac.createBufferSource(), f = ac.createBiquadFilter(); s.buffer = b; s.loop = true; f.type = 'bandpass'; f.frequency.value = 1700; f.Q.value = .5; hiss = ac.createGain(); hiss.gain.value = 0; s.connect(f).connect(hiss).connect(ac.destination); s.start(); } catch (e) { ac = null; } };
const turn = (k, quiet) => { lit = k; power.classList.toggle('lit', k); power.lastChild.data = k ? 'off' : 'on'; if (k) air(); else offAt = performance.now(); if (player && !quiet) { if (!k) player.pause(); else if (on >= 0) player.play(); } };
power.onclick = () => turn(!lit);
const tune = i => { const s = songs[i]; on = i; link.href = s.url; link.setAttribute('aria-label', `Listen to ${s.t} on Spotify`); knob.setAttribute('aria-valuenow', i + 1); knob.setAttribute('aria-valuetext', `${s.t} by ${s.by}`); now.classList.remove('off'); playing = false; if (player) { player.loadUri(s.uri); if (lit) player.play(); } };

/* ---------- the dial ---------- */
const g = dial.getContext('2d'), sn = snow.getContext('2d'), px = sn.createImageData(96, 96), rnd = new Float32Array(1024); let vw, vh, top, len, W, H, P, small, dpr;
const A = .05, measure = () => { vw = root.clientWidth; vh = innerHeight; small = vw < 820; const b = road.getBoundingClientRect(); top = b.top + scrollY; len = b.height / vh - 1; W = dial.offsetWidth; H = dial.offsetHeight; P = snow.offsetLeft; dpr = Math.min(2, devicePixelRatio || 1); dial.width = W * dpr; dial.height = H * dpr; };
const freq = f => { const i = Math.min(N - 1, Math.floor(f)); return mix(FM[i], FM[i + 1], f - i); }, station = q => { let i = 0; while (i < N - 1 && q > FM[i + 1]) i++; return clamp(i + (q - FM[i]) / (FM[i + 1] - FM[i]), 0, N); };
const PX = 58, X = (q, c) => small ? W / 2 + (q - c) * PX : mix(P, W - P, (q - 88) / 20);                    // on a phone the needle stays in the middle and the band slides under it
const at = f => top + vh * mix(A, len - A, f / N), go = i => scrollTo({ top: at(clamp(i, 0, N)) });
const draw = (T, c, sig, amp, hue) => { g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H); const nx = X(c, c), u = small ? .72 : 1, y0 = 26 * u; g.textAlign = 'center'; g.font = `500 ${small ? 12 : 14}px Mona,system-ui,sans-serif`; g.lineWidth = 1.2;
  for (let k = 0; k <= 100; k++) { const q = 88 + k * .2, x = X(q, c); if (x < -20 || x > W + 20) continue; const big = k % 10 === 0, half = k % 5 === 0; g.strokeStyle = `rgba(196,220,205,${big ? .85 : half ? .5 : .28})`; g.beginPath(); g.moveTo(x, y0); g.lineTo(x, y0 + (big ? 24 : half ? 16 : 10) * u); g.stroke(); if (big) { g.fillStyle = 'rgba(179,196,185,.9)'; g.fillText(Math.round(q), x, y0 + 42 * u); } }
  FM.forEach((q, i) => { const x = X(q, c), h = i === on && sig > .4; g.fillStyle = h ? '#f6bd62' : 'rgba(246,189,98,.5)'; g.beginPath(); g.arc(x, y0 - 6 * u, h ? 3 : 2, 0, 7); g.fill(); });
  const a = y0 + 54 * u, h = (H - 6 - a) / 2, mid = a + h, rows = small ? 3 : 5, step = 4;
  for (let j = rows - 1; j >= 0; j--) { const m = 1 - j / rows * .75, l = [.66, .8, .71].map((v, n) => Math.round(mix(mix(v, hue[n], sig * .75), 1, j ? 0 : .22) * 255)); g.strokeStyle = `rgba(${l},${j ? .12 + .3 * m : .95})`; g.lineWidth = j ? 1 : 1.5; g.beginPath();
    for (let x = -step, i = 0; x <= W + step; x += step, i++) { const e = Math.exp(-(((x - nx) / (W * (small ? .3 : .2))) ** 2)), wave = Math.sin(x * .052 - T * 3.4 + j * .5) * Math.sin(x * .0135 + T * .9 + j * .22), n = rnd[(i + j * 7) & 1023];
      const y = mid + h * m * (sig * wave * (.05 + e * amp) + (1 - sig) * n * (.3 + .65 * e)); x < 0 ? g.moveTo(x, y) : g.lineTo(x, y); } g.stroke(); }
  g.strokeStyle = '#f6bd62'; g.lineWidth = 2; g.beginPath(); g.moveTo(nx, 10); g.lineTo(nx, H - 4); g.stroke(); return nx; };
const flakes = () => { for (let i = 0; i < 1024; i++) rnd[i] = Math.random() * 2 - 1; const d = px.data; for (let i = 0; i < d.length; i += 4) { const v = Math.random() ** 2.2; d[i] = 15 + v * 105; d[i + 1] = 30 + v * 125; d[i + 2] = 24 + v * 112; d[i + 3] = 255; } };

/* turning it by hand: the page scrolls along, so the two never disagree */
let drag = null; const raw = () => N * seg((scrollY - top) / vh, A, len - A);
knob.addEventListener('pointerdown', e => { if (e.button) return; drag = { x: e.clientX, f: raw(), moved: false }; knob.setPointerCapture(e.pointerId); });
knob.addEventListener('pointermove', e => { if (!drag || !drag.moved && Math.abs(e.clientX - drag.x) < 5) return; drag.moved = true; const f = small ? station(freq(drag.f) - (e.clientX - drag.x) / PX) : station(88 + 20 * (e.clientX - P) / (W - 2 * P)); scrollTo({ top: at(f), behavior: 'instant' }); });
knob.addEventListener('pointerup', e => { if (!drag) return; const f = drag.moved ? raw() : station(small ? freq(raw()) + (e.clientX - W / 2) / PX : 88 + 20 * (e.clientX - P) / (W - 2 * P)); drag = null; go(Math.round(f)); });
knob.addEventListener('pointercancel', () => { drag = null; });
knob.addEventListener('keydown', e => { const d = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key], i = Math.round(raw()), to = d ? i + d : e.key === 'Home' ? 0 : e.key === 'End' ? N : null; if (to !== null) { e.preventDefault(); go(to); } });
songs.forEach((s, i) => { s.btn.onclick = () => { if (!player) return open(s.url, '_blank', 'noopener'); if (calm) { lit = true; tune(i); } else turn(!lit); }; });

/* ---------- every frame ---------- */
const hold = f => { const i = Math.floor(f); return i + ease(seg(f - i, .2, .8)); };                    // the needle settles on a station before it moves on
let sy = scrollY, last = performance.now(), T = 0, still = 0, tick = 0, beat = 0, slow = 0, amp = 0, prev = -1, hue = [.66, .8, .71], cut = true;
const frame = t => { requestAnimationFrame(frame); const dt = Math.min(.05, (t - last) / 1000); last = t; const y = scrollY; sy = Math.abs(y - sy) < .2 ? y : mix(sy, y, 1 - Math.exp(-dt * (drag ? 26 : 9))); const v = (sy - top) / vh;
  if (v < -1.1 || v > len + 1.1) { if (window.head) { window.hue = window.head = null; if (lit) turn(false); if (ac) ac.suspend(); } return; } T += dt;
  const f0 = N * seg(v, A, len - A), i = Math.round(f0), c = freq(hold(f0)), q = Math.abs(f0 - i), sig = (1 - ease(seg(q, .2, .34))) * ease(seg(v, -.75, -.05)), lock = sig > .5, s = songs[i];
  const near = ease(seg(v, -.7, 0)) * (1 - ease(seg(v, len + .1, len + .7))); hue = hue.map((x, k) => mix(x, s.hue[k], (1 - Math.exp(-dt * 7)) * sig)); slow = mix(slow, sig, 1 - Math.exp(-dt * 4)); window.hue = near > .004 ? [...hue, near * mix(.12, 1, slow)] : null;
  if (i !== prev && prev >= 0) songs[prev].btn.style.visibility = songs[prev].name.style.visibility = 'hidden'; prev = i; s.btn.style.visibility = lock ? 'visible' : 'hidden'; const k = seg(sig, .5, .85); s.name.style.visibility = k > 0 ? 'visible' : 'hidden'; s.name.style.opacity = k.toFixed(3);
  const m = 1 - seg(sig, .15, .5); mhz.style.visibility = m > 0 ? 'visible' : 'hidden'; mhz.style.opacity = m.toFixed(3); if (m > 0) { const w = c.toFixed(1); if (mhz.textContent !== w) mhz.textContent = w; }
  tick += dt; if (tick > .05) { tick = 0; if (sig < 1) { flakes(); if (!lock) sn.putImageData(px, 0, 0); } }
  amp = mix(amp, playing ? .95 : .42, 1 - Math.exp(-dt * 3)); const nx = draw(T, c, sig, amp, hue); window.head = [nx, dial.getBoundingClientRect().top + 10, ease(seg(v, -.6, -.1)) * (1 - ease(seg(v, len + .05, len + .5)))];
  if (lock) { still += dt; if (still > .3) { if (i !== on) { tune(i); cut = false; dispatchEvent(new CustomEvent('beat', { detail: .7 })); } else { now.classList.remove('off'); if (cut) { cut = false; if (player && lit) player.play(); } } } }
  else { still = 0; now.classList.add('off'); if (!cut) { cut = true; if (player && (lit || playing)) player.pause(); } }
  if (hiss) hiss.gain.setTargetAtTime(lit ? (1 - sig) * .05 * near : 0, ac.currentTime, .04);
  if (playing && T - beat > 2) { beat = T; dispatchEvent(new CustomEvent('beat', { detail: .4 })); } };                                       // the ground keeps time while a song plays
measure(); addEventListener('load', measure); let rt; addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(measure, 120); }); new ResizeObserver(() => { if (Math.abs(road.getBoundingClientRect().top + scrollY - top) > 1) measure(); }).observe($('main'));
if (calm) tune(0); else requestAnimationFrame(frame);
}
