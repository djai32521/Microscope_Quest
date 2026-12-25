/* 마이크로 탐험대 — 배율·초점·이동으로 표본 속 구조를 찾아 촬영하는 관찰 게임.
 * 지도 앱처럼 배율마다 타일을 그려 캐시하므로 10배에서 1000배까지 좌표가 그대로 이어진다.
 * Gemini(선택): 내가 찍은 사진으로 관찰 노트 쓰기, 표본에 대해 묻기. 키 없이도 게임은 전부 된다. */
import { $, $$, DEMO, S, initCore, t, esc, applyI18n, setupChrome, toast, gemini, langName, tone, noise, store } from "./core.js";
import { SPEC, HALF, drawLive } from "./specimens.js";

initCore("microscope");
const MAG = [10, 40, 100, 400, 1000], FOV = [10000, 2500, 1000, 250, 100], RING = ["#111a1d", "#d8392f", "#f2b91d", "#4aa6d6", "#ffffff"], BLUR = [9, 13, 17, 22, 28];
const MIN = [[1, 2, 3, 4], [1, 2, 3, 4], [0, 1, 2, 4], [3, 3, 3, 4], [1, 2, 3, 3], [3, 1, 2, 2], [2, 3, 4, 4]]; // 대상별 최소 배율
const BEST = [[1, 2, 3, 4], [1, 2, 3, 4], [0, 1, 2, 4], [3, 4, 4, 4], [1, 2, 3, 3], [3, 2, 2, 2], [2, 3, 4, 4]]; // 알맞은 배율
const FILM = 12, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), TOUCH = matchMedia("(pointer:coarse)").matches || navigator.maxTouchPoints > 0;
document.body.classList.toggle("touch", TOUCH);
let D = store.get("dex", {}); // "표본-대상": {s:별, p:사진}
let bests = store.get("best", {}), chBest = store.get("chal", 0);
const st = (i, k) => D[i + "-" + k]?.s || 0, sum = (i) => [0, 1, 2, 3].reduce((a, k) => a + st(i, k), 0), full = (i) => [0, 1, 2, 3].every((k) => st(i, k)), total = () => SPEC.reduce((a, _, i) => a + sum(i), 0), open = (i) => i === 0 || full(i - 1);
const stars = (n) => "★".repeat(n) + "☆".repeat(3 - n), sp = (i) => t("sp")[i], tg = (i, k) => t("tg")[i][k];

/* ---------- 타일 렌더러 ---------- */
class View {
  constructor(cv) { this.cv = cv; this.c = cv.getContext("2d"); this.cache = new Map(); this.px = 0; }
  resize() { const w = Math.round(Math.min(760, this.cv.clientWidth * Math.min(devicePixelRatio, 2))); if (w && w !== this.px) { this.px = this.cv.width = this.cv.height = w; this.cache.clear(); } }
  tile(sp, L, i, j) { const s = this.px / FOV[L], T = 256, w = T / s, c = document.createElement("canvas"); c.width = c.height = T; const g = c.getContext("2d"); g.fillStyle = "#f8faf8"; g.fillRect(0, 0, T, T); g.setTransform(s, 0, 0, s, -i * T, -j * T); g.fillStyle = sp.bg; g.fillRect(-HALF, -HALF, HALF * 2, HALF * 2); g.save(); g.beginPath(); g.rect(-HALF, -HALF, HALF * 2, HALF * 2); g.clip(); sp.tile(g, i * w, j * w, (i + 1) * w, (j + 1) * w, s); g.restore(); g.strokeStyle = "rgba(60,90,95,.7)"; g.lineWidth = 1.5 / s; g.strokeRect(-HALF, -HALF, HALF * 2, HALF * 2); return c; }
  /** x,y: 중심(µm), s: 현재 배율(px/µm, 전환 중에는 중간값), L: 목표 단계 */
  draw(id, x, y, s, L, time, budget = 2) {
    const c = this.c, P = this.px, sp = SPEC[id]; if (!P) return true; c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = "#f8faf8"; c.fillRect(0, 0, P, P); let ready = true;
    for (const l of [L - 1, L]) { if (l < 0) continue; const w = (256 * FOV[l]) / P, hw = P / 2 / s; if (l < L && (hw * 2) / w > 12) continue;
      const a = Math.floor((x - hw) / w), b = Math.floor((x + hw) / w), d = Math.floor((y - hw) / w), e = Math.floor((y + hw) / w); if ((b - a) * (e - d) > 160) { ready = false; continue; }
      const list = []; for (let j = d; j <= e; j++) for (let i = a; i <= b; i++) list.push([Math.hypot((i + 0.5) * w - x, (j + 0.5) * w - y), i, j]); list.sort((p, q) => p[0] - q[0]);
      for (const [, i, j] of list) { const k = id + "|" + l + "|" + i + "|" + j; let q = this.cache.get(k); if (!q) { if (l < L || budget <= 0) { ready &&= l < L; continue; } budget--; q = this.tile(sp, l, i, j); this.cache.set(k, q); if (this.cache.size > 170) this.cache.delete(this.cache.keys().next().value); } const X = (i * w - x) * s + P / 2, Y = (j * w - y) * s + P / 2; c.drawImage(q, X, Y, w * s + 0.6, w * s + 0.6); } }
    if (sp.move) { c.setTransform(s, 0, 0, s, P / 2 - x * s, P / 2 - y * s); drawLive(c, sp, time, x, y, (P / 2 / s) * 1.05, s); } return ready;
  }
}
const V = new View($("#cv"));

