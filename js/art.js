'use strict';
// 그림: 계절 색, 배경 산수화, 꽃, 붓 획, 등장인물
const TAU = Math.PI * 2, R = Math.random;
const rnd = (a, b) => a + R() * (b - a), clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t;
const PAL = [
  { n: '봄', sub: '매화 피는 골짜기', sky: '#f7d6cc', low: '#f3c4bb', far: '#e6a9a8', mid: '#c98189', near: '#8d4a5a', ink: '#231a20', ac: '#d3301f', f1: '#e02f52', f2: '#fff3f0', sun: '#d3301f', skin: '#fbeedd' },
  { n: '여름', sub: '연꽃 뜬 깊은 못', sky: '#b5e0cf', low: '#8fcdba', far: '#7dbfad', mid: '#4b9d8f', near: '#1f6560', ink: '#10211f', ac: '#d3301f', f1: '#f07c9c', f2: '#fff1ea', sun: '#f6f0d2', skin: '#fbeedd' },
  { n: '가을', sub: '단풍 타는 재', sky: '#f6c55c', low: '#efac42', far: '#e39439', mid: '#c26a2a', near: '#823b20', ink: '#24150e', ac: '#b81f1a', f1: '#c9271a', f2: '#f7e08a', sun: '#c9271a', skin: '#fbeedd' },
  { n: '겨울', sub: '달빛 언 봉우리', sky: '#24376a', low: '#1b2a55', far: '#3a4f86', mid: '#54699f', near: '#131d3e', ink: '#f1f1ee', ac: '#ff5a3c', f1: '#ff5a3c', f2: '#f3d27a', sun: '#f3e7bd', skin: '#1b2a55' }
];

// 물결치는 닫힌 덩어리
function blob(c, x, y, r, seed, t, wob = .1, sy = 1) {
  const n = 9; let px, py, fx, fy;
  c.beginPath();
  for (let i = 0; i <= n + 1; i++) {
    const a = i % n / n * TAU, k = r * (1 + wob * Math.sin(seed * 7 + (i % n) * 2.4 + t * 4));
    const nx = x + Math.cos(a) * k, ny = y + Math.sin(a) * k * sy;
    if (i) { const mx = (px + nx) / 2, my = (py + ny) / 2; if (i === 1) { c.moveTo(mx, my); fx = mx; fy = my; } else c.quadraticCurveTo(px, py, mx, my); }
    px = nx; py = ny;
  }
  c.closePath();
}
const hexA = (h, a) => h + Math.round(clamp(a, 0, 1) * 255).toString(16).padStart(2, '0');

