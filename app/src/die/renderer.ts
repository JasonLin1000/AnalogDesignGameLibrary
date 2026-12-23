// Draws the die under a moving microscope lamp (WebGL2): relief from the height map, thin-film colour,
// power spreading out from a point, and electrons on the live traces. Falls back to flat 2D drawing.
import { CELLS, TRACES, WORLD, type Rect } from './floorplan';
import { SCALE, dieArt, powerMap } from './paint';

const VERT = `#version 300 es
in vec2 a; void main(){ gl_Position = vec4(a,0.,1.); }`;
const FRAG = `#version 300 es
precision highp float;
uniform sampler2D uCol, uDat;
uniform vec2 uRes, uWorld, uLight, uOrigin;
uniform vec3 uCam;
uniform float uTime, uWave, uDim, uDay;
out vec4 o;
const float STREET = 46.;
void main(){
  vec2 s = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y);
  vec2 p = (s - uRes*.5)/uCam.z + uCam.xy;
  vec2 pitch = uWorld + STREET;
  vec2 die = floor((p + STREET*.5)/pitch);
  vec2 q = p - die*pitch;
  float self = step(abs(die.x)+abs(die.y), .5);
  vec2 uv = q/uWorld;
  vec2 dx = vec2(1./(uCam.z*uWorld.x),0.), dy = vec2(0.,1./(uCam.z*uWorld.y));
  float inside = step(0.,uv.x)*step(uv.x,1.)*step(0.,uv.y)*step(uv.y,1.);
  vec3 alb = textureGrad(uCol, uv, dx, dy).rgb;
  vec3 dat = textureGrad(uDat, uv, dx, dy).rgb;
  float e = max(1./uCam.z, .5);
  float hx = textureGrad(uDat, uv+vec2(e/uWorld.x,0.), dx, dy).r - textureGrad(uDat, uv-vec2(e/uWorld.x,0.), dx, dy).r;
  float hy = textureGrad(uDat, uv+vec2(0.,e/uWorld.y), dx, dy).r - textureGrad(uDat, uv-vec2(0.,e/uWorld.y), dx, dy).r;
  vec3 n = normalize(vec3(-hx,-hy,.55));
  vec2 toL = uLight - p;
  vec3 l = normalize(vec3(toL, 300.));
  float diff = max(dot(n,l),0.);
  float spec = pow(max(dot(n,normalize(l+vec3(0.,0.,1.))),0.), 46.);
  float d = length(toL);
  float lamp = .66 + .62*exp(-d*d/(2.*460.*460.));
  // thin film: path length grows with oxide thickness and with the angle to the lamp
  float film = dat.b*2.1 + dat.r*.5 + d*.0011 + dot(n.xy,vec2(.6,.4))*.5;
  float a = .5+.5*cos(6.2832*film), b = .5+.5*cos(6.2832*(film*.63+.31));
  vec3 tint = mix(mix(vec3(.10,.62,.60), vec3(.95,.42,.50), a), vec3(1.,.76,.32), b*.55);
  // power arrives as a front moving out from uOrigin
  float r = distance(q,uOrigin);
  float reach = smoothstep(uWave, uWave-90., r);
  float held = smoothstep(.62,.95,dat.g), wave = min(dat.g*2.,1.);
  float on = max(held, wave*reach)*self;
  float front = exp(-pow((r-uWave)/18.,2.))*(wave-held)*self*step(1.,uWave);
  float lum = dot(alb,vec3(.3,.55,.15));
  vec3 cold = mix(vec3(lum), alb, .32)*vec3(.52,.70,.74)*.86;
  vec3 hot = alb*1.12 + tint*(.20+.22*dat.r);
  vec3 col = mix(cold + tint*.045, hot, on);
  col *= (.30+.80*diff)*lamp;
  col += tint*spec*mix(.20,.45,on)*lamp;
  col += alb*on*smoothstep(.5,.85,dat.r)*(.16+.05*sin(uTime*1.7+q.x*.012+q.y*.007));
  col += vec3(1.,.78,.42)*front*1.1;
  col *= mix(.38,1.,self)*uDim;
  vec3 street = vec3(.035,.075,.085)*lamp*uDim;
  col = mix(street, col, inside);
  vec2 v = s/uRes-.5; col *= 1.-dot(v,v)*.75;
  col = col*1.28/(1.+col*.5); // soft shoulder: bright metal keeps its colour
  // daylight: the same chip on a white bench. Bare silicon is pale, unpowered metal is drawn in grey-green,
  // and power brings the colours in.
  float hgt = dat.r;
  vec3 pale = vec3(.925,.952,.944) - hgt*vec3(.36,.29,.29);
  vec3 vivid = mix(mix(vec3(.80,.925,.90), vec3(.86,.94,.93), a), alb*1.04, smoothstep(.2,.32,hgt));
  vivid = mix(vivid, vivid*vivid*1.12, .35*smoothstep(.3,.5,hgt));
  vec3 day = mix(pale, vivid, on);
  day *= .80 + .27*diff + .05*exp(-d*d/(2.*460.*460.));
  day += vec3(1.)*spec*.10;
  day = mix(day, vec3(1.,.62,.24), clamp(front*.85,0.,.9));
  day = mix(vec3(.835,.88,.87), day, mix(.42,1.,self));
  day = mix(vec3(.80,.85,.84), day, inside);
  day *= mix(.25,1.,uDim)*(1.-dot(v,v)*.12);
  col = mix(col, day, uDay);
  o = vec4(pow(clamp(col,0.,1.), vec3(.94)),1.);
}`;

