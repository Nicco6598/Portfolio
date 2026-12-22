/**
 * The shapes the line can take. Each one is a function (strand, t) → x, y, z, width in a box where the
 * shorter side of the anchor spans -1…1 (ax, ay: half sizes of the anchor in those units). y points up.
 * Strands 0–2 are the red core and always carry the main gesture.
 */
export const STRANDS = 64;
export const SAMPLES = 512;

type Point = [number, number, number, number];
type V3 = [number, number, number];
type Shape = {
  /** Filament width in CSS px at the depth of the page. */
  width: number;
  pose: V3;
  /** Radians of lean towards the pointer. */
  follow: number;
  /** Radians of turn (x, y) per viewport of scroll. */
  roll: [number, number];
  /** Radians of independent turn between the first and the last strand. */
  gyro: number;
  /** Filaments lie side by side in one bundle (as opposed to each having its own place). */
  flat?: boolean;
  /** Even and odd filaments run in different directions. */
  pairs?: boolean;
  at: (s: number, t: number, ax: number, ay: number) => Point;
};

const { PI, sin, cos, floor, min, max, hypot } = Math;
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const clamp = (v: number) => min(1, max(0, v));
/** Quintic: no jump in curvature at either end, so no visible kink. */
const step = (a: number, b: number, v: number) => {
  const x = clamp((v - a) / (b - a));
  return x * x * x * (x * (x * 6 - 15) + 10);
};
/** 0, 1, -1, 2, -2 … so the red core runs in the middle of every bundle. */
const lane = (s: number) => (s % 2 ? (s + 1) / 2 : -s / 2);

type Curve = { p: V3; d: V3 };
let lastPoints: V3[] | null = null, lastT = -1, lastCurve: Curve;
/**
 * Uniform cubic B-spline: curvature is continuous everywhere, unlike Catmull-Rom.
 * Remembers its last answer: a bundle asks for the same point of the same path once per filament.
 */
function spline(points: V3[], t: number): Curve {
  if (points === lastPoints && t === lastT) return lastCurve;
  const n = points.length - 3;
  const x = min(t * n, n - 1e-6);
  const i = floor(x), f = x - i, g = 1 - f;
  const w = [(g * g * g) / 6, (3 * f * f * f - 6 * f * f + 4) / 6, (-3 * f * f * f + 3 * f * f + 3 * f + 1) / 6, (f * f * f) / 6];
  const v = [(-g * g) / 2, (3 * f * f - 4 * f) / 2, (-3 * f * f + 2 * f + 1) / 2, (f * f) / 2];
  const p: V3 = [0, 0, 0], d: V3 = [0, 0, 0];
  for (let k = 0; k < 4; k++)
    for (let c = 0; c < 3; c++) {
      p[c] += points[i + k][c] * w[k];
      d[c] += points[i + k][c] * v[k];
    }
  lastPoints = points;
  lastT = t;
  return (lastCurve = { p, d });
}

/** A flat band that follows a path and rolls around its own axis. */
function band(points: V3[], t: number, offset: number, roll: number): V3 {
  const { p, d } = spline(points, t);
  const len = hypot(d[0], d[1]) || 1;
  return [p[0] - (d[1] / len) * offset * cos(roll), p[1] + (d[0] / len) * offset * cos(roll), p[2] + offset * sin(roll)];
}

/** Rounded gate: up one side, across, down the other. */
function gate(t: number, w: number, h: number, r: number): [number, number] {
  const side = h - r, arc = (PI / 2) * r, top = 2 * (w - r);
  let l = t * (2 * side + 2 * arc + top);
  if (l < side) return [-w, l];
  l -= side;
  if (l < arc) return [-w + r - r * cos(l / r), side + r * sin(l / r)];
  l -= arc;
  if (l < top) return [-w + r + l, h];
  l -= top;
  if (l < arc) return [w - r + r * sin(l / r), side + r * cos(l / r)];
  return [w, side - (l - arc)];
}

/** Coupe profile, foot to rim. */
const GLASS: V3[] = [[0.62, -0.96, 0], [0.5, -0.94, 0], [0.32, -0.92, 0], [0.05, -0.86, 0], [0.035, -0.6, 0], [0.035, -0.3, 0], [0.03, 0.0, 0], [0.16, 0.14, 0], [0.62, 0.24, 0], [0.86, 0.5, 0], [0.88, 0.8, 0], [0.9, 1.06, 0]];

/** Height of the border at x (-1…1 across the page), in half heights of its slot. The shader repeats it. */
export const SEAM = { height: 0.42, phase: 1.15 * PI + 0.5 };
export const seam = (x: number) => SEAM.height * sin(SEAM.phase - x * PI);

