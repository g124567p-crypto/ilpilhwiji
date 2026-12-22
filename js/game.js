'use strict';
// 규칙과 화면. UI(메뉴, 저장, 순위)는 ui.js
const cv = document.getElementById('game'), cx = cv.getContext('2d');
let W = 400, H = 720, S = 1, DPR = 1, sceneK = -1;
const base = document.createElement('canvas'), paint = document.createElement('canvas'), calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const pc = paint.getContext('2d'), dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

const BRUSH = [
  { id: 0, n: '호필', d: '고른 붓', ink: 520, regen: 1, dmg: 1, hp: 5, w: 12, need: 0 },
  { id: 1, n: '장봉', d: '먹 +45%, 체력 3', ink: 750, regen: 1.2, dmg: 1, hp: 3, w: 11, need: 150, lock: '누적 150참' },
  { id: 2, n: '철필', d: '힘 2배, 먹 -30%', ink: 365, regen: 1.05, dmg: 2, hp: 5, w: 14, need: 500, lock: '누적 500참' }
];
const DIFF = [{ n: '유람', d: '체력 +3', sp: .8, hp: 3, sc: .6 }, { n: '무사', d: '권장', sp: 1, hp: 0, sc: 1 }, { n: '검귀', d: '빠른 적, 점수 1.6배', sp: 1.25, hp: 0, sc: 1.6 }];
const UPS = [
  { id: 'width', n: '큰 붓', max: 3, d: '획이 넓어져 스치기만 해도 베인다' },
  { id: 'ink', n: '진한 먹', max: 4, d: '한 획의 길이 20% 증가' },
  { id: 'regen', n: '맑은 물', max: 3, d: '먹이 30% 빨리 찬다' },
  { id: 'dmg', n: '예리함', max: 3, d: '획의 힘 +1. 보스와 갑옷에 강하다' },
  { id: 'burn', n: '잔화', max: 3, d: '그은 획이 잠시 타올라 닿는 적을 태운다' },
  { id: 'petal', n: '낙화', max: 3, d: '한 획에 셋 이상 베면 꽃잎이 적을 쫓는다' },
  { id: 'bolt', n: '벽력', max: 3, d: '획의 첫 적에게서 번개가 다른 적에게 튄다' },
  { id: 'seal', n: '대봉인', max: 3, d: '봉인의 힘 +2. 봉인할 때마다 먹이 돌아온다' },
  { id: 'clone', n: '분신', max: 2, d: '그림자가 뒤따라 같은 획을 한 번 더 긋는다' },
  { id: 'shield', n: '호신부', max: 2, d: '막마다 공격을 한 번 막아 준다' },
  { id: 'drink', n: '흡묵', max: 3, d: '적을 벨 때 돌아오는 먹이 늘어난다' },
  { id: 'reflect', n: '되갚음', max: 2, d: '벤 탄환이 꽃잎이 되어 적을 쫓는다' },
  { id: 'frost', n: '서리', max: 2, d: '봉인과 획에 닿은 적이 느려진다' },
  { id: 'boom', n: '폭묵', max: 3, d: '벤 적이 터지며 주변을 함께 벤다' },
  { id: 'wave', n: '검기', max: 3, d: '획의 끝에서 초승달 검기가 날아간다' },
  { id: 'heart', n: '생기', max: 99, d: '체력 2 회복, 최대 체력 +1' }
];
const NEWS = { 1: ['까막새', '멈칫하면 곧장 날아듭니다'], 2: ['도깨비불', '탄환도 획으로 벨 수 있습니다'], 3: ['폭죽두꺼비', '베면 곧 터집니다. 적 곁에서 베세요'], 5: ['쌍먹', '베면 둘로 갈라집니다'], 10: ['돌장승', '빙 둘러 봉인하면 갑옷이 깨집니다'], 12: ['한 쌍의 탈', '각시와 양반, 한 획에 둘 다 베어야 합니다'] };
const BOSS = [['먹두꺼비 왕', 'king', 16, 44], ['못의 이무기', 'imugi', 46, 22], ['아홉 꼬리', 'fox', 46, 28], ['달 삼킨 범', 'tiger', 68, 40]];

const G = { mode: 'title', t: 0, foes: [], bul: [], pet: [], haz: [], parts: [], texts: [], trails: [], burns: [], clones: [], waves: [], spawns: [], doom: [], queue: [], U: {}, hero: { x: 200, y: 400, face: 1 }, stop: 0, shake: 0, flash: 0, ts: 1 };
const hero = G.hero, U = k => G.U[k] || 0;
let P = PAL[0], drawP = null, dash = null, titleSpot = { x: 0, y: 0 };

// ───── 화면 크기와 종이
function resize() {
  const w = innerWidth || 400, h = innerHeight || 720; DPR = Math.min(devicePixelRatio || 1, 2);
  S = Math.sqrt(w * h / 290000); const ow = W, oh = H; W = w / S; H = h / S;
  cv.width = w * DPR; cv.height = h * DPR;
  let keep; if (sceneK >= 0 && paint.width) { keep = document.createElement('canvas'); keep.width = paint.width; keep.height = paint.height; keep.getContext('2d').drawImage(paint, 0, 0); }
  base.width = paint.width = cv.width; base.height = paint.height = cv.height;
  scene(sceneK); if (keep) { pc.setTransform(1, 0, 0, 1, 0, 0); pc.drawImage(keep, 0, 0, paint.width, paint.height); pc.setTransform(S * DPR, 0, 0, S * DPR, 0, 0); }
  for (const o of [hero, ...G.foes, ...G.spawns]) { o.x *= W / ow; o.y *= H / oh; }
  drawP = null;
}
function scene(k) {
  sceneK = k; const b = base.getContext('2d'), q = S * DPR; b.setTransform(q, 0, 0, q, 0, 0); pc.setTransform(q, 0, 0, q, 0, 0);
  if (k < 0) titleSpot = drawTitle(b, W, H); else { P = PAL[k]; drawScene(b, W, H, k); }
  pc.save(); pc.setTransform(1, 0, 0, 1, 0, 0); pc.drawImage(base, 0, 0); pc.restore();
  document.documentElement.style.setProperty('--hud', k < 0 ? '#1c1a1e' : P.ink);
}
function glaze(a) { pc.save(); pc.setTransform(1, 0, 0, 1, 0, 0); pc.globalAlpha = a; pc.drawImage(base, 0, 0); pc.restore(); }