/* ---------- 게임 상태 ---------- */
let G = null, paused = true;
function start(id, chal) {
  const old = chal ? G : null; G = { id, L: 0, x: 0, y: 0, vx: 0, vy: 0, s: 0, f: SPEC[id].fz[0], film: FILM, t: 0, clock: old?.clock || Math.random() * 100, shots: {}, hint: 0, trail: [], chal: chal || null, hold: 0, dir: [0, 0], used: 0 };
  document.body.classList.add("playing"); $("#menu").hidden = true; $("#game").hidden = false; $("#backBtn").hidden = false; $("#ov").hidden = true; V.resize(); G.s = V.px / FOV[0]; paused = false; $("#hintB").hidden = !!chal; drawUI(); miniBase(); scrollTo(0, 0); say(t("t0"), 3500);
}
const fz = () => SPEC[G.id].fz[G.L] + (G.L ? Math.sin(G.clock * 0.013 + G.L * 2) * 0.05 : 0), blurPx = () => Math.abs(G.f - fz()) * BLUR[G.L];
function setL(n) { n = clamp(n, 0, 4); if (!G || paused || n === G.L) return; const up = n > G.L; G.L = n; tone([[up ? 420 : 340, 0.04], [up ? 560 : 260, 0.06]], "square", 0.06); noise(0.06, 0.3, 700); drawTurret(); $("#cv").dataset.l = n; if (blurPx() > 3) say(t("tFocus"), 2600); }
let sayH = 0; function say(m, ms = 2600) { $("#msg").textContent = m; clearTimeout(sayH); sayH = setTimeout(() => ($("#msg").textContent = ""), ms); }