export interface Camera { x: number; y: number; z: number }
export interface Insets { l: number; r: number; t: number; b: number }
const reduced = () => typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
const FULL = 2600; // a wave radius that covers the whole die

export class DieRenderer {
  cam: Camera = { x: WORLD.w / 2, y: WORLD.h / 2, z: 0.7 };
  goal: Camera = { ...this.cam };
  insets: Insets = { l: 0, r: 0, t: 0, b: 0 };
  onFrame?: (cam: Camera, w: number, h: number) => void;
  dim = 1;
  /** 0 = under a lamp in the dark, 1 = on a white bench in daylight (the light theme). */
  day = 0;
  /** A path to show signals running along (the sound path in the chip lab). */
  route: [number, number][] | null = null;
  private gl: WebGL2RenderingContext | null;
  private flat: CanvasRenderingContext2D | null = null;
  private u: Record<string, WebGLUniformLocation | null> = {};
  private dat: WebGLTexture | null = null;
  private lit: ReadonlySet<string> = new Set();
  private waved: ReadonlySet<string> = new Set();
  private off: ReadonlySet<string> = new Set();
  private light = { x: 500, y: 300 };
  private pointer: { x: number; y: number } | null = null;
  private wave = { r: FULL, x: 60, y: 200, speed: 0 };
  private tex: WebGLTexture[] = [];
  private raf = 0;
  private last = 0;
  private t = 0;
  private w = 1;
  private h = 1;
  private ease = 4;

