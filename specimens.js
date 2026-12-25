/* specimens.js — 표본 7종을 실제 크기(µm)로 절차적으로 그린다. 좌표 원점은 덮개유리 중앙, 덮개유리는 8 mm × 8 mm.
 * tile(c, x0,y0,x1,y1,s) : 변환이 µm 단위로 맞춰진 캔버스에 해당 구역을 그림 (s = px/µm)
 * near[i](x,y,t)         : (x,y)에서 가장 가까운 관찰 대상 {x,y,r}. 그림과 같은 난수를 쓰므로 보이는 것과 판정이 일치한다. */
export const HALF = 4000;
export const h = (x, y, k) => { let n = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(k | 0, 2147483629); n = Math.imul(n ^ (n >>> 13), 1274126177); n = Math.imul(n ^ (n >>> 15), 1911520717); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
const TAU = Math.PI * 2, { sin, cos, floor, hypot, max, min, PI } = Math;
const dot = (c, x, y, r) => { c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); };
const ell = (c, x, y, a, b, r = 0) => { c.beginPath(); c.ellipse(x, y, a, b, r, 0, TAU); };
/** 울퉁불퉁한 덩어리 윤곽 */
function blob(c, x, y, r, k, amp = 0.2, n = 12) { const P = []; for (let i = 0; i < n; i++) { const a = (i / n) * TAU, q = r * (1 - amp + 2 * amp * h(i, k, 91)); P.push([x + cos(a) * q, y + sin(a) * q]); } c.beginPath(); for (let i = 0; i <= n; i++) { const a = P[i % n], b = P[(i + 1) % n], mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2; i ? c.quadraticCurveTo(a[0], a[1], mx, my) : c.moveTo(mx, my); } c.closePath(); }
const nearest = (list, x, y) => { let b = null, d = 1e9; for (const q of list) { const e = hypot(q.x - x, q.y - y) - (q.r || 0) * 0.5; if (e < d) { d = e; b = q; } } return b; };
/** 격자 칸을 돌며 cb(i,j) */
const grid = (x0, y0, x1, y1, g, pad, cb) => { for (let j = floor((y0 - pad) / g); j <= floor((y1 + pad) / g); j++) for (let i = floor((x0 - pad) / g); i <= floor((x1 + pad) / g); i++) cb(i, j); };
const collect = (x, y, g, n, f) => { const L = []; grid(x, y, x, y, g, g * n, (i, j) => { const q = f(i, j); if (q) L.push(q); }); return nearest(L, x, y); };
const out = (x, y, m = 0) => Math.abs(x) > HALF - m || Math.abs(y) > HALF - m;
function speck(c, x0, y0, x1, y1, s, color, g = 90) { c.fillStyle = color; grid(x0, y0, x1, y1, g, 10, (i, j) => { if (h(i, j, 77) < 0.35) dot(c, (i + h(i, j, 78)) * g, (j + h(i, j, 79)) * g, max(0.6 / s, 1 + h(i, j, 80) * 5)); }); }

/* ===== 1. 양파 속껍질 (아세트산 카민) ===== */
const OW = 76, OL = 320, oWave = (x) => sin(x / 700) * 46 + sin(x / 260) * 7;
const oCell = (i, j) => { const off = (j & 1) * OL * 0.5, xa = (i + (h(i, j, 1) - 0.5) * 0.35) * OL + off, xb = (i + 1 + (h(i + 1, j, 1) - 0.5) * 0.35) * OL + off, y = j * OW, side = h(i, j, 2) < 0.5 ? 0.27 : 0.73, nx = xa + (0.25 + h(i, j, 3) * 0.5) * (xb - xa); return { xa, xb, y, nx, ny: y + OW * side + oWave(nx), a: (h(i, j, 4) - 0.5) * 0.5 }; };
const oIn = (x, y) => hypot(x / 3350, y / 2900) + sin(Math.atan2(y, x) * 5) * 0.05 < 1;
const BUB = [[-2200, -1500, 330], [2350, 900, 260], [600, 2150, 200], [1500, -2350, 380], [-2700, 1500, 170], [-500, -600, 120]].map(([x, y, r]) => ({ x, y, r }));
const inBub = (x, y, m = 4) => BUB.some((b) => hypot(b.x - x, b.y - y) < b.r + m); // 공기 방울에 가린 것은 관찰 대상에서 뺀다
const onion = {
  bg: "#fdf6f3", fz: [0.1, -0.35, 0.42, -0.2, 0.5],
  tile(c, x0, y0, x1, y1, s) {
    const lw = max(1.1 / s, 2.2); c.lineJoin = "round";
    grid(x0, y0, x1, y1, OW, 90, (_, j) => _ === floor((x0 - 90) / OW) && (() => {
      for (let i = floor((x0 - OL * 2) / OL); i <= floor((x1 + OL * 2) / OL); i++) {
        const q = oCell(i, j), mx = (q.xa + q.xb) / 2, y = q.y; if (!oIn(mx, y) || out(mx, y, 60)) continue;
        c.beginPath(); c.moveTo(q.xa - 16, y + OW / 2 + oWave(q.xa)); for (let k = 0; k <= 8; k++) { const x = q.xa + 10 + ((q.xb - q.xa - 20) * k) / 8; c.lineTo(x, y + oWave(x)); } c.lineTo(q.xb + 16, y + OW / 2 + oWave(q.xb)); for (let k = 8; k >= 0; k--) { const x = q.xa + 10 + ((q.xb - q.xa - 20) * k) / 8; c.lineTo(x, y + OW + oWave(x)); } c.closePath();
        c.fillStyle = `hsl(${350 + h(i, j, 5) * 14},70%,${93 - h(i, j, 6) * 5}%)`; c.fill(); c.strokeStyle = s > 1 ? "#b9707e" : "#cf96a0"; c.lineWidth = lw; c.stroke();
        if (s > 1) { c.strokeStyle = "rgba(255,240,240,.9)"; c.lineWidth = 0.7; c.stroke(); c.fillStyle = "rgba(190,90,110,.22)"; for (let k = 0; k < 40; k++) { const x = q.xa + 20 + h(i * 50 + k, j, 7) * (q.xb - q.xa - 40); dot(c, x, y + 5 + h(i * 50 + k, j, 8) * (OW - 10) + oWave(x), 0.5 + h(k, i, 9)); } }
        if (s > 0.1) { c.fillStyle = "#c42a4d"; ell(c, q.nx, q.ny, 9.5, 7.6, q.a); c.fill();
          if (s > 1) { c.strokeStyle = "#8d1735"; c.lineWidth = 0.7; c.stroke(); c.fillStyle = "rgba(120,10,45,.35)"; for (let k = 0; k < 26; k++) { const a = h(k, i, 11) * TAU, r = Math.sqrt(h(k, j, 12)) * 0.85; dot(c, q.nx + cos(a) * r * 8.6, q.ny + sin(a) * r * 6.8, 0.35 + h(k, i + j, 13) * 0.5); } for (const n of oNuc(q, i, j)) { c.fillStyle = "#5f0b28"; dot(c, n.x, n.y, 1.5); c.fillStyle = "rgba(255,190,200,.35)"; dot(c, n.x - 0.4, n.y - 0.4, 0.4); } } }
      }
    })());
    for (const b of BUB) bubble(c, b, s);
  },
  near: [(x, y) => nearest(BUB, x, y),
    (x, y) => collect(x, y, OW, 1, (_, j) => { const L = []; for (let i = floor(x / OL) - 2; i <= floor(x / OL) + 1; i++) { const q = oCell(i, j), mx = (q.xa + q.xb) / 2, cx = max(q.xa + 30, min(q.xb - 30, x)), cy = q.y + OW / 2 + oWave(cx); if (oIn(mx, q.y) && !inBub(cx, cy, 25)) L.push({ x: cx, y: cy, r: 38 }); } return nearest(L, x, y); }),
    (x, y) => oNear(x, y), (x, y) => { const L = []; oEach(x, y, (q, i, j) => L.push(...oNuc(q, i, j))); return nearest(L, x, y); }],
};
const oNuc = (q, i, j) => [{ x: q.nx - 3 + h(i, j, 14) * 2, y: q.ny - 1.5 + h(i, j, 15) * 3, r: 1.5 }, ...(h(i, j, 16) < 0.6 ? [{ x: q.nx + 3.4, y: q.ny + 1 - h(i, j, 17) * 2, r: 1.5 }] : [])];
const oEach = (x, y, f) => { for (let j = floor(y / OW) - 2; j <= floor(y / OW) + 2; j++) for (let i = floor(x / OL) - 2; i <= floor(x / OL) + 1; i++) { const q = oCell(i, j), mx = (q.xa + q.xb) / 2; if (oIn(mx, q.y) && !out(mx, q.y, 60) && !inBub(q.nx, q.ny, 12)) f(q, i, j); } };
const oNear = (x, y) => { const L = []; oEach(x, y, (q) => L.push({ x: q.nx, y: q.ny, r: 9 })); return nearest(L, x, y); };
function bubble(c, b, s) { const g = c.createRadialGradient(b.x, b.y, b.r * 0.5, b.x, b.y, b.r); g.addColorStop(0, "rgba(255,255,255,.96)"); g.addColorStop(0.55, "rgba(240,244,246,.95)"); g.addColorStop(0.72, "#59636a"); g.addColorStop(0.9, "#15191c"); g.addColorStop(1, "#3a4248"); c.fillStyle = g; dot(c, b.x, b.y, b.r); c.strokeStyle = "rgba(255,255,255,.8)"; c.lineWidth = max(1 / s, b.r * 0.02); c.beginPath(); c.arc(b.x, b.y, b.r * 0.94, 3.6, 4.6); c.stroke(); }

