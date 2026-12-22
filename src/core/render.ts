/**
 * Draws the line (see line.ts). Knows nothing about the page: it gets a layout, then one small input per frame.
 * That way the same code runs in a worker, where starting WebGL and sampling the shapes cannot block the page,
 * or on the main thread where a worker is not an option.
 */
import { SEAM, SHAPES, STRANDS, SAMPLES, sampleShape, type ShapeName } from './shapes';

const VERT = `#version 300 es
precision highp float; precision highp int;
uniform highp sampler2D uShapes;
uniform vec3 uA, uB;            // centre x, centre y, scale (canvas px)
uniform mat3 uRA, uRB;
uniform vec2 uW;                // filament width of A and B, px
uniform vec2 uGyro;             // extra per-strand rotation of A and B
uniform ivec2 uId;
uniform int uStride;
uniform float uK, uDepth, uRatio, uFar, uGap, uSway, uDim, uRun, uTime, uCount;
uniform vec2 uAlive;            // how much A and B breathe, px
uniform vec2 uClip, uEye, uSize;
out vec3 vT3; out float vV; out float vHalf; out float vT; out float vZ; out float vFade;
flat out int vS;

vec4 at(int id, int i){ return texelFetch(uShapes, ivec2(clamp(i, 0, ${SAMPLES - 1}), id * ${STRANDS} + gl_InstanceID), 0); }
vec3 gyro(vec3 p, float a){ float c = cos(a), s = sin(a); return vec3(c * p.x + s * p.z, p.y, c * p.z - s * p.x); }
float key(int i){
  // Neighbours leave together (stagger by lane, not by index), so the bundle never tangles.
  float d = .3 * float(i) / ${SAMPLES - 1}. + .1 * float((gl_InstanceID + 1) / 2) / (uCount * .5);
  float k = clamp(uK * 1.4 - d, 0., 1.);
  return k * k * k * (k * (k * 6. - 15.) + 10.);
}
vec4 place(int i){
  i = clamp(i, 0, ${SAMPLES - 1});
  vec4 a = at(uId.x, i), b = at(uId.y, i);
  float n = float(gl_InstanceID) / (uCount - 1.);
  vec3 pa = uRA * gyro(a.xyz, uGyro.x * n) * uA.z; pa.y = -pa.y; pa.xy += uA.xy;
  vec3 pb = uRB * gyro(b.xyz, uGyro.y * n) * uB.z; pb.y = -pb.y; pb.xy += uB.xy;
  float k = key(i);
  vec3 p = mix(pa, pb, k);
  if (k > 0. && k < 1.) {
    // Recomposition. Half way through, the filaments are combed into one ribbon that runs from the shape
    // they leave to the shape they are about to become, head first.
    float t = float(i) / ${SAMPLES - 1}.;
    int id = gl_InstanceID;
    float lane = float((id & 1) == 1 ? (id + 1) / 2 : -id / 2);
    vec2 run = uB.xy - uA.xy, dir = normalize(run + vec2(0., 1e-3)), across = vec2(-dir.y, dir.x);
    float turn = t * 7.5;
    vec2 c = mix(uB.xy + dir * uRun, uA.xy - dir * uRun, t) + across * (sin(t * 5.6) * uSway + lane * uGap * cos(turn));
    float w = sin(3.14159265 * k); w *= w;
    p = mix(p, vec3(c, lane * uGap * sin(turn) * 1.6 + 60.), smoothstep(0., .8, w));
  }
  // One slow swell through space, so neighbours move together like cloth.
  float swell = mix(uAlive.x, uAlive.y, k);
  p.y += swell * sin(p.x * .009 + p.y * .003 - uTime * .55);
  p.x += swell * .6 * sin(p.y * .008 - uTime * .4);
  p.z += swell * 3. * sin(p.x * .007 - p.y * .006 + uTime * .45);
  return vec4(p, mix(a.w * uW.x, b.w * uW.y, k));
}
vec3 project(vec3 p){ float s = uDepth / max(uDepth - p.z, 60.); return vec3(uEye + (p.xy - uEye) * s, s); }

void main(){
  int i = min((gl_VertexID >> 1) * uStride, ${SAMPLES - 1});
  float v = float(gl_VertexID & 1) * 2. - 1.;
  vec4 p = place(i);
  vec3 q0 = place(i - uStride).xyz, q1 = place(i + uStride).xyz;
  vec3 s = project(p.xyz);
  vec2 d = project(q1).xy - project(q0).xy;
  float len = length(d);
  d = len > 1e-4 ? d / len : vec2(1., 0.);
  vec3 T = q1 - q0; T = length(T) > 1e-4 ? normalize(T) : vec3(d, 0.);
  float t = float(i) / ${SAMPLES - 1}.;
  float keep = smoothstep(uClip.x - .05, uClip.x, t) * (1. - smoothstep(uClip.y, uClip.y + .05, t));
  // Half width in device pixels. Below one pixel the filament keeps its width and loses opacity.
  float want = p.w * s.z * uRatio * .5;
  float half_ = max(want, .5);
  float reach = half_ + 1.;
  vec2 xy = s.xy + vec2(-d.y, d.x) * v * reach / uRatio;
  gl_Position = vec4(xy.x / uSize.x * 2. - 1., 1. - xy.y / uSize.y * 2., 0., 1.);
  vT3 = T; vV = v * reach; vHalf = half_; vT = t; vZ = p.z; vS = gl_InstanceID;
  float w = sin(3.14159265 * key(i)); w *= w;
  // In flight the ends dissolve instead of showing a cut.
  float tips = smoothstep(0., .1, t) * smoothstep(1., .9, t);
  vFade = keep * (1. - w * uDim) * mix(1., tips, smoothstep(0., .08, w)) * min(1., want / half_) * (1. - .86 * smoothstep(uFar * .15, uFar, -p.z));
}`;