let heroFor = '', heroPoints: V3[] = [];
function heroPath(ax: number, ay: number) {
  if (heroFor === `${ax} ${ay}`) return heroPoints;
  heroFor = `${ax} ${ay}`;
  heroPoints = ax > ay
    ? [[-1.9 * ax, 0.36, 0.1], [-1.35 * ax, 0.2, 0.1], [-0.85 * ax, 0.27, 0.05], [-0.35 * ax, 0.08, 0], [0.12 * ax, 0.22, -0.25], [0.55 * ax, 0.62, -0.5], [1.02 * ax, 0.5, -0.45], [1.42 * ax, 0.1, 0], [1.12 * ax, -0.44, 0.4], [0.6 * ax, -0.3, 0.5], [0.16 * ax, -0.36, 0.35], [-0.02 * ax, -0.95, 0.2], [0.1 * ax, -1.6, 0], [0.2 * ax, -2.3, 0]]
    : [[-3, 0.8 * ay, -0.2], [-1.7, 0.6 * ay, -0.6], [-0.8, 0.44 * ay, -1], [0.1, 0.46 * ay, -1.1], [1.1, 0.38 * ay, -0.9], [1.9, 0.06 * ay, 0], [1, -0.33 * ay, 0.4], [0, -0.27 * ay, 0.4], [-1, -0.32 * ay, 0.35], [-1.9, -0.4 * ay, 0.3], [-3, -0.5 * ay, 0.2]];
  return heroPoints;
}