/* ===== 2. 잎 뒷면 ===== */
const LG = 62, lV = (i, j) => [(i + (h(i, j, 21) - 0.5) * 0.5 + (j & 1) * 0.5) * LG, (j + (h(i, j, 22) - 0.5) * 0.4) * LG];
const VEINS = [[[-4000, 700], [-1200, 260], [1500, -260], [4000, -900], 95]]; for (let k = 0; k < 5; k++) { const x = -3000 + k * 1350, y = 700 - (x + 4000) * 0.2; VEINS.push([[x, y - 30], [x + 420, y - 900], [x + 1000, y - 2000], [x + 1700, y - 3600], 42], [[x + 300, y], [x + 900, y + 800], [x + 1500, y + 1700], [x + 2300, y + 3200], 42]); }
const bez = (p, t) => { const u = 1 - t; return [u * u * u * p[0][0] + 3 * u * u * t * p[1][0] + 3 * u * t * t * p[2][0] + t * t * t * p[3][0], u * u * u * p[0][1] + 3 * u * u * t * p[1][1] + 3 * u * t * t * p[2][1] + t * t * t * p[3][1]]; };
const VP = VEINS.flatMap((v) => Array.from({ length: 90 }, (_, k) => { const [x, y] = bez(v, k / 89); return { x, y, r: v[4] / 2 }; }));
const onVein = (x, y, m = 0) => VP.some((q) => hypot(q.x - x, q.y - y) < q.r + m + 22);
const SG = 165, stCache = new Map(), stoma = (i, j) => { const k = i * 1000 + j; if (!stCache.has(k)) { const x = (i + 0.2 + h(i, j, 23) * 0.6) * SG, y = (j + 0.2 + h(i, j, 24) * 0.6) * SG; stCache.set(k, h(i, j, 25) > 0.88 || onVein(x, y, 20) || out(x, y, 60) ? null : { x, y, r: 17, a: h(i, j, 26) * PI, o: 1.6 + h(i, j, 27) * 2.6 }); } return stCache.get(k); };
const plast = (q) => { const L = []; for (const s of [-1, 1]) for (let k = 0; k < 6; k++) { const a = -1.15 + k * 0.46 + (h(k, q.x, 28) - 0.5) * 0.14, u = sin(a) * 14.5, v = s * (cos(a) * 9.2 + 1); L.push({ x: q.x + u * cos(q.a) - v * sin(q.a), y: q.y + u * sin(q.a) + v * cos(q.a), r: 2.3 }); } return L; };
const HAIRS = Array.from({ length: 13 }, (_, k) => { const a = h(k, 5, 29) * TAU, x = (h(k, 1, 30) - 0.5) * 6400, y = (h(k, 2, 31) - 0.5) * 6400, L = 260 + h(k, 3, 32) * 160; return { x: x + cos(a) * L * 0.4, y: y + sin(a) * L * 0.4, r: 60, bx: x, by: y, a, L }; });
const leaf = {
  bg: "#e9f2d8", fz: [-0.1, 0.35, -0.4, 0.3, -0.5],
  tile(c, x0, y0, x1, y1, s) {
    c.fillStyle = "#c6de9e"; c.fillRect(-HALF, -HALF, HALF * 2, HALF * 2);
    if (s * LG > 5) {
      c.lineWidth = max(0.9 / s, 1.5); c.strokeStyle = s > 1 ? "#7ea353" : "#96b86b"; c.beginPath();
      const edge = (a, b, k) => { const dx = b[0] - a[0], dy = b[1] - a[1], l = hypot(dx, dy) || 1, n = s > 0.5 ? 14 : 5, ph = k > 0.5 ? 1 : -1; c.moveTo(a[0], a[1]); for (let q = 1; q <= n; q++) { const t = q / n, w = sin(t * PI * 4) * 7 * ph * sin(t * PI) ** 0.4; c.lineTo(a[0] + dx * t - (dy / l) * w, a[1] + dy * t + (dx / l) * w); } };
      grid(x0, y0, x1, y1, LG, LG * 1.6, (i, j) => { const a = lV(i, j), o = j & 1; edge(a, lV(i + 1, j), h(i, j, 33)); if (h(i, j, 34) < 0.93) edge(a, lV(i + o, j + 1), h(i, j, 35)); }); c.stroke();
      if (s > 1) { c.fillStyle = "rgba(120,165,80,.20)"; grid(x0, y0, x1, y1, 9, 5, (i, j) => { if (h(i, j, 36) < 0.4) dot(c, (i + h(i, j, 37)) * 9, (j + h(i, j, 38)) * 9, 0.5 + h(i, j, 39) * 1.1); }); }
    } else speck(c, x0, y0, x1, y1, s, "rgba(120,160,80,.25)", 70);
    for (const v of VEINS) { c.beginPath(); c.moveTo(...v[0]); c.bezierCurveTo(...v[1], ...v[2], ...v[3]); c.lineCap = "round"; c.strokeStyle = "#86ad58"; c.lineWidth = v[4] + 26; c.stroke(); c.strokeStyle = "#e4efbd"; c.lineWidth = v[4]; c.stroke(); if (s > 0.2) { c.setLineDash([60, 5]); for (const k of [0.62, 0.24]) { c.strokeStyle = "rgba(110,150,65,.65)"; c.lineWidth = v[4] * k + 2; c.stroke(); c.strokeStyle = "#dcebb0"; c.lineWidth = v[4] * k; c.stroke(); } c.setLineDash([]); } }
    grid(x0, y0, x1, y1, SG, 40, (i, j) => { const q = stoma(i, j); if (!q) return; if (s < 0.2) { c.fillStyle = "#5e8a3a"; dot(c, q.x, q.y, 13); return; }
      c.save(); c.translate(q.x, q.y); c.rotate(q.a); c.fillStyle = "#a8cf74"; ell(c, 0, 0, 19, 14); c.fill(); c.strokeStyle = "#4f7a2f"; c.lineWidth = max(1 / s, 1); c.stroke(); c.fillStyle = "#263a17"; c.beginPath(); c.moveTo(-10, 0); c.quadraticCurveTo(0, -q.o * 2, 10, 0); c.quadraticCurveTo(0, q.o * 2, -10, 0); c.fill(); c.strokeStyle = "#dff0b8"; c.lineWidth = 1.1; c.stroke(); c.beginPath(); c.moveTo(-19, 0); c.lineTo(-10, 0); c.moveTo(10, 0); c.lineTo(19, 0); c.strokeStyle = "#4f7a2f"; c.lineWidth = 0.8; c.stroke(); c.restore();
      if (s > 0.5) for (const p of plast(q)) { c.fillStyle = "#3f8f2a"; ell(c, p.x, p.y, 2.5, 2, q.a); c.fill(); if (s > 4) { c.strokeStyle = "#1f5a16"; c.lineWidth = 0.25; c.stroke(); c.fillStyle = "#256b1a"; for (let k = 0; k < 6; k++) dot(c, p.x + cos(k * 2.4) * 1.2, p.y + sin(k * 2.4) * 0.9, 0.3); } } });
    for (const q of HAIRS) { c.save(); c.translate(q.bx, q.by); c.rotate(q.a); c.fillStyle = "rgba(247,250,232,.95)"; c.strokeStyle = "#7d9660"; c.lineWidth = max(1 / s, 1.8); c.beginPath(); c.moveTo(0, -22); c.quadraticCurveTo(q.L * 0.5, -14, q.L, 0); c.quadraticCurveTo(q.L * 0.5, 14, 0, 22); c.arc(0, 0, 22, PI / 2, -PI / 2); c.closePath(); c.fill(); c.stroke(); c.beginPath(); for (const t of [0.28, 0.52, 0.74]) { c.moveTo(q.L * t, -19 * (1 - t) - 1); c.lineTo(q.L * t, 19 * (1 - t) + 1); } c.stroke(); c.restore(); }
  },
  near: [(x, y) => nearest(VP, x, y), (x, y) => nearest(HAIRS, x, y), (x, y) => collect(x, y, SG, 2, stoma), (x, y) => { const L = []; grid(x, y, x, y, SG, SG, (i, j) => { const q = stoma(i, j); if (q) L.push(...plast(q)); }); return nearest(L, x, y); }],
};