const FRAG = `#version 300 es
precision highp float;
in vec3 vT3; in float vV; in float vHalf; in float vT; in float vZ; in float vFade;
flat in int vS;
uniform sampler2D uMask;
uniform vec4 uMaskRect;         // portrait in canvas px: x, y, w, h (w = 0 when absent)
uniform float uRatio, uHeight, uTime;
uniform vec4 uQuiet[10];        // text blocks in canvas px: left, top, right, bottom
uniform vec3 uTones[12];        // section tops in canvas px, their tone (0 dark, 1 light), height of a curved border
uniform float uWidth;
out vec4 o;
float strand(vec3 T, vec3 H, float e){ float c = dot(T, H); return pow(sqrt(max(0., 1. - c * c)), e); }
void main(){
  float cover = clamp(vHalf + .5 - abs(vV), 0., 1.) * vFade;
  if (cover < .004) discard;
  if (uMaskRect.z > 0. && vZ < 0.) {
    vec2 uv = (vec2(gl_FragCoord.x, uHeight - gl_FragCoord.y) / uRatio - uMaskRect.xy) / uMaskRect.zw;
    if (all(greaterThan(uv, vec2(0.))) && all(lessThan(uv, vec2(1.)))) cover *= 1. - texture(uMask, uv).a * smoothstep(1., .8, uv.y) * smoothstep(0., -40., vZ);
  }
  // Under words the line steps aside, with a soft edge.
  vec2 at = vec2(gl_FragCoord.x, uHeight - gl_FragCoord.y) / uRatio;
  float quiet = 0.;
  for (int i = 0; i < 10; i++) {
    vec4 q = uQuiet[i];
    vec2 out_ = max(max(q.xy - at, at - q.zw), 0.);
    quiet = max(quiet, 1. - smoothstep(0., 56., length(out_)));
  }
  cover *= 1. - .93 * quiet;
  // The line takes the tone of whatever section is under this very pixel.
  float day = 0., py = (uHeight - gl_FragCoord.y) / uRatio;
  float bend = sin(${SEAM.phase.toFixed(5)} - (gl_FragCoord.x / uWidth * 2. - 1.) * 3.14159265);
  for (int i = 0; i < 12; i++) if (py >= uTones[i].x - uTones[i].z * bend) day = uTones[i].y;
  vec3 T = normalize(vT3);
  float shift = (fract(float(vS) * .618) - .5) * .22;
  vec3 key = normalize(vec3(-.55 + shift, -.62, .56)), fill = normalize(vec3(.72, .28 + shift, .64));
  float hot = strand(T, key, 90.), soft = strand(T, key, 9.), back = strand(T, fill, 26.);
  vec3 night = vec3(.27, .31, .355) + soft * vec3(.20, .25, .30) + back * vec3(.10, .16, .22) + hot * vec3(.62, .66, .68);
  vec3 ink = vec3(.045, .055, .068) + soft * vec3(.03, .045, .06) + back * vec3(.10, .17, .23) + hot * vec3(.70, .80, .86);
  vec3 red = vec3(.70, .10, .045) + soft * vec3(.12, .03, .01) + hot * vec3(.22, .34, .30);
  vec3 col = vS < 3 ? red : mix(night, ink, day);
  // Something is always running on the line: one long, faint pulse on a few filaments.
  float n = float(vS);
  float run = fract(vT * .8 - uTime * (.05 + .012 * mod(n, 4.)) + n * .381);
  float pulse = mod(n, 9.) < 1. ? smoothstep(.72, .995, run) * (1. - smoothstep(.995, 1., run)) : 0.;
  col += pulse * pulse * (vS < 3 ? vec3(.5, .3, .24) : vec3(.55, .66, .74));
  o = vec4(min(col, 1.) * cover, cover);
}`;

