// Drawing loop for designs 41-50: 2D sketches and full-screen shaders.
// Only what is on screen is drawn. With reduced motion, time stands still.
const still = matchMedia('(prefers-reduced-motion: reduce)');
const all = new Set();
const seen = new IntersectionObserver(list => { for (const e of list) if (e.target._scene) e.target._scene.inView = e.isIntersecting; });
const sized = new ResizeObserver(list => { for (const e of list) if (e.target._scene) e.target._scene.w = 0; });

function add(canvas, scene) {
  Object.assign(scene, { canvas, w: 0, h: 0, born: performance.now() });
  canvas._scene = scene; canvas.setAttribute('aria-hidden', 'true');
  all.add(scene); seen.observe(canvas); sized.observe(canvas);
  return scene;
}
function fit(s, k) {
  s.w = s.canvas.offsetWidth; s.h = s.canvas.offsetHeight;
  s.canvas.width = Math.max(1, Math.round(s.w * k)); s.canvas.height = Math.max(1, Math.round(s.h * k));
}

/** 2D sketch: `draw(ctx, w, h, t)` in CSS pixels, over a cleared canvas. */
export function sketch(canvas, draw) {
  const ctx = canvas.getContext('2d');
  return add(canvas, { draw(s, t) {
    if (!s.w) { s.k = Math.min(2, devicePixelRatio || 1); fit(s, s.k); if (!s.w) return; }
    ctx.setTransform(s.k, 0, 0, s.k, 0, 0); ctx.clearRect(0, 0, s.w, s.h);
    ctx.save(); draw(ctx, s.w, s.h, t); ctx.restore();
  } });
}

let quality = 0.75; // pixels per CSS pixel in shaders; drops on slow phones
/**
 * Full-canvas fragment shader. `body` defines `vec3 scene(vec2 p)`, with p in CSS pixels from the top left.
 * It can use R (size), T (seconds), noise() and fbm(). `values()` returns the other uniforms, declared in `body`.
 * A value can be { image: canvas, ver }: it is a texture, sent again when `ver` changes.
 * `opts.q` fixes the pixels per CSS pixel (for text) and `opts.live` draws every frame.
 * Without WebGL the canvas is removed and the design's plain background stays.
 */
export function shader(canvas, body, values = () => ({}), opts = {}) {
  const gl = canvas.getContext('webgl', { alpha: false, antialias: false, powerPreference: 'low-power' });
  if (!gl) { canvas.hidden = true; return null; }
  const src = `precision highp float;uniform vec2 R;uniform float T,K;
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*noise(p);p=mat2(1.6,1.2,-1.2,1.6)*p+3.1;a*=.5;}return s;}
${body}
void main(){vec2 p=vec2(gl_FragCoord.x,R.y*K-gl_FragCoord.y)/K;vec3 c=scene(p);gl_FragColor=vec4(c+(hash(gl_FragCoord.xy)-.5)/200.,1.);}`;
  let prog = null, where = {}, tex = {};
  function compile() {
    const part = (type, code) => {
      const s = gl.createShader(type); gl.shaderSource(s, code); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(s));
      return s;
    };
    prog = gl.createProgram(); where = {}; tex = {};
    gl.attachShader(prog, part(gl.VERTEX_SHADER, 'attribute vec2 a;void main(){gl_Position=vec4(a,0,1);}'));
    gl.attachShader(prog, part(gl.FRAGMENT_SHADER, src));
    gl.bindAttribLocation(prog, 0, 'a'); gl.linkProgram(prog); gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  }
  try { compile(); } catch (e) { console.warn(e); canvas.hidden = true; return null; }
  // phones drop the context when the app is in the background
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); prog = null; });
  canvas.addEventListener('webglcontextrestored', () => { try { compile(); } catch { canvas.hidden = true; } });
  function image(name, v) {
    const n = tex[name] ??= { unit: Object.keys(tex).length, id: gl.createTexture(), ver: -1 };
    gl.activeTexture(gl.TEXTURE0 + n.unit); gl.bindTexture(gl.TEXTURE_2D, n.id);
    if (n.ver !== v.ver) {
      n.ver = v.ver;
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, v.image);
      for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    }
    gl.uniform1i(at(name), n.unit);
  }
  const at = name => (where[name] ??= gl.getUniformLocation(prog, name));
  return add(canvas, { gpu: true, live: opts.live, draw(s, t) {
    if (!prog) return;
    const q = opts.q || quality;
    if (!s.w || s.k !== q) { s.k = q; fit(s, s.k); gl.viewport(0, 0, canvas.width, canvas.height); if (!s.w) return; }
    gl.uniform2f(at('R'), s.w, s.h); gl.uniform1f(at('T'), t); gl.uniform1f(at('K'), s.k);
    for (const [name, v] of Object.entries(values(s))) {
      if (v.image) image(name, v);
      else if (typeof v === 'number') gl.uniform1f(at(name), v);
      else if (v instanceof Float32Array) gl.uniform4fv(at(name), v);
      else gl[`uniform${v.length}f`](at(name), ...v);
    }
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  } });
}

let frame = 0, last = performance.now(), slow = 0, count = 0;
function tick(now) {
  requestAnimationFrame(tick); // stops by itself in a hidden tab
  const dt = now - last; last = now; frame++;
  let gpu = false;
  for (const s of all) {
    if (!s.canvas.isConnected) { if (now - s.born > 4000) { all.delete(s); seen.unobserve(s.canvas); sized.unobserve(s.canvas); } continue; }
    s.born = now;
    if (!s.inView || (still.matches && frame % 10) || (s.gpu && !s.live && frame % 2)) continue;
    if (!s.canvas.checkVisibility({ visibilityProperty: true })) continue;
    s.draw(s, still.matches ? 8 : now / 1000);
    gpu ||= s.gpu;
  }
  // if frames keep arriving late while a shader is on, draw it smaller
  if (gpu && dt < 200) { count++; if (dt > 27) slow++; }
  if (count >= 40) { if (slow > 16 && quality > 0.3) quality = Math.max(0.3, quality * 0.8); count = slow = 0; }
}
requestAnimationFrame(tick);

/** Repeatable random numbers for drawings. */
export function random(seed) {
  let s = seed >>> 0;
  return () => { s = (s + 0x6d2b79f5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
export const seedOf = text => { let n = 7; for (const c of text) n = (Math.imul(n, 31) + c.charCodeAt(0)) >>> 0; return n; };
export const TAU = Math.PI * 2;
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const mix = (a, b, k) => a + (b - a) * k;
export const GLOW = { wait: '#ffc45e', block: '#ff6b87', work: '#5fe6c6', done: '#9fb8ff', idle: '#9aa3b5' };

/** Picker places in four lanes (models) with one height per effort, and their labels. */
export const lanes = (heights, labelY, x = m => 0.26 + m * 0.205) => ({
  pos: (m, e) => [x(m), heights[e]], model: m => [x(m), labelY], effort: e => [0.08, heights[e]],
});
export const rgba = (hex, a) => `rgba(${[1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16)).join()},${a})`;
