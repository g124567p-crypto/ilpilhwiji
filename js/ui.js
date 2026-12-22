'use strict';
// 메뉴, 저장, 병풍, 순위
const $ = id => document.getElementById(id);
const UI = {
  save: { tut: 0, kills: 0, best: 0, bestStage: 0, wins: 0, brush: 0, diff: 1, mute: false, run: null, name: '' }, panels: [null, null, null, null], db: null, uid: null, cloud: false,
  load() { try { Object.assign(this.save, JSON.parse(localStorage.getItem('ilpil') || '{}')); for (let i = 0; i < 4; i++) { const d = localStorage.getItem('ilpil.p' + i); if (d && this.save.run) { const im = new Image(); im.src = d; this.panels[i] = im; } } } catch (e) {} },
  persist() { try { localStorage.setItem('ilpil', JSON.stringify(this.save)); } catch (e) {} },
  async connect() {
    if (!window.claude || !claude.use) { this.dl = { save: async ({ filename, data }) => { const a = document.createElement('a'); a.href = URL.createObjectURL(data); a.download = filename; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); } }; $('save').hidden = false; return; }
    claude.use('downloads').then(d => { this.dl = d; $('save').hidden = !d; }).catch(() => {});
    try {
      const [db, user] = await Promise.all([claude.use('db'), claude.use('user')]); if (!db || !user) return; const id = await user.id(); if (!id) return; this.db = db; this.uid = id;
      const s = await db.doc(`data/users/${id}/save`).get(); const d = s.exists ? s.data() : null;
      if (d) { const m = this.save; for (const k of ['kills', 'best', 'bestStage', 'wins', 'tut']) m[k] = Math.max(m[k] || 0, +d[k] || 0); if (!m.name && d.name) m.name = String(d.name).slice(0, 10); this.persist(); }
      this.cloud = true;
    } catch (e) {}
  },
  async push() { if (!this.cloud) return; const { kills, best, bestStage, wins, tut, name } = this.save; try { await this.db.doc(`data/users/${this.uid}/save`).set({ kills, best, bestStage, wins, tut, name }); } catch (e) {} },
  show(id) { for (const k of ['title', 'setup', 'pick', 'pause', 'over', 'how', 'scores']) $(k).hidden = k !== id; if (id) $(id).scrollTop = 0; $('hud').hidden = !!id || G.mode !== 'play'; if (id) $('tip').hidden = true; },
  home() { G.mode = 'title'; clearField(); scene(-1); Snd.music(0, 1); this.show('title'); $('banner').hidden = true; $('resume').hidden = !this.save.run; if (this.save.run) $('resume').textContent = `이어서 그리기 · ${label(this.save.run.stage)}`; },
  banner(t, sub) { const b = $('banner'); b.hidden = false; b.style.color = P.ink; b.textContent = t; const s = document.createElement('small'); s.textContent = sub; b.append(s); b.classList.remove('show'); void b.offsetWidth; b.classList.add('show'); clearTimeout(this.bt); this.bt = setTimeout(() => b.hidden = true, 1700); },
  tip(t) { $('tip').hidden = !t; $('tip').firstElementChild.textContent = t; },
  hud(full) {
    if (full) { $('stage').textContent = label(G.stage); $('hp').innerHTML = Array.from({ length: G.maxhp }, (_, i) => `<svg viewBox="0 0 64 64"><path d="M32 57Q4 36 9 19q8-16 23 0 15-16 23 0 5 17-23 38" fill="${i < G.hp ? '#d3301f' : 'none'}" stroke="currentColor" stroke-width="4"/></svg>`).join(''); $('boss').hidden = !G.bossE; if (G.bossE) $('bossN').textContent = G.bossE.name; }
  },
  tick() { if (this.sc !== G.score) { this.sc = G.score; $('score').textContent = G.score.toLocaleString(); } const m = mult(); if (this.m !== m) { this.m = m; $('mult').textContent = m > 1 ? `배율 ${m}배` : ''; } if (G.bossE) { const w = Math.max(0, G.bossE.hp / G.bossE.max * 100).toFixed(0) + '%'; if (this.bw !== w) { this.bw = w; $('bossB').style.width = w; } } },
  checkpoint() { this.save.run = { stage: G.stage, hp: G.hp, maxhp: G.maxhp, U: { ...G.U }, score: G.score, kills: G.kills, best: G.best, streak: G.streak, brush: G.brush.id, diff: G.di, rerolls: G.rerolls, time: G.time, won: G.won }; if (G.stage > this.save.bestStage) this.save.bestStage = G.stage; this.persist(); },
  resume() { const r = this.save.run; if (!r) return; Object.assign(G, r, { brush: BRUSH[r.brush] || BRUSH[0], diff: DIFF[r.diff] || DIFF[1], di: r.diff, U: { ...r.U } }); this.show(null); startStage(r.stage); this.show(null); },
  stageClear() {
    if (G.stage % 5 !== 4) return this.pick();
    const k = sceneK; this.snap(k); G.mode = 'show'; clearField(); $('hud').hidden = true; $('banner').hidden = true; // 완성된 그림 감상
    stampSeal(); this.snap(k); this.tip(`${PAL[k].n} 그림 완성 · 눌러서 계속`); this.showAt = Date.now(); Snd.music(0); Snd.seal();
  },
  showDone() { if (Date.now() - this.showAt < 900) return; this.tip(''); G.hp = Math.min(G.maxhp, G.hp + 2); if (G.stage === 19 && !G.won) { G.won = true; this.save.wins++; this.checkpoint(); this.save.run.stage = 20; this.over(true); } else this.pick(); },
  snap(k) { const c = document.createElement('canvas'); c.width = 310; c.height = 700; const g = c.getContext('2d'), s = Math.max(310 / paint.width, 700 / paint.height); g.drawImage(paint, (310 - paint.width * s) / 2, (700 - paint.height * s) / 2, paint.width * s, paint.height * s); this.panels[k] = c; try { localStorage.setItem('ilpil.p' + k, c.toDataURL('image/jpeg', .72)); } catch (e) {} },
  pick(re) {
    G.mode = 'pick'; Snd.music(0); const pool = UPS.filter(u => U(u.id) < u.max && !(u.id === 'heart' && G.hp === G.maxhp && G.maxhp > 9)), out = [];
    while (out.length < 3 && pool.length) { const w = pool.map(u => u.id === 'heart' ? (G.hp <= 2 ? 2.5 : .8) : U(u.id) ? 1.6 : 1); let r = R() * w.reduce((a, b) => a + b), i = 0; while ((r -= w[i]) > 0 && i < pool.length - 1) i++; out.push(pool.splice(i, 1)[0]); }
    $('cards').innerHTML = out.map(u => `<button class="card" data-u="${u.id}"><svg viewBox="0 0 64 64" aria-hidden="true">${ICON[u.id]}</svg><span><b>${u.n}${u.max < 99 ? `<em>${U(u.id) ? `${U(u.id)}단 → ${U(u.id) + 1}단` : '새 비급'}</em>` : ''}</b>${u.d}</span></button>`).join('');
    $('reroll').hidden = G.rerolls <= 0; $('reroll').textContent = `다시 펼치기 (${G.rerolls}번 남음)`; $('owned').textContent = owned(); this.show('pick'); this.pickAt = Date.now(); if (!re) Snd.tick();
  },
  take(id) { if (G.mode !== 'pick' || Date.now() - this.pickAt < 350) return; G.U[id] = U(id) + 1; if (id === 'heart') { G.maxhp++; G.hp = Math.min(G.maxhp, G.hp + 2); } Snd.pick(); this.show(null); startStage(G.stage + 1); this.show(null); },
  over(win) {
    G.mode = 'over'; const s = this.save, rec = G.score > s.best; if (!win) this.snap(sceneK); s.best = Math.max(s.best, G.score); if (!win) s.run = null; this.persist(); this.push();
    $('overT').textContent = win ? '사계 병풍 완성' : '붓이 꺾이다'; drawScreen(); const m = G.time / 60 | 0;
    $('stats').innerHTML = [[G.score.toLocaleString(), rec ? '점, 최고 기록' : '점'], [G.kills, '벤 요괴'], [G.best, '최다 연참'], [`${m}:${String(G.time % 60 | 0).padStart(2, '0')}`, '시간']].map(a => `<div><b>${a[0]}</b><span>${a[1]}</span></div>`).join('');
    $('overP').textContent = win ? '네 계절을 모두 그렸습니다. 여기서 멈춰도 좋고, 더 거센 요괴를 상대로 덧그려도 좋습니다.' : `${label(G.stage)}에서 멈췄습니다. 남긴 획과 꽃은 병풍에 담겼습니다.`;
    $('again').textContent = win ? '끝없이 덧그리기' : '다시 그리기'; $('again').dataset.win = win ? 1 : ''; $('nameRow').hidden = !this.cloud; $('name').value = s.name; $('send').textContent = '올리기'; $('send').disabled = false; this.show('over');
  },
  async send() {
    const n = $('name').value.trim().slice(0, 10); if (!n) { $('name').focus(); return; } this.save.name = n; this.persist(); this.push(); $('send').disabled = true;
    try { const ref = this.db.doc('scores/' + this.uid), old = await ref.get(), sc = G.score; if (!old.exists || (+old.data().score || 0) < sc) await ref.set({ name: n, score: sc, stage: G.stage, best: G.best, diff: G.di, at: Date.now() }); $('send').textContent = '올렸습니다'; } catch (e) { $('send').disabled = false; $('send').textContent = '다시 시도'; }
  },
  async scores() {
    this.show('scores'); const s = this.save, L = $('list'); L.textContent = ''; $('mine').textContent = `내 최고 ${s.best.toLocaleString()}점 · 누적 ${s.kills.toLocaleString()}참 · 병풍 완성 ${s.wins}번`;
    if (!this.cloud) { note('기록은 이 기기의 브라우저에 저장됩니다.'); return; } note('불러오는 중');
    try { const q = await this.db.collection('scores').orderBy('score', 'desc').limit(20).get(); L.textContent = ''; if (!q.docs.length) note('아직 아무도 이름을 올리지 않았습니다. 첫 자리를 차지하세요.'); q.docs.forEach((d, i) => { const v = d.data(), li = document.createElement('li'), a = document.createElement('b'), b = document.createElement('span'), c = document.createElement('b'), m = document.createElement('small'); a.textContent = i + 1; b.textContent = String(v.name || '무명').slice(0, 10); m.textContent = `${label(+v.stage || 0)} · ${(DIFF[v.diff] || DIFF[1]).n}`; b.append(m); c.textContent = (+v.score || 0).toLocaleString(); li.append(a, b, c); L.append(li); }); } catch (e) { L.textContent = ''; note('순위를 불러오지 못했습니다. 잠시 뒤 다시 열어 주세요.'); }
    function note(t) { L.textContent = ''; const li = document.createElement('li'); li.style.display = 'block'; li.textContent = t; L.append(li); }
  },
  setup() { const s = this.save; if (s.kills < BRUSH[s.brush].need) s.brush = 0; $('brushes').innerHTML = BRUSH.map((b, i) => { const ok = s.kills >= b.need; return `<button data-b="${i}" aria-pressed="${s.brush === i}" ${ok ? '' : 'disabled'}>${b.n}<small>${ok ? b.d : b.lock + '에 열림'}</small></button>`; }).join(''); $('diffs').innerHTML = DIFF.map((d, i) => `<button data-d="${i}" aria-pressed="${s.diff === i}">${d.n}<small>${d.d}</small></button>`).join(''); this.show('setup'); },
  pause() { if (G.mode !== 'play' || G.end) return; drawP = null; G.mode = 'pause'; $('owned2').textContent = owned() || '아직 얻은 비급이 없습니다'; this.show('pause'); },
  mute(v) { this.save.mute = v; Snd.mute(v); this.persist(); $('bMute').textContent = $('pMute').textContent = v ? '소리 끔' : '소리 켬'; }
};
const label = s => { const l = s / 20 | 0, w = s % 5; return `${l ? `${l + 1}회차 ` : ''}${PAL[(s / 5 | 0) % 4].n} ${w === 4 ? '보스' : w + 1 + '막'}`; };
const owned = () => UPS.filter(u => U(u.id)).map(u => `${u.n} ${U(u.id)}`).join(' · ');
function stampSeal() { const x = W - 58, y = H - 78; pc.save(); pc.globalAlpha = .95; pc.fillStyle = '#d3301f'; pc.fillRect(x, y, 40, 56); pc.strokeStyle = '#fff6e4'; pc.lineWidth = 1.5; pc.strokeRect(x + 3.5, y + 3.5, 33, 49); pc.fillStyle = '#fff6e4'; pc.font = '19px "East Sea Dokdo",serif'; pc.textAlign = 'center'; pc.fillText('일필', x + 20, y + 25); pc.fillText('휘지', x + 20, y + 47); pc.restore(); }
function drawScreen() { const c = $('screen'), g = c.getContext('2d'); g.fillStyle = '#7b3322'; g.fillRect(0, 0, 1240, 700); for (let i = 0; i < 4; i++) { const x = i * 310, im = UI.panels[i]; g.fillStyle = '#efdfbf'; g.fillRect(x + 6, 14, 298, 672); if (im && (im.width || im.naturalWidth)) g.drawImage(im, 0, 0, im.width, im.height, x + 6, 14, 298, 672); else { g.fillStyle = '#7b332266'; g.font = '110px "East Sea Dokdo",serif'; g.textAlign = 'center'; const t = PAL[i].n; g.fillText(t, x + 155, 380); } const s = g.createLinearGradient(x, 0, x + 310, 0); s.addColorStop(0, i % 2 ? '#0003' : '#0000'); s.addColorStop(1, i % 2 ? '#0000' : '#0003'); g.fillStyle = s; g.fillRect(x, 0, 310, 700); } }