function ridge(c, W, y, amp, seed, col, fadeTo, H, rough = 1) {
  const f = x => { let s = 0, a = 1, q = .0042; for (let o = 0; o < 5; o++) { s += Math.abs(Math.sin(x * q + seed * (o + 1.7))) * a; a *= .48 * rough; q *= 2.13; } return y - s * amp; };
  c.beginPath(); c.moveTo(-5, H);
  let top = 1e9;
  for (let x = -5; x <= W + 5; x += 4) { const v = f(x); top = Math.min(top, v); c.lineTo(x, v); }
  c.lineTo(W + 5, H); c.closePath();
  const g = c.createLinearGradient(0, top, 0, y + amp * .5); g.addColorStop(0, col); g.addColorStop(1, hexA(fadeTo, 0));
  c.fillStyle = g; c.fill();
  c.strokeStyle = hexA(col, .35); c.lineWidth = 1;
  for (let i = 0; i < W / 7; i++) { const x = R() * W, v = f(x); c.beginPath(); c.moveTo(x, v + 2); c.quadraticCurveTo(x + rnd(-4, 8), v + amp * .12, x + rnd(-6, 12), v + amp * rnd(.15, .4)); c.stroke(); }
  return f;
}
function pine(c, x, y, s, ink, leaf) {
  c.strokeStyle = ink; c.lineCap = 'round';
  c.lineWidth = 7 * s; c.beginPath(); c.moveTo(x, y); c.bezierCurveTo(x - 12 * s, y - 30 * s, x + 22 * s, y - 50 * s, x + 6 * s, y - 92 * s); c.stroke();
  c.lineWidth = 3.5 * s; c.beginPath(); c.moveTo(x + 6 * s, y - 45 * s); c.quadraticCurveTo(x + 30 * s, y - 58 * s, x + 48 * s, y - 54 * s); c.moveTo(x + 8 * s, y - 62 * s); c.quadraticCurveTo(x - 18 * s, y - 74 * s, x - 36 * s, y - 70 * s); c.stroke();
  for (const [dx, dy, r] of [[6, -96, 30], [48, -58, 24], [-36, -74, 25], [24, -80, 24]]) {
    c.fillStyle = leaf; c.beginPath(); c.ellipse(x + dx * s, y + dy * s, r * s, r * .42 * s, 0, 0, TAU); c.fill();
    c.strokeStyle = ink; c.lineWidth = 1.1 * s;
    for (let i = 0; i < 26; i++) { const a = rnd(-Math.PI, 0), q = R() * r * .8; const bx = x + (dx + Math.cos(a) * q) * s, by = y + (dy + Math.sin(a) * q * .3 + 5) * s; c.beginPath(); c.moveTo(bx, by); c.lineTo(bx + Math.cos(a) * 9 * s, by + Math.sin(a) * 9 * s); c.stroke(); }
  }
}
function drawFlower(c, k, x, y, r, p, rot = R() * TAU) {
  c.save(); c.translate(x, y); c.rotate(rot);
  if (k === 0) { // 매화
    const w = R() < .3; c.fillStyle = w ? p.f2 : p.f1;
    for (let i = 0; i < 5; i++) { c.rotate(TAU / 5); c.beginPath(); c.arc(0, -r * .56, r * .46, 0, TAU); c.fill(); }
    c.fillStyle = w ? p.f1 : p.f2; c.beginPath(); c.arc(0, 0, r * .2, 0, TAU); c.fill();
    c.strokeStyle = c.fillStyle; c.lineWidth = r * .06; for (let i = 0; i < 7; i++) { c.rotate(TAU / 7); c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -r * .5); c.stroke(); }
  } else if (k === 1) { // 연꽃
    c.rotate(-rot + rnd(-.25, .25));
    c.fillStyle = hexA(p.near, .55); c.beginPath(); c.ellipse(0, r * .55, r * 1.25, r * .42, 0, 0, TAU); c.fill();
    for (const [a, q] of [[-1.15, 0], [1.15, 0], [-.7, 0], [.7, 0], [-.33, 1], [.33, 1], [0, 1]]) { c.save(); c.translate(0, r * .45); c.rotate(a); c.fillStyle = q ? p.f2 : p.f1; c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(-r * .42, -r * .6, 0, -r * 1.2); c.quadraticCurveTo(r * .42, -r * .6, 0, 0); c.fill(); c.strokeStyle = hexA(p.f1, .8); c.lineWidth = .8; c.stroke(); c.restore(); }
  } else if (k === 2) { // 단풍
    c.fillStyle = [p.f1, '#e2571e', '#a3190f', p.f2][R() * 4 | 0]; c.beginPath();
    for (let i = 0; i < 7; i++) { const a = -Math.PI / 2 + (i - 3) * .78, q = r * [.62, .95, 1.1, 1.25, 1.1, .95, .62][i]; if (!i) c.moveTo(Math.cos(a - .4) * r * .3, Math.sin(a - .4) * r * .3); c.lineTo(Math.cos(a) * q, Math.sin(a) * q); c.lineTo(Math.cos(a + .39) * r * .42, Math.sin(a + .39) * r * .42); }
    c.closePath(); c.fill(); c.strokeStyle = c.fillStyle; c.lineWidth = r * .1; c.beginPath(); c.moveTo(0, 0); c.lineTo(r * .1, r * 1.1); c.stroke();
  } else { // 동백과 눈꽃
    if (R() < .45) { c.fillStyle = p.f1; for (let i = 0; i < 6; i++) { c.rotate(TAU / 6); c.beginPath(); c.ellipse(0, -r * .45, r * .42, r * .52, 0, 0, TAU); c.fill(); } c.fillStyle = p.f2; c.beginPath(); c.arc(0, 0, r * .26, 0, TAU); c.fill(); }
    else { c.strokeStyle = p.f2; c.lineWidth = Math.max(1, r * .11); c.lineCap = 'round'; for (let i = 0; i < 6; i++) { c.rotate(TAU / 6); c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -r); c.moveTo(-r * .26, -r * .86); c.lineTo(0, -r * .6); c.lineTo(r * .26, -r * .86); c.stroke(); } }
  }
  c.restore();
}