// ───── 판 진행
const inkMax = () => G.brush.ink * (1 + .2 * U('ink')), strokeW = () => G.brush.w + 6 * U('width'), power = () => G.brush.dmg + U('dmg');
function newRun(brush, diff) {
  Object.assign(G, { brush: BRUSH[brush], diff: DIFF[diff], di: diff, U: {}, score: 0, kills: 0, best: 0, streak: 0, maxhp: BRUSH[brush].hp + DIFF[diff].hp, rerolls: 2, time: 0, won: false });
  G.hp = G.maxhp; startStage(0);
}
function clearField() { for (const k of ['foes', 'bul', 'pet', 'haz', 'parts', 'texts', 'trails', 'burns', 'clones', 'waves', 'spawns', 'doom', 'queue']) G[k].length = 0; G.bossE = null; drawP = dash = null; }
function startStage(s) {
  G.stage = s; const ch = (s / 5 | 0) % 4, wi = s % 5; clearField(); G.fresh = false;
  if (sceneK !== ch || (wi === 0 && G.mode !== 'title')) scene(ch); else glaze(.3);
  G.mode = 'play'; G.ink = inkMax(); G.shield = U('shield'); G.end = 0; G.next = 1; G.tut = 0; G.inv = 1.2;
  hero.x = W / 2; hero.y = H * .62; hero.sc = Array.from({ length: 7 }, () => ({ x: hero.x, y: hero.y }));
  if (wi === 4) { const b = BOSS[ch]; G.queue = []; setTimeoutG(1.1, () => spawnBoss(ch)); UI.banner(b[0], '이 장의 주인'); Snd.gong(); }
  else {
    G.queue = buildWave(s);
    if (s === 0 && !UI.save.tut) { G.tut = 1; G.queue = []; tutorial(1); }
    if (wi === 0) { UI.banner(P.n, P.sub); Snd.gong(); } else if (NEWS[s]) UI.banner(NEWS[s][0], NEWS[s][1]); else UI.banner(`${wi + 1}막`, '');
  }
  Snd.music(wi === 4 ? 2 : 1, ch); UI.checkpoint(); UI.hud(true);
}
const timers = []; function setTimeoutG(t, f) { timers.push({ t, f, s: G.stage }); }
function tutorial(n) {
  G.tut = n;
  if (n === 1) { UI.tip('적을 가로질러 선을 긋고, 손을 떼세요'); for (let i = 0; i < 3; i++) spawnAt('blob', W * (.27 + .23 * i), H * .42, { still: 1 }); }
  if (n === 2) { UI.tip('이번엔 빙 둘러 그려 봉인하세요'); for (let i = 0; i < 4; i++) spawnAt('blob', W / 2 + [-18, 18, -15, 17][i], H * .38 + [-15, -12, 18, 19][i], { still: 1, sealOnly: 1 }); }
  if (n === 3) { UI.tip(''); UI.save.tut = 1; UI.persist(); G.tut = 0; G.queue = buildWave(0); G.next = .6; }
}
function buildWave(s) {
  const ch = (s / 5 | 0) % 4, wi = s % 5, loop = s / 20 | 0, q = [], n = Math.min(12, 4 + wi + ch * .8 + loop * 2 | 0);
  const fod = ['blob', 'blob']; if (s >= 1) fod.push('crow'); if (s >= 5) fod.push('split', 'crow');
  const sp = []; if (s >= 2) sp.push('wisp'); if (s >= 3) sp.push('toad'); if (s >= 10) sp.push('totem'); if (s >= 12) sp.push('mask', 'mask');
  const debut = { 1: 'crow', 2: 'wisp', 3: 'toad', 5: 'split', 10: 'totem', 12: 'mask' }[s];
  for (let i = 0; i < n; i++) {
    const f = fod[R() * fod.length | 0], m = Math.min(8, 3 + (ch + wi) / 2.2 + loop + R() * 1.6 | 0), sq = { f: ['line', 'arc', 'knot'][R() * 3 | 0], a: Array(f === 'split' ? Math.ceil(m * .6) : m).fill(f) };
    if (sp.length && R() < .35 + ch * .12) sq.a.push(sp[R() * sp.length | 0]);
    if (debut && i % 2 === 0) { if (debut === 'crow' || debut === 'split') sq.a = Array(3).fill(debut); else sq.a.push(debut); }
    q.push(sq);
  }
  return q;
}
function spawnSquad(sq) {
  let x, y, k = 0; do { x = rnd(55, W - 55); y = rnd(H * .17, H - 70); } while (Math.hypot(x - hero.x, y - hero.y) < 150 && k++ < 40);
  const a = R() * TAU, n = sq.a.length;
  sq.a.forEach((t, i) => {
    let ox, oy; const u = i - (n - 1) / 2;
    if (sq.f === 'line') { ox = Math.cos(a) * u * 34; oy = Math.sin(a) * u * 34; } else if (sq.f === 'arc') { const b = a + u * .5; ox = Math.cos(b) * 72; oy = Math.sin(b) * 72; } else { const b = i * 2.4; ox = Math.cos(b) * 17 * Math.sqrt(i + .3) * 1.4; oy = Math.sin(b) * 17 * Math.sqrt(i + .3) * 1.4; }
    if (t === 'mask') { const l = {}; for (const s of [-1, 1]) G.spawns.push({ t, x: clamp(x + ox + s * 46, 24, W - 24), y: clamp(y + oy + s * 14, H * .13, H - 30), d: .9, k: 0, o: { side: s, link: l } }); }
    else G.spawns.push({ t, x: clamp(x + ox, 24, W - 24), y: clamp(y + oy, H * .13, H - 30), d: .75 + i * .05, k: 0 });
  });
}
const spawnAt = (t, x, y, o) => G.spawns.push({ t, x, y, d: .7, k: 0, o });
const STAT = { blob: [13, 1, 34, 10], crow: [12, 1, 62, 15], wisp: [12, 1, 30, 20], toad: [16, 1, 26, 15], split: [16, 1, 28, 15], totem: [22, 2, 20, 60], mask: [16, 1, 40, 30] };
function mk(t, x, y, o = {}) {
  const st = STAT[t], loop = G.stage / 20 | 0;
  const e = { k: t, x, y, r: st[0], hp: st[1] + loop, v: st[2] * (1 + Math.min(G.stage, 40) * .022) * G.diff.sp * rnd(.88, 1.12), pt: st[3], t: R() * 9, seed: R() * 9, c: P.ink, dx: 1, a: 0, st: 0, tm: rnd(1, 2.4), hitT: 0, slow: 0, ...o };
  e.max = e.hp; if (t === 'totem') { e.armor = 3 + loop; }
  if (o.link) { o.link[o.side] = e; }
  G.foes.push(e); return e;
}

// ───── 획 그리기
function ptr(ev) { return { x: clamp(ev.clientX / S, 18, W - 18), y: clamp(ev.clientY / S, H * .11, H - 24) }; }
function beginDraw(p) { if (G.mode !== 'play' || dash || G.end || drawP || G.ink < 30) { if (G.mode === 'play' && G.ink < 30 && !dash) G.inkWarn = .4; return; } drawP = { pts: [{ x: hero.x, y: hero.y }], len: 0, full: false, loops: [], t: 0, lead: 1 }; extend(p); drawP.lead = 0; drawP.loops = []; drawP.from = drawP.pts.length - 1; Snd.draw(); }
function extend(p) {
  if (!drawP) return; let l = drawP.pts[drawP.pts.length - 1], d = dist(l, p);
  while (d >= 9 && !drawP.full) {
    if (drawP.len + 9 > G.ink) { drawP.full = true; Snd.tick(); break; }
    l = { x: l.x + (p.x - l.x) / d * 9, y: l.y + (p.y - l.y) / d * 9 }; drawP.pts.push(l); drawP.len += drawP.lead ? 4.5 : 9; d = dist(l, p); findLoop(drawP);
  }
}
const cross = (a, b, c, d) => { const r = (b.x - a.x) * (d.y - c.y) - (b.y - a.y) * (d.x - c.x); if (Math.abs(r) < 1e-9) return null; const t = ((c.x - a.x) * (d.y - c.y) - (c.y - a.y) * (d.x - c.x)) / r, u = ((c.x - a.x) * (b.y - a.y) - (c.y - a.y) * (b.x - a.x)) / r; return t >= 0 && t <= 1 && u >= 0 && u <= 1 ? { x: a.x + t * (b.x - a.x), y: a.y + t * (b.y - a.y) } : null; };
const area = q => { let s = 0; for (let i = 0; i < q.length; i++) { const a = q[i], b = q[(i + 1) % q.length]; s += a.x * b.y - b.x * a.y; } return Math.abs(s / 2); };
function findLoop(D) {
  const p = D.pts, n = p.length - 1; if (n - (D.from || 0) < 9) return;
  for (let i = D.from || 0; i < n - 8; i++) {
    const X = cross(p[i], p[i + 1], p[n - 1], p[n]) || (dist(p[i], p[n]) < 24 ? p[n] : null); if (!X) continue;
    const q = p.slice(i + 1, n + 1); q.push(X); if (area(q) > 1300) { D.loops.push({ q, at: n }); D.from = n; Snd.warn(); return; }
  }
}
const inside = (q, x, y) => { let c = false; for (let i = 0, j = q.length - 1; i < q.length; j = i++) if ((q[i].y > y) !== (q[j].y > y) && x < (q[j].x - q[i].x) * (y - q[i].y) / (q[j].y - q[i].y) + q[i].x) c = !c; return c; };
function endDraw() {
  if (!drawP) return; const D = drawP; drawP = null; if (D.pts.length < 3) return;
  // 손떨림을 부드럽게
  for (let k = 0; k < 2; k++) for (let i = 1; i < D.pts.length - 1; i++) { const a = D.pts[i - 1], b = D.pts[i], c = D.pts[i + 1]; b.x = (a.x + 2 * b.x + c.x) / 4; b.y = (a.y + 2 * b.y + c.y) / 4; }
  G.ink -= D.len; dash = { ...D, d: 0, i: 0, set: new Set(), li: 0, first: true, n: 0 }; G.strokes = (G.strokes || 0) + 1; Snd.slash(clamp(D.len / 500, 0, 1));
}
function segD(px, py, a, b) { const dx = b.x - a.x, dy = b.y - a.y, l = dx * dx + dy * dy, t = l ? clamp(((px - a.x) * dx + (py - a.y) * dy) / l, 0, 1) : 0; return Math.hypot(px - a.x - dx * t, py - a.y - dy * t); }
function sweep(a, b, w, dmg, set, main) {
  for (const e of [...G.foes]) {
    if (e.gone || e.doom) continue;
    if (e.segs) e.segs.forEach((s, i) => { const k = e.id * 100 + i; if (segD(s.x, s.y, a, b) < s.r + w) { if (!set.has(k)) { set.add(k); hurt(e, dmg * .5, {}); } } else set.delete(k); });
    if (segD(e.x, e.y - (e.z || 0), a, b) < e.r + w) { if (!set.has(e)) { set.add(e); if (main && main.first && !e.sealOnly) { main.first = false; if (U('bolt')) bolt(e); } hurt(e, dmg, { dash: main }); } } else set.delete(e);
  }
  for (let i = G.bul.length; i--;) { const q = G.bul[i]; if (segD(q.x, q.y, a, b) < q.r + w + 5) { G.bul.splice(i, 1); G.score += 2; spark(q.x, q.y, P.ac, 4); if (U('reflect') && R() < .5 * U('reflect')) petal(q.x, q.y); } }
}
function bolt(e) {
  let from = e; const used = new Set([e]);
  for (let i = 0; i <= U('bolt'); i++) { let b = null, bd = 190; for (const f of G.foes) if (!used.has(f) && !f.doom && !f.gone && !f.sealOnly) { const d = dist(f, from); if (d < bd) { bd = d; b = f; } } if (!b) break; used.add(b); const pts = []; for (let j = 0; j <= 6; j++) pts.push({ x: lerp(from.x, b.x, j / 6) + (j % 6 ? rnd(-11, 11) : 0), y: lerp(from.y, b.y, j / 6) + (j % 6 ? rnd(-11, 11) : 0) }); G.trails.push({ bolt: 1, pts, t: 0, d: .28 }); hurt(b, 1, {}); from = b; }
}
const petal = (x, y) => { if (G.pet.length < 40) { const a = R() * TAU; G.pet.push({ x, y, vx: Math.cos(a) * 170, vy: Math.sin(a) * 170, t: 0, a }); } };

