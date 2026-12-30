// 자리에서 무대가 얼마나 보이는지 셈한다. 좌표: x 오른쪽, d 무대 틀에서 객석 쪽(무대 안은 음수), z 무대 바닥에서 위로. 단위 m
const HEAD = .1, TOP = .13; // 머리의 반지름, 눈에서 정수리까지
function list(H) { const S = []; for (const [f, b, r, z, N, X, D] of H.rows) N.forEach((n, i) => S.push({ f, b, r, n, x: X[i], d: D[i], z, i: S.length })); return S; }
// 위층 앞끝은 첫 줄을 따라 휜다: 1m 칸마다 그 층의 가장 앞자리. 돌려주는 값은 x에서의 첫 줄까지 거리
function edges(H, S) { const E = {}; for (const f of new Set(S.map(s => s.f))) { const P = H.front?.[f]; if (P) { E[f] = x => { const i = Math.max(1, P.findIndex(q => q[0] >= x)), [a, b] = [P[i - 1], P[i]], t = Math.max(0, Math.min(1, (x - a[0]) / (b[0] - a[0]))); return a[1] + (b[1] - a[1]) * t; }; continue; } // 난간의 자리가 도면에 있으면 그대로 쓴다
 const m = new Map(); for (const s of S) if (s.f === f && !s.r.startsWith('OP')) { const k = Math.round(s.x); m.set(k, Math.min(m.get(k) ?? 99, s.d)); } const K = [...m.keys()].sort((a, b) => a - b); E[f] = x => { const c = Math.max(K[0], Math.min(K[K.length - 1], x)), i = Math.max(0, K.findIndex(k => k >= c)), a = K[Math.max(0, i - 1)], b = K[i]; return a === b ? m.get(b) : m.get(a) + (m.get(b) - m.get(a)) * (c - a) / (b - a); }; } return E; }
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
// 자리 찾기: 바라는 것마다 0~1로 매기고, 고른 것들의 기하 평균을 낸다(하나라도 나쁘면 낮아진다)
const lim = v => Math.max(.01, Math.min(1, v)), WANT = {
  near: r => lim(1 - (r.dist - 7) / 25),                                  // 배우의 표정: 7m면 1, 32m면 0
  clear: r => lim((r.feet + r.face) / 2),                                  // 앞이 가리지 않음
  front: r => lim(1 - r.side / 40),                                        // 정면
  whole: (r, H) => { const a = 2 * Math.atan(H.w / 2 / Math.max(1, r.dist - 2)) * 180 / Math.PI; return lim((a > 50 ? 1 - (a - 50) / 45 : 1) * (r.down < 4 ? .5 + Math.max(0, r.down + 4) / 16 : r.down > 25 ? 1 - (r.down - 25) / 20 : 1) * (r.top ? 1 : .6)); } }; // 무대 전체: 무대 너비가 50도 안에 들고, 조금 내려다보고, 위가 잘리지 않음
const fitness = (r, H, want) => want.length ? Math.exp(want.reduce((a, k) => a + Math.log(WANT[k](r, H)), 0) / want.length) : 0;
// 좋은 순서로 고르되 서로 떨어진 자리만: 같은 층에서 세 줄, 여덟 자리 안이면 하나로 친다
function best(S, R, H, want, fl, n = 5) { const o = []; for (const [s, v] of S.filter(s => !fl || s.f === fl).map(s => [s, fitness(R[s.i], H, want)]).sort((a, b) => b[1] - a[1])) { if (o.some(([q]) => q.f === s.f && Math.abs(q.d - s.d) < 2.8 && Math.abs(q.x - s.x) < 4.4)) continue; o.push([s, v]); if (o.length === n) break; } return o; }
if (typeof module !== 'undefined') module.exports = { WANT, fitness, best, ahead, sit, edges, apron, list, look, block, spots };