const tap = (id, f) => $(id).addEventListener('click', () => { Snd.init(); f(); });
tap('start', () => { Snd.tick(); UI.setup(); }); tap('resume', () => UI.resume()); tap('bHow', () => UI.show('how')); tap('bScores', () => UI.scores());
tap('bMute', () => UI.mute(!UI.save.mute)); tap('pMute', () => UI.mute(!UI.save.mute));
tap('go', () => { UI.save.run = null; UI.panels = [null, null, null, null]; UI.persist(); G.mode = 'title'; UI.show(null); newRun(UI.save.brush, UI.save.diff); UI.show(null); });
$('brushes').addEventListener('click', e => { const b = e.target.closest('[data-b]'); if (b && !b.disabled) { UI.save.brush = +b.dataset.b; Snd.tick(); UI.setup(); } });
$('diffs').addEventListener('click', e => { const b = e.target.closest('[data-d]'); if (b) { UI.save.diff = +b.dataset.d; Snd.tick(); UI.setup(); } });
$('cards').addEventListener('click', e => { const b = e.target.closest('[data-u]'); if (b) UI.take(b.dataset.u); });
tap('reroll', () => { if (G.rerolls > 0) { G.rerolls--; Snd.tick(); UI.pick(1); } });
tap('bPause', () => UI.pause()); tap('cont', () => { G.mode = 'play'; UI.show(null); if (G.tut) UI.tip(G.tut === 1 ? '적을 가로질러 선을 긋고, 손을 떼세요' : '이번엔 빙 둘러 그려 봉인하세요'); }); tap('quit', () => { UI.push(); UI.home(); });
tap('again', () => { if ($('again').dataset.win) UI.pick(); else UI.setup(); }); tap('send', () => UI.send());
tap('save', () => $('screen').toBlob(async b => { try { await UI.dl.save({ filename: '일필휘지_병풍.png', data: b }); $('save').textContent = '저장했습니다'; } catch (e) { $('save').textContent = '저장하지 못했습니다'; } setTimeout(() => $('save').textContent = '병풍 저장', 2500); }));
for (const b of document.querySelectorAll('[data-home]')) b.addEventListener('click', () => UI.home());
document.addEventListener('visibilitychange', () => { if (document.hidden) UI.pause(); Snd.suspend(document.hidden); });
addEventListener('keydown', e => { if (e.key === 'Escape' || e.key === 'p') { if (G.mode === 'play') UI.pause(); else if (G.mode === 'pause') $('cont').click(); } const n = +e.key; if (G.mode === 'pick' && n > 0 && n < 4) $('cards').children[n - 1]?.click(); });
UI.load(); UI.mute(UI.save.mute); resize(); UI.home(); requestAnimationFrame(frame); UI.connect();
if (document.fonts) document.fonts.load('40px "East Sea Dokdo"', '봉일필휘지연참').catch(() => {});