// ───── 피해
function hurt(e, d, o) {
  if (e.gone || e.doom || e.down > 0 || (e.k === 'toad' && e.st) || (e.z || 0) > 26) return;
  if (e.sealOnly && !o.seal) { text(e.x, e.y - 24, '빙 둘러 그리기', 15); return; }
  if (U('frost')) e.slow = 1 + U('frost');
  if (e.armor) { e.hitT = .12; if (!o.seal) { e.armor = Math.max(0, e.armor - d); Snd.clang(); spark(e.x, e.y, '#fff6e4', 7); G.stop = Math.max(G.stop, .03); if (!e.armor) { text(e.x, e.y - 40, '갑옷 파괴', 19); G.shake = 5; } return; } e.armor = 0; text(e.x, e.y - 40, '갑옷 파괴', 19); }
  e.hp -= d; e.hitT = .13; if (e.boss) { spark(e.x + rnd(-20, 20), e.y + rnd(-20, 20), P.ac, 6); Snd.hit(); G.stop = Math.max(G.stop, .035); text(e.x + rnd(-24, 24), e.y - e.r - 14, String(Math.max(1, Math.round(d * 10))), 20); }
  if (e.hp > 0) return;
  if (e.k === 'toad') { e.st = 1; e.tm = .85; Snd.warn(); return; }
  if (e.k === 'mask') { const m = e.link[-e.side]; if (m && !m.gone && !m.doom && !(m.down > 0)) { e.down = 2.6; e.hp = 0; Snd.warn(); return; } if (m && m.down > 0) { m.down = 0; doom(m, o); } }
  doom(e, o);
}
function doom(e, o) { if (e.gone || e.doom) return; if (o.dash) { e.doom = 1; G.doom.push(e); } else burst(e, 0); }
function burst(e, n) {
  if (e.gone) return; e.gone = 1; const i = G.foes.indexOf(e); if (i >= 0) G.foes.splice(i, 1);
  if (e.fake) { spark(e.x, e.y, '#fff6e4', 14); fan(e, 5, .9, 120); return; }
  G.kills++; G.streak++; UI.save.kills++; const pts = Math.round(e.pt * (1 + n * .5) * mult() * G.diff.sc); G.score += pts;
  if (!e.mini || n) text(e.x, e.y - 18, '+' + pts, 15 + Math.min(n, 8)); Snd.kill(n);
  G.ink = Math.min(inkMax(), G.ink + 12 + 9 * U('drink'));
  const big = e.boss ? 3 : e.r > 14 ? 1.3 : 1;
  splat(e.x, e.y, e.c, 9 * big); pc.globalAlpha = .88; drawFlower(pc, sceneK, e.x, e.y, rnd(11, 16) * Math.min(big, 1.4), P); if (R() < .6) drawFlower(pc, sceneK, e.x + rnd(-22, 22), e.y + rnd(-22, 22), rnd(6, 9), P); pc.globalAlpha = 1;
  for (let j = 0; j < 3; j++) G.parts.push({ fl: 1, x: e.x, y: e.y, vx: rnd(-90, 90), vy: rnd(-130, 10), t: 0, d: rnd(.8, 1.5), r: rnd(4, 7), a: R() * 6, c: R() < .5 ? P.f1 : P.f2 });
  if (e.k === 'split' && !e.mini) for (const s of [-1, 1]) { const m = mk('blob', e.x + s * 16, e.y, { mini: 1, r: 9, pt: 6 }); m.v *= 1.45; m.kx = s * 190; m.grace = .3; }
  if (U('boom') && !e.boom) { const r = 34 + 13 * U('boom'); G.haz.push({ k: 'puff', x: e.x, y: e.y, r, t: 0, d: .25 }); for (const f of [...G.foes]) if (!f.gone && !f.doom && !f.grace && dist(f, e) < r + f.r) { f.boom = f.hp <= 1 && !f.boss && !f.armor; hurt(f, 1, {}); f.boom = 0; } }
  if (e.boss) bossDown(e);
}
const mult = () => 1 + Math.min(8, Math.floor(G.streak / 10)) * .5;
function wound() {
  if (G.inv > 0 || dash || G.end || G.god) return;
  if (G.shield > 0) { G.shield--; G.inv = 1; Snd.clang(); text(hero.x, hero.y - 40, '호신부', 20); ringPush(); return; }
  if (G.tut) { G.inv = 1; return; }
  G.hp--; G.streak = Math.floor(G.streak / 2 / 10) * 10; G.inv = 1.5; G.shake = 11; G.flash = .3; G.stop = .09; Snd.hurt(); splat(hero.x, hero.y, '#d3301f', 10); ringPush(); drawP = null; UI.hud(true); try { navigator.vibrate && navigator.vibrate(60); } catch (e) {}
  if (G.hp <= 0) { G.end = -1; G.endT = 1.5; Snd.lose(); Snd.music(0); }
}
function ringPush() { for (const e of G.foes) if (!e.boss) { const d = dist(e, hero) || 1; if (d < 130) { e.kx = (e.x - hero.x) / d * 330; e.ky = (e.y - hero.y) / d * 330; } } G.bul = G.bul.filter(b => dist(b, hero) > 90); }

// ───── 효과
function spark(x, y, c, n) { for (let i = 0; i < n && G.parts.length < 320; i++) { const a = R() * TAU, v = rnd(60, 280); G.parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: 0, d: rnd(.2, .5), r: rnd(1.4, 3.6), c }); } }
function splat(x, y, c, n) { spark(x, y, c, n); pc.fillStyle = c; for (let i = 0; i < 6; i++) { const a = R() * TAU, d = R() * R() * 34, r = rnd(1, 5) * (1 - d / 50); pc.globalAlpha = .4; pc.beginPath(); pc.ellipse(x + Math.cos(a) * d, y + Math.sin(a) * d, r * 1.5, r, a, 0, TAU); pc.fill(); } pc.globalAlpha = 1; }
function text(x, y, s, z = 18, c) { if (G.texts.length < 40) G.texts.push({ x: clamp(x, 30, W - 30), y, s, z, c, t: 0 }); }
function shoot(x, y, a, v, r = 6) { if (G.bul.length < 160) G.bul.push({ x, y, vx: Math.cos(a) * v * G.diff.sp, vy: Math.sin(a) * v * G.diff.sp, r, t: 0 }); }
function fan(e, n, spread, v) { const a = Math.atan2(hero.y - e.y, hero.x - e.x); for (let i = 0; i < n; i++) shoot(e.x, e.y, a + (n > 1 ? (i / (n - 1) - .5) * spread : 0), v); Snd.shot(); }
function radial(e, n, v, o = 0) { for (let i = 0; i < n; i++) shoot(e.x, e.y, o + i / n * TAU, v); Snd.shot(); }
const line = (x0, y0, a, len, w, fuse) => { const h = { k: 'line', x0, y0, x1: x0 + Math.cos(a) * len, y1: y0 + Math.sin(a) * len, w, fuse, t: 0, d: fuse + .22 }; G.haz.push(h); return h; };
const ring = (x, y, max, v = 190) => { G.haz.push({ k: 'ring', x, y, r: 26, max, v, t: 0, d: 9 }); G.shake = 9; Snd.boom(); };