/** 가운데 원 안의 관찰 대상 판정 */
function judge() {
  const R = FOV[G.L] / 2, b = blurPx(), sharp = b < 2, out = []; let low = null, blurry = false;
  for (let k = 0; k < 4; k++) {
    const q = SPEC[G.id].near[k](G.x, G.y, G.clock); if (!q) continue; const d = Math.hypot(q.x - G.x, q.y - G.y); if (Math.abs(q.x) > HALF || Math.abs(q.y) > HALF) continue;
    if (G.L < MIN[G.id][k]) { if (d < R * 0.1 + q.r * 0.5 && G.L >= MIN[G.id][k] - 1 && !low) low = k; continue; }
    if (d > Math.max(R * 0.15, Math.min(q.r * 0.95, R * 0.75))) continue; if (b > 7) { blurry = true; continue; }
    out.push({ k, s: 1 + (sharp && d < Math.max(R * 0.15, q.r * 0.4) ? 1 : 0) + (G.L === BEST[G.id][k] ? 1 : 0), c: sharp && d < Math.max(R * 0.15, q.r * 0.4), m: G.L === BEST[G.id][k], d: d / R });
  }
  const want = G.chal?.k; out.sort((a, b) => (b.k === want) - (a.k === want) || !st(G.id, a.k) * -1 + !st(G.id, b.k) * 1 || b.m - a.m || a.d - b.d); return { hit: out[0], all: out, low, blurry };
}
function photo() { const c = document.createElement("canvas"), n = 240; c.width = c.height = n; const g = c.getContext("2d"), b = blurPx(); g.fillStyle = "#fff"; g.fillRect(0, 0, n, n); if (b > 0.6) g.filter = `blur(${(b * n) / V.cv.clientWidth}px)`; g.drawImage(V.cv, 0, 0, n, n); return c.toDataURL("image/jpeg", 0.72); }
function shoot() {
  if (!G || paused || G.lock) return; if (!G.chal && G.film <= 0) return; G.lock = true; setTimeout(() => G && (G.lock = false), 350); G.used++; if (!G.chal) G.film--;
  const f = $("#flash"); f.classList.remove("on"); void f.offsetWidth; f.classList.add("on"); noise(0.05, 0.5, 3000); setTimeout(() => noise(0.06, 0.35, 1600), 70);
  const r = judge(), h = r.hit;
  if (G.chal) return chalShot(r);
  if (!h) { say(r.blurry ? t("tBlur") : r.low != null ? t("tLow", { n: tg(G.id, r.low)[0] }) : G.id === 4 || G.id === 5 ? t("tNone") + " " + t("tMove") : t("tNone"), 3600); tone([[220, 0.1], [180, 0.14]], "square", 0.06); drawUI(); if (G.film <= 0) setTimeout(fail, 900); return; }
  const key = G.id + "-" + h.k, was = st(G.id, h.k), p = photo(); if (h.s > was) { D[key] = { s: h.s, p }; save(); } G.shots[h.k] = Math.max(G.shots[h.k] || 0, h.s); G.hintK = null; $("#arrow").hidden = true; drawUI();
  if (was && h.s <= was) { say(t("same", { n: tg(G.id, h.k)[0] })); if (G.film <= 0) setTimeout(() => (full(G.id) ? done() : fail()), 900); return; }
  tone([[523, 0.08], [659, 0.08], [880, 0.1], [1046, 0.2]], "triangle", 0.2); paused = true; const T = tg(G.id, h.k);
  card(`<div class="got"><img src="${p}" alt=""><div><h2>${t(was ? "better" : "got", { n: T[0] })}</h2><ul class="checks"><li class="y">${t("s1")}</li><li class="${h.c ? "y" : ""}">${t("s2")}</li><li class="${h.m ? "y" : ""}">${t("s3")} ×${MAG[BEST[G.id][h.k]]}</li></ul><p>${T[3]}</p><p><small>${t("size")}: ${T[2]}</small></p><div class="btns"><button class="go" id="okB">OK</button></div></div></div>`);
  const all = full(G.id) && (!was || G.film <= 0 || sum(G.id) === 12); $("#okB").onclick = () => { shut(); if (all || (full(G.id) && G.film <= 0)) done(); else if (G.film <= 0) fail(); else paused = false; }; $("#okB").focus();
}
function save() { try { store.set("dex", D); } catch { for (const k in D) if (D[k].p?.length > 9000) D[k].p = ""; try { store.set("dex", D); } catch {} } }
function done() {
  paused = true; const id = G.id, s = sum(id), tb = Math.max(0, Math.round((300 - G.t) * 2)), sc = s * 100 + G.film * 30 + tb, nb = sc > (bests[id] || 0); if (nb) { bests[id] = sc; store.set("best", bests); } const nx = id < 6 ? id + 1 : -1;
  tone([[523, 0.1], [659, 0.1], [784, 0.1], [1046, 0.3]], "triangle", 0.22);
  card(`<h2>${t("doneT", { n: sp(id).n })}</h2><div class="res">${[0, 1, 2, 3].map((k) => fig(id, k)).join("")}</div><div class="sum"><span>${t("kStar")} ${s}/12</span><span>${t("kFilm")} ${G.film}</span><span>${t("kTime")} ${clock(G.t)}</span><span><b>${t("score")} ${sc.toLocaleString()}</b>${nb ? " · " + t("newBest") : ` · ${t("best", { n: bests[id].toLocaleString() })}`}</span></div><div class="btns"><button class="go" id="nB">${nx < 0 ? t("cert") : t("next")}</button>${s < 12 && G.film > 0 ? `<button id="mB">${t("more")}</button>` : ""}<button id="rB">${t("again")}</button><button id="hB">${t("back")}</button></div>`);
  $("#nB").onclick = () => (nx < 0 ? cert() : start(nx)); if ($("#mB")) $("#mB").onclick = () => { shut(); paused = false; }; $("#rB").onclick = () => start(id); $("#hB").onclick = menu;
}
function fail() { paused = true; tone([[330, 0.15], [262, 0.15], [196, 0.3]], "triangle", 0.18); card(`<h2>${t("failT")}</h2><p>${t("failP")}</p><div class="res">${[0, 1, 2, 3].map((k) => fig(G.id, k)).join("")}</div><div class="btns"><button class="go" id="rB">${t("retry")}</button><button id="hB">${t("back")}</button></div>`); $("#rB").onclick = () => start(G.id); $("#hB").onclick = menu; }
const fig = (i, k) => `<figure>${D[i + "-" + k]?.p ? `<img src="${D[i + "-" + k].p}" alt="">` : `<span class="no"></span>`}${st(i, k) ? tg(i, k)[0] : t("unknown")}<span class="st">${stars(st(i, k))}</span></figure>`, clock = (s) => Math.floor(s / 60) + ":" + String(Math.floor(s % 60)).padStart(2, "0");
function hint() {
  if (!G || paused || G.chal || G.film < 2) return; const k = [0, 1, 2, 3].find((k) => !st(G.id, k)) ?? [0, 1, 2, 3].find((k) => st(G.id, k) < 3); if (k === undefined) return; G.film--; G.hintK = k; const m = MAG[BEST[G.id][k]]; say(`${tg(G.id, k)[0]} · ${t("hintOn")} · ×${m}`, 5000); drawUI();
}

