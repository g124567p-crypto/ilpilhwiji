'use strict';
// 소리: 가야금(카플러스-스트롱), 장구, 징을 합성하고 장단을 실시간으로 연주
const Snd = (() => {
  let ac, out, mus, fx, rev, noise, timer, next = 0, step = 0, muted = false, mood = 0, key = 0, lastN = 4; const cache = {};
  const SC = [[0, 2, 5, 7, 9], [0, 2, 4, 7, 9], [0, 3, 5, 7, 10], [0, 1, 5, 7, 8]], ROOT = [50, 52, 48, 45];
  const hz = m => 440 * 2 ** ((m - 69) / 12);
  const deg = d => { const s = SC[key], o = Math.floor(d / 5); return ROOT[key] + 12 + o * 12 + s[((d % 5) + 5) % 5]; };
  function pluckBuf(m) {
    if (cache[m]) return cache[m];
    const sr = ac.sampleRate, n = Math.round(sr / hz(m)), len = sr * 1.7 | 0, b = ac.createBuffer(1, len, sr), d = b.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * .8;
    for (let i = 1; i < n; i++) d[i] = d[i] * .55 + d[i - 1] * .45;
    const k = m > 74 ? .993 : .9965;
    for (let i = n + 1; i < len; i++) d[i] = (d[i - n] + d[i - n - 1]) * .5 * k;
    for (let i = 0; i < 2000; i++) d[len - 1 - i] *= i / 2000;
    return cache[m] = b;
  }
  function init() {
    if (ac) { if (ac.state === 'suspended') ac.resume(); return; }
    const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
    try {
      ac = new C(); out = ac.createDynamicsCompressor(); const master = ac.createGain(); master.gain.value = muted ? 0 : .8; Snd.master = master; out.connect(master); master.connect(ac.destination);
      mus = ac.createGain(); mus.gain.value = .5; mus.connect(out); fx = ac.createGain(); fx.gain.value = .8; fx.connect(out);
      const sr = ac.sampleRate, ir = ac.createBuffer(2, sr * 1.8, sr); for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 3; }
      rev = ac.createConvolver(); rev.buffer = ir; const rg = ac.createGain(); rg.gain.value = .22; rev.connect(rg); rg.connect(out);
      noise = ac.createBuffer(1, sr, sr); const nd = noise.getChannelData(0); for (let i = 0; i < sr; i++) nd[i] = Math.random() * 2 - 1;
      next = ac.currentTime + .1; timer = setInterval(sched, 40); if (ac.state === 'suspended') ac.resume();
    } catch (e) { ac = null; }
  }
  function pluck(m, t, v, bus = mus, bend = 0) { const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = pluckBuf(m); g.gain.value = v; if (bend) { s.playbackRate.setValueAtTime(2 ** (-bend / 12), t); s.playbackRate.linearRampToValueAtTime(1, t + .12); } s.connect(g); g.connect(bus); g.connect(rev); s.start(t); }
  function drum(t, f, v, d, bus = mus) { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.setValueAtTime(f * 1.9, t); o.frequency.exponentialRampToValueAtTime(f, t + .06); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + d); o.connect(g); g.connect(bus); o.start(t); o.stop(t + d); }
  function nz(t, f0, f1, v, d, type = 'bandpass', q = 1, bus = fx) { const s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noise; b.type = type; b.Q.value = q; b.frequency.setValueAtTime(f0, t); b.frequency.exponentialRampToValueAtTime(f1, t + d); g.gain.setValueAtTime(.001, t); g.gain.linearRampToValueAtTime(v, t + d * .15); g.gain.exponentialRampToValueAtTime(.001, t + d); s.connect(b); b.connect(g); g.connect(bus); s.start(t, Math.random() * .4, d + .05); }
  function gong(t, v) { for (const [k, a] of [[1, 1], [1.48, .5], [2.09, .4], [2.9, .2]]) { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.setValueAtTime(98 * k * .97, t); o.frequency.linearRampToValueAtTime(98 * k, t + .3); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v * a, t + .02); g.gain.exponentialRampToValueAtTime(.001, t + 3 / k ** .5); o.connect(g); g.connect(fx); g.connect(rev); o.start(t); o.stop(t + 3.1); } }
  // 12박 자진모리 꼴. 덩 = 저음+채, 쿵 = 저음, 덕 = 채
  const LOW = [1, 0, 0, 0, 0, 0, .8, 0, 0, 0, .6, 0], HI = [.9, 0, 0, .6, 0, .4, 0, 0, .8, .6, 0, .4], LOW2 = [1, 0, .5, 0, .7, 0, 1, 0, .5, 0, .8, .4], HI2 = [.9, .3, .6, .9, .3, .6, .9, .3, .8, .9, .5, .7];
  function sched() {
    if (!ac || ac.state !== 'running') return;
    if (next < ac.currentTime - .3) next = ac.currentTime + .05;
    const dt = [.215, .165, .135][mood];
    while (next < ac.currentTime + .15) {
      const i = step % 12, bar = step / 12 | 0, t = next;
      if (mood) { const L = mood > 1 ? LOW2 : LOW, H = mood > 1 ? HI2 : HI; if (L[i]) drum(t, 62, L[i] * .75, .3); if (H[i]) nz(t, 2600, 1700, H[i] * .22, .06, 'bandpass', 2, mus); }
      if (i === 0) pluck(ROOT[key] + (bar % 4 === 2 ? 7 : bar % 4 === 3 ? 5 : 0) - (ROOT[key] > 47 ? 12 : 0), t, .7);
      const p = mood === 0 ? [.75, 0, 0, .4, 0, 0, .6, 0, .2, .4, 0, 0][i] : [.85, 0, .3, .6, 0, .4, .75, .1, .35, .6, .1, .35][i];
      if (Math.random() < p) { lastN = clamp(lastN + [-2, -1, -1, 1, 1, 2, 3, -3][Math.random() * 8 | 0], 0, 11); if (i === 0 && bar % 2 === 0) lastN = Math.random() < .5 ? 5 : 0; pluck(deg(lastN), t, rnd(.3, .5), mus, Math.random() < .22 ? 2 : 0); if (Math.random() < .12) pluck(deg(lastN + 2), t + .04, .25); }
      next += dt; step++;
    }
  }
  const on = f => (...a) => { if (ac && ac.state === 'running' && !muted) f(ac.currentTime, ...a); };
  const S = {
    init, music(m, k) { mood = m; if (k !== undefined) key = k; },
    mute(v) { muted = v; if (S.master) S.master.gain.value = v ? 0 : .8; }, get muted() { return muted; },
    suspend(v) { if (ac) v ? ac.suspend() : ac.resume(); },
    slash: on((t, l) => { nz(t, 900, 5200, .55, .12 + l * .2, 'bandpass', .9); nz(t, 300, 140, .5, .14, 'lowpass'); }),
    draw: on(t => nz(t, 500, 900, .12, .09, 'bandpass', 2)),
    kill: on((t, n) => { pluck(deg(Math.min(5 + n, 17)), t, .75, fx); nz(t, 1800, 300, .25, .12); }),
    hit: on(t => { nz(t, 3200, 900, .4, .07); drum(t, 170, .4, .1, fx); }),
    clang: on(t => { for (const f of [1250, 1870, 2710]) { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = f; g.gain.setValueAtTime(.12, t); g.gain.exponentialRampToValueAtTime(.001, t + .3); o.connect(g); g.connect(fx); o.start(t); o.stop(t + .3); } }),
    hurt: on(t => { drum(t, 55, 1, .4, fx); nz(t, 700, 90, .8, .3, 'lowpass'); }),
    boom: on(t => { drum(t, 42, 1, .5, fx); nz(t, 1400, 60, .8, .45, 'lowpass'); }),
    seal: on(t => { drum(t, 90, .9, .22, fx); pluck(deg(5), t, .6, fx); pluck(deg(7), t + .05, .6, fx); pluck(deg(10), t + .1, .7, fx); }),
    shot: on(t => nz(t, 900, 1700, .16, .1, 'bandpass', 5)),
    warn: on(t => pluck(deg(0), t, .5, fx, 3)),
    gong: on(t => gong(t, .35)),
    pick: on(t => [5, 7, 9, 12].forEach((d, i) => pluck(deg(d), t + i * .06, .55, fx))),
    tick: on(t => pluck(deg(7), t, .35, fx)),
    win: on(t => { gong(t, .35);[5, 7, 8, 10, 12, 15].forEach((d, i) => pluck(deg(d), t + i * .12, .6, fx)); }),
    lose: on(t => { gong(t, .3);[7, 5, 3, 0].forEach((d, i) => pluck(deg(d), t + i * .25, .55, fx, 1)); })
  };
  return S;
})();
