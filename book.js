// The photobook: a small WebGL2 album. Scroll turns the pages, and each page bends as it goes over.
{
const $ = s => document.querySelector(s), clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, k) => a + (b - a) * k;
const seg = (x, a, b) => clamp((x - a) / (b - a)), ease = k => k * k * (3 - 2 * k), out = k => 1 - Math.pow(1 - k, 3);
const root = document.documentElement, road = $('#book'), cv = $('#album'), head = $('#offhead'), imgs = [...document.querySelectorAll('#prints img')], says = [...document.querySelectorAll('#prints figcaption')].map(e => e.textContent);
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const gl = calm ? null : cv.getContext('webgl2', { antialias: true, alpha: true });
const flat = () => { root.classList.add('flat'); };                                     // no motion or no WebGL: the same photos as a plain grid
if (!gl) flat(); else start();

function start() {
/* ---------- pages, painted once: 1000 units wide, 1250 tall ---------- */
const small = innerWidth < 820, TW = small ? 800 : 1100, TH = TW * 1.25, INK = '#f0e9d8', HAND = '"Hand", cursive';
const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const grain = (() => { const c = canvas(256, 256), g = c.getContext('2d'), d = g.createImageData(256, 256); for (let i = 0; i < d.data.length; i += 4) { d.data[i] = d.data[i + 1] = d.data[i + 2] = 255 * (rnd() > .5); d.data[i + 3] = rnd() ** 3 * 255; } g.putImageData(d, 0, 0); return c; })();
const sheet = (bg, fn) => { const c = canvas(TW, TH), g = c.getContext('2d'); g.scale(TW / 1000, TW / 1000); g.fillStyle = bg; g.fillRect(0, 0, 1000, 1250); g.globalAlpha = .055; g.fillStyle = g.createPattern(grain, 'repeat'); g.fillRect(0, 0, 1000, 1250); g.globalAlpha = 1; fn(g); return c; };
const pencil = (g, fn) => {                                                             // white pencil: drawn on its own layer, then worn away a little by the paper grain
  const c = canvas(TW, TH), p = c.getContext('2d'); p.scale(TW / 1000, TW / 1000); p.strokeStyle = p.fillStyle = INK; p.lineWidth = 4.6; p.lineCap = p.lineJoin = 'round'; fn(p);
  p.globalCompositeOperation = 'destination-out'; p.globalAlpha = .34; p.fillStyle = p.createPattern(grain, 'repeat'); p.fillRect(0, 0, 1000, 1250); g.drawImage(c, 0, 0, 1000, 1250); };
const wrap = (p, parts, max) => parts.flatMap(t => {                                     // even lines, never wider than the space beside the photo
  const w = t.split(' '), fill = m => { const r = ['']; for (const k of w) { const n = r[r.length - 1] ? r[r.length - 1] + ' ' + k : k; p.measureText(n).width <= m || !r[r.length - 1] ? r[r.length - 1] = n : r.push(k); } return r; }, best = fill(max).length; let m = max; while (best > 1 && m > 100 && fill(m - 20).length === best) m -= 20; return fill(m); });
const write = (p, lines, x, y, size, rot = 0, align = 'left', max = 930 - x) => { p.save(); p.translate(x, y); p.rotate(rot); p.font = `${size}px ${HAND}`; p.textAlign = align; p.textBaseline = 'alphabetic'; wrap(p, lines, max).forEach((t, i) => { p.fillText(t, 0, i * size * .82); p.lineWidth = 1.1; p.strokeText(t, 0, i * size * .82); }); p.restore(); };
const corner = (g, x, y, a, s) => { g.save(); g.translate(x, y); g.rotate(a); g.shadowColor = '#000a'; g.shadowBlur = 8; g.shadowOffsetY = 3; const f = g.createLinearGradient(0, 0, s * .6, s * .6); f.addColorStop(0, '#a67c37'); f.addColorStop(.7, '#dcb877'); f.addColorStop(1, '#f1d6a2'); g.fillStyle = f; g.beginPath(); g.moveTo(-7, -7); g.lineTo(s, -7); g.lineTo(-7, s); g.fill(); g.restore(); };
const corners = (g, w, h, s) => { corner(g, -w / 2, -h / 2, 0, s); corner(g, w / 2, -h / 2, Math.PI / 2, s); corner(g, w / 2, h / 2, Math.PI, s); corner(g, -w / 2, h / 2, -Math.PI / 2, s); };
const print = (g, k, cx, cy, w, deg, crop = [0, 0, 1, 1]) => {                          // a photo with a paper border, held by four gold corners
  const i = imgs[k], sx = i.naturalWidth * crop[0], sy = i.naturalHeight * crop[1], sw = i.naturalWidth * (crop[2] - crop[0]), sh = i.naturalHeight * (crop[3] - crop[1]), b = 20, iw = w - 2 * b, ih = iw * sh / sw, h = ih + 2 * b, a = deg * Math.PI / 180;
  g.save(); g.translate(cx, cy); g.rotate(a); g.shadowColor = '#000b'; g.shadowBlur = 26 * TW / 1000; g.shadowOffsetY = 9 * TW / 1000; g.fillStyle = '#f2ecdf'; g.fillRect(-w / 2, -h / 2, w, h); g.shadowColor = '#0000'; g.drawImage(i, sx, sy, sw, sh, -iw / 2, -ih / 2, iw, ih); corners(g, w, h, 74); g.restore();
  return { gl: [cx / 1000, cy / 1000, iw / 2000, ih / 2000], rot: [Math.cos(a), Math.sin(a)], at: (u, v) => { const x = (u - .5) * iw, y = (v - .5) * ih; return [cx + x * Math.cos(a) - y * Math.sin(a), cy + x * Math.sin(a) + y * Math.cos(a)]; } }; };
const well = (g, w, h, cx, cy, r, deep, gap, width) => { g.lineWidth = width; for (let y = -deep; y < h + gap; y += gap) { g.beginPath(); for (let x = 0; x <= w; x += 6) { const q = ((x - cx) ** 2 + (y - cy) ** 2) / (r * r); g.lineTo(x, y + deep / Math.pow(1 + q, 1.25)); } g.stroke(); } };
const PAPER = '#2c2d28';
const page = fn => { let info; const c = sheet(PAPER, g => { info = fn(g); }); return { c, ...info }; };
const lines = k => says[k].split(/(?<=\.) /);
const spots = [
  () => page(g => { const p = print(g, 0, 500, 455, 890, -1.6); pencil(g, q => write(q, lines(0), 110, 925, 104, -.02)); return p; }),
  () => page(g => { const p = print(g, 1, 545, 500, 660, 1.5); pencil(g, q => { write(q, lines(1), 170, 1065, 108, -.015); q.beginPath(); q.moveTo(120, 940); q.bezierCurveTo(60, 780, 40, 480, 170, 330); q.moveTo(120, 362); q.lineTo(174, 324); q.lineTo(182, 392); q.stroke(); }); return p; }),
  () => page(g => { const p = print(g, 2, 455, 500, 670, -1.4); pencil(g, q => { write(q, lines(2), 120, 1070, 106, -.02);
    q.save(); q.translate(880, 330); q.rotate(.35); for (const s of [1, -1]) { q.save(); q.scale(s, 1); q.beginPath(); q.moveTo(4, 0); q.bezierCurveTo(20, -78, 92, -84, 76, -26); q.bezierCurveTo(70, 0, 30, 6, 4, 6); q.moveTo(6, 10); q.bezierCurveTo(46, 14, 72, 34, 50, 60); q.bezierCurveTo(34, 76, 14, 44, 4, 20); q.moveTo(2, -10); q.quadraticCurveTo(8, -36, 24, -46); q.stroke(); q.restore(); } q.lineWidth = 8; q.beginPath(); q.moveTo(0, -10); q.lineTo(0, 34); q.stroke(); q.restore();
    q.setLineDash([3, 17]); q.beginPath(); q.moveTo(868, 400); q.bezierCurveTo(800, 560, 960, 600, 880, 760); q.bezierCurveTo(850, 820, 800, 830, 812, 900); q.stroke(); q.setLineDash([]); }); return p; }),
  () => page(g => { const p = print(g, 3, 500, 760, 880, 1.2, [0, .33, 1, .92]); pencil(g, q => { write(q, lines(3), 100, 165, 106, -.02, 'left', 640); q.save(); q.translate(850, 165); q.beginPath(); q.arc(0, 0, 40, 0, 7); for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283 + .1; q.moveTo(Math.cos(a) * 58, Math.sin(a) * 58); q.lineTo(Math.cos(a) * (76 + i % 2 * 12), Math.sin(a) * (76 + i % 2 * 12)); } q.stroke(); q.restore(); }); return p; }),
  () => page(g => { const p = print(g, 4, 500, 420, 910, -1.3); pencil(g, q => write(q, lines(4), 120, 880, 112, -.015)); return p; }),
  () => page(g => { const p = print(g, 5, 440, 490, 660, 1.2), l = p.at(.93, .74); pencil(g, q => { write(q, lines(5), 100, 1050, 100, -.015, 'left', 760); q.beginPath(); q.moveTo(905, 1010); q.bezierCurveTo(950, 930, 940, 800, l[0] + 34, l[1] + 8); q.moveTo(l[0] + 78, l[1] - 26); q.lineTo(l[0] + 30, l[1] + 6); q.lineTo(l[0] + 72, l[1] + 52); q.stroke(); }); return p; }),
  () => page(g => { const p = print(g, 6, 500, 770, 890, -1.2); pencil(g, q => { write(q, lines(6), 110, 215, 116, -.02, 'left', 560); for (const [x, y, s] of [[800, 130, 30], [890, 210, 18], [730, 235, 14]]) { q.beginPath(); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 4; q.moveTo(x - Math.cos(a) * s, y - Math.sin(a) * s); q.lineTo(x + Math.cos(a) * s, y + Math.sin(a) * s); } q.stroke(); } }); return p; }),
  () => page(g => { const p = print(g, 7, 540, 510, 690, 1.8); pencil(g, q => write(q, lines(7), 120, 1095, 108, -.015)); return p; }),
  () => page(g => { const p = print(g, 8, 500, 440, 890, -1.5); pencil(g, q => { write(q, lines(8), 110, 940, 112, -.015, 'left', 640); q.save(); q.translate(850, 1010); q.beginPath(); q.moveTo(0, -62); q.bezierCurveTo(22, -20, 44, 4, 44, 34); q.bezierCurveTo(44, 88, -44, 88, -44, 34); q.bezierCurveTo(-44, 4, -22, -20, 0, -62); q.moveTo(-20, 40); q.quadraticCurveTo(-16, 60, 4, 62); q.stroke(); q.restore(); }); return p; }),
  () => page(g => { g.save(); g.translate(500, 500); g.rotate(.018); g.strokeStyle = '#f0e9d83a'; g.setLineDash([10, 12]); g.lineWidth = 3; g.strokeRect(-420, -310, 840, 620); g.setLineDash([]); corners(g, 860, 640, 74); g.restore(); pencil(g, q => write(q, ['Saved you a spot.'], 500, 1010, 116, -.02, 'center', 900)); return { gl: [0, 0, 0, 0], rot: [1, 0] }; }),
];
const end = fn => sheet('#163a2c', g => { g.strokeStyle = '#e3b565'; g.globalAlpha = .34; well(g, 1000, 1250, fn ? 500 : 420, fn ? 1010 : 560, 250, 150, 21, 2.4); g.globalAlpha = 1; fn && fn(g); });
const plate = () => end(g => {                                                          // the bookplate inside the front cover
  g.save(); g.translate(500, 480); g.rotate(-.014); g.shadowColor = '#0009'; g.shadowBlur = 22; g.shadowOffsetY = 7; g.fillStyle = '#efe7d6'; g.fillRect(-330, -230, 660, 460); g.shadowColor = '#0000'; g.strokeStyle = '#1a4131'; g.lineWidth = 3; g.strokeRect(-306, -206, 612, 412); g.lineWidth = 1.4; g.strokeRect(-296, -196, 592, 392);
  g.fillStyle = '#1a4131'; g.textAlign = 'center'; g.font = '500 32px Mona, sans-serif'; g.fillText('This book belongs to', 0, -112); g.font = `112px ${HAND}`; g.fillText('Benjamin Cai', 0, 2); g.fillRect(-220, 30, 440, 2); g.font = `56px ${HAND}`; g.fillText('If found, please return it.', 0, 98); g.fillText('You’re probably in it.', 0, 154); g.restore(); });