// 한지 결
function grain(c, W, H, ink) {
  for (let i = 0; i < W * H / 260; i++) { const x = R() * W, y = R() * H, a = R() * TAU, l = rnd(3, 16); c.strokeStyle = R() < .5 ? hexA(ink, .05) : '#ffffff12'; c.lineWidth = rnd(.4, 1.2); c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + Math.cos(a) * l, y + Math.sin(a) * l, x + Math.cos(a + .6) * l * 1.6, y + Math.sin(a + .6) * l * 1.6); c.stroke(); }
}
function drawScene(c, W, H, k) {
  const p = PAL[k];
  let g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, p.sky); g.addColorStop(1, p.low); c.fillStyle = g; c.fillRect(0, 0, W, H);
  const sx = W * [.74, .24, .7, .3][k], sy = H * .15, sr = Math.min(W, H) * .1;
  c.globalAlpha = .8; c.fillStyle = p.sun; c.beginPath(); c.arc(sx, sy, sr, 0, TAU); c.fill(); c.globalAlpha = 1;
  ridge(c, W, H * .27, H * .09, 2.1 + k * 3, p.far, p.far, H);
  ridge(c, W, H * .335, H * .075, 5.3 + k * 1.9, hexA(p.mid, .65).slice(0, 7), p.mid, H, 1.15);
  // 아래쪽 모서리 장식
  c.globalAlpha = .5;
  if (k === 0) { c.strokeStyle = p.near; c.lineCap = 'round'; for (const [w, a] of [[11, [-8, H - 20, 60, H - 60, 70, H - 95, 128, H - 118]], [5, [52, H - 62, 78, H - 52, 110, H - 60, 146, H - 44]], [4, [76, H - 92, 72, H - 120, 92, H - 140, 86, H - 170]]]) { c.lineWidth = w; c.beginPath(); c.moveTo(a[0], a[1]); c.bezierCurveTo(...a.slice(2)); c.stroke(); } for (let i = 0; i < 13; i++) { const q = i / 12; drawFlower(c, 0, 30 + q * 105 + rnd(-10, 10), H - 45 - q * 72 + rnd(-24, 24), rnd(5, 10), p); } }
  if (k === 1) for (let i = 0; i < 9; i++) { const x = i % 2 ? W - R() * 120 : R() * 120, y = H - rnd(8, 110), r = rnd(16, 34); c.fillStyle = p.mid; c.beginPath(); c.moveTo(x, y); c.ellipse(x, y, r, r * .42, 0, .3, TAU - .12); c.fill(); c.strokeStyle = hexA(p.near, .5); c.lineWidth = 1; for (let j = 0; j < 7; j++) { const a = .5 + j * .85; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * r * .85, y + Math.sin(a) * r * .35); c.stroke(); } if (i % 4 === 0) drawFlower(c, 1, x, y - 8, 14, p); }
  if (k === 2) { pine(c, W - 42, H + 6, 1.25, p.near, hexA(p.mid, .8)); for (let i = 0; i < 16; i++) drawFlower(c, 2, R() * W, H - R() * R() * 150, rnd(4, 9), p); }
  if (k === 3) { ridge(c, W, H * 1.03, H * .06, 8.8, '#dfe6f4', '#dfe6f4', H + 40); pine(c, 40, H + 2, 1.1, p.near, '#dfe6f4'); c.fillStyle = '#fff'; for (let i = 0; i < 70; i++) { c.globalAlpha = rnd(.2, .7); c.beginPath(); c.arc(R() * W, R() * H, rnd(.6, 2), 0, TAU); c.fill(); } }
  c.globalAlpha = 1;
  // 안개 띠
  for (let i = 0; i < 4; i++) { const y = H * rnd(.27, .42), x = R() * W; const h = c.createRadialGradient(0, 0, 0, 0, 0, 1); h.addColorStop(0, hexA(p.sky, .7)); h.addColorStop(1, hexA(p.sky, 0)); c.save(); c.translate(x, y); c.scale(W * .5, 22); c.fillStyle = h; c.beginPath(); c.arc(0, 0, 1, 0, TAU); c.fill(); c.restore(); }
  grain(c, W, H, p.ink);
}
// 첫 화면
function drawTitle(c, W, H) {
  let g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#8cc9bb'); g.addColorStop(.6, '#b9dfd0'); g.addColorStop(1, '#5da598'); c.fillStyle = g; c.fillRect(0, 0, W, H);
  const m = Math.min(W, H * .62);
  c.fillStyle = '#d3301f'; c.beginPath(); c.arc(W * .5 + m * .2, H * .42, m * .31, 0, TAU); c.fill();
  c.globalAlpha = .1; c.strokeStyle = '#fff6e4'; for (let i = 0; i < 60; i++) { const a = R() * TAU, r = R() * m * .3; c.lineWidth = rnd(1, 4); c.beginPath(); c.arc(W * .5 + m * .2, H * .42, r, a, a + .6); c.stroke(); } c.globalAlpha = 1;
  ridge(c, W, H * .62, H * .1, 1.4, '#79b9ab', '#79b9ab', H);
  ridge(c, W, H * .7, H * .1, 4.4, '#46948a', '#46948a', H, 1.1);
  // 물안개
  for (let i = 0; i < 7; i++) { c.save(); c.translate(R() * W, H * rnd(.6, .72)); c.scale(W * rnd(.25, .5), H * .018); const h = c.createRadialGradient(0, 0, 0, 0, 0, 1); h.addColorStop(0, '#dcefe2cc'); h.addColorStop(1, '#dcefe200'); c.fillStyle = h; c.beginPath(); c.arc(0, 0, 1, 0, TAU); c.fill(); c.restore(); }
  // 벼랑
  const cy = H * .7, cx = W * .5 + m * .12;
  c.fillStyle = '#17403f'; c.beginPath(); c.moveTo(-5, cy + H * .1); c.bezierCurveTo(W * .15, cy + H * .06, W * .2, cy + 6, cx - 60, cy + 4); c.bezierCurveTo(cx, cy - 4, cx + 40, cy + 2, cx + 74, cy + 5); c.bezierCurveTo(cx + 62, cy + 24, cx + 42, cy + 34, cx + 50, cy + 62); c.bezierCurveTo(cx + 70, cy + H * .12, W, cy + H * .14, W + 5, cy + H * .16); c.lineTo(W + 5, H + 5); c.lineTo(-5, H + 5); c.fill();
  c.strokeStyle = '#0d2b2b'; c.lineCap = 'round'; for (let i = 0; i < 70; i++) { const x = rnd(0, cx + 50), y = cy + rnd(16, 60) + (x < cx - 60 ? 26 : 0); c.lineWidth = rnd(1, 3.5); c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + rnd(-8, 4), y + 22, x + rnd(-14, 6), y + rnd(26, 70)); c.stroke(); }
  pine(c, cx - m * .33, cy + H * .035, clamp(m / 330, .8, 2), '#0d2b2b', '#1f5a55');
  g = c.createLinearGradient(0, H * .74, 0, H); g.addColorStop(0, '#0d2b2b00'); g.addColorStop(1, '#0d2b2b'); c.fillStyle = g; c.fillRect(0, H * .7, W, H * .3);
  grain(c, W, H, '#10211f');
  return { x: cx + 28, y: cy - 8 };
}