// ───── 보스
let eid = 1;
function spawnBoss(ch) {
  const [n, k, hp, r] = BOSS[ch], loop = G.stage / 20 | 0, h = hp * (1 + loop * .9) * (G.di === 0 ? .8 : 1);
  const b = { k, boss: 1, id: eid++, x: W / 2, y: H * .24, r, hp: h, max: h, t: 0, seed: 1, c: P.ink, dx: 1, a: Math.PI / 2, st: 0, hitT: 0, slow: 0, pt: 500 + ch * 300, tm: 1.2, name: n };
  if (k === 'imugi') { b.x = -60; b.y = H * .3; b.a = 0; b.tr = []; b.segs = Array.from({ length: 13 }, (_, i) => ({ x: -60, y: b.y, r: 15 - i * .75 })); b.spd = 130; }
  b.ai = AI[k](b); G.bossE = b; G.foes.push(b); splat(b.x, b.y, b.c, 30); G.shake = 8; Snd.boom(); UI.hud(true);
}
const rage = b => b.hp < b.max * .5, adds = (t, n) => { if (G.foes.length + G.spawns.length < 7) spawnSquad({ f: 'arc', a: Array(n).fill(t) }); };
const AI = {
  *king(b) {
    for (;;) {
      for (let i = 0; i < (rage(b) ? 3 : 2); i++) {
        b.sq = .18; yield .5; const x0 = b.x, y0 = b.y, x1 = clamp(hero.x, 60, W - 60), y1 = clamp(hero.y, H * .2, H - 70); G.haz.push({ k: 'spot', x: x1, y: y1 + 20, r: 48, t: 0, d: .8 }); b.sq = -.12;
        for (let t = 0; t < 1; t += .025) { b.x = lerp(x0, x1, t); b.y = lerp(y0, y1, t); b.z = Math.sin(t * Math.PI) * 150; yield .019; } b.x = x1; b.y = y1; b.z = 0; b.sq = .25; ring(b.x, b.y + 16, rage(b) ? 185 : 145, 165); if (Math.hypot(hero.x - b.x, hero.y - b.y) < 52) wound(); yield .28; b.sq = 0; yield .75;
      }
      for (let i = 0; i < 2; i++) { b.sq = .12; yield .4; b.sq = 0; radial(b, rage(b) ? 12 : 9, 100, i * .3); yield .55; }
      adds('blob', 4); yield .9;
    }
  },
  *imugi(b) {
    const roam = function* (T) { for (let t = 0; t < T; t += .03) { if (!b.goal || dist(b, b.goal) < 50) b.goal = { x: rnd(50, W - 50), y: rnd(H * .2, H - 80) }; const w = Math.atan2(b.goal.y - b.y, b.goal.x - b.x); let d = ((w - b.a + Math.PI * 3) % TAU) - Math.PI; b.a += clamp(d, -.09, .09); b.vv = b.spd * (rage(b) ? 1.3 : 1); if (R() < .035) { const s = b.segs[R() * 13 | 0]; if (s.x > 0) fan(s, 1, 0, 115); } yield .03; } };
    yield* roam(2.6);
    for (;;) {
      for (let i = 0; i < (rage(b) ? 3 : 2); i++) { b.a = Math.atan2(hero.y - b.y, hero.x - b.x); b.vv = 0; b.st = 1; const L = 460; line(b.x, b.y, b.a, L, 22, .7).soft = 1; Snd.warn(); yield .7; b.vv = 640; yield L / 640; b.vv = 60; b.st = 0; G.shake = 6; yield .5; }
      yield* roam(2.4); for (const [i, s] of b.segs.entries()) if (i % 2 === 0) { fan(s, 1, 0, 130); yield .06; }
      if (rage(b)) adds('crow', 3); yield* roam(1.6);
    }
  },
  *fox(b) {
    const go = function* () { const x0 = b.x, y0 = b.y, x1 = rnd(70, W - 70), y1 = rnd(H * .2, H * .62); for (let t = 0; t < 1; t += .04) { const u = t * t * (3 - 2 * t); b.x = lerp(x0, x1, u); b.y = lerp(y0, y1, u); yield .025; } };
    for (;;) {
      for (let i = 0; i < 2; i++) { yield* go(); fan(b, rage(b) ? 9 : 7, 1.3, 135); yield .45; if (rage(b)) { fan(b, 6, 1.1, 165); yield .4; } }
      for (let i = 0; i < (rage(b) ? 22 : 15); i++) { shoot(b.x, b.y, i * .62, 110); shoot(b.x, b.y, i * .62 + Math.PI, 110); if (i % 4 === 0) Snd.shot(); yield .09; }
      yield .5; spark(b.x, b.y, '#fff6e4', 24); text(b.x, b.y - 60, '이마에 붉은 점이 진짜', 16);
      const c = [0, 1, 2, 3].map(i => ({ x: W * (.22 + .56 * (i % 2)), y: H * (i < 2 ? .26 : .6) })).sort(() => R() - .5), f = []; Object.assign(b, c[0]);
      for (let i = 1; i < 4; i++) { const q = { k: 'fox', fake: 1, x: c[i].x, y: c[i].y, r: 24, hp: 1, max: 1, t: R() * 5, c: P.ink, dx: 1, st: 0, hitT: 0, slow: 0, pt: 0, seed: 1, ai: null, v: 0 }; f.push(q); G.foes.push(q); }
      yield 1.2; for (let i = 0; i < 2; i++) { for (const q of [b, ...f]) if (!q.gone) fan(q, 3, .5, 125); yield 1.1; } for (const q of f) if (!q.gone) { q.gone = 1; G.foes.splice(G.foes.indexOf(q), 1); spark(q.x, q.y, '#fff6e4', 10); }
      adds('split', 2); yield .4;
    }
  },
  *tiger(b) {
    for (;;) {
      const w = rage(b) ? .5 : .68;
      for (let i = 0; i < (rage(b) ? 4 : 3); i++) { const a = Math.atan2(hero.y - b.y, hero.x - b.x), L = clamp(dist(b, hero) + 110, 220, 460); b.dx = Math.cos(a) < 0 ? -1 : 1; b.st = 1; line(b.x, b.y, a, L, 30, w).soft = 1; Snd.warn(); yield w; b.st = 2; const x0 = b.x, y0 = b.y; for (let t = 0; t <= 1; t += .09) { b.x = clamp(x0 + Math.cos(a) * L * t, 50, W - 50); b.y = clamp(y0 + Math.sin(a) * L * t, H * .24, H - 50); yield .025; } b.st = 0; G.shake = 6; yield .34; }
      yield .5;
      for (let i = 0; i < (rage(b) ? 3 : 2); i++) { const a = rnd(-.9, .9) + (R() < .5 ? Math.PI / 2 : 0); for (const o of [-1, 0, 1]) { const px = hero.x - Math.sin(a) * o * 58, py = hero.y + Math.cos(a) * o * 58; line(px - Math.cos(a) * 420, py - Math.sin(a) * 420, a, 840, 13, .85); } Snd.warn(); yield .85; Snd.slash(.7); G.shake = 7; yield .35; }
      b.st = 1; yield .5; ring(b.x, b.y, 330, 210); if (rage(b)) { yield .4; ring(b.x, b.y, 330, 210); } b.st = 0;
      for (let i = 0; i < (rage(b) ? 26 : 16); i++) { for (let j = 0; j < 3; j++) shoot(b.x, b.y, i * .21 + j * TAU / 3, 120); if (i % 4 === 0) Snd.shot(); yield .085; }
      adds(rage(b) ? 'crow' : 'blob', 4); yield 1;
    }
  }
};
function bossDown(b) {
  G.shake = 18; G.flash = .5; Snd.boom(); Snd.gong(); G.bul.length = G.haz.length = G.spawns.length = 0; for (const e of [...G.foes]) { e.k === 'toad' ? (e.st = 0) : 0; e.boom = 1; e.gone = 0; e.link = null; burst(e, 1); } G.foes.length = 0;
  for (let i = 0; i < 26; i++) { const a = R() * TAU, d = Math.sqrt(R()) * 120; pc.globalAlpha = .9; drawFlower(pc, sceneK, clamp(b.x + Math.cos(a) * d, 5, W), clamp(b.y + Math.sin(a) * d, 40, H), rnd(7, 19), P); } pc.globalAlpha = 1;
  G.bossE = null; UI.hud(true);
}