const foil = () => { const c = canvas(TW, TH), g = c.getContext('2d'); g.scale(TW / 1000, TW / 1000); g.fillStyle = '#000'; g.fillRect(0, 0, 1000, 1250); g.strokeStyle = g.fillStyle = '#fff';
  g.save(); g.beginPath(); g.rect(110, 560, 780, 560); g.clip(); g.translate(110, 560); well(g, 780, 560, 520, 190, 150, 150, 25, 4.4); g.restore(); g.beginPath(); g.arc(630, 838, 21, 0, 7); g.fill();
  g.font = '340 112px Mona, sans-serif'; if ('fontStretch' in g) g.fontStretch = 'expanded'; if ('letterSpacing' in g) g.letterSpacing = '-3px'; g.fillText('The group', 104, 232); g.fillText('chat, in print', 104, 346); return c; };

/* ---------- the album in 3D ---------- */
const VS = `#version 300 es
in vec3 a; uniform vec4 uLeaf, uZ, uAt, uCam; uniform float uAsp; uniform int uMode; out vec3 vP, vN; out vec2 vU; out float vS;
const float PI=3.14159265;
float S(float x){ x=clamp(x,0.,1.); return x*x*(3.-2.*x); }
void main(){
  vec3 P, n;
  if(uMode==0){                                       // a leaf: hinge at x=0, bending angle grows from the spine to the edge that is being pulled
    float p=uLeaf.x+uZ.w*a.y*sin(PI*clamp(uLeaf.x,0.,1.)), L=uLeaf.y, s=a.x, ds=s/28.; vec2 q=vec2(0.);
    for(int i=0;i<28;i++){ float f=PI*S(p*(1.+L)-L*(1.-(float(i)+.5)*ds)); q+=vec2(cos(f),sin(f))*ds; }
    float f=PI*S(p*(1.+L)-L*(1.-s)); n=vec3(-sin(f),0.,cos(f));
    float r=uZ.z, k=max(0.,s*uLeaf.z-(uLeaf.z-r)), h=uLeaf.w-(r-sqrt(max(r*r-k*k,0.)));
    P=vec3(q.x*uLeaf.z,a.y*h,uZ.x+q.y*uLeaf.z)+n*a.z*uZ.y*.5;
    if(a.z<0.) n=-n; vU=vec2(a.z>0.?s:1.-s,.5-.5*a.y); vS=s;
  } else if(uMode==1){                                // the spine
    float t=a.x*PI; P=vec3(-sin(t)*uLeaf.y,a.y*uLeaf.w,mix(uLeaf.x,uLeaf.z,a.x)); n=normalize(vec3(-sin(t),0.,.001-cos(t))); vU=vec2(a.x*.1,.5-.5*a.y); vS=1.;
  } else { P=vec3((a.x*2.-1.)*3.,a.y*2.4,0.); n=vec3(0.,0.,1.); vU=vec2(0.); vS=1.; }
  vP=P; vN=n;
  vec3 g=vec3(P.x*uAt.z-P.y*uAt.w+uAt.x, P.x*uAt.w+P.y*uAt.z+uAt.y, P.z);
  float y=g.y*uCam.x+g.z*uCam.y, z=-g.y*uCam.y+g.z*uCam.x-uCam.z;
  gl_Position=vec4(g.x*uCam.w/uAsp, y*uCam.w, -z*1.002-.2, -z);
}`;
const FS = `#version 300 es
precision highp float; in vec3 vP, vN; in vec2 vU; in float vS; out vec4 o;
uniform sampler2D uTex; uniform int uKind; uniform vec4 uSh, uGl, uBox; uniform vec2 uGr; uniform vec3 uEye, uCol; uniform float uFoil, uT;
float hash(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
float box(vec2 p, vec4 b, float s){ return smoothstep(b.x-s,b.x+s,p.x)*(1.-smoothstep(b.y-s,b.y+s,p.x))*smoothstep(b.z-s,b.z+s,p.y)*(1.-smoothstep(b.w-s,b.w+s,p.y)); }
void main(){
  vec3 L=normalize(vec3(-.45,.55,.95));
  if(uKind==3){ vec4 b=vec4(uBox.x,uBox.y,-.65,.65); float a=.62*box(vP.xy-vec2(.07,-.09),b,.17+uBox.z)+.5*box(vP.xy-vec2(.012,-.02),vec4(max(b.x,uBox.w),b.y,b.zw),.035); o=vec4(0.,0.,0.,min(a,.86)); return; }
  vec3 N=normalize(vN), V=normalize(uEye-vP), H=normalize(L+V); float df=max(dot(N,L),0.), sp=max(dot(N,H),0.);
  float sh=uSh.w*(smoothstep(uSh.x-uSh.z,uSh.x+uSh.z*.3,vP.x)-smoothstep(uSh.y-uSh.z*.3,uSh.y+uSh.z,vP.x));
  float lit=(.34+.84*df)*(1.-.52*exp(-vS*13.)-.17*exp(-vS*3.5))*(1.-sh); vec3 c, warm=vec3(1.06,1.,.92);
  if(uKind==0){
    c=texture(uTex,vU).rgb*lit*warm;
    vec2 g=(vU-uGl.xy*vec2(1.,.8))*vec2(1.,1.25); g=vec2(g.x*uGr.x+g.y*uGr.y,-g.x*uGr.y+g.y*uGr.x);
    float in1=step(abs(g.x),uGl.z)*step(abs(g.y),uGl.w); c+=in1*(1.-sh)*(pow(sp,90.)*.36+pow(sp,14.)*.03)*vec3(1.,.95,.86);
  } else if(uKind==1){
    vec2 w=vU*vec2(210.,262.); float fw=max(length(vec2(dFdx(w.x),dFdy(w.x))),length(vec2(dFdx(w.y),dFdy(w.y)))), k=1.-smoothstep(.22,.6,fw);
    float weave=sin(w.x*6.283)*sin(w.y*6.283)*k, n=hash(floor(w))-.5, slub=hash(vec2(floor(w.y*.5),3.))-.5;
    float m=0., bump=0.; if(uFoil>.5){ m=texture(uTex,vU).r; float e=.0016; bump=texture(uTex,vU+vec2(e,e)).r-texture(uTex,vU-vec2(e,e)).r; }
    c=vec3(.082,.245,.175)*(1.+.24*weave+.16*n*k+.07*slub)*lit*1.18*warm*(1.-.4*exp(-pow((vS-.055)*60.,2.))); c*=1.+bump*.5*(1.-m); c+=pow(sp,8.)*.03;
    float bd=.5+.5*sin(vU.x*4.2+vU.y*3.1+dot(N,V)*7.+uT); vec3 f=mix(vec3(.55,.34,.11),vec3(1.,.85,.52),bd*bd)*(.42+.72*df)+pow(sp,26.)*.5; c=mix(c,f*(1.-sh),m);
  } else c=uCol*(.45+.6*df)*(1.-sh*.7);
  o=vec4(c+(hash(gl_FragCoord.xy)-.5)*.012,1.);
}`;
const prog = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]]) { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) { console.error(gl.getShaderInfoLog(o)); return flat(); } gl.attachShader(prog, o); }
gl.bindAttribLocation(prog, 0, 'a'); gl.linkProgram(prog); gl.useProgram(prog);
const U = {}; for (let i = 0; i < gl.getProgramParameter(prog, gl.ACTIVE_UNIFORMS); i++) { const n = gl.getActiveUniform(prog, i).name; U[n] = gl.getUniformLocation(prog, n); }
// one mesh for every leaf: front grid, back grid, then the three cut edges
const xs = []; for (let i = 0; i <= 40; i++) xs.push(i / 40 * .96); for (let i = 1; i <= 8; i++) xs.push(.96 + .04 * Math.sin(i / 8 * Math.PI / 2)); const ys = [...Array(13)].map((_, i) => i / 6 - 1), vtx = [], idx = [], parts = {};
const grid = (name, A, B, f) => { const o = vtx.length / 3, s = idx.length; for (const b of B) for (const a of A) vtx.push(...f(a, b)); for (let j = 0; j < B.length - 1; j++) for (let i = 0; i < A.length - 1; i++) { const p = o + j * A.length + i, q = p + A.length; idx.push(p, p + 1, q, q, p + 1, q + 1); } parts[name] = [idx.length - s, s * 2]; };
grid('front', xs, ys, (s, y) => [s, y, 1]); grid('back', xs, ys, (s, y) => [s, y, -1]); grid('top', xs, [-1, 1], (s, z) => [s, 1, z]); grid('foot', xs, [-1, 1], (s, z) => [s, -1, z]); grid('fore', ys, [-1, 1], (y, z) => [1, y, z]);
gl.bindVertexArray(gl.createVertexArray()); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(vtx), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(idx), gl.STATIC_DRAW);
const part = n => gl.drawElements(gl.TRIANGLES, parts[n][0], gl.UNSIGNED_SHORT, parts[n][1]);
const aniso = gl.getExtension('EXT_texture_filter_anisotropic');
const texture = src => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); if (src) { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); if (aniso) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(8, gl.getParameter(aniso.MAX_TEXTURE_MAX_ANISOTROPY_EXT))); } gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); return t; };
const blank = (r, g, b) => { const t = texture(); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([r, g, b, 255])); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); return t; };
const none = [0, 0, 0, 0], one = [1, 0], faces = { plate: { t: blank(22, 58, 44) }, tail: { t: blank(22, 58, 44) }, foil: { t: blank(0, 0, 0) } }, pages = spots.map(() => ({ t: blank(44, 45, 40) }));