/** What the page looks like, in CSS px from the top of the document. Sent once per layout change. */
export type View = {
  vw: number; vh: number; tall: number; docH: number; dpr: number; scroll: number;
  /** Phones and touch: every shape stays in its slot. */
  calm: boolean;
  reduce: boolean;
  slots: { slot: number; name: ShapeName; x: number; y: number; w: number; h: number }[];
  /** top, light or dark, half height of its curved border */
  tones: number[][];
  quiet: number[][];
  mask: { x: number; y: number; w: number; h: number };
};
export type Input = { now: number; scroll: number; x: number; y: number };
/** top: where the canvas has to sit for this frame to line up with the page. */
export type Output = { top: number; busy: boolean; painted: boolean };

type Anchor = { id: number; slot: number; name: ShapeName; form: number; x: number; y: number; scale: number; width: number; hold: number };

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));

function rotation(x: number, y: number, z: number): Float32Array {
  const [cx, sx, cy, sy, cz, sz] = [Math.cos(x), Math.sin(x), Math.cos(y), Math.sin(y), Math.cos(z), Math.sin(z)];
  // Rx * Ry * Rz, column-major
  return new Float32Array([
    cy * cz, cx * sz + sx * sy * cz, sx * sz - cx * sy * cz,
    -cy * sz, cx * cz - sx * sy * sz, sx * cz + cx * sy * sz,
    sy, -sx * cy, cx * cy,
  ]);
}