  /** `sparks` is a transparent canvas stacked on top, for the electrons. */
  constructor(private canvas: HTMLCanvasElement, private sparks?: HTMLCanvasElement) {
    this.gl = canvas.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'low-power' });
    if (this.gl && !this.setup(this.gl)) this.gl = null;
    if (!this.gl) this.flat = canvas.getContext('2d');
    this.setPower(new Set());
  }

  private setup(gl: WebGL2RenderingContext): boolean {
    const sh = (type: number, src: string) => { const s = gl.createShader(type)!; gl.shaderSource(s, src); gl.compileShader(s); return s; };
    const pr = gl.createProgram()!;
    gl.attachShader(pr, sh(gl.VERTEX_SHADER, VERT)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FRAG)); gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) { console.warn('die shader:', gl.getProgramInfoLog(pr)); return false; }
    gl.useProgram(pr);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const a = gl.getAttribLocation(pr, 'a');
    gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
    for (const n of ['uCol', 'uDat', 'uRes', 'uWorld', 'uLight', 'uOrigin', 'uCam', 'uTime', 'uWave', 'uDim', 'uDay']) this.u[n] = gl.getUniformLocation(pr, n);
    gl.uniform1i(this.u.uCol, 0); gl.uniform1i(this.u.uDat, 1); gl.uniform2f(this.u.uWorld, WORLD.w, WORLD.h);
    const col = gl.createTexture()!;
    this.upload(0, col, dieArt().color);
    this.dat = gl.createTexture()!;
    this.tex = [col, this.dat];
    return true;
  }
  private upload(unit: number, tex: WebGLTexture, src: HTMLCanvasElement) {
    const gl = this.gl!;
    gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  }

  /** Which levels are powered. Those in `wave` (default: all) wait for the wave of power; the rest are simply on.
   *  `off` lists traces ("from>to") a fork keeps dark. */
  setPower(lit: ReadonlySet<string>, wave: ReadonlySet<string> = lit, off: ReadonlySet<string> = new Set()) {
    this.lit = lit; this.waved = wave; this.off = off;
    if (this.gl && this.dat) this.upload(1, this.dat, powerMap(lit, wave, off));
  }
  /** Let power spread from a point; without this everything lit is simply on. */
  pulse(x: number, y: number, speed = 900, from = 1) {
    if (reduced()) { this.wave.r = FULL; return; }
    this.wave = { r: from, x, y, speed };
  }
  /** Hold the front at a radius (0 = dark). */
  hold(x: number, y: number, r: number) { this.wave = { r, x, y, speed: 0 }; }

  zoomFor(r: Rect, margin = 1.08): Camera {
    const iw = Math.max(80, this.w - this.insets.l - this.insets.r), ih = Math.max(80, this.h - this.insets.t - this.insets.b);
    const z = Math.min(iw / (r.w * margin), ih / (r.h * margin));
    return { z, x: r.x + r.w / 2 - (this.insets.l - this.insets.r) / 2 / z, y: r.y + r.h / 2 - (this.insets.t - this.insets.b) / 2 / z };
  }
  flyTo(r: Rect, margin?: number, ease = 4) { this.goal = this.zoomFor(r, margin); this.ease = ease; if (reduced()) this.cam = { ...this.goal }; }
  jumpTo(r: Rect, margin?: number) { this.goal = this.zoomFor(r, margin); this.cam = { ...this.goal }; }
  panBy(dx: number, dy: number) { this.goal = { ...this.goal, x: this.clampX(this.goal.x - dx / this.goal.z), y: this.clampY(this.goal.y - dy / this.goal.z) }; this.ease = 14; }
  zoomAt(px: number, py: number, k: number) {
    const g = this.goal, z = Math.min(6, Math.max(0.3, g.z * k));
    const wx = (px - this.w / 2) / g.z + g.x, wy = (py - this.h / 2) / g.z + g.y;
    this.goal = { z, x: this.clampX(wx - (px - this.w / 2) / z), y: this.clampY(wy - (py - this.h / 2) / z) };
    this.ease = 9;
  }
  private clampX = (x: number) => Math.min(WORLD.w + 200, Math.max(-200, x));
  private clampY = (y: number) => Math.min(WORLD.h + 150, Math.max(-150, y));
  /** The lamp follows the pointer (canvas pixels); null lets it drift. */
  setPointer(p: { x: number; y: number } | null) { this.pointer = p; }

  resize() {
    const w = this.canvas.clientWidth, h = this.canvas.clientHeight;
    if (w && h) this.setSize(w, h, Math.min(window.devicePixelRatio || 1, 1.5));
  }
  setSize(w: number, h: number, dpr = 1) {
    this.w = w; this.h = h;
    for (const c of [this.canvas, this.sparks]) if (c) { c.width = Math.round(w * dpr); c.height = Math.round(h * dpr); }
  }

  start() {
    const tick = (now: number) => {
      this.raf = requestAnimationFrame(tick);
      const dt = Math.min(0.05, (now - this.last) / 1000 || 0.016);
      this.last = now;
      this.step(dt);
      this.draw();
    };
    this.raf = requestAnimationFrame(tick);
  }
  step(dt: number) {
    const still = reduced();
    if (!still) this.t += dt;
    const k = 1 - Math.exp(-dt * this.ease), lz = Math.log(this.cam.z);
    this.cam = { x: this.cam.x + (this.goal.x - this.cam.x) * k, y: this.cam.y + (this.goal.y - this.cam.y) * k, z: Math.exp(lz + (Math.log(this.goal.z) - lz) * k) };
    if (this.wave.speed && this.wave.r < FULL) this.wave.r += this.wave.speed * dt * (0.5 + this.wave.r / 500);
    const p = this.pointer;
    const target = p ? { x: (p.x - this.w / 2) / this.cam.z + this.cam.x, y: (p.y - this.h / 2) / this.cam.z + this.cam.y }
      : { x: this.cam.x + Math.cos(this.t * 0.23) * 380 / Math.max(this.cam.z, 0.7), y: this.cam.y + Math.sin(this.t * 0.31) * 230 / Math.max(this.cam.z, 0.7) };
    const lk = still ? 1 : 1 - Math.exp(-dt * 5);
    this.light.x += (target.x - this.light.x) * lk; this.light.y += (target.y - this.light.y) * lk;
  }
  draw() {
    const { canvas: c, gl } = this;
    const dpr = c.width / this.w;
    if (gl) {
      gl.viewport(0, 0, c.width, c.height);
      gl.uniform2f(this.u.uRes, c.width, c.height);
      gl.uniform3f(this.u.uCam, this.cam.x, this.cam.y, this.cam.z * dpr);
      gl.uniform2f(this.u.uLight, this.light.x, this.light.y);
      gl.uniform2f(this.u.uOrigin, this.wave.x, this.wave.y);
      gl.uniform1f(this.u.uWave, this.wave.r); gl.uniform1f(this.u.uTime, this.t); gl.uniform1f(this.u.uDim, this.dim); gl.uniform1f(this.u.uDay, this.day);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    } else if (this.flat) this.drawFlat(this.flat, dpr);
    if (this.sparks) this.drawSparks(this.sparks, dpr);
    this.onFrame?.(this.cam, this.w, this.h);
  }
  private drawFlat(g: CanvasRenderingContext2D, dpr: number) {
    const z = this.cam.z * dpr, { color } = dieArt();
    g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = this.day > 0.5 ? '#cbd8d4' : '#0a1719'; g.fillRect(0, 0, g.canvas.width, g.canvas.height);
    g.setTransform(z, 0, 0, z, g.canvas.width / 2 - this.cam.x * z, g.canvas.height / 2 - this.cam.y * z);
    g.globalAlpha = 0.3 * this.dim; g.drawImage(color, 0, 0, WORLD.w, WORLD.h); g.globalAlpha = this.dim;
    for (const q of CELLS) if (this.lit.has(q.id) && (!this.waved.has(q.id) || Math.hypot(q.x - this.wave.x, q.y - this.wave.y) < this.wave.r)) g.drawImage(color, q.x * SCALE, q.y * SCALE, q.w * SCALE, q.h * SCALE, q.x, q.y, q.w, q.h);
    g.globalAlpha = 1;
  }
  private drawSparks(cv: HTMLCanvasElement, dpr: number) {
    const g = cv.getContext('2d')!, z = this.cam.z * dpr;
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height);
    if (this.dim < 0.3) return;
    g.setTransform(z, 0, 0, z, cv.width / 2 - this.cam.x * z, cv.height / 2 - this.cam.y * z);
    const lightUp = this.day > 0.5; // glowing dots vanish on white: draw solid copper ones instead
    g.globalCompositeOperation = lightUp ? 'source-over' : 'lighter';
    const size = Math.max(2.2, 2.4 / this.cam.z);
    for (const tr of TRACES) {
      if (this.route || !this.lit.has(tr.from) || this.off.has(`${tr.from}>${tr.to}`)) continue; // one kind of movement at a time
      const seg = tr.pts.slice(1).map((b, i) => Math.hypot(b[0] - tr.pts[i][0], b[1] - tr.pts[i][1]));
      const len = seg.reduce((s, v) => s + v, 0);
      for (let s = (this.t * 70) % 58; s < len; s += 58) {
        let i = 0, u = s;
        while (i < seg.length - 1 && u > seg[i]) u -= seg[i++];
        const a = tr.pts[i], b = tr.pts[i + 1], f = u / (seg[i] || 1), x = a[0] + (b[0] - a[0]) * f, y = a[1] + (b[1] - a[1]) * f;
        if (this.waved.has(tr.from) && Math.hypot(x - this.wave.x, y - this.wave.y) > this.wave.r) continue;
        g.fillStyle = lightUp ? 'rgba(194,87,43,.22)' : 'rgba(255,196,96,.28)'; g.beginPath(); g.arc(x, y, size * 2.4, 0, 7); g.fill();
        g.fillStyle = lightUp ? '#a83f12' : '#fff2cf'; g.beginPath(); g.arc(x, y, size * 0.8, 0, 7); g.fill();
      }
    }
    if (this.route) {
      const pts = this.route;
      g.lineJoin = 'round';
      for (const [w, c] of (lightUp ? [[16, 'rgba(8,128,116,.16)'], [5, '#0a8a7d']] : [[16, 'rgba(94,224,208,.14)'], [5, 'rgba(94,224,208,.8)']]) as [number, string][]) { g.lineWidth = w; g.strokeStyle = c; g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); }
      const seg = pts.slice(1).map((b, i) => Math.hypot(b[0] - pts[i][0], b[1] - pts[i][1])), len = seg.reduce((a, b) => a + b, 0);
      for (let s = (this.t * 260) % 120; s < len; s += 120) {
        let i = 0, u = s;
        while (i < seg.length - 1 && u > seg[i]) u -= seg[i++];
        const f = u / (seg[i] || 1), x = pts[i][0] + (pts[i + 1][0] - pts[i][0]) * f, y = pts[i][1] + (pts[i + 1][1] - pts[i][1]) * f;
        g.fillStyle = lightUp ? 'rgba(8,128,116,.35)' : 'rgba(150,255,240,.35)'; g.beginPath(); g.arc(x, y, size * 3.4, 0, 7); g.fill();
        g.fillStyle = lightUp ? '#ffffff' : '#f2fffd'; g.beginPath(); g.arc(x, y, size * 1.2, 0, 7); g.fill();
      }
    }
    g.globalCompositeOperation = 'source-over';
  }
  dispose() {
    cancelAnimationFrame(this.raf);
    if (this.gl) for (const x of this.tex) this.gl.deleteTexture(x);
    this.gl = null; this.flat = null; this.onFrame = undefined;
  }
}

/** The whole die, with a little of its neighbours on the wafer around it. */
export const WHOLE: Rect = { x: 0, y: 0, w: WORLD.w, h: WORLD.h };
export { reduced as prefersReducedMotion };