/* ---------- load when the reader gets close ---------- */
let asked = false, dirty = true;
const load = async () => { if (asked) return; asked = true;
  await Promise.all([document.fonts.load('40px "Hand"', 'A’'), document.fonts.load('340 40px Mona', 'A')]).catch(() => {});
  const rest = () => new Promise(r => setTimeout(r, 16)), put = (f, c, info) => { gl.bindTexture(gl.TEXTURE_2D, null); f.t = texture(c); f.gl = info?.gl; f.rot = info?.rot; dirty = true; };
  put(faces.foil, foil()); await rest(); put(faces.plate, plate()); await rest(); put(faces.tail, end());
  for (let i = 0; i < spots.length; i++) { const im = imgs[i]; if (im) { im.loading = 'eager'; try { await im.decode(); } catch (e) { continue; } } await rest(); const p = spots[i](); put(pages[i], p.c, p); } };
new IntersectionObserver((e, o) => { if (e.some(x => x.isIntersecting)) { o.disconnect(); load(); } }, { rootMargin: '250% 0px' }).observe(road);

/* ---------- timing: everything is a function of how many screens have gone by ---------- */
const N = pages.length / 2, TC = .034, TP = .0085, OPEN = innerWidth < 820 ? [.1, .82] : [.06, .56];
let vw, vh, top, phone, Un, mid, legs = [], holds = [], cam = [];
const measure = () => { vw = root.clientWidth; vh = innerHeight; phone = vw < 820; const r = Math.min(2, devicePixelRatio || 1); cv.width = Math.round(cv.clientWidth * r); cv.height = Math.round(cv.clientHeight * r);
  Un = phone ? Math.min(vw * .84, vh * .485 / 1.3) : Math.min(vh * .515 / 1.3, (vw * .55 - head.offsetLeft) / 2.09); mid = phone ? .5 : (head.offsetLeft + (vw * .55 - head.offsetLeft) / 2) / vw; road.style.setProperty('--mid', mid); legs = [OPEN]; holds = [0, OPEN[1] + .1]; cam = [[0, .5], [OPEN[1], .5]]; let v = OPEN[1];
  for (let k = 0; k < N; k++) { if (phone) { if (k) { cam.push([v + .12, -.5], [v + .36, .5]); holds.push(v + .42); v += .36; } v += .14; legs.push([v, v + .44]); cam.push([v, .5], [v + .44, -.5]); v += .44; holds.push(v + .05); } else { v += .12; legs.push([v, v + .34]); v += .34; holds.push(v + .06); } }
  road.style.height = Math.round((v + .42 + 1) * vh) + 'px'; top = road.getBoundingClientRect().top + scrollY; dirty = true; };