const shapes = {
  /** Home: comes in from the left, passes behind Marco, returns in front of the jacket. */
  hero: {
    width: 1.7, pose: [0, 0, 0], follow: 0.03, roll: [0, 0], gyro: 0, flat: true,
    at: (s, t, ax, ay) => {
      const wide = ax > ay;
      const path = heroPath(ax, ay);
      const o = lane(s) * (wide ? 0.0092 : 0.0096);
      // Arrives nearly edge-on between name and copy, opens near Marco, then folds over itself once.
      const roll = wide ? 1.3 * (1 - step(0.1, 0.42, t)) + 1.15 * step(0.4, 1, t) * sin((t - 0.4) * PI * 3.2) : 0.25 + sin(t * PI * 2.4) * 0.6;
      return [...band(path, t, o, roll), 1 - step(0.86, 1, t)] as Point;
    },
  },
  /**
   * Between two sections: the red core is the border itself (seamEdge draws the same curve in the page),
   * so this shape must not lean or roll.
   */
  wave: {
    width: 1.6, pose: [0, 0, 0], follow: 0, roll: [0, 0], gyro: 0, flat: true,
    at: (s, t, ax) => {
      const l = lane(s) / 32, turn = 0.35 + t * PI * 1.7;
      const x = mix(1.15, -1.15, t);
      return [x * ax, seam(x) + l * 0.46 * cos(turn), l * 0.62 * sin(turn), 1] as Point;
    },
  },
  /** The spreadsheet, before it is closed. */
  sheet: {
    width: 1.7, pose: [-0.7, 0.36, 0.22], follow: 0.14, roll: [0.45, -0.3], gyro: 0, pairs: true,
    at: (s, t) => {
      const u = t * 2 - 1, i = floor(s / 2) / 31;
      const wave = (x: number, y: number) => 0.1 * sin(x * 2.1 + 0.4) * cos(y * 2.4);
      if (s < 3) return [u * 1.12, -0.88 + s * 0.012, wave(u, -0.88), 1.5];
      const [x, y] = s % 2 ? [mix(-1.12, 1.12, i), u * 0.88] : [u * 1.12, mix(-0.84, 0.88, i)];
      return [x, y, wave(x, y), floor(s / 2) % 5 ? 0.7 : 1.3];
    },
  },
  /** Quantara: a junction. One bed of tracks parts into three. */
  junction: {
    width: 1.4, pose: [-0.98, 0, 0.34], follow: 0.1, roll: [0.22, 0.1], gyro: 0, flat: true,
    at: (s, t) => {
      const y = mix(-1.35, 2.1, t), l = lane(s), side = l / 32;
      const which = l > 10 ? 1 : l < -10 ? -1 : 0;
      const k = which === 1 ? step(-0.75, 2.3, y) : which === -1 ? step(-1.15, 1.7, y) : 0;
      const lift = which ? 0.16 * sin(k * PI) * which : 0;
      return [side * 0.42 + which * k * (which > 0 ? 0.95 : 1.15), y, lift, 1];
    },
  },
  /** Halion: orbits, each on its own axis. */
  orbits: {
    width: 1.15, pose: [0.55, 0.3, 0.2], follow: 0.18, roll: [0.5, 0.45], gyro: 1.5,
    at: (s, t) => {
      const u = s < 3 ? 0.0 + s * 0.012 : 0.24 + (s / (STRANDS - 1)) * 0.76;
      const r = s < 3 ? 0.99 - s * 0.008 : u * 0.94;
      const a = t * PI * 2, tilt = 0.15 + u * 1.25;
      return [r * cos(a), r * sin(a) * cos(tilt), r * sin(a) * sin(tilt), s < 3 ? 1.5 : 1];
    },
  },
  /** Scandellari: the gantries of an electrified line, close enough to read as a tunnel. */
  gantry: {
    width: 1.5, pose: [0.12, -0.36, 0], follow: 0.1, roll: [0.1, -0.28], gyro: 0,
    at: (s, t) => {
      if (s < 3) return [-0.26 + (s - 1) * 0.016, -0.84, mix(1.1, -4.2, t), 1.4];
      if (s < 6) return [0.26 + (s - 4) * 0.016, -0.84, mix(1.1, -4.2, t), 1.1];
      const [x, y] = gate(t, 0.84, 1.68, 0.34);
      return [x, y - 0.84, 0.95 - (s - 6) * 0.088, (s - 6) % 6 ? 0.75 : 1.5];
    },
  },
  /** Bombyx: the coupe, turned on a lathe, and the ribbon around its stem. */
  coupe: {
    width: 1.1, pose: [0.26, 0, -0.07], follow: 0.16, roll: [0.2, 0.7], gyro: 0,
    at: (s, t) => {
      const a = t * PI * 2;
      if (s < 7) {
        const b = t * PI * 3.3 + 0.7 + s * 0.012, r = 0.17 + 0.62 * step(0.35, 0, t) + 0.5 * step(0.6, 1, t);
        return [r * cos(b), mix(-0.82, 0.08, t) + (s - 3) * 0.018, r * sin(b), 1.4];
      }
      if (s < 15) {
        // The stem: eight uprights that open into foot and bowl.
        const b = ((s - 7) / 8) * PI * 2, { p } = spline(GLASS, mix(0.12, 0.72, t));
        return [p[0] * cos(b), p[1], p[0] * sin(b), 0.8];
      }
      const u = (s - 15) / (STRANDS - 16);
      const { p } = spline(GLASS, u < 0.24 ? u * 1.05 : mix(0.6, 1, (u - 0.24) / 0.76));
      return [p[0] * cos(a), p[1], p[0] * sin(a), s === STRANDS - 1 ? 1.8 : 0.9];
    },
  },
  /** Playbook: everyone on the same rope. */
  rope: {
    width: 2, pose: [0, 0, 0], follow: 0.08, roll: [0, 0.6], gyro: 0,
    at: (s, t, _ax, ay) => {
      const y = mix(1.03, -1.03, t) * ay;
      const loose = 1 + 2.2 * step(0.84, 1, t);
      // Three plies, each a helical strip of filaments; the red core sits in the middle of the first.
      const ply = s < 3 ? 0 : s % 3, k = s < 3 ? (s - 1) * 0.05 : (floor(s / 3) / 20.5) * 2 - 1;
      const a = t * ay * 2.1 + (ply / 3) * PI * 2 + k * 0.78, r = (0.27 - 0.05 * k * k) * loose;
      const sway = sin(t * PI * 2.2) * 0.22;
      return [sway + cos(a) * r, y, sin(a) * r, 1 - step(0.88, 1, t)];
    },
  },
  /** The mark: an N that enters below and leaves above. */
  mark: {
    width: 2, pose: [0, -0.28, 0], follow: 0.16, roll: [0, 0.3], gyro: 0, flat: true,
    at: (s, t, _ax, ay) => {
      const r = 0.31, low = -ay - 0.7, high = ay + 0.7, bend = 0.32;
      const o = -lane(s) * 0.0084;
      const a = bend - low, b = PI * r, c = 2 * bend, total = a + 2 * b + c + (high + bend);
      let l = t * total;
      const z = sin(t * PI * 2) * 0.14 + o * 0.5 * sin(t * PI * 3);
      if (l < a) return [-2 * r + o, low + l, z, 1];
      l -= a;
      if (l < b) return [-r - (r - o) * cos(l / r), bend + (r - o) * sin(l / r), z, 1];
      l -= b;
      if (l < c) return [-o, bend - l, z, 1];
      l -= c;
      if (l < b) return [r - (r + o) * cos(l / r), -bend - (r + o) * sin(l / r), z, 1];
      l -= b;
      return [2 * r + o, -bend + l, z, 1];
    },
  },
} satisfies Record<string, Shape>;

export type ShapeName = keyof typeof shapes;
export const SHAPES: Record<ShapeName, Shape> = shapes;

/**
 * With sparse set, half the filaments cover the same shape at twice the distance: in a small slot 64 of them
 * would sit closer than they are thick and melt into a smudge.
 */
export function sampleShape(name: ShapeName, ax: number, ay: number, sparse: boolean, out: Float32Array) {
  const shape: Shape = SHAPES[name];
  const count = sparse ? STRANDS / 2 : STRANDS;
  const order = Array.from({ length: count }, (_, j) => {
    if (!sparse) return j;
    if (shape.flat) {
      const l = lane(j) * 2;
      return l > 0 ? l * 2 - 1 : -l * 2;
    }
    if (j < 3) return j;
    return shape.pairs ? 4 * floor(j / 2) + (j % 2) : 3 + Math.round(((j - 3) * (STRANDS - 4)) / (count - 4));
  });
  for (let i = 0; i < SAMPLES; i++)
    for (let j = 0; j < count; j++) out.set(shape.at(order[j], i / (SAMPLES - 1), ax, ay), (j * SAMPLES + i) * 4);
}