/* ---------- 번개 관찰 ---------- */
function chalPick(prev) { const ids = SPEC.map((_, i) => i).filter(full), L = []; for (const i of ids) for (let k = 0; k < 4; k++) if (!prev || prev.i !== i || prev.k !== k) L.push([i, k]); return L[Math.floor(Math.random() * L.length)]; }
function chalStart() { const [i, k] = chalPick(); start(i, { i, k, left: 120, n: 0 }); }
function chalShot(r) { const h = r.all.find((q) => q.k === G.chal.k), C = G.chal; if (h) { C.n++; C.left += 10; tone([[659, 0.07], [988, 0.14]]); toast("+10s"); const [i, k] = chalPick(C); if (i === G.id) { C.k = k; drawUI(); } else start(i, { ...C, i, k }); } else { C.left -= 5; toast("−5s"); tone([[200, 0.12]], "square", 0.07); say(r.blurry ? t("tBlur") : r.low === C.k ? t("tMag") : t("tNone")); drawUI(); } }
function chalEnd() { paused = true; const n = G.chal.n, nb = n > chBest; if (nb) { chBest = n; store.set("chal", n); } card(`<h2>${t("chEnd")}</h2><p>${t("chN", { n })}${nb ? " · " + t("newBest") : " · " + t("chalBest", { n: chBest })}</p><div class="btns"><button class="go" id="rB">${t("again")}</button><button id="hB">${t("back")}</button></div>`); $("#rB").onclick = chalStart; $("#hB").onclick = menu; }