const pan = v => { if (!phone) return 0; let i = 0; while (i < cam.length - 2 && v > cam[i + 1][0]) i++; return mix(cam[i][1], cam[i + 1][1], ease(seg(v, cam[i][0], cam[i + 1][0]))); };
const tip = (p, L) => { let x = 0, z = 0; for (let i = 0; i < 28; i++) { const f = Math.PI * ease(clamp(p * (1 + L) - L * (1 - (i + .5) / 28))); x += Math.cos(f) / 28; z += Math.sin(f) / 28; } return [x, z]; };

/* ---------- turning by hand ---------- */
const go = d => { const v = (scrollY - top) / vh; let k = 0; holds.forEach((h, i) => { if (Math.abs(h - v) < Math.abs(holds[k] - v)) k = i; }); k = clamp(k + d, 0, holds.length - 1); scrollTo({ top: top + holds[k] * vh, behavior: 'smooth' }); };
let hov = 0, lift = 0; const next = $('#next'), prev = $('#prev'); next.onclick = () => go(1); prev.onclick = () => go(-1);
next.onpointerenter = e => { if (e.pointerType === 'mouse') hov = 1; }; prev.onpointerenter = e => { if (e.pointerType === 'mouse') hov = -1; }; next.onpointerleave = prev.onpointerleave = () => { hov = 0; };
let mx = 0, my = 0, tx = 0, ty = 0; addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { tx = e.clientX / innerWidth - .5; ty = e.clientY / innerHeight - .5; } }, { passive: true });

