// The music: a wall of covers. The covers and the player come live from Spotify and are shown whole and untouched; nothing of theirs is stored here.
{
const $ = s => document.querySelector(s), mix = (a, b, k) => a + (b - a) * k, SPOT = 'https://open.spotify.com/';
const wall = $('#music'), now = $('#now'), link = now.querySelector('a'), calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const songs = [...document.querySelectorAll('#covers li[data-id]')].map(li => { const btn = li.querySelector('button'), c = li.style.getPropertyValue('--c').trim(), id = li.dataset.id, [t, ...by] = btn.title.split(', ');
  return { btn, t, by: by.join(', '), url: SPOT + id, uri: 'spotify:' + id.replace('/', ':'), hue: [1, 3, 5].map(k => parseInt(c.slice(k, k + 2), 16) / 255) }; });
// Claude's pages can't load anything from other sites, so there each cover stays a plain colored tile with its title, and the player is a link.
const live = !/claude/.test(location.hostname + [...(location.ancestorOrigins || [])].join());
let player = null, playing = false, on = 0, near = false;

const pick = (i, play) => { const s = songs[i]; songs[on].btn.removeAttribute('aria-current'); on = i; s.btn.setAttribute('aria-current', 'true'); now.querySelector('b').textContent = s.t; now.querySelector('span').textContent = s.by; link.href = s.url; link.setAttribute('aria-label', `Listen to ${s.t} on Spotify`);
  if (player) { playing = false; player.loadUri(s.uri); if (play) player.play(); } };
songs.forEach((s, i) => { s.btn.onclick = () => { if (i === on && player) player.togglePlay(); else pick(i, true); dispatchEvent(new CustomEvent('beat', { detail: .7 })); }; });
pick(0);

/* ---------- fetched when the section is close ---------- */
const cover = async s => { try { const j = await (await fetch(SPOT + 'oembed?url=' + s.url)).json(); if (!/^https:/.test(j.thumbnail_url)) return; const i = new Image(300, 300); i.alt = ''; i.onload = () => s.btn.replaceChildren(i); i.src = j.thumbnail_url; } catch (e) { /* the plain tile stays */ } };
window.onSpotifyIframeApiReady = api => { const first = on; api.createController($('#slot'), { uri: songs[first].uri, width: '100%', height: 80 }, c => {
  c.addListener('ready', () => { if (player) return; player = c; now.classList.add('spotify'); if (on !== first) c.loadUri(songs[on].uri); });
  c.addListener('playback_update', e => { playing = !e.data.isPaused; }); }); };
if (live) new IntersectionObserver((e, o) => { if (!e.some(x => x.isIntersecting)) return; o.disconnect(); songs.forEach(cover); const s = document.createElement('script'); s.src = SPOT + 'embed/iframe-api/v1'; s.async = true; document.body.append(s); }, { rootMargin: '200% 0px' }).observe(wall);

/* ---------- while a song plays, the surface takes its color and keeps time ---------- */
new IntersectionObserver(e => { near = e[e.length - 1].isIntersecting; if (!near && playing && player) player.pause(); }).observe(wall);
if (!calm) { let glow = 0, beat = 0, last = performance.now(), hue = songs[0].hue; const frame = t => { requestAnimationFrame(frame); const dt = Math.min(.05, (t - last) / 1000); last = t; const want = playing && near ? 1 : 0; if (!want && glow < .004) { window.hue = null; return; }
  glow = mix(glow, want, 1 - Math.exp(-dt * 2.4)); hue = hue.map((x, k) => mix(x, songs[on].hue[k], 1 - Math.exp(-dt * 5))); window.hue = [...hue, glow]; if (want && t - beat > 2000) { beat = t; dispatchEvent(new CustomEvent('beat', { detail: .4 })); } }; requestAnimationFrame(frame); }
}