/* ===== 3. 나비 날개 ===== */
const EYE = { x: 1250, y: -950, r: 900 }, WV = [[[-4200, 3000], [-1500, 1800], [1500, 1500], [4200, 1700]], [[-4200, 3100], [-1700, 900], [500, 150], [4200, 200]], [[-4200, 3200], [-2400, 0], [-1400, -1700], [-300, -4200]], [[-4200, 3300], [-3300, 700], [-3100, -1500], [-2900, -4200]]];
const WP = WV.flatMap((v) => Array.from({ length: 120 }, (_, k) => { const [x, y] = bez(v, k / 119); return { x, y, r: 34 }; }));
const wCol = (x, y) => { const d = hypot(x - EYE.x, y - EYE.y); if (d < 200) return [205, 60, 88]; if (d < 480) return [218, 75, 42]; if (d < 640) return [230, 40, 12]; if (d < 900) return [46, 92, 60]; const e = x + y * 0.25 - 2750 + sin(y / 300) * 160; if (e > 0) return e > 700 ? [30, 25, 16] : hypot(((x + 9000) % 900) - 450, ((y + 9000) % 900) - 450) < 190 ? [44, 95, 85] : [28, 30, 14]; if (hypot((x + 1900) / 1.5, y + 2300) < 520) return [26, 35, 15]; return [24 + sin(x / 900) * 5, 88, 53 + sin(y / 700) * 4]; };
const WX = 58, WY = 96, wS = (i, j) => ({ x: (i + (j & 1) * 0.5 + (h(i, j, 41) - 0.5) * 0.14) * WX, y: (j + (h(i, j, 42) - 0.5) * 0.1) * WY, k: h(i, j, 43), a: (h(i, j, 44) - 0.5) * 0.1 });
const wing = {
  bg: "#eef1f2", fz: [0.2, -0.3, 0.45, -0.45, 0.25],
  tile(c, x0, y0, x1, y1, s) {
    c.save(); c.beginPath(); c.rect(-3800, -3800, 7600, 7600); c.clip(); c.fillStyle = "#8a4b1c"; c.fillRect(x0, y0, x1 - x0, y1 - y0);
    const J0 = floor((y0 - 190) / WY), J1 = floor((y1 + 30) / WY); // 지붕 기와처럼 아래 줄부터 덮는다
    for (let j = J1; j >= J0; j--) for (let i = floor((x0 - 60) / WX); i <= floor((x1 + 60) / WX); i++) {
      const q = wS(i, j), [H, S, B] = wCol(q.x, q.y + 80), l = B + (q.k - 0.5) * 9, col = `hsl(${H},${S}%,${l}%)`;
      if (s < 0.12) { c.fillStyle = col; c.fillRect(q.x - 31, q.y, 62, 130); continue; }
      c.save(); c.translate(q.x, q.y); c.rotate(q.a); c.beginPath(); c.moveTo(-7, 0); c.bezierCurveTo(-40, 20, -37, 90, -35, 138); c.lineTo(-28, 150); c.lineTo(-20, 141); c.lineTo(-10, 156); c.lineTo(0, 143); c.lineTo(10, 156); c.lineTo(20, 141); c.lineTo(28, 150); c.lineTo(35, 138); c.bezierCurveTo(37, 90, 40, 20, 7, 0); c.closePath(); c.fillStyle = col; c.fill(); c.strokeStyle = `hsla(${H},${S}%,${max(5, l - 24)}%,.85)`; c.lineWidth = max(0.8 / s, 1.1); c.stroke();
      if (s > 0.5) { c.clip(); if (s > 2) { c.strokeStyle = `hsla(${H},${S}%,${min(94, l + 16)}%,.8)`; c.lineWidth = 0.75; c.beginPath(); for (let x = -38; x < 39; x += 2.2) { c.moveTo(x, 0); c.lineTo(x, 158); } c.stroke(); if (s > 5) { c.strokeStyle = `hsla(${H},${S}%,${max(4, l - 14)}%,.55)`; c.lineWidth = 0.28; c.beginPath(); for (let y = 4; y < 156; y += 1.4) { c.moveTo(-38, y); c.lineTo(38, y + 0.4); } c.stroke(); } } else { c.strokeStyle = `hsla(${H},${S}%,${min(92, l + 14)}%,.45)`; c.lineWidth = 1.4; c.beginPath(); for (let x = -36; x < 38; x += 6) { c.moveTo(x, 0); c.lineTo(x, 158); } c.stroke(); } const g = c.createLinearGradient(0, 95, 0, 156); g.addColorStop(0, "rgba(0,0,0,0)"); g.addColorStop(1, "rgba(0,0,0,.28)"); c.fillStyle = g; c.fillRect(-42, 60, 84, 100); }
      c.restore();
    }
    for (const v of WV) { c.beginPath(); c.moveTo(...v[0]); c.bezierCurveTo(...v[1], ...v[2], ...v[3]); c.strokeStyle = "rgba(34,17,8,.55)"; c.lineWidth = 92; c.stroke(); c.strokeStyle = "#5c3516"; c.lineWidth = 66; c.stroke(); c.strokeStyle = "#a06a38"; c.lineWidth = 26; c.stroke(); } c.restore();
  },
  near: [(x, y) => EYE, (x, y) => nearest(WP, x, y), (x, y) => wScale(x, y), (x, y) => { const q = wScale(x, y); return q && { x: max(q.x - 24, min(q.x + 24, x)), y: max(q.y - 30, min(q.y + 30, y)), r: 5 }; }],
};
const wScale = (x, y) => collect(x, y, WX, 3, (i, j0) => { const j = floor(y / WY) + (((j0 % 4) + 4) % 4) - 2, q = wS(i, j); return WP.some((p) => hypot(p.x - q.x, p.y - q.y - 100) < 55) ? null : { x: q.x, y: q.y + 104, r: 32 }; });