// ───── 갱신
function update(rt) {
  G.t += rt; if (G.stop > 0) { G.stop -= rt; return; }
  if (drawP) drawP.t += rt;
  const want = drawP ? (drawP.t < 3.5 ? .1 : .45) : dash ? .35 : G.end ? .5 : 1; G.ts += (want - G.ts) * Math.min(1, rt * 16); const dt = rt * G.ts;
  G.time += rt; G.shake *= Math.exp(-rt * 9); G.flash = Math.max(0, G.flash - rt); G.inv -= dt; G.inkWarn = Math.max(0, (G.inkWarn || 0) - rt);
  if (!drawP && !dash) G.ink = Math.min(inkMax(), G.ink + 175 * G.brush.regen * (1 + .3 * U('regen')) * dt);
  if (dash) stepDash(rt);
  for (let i = timers.length; i--;) { const q = timers[i]; if (q.s !== G.stage) { timers.splice(i, 1); continue; } if ((q.t -= dt) <= 0) { timers.splice(i, 1); q.f(); } }
  // 등장
  if (!G.tut && G.queue.length) { G.next -= dt; const n = G.foes.length + G.spawns.length; if (G.next <= 0 && (n < 3 + G.stage * .25 || G.next < -7) && n < 24) { spawnSquad(G.queue.shift()); G.next = 1.1; } }
  for (let i = G.spawns.length; i--;) { const s = G.spawns[i]; if ((s.k += dt) >= s.d) { G.spawns.splice(i, 1); mk(s.t, s.x, s.y, s.o); } }
  for (const e of [...G.foes]) if (!e.gone) stepFoe(e, dt);
  stepShots(dt); stepFx(rt, dt);
  // 끝났는가
  if (!G.end && !dash && !drawP && !G.doom.length) {
    if (G.tut && !G.foes.length && !G.spawns.length) tutorial(G.tut + 1);
    else if (!G.tut && !G.queue.length && !G.spawns.length && !G.foes.length && !G.bossE && !timers.length) { G.end = 1; G.endT = G.stage % 5 === 4 ? 1.7 : .8; G.bul.length = 0; if (G.stage % 5 === 4) Snd.win(); }
  }
  if (G.end && (G.endT -= rt) <= 0) { const v = G.end; G.end = 0; if (v < 0) UI.over(false); else UI.stageClear(); }
}
function stepDash(rt) {
  const D = dash, w = strokeW(); D.d += 1550 * rt; const to = Math.min(D.pts.length - 1, D.d / 9);
  let a = { x: hero.x, y: hero.y };
  while (D.i < to) { D.i = Math.min(D.i + 1, to); const j = Math.floor(D.i), p = D.pts[j], q = D.pts[Math.min(j + 1, D.pts.length - 1)], f = D.i - j, b = { x: lerp(p.x, q.x, f), y: lerp(p.y, q.y, f) }; if (Math.abs(b.x - a.x) > .5) hero.face = b.x > a.x ? 1 : -1; hero.ang = Math.atan2(b.y - a.y, Math.abs(b.x - a.x)); sweep(a, b, w, power(), D.set, D); a = b; }
  hero.x = a.x; hero.y = a.y;
  while (D.li < D.loops.length && D.i >= D.loops[D.li].at - 1) doSeal(D.loops[D.li++].q, D);
  if (D.i >= D.pts.length - 1) {
    dash = null; G.inv = Math.max(G.inv, .22);
    brushStroke(pc, D.pts, 11, P.ink, .19, 0, 1, D.len); G.trails.push({ pts: D.pts, t: 0, d: .5, w: w * 1.7 });
    if (U('burn')) G.burns.push({ pts: D.pts, t: 0, d: 1 + .6 * U('burn'), tick: 0 });
    if (U('clone')) G.clones.push({ pts: D.pts, w: .5, i: 0, set: new Set() }); if (U('clone') > 1) G.clones.push({ pts: D.pts, w: 1, i: 0, set: new Set() });
    if (U('wave')) { const n = D.pts.length, p = D.pts[n - 1], q = D.pts[Math.max(0, n - 5)], a = Math.atan2(p.y - q.y, p.x - q.x), c = U('wave'); for (let i = 0; i < c; i++) G.waves.push({ x: p.x, y: p.y, a: a + (i - (c - 1) / 2) * .4, t: 0, set: new Set() }); }
    const n = G.doom.length; if (n) { G.stop = Math.min(.05 + n * .01, .12); G.dn = 0; G.dt = 0; G.shake = Math.max(G.shake, Math.min(3 + n, 12)); G.best = Math.max(G.best, n); G.dc = { n, x: hero.x, y: hero.y }; if (n >= 3 && U('petal')) for (let i = 0; i < 2 + 2 * U('petal'); i++) petal(hero.x, hero.y); }
  }
}
function doSeal(q, D) {
  let n = 0; for (const e of [...G.foes]) { if (e.gone || e.doom) continue; let hit = inside(q, e.x, e.y); if (!hit && e.segs) hit = e.segs.some(s => inside(q, s.x, s.y)); if (hit) { n++; e.slow = Math.max(e.slow, U('frost') ? 3 : 0); hurt(e, power() + 1 + 2 * U('seal'), { seal: 1, dash: D }); } }
  for (let i = G.bul.length; i--;) if (inside(q, G.bul[i].x, G.bul[i].y)) G.bul.splice(i, 1);
  let x = 0, y = 0; for (const p of q) { x += p.x / q.length; y += p.y / q.length; } G.trails.push({ seal: 1, q, x, y, t: 0, d: .7, n }); if (n) { Snd.seal(); G.shake = Math.max(G.shake, 6); G.ink = Math.min(inkMax(), G.ink + 45 * U('seal')); }
}
function stepFoe(e, dt) {
  e.t += dt; e.hitT -= dt; if (e.grace) e.grace = Math.max(0, e.grace - dt); if (e.doom) return;
  if (e.down > 0) { if ((e.down -= dt) <= 0) { e.hp = e.max; spark(e.x, e.y, P.ac, 8); } return; }
  if (e.slow > 0) { e.slow -= dt; dt *= e.boss ? .85 : .45; }
  const dx = hero.x - e.x, dy = hero.y - e.y, d = Math.hypot(dx, dy) || 1; if (Math.abs(dx) > 6 && e.k !== 'tiger') e.dx = dx > 0 ? 1 : -1;
  if (e.kx || e.ky) { e.x += (e.kx || 0) * dt; e.y += (e.ky || 0) * dt; const k = Math.exp(-dt * 6); e.kx = (e.kx || 0) * k; e.ky = (e.ky || 0) * k; if (Math.abs(e.kx) + Math.abs(e.ky) < 5) e.kx = e.ky = 0; }
  if (e.boss) {
    e.tm -= dt; let g = 0; while (e.tm <= 0 && g++ < 20) e.tm += e.ai.next().value; if (e.gone) return;
    if (e.segs) { e.x += Math.cos(e.a) * (e.vv || 0) * dt; e.y += Math.sin(e.a) * (e.vv || 0) * dt; e.x = clamp(e.x, -70, W + 70); e.y = clamp(e.y, H * .1, H + 40); let p = e; for (const s of e.segs) { const l = Math.hypot(p.x - s.x, p.y - s.y) || 1, m = p === e ? 22 : 16; if (l > m) { s.x += (p.x - s.x) / l * (l - m); s.y += (p.y - s.y) / l * (l - m); } p = s; if (Math.hypot(hero.x - s.x, hero.y - s.y) < s.r + 5) wound(); } }
  } else if (e.still || e.fake) { } else {
    let v = e.v, a = Math.atan2(dy, dx);
    if (e.k === 'crow') {
      e.tm -= dt; if (e.st === 0) { a += Math.sin(e.t * 2 + e.seed) * .9; e.a = a; if (e.tm <= 0 && d < 260) { e.st = 1; e.tm = .55; e.a = Math.atan2(dy, dx); } } else if (e.st === 1) { v = -14; a = e.a; if (e.tm <= 0) { e.st = 2; e.tm = .55; } } else { v = 430 * G.diff.sp; a = e.a; if (e.tm <= 0) { e.st = 0; e.tm = rnd(1.4, 2.6); } }
    } else if (e.k === 'wisp') { v *= d < 150 ? -1 : d > 230 ? 1 : 0; e.x += Math.cos(e.t * 1.3 + e.seed) * 22 * dt; e.y += Math.sin(e.t * 1.7) * 14 * dt; e.tm -= dt; e.st = e.tm < .4 ? 1 : 0; if (e.tm <= 0) { e.tm = rnd(2.2, 3.2); fan(e, G.stage > 11 ? 3 : 1, .5, 125); } }
    else if (e.k === 'toad') { if (e.st) { v = 0; if ((e.tm -= dt) <= 0) return blast(e); } else v *= Math.max(0, Math.sin(e.t * 5)) * 2.4; }
    else if (e.k === 'mask') a += Math.sin(e.t * 1.6 + e.side) * .9;
    e.x += Math.cos(a) * v * dt; e.y += Math.sin(a) * v * dt;
    // 서로 조금 벌어지기
    for (const f of G.foes) if (f !== e && !f.boss && !f.still) { const ex = e.x - f.x, ey = e.y - f.y, q = ex * ex + ey * ey, m = (e.r + f.r) * .95; if (q < m * m && q > .01) { const l = Math.sqrt(q); e.x += ex / l * (m - l) * 3 * dt; e.y += ey / l * (m - l) * 3 * dt; } }
    e.x = clamp(e.x, 8, W - 8); e.y = clamp(e.y, H * .1, H - 12);
  }
  if ((e.z || 0) < 26 && d < e.r * .85 + 8 && !e.still) wound();
}
function blast(e) { G.haz.push({ k: 'puff', x: e.x, y: e.y, r: 80, t: 0, d: .35, big: 1 }); Snd.boom(); G.shake = 10; burst(e, 1); for (const f of [...G.foes]) if (!f.gone && !f.doom && dist(f, e) < 80 + f.r) hurt(f, 3, { seal: 1 }); if (dist(hero, e) < 74) wound(); }
function stepShots(dt) {
  for (let i = G.bul.length; i--;) { const b = G.bul[i]; b.t += dt; b.x += b.vx * dt; b.y += b.vy * dt; if (b.x < -20 || b.x > W + 20 || b.y < -20 || b.y > H + 20) { G.bul.splice(i, 1); continue; } if (Math.hypot(b.x - hero.x, b.y - hero.y) < b.r + 8 && G.inv <= 0 && !dash) { G.bul.splice(i, 1); wound(); if (i > G.bul.length) i = G.bul.length; } }
  for (let i = G.pet.length; i--;) { const p = G.pet[i]; p.t += dt; let t = null, bd = 420; for (const f of G.foes) if (!f.doom && !f.gone && !(f.down > 0) && !f.sealOnly && !(f.k === 'toad' && f.st)) { const d = dist(f, p); if (d < bd) { bd = d; t = f; } } if (t && p.t > .2) { const a = Math.atan2(t.y - p.y, t.x - p.x); p.vx += (Math.cos(a) * 330 - p.vx) * Math.min(1, dt * 7); p.vy += (Math.sin(a) * 330 - p.vy) * Math.min(1, dt * 7); if (bd < t.r + 8) { G.pet.splice(i, 1); hurt(t, 1, {}); spark(p.x, p.y, P.f1, 4); continue; } } p.x += p.vx * dt; p.y += p.vy * dt; if (p.t > 3) G.pet.splice(i, 1); }
  for (let i = G.waves.length; i--;) { const w = G.waves[i]; w.t += dt; const a = { x: w.x, y: w.y }; w.x += Math.cos(w.a) * 560 * dt; w.y += Math.sin(w.a) * 560 * dt; sweep(a, w, 17, 1, w.set); if (w.t > .55) G.waves.splice(i, 1); }
  for (let i = G.haz.length; i--;) { const h = G.haz[i]; h.t += dt; if (h.k === 'ring') { h.r += h.v * dt; if (Math.abs(dist(h, hero) - h.r) < 9) wound(); if (h.r > h.max) h.t = 99; } else if (h.k === 'line' && !h.soft && h.t > h.fuse && h.t < h.fuse + .14 && segD(hero.x, hero.y, { x: h.x0, y: h.y0 }, { x: h.x1, y: h.y1 }) < h.w + 5) wound(); if (h.t >= h.d) G.haz.splice(i, 1); }
  for (let i = G.burns.length; i--;) { const b = G.burns[i]; b.t += dt; if ((b.tick -= dt) <= 0) { b.tick = .45; for (const e of [...G.foes]) if (!e.gone && !e.doom && b.pts.some((p, j) => j % 2 === 0 && Math.hypot(p.x - e.x, p.y - e.y) < e.r + 12)) hurt(e, e.boss ? .4 : 1, {}); } if (b.t > b.d) G.burns.splice(i, 1); }
  for (let i = G.clones.length; i--;) { const c = G.clones[i]; if ((c.w -= dt) > 0) continue; const to = Math.min(c.pts.length - 1, c.i + 150 * dt); while (c.i < to) { const a = c.pts[Math.floor(c.i)]; c.i = Math.min(Math.floor(c.i) + 1, c.pts.length - 1); sweep(a, c.pts[c.i], 12, 1, c.set); if (c.i >= to) break; } if (c.i >= c.pts.length - 1) { G.trails.push({ pts: c.pts, t: .15, d: .5, w: 14 }); G.clones.splice(i, 1); } }
}
function stepFx(rt, dt) {
  if (G.doom.length && !dash) { G.dt -= rt; if (G.dt <= 0) { G.dt = .05; burst(G.doom.shift(), G.dn++); if (!G.doom.length && G.dc && G.dc.n >= 3) { const c = G.dc; text(c.x, c.y - 52, c.n + '연참', Math.min(34 + c.n * 3, 64), 1); G.dc = null; } } }
  for (let i = G.parts.length; i--;) { const p = G.parts[i]; if ((p.t += rt) > p.d) { G.parts.splice(i, 1); continue; } p.x += p.vx * rt; p.y += p.vy * rt; const k = Math.exp(-rt * (p.fl ? 1.5 : 4)); p.vx *= k; p.vy = p.vy * k + (p.fl ? 90 * rt : 0); }
  for (let i = G.texts.length; i--;) if ((G.texts[i].t += rt) > .95) G.texts.splice(i, 1);
  for (let i = G.trails.length; i--;) if ((G.trails[i].t += rt) > G.trails[i].d) G.trails.splice(i, 1);
  // 목도리
  const s = hero.sc; if (s) { s[0].x = hero.x - hero.face * 4; s[0].y = hero.y - 5; for (let i = 1; i < s.length; i++) { const a = s[i - 1], b = s[i]; b.x += -hero.face * 26 * rt * 2; b.y += (Math.sin(G.t * 6 - i) * 24 + 4) * rt; const l = dist(a, b) || 1, m = 6.5; if (l > m) { b.x = a.x + (b.x - a.x) / l * m; b.y = a.y + (b.y - a.y) / l * m; } } }
}

