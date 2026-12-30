// 자리에서 무대가 얼마나 보이는지 셈한다. 좌표: x 오른쪽, d 무대 틀에서 객석 쪽(무대 안은 음수), z 무대 바닥에서 위로. 단위 m
const HEAD = .1, TOP = .13; // 머리의 반지름, 눈에서 정수리까지
function list(H) { const S = []; for (const [f, b, r, z, N, X, D] of H.rows) N.forEach((n, i) => S.push({ f, b, r, n, x: X[i], d: D[i], z, i: S.length })); return S; }
// 위층 앞끝은 첫 줄을 따라 휜다: 1m 칸마다 그 층의 가장 앞자리. 돌려주는 값은 x에서의 첫 줄까지 거리
function edges(H, S) { const E = {}; for (const f of new Set(S.map(s => s.f))) { const m = new Map(); for (const s of S) if (s.f === f && !s.r.startsWith('OP')) { const k = Math.round(s.x); m.set(k, Math.min(m.get(k) ?? 99, s.d)); } const K = [...m.keys()].sort((a, b) => a - b); E[f] = x => { const c = Math.max(K[0], Math.min(K[K.length - 1], x)), i = Math.max(0, K.findIndex(k => k >= c)), a = K[Math.max(0, i - 1)], b = K[i]; return a === b ? m.get(b) : m.get(a) + (m.get(b) - m.get(a)) * (c - a) / (b - a); }; } return E; }
const apron = (H, e) => e.r.startsWith('OP') ? H.apop ?? H.apron : H.apron; // 피트석을 놓는 날에는 무대 앞끝이 뒤로 물러난다
// 무대에서 볼 곳: 폭의 84%, 무대 틀 앞 1m부터 안쪽 9m까지
function spots(H) { const o = []; for (const x of [-.42, -.28, -.14, 0, .14, .28, .42]) for (const d of [1, -1, -3, -5, -7, -9]) o.push([x * H.w, d]); return o; }
// 눈 e에서 (x, d, z)까지 곧은 줄이 막히는가. 돌려주는 값: '' 보임, 'frame' 무대 틀, 'head' 앞사람, 'rail' 난간, 'over' 위층 바닥
function block(H, near, e, x, d, z, E) {
  const L = e.d - d, at = q => (e.d - q) / L, X = q => e.x + (x - e.x) * at(q), Z = q => e.z + (z - e.z) * at(q);
  if (d < 0 && (Math.abs(X(0)) > H.w / 2 || Z(0) > H.h || Z(0) < -.02)) return 'frame'; const ap = apron(H, e); if (d < ap && ap < e.d && Z(ap) < -.03) return 'edge';
  for (const [f, slab, rail, under, top] of H.balc) { if (!E || f < e.f) continue; const g = f === e.f ? rail : slab; let q = Math.min(e.d, E[f](e.x) - g); for (let i = 0; i < 4; i++) q = Math.min(e.d, E[f](X(q)) - g); if (q >= e.d - .05) continue; if (f === e.f ? Z(q) < top : Z(q) > under) return f === e.f ? 'rail' : 'over'; }
  for (const s of near) { const t = at(s.d); if (t <= 0 || t >= 1) continue; const dz = Z(s.d) - s.z; if (dz < TOP + (s.up || 0) && Math.abs(X(s.d) - s.x) < HEAD) return 'head'; } return '';
}
// 키: 앉은키는 키의 절반 남짓이라, 키가 1cm 다르면 눈과 정수리가 0.52cm 다르다고 본다. 기준은 167cm
const STATURE = 167, sit = cm => (cm - STATURE) * .0052;
const ahead = (S, e) => S.filter(s => s.f === e.f && s.r.startsWith('OP') === e.r.startsWith('OP') && e.d - s.d > .5 && e.d - s.d < 1.7 && Math.abs(s.x - e.x * (s.d / e.d)) < .75).map(s => s.i); // 바로 앞줄에서 내 앞에 앉은 한두 사람
function look(H, S, e0, E = H.E ||= edges(H, S), who = {}) { // who: me 내 키, up 앞사람 키(cm), gone 앞자리가 빔
  const e = who.me ? { ...e0, z: e0.z + sit(who.me) } : e0, A = who.up || who.gone ? new Set(ahead(S, e0)) : null; if (A) S = who.gone ? S.filter(s => !A.has(s.i)) : S.map(s => A.has(s.i) ? { ...s, up: sit(who.up) } : s);
  const near = S.filter(s => s.f === e.f && s.r.startsWith('OP') === e.r.startsWith('OP') && s.d < e.d - .5 && s.d > e.d - 9 && Math.abs(s.x - e.x * (s.d / e.d)) < 6), P = spots(H), q = { feet: 0, face: 0, head: 0, frame: 0, rail: 0, over: 0, edge: 0 };
  for (const [x, d] of P) { const a = block(H, near, e, x, d, .08, E); a ? q[a]++ : q.feet++; if (!block(H, near, e, x, d, 1.55, E)) q.face++; } const n = P.length, D = Math.hypot(e.x, e.d + 2, e.z - 1.5); // 무대 안쪽 2m에 선 배우의 얼굴까지
  return { feet: q.feet / n, face: q.face / n, why: Object.fromEntries(['head', 'frame', 'rail', 'over', 'edge'].map(k => [k, q[k] / n])), dist: D, down: Math.atan2(e.z - 1.5, Math.hypot(e.x, e.d + 2)) * 180 / Math.PI, side: Math.atan2(Math.abs(e.x), e.d + 2) * 180 / Math.PI, thumb: .22 / D * .6 * 1000, top: !block(H, [], e, 0, -1, Math.min(H.h - .5, 8), E) };
}
if (typeof module !== 'undefined') module.exports = { ahead, sit, edges, apron, list, look, block, spots };