/** null where WebGL2 is missing or would run in software. onReady also fires after a lost context is rebuilt. */
export function createRenderer(canvas: HTMLCanvasElement | OffscreenCanvas, onReady: () => void) {
  const context = (canvas as OffscreenCanvas).getContext('webgl2', { alpha: true, antialias: false, premultipliedAlpha: true, powerPreference: 'high-performance', failIfMajorPerformanceCaveat: true, depth: false, stencil: false });
  if (!context) return null;
  const gl = context;

  let program: WebGLProgram;
  let u: Record<string, WebGLUniformLocation | null> = {};
  let shapesTex: WebGLTexture | null = null;
  let maskTex: WebGLTexture | null = null;
  let maskReady = false;
  let maskSource: TexImageSource | null = null;
  const names = Object.keys(SHAPES) as ShapeName[];

  let view: View;
  let anchors: Anchor[] = [];
  /** How far each slot has assembled, kept across layouts. */
  const formed = new Map<number, number>();
  const quietData = new Float32Array(40);
  const toneData = new Float32Array(36);
  let ratio = 1, quality = 1;

  let pending: [WebGLShader, WebGLShader];
  /** Compiling is handed to the driver; finish() is called when it is done, so nobody waits for it. */
  function build() {
    const compile = (type: number, source: string) => {
      const shader = gl.createShader(type)!;
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      return shader;
    };
    program = gl.createProgram()!;
    const vs = compile(gl.VERTEX_SHADER, VERT), fs = compile(gl.FRAGMENT_SHADER, FRAG);
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    pending = [vs, fs];
  }
  let ready = false;
  function whenBuilt(run: () => void) {
    // Asked again every time: extensions do not survive a lost context.
    const parallel = gl.getExtension('KHR_parallel_shader_compile');
    if (gl.isContextLost()) return;
    if (parallel && !gl.getProgramParameter(program, parallel.COMPLETION_STATUS_KHR)) setTimeout(whenBuilt, 20, run);
    else if (finish()) {
      ready = true;
      run();
    }
  }

  function finish() {
    const [vs, fs] = pending;
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      if (!gl.isContextLost()) console.warn('line:', gl.getShaderInfoLog(vs), gl.getShaderInfoLog(fs), gl.getProgramInfoLog(program));
      return false;
    }
    gl.useProgram(program);
    u = {};
    const count = gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS) as number;
    for (let i = 0; i < count; i++) {
      const name = gl.getActiveUniform(program, i)!.name;
      u[name] = gl.getUniformLocation(program, name);
    }
    gl.bindVertexArray(gl.createVertexArray());
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.uniform1i(u.uShapes, 0);
    gl.uniform1i(u.uMask, 1);
    shapesTex = gl.createTexture();
    maskTex = gl.createTexture();
    maskReady = false;
    return true;
  }

  function setMask(source: TexImageSource) {
    maskSource = source;
    if (!ready) return;
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, maskTex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    maskReady = true;
  }

  let sampledFor = '';
  function setView(next: View) {
    const before = view as View | undefined;
    view = next;
    if (!ready) return;
    const { vw, vh, tall, calm } = view;
    if (before?.calm !== calm) place = -1;
    if (before?.vw !== vw || before.tall !== tall || before.dpr !== view.dpr) resize();
    anchors = view.slots.map(({ slot, name, x, y, w, h }) => ({
      id: names.indexOf(name), slot, name, x, y, form: formed.get(slot) ?? 0, scale: Math.min(w, h) / 2, width: SHAPES[name].width, hold: Math.max(0, h / 2 - vh * 0.42),
    }));
    const aspects = view.slots.map(({ w, h }) => [w, h].map((v) => v / Math.max(1, Math.min(w, h))));
    const key = `${calm} ${aspects.map((a) => a.map((v) => v.toFixed(2)).join()).join('|')}`;
    if (key !== sampledFor) {
      sampledFor = key;
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, shapesTex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, SAMPLES, STRANDS * names.length, 0, gl.RGBA, gl.FLOAT, null);
      // Nearest shape now, the others one per task.
      const mid = view.scroll + vh / 2;
      const queue = [...new Map(anchors.map((a, n) => [a.id, { id: a.id, away: Math.abs(a.y - mid), size: aspects[n] }])).values()].sort((a, b) => a.away - b.away);
      const data = new Float32Array(STRANDS * SAMPLES * 4);
      const next = () => {
        const job = queue.shift();
        if (!job || key !== sampledFor || gl.isContextLost()) return;
        sampleShape(names[job.id], job.size[0], job.size[1], calm, data);
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, shapesTex);
        gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, job.id * STRANDS, SAMPLES, STRANDS, gl.RGBA, gl.FLOAT, data);
        setTimeout(next, 0);
      };
      next();
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    }
  }

  function resize() {
    const { vw, tall, dpr } = view;
    // Full density up to 3x: without multisampling a pixel costs next to nothing here.
    ratio = Math.min(Math.min(dpr, 3) * quality, Math.sqrt(13e6 / (vw * tall)));
    canvas.width = Math.round(vw * ratio);
    canvas.height = Math.round(tall * ratio);
    gl.viewport(0, 0, canvas.width, canvas.height);
  }

  // Frame state
  const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
  // One continuous position along all the shapes (2.4 = 40% of the way from the third to the fourth), on a spring.
  let place = -1, speed = 0, drawn = 0;
  let stride = 1;
  let last = 0, clean = false, clock = 0, spent = 0, frames = 0;

  /** Only for machines that truly struggle: under ~40 frames a second for two seconds in a row. Sharpness goes last. */
  function govern(dt: number) {
    if (dt > 200) return;
    spent += dt;
    if (++frames < 80) return;
    if (spent / frames > 25) {
      if (stride === 1) stride = 2;
      else if (quality > 0.7) {
        quality *= 0.85;
        resize();
      }
    }
    frames = spent = 0;
  }

  function frame({ now, scroll, x, y }: Input): Output {
    const { vw, vh, tall, docH, calm, reduce, tones, quiet, mask } = view;
    pointer.tx = x;
    pointer.ty = y;
    if (reduce) drawn = 1;
    const dt = Math.min(now - last, 100);
    if (last) govern(now - last);
    last = now;
    const sy = clamp(scroll, 0, Math.max(0, docH - vh));
    const mid = sy + vh / 2;
    const ease = reduce ? 1 : 1 - Math.exp(-dt / 95);

    drawn = Math.min(1, drawn + dt / 1900);
    const entry = 1 - Math.pow(1 - drawn, 4);
    pointer.x += (pointer.tx - pointer.x) * ease * 0.5;
    pointer.y += (pointer.ty - pointer.y) * ease * 0.5;
    if (!reduce) clock += dt / 1000;
    let painted = false;
    const top = clamp(sy - (tall - vh) / 2, 0, Math.max(0, docH - tall));
    const reach = (n: Anchor) => n.scale * 2.4 + n.hold;
    const pose = (n: Anchor) => {
      const shape = SHAPES[n.name];
      const off = calm ? 0 : clamp((mid - n.y) / vh, -1.2, 1.2) * 0.6;
      const [rx, ry, rz] = shape.pose;
      return rotation(rx + pointer.y * shape.follow + off * shape.roll[0], ry + pointer.x * shape.follow + off * shape.roll[1] + Math.sin(clock * (calm ? 0.5 : 0.35)) * shape.follow * (calm ? 1.9 : 0.45), rz);
    };
    const gyro = (n: Anchor) => SHAPES[n.name].gyro * (0.7 + Math.sin(clock * 0.22) * 0.4);

    const strands = calm ? STRANDS / 2 : STRANDS;
    /** One draw call: shape p on its way to shape q. */
    const draw = (p: Anchor, q: Anchor, k: number, run: number, sway: number, dim: number) => {
      gl.uniform3f(u.uA, p.x, p.y - top, p.scale);
      gl.uniform3f(u.uB, q.x, q.y - top, q.scale);
      gl.uniformMatrix3fv(u.uRA, false, pose(p));
      gl.uniformMatrix3fv(u.uRB, false, pose(q));
      gl.uniform2f(u.uW, p.width, q.width);
      gl.uniform2f(u.uGyro, gyro(p), gyro(q));
      const swell = (n: Anchor) => (n.name === 'wave' || reduce ? 0 : Math.min(8, n.scale * 0.022));
      gl.uniform2f(u.uAlive, swell(p), swell(q));
      gl.uniform2i(u.uId, p.id, q.id);
      gl.uniform1f(u.uK, k);
      gl.uniform1f(u.uFar, Math.max(p.scale, q.scale) * 3.4);
      gl.uniform1f(u.uRun, run);
      gl.uniform1f(u.uSway, sway);
      gl.uniform1f(u.uDim, dim);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, (Math.ceil((SAMPLES - 1) / stride) + 1) * 2, strands);
    };
    const begin = () => {
      painted = true;
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
    };
    const shared = () => {
      gl.uniform1i(u.uStride, stride);
      gl.uniform1f(u.uCount, strands);
      gl.uniform1f(u.uGap, 3.4);
      gl.uniform1f(u.uDepth, Math.max(vh, 700) * 1.55);
      gl.uniform2f(u.uClip, -1, entry * 1.06);
      gl.uniform2f(u.uEye, vw / 2, sy + vh / 2 - top);
      gl.uniform2f(u.uSize, vw, tall);
      gl.uniform1f(u.uTime, clock);
      gl.uniform1f(u.uRatio, ratio);
      gl.uniform1f(u.uHeight, canvas.height);
      for (let n = 0; n < 12; n++) {
        toneData[n * 3] = tones[n] ? tones[n][0] - top : 1e6;
        toneData[n * 3 + 1] = tones[n]?.[1] ?? 0;
        toneData[n * 3 + 2] = (tones[n]?.[2] ?? 0) * SEAM.height;
      }
      gl.uniform1f(u.uWidth, canvas.width);
      gl.uniform3fv(u['uTones[0]'], toneData);
      quietData.fill(-1e6);
      let n = 0;
      for (const q of quiet) if (n < 10 && q[3] > top - 60 && q[1] < top + tall + 60) quietData.set([q[0], q[1] - top, q[2], q[3] - top], n++ * 4);
      gl.uniform4fv(u['uQuiet[0]'], quietData);
      gl.uniform4f(u.uMaskRect, mask.x, mask.y - top, maskReady ? mask.w : 0, mask.h);
    };

    let busy: boolean;
    if (calm) {
      // Every shape in its own slot: it assembles once, on time rather than on scroll.
      const visible = anchors.filter((n) => n.y + reach(n) > top && n.y - reach(n) < top + tall);
      if (visible.length || !clean) begin();
      clean = !visible.length;
      if (visible.length) shared();
      for (const n of visible) {
        const inView = n.y - n.scale * 0.5 < sy + vh && n.y + n.scale * 0.5 > sy;
        const hero = SHAPES[n.name] === SHAPES.hero;
        if (hero || reduce) n.form = 1;
        else if (inView) n.form = Math.min(1, n.form + dt / 1700);
        formed.set(n.slot, n.form);
        const e = 1 - Math.pow(1 - n.form, 3);
        if (n.form > 0) draw(n, n, 0.5 + e * 0.5, n.scale * 0.95, n.scale * 0.3, 1);
      }
      busy = visible.length > 0;
    } else {
      let i = 0;
      while (i < anchors.length - 1 && anchors[i + 1].y - anchors[i + 1].hold <= mid) i++;
      let target = i;
      if (i < anchors.length - 1) {
        const start = anchors[i].y + anchors[i].hold, end = anchors[i + 1].y - anchors[i + 1].hold;
        target += clamp(((mid - start) / Math.max(1, end - start) - 0.12) / 0.76);
      }
      if (place < 0 || reduce) {
        place = target;
        speed = 0;
      } else {
        // Critically damped: position and velocity are both continuous, whatever the scroll does.
        const omega = 11, h = dt / 1000, x = place - target, e = Math.exp(-omega * h), j = (speed + omega * x) * h;
        speed = (speed - omega * j) * e;
        place = clamp(target + (x + j) * e, 0, anchors.length - 1);
      }
      const A = Math.min(Math.floor(place), Math.max(0, anchors.length - 2)), B = Math.min(A + 1, anchors.length - 1);
      const k = place - A, p = anchors[A], q = anchors[B];
      const low = k > 0.999 ? q.y - reach(q) : p.y - reach(p), high = k < 0.001 ? p.y + reach(p) : q.y + reach(q);
      const seen = high > top && low < top + tall;
      if (seen || !clean) begin();
      clean = !seen;
      if (seen) {
        shared();
        const sway = Math.min(vw, vh) * 0.11;
        // The longer the way to the next shape, the further back the ribbon stays while it travels.
        draw(p, q, k, sway * 0.6, sway, p.name === 'hero' ? 0.8 : clamp(0.25 + ((q.y - p.y - p.hold - q.hold) / vh - 1) / 1.4, 0.25, 0.95));
      }
      busy = seen || Math.abs(target - place) > 0.0005 || Math.abs(speed) > 0.0005;
    }
    // Nothing on screen and nothing settling: stop the loop until the next scroll.
    busy &&= !reduce;
    if (!busy) last = 0;
    return { top, busy, painted };
  }

  /** Everything a new context needs again, from what the page already sent. */
  function start() {
    sampledFor = '';
    const known = view as View | undefined;
    if (known) {
      setView(known);
      resize();
    }
    if (maskSource) setMask(maskSource);
    onReady();
  }
  canvas.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
    ready = false;
  });
  canvas.addEventListener('webglcontextrestored', () => {
    build();
    whenBuilt(start);
  });
  build();
  // Never before this function has returned: Safari has the shaders ready at once.
  setTimeout(() => whenBuilt(start), 0);

  const idle: Output = { top: 0, busy: false, painted: false };
  return { setView, setMask, frame: (input: Input) => (ready && anchors.length && !gl.isContextLost() ? frame(input) : idle) };
}
export type Renderer = NonNullable<ReturnType<typeof createRenderer>>;