/* ---------- frame ---------- */
const TILT = .27, F = 1 / Math.tan(.23);
let sy = scrollY, last = performance.now(), idle = 0, rest = 0, T = 0, key = '', drawn = false;
const draw = now => { requestAnimationFrame(draw);
  const dt = Math.min(.05, (now - last) / 1000); last = now; const Y = scrollY; sy = Math.abs(Y - sy) < .2 ? Y : mix(sy, Y, 1 - Math.exp(-dt * 9)); const v = (sy - top) / vh;
  if (v < -1.1 || Y > top + road.offsetHeight + vh * .1) { if (drawn) { drawn = false; gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); } return; }
  T += dt; mx = mix(mx, tx, 1 - Math.exp(-dt * 4)); my = mix(my, ty, 1 - Math.exp(-dt * 4)); lift = mix(lift, hov, 1 - Math.exp(-dt * 9));
  idle = Math.abs(Y - sy) < 1 ? idle + dt : 0; rest = mix(rest, idle > .18 ? 1 : 0, 1 - Math.exp(-dt * (idle > .18 ? 5 : 9)));          // when the reader stops, a half-turned page falls to the nearer side
  const raw = legs.map(([a, b]) => seg(v, a, b)), ps = raw.map(p => { const e = ease(p) * .35 + p * .65; return mix(e, e < .5 ? 0 : 1, rest); });
  // a mouse over a page lifts its edge
  if (lift > .01) { const i = ps.findIndex(p => p < .002); if (i > 0) ps[i] = Math.max(ps[i], lift * .045); } else if (lift < -.01) { let i = ps.length - 1; while (i > 0 && ps[i] < .998) i--; if (i > 0) ps[i] = Math.min(ps[i], 1 + lift * .045); }
  const o = ease(seg(v, OPEN[0] - .08, OPEN[1] - .04)), a = phone ? 0 : 1 - o;
  // on a phone the heading makes room for the open album
  const h = phone ? ease(seg(v, .02, .46)) : 0; head.style.opacity = 1 - h; head.style.transform = h ? `translateY(${(-h * 10).toFixed(2)}vh)` : ''; head.style.visibility = h > .99 ? 'hidden' : '';
  const k = [v, rest, ...ps, mx, my, lift, vw, vh].map(x => x.toFixed(4)).join(); if (k === key && !dirty) return; key = k; dirty = false; drawn = true;
  const cx = mix(phone ? .5 : mid + .015, mid, o) * vw, cy = mix(phone ? .46 : .595, phone ? .47 : .605, o) * vh, sc = mix(phone ? .7 : .97, 1, o), Us = Un * sc, tl = TILT + my * .07 + a * .1, dist = F * vh / 2 / Us, r = mix(phone ? -.13 : -.19, 0, o) + mx * .035 + Math.sin(v * 1.7) * .008 * o;
  const pn = pan(v), fx = phone ? mix(pn, pn < 0 ? -.5 : .5, rest) : mix(.5, 0, ease(ps[0])), c = Math.cos(r), s = Math.sin(r), X = (cx - vw / 2) / Us - fx * c, Yy = -(cy - vh / 2) / Us / Math.cos(tl) - fx * s;
  const ez = [-X, -Math.sin(tl) * dist - Yy], eye = [ez[0] * c + ez[1] * s, -ez[0] * s + ez[1] * c, Math.cos(tl) * dist];
  gl.viewport(0, 0, cv.width, cv.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.enable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  gl.uniform4f(U.uAt, X, Yy, c, s); gl.uniform4f(U.uCam, Math.cos(tl), Math.sin(tl), dist, F); gl.uniform1f(U.uAsp, vw / vh); gl.uniform3f(U.uEye, ...eye); gl.uniform1f(U.uT, mx * 5 + v * 3); gl.uniform1i(U.uTex, 0);
  // what the moving leaf throws on the pages under it
  let sh = [0, 0, .01, 0]; ps.forEach((p, i) => { if (p > .001 && p < .999) { const [x, z] = tip(p, i ? .42 : 0), e = x + z * .47, g = Math.min(1, p * 9) * Math.min(1, (1 - p) * 9); if (g * .55 > sh[3]) sh = [Math.min(0, e), Math.max(0, e), .015 + z * .28, .55 * g]; } });
  const top0 = TC + ps.length * TP * 0 + N * TP, lid = tip(ps[0], 0), cz = mix(top0 + TC * 1.5, TC / 2, ps[0]);
  gl.depthMask(false); gl.uniform1i(U.uMode, 2); gl.uniform1i(U.uKind, 3); gl.uniform4f(U.uBox, Math.min(0, lid[0] * 1.03 + lid[1] * .47), 1.035, lid[1] * .22, Math.min(0, lid[0] * 1.03)); part('front'); gl.depthMask(true);
  const leaf = (p, L, w, hh, z, t, rad, tw) => { gl.uniform1i(U.uMode, 0); gl.uniform4f(U.uLeaf, p, L, w, hh); gl.uniform4f(U.uZ, z, t, rad, tw); };
  const face = (kind, f, foilOn = 0) => { gl.uniform1i(U.uKind, kind); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, f.t); gl.uniform4f(U.uGl, ...(f.gl || none)); gl.uniform2f(U.uGr, ...(f.rot || one)); gl.uniform1f(U.uFoil, foilOn); };
  const cut = (r, g, b) => { gl.uniform1i(U.uKind, 2); gl.uniform3f(U.uCol, r, g, b); part('top'); part('foot'); part('fore'); };
  const shade = on => gl.uniform4f(U.uSh, ...(on ? sh : [0, 0, .01, 0]));
  // back cover, spine, leaves, front cover
  shade(true); leaf(0, 0, 1.035, .65, TC / 2, TC, .022, 0); face(0, faces.tail); part('front'); cut(.06, .19, .135);
  gl.uniform1i(U.uMode, 1); gl.uniform4f(U.uLeaf, 0, .022 + .02 * (1 - ps[0]), cz + TC / 2, .65); face(1, faces.foil, 0); part('front');
  for (let i = 0; i < N; i++) { const p = ps[i + 1], mv = p > .001 && p < .999; shade(!mv); leaf(p, .42, .995 - (i % 2) * .004, .622, mix(TC + (N - i - .5) * TP, TC + (i + .5) * TP, p), TP, .012, -.05);
    if (p < .999) { face(0, pages[i * 2]); part('front'); } if (p > .001) { face(0, pages[i * 2 + 1]); part('back'); } cut(.3, .3, .27); }
  shade(ps[0] > .999); leaf(ps[0], 0, 1.035, .65, cz, TC, .022, 0); if (ps[0] < .999) { face(1, faces.foil, 1); part('front'); } if (ps[0] > .001) { face(0, faces.plate); part('back'); } cut(.06, .19, .135);
};
cv.addEventListener('webglcontextlost', e => { e.preventDefault(); flat(); });
let rt; const again = () => { clearTimeout(rt); rt = setTimeout(measure, 100); }; addEventListener('resize', again); addEventListener('load', again); new ResizeObserver(() => { const t = road.getBoundingClientRect().top + scrollY; if (Math.abs(t - top) > 1) again(); }).observe($('main'));
measure(); sy = scrollY; requestAnimationFrame(draw);
}
}