// ───── 그리기
function render() {
  const q = S * DPR; cx.setTransform(1, 0, 0, 1, 0, 0); cx.globalAlpha = 1;
  const sh = calm ? 0 : G.shake, ox = sh > .3 ? rnd(-sh, sh) * q * .5 : 0, oy = sh > .3 ? rnd(-sh, sh) * q * .5 : 0;
  if (ox || oy) cx.drawImage(paint, 0, 0); cx.drawImage(paint, ox, oy); cx.setTransform(q, 0, 0, q, ox, oy);
  if (G.mode === 'title') return renderTitle();
  if (G.mode === 'show') { ambient(); return; }
  ambient();
  for (const s of G.spawns) { const u = s.k / s.d; cx.globalAlpha = .25 + u * .35; cx.fillStyle = P.ink; blob(cx, s.x, s.y + 6, 4 + u * 15, s.x, G.t * .4, .22, .6); cx.fill(); } cx.globalAlpha = 1;
  drawHaz();
  for (const b of G.burns) { const a = 1 - b.t / b.d; brushStroke(cx, b.pts, 12, '#d3301f', a * .8); cx.fillStyle = '#ffb23e'; for (let i = 0; i < b.pts.length; i += 2) { const p = b.pts[i], h = (8 + 7 * Math.sin(G.t * 17 + i * 2)) * a; cx.beginPath(); cx.moveTo(p.x - 4, p.y); cx.quadraticCurveTo(p.x - 1, p.y - h * .6, p.x, p.y - h - 6); cx.quadraticCurveTo(p.x + 5, p.y - h * .4, p.x + 4, p.y); cx.fill(); } }
  for (const t of G.trails) drawTrail(t);
  const list = [...G.foes].sort((a, b) => a.y - b.y);
  // 이어진 탈의 실
  for (const e of list) if (e.k === 'mask' && e.link && e.side > 0) { const m = e.link[-1]; if (m && !m.gone) { cx.strokeStyle = P.ac; cx.lineWidth = 2; cx.beginPath(); cx.moveTo(e.x, e.y); cx.quadraticCurveTo((e.x + m.x) / 2, (e.y + m.y) / 2 + 24, m.x, m.y); cx.stroke(); } }
  for (const e of list) drawFoe(e);
  for (const b of G.bul) { cx.fillStyle = '#1c1a1e'; cx.beginPath(); cx.arc(b.x, b.y, b.r + 2.5, 0, TAU); cx.fill(); cx.fillStyle = Math.sin(b.t * 18) > 0 ? '#fff6e4' : '#ff6a3c'; cx.beginPath(); cx.arc(b.x, b.y, b.r - .5, 0, TAU); cx.fill(); }
  for (const c of G.clones) if (c.w <= 0) { const p = c.pts[Math.floor(c.i)]; cx.globalAlpha = .4; drawHero(cx, p.x, p.y, { t: G.t, p: P, dash: 1, face: hero.face }); cx.globalAlpha = 1; }
  if (!dash) { const r = 27, u = G.ink / inkMax(), warn = G.inkWarn > 0; cx.lineCap = 'round'; cx.lineWidth = 5; cx.strokeStyle = hexA(P.ink, .16); cx.beginPath(); cx.arc(hero.x, hero.y, r, 0, TAU); cx.stroke(); const left = drawP ? Math.max(0, (G.ink - drawP.len) / inkMax()) : u; cx.strokeStyle = warn || left < .06 ? P.ac : P.ink; if (left > .01) { cx.beginPath(); cx.arc(hero.x, hero.y, r, -Math.PI / 2, -Math.PI / 2 + TAU * left); cx.stroke(); } if (G.shield > 0) { cx.strokeStyle = '#e9b64c'; cx.lineWidth = 2; cx.beginPath(); cx.arc(hero.x, hero.y, r + 6, 0, TAU); cx.stroke(); } }
  if (G.end !== -1 || G.endT > 1.1) drawHero(cx, hero.x, hero.y, { t: G.t, p: P, face: hero.face, dash: dash ? 1 : 0, ang: hero.ang || 0, scarf: hero.sc, blink: G.inv > .25 && !dash && Math.sin(G.t * 30) > 0 });
  if (dash) { brushStroke(cx, dash.pts, strokeW() * 1.9, P.ink, .95, 0, Math.max(.02, dash.i / (dash.pts.length - 1))); drawHero(cx, hero.x, hero.y, { t: G.t, p: P, face: hero.face, dash: 1, ang: hero.ang || 0 }); }
  for (const w of G.waves) { cx.save(); cx.translate(w.x, w.y); cx.rotate(w.a); cx.globalAlpha = 1 - w.t / .6; cx.fillStyle = P.ink; cx.beginPath(); cx.moveTo(-9, -21); cx.quadraticCurveTo(26, 0, -9, 21); cx.quadraticCurveTo(7, 0, -9, -21); cx.fill(); cx.restore(); }
  for (const p of G.pet) { cx.save(); cx.translate(p.x, p.y); cx.rotate(p.t * 9 + p.a); cx.fillStyle = P.f1; cx.strokeStyle = '#fff6e4'; cx.lineWidth = 1.2; cx.beginPath(); cx.moveTo(0, -8); cx.quadraticCurveTo(7, -1, 0, 7); cx.quadraticCurveTo(-7, -1, 0, -8); cx.fill(); cx.stroke(); cx.restore(); }
  for (const p of G.parts) { const u = 1 - p.t / p.d; cx.fillStyle = p.c; if (p.fl) { cx.save(); cx.globalAlpha = Math.min(1, u * 2); cx.translate(p.x, p.y); cx.rotate(p.a + p.t * 5); cx.beginPath(); cx.ellipse(0, 0, p.r, p.r * .55, 0, 0, TAU); cx.fill(); cx.restore(); } else { cx.globalAlpha = 1; cx.beginPath(); cx.arc(p.x, p.y, p.r * u, 0, TAU); cx.fill(); } } cx.globalAlpha = 1;
  if (drawP) drawPlan(); if (G.tut) ghost();
  cx.textAlign = 'center'; cx.lineJoin = 'round';
  for (const t of G.texts) { const u = t.t / .95; cx.globalAlpha = Math.min(1, (1 - u) * 2.5); cx.font = `${t.z}px ${t.z > 18 ? '"East Sea Dokdo"' : '"Gowun Batang"'},serif`; if (t.z <= 18) cx.font = 'bold ' + cx.font; const y = t.y - 26 * (1 - (1 - u) ** 3); cx.lineWidth = 4; cx.strokeStyle = P.sky; cx.strokeText(t.s, t.x, y); cx.fillStyle = t.c ? P.ac : P.ink; cx.fillText(t.s, t.x, y); } cx.globalAlpha = 1;
  if (G.flash > 0) { cx.fillStyle = hexA('#d3301f', G.flash * .7); cx.fillRect(-20, -20, W + 40, H + 40); }
  if (drawP) { const g = cx.createRadialGradient(W / 2, H / 2, H * .3, W / 2, H / 2, H * .72); g.addColorStop(0, '#0000'); g.addColorStop(1, '#0000004d'); cx.fillStyle = g; cx.fillRect(0, 0, W, H); }
}
function drawFoe(e) {
  const c = cx, old = e.c;
  if (e.segs) { for (let i = e.segs.length; i--;) { const s = e.segs[i], p = i ? e.segs[i - 1] : e, a = Math.atan2(p.y - s.y, p.x - s.x); c.save(); c.translate(s.x, s.y); c.rotate(a); c.fillStyle = '#e8412c'; c.beginPath(); c.moveTo(-5, -s.r + 2); c.quadraticCurveTo(-9, -s.r - 10, -17, -s.r - 7); c.lineTo(5, -s.r + 2); c.fill(); c.fillStyle = e.hitT > 0 ? '#fff' : P.ink; c.beginPath(); c.ellipse(0, 0, s.r + 4, s.r, 0, 0, TAU); c.fill(); c.strokeStyle = '#6fc0ab'; c.lineWidth = 1.8; c.beginPath(); c.arc(-3, 0, s.r * .62, -1.2, 1.2); c.stroke(); c.restore(); } }
  c.save(); c.translate(e.x, e.y); if (e.down > 0) c.globalAlpha = .3; if (e.doom) c.translate(rnd(-1.5, 1.5), 0);
  if (e.hitT > 0 || e.doom) e.c = e.doom ? P.ac : '#fff';
  if (e.k === 'crow' && e.st === 1) { c.strokeStyle = P.ac; c.lineWidth = 2; c.setLineDash([7, 6]); c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.cos(e.a) * 170, Math.sin(e.a) * 170); c.stroke(); c.setLineDash([]); }
  c.save(); FOE[e.k](c, e, P); c.restore(); e.c = old;
  if (e.slow > 0 && !e.boss) { c.strokeStyle = '#bfe6f5'; c.lineWidth = 2; c.beginPath(); c.arc(0, 0, e.r + 5, 0, TAU); c.stroke(); }
  if (e.down > 0) { c.globalAlpha = 1; c.strokeStyle = P.ac; c.lineWidth = 3; c.beginPath(); c.arc(0, 0, 22, -Math.PI / 2, -Math.PI / 2 + TAU * e.down / 2.6); c.stroke(); }
  if (e.doom) { c.strokeStyle = '#fff6e4'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(-e.r * 1.3, e.r * .5); c.lineTo(e.r * 1.3, -e.r * .5); c.stroke(); }
  c.restore();
}
function drawTrail(t) {
  const u = t.t / t.d;
  if (t.bolt) { cx.lineCap = cx.lineJoin = 'round'; for (const [w, c] of [[7, '#1c1a1e'], [3, '#ffe27a']]) { cx.globalAlpha = 1 - u; cx.strokeStyle = c; cx.lineWidth = w; cx.beginPath(); t.pts.forEach((p, i) => i ? cx.lineTo(p.x, p.y) : cx.moveTo(p.x, p.y)); cx.stroke(); } }
  else if (t.seal) { cx.globalAlpha = (1 - u) * .6; cx.fillStyle = P.ac; cx.beginPath(); t.q.forEach((p, i) => i ? cx.lineTo(p.x, p.y) : cx.moveTo(p.x, p.y)); cx.fill(); if (t.n) { const k = u < .15 ? 1.8 - u / .15 * .8 : 1; cx.globalAlpha = Math.min(1, (1 - u) * 2); cx.save(); cx.translate(t.x, t.y); cx.scale(k, k); cx.rotate(-.06); cx.fillStyle = P.ac; cx.fillRect(-27, -27, 54, 54); cx.strokeStyle = '#fff6e4'; cx.lineWidth = 2.5; cx.strokeRect(-22, -22, 44, 44); cx.fillStyle = '#fff6e4'; cx.font = '30px "East Sea Dokdo",serif'; cx.textAlign = 'center'; cx.fillText('봉', 0, 12); cx.restore(); } }
  else brushStroke(cx, t.pts, t.w * (1 + u * .25), P.ink, (1 - u) * .85); cx.globalAlpha = 1;
}
function drawHaz() {
  for (const h of G.haz) {
    if (h.k === 'ring') { const a = clamp((h.max - h.r) / 70, .15, 1); cx.globalAlpha = a; cx.strokeStyle = P.ink; cx.lineWidth = 11; cx.beginPath(); cx.arc(h.x, h.y, h.r, 0, TAU); cx.stroke(); cx.strokeStyle = P.ac; cx.lineWidth = 4; cx.beginPath(); cx.arc(h.x, h.y, h.r + 5, 0, TAU); cx.stroke(); }
    else if (h.k === 'line') { const u = clamp(h.t / h.fuse, 0, 1), on = h.t > h.fuse; cx.lineCap = 'butt'; cx.globalAlpha = on ? 1 - (h.t - h.fuse) / .22 : .16 + u * .16; if (on && h.soft) { cx.globalAlpha = 1; continue; } cx.strokeStyle = on ? P.ink : P.ac; cx.lineWidth = h.w * 2; cx.beginPath(); cx.moveTo(h.x0, h.y0); cx.lineTo(h.x1, h.y1); cx.stroke(); if (!on) { cx.globalAlpha = .75; cx.lineWidth = 3; cx.beginPath(); cx.moveTo(h.x0, h.y0); cx.lineTo(lerp(h.x0, h.x1, u), lerp(h.y0, h.y1, u)); cx.stroke(); } }
    else if (h.k === 'spot') { cx.globalAlpha = .28; cx.fillStyle = P.ac; cx.beginPath(); cx.ellipse(h.x, h.y, h.r, h.r * .45, 0, 0, TAU); cx.fill(); }
    else { const u = h.t / h.d; cx.globalAlpha = 1 - u; cx.fillStyle = h.big ? '#ffb23e' : P.ink; blob(cx, h.x, h.y, h.r * (.5 + u * .6), h.x, G.t, .12); cx.fill(); if (h.big) { cx.fillStyle = P.ac; blob(cx, h.x, h.y, h.r * (.3 + u * .4), h.x + 2, G.t, .16); cx.fill(); } }
    cx.globalAlpha = 1;
  }
}
function drawPlan() {
  const D = drawP, p = D.pts; for (const l of D.loops) { cx.globalAlpha = .3; cx.fillStyle = P.ac; cx.beginPath(); l.q.forEach((a, i) => i ? cx.lineTo(a.x, a.y) : cx.moveTo(a.x, a.y)); cx.fill(); } cx.globalAlpha = 1;
  cx.lineCap = cx.lineJoin = 'round'; for (const [w, c, a] of [[strokeW() * 2, P.ink, .16], [7, '#fff6e4', .9], [4, P.ac, 1]]) { cx.globalAlpha = a; cx.strokeStyle = c; cx.lineWidth = w; cx.beginPath(); p.forEach((q, i) => i ? cx.lineTo(q.x, q.y) : cx.moveTo(q.x, q.y)); cx.stroke(); } cx.globalAlpha = 1;
  const e = p[p.length - 1]; cx.fillStyle = D.full ? P.ac : '#fff6e4'; cx.strokeStyle = '#1c1a1e'; cx.lineWidth = 2.5; cx.beginPath(); cx.arc(e.x, e.y, 7, 0, TAU); cx.fill(); cx.stroke();
}
function ghost() {
  if (drawP || dash || !G.foes.length) return; const u = (G.t * .55) % 1, n = 26, pts = [];
  for (let i = 0; i <= n * Math.min(1, u * 1.3); i++) { const v = i / n; pts.push(G.tut === 1 ? { x: lerp(W * .1, W * .9, v), y: H * .42 + Math.sin(v * Math.PI) * -8 } : { x: W / 2 + Math.cos(v * TAU * 1.06 + 1.6) * 58, y: H * .385 + Math.sin(v * TAU * 1.06 + 1.6) * 55 }); }
  cx.globalAlpha = .7; cx.strokeStyle = P.ac; cx.lineWidth = 5; cx.lineCap = 'round'; cx.setLineDash([2, 11]); cx.beginPath(); pts.forEach((p, i) => i ? cx.lineTo(p.x, p.y) : cx.moveTo(p.x, p.y)); cx.stroke(); cx.setLineDash([]);
  const e = pts[pts.length - 1]; cx.globalAlpha = .9; cx.fillStyle = '#fff6e4'; cx.strokeStyle = '#1c1a1e'; cx.lineWidth = 2.5; cx.beginPath(); cx.arc(e.x, e.y, 13, 0, TAU); cx.fill(); cx.stroke(); cx.globalAlpha = 1;
}
const air = Array.from({ length: 16 }, () => ({ x: R(), y: R(), s: rnd(.5, 1.2), a: R() * 6 }));
function ambient() { if (calm) return; for (const a of air) { const y = ((a.y + G.t * .022 * a.s) % 1.05) * H, x = ((a.x + G.t * .012 * a.s + Math.sin(G.t * .7 + a.a) * .03 + 1) % 1) * W; cx.save(); cx.globalAlpha = .55; cx.translate(x, y); cx.rotate(G.t * a.s + a.a); cx.fillStyle = sceneK === 3 ? '#fff' : sceneK === 1 ? P.sun : sceneK < 0 ? '#e8412c' : P.f1; cx.beginPath(); cx.ellipse(0, 0, 3.4 * a.s, (sceneK === 3 ? 3.4 : 1.9) * a.s, 0, 0, TAU); cx.fill(); cx.restore(); } }
function renderTitle() {
  ambient(); const s = clamp(Math.min(W, H * .62) / 190, 1.4, 2.6), x = titleSpot.x, y = titleSpot.y - 17 * s;
  const sc = Array.from({ length: 9 }, (_, i) => ({ x: x + 2 - i * 11 * s * .6, y: y - 5 * s + Math.sin(G.t * 2.6 - i * .75) * i * 1.5 + i * .8 })); drawHero(cx, x, y, { t: G.t * .6, p: PAL[0], s, scarf: sc });
}

// ───── 반복
let last = 0;
function frame(now) { const rt = Math.min(.034, (now - last) / 1000 || 0); last = now; if (G.mode === 'play') { update(rt); UI.tick(); } else if (G.mode !== 'pause') G.t += rt; render(); requestAnimationFrame(frame); }
cv.addEventListener('pointerdown', e => { e.preventDefault(); Snd.init(); if (G.mode === 'show') { UI.showDone(); return; } if (G.pid !== undefined && drawP) return; G.pid = e.pointerId; try { cv.setPointerCapture(e.pointerId); } catch (_) {} beginDraw(ptr(e)); });
cv.addEventListener('pointermove', e => { if (e.pointerId !== G.pid || !drawP) return; for (const q of e.getCoalescedEvents && e.getCoalescedEvents().length ? e.getCoalescedEvents() : [e]) extend(ptr(q)); });
cv.addEventListener('pointerup', e => { if (e.pointerId === G.pid) endDraw(); });
cv.addEventListener('pointercancel', () => { drawP = null; });
for (const k of ['touchstart', 'touchmove']) cv.addEventListener(k, e => e.preventDefault(), { passive: false });
cv.addEventListener('contextmenu', e => e.preventDefault());
let rz; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(resize, 120); });