// 붓 획: 여러 가닥의 털이 남기는 결
function brushStroke(c, pts, w, col, alpha, from = 0, to = 1, seed = 1) {
  const n = pts.length; if (n < 2) return;
  const a = Math.floor(from * (n - 1)), b = Math.ceil(to * (n - 1)); if (b - a < 1) return;
  c.lineCap = 'round'; c.lineJoin = 'round'; c.strokeStyle = col;
  const hairs = 7;
  for (let h = 0; h < hairs; h++) {
    const o = (h / (hairs - 1) - .5) * 2, edge = Math.abs(o);
    c.globalAlpha = alpha * (edge > .9 ? .55 : .9); c.lineWidth = w * (edge > .9 ? .16 : .4);
    c.beginPath(); let pen = false;
    for (let i = a; i <= b; i++) {
      const p = pts[i], q = pts[Math.min(i + 1, n - 1)], s = pts[Math.max(i - 1, 0)];
      const dx = q.x - s.x, dy = q.y - s.y, l = Math.hypot(dx, dy) || 1, u = i / (n - 1);
      const tw = Math.min(1, u * 7 + .35) * Math.min(1, (1 - u) * 4 + .12), k = o * w * .5 * tw;
      const dry = u > .55 && edge > .3 && Math.sin(i * 1.7 + h * 9.1 + seed) > 1.55 - u;
      const x = p.x - dy / l * k, y = p.y + dx / l * k;
      if (dry) pen = false; else if (!pen) { c.moveTo(x, y); pen = true; } else c.lineTo(x, y);
    }
    c.stroke();
  }
  c.globalAlpha = 1;
}

// 주인공: 삿갓 쓴 붓 검객
function drawHero(c, x, y, o) {
  const { t, face = 1, p, dash = 0, ang = 0, s = 1, scarf, blink } = o, dark = '#1c1a1e', line = p.ink;
  if (scarf) { c.lineCap = 'round'; c.lineJoin = 'round'; for (const [w, col] of [[8 * s, '#8f1a10'], [5.5 * s, '#e8412c']]) { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(scarf[0].x, scarf[0].y); for (let i = 1; i < scarf.length - 1; i++) c.quadraticCurveTo(scarf[i].x, scarf[i].y, (scarf[i].x + scarf[i + 1].x) / 2, (scarf[i].y + scarf[i + 1].y) / 2); c.stroke(); } }
  c.save(); c.translate(x, y); if (blink) c.globalAlpha = .45;
  if (!dash) { c.fillStyle = hexA('#000000', .2); c.beginPath(); c.ellipse(0, 17 * s, 15 * s, 4.5 * s, 0, 0, TAU); c.fill(); }
  c.scale(s * face, s); if (dash) c.rotate(clamp(ang, -.9, .9) * .6 + .25);
  const b = Math.sin(t * 3) * .9;
  // 등에 진 큰 붓
  c.save(); c.rotate(dash ? 1.1 : -.62); c.strokeStyle = '#a4622f'; c.lineWidth = 4; c.lineCap = 'round'; c.beginPath(); c.moveTo(0, 20); c.lineTo(0, -28); c.stroke(); c.strokeStyle = '#e9b64c'; c.lineWidth = 5; c.beginPath(); c.moveTo(0, -25); c.lineTo(0, -29); c.stroke();
  c.fillStyle = '#fff6e4'; c.beginPath(); c.moveTo(-4.5, -30); c.quadraticCurveTo(-7, -40, 0, -50); c.quadraticCurveTo(7, -40, 4.5, -30); c.fill(); c.fillStyle = dark; c.beginPath(); c.moveTo(-5.4, -38); c.quadraticCurveTo(-4, -44, 0, -51); c.quadraticCurveTo(4, -44, 5.4, -38); c.quadraticCurveTo(0, -35, -5.4, -38); c.fill(); c.restore();
  // 도포
  c.fillStyle = dark; c.strokeStyle = line; c.lineWidth = 1.6;
  c.beginPath(); c.moveTo(-6, -8 + b); c.quadraticCurveTo(-13, 4, -13 - (dash ? 7 : 0), 17); c.quadraticCurveTo(0, 21, 12, 16); c.quadraticCurveTo(11, 3, 6, -8 + b); c.closePath(); c.fill(); if (p === PAL[3]) c.stroke();
  c.fillStyle = '#4a4650'; c.beginPath(); c.moveTo(2, -7 + b); c.quadraticCurveTo(9, 5, 11, 16); c.quadraticCurveTo(7, 18, 4, 18); c.quadraticCurveTo(5, 4, 2, -7 + b); c.fill();
  c.fillStyle = '#d3301f'; c.beginPath(); c.moveTo(-9.5, 3); c.lineTo(9.5, 2); c.lineTo(10, 6.5); c.lineTo(-10.5, 7.5); c.fill();
  // 얼굴과 삿갓
  c.fillStyle = '#f6d9b8'; c.beginPath(); c.arc(1, -11 + b, 7, 0, TAU); c.fill();
  c.fillStyle = dark; c.beginPath(); c.arc(4.6, -10 + b, 1.3, 0, TAU); c.fill();
  c.fillStyle = '#e2bd74'; c.strokeStyle = dark; c.lineWidth = 1.5; c.beginPath(); c.moveTo(-18, -11 + b); c.quadraticCurveTo(-7, -20 + b, 0, -28 + b); c.quadraticCurveTo(8, -20 + b, 19, -12 + b); c.quadraticCurveTo(0, -5 + b, -18, -11 + b); c.fill(); c.stroke();
  c.fillStyle = '#b98a45'; c.beginPath(); c.moveTo(-18, -11 + b); c.quadraticCurveTo(-9, -17 + b, -1, -27 + b); c.quadraticCurveTo(-6, -15 + b, -5, -8.6 + b); c.quadraticCurveTo(-12, -9 + b, -18, -11 + b); c.fill();
  c.lineWidth = .7; for (const q of [-9, 0, 9]) { c.beginPath(); c.moveTo(0, -27 + b); c.quadraticCurveTo(q * .7, -17 + b, q, -8.6 + b); c.stroke(); }
  c.restore();
}

