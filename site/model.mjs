const EPS = 1e-8;
export const SHAPES = Object.freeze({
  rectangle: Object.freeze([[-100,-60],[100,-60],[100,60],[-100,60]].map(Object.freeze)),
  diamond: Object.freeze([[0,-95],[110,0],[0,95],[-110,0]].map(Object.freeze)),
  hexagon: Object.freeze([[-60,-80],[60,-80],[110,0],[60,80],
    [-60,80],[-110,0]].map(Object.freeze)),
  trapezoid: Object.freeze([[-65,-75],[65,-75],[110,65],[-110,65]].map(Object.freeze))
});
export const DEFAULT = Object.freeze({shape:"rectangle",angle:0,spacing:20});
function roundStep(value, min, max, step, fallback) {
  const n = Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, min + Math.round((n-min)/step)*step));
}
export function normalize(raw = {}) {
  return {
    shape: Object.hasOwn(SHAPES, raw.shape) ? raw.shape : DEFAULT.shape,
    angle: roundStep(raw.angle, 0, 180, 15, DEFAULT.angle),
    spacing: roundStep(raw.spacing, 8, 32, 4, DEFAULT.spacing)
  };
}
const cross = (a,b) => a[0]*b[1]-a[1]*b[0];
const dot = (a,b) => a[0]*b[0]+a[1]*b[1];
const sub = (a,b) => [a[0]-b[0],a[1]-b[1]];
export function geometry(raw) {
  const s = normalize(raw), polygon = SHAPES[s.shape];
  const r = s.angle*Math.PI/180, u = [Math.cos(r),Math.sin(r)];
  const n = [-u[1],u[0]];
  const q = polygon.map(p => dot(p,n));
  const first = Math.ceil((Math.min(...q)-EPS)/s.spacing);
  const last = Math.floor((Math.max(...q)+EPS)/s.spacing);
  const lines = [];
  for (let k = first; k <= last; k++) {
    const offset = k*s.spacing, base = n.map(v => v*offset);
    let lo = -Infinity, hi = Infinity, rejected = false;
    for (let i = 0; i < polygon.length; i++) {
      const a = polygon[i], edge = sub(polygon[(i+1)%polygon.length],a);
      const c = cross(edge,sub(base,a)), d = cross(edge,u);
      if (Math.abs(d) < EPS) {
        if (c < -EPS) { rejected = true; break; }
      } else if (d > 0) {
        lo = Math.max(lo,-c/d);
      } else {
        hi = Math.min(hi,-c/d);
      }
    }
    if (!rejected && hi-lo > EPS && Number.isFinite(lo) && Number.isFinite(hi)) {
      const at = t => [base[0]+t*u[0]+160,base[1]+t*u[1]+140];
      lines.push({k,offset,a:at(lo),b:at(hi),length:hi-lo});
    }
  }
  const area = Math.abs(polygon.reduce((sum,p,i) =>
    sum+cross(p,polygon[(i+1)%polygon.length]),0))/2;
  const outline = polygon.map(([x,y]) => [x+160,y+140]);
  return {...s,outline,lines,area,total:lines.reduce((sum,l)=>sum+l.length,0)};
}
export function createBench(input = DEFAULT) {
  const opening = normalize(input);
  let state = opening, history = [];
  return Object.freeze({
    get state() { return {...state}; },
    get depth() { return history.length; },
    apply(raw) {
      const next = normalize(raw);
      if (JSON.stringify(next) === JSON.stringify(state)) return false;
      history.push(state);
      if (history.length > 32) history.shift();
      state = next;
      return true;
    },
    undo() {
      if (!history.length) return false;
      state = history.pop();
      return true;
    },
    reset() { state = opening; history = []; }
  });
}