/* ===== 4. 사람 혈액 도말 (김자 염색) ===== */
const BG = 8.7, WG = 105, PG = 30;
const bIn = (x, y) => Math.abs(y) < 2500 - max(0, x - 1200) ** 2 / 3000 + sin(x / 330) * 120 && x > -3500 && x < 3600;
const wbc = (i, j) => { if (h(i, j, 51) > 0.6) return null; const x = (i + 0.2 + h(i, j, 52) * 0.6) * WG, y = (j + 0.2 + h(i, j, 53) * 0.6) * WG, k = h(i, j, 54); return bIn(x, y) ? { x, y, t: k < 0.62 ? 0 : k < 0.94 ? 1 : 2, r: k < 0.62 ? 6.6 : k < 0.94 ? 4.9 : 7, a: h(i, j, 55) * TAU, k: i * 131 + j } : null; };
const plate = (i, j) => { if (h(i, j, 56) > 0.45) return null; const x = (i + h(i, j, 57)) * PG, y = (j + h(i, j, 58)) * PG; if (!bIn(x, y)) return null; const w = collect(x, y, WG, 1, wbc); return w && hypot(w.x - x, w.y - y) < w.r + 3 ? null : { x, y, r: 1.35 }; };
const rbc = (i, j) => { if (h(i, j, 59) < 0.2) return null; const u = (i + (h(i, j, 60) - 0.5) * 0.34 + (j & 1) * 0.5) * BG, v = (j + (h(i, j, 61) - 0.5) * 0.34) * BG, x = u + sin(v / 21) * 4 + sin(u / 47) * 3, y = v + sin(u / 26 + v / 90) * 5; return bIn(x, y) ? { x, y, r: 3.5 + h(i, j, 62) * 0.4 } : null; };
const blood = {
  bg: "#fbf8f4", fz: [-0.15, 0.4, -0.3, 0.45, -0.35],
  tile(c, x0, y0, x1, y1, s) {
    if (s < 0.5) { c.fillStyle = "#f0c3bb"; c.beginPath(); let f = 1; for (let x = -3500; x <= 3600; x += 60) { const y = 2500 - max(0, x - 1200) ** 2 / 3000 + sin(x / 330) * 120; if (y > 0) f ? (c.moveTo(x, -y), (f = 0)) : c.lineTo(x, -y); } for (let x = 3600; x >= -3500; x -= 60) { const y = 2500 - max(0, x - 1200) ** 2 / 3000 + sin(x / 330) * 120; if (y > 0) c.lineTo(x, y); } c.fill(); if (s > 0.15) { c.fillStyle = "rgba(205,110,105,.55)"; grid(x0, y0, x1, y1, 17, 5, (i, j) => { const x = (i + h(i, j, 63)) * 17, y = (j + h(i, j, 64)) * 17; if (bIn(x, y)) c.fillRect(x, y, 6, 6); }); } }
    else { const W = []; grid(x0, y0, x1, y1, WG, 12, (i, j) => { const w = wbc(i, j); if (w) W.push(w); });
      grid(x0, y0, x1, y1, BG, 13, (i, j) => { const q = rbc(i, j); if (!q || W.some((w) => hypot(w.x - q.x, w.y - q.y) < w.r + q.r * 0.9)) return; if (s < 1) { c.fillStyle = "#dd9691"; dot(c, q.x, q.y, q.r); return; } c.fillStyle = "#e08f8a"; ell(c, q.x, q.y, q.r, q.r * (0.9 + h(i, j, 65) * 0.1), h(i, j, 66) * PI); c.fill(); c.strokeStyle = "#c56f70"; c.lineWidth = 0.35; c.stroke(); c.fillStyle = "rgba(250,215,208,.55)"; dot(c, q.x, q.y, q.r * 0.52); c.fillStyle = "rgba(252,228,222,.65)"; dot(c, q.x, q.y, q.r * 0.33); }); }
    grid(x0, y0, x1, y1, WG, 12, (i, j) => { const w = wbc(i, j); if (w) white(c, w, s); });
    if (s > 0.5) grid(x0, y0, x1, y1, PG, 4, (i, j) => { const p = plate(i, j); if (!p) return; c.fillStyle = "#a678c4"; blob(c, p.x, p.y, p.r, i * 7 + j, 0.2, 7); c.fill(); if (s > 2) { c.fillStyle = "#6c3d95"; for (let k = 0; k < 6; k++) dot(c, p.x + (h(k, i, 67) - 0.5) * 1.5, p.y + (h(k, j, 68) - 0.5) * 1.5, 0.2); } });
  },
  near: [(x, y) => collect(x, y, BG, 3, rbc), (x, y) => collect(x, y, WG, 3, (i, j) => { const w = wbc(i, j); return w?.t === 0 ? w : null; }), (x, y) => collect(x, y, WG, 4, (i, j) => { const w = wbc(i, j); return w?.t === 1 ? w : null; }), (x, y) => collect(x, y, PG, 3, plate)],
};
function white(c, w, s) {
  if (s < 0.5) { c.fillStyle = "#6a3f9c"; dot(c, w.x, w.y, max(1 / s, 5)); return; }
  c.save(); c.translate(w.x, w.y); c.rotate(w.a); const nuc = "#6b3a99";
  if (w.t === 0) { c.fillStyle = "#f3d9e4"; blob(c, 0, 0, w.r, w.k, 0.05); c.fill(); c.strokeStyle = "#cfa4bd"; c.lineWidth = 0.25; c.stroke(); if (s > 2) { c.fillStyle = "rgba(190,110,160,.55)"; for (let k = 0; k < 60; k++) { const a = h(k, w.k, 69) * TAU, r = Math.sqrt(h(k, w.k, 70)) * w.r * 0.9; dot(c, cos(a) * r, sin(a) * r, 0.17); } } const n = 3 + floor(h(w.k, 1, 71) * 2), P = Array.from({ length: n }, (_, k) => { const a = -1.5 + (k * 3.4) / (n - 1); return [cos(a) * 3.1, sin(a) * 3.1]; }); c.strokeStyle = nuc; c.lineWidth = 0.7; c.beginPath(); P.forEach((p, k) => (k ? c.lineTo(...p) : c.moveTo(...p))); c.stroke(); P.forEach((p, k) => { c.fillStyle = nuc; blob(c, p[0], p[1], 1.85, w.k + k, 0.12, 9); c.fill(); if (s > 4) { c.fillStyle = "rgba(60,20,100,.45)"; for (let m = 0; m < 6; m++) dot(c, p[0] + (h(m, k, 72) - 0.5) * 2, p[1] + (h(m, k + 9, 73) - 0.5) * 2, 0.35); } }); }
  else if (w.t === 1) { c.fillStyle = "#b9cdf0"; blob(c, 0, 0, w.r, w.k, 0.04); c.fill(); c.strokeStyle = "#8ba6d6"; c.lineWidth = 0.25; c.stroke(); c.fillStyle = "#5a2f8c"; blob(c, 0.35, 0, w.r * 0.8, w.k + 3, 0.05); c.fill(); if (s > 2) { c.fillStyle = "rgba(40,12,80,.4)"; for (let k = 0; k < 16; k++) { const a = h(k, w.k, 74) * TAU, r = h(k, w.k, 75) * 3; dot(c, 0.35 + cos(a) * r, sin(a) * r, 0.55); } } }
  else { c.fillStyle = "#c9cfe6"; blob(c, 0, 0, w.r, w.k, 0.08); c.fill(); c.strokeStyle = "#9aa3c6"; c.lineWidth = 0.25; c.stroke(); c.strokeStyle = "#7a4aa6"; c.lineWidth = 4.2; c.lineCap = "round"; c.beginPath(); c.arc(0.6, 0, 2.7, 0.9, 5.2); c.stroke(); }
  c.restore();
}