// 요괴
function eyes(c, x, y, d, r, col, ang = 0) { c.fillStyle = col; for (const s of [-1, 1]) { c.beginPath(); c.ellipse(x + s * d, y, r, r * .8, s * .4 + ang, 0, TAU); c.fill(); } }
const FOE = {
  blob(c, e, p) { const q = Math.sin(e.t * 5) * .1; c.fillStyle = e.c; blob(c, 0, 2, e.r, e.seed, e.t, .1, .92 + q); c.fill(); c.beginPath(); c.moveTo(-5, -e.r * .8); c.quadraticCurveTo(2, -e.r * 1.2, 7 + q * 20, -e.r * 1.65); c.quadraticCurveTo(7, -e.r, 9, -e.r * .6); c.fill(); eyes(c, e.dx * 3, -1, 5, 2.9, p.skin); c.fillStyle = p.ac; c.beginPath(); c.arc(e.dx * 3 - 5 + e.dx, -1, 1.3, 0, TAU); c.arc(e.dx * 3 + 5 + e.dx, -1, 1.3, 0, TAU); c.fill(); },
  crow(c, e, p) { const f = Math.sin(e.t * (e.st ? 22 : 9)) * (e.st === 2 ? .2 : 1); c.rotate(e.a); c.fillStyle = e.c; for (const s of [-1, 1]) { c.beginPath(); c.moveTo(5, 0); c.quadraticCurveTo(0, s * 14, -8 - f * 4, s * (22 + f * 5)); c.lineTo(-7, s * 14); c.lineTo(-13, s * 13); c.lineTo(-9, s * 7); c.lineTo(-14, s * 4); c.closePath(); c.fill(); } c.beginPath(); c.ellipse(0, 0, 13, 6.5, 0, 0, TAU); c.fill(); c.beginPath(); c.moveTo(-9, 0); c.lineTo(-23, -6); c.lineTo(-19, 0); c.lineTo(-23, 6); c.fill(); c.fillStyle = '#e9a72c'; c.beginPath(); c.moveTo(11, -3.5); c.lineTo(20, 0); c.lineTo(11, 3.5); c.fill(); eyes(c, 7, 0, 0, 2, p.ac); },
  wisp(c, e, p) { const h = Math.sin(e.t * 6) * 3; for (const [k, col] of [[1, e.st ? p.ac : '#2f8f9d'], [.62, '#9fe3dc'], [.32, '#fff']]) { c.fillStyle = e.hitT > 0 ? '#fff' : col; const r = e.r * k; c.beginPath(); c.moveTo(-r, 3); c.quadraticCurveTo(-r, -r * .6, h * k, -r * 2.1); c.quadraticCurveTo(r * .5, -r * .9, r, 3); c.arc(0, 3, r, 0, Math.PI); c.fill(); } eyes(c, 0, 3, 5, 2.6, '#10211f'); c.strokeStyle = '#10211f'; c.lineWidth = 1.5; c.beginPath(); c.arc(0, 8, 2.6, 0, Math.PI); c.stroke(); },
  toad(c, e, p) { const k = e.st ? 1 + Math.sin(e.t * 30) * .08 + .12 : 1; c.scale(k, k); c.fillStyle = e.st && Math.sin(e.t * 26) > 0 ? '#ffde59' : '#c2431f'; blob(c, 0, 2, e.r, e.seed, e.t, .05, .82); c.fill(); c.strokeStyle = p.ink; c.lineWidth = 2; c.stroke(); c.fillStyle = '#7d2410'; for (const [x, y] of [[-8, -2], [6, -5], [0, 5], [11, 4]]) { c.beginPath(); c.arc(x, y, 2.4, 0, TAU); c.fill(); } for (const s of [-1, 1]) { c.fillStyle = '#ffde59'; c.beginPath(); c.arc(s * 8, -12, 4.6, 0, TAU); c.fill(); c.stroke(); c.fillStyle = '#1c1a1e'; c.fillRect(s * 8 - 3, -13, 6, 2); } c.strokeStyle = p.ink; c.beginPath(); c.moveTo(0, -14); c.quadraticCurveTo(4, -24, 9, -23); c.stroke(); c.fillStyle = '#ffde59'; c.beginPath(); c.arc(9, -23, 2.4 + Math.sin(e.t * 20), 0, TAU); c.fill(); },
  split(c, e, p) { c.fillStyle = e.c; blob(c, -7, 0, e.r * .8, e.seed, e.t, .12); c.fill(); blob(c, 8, 1, e.r * .74, e.seed + 2, e.t, .12); c.fill(); c.strokeStyle = p.ac; c.lineWidth = 2.5; c.setLineDash([4, 3]); c.beginPath(); c.moveTo(0, -e.r); c.lineTo(1, e.r); c.stroke(); c.setLineDash([]); for (const x of [-8, 9]) { c.fillStyle = p.skin; c.beginPath(); c.arc(x, -2, 4, 0, TAU); c.fill(); c.fillStyle = p.ac; c.beginPath(); c.arc(x + e.dx * 1.6, -2, 1.9, 0, TAU); c.fill(); } },
  totem(c, e, p) { const st = '#8b8a86', dk = '#56544f'; c.fillStyle = '#0003'; c.beginPath(); c.ellipse(0, 25, 18, 5, 0, 0, TAU); c.fill(); c.strokeStyle = p.ink; c.lineWidth = 2; c.fillStyle = e.armor ? st : '#b98a5a'; c.beginPath(); c.moveTo(-14, 25); c.lineTo(-15, -14); c.quadraticCurveTo(-13, -26, 0, -27); c.quadraticCurveTo(13, -26, 15, -14); c.lineTo(14, 25); c.closePath(); c.fill(); c.stroke(); c.fillStyle = e.armor ? dk : '#7f5630'; c.beginPath(); c.moveTo(6, -26); c.quadraticCurveTo(14, -24, 15, -14); c.lineTo(14, 25); c.lineTo(7, 25); c.fill(); c.fillStyle = e.armor ? dk : '#7b3322'; c.beginPath(); c.moveTo(-20, -15); c.lineTo(20, -15); c.lineTo(12, -21); c.lineTo(10, -33); c.lineTo(-10, -33); c.lineTo(-12, -21); c.closePath(); c.fill(); c.stroke(); for (const s of [-1, 1]) { c.fillStyle = '#fff6e4'; c.beginPath(); c.arc(s * 6, -7, 5, 0, TAU); c.fill(); c.stroke(); c.fillStyle = p.ac; c.beginPath(); c.arc(s * 6 + e.dx, -7, 2.2, 0, TAU); c.fill(); } c.fillStyle = '#1c1a1e'; c.beginPath(); c.ellipse(0, 9, 9, 5.5, 0, 0, TAU); c.fill(); c.fillStyle = '#fff6e4'; for (let i = -2; i < 3; i++) c.fillRect(i * 3.6 - 1.3, 5 + Math.abs(i), 2.6, 3); if (e.armor) { c.strokeStyle = p.ac; c.lineWidth = 2; c.setLineDash([5, 5]); c.lineDashOffset = -e.t * 14; c.beginPath(); c.arc(0, 0, 36, 0, TAU); c.stroke(); c.setLineDash([]); } },
  mask(c, e, p) { const red = e.side > 0; c.rotate(Math.sin(e.t * 3 + e.side) * .15); c.fillStyle = e.c; c.beginPath(); c.moveTo(-10, 6); c.quadraticCurveTo(-14, 20, -6 + Math.sin(e.t * 7) * 4, 30); c.quadraticCurveTo(0, 20, 6 + Math.sin(e.t * 7 + 1) * 4, 28); c.quadraticCurveTo(13, 18, 10, 6); c.fill(); c.fillStyle = red ? '#d3301f' : '#fff6e4'; c.strokeStyle = '#1c1a1e'; c.lineWidth = 2; c.beginPath(); c.ellipse(0, 0, 14, 17, 0, 0, TAU); c.fill(); c.stroke(); c.fillStyle = '#1c1a1e'; for (const s of [-1, 1]) { c.beginPath(); c.moveTo(s * 2.5, -3); c.quadraticCurveTo(s * 7, -8, s * 11, -2); c.quadraticCurveTo(s * 7, -4, s * 2.5, -3); c.fill(); } c.beginPath(); c.arc(0, 5, 6, .1, Math.PI - .1); c.fill(); c.fillStyle = red ? '#fff6e4' : '#d3301f'; c.beginPath(); c.arc(-8.5, 4, 2.4, 0, TAU); c.arc(8.5, 4, 2.4, 0, TAU); c.arc(0, -11, 2, 0, TAU); c.fill(); },
  // 보스
  king(c, e, p) { const z = e.z || 0, sq = e.sq || 0; c.fillStyle = '#0003'; c.beginPath(); c.ellipse(0, 34, 48 * (1 - z / 300), 12 * (1 - z / 300), 0, 0, TAU); c.fill(); c.translate(0, -z); c.scale(1 + sq, 1 - sq); c.fillStyle = e.c; for (const s of [-1, 1]) { c.beginPath(); c.ellipse(s * 36, 24, 20, 13, s * -.4, 0, TAU); c.fill(); } blob(c, 0, 0, e.r + 5, e.seed, e.t, .04, .84); c.fill(); c.fillStyle = p.near; c.globalAlpha *= .8; blob(c, 0, 14, 32, 3, e.t, .05, .6); c.fill(); c.globalAlpha = 1; c.fillStyle = p.f1; for (const [x, y, r] of [[-22, -16, 6], [-6, -25, 4], [18, -20, 6], [30, -4, 4], [-34, 2, 4]]) { c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); } for (const s of [-1, 1]) { c.fillStyle = e.c; c.beginPath(); c.arc(s * 21, -34, 14, 0, TAU); c.fill(); c.fillStyle = '#f5c542'; c.beginPath(); c.arc(s * 21, -35, 9.5, 0, TAU); c.fill(); c.fillStyle = '#1c1a1e'; c.beginPath(); c.ellipse(s * 21 + e.dx * 3, -35, 7, 2.6, 0, 0, TAU); c.fill(); } c.strokeStyle = p.skin; c.lineWidth = 3; c.beginPath(); c.moveTo(-30, -7); c.quadraticCurveTo(0, 13, 30, -7); c.stroke(); c.fillStyle = '#e9a72c'; c.beginPath(); c.moveTo(-14, -42); c.lineTo(-17, -60); c.lineTo(-7, -51); c.lineTo(0, -65); c.lineTo(7, -51); c.lineTo(17, -60); c.lineTo(14, -42); c.closePath(); c.fill(); c.strokeStyle = '#1c1a1e'; c.lineWidth = 2; c.stroke(); },
  imugi(c, e, p) { c.rotate(e.a); if (Math.cos(e.a) < 0) c.scale(1, -1); c.fillStyle = e.c; c.beginPath(); c.moveTo(-24, -16); c.quadraticCurveTo(4, -24, 36, -7); c.quadraticCurveTo(43, 0, 36, 6); c.quadraticCurveTo(4, 24, -24, 16); c.closePath(); c.fill(); c.fillStyle = '#e8412c'; for (const [x, y] of [[-20, -16], [-10, -19]]) { c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x - 10, y - 12, x - 26, y - 12); c.quadraticCurveTo(x - 12, y - 3, x + 8, y); c.fill(); } c.strokeStyle = '#e9a72c'; c.lineWidth = 2.5; c.lineCap = 'round'; for (const s of [-1, 1]) { c.beginPath(); c.moveTo(34, s * 5); c.quadraticCurveTo(46, s * 18, 30 + Math.sin(e.t * 5) * 5, s * 32); c.stroke(); } c.fillStyle = '#f5c542'; c.beginPath(); c.ellipse(10, -9, 6.5, 4.5, .2, 0, TAU); c.fill(); c.fillStyle = '#1c1a1e'; c.beginPath(); c.ellipse(11, -9, 1.6, 4, 0, 0, TAU); c.fill(); c.strokeStyle = p.skin; c.lineWidth = 2; c.beginPath(); c.moveTo(38, 1); c.quadraticCurveTo(20, 8, 4, 5); c.stroke(); },
  fox(c, e, p) { const y = Math.sin(e.t * 2.5) * 5; c.translate(0, y); if (e.fake) c.globalAlpha *= .72; for (let i = 0; i < 9; i++) { const a = -Math.PI / 2 + (i - 4) * .3 + Math.sin(e.t * 2 + i) * .1, l = 62; c.fillStyle = i % 2 ? '#fff6e4' : '#f3dcc0'; c.strokeStyle = '#7b3322'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(0, 14); c.quadraticCurveTo(Math.cos(a - .35) * l * .8, 14 + Math.sin(a - .35) * l * .8, Math.cos(a) * l, 14 + Math.sin(a) * l); c.quadraticCurveTo(Math.cos(a + .35) * l * .8, 14 + Math.sin(a + .35) * l * .8, 0, 14); c.fill(); c.stroke(); c.fillStyle = '#c9271a'; c.beginPath(); c.arc(Math.cos(a) * l * .93, 14 + Math.sin(a) * l * .93, 5, 0, TAU); c.fill(); } c.fillStyle = '#fff6e4'; c.strokeStyle = '#24150e'; c.lineWidth = 2; c.beginPath(); c.moveTo(-10, 6); c.quadraticCurveTo(-20, 26, -15, 36); c.lineTo(15, 36); c.quadraticCurveTo(20, 26, 10, 6); c.closePath(); c.fill(); c.stroke(); c.beginPath(); c.moveTo(-21, -26); c.lineTo(-10, -15); c.lineTo(10, -15); c.lineTo(21, -26); c.quadraticCurveTo(24, 0, 0, 15); c.quadraticCurveTo(-24, 0, -21, -26); c.fill(); c.stroke(); c.fillStyle = '#c9271a'; for (const s of [-1, 1]) { c.beginPath(); c.moveTo(s * 18, -20); c.lineTo(s * 12, -13); c.lineTo(s * 17, -9); c.fill(); c.beginPath(); c.moveTo(s * 4, -1); c.quadraticCurveTo(s * 9, -8, s * 15, -7); c.quadraticCurveTo(s * 9, -2, s * 4, -1); c.fill(); } if (!e.fake) { c.beginPath(); c.arc(0, -9, 3, 0, TAU); c.fill(); } c.fillStyle = '#24150e'; c.beginPath(); c.arc(0, 11, 2.6, 0, TAU); c.fill(); },
  tiger(c, e, p) { const s = e.dx < 0 ? -1 : 1, run = e.st === 2, q = Math.sin(e.t * (run ? 26 : 3)); c.fillStyle = '#0004'; c.beginPath(); c.ellipse(0, 38, 56, 10, 0, 0, TAU); c.fill(); c.scale(s, 1); const body = e.hitT > 0 ? '#fff' : '#0b1026', st = '#e9eef8'; c.strokeStyle = st; c.lineWidth = 2; c.fillStyle = body; c.lineCap = 'round'; c.save(); c.lineWidth = 11; c.strokeStyle = st; const tail = () => { c.beginPath(); c.moveTo(-44, 2); c.bezierCurveTo(-78, 0, -58, -46 + q * 6, -88, -44 + q * 9); c.stroke(); }; tail(); c.lineWidth = 7.5; c.strokeStyle = body; tail(); c.restore(); for (const [x, o] of [[-36, 1], [-20, -1], [18, -1], [34, 1]]) { c.beginPath(); c.moveTo(x - 9, 8); c.lineTo(x - 7 + o * q * (run ? 13 : 1), 36); c.lineTo(x + 8 + o * q * (run ? 13 : 1), 37); c.lineTo(x + 9, 8); c.closePath(); c.fill(); c.stroke(); } c.beginPath(); c.moveTo(-50, 6); c.quadraticCurveTo(-50, -26, -10, -24); c.quadraticCurveTo(26, -32, 44, -12); c.quadraticCurveTo(48, 20, 20, 20); c.quadraticCurveTo(-14, 14, -34, 20); c.quadraticCurveTo(-49, 20, -50, 6); c.fill(); c.stroke(); c.lineWidth = 3.4; for (const x of [-38, -26, -14, -2, 10]) { c.beginPath(); c.moveTo(x, -21); c.quadraticCurveTo(x + 7, -9, x - 1, 3); c.stroke(); } c.lineWidth = 2; for (const k of [-1, 1]) { c.beginPath(); c.arc(42 + k * 16, -36, 7.5, 0, TAU); c.fill(); c.stroke(); } c.beginPath(); c.ellipse(42, -18, 25, 22, 0, 0, TAU); c.fill(); c.stroke(); c.lineWidth = 2.6; for (const y of [-36, -31, -26]) { c.beginPath(); c.moveTo(34, y); c.lineTo(50, y); c.stroke(); } c.beginPath(); c.moveTo(42, -38); c.lineTo(42, -24); c.stroke(); c.fillStyle = '#f3c93c'; for (const k of [-1, 1]) { c.beginPath(); c.ellipse(42 + k * 10, -19, 6, 4.6, k * .3, 0, TAU); c.fill(); } c.fillStyle = '#d3301f'; for (const k of [-1, 1]) { c.beginPath(); c.arc(43 + k * 10, -19, 2.2, 0, TAU); c.fill(); } c.fillStyle = '#ff5a3c'; c.beginPath(); c.moveTo(37, -11); c.lineTo(47, -11); c.lineTo(42, -6); c.fill(); c.beginPath(); c.ellipse(42, -.5, 9, e.st ? 5.5 : 2.4, 0, 0, TAU); c.fill(); c.fillStyle = '#fff'; for (const k of [-1, 1]) { c.beginPath(); c.moveTo(42 + k * 7, -4); c.lineTo(42 + k * 3.4, -4); c.lineTo(42 + k * 5, 4); c.fill(); } }
};
// 비급 그림
const ICON = {
  width: '<path d="M8 50Q30 12 58 16" stroke="currentColor" stroke-width="16" fill="none" stroke-linecap="round"/>',
  ink: '<path d="M32 6Q54 34 50 44A19 19 0 0 1 14 44Q10 34 32 6Z" fill="currentColor"/><path d="M22 44a11 11 0 0 0 9 9" stroke="#f7ead0" stroke-width="4" fill="none" stroke-linecap="round"/>',
  regen: '<path d="M6 40q9-10 18 0t18 0 18 0M6 52q9-10 18 0t18 0 18 0" stroke="currentColor" stroke-width="5" fill="none"/><path d="M32 6q10 13 0 20-10-7 0-20" fill="#d3301f"/>',
  dmg: '<path d="M30 60L22 20 32 4l10 16-8 40z" fill="currentColor"/><path d="M16 40h32" stroke="#d3301f" stroke-width="6"/>',
  burn: '<path d="M4 54Q24 40 60 46" stroke="currentColor" stroke-width="8" fill="none"/><path d="M20 40q-8-14 6-28 0 12 8 14 2-8 0-14 18 14 8 30z" fill="#d3301f"/>',
  petal: '<g fill="#d3301f"><circle cx="32" cy="16" r="10"/><circle cx="47" cy="27" r="10"/><circle cx="41" cy="45" r="10"/><circle cx="23" cy="45" r="10"/><circle cx="17" cy="27" r="10"/></g><circle cx="32" cy="32" r="6" fill="#f7ead0"/>',
  bolt: '<path d="M38 2L12 36h16l-6 26 30-36H34z" fill="currentColor"/>',
  seal: '<rect x="10" y="10" width="44" height="44" rx="5" fill="#d3301f"/><path d="M20 21h24M32 21v22M20 43h24" stroke="#f7ead0" stroke-width="6"/>',
  clone: '<path d="M8 48Q24 8 56 14" stroke="currentColor" stroke-width="9" fill="none" stroke-linecap="round"/><path d="M12 60Q32 26 60 28" stroke="currentColor" stroke-width="7" fill="none" stroke-linecap="round" opacity=".35"/>',
  shield: '<path d="M32 5l23 8q2 32-23 46Q7 45 9 13z" fill="currentColor"/><path d="M32 18v26M21 30h22" stroke="#d3301f" stroke-width="6"/>',
  heart: '<path d="M32 57Q4 36 9 19q8-16 23 0 15-16 23 0 5 17-23 38" fill="#d3301f"/>',
  drink: '<path d="M10 24h44q0 30-22 30T10 24" fill="currentColor"/><path d="M32 2q10 12 0 18-10-6 0-18" fill="#d3301f"/>',
  reflect: '<path d="M8 32h34" stroke="currentColor" stroke-width="6"/><path d="M58 32L38 18v28z" fill="currentColor"/><path d="M10 10v44" stroke="#d3301f" stroke-width="7"/>',
  frost: '<g stroke="currentColor" stroke-width="5" stroke-linecap="round"><path d="M32 6v52M10 19l44 26M10 45l44-26"/></g><circle cx="32" cy="32" r="7" fill="#d3301f"/>',
  boom: '<path d="M32 3l7 17 17-7-7 17 13 9-17 4 3 18-16-10-12 12-2-18-17-3 13-11L6 15l18 5z" fill="currentColor"/><circle cx="32" cy="33" r="8" fill="#d3301f"/>',
  wave: '<path d="M14 8Q54 32 14 56 34 32 14 8" fill="currentColor"/><path d="M34 12Q66 32 34 52 50 32 34 12" fill="#d3301f"/>'
};
