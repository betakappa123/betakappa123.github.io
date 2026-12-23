// The bending surface: one mesh of fine lines, drawn with WebGL2.
// The same height function exists in GLSL and in JS so the ball can sit exactly on it.
(() => {
const HEIGHT = `
float noise2(vec2 p,float t){
  return sin(p.x*.42+t*.21)*cos(p.y*.37-t*.17)*.6 + sin(p.x*.19-p.y*.23+t*.1+1.3)*.9 + sin(p.x*.83+p.y*.71+t*.13+4.)*.18;
}
float height(vec2 p){
  float r1=length(p-uBall.xy), q1=r1/uBall.w;
  float n=noise2(p,uT)*uAmp*(1.-exp(-q1*q1*.7));
  float h=n-uBall.z/pow(1.+q1*q1,1.25);
  float q2=length(p-uCur.xy)/uCur.w; h-=uCur.z/pow(1.+q2*q2,1.25);
  float rr=length(p-uRip.xy); float w=(rr-uRip.z*7.)/1.1;
  h+=uRip.w*exp(-uRip.z*1.5)*exp(-w*w)*smoothstep(0.,.25,uRip.z);
  h+=uVel*sin(p.y*.8+uT*2.);
  return h;
}`;
const VS = `#version 300 es
in vec2 a; uniform vec4 uCam; uniform vec2 uAR; uniform float uHor,uT,uAmp,uVel; uniform vec4 uBall,uCur,uRip;
out vec3 vP; out float vD;
${HEIGHT}
void main(){
  float c=cos(uCam.z), s=sin(uCam.z), t=uAR.y;
  float ny=mix(-1.7,min(uHor-.002,1.35),a.y), nx=mix(-1.4,1.4,a.x);
  vec3 f=vec3(0.,-s,-c), u=vec3(0.,c,-s);
  vec3 d=f+vec3(nx*t*uAR.x,0.,0.)+u*ny*t;
  float k=min(uCam.x/max(-d.y,1e-4),400.);
  vec3 C=vec3(0.,uCam.x,uCam.y), P=C+d*k; P.y=0.;
  P.y=height(P.xz)*(1./(1.+k*.012));
  vec3 e=P-C; float z=dot(e,f);
  vP=P; vD=z;
  gl_Position=vec4(e.x/(t*uAR.x), dot(e,u)/t, z*1.0-.2, z);
}`;
const FS = `#version 300 es
precision highp float;
in vec3 vP; in float vD; out vec4 o;
uniform vec4 uBall; uniform vec3 uGround,uNear,uLine,uHaze,uSun; uniform float uM,uDim,uFreq,uDawn,uGlow,uPx; uniform vec2 uRes; uniform vec4 uPin;
float hash(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
void main(){
  float phi=mix(vP.z*uFreq, vP.y*4.6, uM);
  float w=max(fwidth(phi),1e-5);
  float d=abs(fract(phi)-.5); d=(.5-d)/w;
  float line=1.-smoothstep(uPx-.55,uPx+.75,d);
  float avg=clamp(uPx*2.2*w,0.,.55);
  line=mix(line,avg,smoothstep(.22,.55,w));
  vec3 nrm=normalize(cross(dFdx(vP),dFdy(vP))); if(nrm.y<0.) nrm=-nrm;
  float slope=clamp(1.-nrm.y,0.,1.);
  float light=clamp(dot(nrm,normalize(vec3(-.4,.8,-.5))),0.,1.);
  float fog=1.-exp(-vD*.028);
  vec3 g=mix(uGround,uNear,.35+.65*light)*(1.-slope*.55);
  vec2 sc=gl_FragCoord.xy/uRes-.5; float vig=1.-dot(sc,sc)*mix(.7,1.25,uM); g*=vig;
  float r=length(vP.xz-uBall.xy);
  float gl=exp(-r*r/(uBall.w*uBall.w*.42))*uGlow;
  vec3 gold=vec3(1.,.72,.32);
  g+=gold*gl*.17;
  vec3 ln=mix(uLine,gold*1.05,clamp(gl*.85,0.,.85));
  // the pincer: ground already covered by the red team, by the blue team, and by both
  float near=uPin.z*(1.-smoothstep(.3,.75,fog)), pr=near*(1.-smoothstep(uPin.x-.08,uPin.x+.004,sc.x+.5)), pb=near*smoothstep(uPin.y-.004,uPin.y+.08,sc.x+.5);
  vec3 team=vec3(1.,.37,.28)*pr*(1.-pb)+vec3(.32,.67,1.)*pb*(1.-pr)+vec3(1.,.76,.4)*pr*pb; float on=max(pr,pb);
  ln=mix(ln,team,on*.9); vec3 sides=(vec3(1.,.33,.22)*exp(-pow((sc.x+.5)*2.6,2.))+vec3(.2,.52,1.)*exp(-pow((.5-sc.x)*2.6,2.)))*uPin.z;
  vec3 c=mix(g,ln,line*uDim*(1.-fog*.55));
  c=mix(c,uHaze+sides*.2,fog*mix(.72,1.,uPin.z));
  c+=uSun*uDawn*pow(fog,3.)*.35;
  c+=(hash(gl_FragCoord.xy)-.5)*.016;
  o=vec4(c,1.);
}`;
const SVS = `#version 300 es
in vec2 a; out vec2 v; void main(){v=a*2.-1.;gl_Position=vec4(v,1.,1.);}`;
const SFS = `#version 300 es
precision highp float; in vec2 v; out vec4 o;
uniform float uHor,uDawn,uT; uniform vec2 uAR; uniform vec3 uHaze,uTop,uSun; uniform vec4 uPin;
float hash(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
void main(){
  float y=(v.y-uHor); float k=clamp(y/1.1,0.,1.);
  vec3 c=mix(uHaze,uTop,1.-pow(1.-k,2.2));
  vec2 q=vec2(v.x*uAR.x,v.y);
  float sd=length((q-vec2(.42*uAR.x,uHor-.06))*vec2(.62,1.5));
  c+=uSun*uDawn*(exp(-sd*sd*2.2)*.85+exp(-sd*sd*14.)*.5);
  c+=uSun*uDawn*exp(-max(y,0.)*3.4)*.28;
  float fx=v.x*.5+.5; c+=(vec3(1.,.33,.22)*exp(-pow(fx*2.6,2.))+vec3(.2,.52,1.)*exp(-pow((1.-fx)*2.6,2.)))*uPin.z*exp(-max(y,0.)*2.6)*.2;     // red dusk on one side, blue on the other
  vec2 g=q*46., id=floor(g); float h=hash(id);
  if(h>.985){vec2 p=fract(g)-.5-(vec2(hash(id+3.),hash(id+7.))-.5)*.7; float s=smoothstep(.075,.0,length(p));
    c+=vec3(.75,.85,.8)*s*(.35+.65*hash(id+1.))*(.75+.25*sin(uT*1.3+h*900.))*smoothstep(.04,.5,y)*(1.-uDawn*.85);}
  c+=(hash(gl_FragCoord.xy)-.5)*.014;
  o=vec4(c,1.);
}`;

const noise = (x, z, t) => Math.sin(x*.42+t*.21)*Math.cos(z*.37-t*.17)*.6 + Math.sin(x*.19-z*.23+t*.1+1.3)*.9 + Math.sin(x*.83+z*.71+t*.13+4)*.18;

class Surface {
  constructor(canvas) {
    this.cv = canvas;
    const gl = this.gl = canvas.getContext('webgl2', { antialias: true, alpha: false, powerPreference: 'high-performance' });
    if (!gl) throw new Error('no webgl2');
    const prog = (v, f) => {
      const p = gl.createProgram();
      for (const [type, src] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) {
        const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
        if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
        gl.attachShader(p, s);
      }
      gl.bindAttribLocation(p, 0, 'a'); gl.linkProgram(p);
      const u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
      for (let i = 0; i < n; i++) { const nm = gl.getActiveUniform(p, i).name; u[nm] = gl.getUniformLocation(p, nm); }
      return { p, u };
    };
    this.ground = prog(VS, FS); this.sky = prog(SVS, SFS);
    const W = this.small = innerWidth < 760 ? 120 : 210, H = innerWidth < 760 ? 170 : 190;
    const v = new Float32Array((W+1)*(H+1)*2); let k = 0;
    for (let j = 0; j <= H; j++) for (let i = 0; i <= W; i++) { v[k++] = i/W; v[k++] = j/H; }
    const ix = new Uint32Array(W*H*6); k = 0;
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const a = j*(W+1)+i, b = a+W+1; ix.set([a,a+1,b,b,a+1,b+1], k); k += 6; }
    this.n = ix.length;
    const mk = (d, i) => { const va = gl.createVertexArray(); gl.bindVertexArray(va); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, d, gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); if (i) { gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, i, gl.STATIC_DRAW); } return va; };
    this.mesh = mk(v, ix); this.quad = mk(new Float32Array([0,0,1,0,0,1,1,1]));
    this.t2 = Math.tan(.3927);
    this.s = { cy: 3.4, cz: 8, pitch: .12, amp: .22, m: 0, dim: .7, freq: 2.1, dawn: 0, glow: 1, vel: 0, ball: [0,0,1.5,2], cur: [0,0,0,1.6], rip: [0,0,9,0], pin: [0,1,0,0], t: 0 };
    this.resize();
  }
  resize() {
    const w = this.cv.clientWidth, h = this.cv.clientHeight, d = Math.min(devicePixelRatio || 1, w < 760 ? 1.75 : 1.5);
    this.w = w; this.h = h; this.dpr = d; this.cv.width = Math.round(w*d); this.cv.height = Math.round(h*d);
    this.asp = w / h;
  }
  get horizon() { return Math.tan(this.s.pitch) / this.t2; }          // in clip units
  ray(sx, sy, y0 = 0) {                                                // screen fraction -> plane y=y0
    const { pitch, cy, cz } = this.s, c = Math.cos(pitch), s = Math.sin(pitch), nx = sx*2-1, ny = Math.min(1-sy*2, this.horizon-.03);
    const dy = -s + c*ny*this.t2, dz = -c - s*ny*this.t2, k = (cy - y0) / Math.max(-dy, 1e-3);
    return [nx*this.t2*this.asp*k, cz + dz*k];
  }
  height(x, z) {
    const S = this.s, b = S.ball, c = S.cur, r = S.rip, q1 = Math.hypot(x-b[0], z-b[1]) / b[3], q2 = Math.hypot(x-c[0], z-c[1]) / c[3];
    let h = noise(x, z, S.t)*S.amp*(1-Math.exp(-q1*q1*.7)) - b[2]/Math.pow(1+q1*q1, 1.25) - c[2]/Math.pow(1+q2*q2, 1.25);
    const w = (Math.hypot(x-r[0], z-r[1]) - r[2]*7)/1.1, ss = Math.min(1, r[2]/.25);
    h += r[3]*Math.exp(-r[2]*1.5)*Math.exp(-w*w)*ss*ss*(3-2*ss) + S.vel*Math.sin(z*.8+S.t*2);
    return h;
  }
  project(x, y, z) {
    const { pitch, cy, cz } = this.s, c = Math.cos(pitch), s = Math.sin(pitch), ey = y-cy, ez = z-cz, d = -ey*s - ez*c;
    return [(x/(d*this.t2*this.asp)+1)/2, (1-(ey*c - ez*s)/(d*this.t2))/2, d];
  }
  draw(col) {
    const gl = this.gl, S = this.s, hor = this.horizon;
    gl.viewport(0, 0, this.cv.width, this.cv.height); gl.clear(gl.DEPTH_BUFFER_BIT);
    const set = (pr) => { const u = pr.u; gl.useProgram(pr.p);
      const f = (n, v) => u[n] && gl.uniform1f(u[n], v), v3 = (n, v) => u[n] && gl.uniform3fv(u[n], v), v4 = (n, v) => u[n] && gl.uniform4fv(u[n], v);
      f('uHor', hor); f('uT', S.t); f('uAmp', S.amp); f('uVel', S.vel); f('uM', S.m); f('uDim', S.dim); f('uFreq', S.freq); f('uDawn', S.dawn); f('uGlow', S.glow); f('uPx', .5*this.dpr);
      if (u.uAR) gl.uniform2f(u.uAR, this.asp, this.t2); if (u.uRes) gl.uniform2f(u.uRes, this.cv.width, this.cv.height);
      v4('uCam', [S.cy, S.cz, S.pitch, 0]); v4('uBall', S.ball); v4('uCur', S.cur); v4('uRip', S.rip); v4('uPin', S.pin);
      for (const k in col) v3(k, col[k]); };
    gl.disable(gl.DEPTH_TEST);
    if (hor < 1.02) { set(this.sky); gl.bindVertexArray(this.quad); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
    gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL);
    set(this.ground); gl.bindVertexArray(this.mesh); gl.drawElements(gl.TRIANGLES, this.n, gl.UNSIGNED_INT, 0);
  }
}
window.Surface = Surface;
})();