/* ===== 5. 연못 물 ===== */
const FIL = [[[-4200, -1800], [-1500, -2600], [900, -900], [4200, -1700]], [[-4200, -1500], [-900, -900], [700, -2700], [4200, -2400]], [[-2600, 4200], [-2000, 1800], [-3100, 300], [-2700, -4200]], [[-4200, 2500], [-1200, 1900], [1600, 3200], [4200, 2300]]];
const FP = FIL.map((v) => { const P = []; let d = 0, p = bez(v, 0); P.push([...p, 0]); for (let k = 1; k <= 700; k++) { const q = bez(v, k / 700); d += hypot(q[0] - p[0], q[1] - p[1]); P.push([...q, d]); p = q; } return P; });
const DIA = Array.from({ length: 90 }, (_, k) => ({ x: (h(k, 1, 81) - 0.5) * 7600, y: (h(k, 2, 82) - 0.5) * 7600, a: h(k, 3, 83) * PI, l: 22 + h(k, 4, 84) * 14 }));
const pond = {
  bg: "#eef4ea", fz: [0.15, -0.4, 0.3, -0.35, 0.4], move: true,
  tile(c, x0, y0, x1, y1, s) {
    speck(c, x0, y0, x1, y1, s, "rgba(130,120,80,.28)", 120); if (s > 1) speck(c, x0, y0, x1, y1, s, "rgba(120,130,90,.25)", 22);
    for (const q of DIA) { if (q.x < x0 - 50 || q.x > x1 + 50 || q.y < y0 - 50 || q.y > y1 + 50) continue; c.save(); c.translate(q.x, q.y); c.rotate(q.a); c.beginPath(); c.moveTo(-q.l, 0); c.quadraticCurveTo(0, -11, q.l, 0); c.quadraticCurveTo(0, 11, -q.l, 0); c.fillStyle = "#e6d9a0"; c.fill(); c.strokeStyle = "#8a7430"; c.lineWidth = max(0.8 / s, 0.8); c.stroke(); if (s > 1) { c.fillStyle = "rgba(170,125,35,.6)"; c.fillRect(-q.l * 0.6, -3.6, q.l * 1.2, 2.6); c.fillRect(-q.l * 0.6, 1, q.l * 1.2, 2.6); c.lineWidth = 0.35; c.beginPath(); for (let x = -q.l * 0.85; x < q.l * 0.85; x += 1.8) { const w = 5 * (1 - (x / q.l) ** 2); c.moveTo(x, -w); c.lineTo(x, w); } c.stroke(); } c.restore(); }
    FP.forEach((P) => { const seg = P.filter((p) => p[0] > x0 - 130 && p[0] < x1 + 130 && p[1] > y0 - 130 && p[1] < y1 + 130); if (!seg.length) return; const line = (w, col) => { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); seg.forEach((p, k) => (k ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.stroke(); }; line(44, "#7f9c58"); line(40, "#e2efc6");
      const at = (d) => { let a = 0, b = P.length - 1; while (b - a > 1) { const m = (a + b) >> 1; P[m][2] < d ? (a = m) : (b = m); } const A = P[a], B = P[b], t = (d - A[2]) / (B[2] - A[2] || 1), an = Math.atan2(B[1] - A[1], B[0] - A[0]); return [A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, an]; }, off = (d, v) => { const q = at(d); return [q[0] - sin(q[2]) * v, q[1] + cos(q[2]) * v]; };
      const d0 = seg[0][2], d1 = seg.at(-1)[2]; if (s < 0.2) { line(16, "rgba(80,140,40,.55)"); return; }
      for (let n = floor(d0 / 130); n <= d1 / 130; n++) { const a = n * 130; c.strokeStyle = "#7f9c58"; c.lineWidth = 2; c.beginPath(); c.moveTo(...off(a, -21)); c.lineTo(...off(a, 21)); c.stroke(); for (const ph of [0, PI]) { c.strokeStyle = "#4f9a2c"; c.lineWidth = 5; c.beginPath(); for (let k = 0; k <= 50; k++) { const q = off(a + 6 + k * 2.36, sin((k / 50) * TAU * 2.2 + ph) * 15); k ? c.lineTo(...q) : c.moveTo(...q); } c.stroke(); } if (s > 1) { c.fillStyle = "#dff2a8"; for (let k = 2; k < 50; k += 5) dot(c, ...off(a + 6 + k * 2.36, sin((k / 50) * TAU * 2.2) * 15), 1.3); } c.fillStyle = "rgba(150,170,130,.6)"; dot(c, ...off(a + 65, 0), 5); } });
  },
  near: [(x, y, t) => nearest(movers("volvox", t), x, y), (x, y, t) => nearest(movers("para", t), x, y), (x, y) => { let b = null, d = 1e9; for (const P of FP) for (const p of P) { const e = hypot(p[0] - x, p[1] - y); if (e < d) { d = e; b = { x: p[0], y: p[1], r: 20 }; } } return b; }, (x, y, t) => nearest(movers("eug", t), x, y)],
  live: [["volvox", 1], ["para", 1], ["eug", 1]],
};
/* ===== 6. 이끼 속 물 ===== */
const MOSS = [[-2300, -900, 0.5, 2900], [500, 1500, -0.35, 3100], [1900, -1900, 2.2, 2500], [-1500, 2600, -0.1, 2100]];
const mG = [34, 17], mCells = (m, u, v) => { const j = floor(v / mG[1]), i = floor(u / mG[0] - (j & 1) * 0.5); return [i, j]; };
const mW = (m, u) => 330 * Math.sqrt(max(0, sin(PI * min(1, max(0, u / m[3])) ** 0.75)));
const moss = {
  bg: "#f1f3e6", fz: [-0.2, 0.3, -0.45, 0.35, -0.3], move: true,
  tile(c, x0, y0, x1, y1, s) {
    speck(c, x0, y0, x1, y1, s, "rgba(120,95,60,.35)", 150); if (s > 1) speck(c, x0, y0, x1, y1, s, "rgba(120,105,80,.25)", 25);
    for (const m of MOSS) { c.save(); c.translate(m[0], m[1]); c.rotate(m[2]); c.beginPath(); for (let u = 0; u <= m[3]; u += 40) c.lineTo(u, -mW(m, u)); for (let u = m[3]; u >= 0; u -= 40) c.lineTo(u, mW(m, u)); c.closePath(); c.fillStyle = "#a9c96a"; c.fill(); c.strokeStyle = "#5f8436"; c.lineWidth = max(1 / s, 3); c.stroke(); c.clip();
      const cs = cos(-m[2]), sn = sin(-m[2]), C = [[x0, y0], [x1, y0], [x0, y1], [x1, y1]].map(([x, y]) => [(x - m[0]) * cs - (y - m[1]) * sn, (x - m[0]) * sn + (y - m[1]) * cs]), u0 = min(...C.map((p) => p[0])), u1 = max(...C.map((p) => p[0])), v0 = min(...C.map((p) => p[1])), v1 = max(...C.map((p) => p[1]));
      if (s > 0.2) for (let j = floor(max(-340, v0) / mG[1]) - 1; j <= min(340, v1) / mG[1]; j++) for (let i = floor(max(0, u0) / mG[0]) - 1; i <= min(m[3], u1) / mG[0]; i++) { const x = (i + (j & 1) * 0.5) * mG[0], y = j * mG[1]; c.beginPath(); c.moveTo(x - 5, y + 8.5); c.lineTo(x + 5, y); c.lineTo(x + 29, y); c.lineTo(x + 39, y + 8.5); c.lineTo(x + 29, y + 17); c.lineTo(x + 5, y + 17); c.closePath(); c.fillStyle = `hsl(${82 + h(i, j, 85) * 10},52%,${66 + h(i, j, 86) * 9}%)`; c.fill(); c.strokeStyle = "#6d9440"; c.lineWidth = max(0.6 / s, 1.3); c.stroke(); if (s > 0.5) { c.fillStyle = "#4d8f2c"; for (let k = 0; k < 14; k++) dot(c, x + 4 + h(i * 20 + k, j, 87) * 27, y + 3 + h(i * 20 + k, j, 88) * 11, 1.9); } }
      c.fillStyle = "rgba(110,130,50,.75)"; c.fillRect(0, -16, m[3] * 0.8, 32); c.restore(); }
  },
  near: [(x, y) => { const L = []; for (const m of MOSS) { const cs = cos(m[2]), sn = sin(m[2]), dx = x - m[0], dy = y - m[1], u = dx * cs + dy * sn, v = -dx * sn + dy * cs, uu = max(60, min(m[3] - 60, u)), w = mW(m, uu) - 20; let vv = max(-w, min(w, v)); if (Math.abs(vv) < 30) vv = vv < 0 ? -30 : 30; const j = floor(vv / mG[1]), i = floor(uu / mG[0] - (j & 1) * 0.5), cu = (i + (j & 1) * 0.5) * mG[0] + 17, cv = j * mG[1] + 8.5; L.push({ x: m[0] + cu * cs - cv * sn, y: m[1] + cu * sn + cv * cs, r: 12 }); } return nearest(L, x, y); }, (x, y, t) => nearest(movers("nema", t), x, y), (x, y, t) => nearest(movers("roti", t), x, y), (x, y, t) => nearest(movers("tardi", t), x, y)],
  live: [["nema", 1], ["roti", 1], ["tardi", 1]],
};
/* ===== 7. 요구르트 (메틸렌 블루) ===== */
const YG = 13, FG = 46, CL = Array.from({ length: 60 }, (_, k) => ({ x: (h(k, 1, 101) - 0.5) * 7000, y: (h(k, 2, 102) - 0.5) * 7000, r: 70 + h(k, 3, 103) * 170, k }));
const yB = (i, j) => { const k = h(i, j, 104); if (k > 0.5) return null; const x = (i + h(i, j, 105)) * YG, y = (j + h(i, j, 106)) * YG; if (out(x, y, 120)) return null; const a = h(i, j, 107) * PI; return k < 0.26 ? { t: 0, x, y, a, l: 2.6 + h(i, j, 108) * 3.4, r: 2 } : { t: 1, x, y, a, n: 4 + floor(h(i, j, 109) * 7), r: 2.4, k: i * 31 + j }; };
const yF = (i, j) => { if (h(i, j, 110) > 0.5) return null; const x = (i + h(i, j, 111)) * FG, y = (j + h(i, j, 112)) * FG; return out(x, y, 120) ? null : { x, y, r: 2.2 + h(i, j, 113) ** 2 * 5 }; };
const yog = {
  bg: "#eef5fb", fz: [0.05, 0.4, -0.35, 0.5, -0.25],
  tile(c, x0, y0, x1, y1, s) {
    c.fillStyle = "#e2edf7"; c.fillRect(-3900, -3900, 7800, 7800); if (s < 0.5) speck(c, x0, y0, x1, y1, s, "rgba(80,110,180,.22)", 40);
    for (const q of CL) { if (q.x + q.r * 1.3 < x0 || q.x - q.r * 1.3 > x1 || q.y + q.r * 1.3 < y0 || q.y - q.r * 1.3 > y1) continue; for (let k = 0; k < 5; k++) { c.fillStyle = `rgba(118,150,204,${0.2 + k * 0.03})`; blob(c, q.x + (h(k, q.k, 114) - 0.5) * q.r * 0.7, q.y + (h(k, q.k, 115) - 0.5) * q.r * 0.7, q.r * (0.9 - k * 0.12), q.k * 9 + k, 0.24, 15); c.fill(); } if (s > 0.5) { c.fillStyle = "rgba(90,120,185,.28)"; for (let k = 0; k < 260; k++) { const a = h(k, q.k, 116) * TAU, r = Math.sqrt(h(k, q.k, 117)) * q.r * 0.9; dot(c, q.x + cos(a) * r, q.y + sin(a) * r, 1.2 + h(k, 1, 118) * 2.5); } } }
    if (s > 0.2) grid(x0, y0, x1, y1, FG, 10, (i, j) => { const q = yF(i, j); if (!q) return; c.fillStyle = "rgba(255,254,240,.96)"; dot(c, q.x, q.y, q.r); if (s > 0.5) { c.strokeStyle = "#7d8da0"; c.lineWidth = max(0.5, 0.8 / s); c.stroke(); c.strokeStyle = "rgba(255,255,255,.9)"; c.lineWidth = 0.4; c.beginPath(); c.arc(q.x, q.y, q.r * 0.65, 3.4, 4.6); c.stroke(); } });
    if (s > 0.5) grid(x0, y0, x1, y1, YG, 12, (i, j) => { const q = yB(i, j); if (!q) return; c.save(); c.translate(q.x, q.y); c.rotate(q.a); if (q.t === 0) { c.lineCap = "round"; c.strokeStyle = "#2a3f97"; c.lineWidth = 0.85; c.beginPath(); c.moveTo(-q.l / 2, 0); c.lineTo(q.l / 2, 0); if (h(i, j, 119) < 0.45) { c.moveTo(q.l / 2 + 1, 0.1); c.lineTo(q.l * 1.4 + 1, 0.5); } c.stroke(); if (s > 4) { c.strokeStyle = "rgba(150,175,240,.6)"; c.lineWidth = 0.22; c.beginPath(); c.moveTo(-q.l / 2, -0.15); c.lineTo(q.l / 2, -0.15); c.stroke(); } } else { c.fillStyle = "#3d2f94"; for (let k = 0; k < q.n; k++) dot(c, (k - q.n / 2) * 0.86, sin(k * 0.7 + q.k) * 0.9, 0.45); } c.restore(); });
  },
  near: [(x, y) => nearest(CL, x, y), (x, y) => collect(x, y, FG, 2, yF), (x, y) => collect(x, y, YG, 2, (i, j) => { const q = yB(i, j); return q?.t === 0 ? q : null; }), (x, y) => collect(x, y, YG, 2, (i, j) => { const q = yB(i, j); return q?.t === 1 ? q : null; })],
};
export const SPEC = [onion, leaf, wing, blood, pond, moss, yog];

/* ===== 움직이는 생물 ===== */
const KIND = { volvox: [5, 230, 26, 201], para: [7, 105, 70, 202], eug: [34, 25, 24, 203], nema: [5, 60, 16, 204], roti: [6, 75, 20, 205], tardi: [4, 170, 11, 206] }; // 수, 판정 반지름, 속도 µm/s, 시드
export function movers(kind, t) {
  const [n, r, v, k] = KIND[kind], L = [];
  for (let i = 0; i < n; i++) { const A = 500 + h(i, k, 1) * 700, B = 400 + h(i, k, 2) * 700, w = v / ((A + B) / 2), p = h(i, k, 3) * TAU, cx = (h(i, k, 4) - 0.5) * 5000, cy = (h(i, k, 5) - 0.5) * 5000, f = (q) => [cx + cos(q * w + p) * A + cos(q * w * 2.3 + p * 2) * 90, cy + sin(q * w * 1.31 + p) * B + sin(q * w * 1.9) * 80], [x, y] = f(t), [x2, y2] = f(t + 0.3); L.push({ x, y, r, a: Math.atan2(y2 - y, x2 - x), i, k }); }
  return L;
}
/** 화면 좌표계가 µm로 맞춰진 상태에서 살아 있는 것들을 그린다 */
export function drawLive(c, sp, t, x, y, R, s) { for (const [kind] of sp.live || []) for (const q of movers(kind, t)) { if (hypot(q.x - x, q.y - y) > R + 700) continue; c.save(); c.translate(q.x, q.y); c.rotate(q.a); DRAW[kind](c, q, t, s); c.restore(); } }
const DRAW = {
  volvox(c, q, t, s) { const R = 200 + h(q.i, 1, 210) * 45; c.rotate(-q.a); c.fillStyle = "rgba(196,224,140,.55)"; dot(c, 0, 0, R); c.strokeStyle = "rgba(95,140,50,.8)"; c.lineWidth = max(1 / s, 2.5); c.stroke(); const N = s < 0.2 ? 90 : 420; for (let k = 0; k < N; k++) { const z = 1 - (2 * (k + 0.5)) / N, a = k * 2.39996 + t * 0.25, r = Math.sqrt(1 - z * z), px = cos(a) * r, pz = sin(a) * r; c.fillStyle = pz > 0 ? "#4d8a26" : "rgba(110,155,70,.4)"; dot(c, px * R, z * R, max(3.4, 0.5 / s)); } for (let k = 0; k < 6; k++) { const a = k * 1.05 + t * 0.12, d = R * (0.3 + 0.25 * h(k, q.i, 211)); c.fillStyle = "rgba(78,140,34,.88)"; dot(c, cos(a) * d, sin(a * 1.1) * d, R * (0.13 + 0.06 * h(k, 2, 212))); c.strokeStyle = "#3c6d1a"; c.lineWidth = max(0.7 / s, 1.5); c.stroke(); } },
  para(c, q, t, s) { const body = () => { c.beginPath(); c.moveTo(-108, 3); c.bezierCurveTo(-92, -40, -10, -42, 44, -34); c.bezierCurveTo(86, -28, 108, -14, 108, 0); c.bezierCurveTo(106, 22, 66, 22, 34, 16); c.bezierCurveTo(6, 12, -20, 40, -62, 33); c.bezierCurveTo(-92, 28, -106, 16, -108, 3); }; if (s > 0.2) { c.strokeStyle = "rgba(120,125,95,.65)"; c.lineWidth = max(0.6 / s, 0.6); c.beginPath(); for (let k = 0; k < 76; k++) { const a = (k / 76) * TAU, x = cos(a) * 106, y = sin(a) * (30 + (x < 0 ? 4 : -4)), w = sin(t * 9 + k * 0.6) * 5; c.moveTo(x * 0.98, y * 0.98); c.lineTo(x * 1.05 + w - 3, y * 1.05 + (y > 0 ? 9 : -9)); } c.stroke(); } body(); c.fillStyle = "#d9d8b9"; c.fill(); c.strokeStyle = "#85836a"; c.lineWidth = max(1 / s, 2); c.stroke(); if (s < 0.2) return; c.fillStyle = "rgba(150,140,85,.55)"; for (let k = 0; k < 11; k++) dot(c, -80 + h(k, q.i, 213) * 150, -20 + h(k, q.i, 214) * 34, 4 + h(k, 1, 215) * 5); c.fillStyle = "rgba(128,126,150,.6)"; ell(c, -6, -8, 24, 13, 0.2); c.fill(); c.fillStyle = "rgba(95,93,125,.8)"; dot(c, 14, 1, 4.5); c.strokeStyle = "rgba(110,100,70,.75)"; c.lineWidth = 3; c.beginPath(); c.moveTo(52, 17); c.quadraticCurveTo(22, 4, 4, 12); c.stroke(); for (const [x, p] of [[-68, 0], [64, 2]]) { const r = 6 + 5 * Math.abs(sin(t * 0.8 + p)); c.fillStyle = "rgba(250,252,244,.95)"; dot(c, x, -8, r); c.strokeStyle = "#99977c"; c.lineWidth = 1; c.stroke(); } },
  eug(c, q, t, s) { const w = sin(t * 2 + q.i) * 1.5; if (s > 0.5) { c.strokeStyle = "#7c8f5a"; c.lineWidth = max(0.6 / s, 0.5); c.beginPath(); c.moveTo(24, 0); for (let k = 1; k < 16; k++) c.lineTo(24 + k * 2, sin(k * 0.7 - t * 14) * k * 0.4); c.stroke(); } c.beginPath(); c.moveTo(-27, 0); c.bezierCurveTo(-15, -5 - w, 6, -8 + w, 22, -3); c.quadraticCurveTo(26, 0, 22, 3); c.bezierCurveTo(6, 8 - w, -15, 5 + w, -27, 0); c.fillStyle = "#8fc750"; c.fill(); c.strokeStyle = "#4d7d24"; c.lineWidth = max(0.7 / s, 0.6); c.stroke(); if (s < 0.5) return; c.fillStyle = "#3e8d23"; for (let k = 0; k < 9; k++) { ell(c, -15 + k * 3.7, (k % 3 - 1) * 2.6, 2.3, 1.3, k); c.fill(); } c.fillStyle = "rgba(225,235,205,.9)"; dot(c, -3, 0, 2.6); c.fillStyle = "#e3341f"; dot(c, 18, -1.5, 1.4); },
  nema(c, q, t, s) { const L = 620, at = (u) => sin(u * 7 - t * 2.4) * 48 * (1 - u * 0.2); for (const [w, col] of [[24, "#8e8a72"], [20, "#efead2"], [8, "rgba(165,140,90,.75)"]]) { c.strokeStyle = col; c.lineCap = "round"; for (let k = 0; k < 40; k++) { const u = k / 40, u2 = (k + 1.1) / 40; c.lineWidth = max(1 / s, w * (u < 0.12 ? 0.55 + u * 3.7 : u > 0.7 ? 1 - (u - 0.7) * 3 : 1)); c.beginPath(); c.moveTo(L / 2 - u * L, at(u)); c.lineTo(L / 2 - u2 * L, at(u2)); c.stroke(); } } },
  roti(c, q, t, s) { const e = 1 + sin(t * 1.3 + q.i) * 0.14; c.scale(e, 1 / e); c.beginPath(); c.moveTo(-150, -5); c.lineTo(-90, -16); c.bezierCurveTo(-50, -44, 40, -42, 74, -22); c.lineTo(112, -20); c.lineTo(112, 20); c.lineTo(74, 22); c.bezierCurveTo(40, 42, -50, 44, -90, 16); c.lineTo(-150, 5); c.closePath(); c.fillStyle = "#e6dcbf"; c.fill(); c.strokeStyle = "#8d8062"; c.lineWidth = max(1 / s, 2); c.stroke(); c.beginPath(); c.moveTo(-150, -4); c.lineTo(-168, -13); c.moveTo(-150, 4); c.lineTo(-168, 13); c.stroke(); for (const v of [-1, 1]) { c.fillStyle = "#f2ead2"; ell(c, 118, v * 17, 10, 17); c.fill(); c.stroke(); if (s > 0.2) { c.lineWidth = max(0.7 / s, 1.2); c.beginPath(); for (let k = 0; k < 11; k++) { const a = -1.4 + (k / 10) * 2.8, w = sin(t * 12 + k * 1.2) * 0.25; c.moveTo(118 + cos(a) * 10, v * 17 + sin(a) * 17); c.lineTo(118 + cos(a + w) * 24, v * 17 + sin(a + w) * 28); } c.stroke(); } } if (s < 0.2) return; c.fillStyle = "rgba(150,120,60,.6)"; ell(c, -10, 0, 48, 15); c.fill(); c.fillStyle = "#8a6a3a"; ell(c, 58, 0, 9 + sin(t * 9) * 2, 10); c.fill(); c.lineWidth = 1; c.beginPath(); for (const x of [-110, -128, 86]) { c.moveTo(x, -14); c.lineTo(x, 14); } c.stroke(); },
  tardi(c, q, t, s) { c.lineWidth = max(1 / s, 3); c.strokeStyle = "#8a7a5c"; for (const v of [-1, 1]) for (let k = 0; k < 4; k++) { const x = [98, 28, -46, -148][k], w = sin(t * 2.2 + k * 1.6 + (v > 0 ? PI : 0)) * 12; c.fillStyle = "#d9c8a0"; c.beginPath(); c.moveTo(x - 24, v * 60); c.lineTo(x + w - 13, v * 104); c.lineTo(x + w + 15, v * 104); c.lineTo(x + 24, v * 60); c.closePath(); c.fill(); c.stroke(); if (s > 0.2) { c.beginPath(); for (let m = -1; m < 3; m++) { c.moveTo(x + w + m * 8 - 4, v * 104); c.lineTo(x + w + m * 9 + 4, v * 119); } c.stroke(); } } c.beginPath(); c.moveTo(-196, 0); c.bezierCurveTo(-196, -68, -110, -82, -10, -80); c.bezierCurveTo(70, -80, 112, -62, 140, -46); c.bezierCurveTo(182, -40, 204, -20, 204, 0); c.bezierCurveTo(204, 20, 182, 40, 140, 46); c.bezierCurveTo(112, 62, 70, 80, -10, 80); c.bezierCurveTo(-110, 82, -196, 68, -196, 0); c.fillStyle = "#ead9b2"; c.fill(); c.stroke(); if (s < 0.2) return; c.fillStyle = "rgba(145,110,55,.42)"; ell(c, -30, 0, 104, 38); c.fill(); c.strokeStyle = "rgba(138,122,92,.5)"; for (const x of [106, 48, -16, -88]) { c.beginPath(); c.moveTo(x, -72); c.quadraticCurveTo(x + 14, 0, x, 72); c.stroke(); } c.fillStyle = "#2a231c"; dot(c, 158, -21, 6); dot(c, 158, 21, 6); c.strokeStyle = "#8a7a5c"; ell(c, 200, 0, 5, 11); c.stroke(); c.fillStyle = "rgba(120,95,60,.6)"; ell(c, 112, 0, 17, 14); c.fill(); },
};