/* ---------- 화면 ---------- */
function card(html, wide) { $("#card").className = "card" + (wide ? " wide" : ""); $("#card").innerHTML = html; $("#ov").hidden = false; $("#ov").scrollTop = 0; }
const shut = () => ($("#ov").hidden = true);
function drawTurret() { $("#turret").innerHTML = MAG.map((m, i) => `<button data-l="${i}" class="${G?.L === i ? "on" : ""}" style="--c:${RING[i]}">×${m}<small>${FOV[i] >= 1000 ? FOV[i] / 1000 + " mm" : FOV[i] + " µm"}</small></button>`).join(""); }
function drawUI() {
  if (!G) return; const C = G.chal; $("#title").textContent = C ? t("chal") : sp(G.id).n; $("#film").textContent = C ? `${Math.ceil(C.left)}s · ${C.n}` : `${t("film")} ${G.film}`;
  $("#missions").innerHTML = (C ? [C.k] : [0, 1, 2, 3]).map((k) => { const T = tg(G.id, k), d = D[G.id + "-" + k]; return `<button class="ms ${!C && d ? "on" : ""}" data-k="${k}"><span class="ph">${!C && d?.p ? `<img src="${d.p}" alt="">` : C ? "!" : k + 1}</span><span><b>${C ? t("chT") + ": " : ""}${T[0]}</b>${C ? "" : `<i>${stars(st(G.id, k))}</i>`}<small>${T[1]}</small></span></button>`; }).join(""); drawTurret(); $("#hintB").disabled = G.film < 2;
}
$("#missions").onclick = (e) => { const b = e.target.closest("[data-k]"); if (b) { const T = tg(G.id, +b.dataset.k); say(`${T[0]}: ${T[1]} (${T[2]})`, 6000); } };
let mini = null; function thumb(id, n) { const c = document.createElement("canvas"); c.width = c.height = n; const g = c.getContext("2d"), s = n / (HALF * 2); g.setTransform(s, 0, 0, s, n / 2, n / 2); g.fillStyle = SPEC[id].bg; g.fillRect(-HALF, -HALF, HALF * 2, HALF * 2); SPEC[id].tile(g, -HALF, -HALF, HALF, HALF, Math.max(s, 0.03)); return c; }
const thumbs = {}; function miniBase() { mini = thumbs[G.id] ||= thumb(G.id, 180); }
function drawMap() { const g = $("#map").getContext("2d"), s = 180 / (HALF * 2), X = 90 + G.x * s, Y = 90 + G.y * s, r = Math.max(4, (FOV[G.L] / 2) * s); g.drawImage(mini, 0, 0); g.strokeStyle = "rgba(32,52,58,.45)"; g.lineWidth = 2; g.beginPath(); G.trail.forEach((p, i) => (i ? g.lineTo(90 + p[0] * s, 90 + p[1] * s) : g.moveTo(90 + p[0] * s, 90 + p[1] * s))); g.stroke(); g.strokeStyle = "#d8392f"; g.lineWidth = 4; g.beginPath(); g.arc(X, Y, r, 0, 7); g.stroke(); }
function menu() {
  paused = true; G = null; document.body.classList.remove("playing"); $("#menu").hidden = false; $("#game").hidden = true; $("#backBtn").hidden = true; shut(); $("#title").textContent = t("appName"); $("#msg").textContent = "";
  const cur = SPEC.findIndex((_, i) => !full(i)), nd = SPEC.filter((_, i) => full(i)).length; $("#goBtn").textContent = `${sp(cur < 0 ? 0 : cur).n} ▶`; $("#goBtn").onclick = () => start(cur < 0 ? 0 : cur); $("#chalBtn").disabled = nd < 2; $("#chalBtn").textContent = nd < 2 ? t("chalLock") : t("chal"); $("#certBtn").hidden = nd < 7; $("#tot").textContent = t("totalS", { s: total() }) + (chBest ? ` · ${t("chal")} ${t("chalBest", { n: chBest })}` : "");
  $("#slides").innerHTML = SPEC.map((_, i) => `<button class="slide" data-i="${i}" ${open(i) ? "" : "disabled"}><span class="lab"><b>${i + 1}. ${sp(i).n}</b><small>${sp(i).st}</small><small>${open(i) ? sp(i).d : t("locked")}</small><span class="st">${open(i) ? `★ ${sum(i)}/12` : ""}</span></span></button>`).join(""); $$(".slide").forEach((b, i) => { const c = (thumbs[i] ||= thumb(i, 180)), n = document.createElement("canvas"); n.width = n.height = 144; n.getContext("2d").drawImage(c, 0, 0, 144, 144); b.append(n); });
}
$("#slides").onclick = (e) => { const b = e.target.closest("[data-i]"); if (b && !b.disabled) start(+b.dataset.i); };
$("#backBtn").onclick = menu; $("#chalBtn").onclick = () => { card(`<h2>${t("chal")}</h2><p>${t("chHelp")}</p><div class="btns"><button class="go" id="gB">${t("chal")} ▶</button><button id="xB">${t("close")}</button></div>`); $("#gB").onclick = chalStart; $("#xB").onclick = shut; };
function cert() { card(`<h2>${t("certT")}</h2><p>${t("certP")}</p><div class="res" style="grid-template-columns:repeat(7,1fr)">${SPEC.map((_, i) => { const k = [3, 2, 0, 1, 1, 3, 3][i]; return fig(i, k); }).join("")}</div><div class="sum"><b>${t("totalS", { s: total() })}</b><b>${t("score")} ${Object.values(bests).reduce((a, b) => a + b, 0).toLocaleString()}</b></div><div class="btns"><button class="go" id="hB">${t("back")}</button><button id="zB">${t("restart")}</button></div>`, true); $("#hB").onclick = menu; $("#zB").onclick = () => { card(`<h2>${t("restart")}</h2><p>${t("restartQ")}</p><div class="btns"><button class="go" id="yB">${t("yes")}</button><button id="xB">${t("close")}</button></div>`); $("#yB").onclick = () => { D = {}; save(); menu(); }; $("#xB").onclick = shut; }; }
$("#certBtn").onclick = cert;
function dex() { card(`<div class="dexh"><h2>${t("dex")}</h2><button id="xB">${t("close")}</button></div><div class="dg">${SPEC.map((_, i) => `<h3>${sp(i).n}</h3>` + [0, 1, 2, 3].map((k) => { const d = D[i + "-" + k]; return `<button data-e="${i}-${k}" ${d ? "" : "disabled"}>${d?.p ? `<img src="${d.p}" alt="">` : `<span class="no">?</span>`}${d ? tg(i, k)[0] : t("unknown")}<span class="st">${d ? stars(d.s) : ""}</span></button>`; }).join("")).join("")}</div>`, true); $("#xB").onclick = shut; $$("[data-e]").forEach((b) => (b.onclick = () => entry(...b.dataset.e.split("-").map(Number)))); }
$("#dexBtn").onclick = dex;
function entry(i, k) {
  const T = tg(i, k), d = D[i + "-" + k]; card(`<div class="got"><img src="${d.p}" alt=""><div><h2>${T[0]}</h2><p>${T[3]}</p><p><small>${sp(i).n} · ${sp(i).st}<br>${t("size")}: ${T[2]} · ×${MAG[BEST[i][k]]}${BEST[i][k] === 4 ? `<br>${t("oil")}` : ""}</small></p></div></div><div id="aiO"></div><div class="btns"><button class="go" id="nB">${t("aiNote")}</button></div><div class="askr"><input id="qI" maxlength="120" placeholder="${t("askPh")}"><button id="qB">${t("ask")}</button></div><div class="row"><button id="xB">${t("dex")}</button></div>`);
  $("#xB").onclick = dex; $("#nB").onclick = () => ai(i, k); $("#qB").onclick = () => $("#qI").value.trim() && ai(i, k, $("#qI").value.trim()); $("#qI").onkeydown = (e) => e.key === "Enter" && $("#qB").click();
}
let aiBusy = false;
async function ai(i, k, q) {
  const o = $("#aiO"), put = (h) => (o.innerHTML = `<div class="ai">${h}</div>`); if (aiBusy) return; if (DEMO && !S.key) return put(`${t("demoN")[i]}<small>${t("demoNote")}</small>`); if (!S.key) return toast(t("needKey")); aiBusy = true; put(t("aiBusy")); const E = window.I18N.en, T = E.tg[i][k], d = D[i + "-" + k];
  try {
    const parts = [{ text: `You help a curious student in a microscope game. The image is a computer-drawn (not real) specimen "${E.sp[i].n}" (${E.sp[i].st}), target "${T[0]}" (${T[2]}). Known fact: ${T[3]} ${q ? `Student's question: "${q}". Answer accurately in 2-4 short sentences; say so if unsure or if it is unrelated to biology.` : "Write a field note: observation = 1-2 sentences on what is visible in the image, question = one question the student could investigate."} Language: ${langName()}.` }]; if (d.p) parts.push({ inlineData: { mimeType: "image/jpeg", data: d.p.split(",")[1] } });
    if (q) { const r = await gemini(parts, null, { temperature: 0.4 }); put(`<b>${esc(q)}</b><br>${esc(r.trim())}<small>${t("aiWarn")}</small>`); } else { const r = await gemini(parts, { type: "OBJECT", properties: { observation: { type: "STRING" }, question: { type: "STRING" } }, required: ["observation", "question"] }, { temperature: 0.6 }); put(`${esc(r.observation)}<br><b>${esc(r.question)}</b><small>${t("aiWarn")}</small>`); }
  } catch (e) { put(esc(t("fail") + ": " + e.message)); } finally { aiBusy = false; }
}

/* ---------- 입력 ---------- */
$("#turret").onclick = (e) => { const b = e.target.closest("[data-l]"); if (b) setL(+b.dataset.l); };
{ const el = $(".eye"), P = new Map(); let pinch = 0, wh = 0;
  el.addEventListener("pointerdown", (e) => { if (!G) return; el.setPointerCapture(e.pointerId); P.set(e.pointerId, [e.clientX, e.clientY]); pinch = 0; G.vx = G.vy = 0; });
  el.addEventListener("pointermove", (e) => { const o = P.get(e.pointerId); if (!o || !G || paused) return; const dx = e.clientX - o[0], dy = e.clientY - o[1]; o[0] = e.clientX; o[1] = e.clientY;
    if (P.size === 2) { const [a, b] = [...P.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (!pinch) pinch = d; else if (d > pinch * 1.35) { setL(G.L + 1); pinch = d; } else if (d < pinch / 1.35) { setL(G.L - 1); pinch = d; } return; }
    const u = FOV[G.L] / V.cv.clientWidth; go(-dx * u, -dy * u); });
  for (const k of ["pointerup", "pointercancel"]) el.addEventListener(k, (e) => P.delete(e.pointerId)); el.addEventListener("contextmenu", (e) => e.preventDefault());
  el.addEventListener("wheel", (e) => { e.preventDefault(); if (!G || paused) return; if (e.shiftKey) { G.f = clamp(G.f + Math.sign(e.deltaY || e.deltaX) * 0.03, -1, 1); return; } const n = performance.now(); if (n - wh < 260) return; wh = n; setL(G.L + (e.deltaY < 0 ? 1 : -1)); }, { passive: false }); }
const go = (dx, dy) => { G.x = clamp(G.x + dx, -HALF, HALF); G.y = clamp(G.y + dy, -HALF, HALF); };
const holdB = (b, on, off) => { b.addEventListener("pointerdown", (e) => { e.preventDefault(); b.setPointerCapture(e.pointerId); b.classList.add("dn"); on(); }); for (const k of ["pointerup", "pointercancel", "lostpointercapture"]) b.addEventListener(k, () => { b.classList.remove("dn"); off(); }); b.addEventListener("contextmenu", (e) => e.preventDefault()); };
const I = { f: 0, pad: new Set(), key: new Set() };
holdB($("#fm"), () => (I.f = -1), () => (I.f = 0)); holdB($("#fp"), () => (I.f = 1), () => (I.f = 0));
$$("#pad button").forEach((b) => holdB(b, () => I.pad.add(b.dataset.d), () => I.pad.delete(b.dataset.d)));
$("#shoot").addEventListener("pointerdown", (e) => { e.preventDefault(); shoot(); }); $("#shoot").addEventListener("click", (e) => { if (e.detail === 0) shoot(); }); $("#shoot").addEventListener("contextmenu", (e) => e.preventDefault()); $("#hintB").onclick = hint;
{ const k = $("#knob"); let x = null; k.addEventListener("pointerdown", (e) => { k.setPointerCapture(e.pointerId); x = e.clientX; }); k.addEventListener("pointermove", (e) => { if (x === null || !G) return; G.f = clamp(G.f + (e.clientX - x) * 0.004, -1, 1); x = e.clientX; }); for (const q of ["pointerup", "pointercancel"]) k.addEventListener(q, () => (x = null)); k.addEventListener("wheel", (e) => { e.preventDefault(); if (G) G.f = clamp(G.f - Math.sign(e.deltaY) * 0.03, -1, 1); }, { passive: false }); }
const KEY = { ArrowUp: "0,-1", KeyW: "0,-1", ArrowDown: "0,1", KeyS: "0,1", ArrowLeft: "-1,0", KeyA: "-1,0", ArrowRight: "1,0", KeyD: "1,0" };
addEventListener("keydown", (e) => { if (!G || paused || e.target.closest?.("input,select,dialog") || e.ctrlKey || e.metaKey) return; if (KEY[e.code]) { I.key.add(KEY[e.code]); e.preventDefault(); } else if (e.code === "KeyQ") I.kf = -1; else if (e.code === "KeyE") I.kf = 1; else if (e.code === "Space") { e.preventDefault(); if (!e.repeat) shoot(); } else if (/^Digit[1-5]$/.test(e.code)) setL(+e.code[5] - 1); else if (e.key === "+" || e.key === "=") setL(G.L + 1); else if (e.key === "-") setL(G.L - 1); else if (e.code === "KeyH") hint(); });
addEventListener("keyup", (e) => { if (KEY[e.code]) I.key.delete(KEY[e.code]); if (e.code === "KeyQ" || e.code === "KeyE") I.kf = 0; if (e.code === "Space" && G && !paused) e.preventDefault(); });
addEventListener("blur", () => { I.key.clear(); I.pad.clear(); I.f = I.kf = 0; });

/* ---------- 진행 ---------- */
let last = performance.now(), ui = 0, filt = "";
function step(dt) {
  G.clock += dt; if (paused) return; G.t += dt; const F = FOV[G.L]; let mx = 0, my = 0; for (const d of new Set([...I.key, ...I.pad])) { const [a, b] = d.split(","); mx += +a; my += +b; } const k = 1 - Math.exp(-dt * 10); G.vx += (mx * F * 0.55 - G.vx) * k; G.vy += (my * F * 0.55 - G.vy) * k; if (Math.abs(G.vx) + Math.abs(G.vy) > F * 0.002) go(G.vx * dt, G.vy * dt);
  const f = I.f || I.kf || 0; if (f) G.f = clamp(G.f + f * dt * 0.38, -1, 1); const l = G.trail.at(-1); if (!l || Math.hypot(l[0] - G.x, l[1] - G.y) > 110) { G.trail.push([G.x, G.y]); if (G.trail.length > 400) G.trail.shift(); }
  if (G.chal) { G.chal.left -= dt; if (G.chal.left <= 0) chalEnd(); }
}
function render(dt) {
  const goal = V.px / FOV[G.L]; G.s = Math.abs(Math.log(goal / G.s)) < 0.01 ? goal : G.s * Math.exp(Math.log(goal / G.s) * Math.min(1, dt * 7)); V.draw(G.id, G.x, G.y, G.s, G.L, G.clock);
  const b = blurPx(), n = b < 0.5 ? "none" : `blur(${b.toFixed(1)}px)`; if (n !== filt) $("#cv").style.filter = filt = n; $("#knob").style.setProperty("--k", G.f * 160 + "px");
  ui += dt; if (ui > 0.1) { ui = 0; drawMap(); const w = V.cv.clientWidth, nice = [2000, 500, 200, 50, 20][G.L]; $("#bar").style.width = (nice / FOV[G.L]) * w + "px"; $("#barT").textContent = nice >= 1000 ? nice / 1000 + " mm" : nice + " µm"; if (G.chal) $("#film").textContent = `${Math.max(0, Math.ceil(G.chal.left))}s · ${G.chal.n}`; $("#ret").classList.toggle("good", !paused && b < 2 && !!judge().all.length);
    if (G.hintK != null) { const q = SPEC[G.id].near[G.hintK](G.x, G.y, G.clock), a = $("#arrow"); if (q) { const d = Math.hypot(q.x - G.x, q.y - G.y), R = FOV[G.L] / 2; a.hidden = d < R * 0.12; const an = Math.atan2(q.y - G.y, q.x - G.x), r = Math.min(0.36, Math.max(0.12, (d / R) * 0.46 - 0.06)) * $(".eye").clientWidth; a.style.transform = `translate(${Math.cos(an) * r}px,${Math.sin(an) * r}px) rotate(${an}rad)`; } } }
}
const hero = new View($("#heroCv")); hero.px = 420; let ht = 40;
function loop(n) { const dt = Math.min(0.1, (n - last) / 1000); last = n; if (G) { step(dt); if (G) render(dt); } else if (!document.hidden) { ht += dt; hero.draw(5, ...heroAt(ht), 0.62, 2, ht, 1); } requestAnimationFrame(loop); }
import { movers } from "./specimens.js"; const heroAt = (q) => { const m = movers("tardi", q)[1]; return [m.x, m.y]; };
new ResizeObserver(() => { V.resize(); if (G) G.s = V.px / FOV[G.L]; }).observe($("#cv"));
setupChrome({ onLang: () => { if (G) { drawUI(); if (!$("#ov").hidden) { const p = G; menu(); void p; } } else menu(); } }); if (TOUCH) $(".keys").dataset.i18n = "helpT"; applyI18n(); menu(); requestAnimationFrame(loop);
window.__mq = { V, SPEC, FOV, BEST, MIN, get G() { return G; }, judge, blurPx, fz, start, get D() { return D; }, set D(v) { D = v; save(); }, done, cert, menu, dex };
