// 小梅斯（math）：Papermorph 互動課的主持人（2026-12-01）
// 載入順序：lib/engine.js 之後（<script src="../meis.js"></script>）。
//
// 1. 題目卡、完成卡上的吉祥物換成小梅斯：答對開心跳起來，答錯皺眉冒汗，等作答時歪頭想。
// 2. 講解時，小梅斯站在畫面右下角：旁白在講它就張嘴講話，偶爾跳一下；出現題目卡時退場，由卡上的小梅斯接手。
// 3. 本節練習（全螢幕練習卡）：小梅斯站在右邊「檢查」按鈕上方，每一題隨機換個位置；等作答時思考，答錯皺眉，答對開心跳。
// 每一節可以在自己的 <script> 裡設定（都可以省略）：
//   window.MEIS = { side: 'left' };                     // 站到左下角（右下角有圖的節）
//   window.MEIS_BEATS = { wrap: 'point', balance: 'left', q1: 'off' };
//     某一步的表情：talk、point、think、happy、surprised、oops；left 是這一步站左下角；off 是這一步不出現
// 配色和影片投影版的小梅斯相同（飽和橘色、深橘描邊），影片和互動課是同一個樣子。
'use strict';

const MEIS_POSE = {
  idle:      { eye: 1, look: [0, 0], brow: 0, browY: 0, smile: .5, armL: 12, armR: -12, bubble: 0, sweat: 0, arc: 0, o: 0, tilt: 0 },
  talk:      { eye: 1, look: [0, 0], brow: 0, browY: 0, smile: .5, armL: 22, armR: -16, bubble: 0, sweat: 0, arc: 0, o: 0, tilt: 0 },
  point:     { eye: 1, look: [-6, -1], brow: 0, browY: -1, smile: .6, armL: 118, armR: -16, bubble: 0, sweat: 0, arc: 0, o: 0, tilt: 0 },
  think:     { eye: .9, look: [5, -7], brow: -6, browY: -3, smile: .15, armL: 10, armR: -20, bubble: 1, sweat: 0, arc: 0, o: 0, tilt: 6 },
  happy:     { eye: 1, look: [0, 0], brow: 6, browY: -4, smile: 1, armL: 145, armR: -145, bubble: 0, sweat: 0, arc: 1, o: 0, tilt: 0 },
  surprised: { eye: 1.25, look: [0, 0], brow: 10, browY: -9, smile: 0, armL: 70, armR: -70, bubble: 0, sweat: 0, arc: 0, o: 1, tilt: 0 },
  oops:      { eye: .95, look: [0, 2], brow: -14, browY: 0, smile: -.6, armL: 25, armR: -25, bubble: 0, sweat: 1, arc: 0, o: 0, tilt: -5 },
};

// 畫一隻小梅斯到 parent（SVG 的 <g>），原點在腳底中央，身高約 330。回傳 update(t, {pose, open, lift})。
function meisCreate(parent) {
  // 和 _教學影片/_工具_主持人/host.js 的 light 配色一致
  const C = { ink: '#2A1A10', body: '#F28C3A', edge: '#A9531A', belly: '#FFF6EA', cheek: '#F47C7C', star: '#F2B705', leaf: '#4FAF62', shadow: 'rgba(60,40,20,.18)', bubble: '#fff' };
  const NS = 'http://www.w3.org/2000/svg';
  const mk = (tag, a, p) => { const e = document.createElementNS(NS, tag); for (const k in a) e.setAttribute(k, a[k]); p.appendChild(e); return e; };
  const line = { fill: 'none', stroke: C.ink, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' };
  const root = mk('g', {}, parent);
  const shadow = mk('ellipse', { cx: 0, cy: 0, rx: 92, ry: 12, fill: C.shadow }, root);
  const fig = mk('g', {}, root);
  const footL = mk('ellipse', { cx: -40, cy: -10, rx: 28, ry: 14, fill: C.edge }, fig);
  const footR = mk('ellipse', { cx: 40, cy: -10, rx: 28, ry: 14, fill: C.edge }, fig);
  const arm = () => { const g = mk('g', {}, fig); mk('rect', { x: -13, y: 0, width: 26, height: 70, rx: 13, fill: C.body, stroke: C.edge, 'stroke-width': 4 }, g); return g; };
  const armL = arm(), armR = arm();
  mk('rect', { x: -104, y: -214, width: 208, height: 200, rx: 92, fill: C.body, stroke: C.edge, 'stroke-width': 5 }, fig);
  mk('ellipse', { cx: 0, cy: -112, rx: 76, ry: 66, fill: C.belly }, fig);
  const sprout = mk('g', {}, fig);
  mk('path', { d: 'M0,-212 C2,-232 -4,-246 4,-262', ...line, stroke: C.leaf, 'stroke-width': 7 }, sprout);
  mk('path', { d: 'M2,-238 C16,-252 30,-246 34,-236 C22,-232 12,-232 2,-238 Z', fill: C.leaf }, sprout);
  const star = mk('g', {}, sprout);
  mk('rect', { x: -5, y: -19, width: 10, height: 38, rx: 5, fill: C.star }, star);
  mk('rect', { x: -19, y: -5, width: 38, height: 10, rx: 5, fill: C.star }, star);
  mk('ellipse', { cx: -60, cy: -96, rx: 15, ry: 9, fill: C.cheek, opacity: .55 }, fig);
  mk('ellipse', { cx: 60, cy: -96, rx: 15, ry: 9, fill: C.cheek, opacity: .55 }, fig);
  const eyes = [-32, 32].map(cx => {
    const g = mk('g', {}, fig);
    const white = mk('ellipse', { cx: 0, cy: 0, rx: 19, ry: 23, fill: '#fff', stroke: C.ink, 'stroke-width': 3 }, g);
    const pupil = mk('circle', { cx: 0, cy: 2, r: 12, fill: C.ink }, g);
    const hi = mk('circle', { cx: -4, cy: -3, r: 4.5, fill: '#fff' }, g);
    const arc = mk('path', { d: 'M-15,4 Q0,-14 15,4', ...line, 'stroke-width': 5, opacity: 0 }, g);
    const brow = mk('path', { d: 'M-12,3 Q0,-4 12,3', ...line, 'stroke-width': 4.5 }, fig);
    return { cx, g, white, pupil, hi, arc, brow };
  });
  const mouth = mk('path', { fill: C.ink, stroke: C.ink, 'stroke-width': 4, 'stroke-linejoin': 'round' }, fig);
  const tongue = mk('ellipse', { cx: 0, cy: 0, rx: 8, ry: 4.5, fill: '#EE7F86' }, fig);
  const chin = mk('g', { opacity: 0 }, fig);
  mk('path', { d: 'M96,-112 Q70,-60 34,-66', ...line, stroke: C.edge, 'stroke-width': 30 }, chin);
  mk('path', { d: 'M96,-112 Q70,-60 34,-66', ...line, stroke: C.body, 'stroke-width': 22 }, chin);
  const sweat = mk('path', { d: 'M0,-14 C8,-2 8,6 0,8 C-8,6 -8,-2 0,-14 Z', fill: '#8FD3FF', stroke: '#4A9CD6', 'stroke-width': 2, opacity: 0 }, fig);
  const bubble = mk('g', { opacity: 0 }, root);
  mk('circle', { cx: 112, cy: -230, r: 7, fill: C.bubble, stroke: C.ink, 'stroke-width': 2.5 }, bubble);
  mk('circle', { cx: 134, cy: -260, r: 11, fill: C.bubble, stroke: C.ink, 'stroke-width': 2.5 }, bubble);
  mk('ellipse', { cx: 180, cy: -308, rx: 50, ry: 34, fill: C.bubble, stroke: C.ink, 'stroke-width': 3 }, bubble);
  const dots = [160, 180, 200].map(x => mk('circle', { cx: x, cy: -308, r: 6, fill: C.ink }, bubble));

  const lerp = (a, b, f) => a + (b - a) * f, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  let cur = { ...MEIS_POSE.idle, look: [0, 0] };
  return function update(t, { pose = 'idle', open = 0, lift = 0, showBubble = true } = {}) {
    const B = MEIS_POSE[pose] || MEIS_POSE.idle;
    for (const k in B) cur[k] = Array.isArray(B[k]) ? [lerp(cur[k][0], B[k][0], .2), lerp(cur[k][1], B[k][1], .2)] : lerp(cur[k], B[k], .2);   // 平滑換表情
    const q = cur, breathe = Math.sin(t * 2.2) * 3;
    fig.setAttribute('transform', `translate(0,${-lift}) rotate(${q.tilt + Math.sin(t * 1.3) * 2},0,-100) scale(1,${1 + breathe / 400})`);
    shadow.setAttribute('rx', 92 - lift * .7);
    const bp = (t + 1.3) % 3.7, blink = bp < .14 ? Math.abs(Math.cos(bp / .14 * Math.PI)) : 1;
    for (const [i, e] of eyes.entries()) {
      e.g.setAttribute('transform', `translate(${e.cx},-126) scale(${q.eye},${Math.max(.06, q.eye * blink)})`);
      e.pupil.setAttribute('cx', q.look[0]); e.pupil.setAttribute('cy', 2 + q.look[1]); e.pupil.setAttribute('r', pose === 'surprised' ? 8 : 12);
      e.hi.setAttribute('cx', q.look[0] - 4); e.hi.setAttribute('cy', q.look[1] - 3);
      for (const k of ['white', 'pupil', 'hi']) e[k].setAttribute('opacity', 1 - q.arc);
      e.arc.setAttribute('opacity', q.arc);
      e.brow.setAttribute('transform', `translate(${e.cx},${-166 + q.browY}) rotate(${q.brow * (i === 0 ? 1 : -1)})`);
    }
    const my = -88, w = 18 + q.smile * 6, curve = q.smile * 12, h = 3 + open * 20 + q.o * 16;
    mouth.setAttribute('d', q.o > .5 && open < .2 ? `M0,${my - 10} a10,13 0 1,0 0.1,0 Z` : `M${-w},${my} Q0,${my + curve} ${w},${my} Q0,${my + curve + h} ${-w},${my} Z`);
    tongue.setAttribute('cy', my + curve * .5 + h * .55); tongue.setAttribute('opacity', clamp((h - 10) / 10) * (q.o > .5 ? 0 : 1));
    const swing = open > .05 && pose === 'talk' ? Math.sin(t * 4) * 8 : 0;
    armL.setAttribute('transform', `translate(-96,-112) rotate(${q.armL + swing})`);
    armR.setAttribute('transform', `translate(96,-112) rotate(${q.armR})`); armR.setAttribute('opacity', 1 - q.bubble);
    
    sprout.setAttribute('transform', `rotate(${Math.sin(t * 2.6) * 6 + (pose === 'happy' ? Math.sin(t * 9) * 8 : 0)},0,-212)`);
    star.setAttribute('transform', `translate(4,-270) rotate(${t * 25 % 360})`);
    chin.setAttribute('opacity', q.bubble); bubble.setAttribute('opacity', showBubble ? q.bubble : 0);
    dots.forEach((c, i) => c.setAttribute('opacity', .35 + .65 * (Math.sin(t * 5 - i * .9) > 0 ? 1 : .2)));
    sweat.setAttribute('transform', `translate(78,${-170 + Math.sin(t * 3) * 3})`); sweat.setAttribute('opacity', q.sweat);
  };
}

(() => {
  const NS = 'http://www.w3.org/2000/svg';
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const live = new Set();   // 目前畫面上的小梅斯：{ svg, update, kind, since, last }
  const now = () => performance.now() / 1000;

  // ---- 1. 卡片上的吉祥物 → 小梅斯 ----
  function adopt(svg) {
    if (svg._meis) return;
    svg._meis = true;
    const w = parseFloat(svg.getAttribute('width')) || 100;
    const height = w * 1.05, width = height * .86;
    svg.replaceChildren();
    svg.setAttribute('viewBox', '-150 -345 300 355');
    svg.setAttribute('width', width); svg.setAttribute('height', height);
    svg.classList.add('meis');
    const g = document.createElementNS(NS, 'g'); svg.append(g);
    live.add({ svg, update: meisCreate(g), kind: 'card', state: '', since: now() });
  }
  new MutationObserver(ms => { for (const m of ms) for (const n of m.addedNodes) if (n.nodeType === 1) {
    if (n.matches?.('svg.mascot')) adopt(n); n.querySelectorAll?.('svg.mascot').forEach(adopt);
  } }).observe(document.documentElement, { childList: true, subtree: true });
  document.querySelectorAll('svg.mascot').forEach(adopt);

  // ---- 2. 講解時站在畫面角落的小梅斯 ----
  let host = null;
  function makeHost() {
    const stage = document.getElementById('stage');   // 舞台本身是 <svg>，小梅斯是它裡面的一個 <g>，換頁重畫時不會被清掉
    if (!stage) return;
    const svg = document.createElementNS(NS, 'g');
    svg.setAttribute('class', 'meis-host');
    svg.style.transition = 'opacity .35s';
    const inner = document.createElementNS(NS, 'g');
    svg.append(inner);
    stage.append(svg);
    host = { svg, update: meisCreate(inner), kind: 'stage', hop: 0, nextHop: now() + 5, x: null };
  }

  const speaking = () => !!(typeof P !== 'undefined' && P.audio && P.playing && !P.audio.paused && !P.audio.ended && P.audio.currentTime > 0);
  // BEATS 是各節用 const 宣告的，不在 window 上，所以用 typeof 檢查
  const beatId = () => (typeof BEATS !== 'undefined' && typeof P !== 'undefined' && BEATS[P.i]) ? BEATS[P.i].id : null;
  let mouthT = 0;

  function frame() {
    const t = now();
    for (const m of [...live]) {
      if (!m.svg.isConnected) { live.delete(m); continue; }
      const cl = m.svg.classList;
      const pose = cl.contains('happy') ? 'happy' : cl.contains('oops') ? 'oops' : m.svg.closest('.quiz') ? 'think' : 'idle';
      if (pose !== m.state) { m.state = pose; m.since = t; }
      const s = t - m.since;
      const lift = pose === 'happy' ? Math.abs(Math.sin(Math.min(s, 1.1) / 1.1 * Math.PI * 2)) * 34 : 0;
      m.update(t, { pose, lift, showBubble: false });
    }
    if (!host) makeHost();
    if (host) {
      const card = document.querySelector('.card.quiz, .card.fin');
      const practice = card && card.matches('.card.quiz.screen') ? card : null;
      const id = beatId(), want = (window.MEIS_BEATS || {})[id];
      const cover = document.getElementById('cover');
      const show = (!card || practice) && want !== 'off' && !(cover && !cover.hidden);
      if (host.svg.parentNode !== document.getElementById('stage')) document.getElementById('stage')?.append(host.svg);
      host.svg.style.opacity = show ? 1 : 0;
      const talk = speaking();
      if (talk) mouthT += 1 / 60;
      const open = talk ? Math.max(0, .35 + .35 * Math.sin(mouthT * 11) + .25 * Math.sin(mouthT * 23 + 1)) : 0;
      // 偶爾跳一下（沒有在指東西、思考時）
      if (!reduce && t > host.nextHop && !document.querySelector('.card.quiz.screen .fb.no') && (!want || ['talk', 'happy', 'left'].includes(want))) { host.hop = t; host.nextHop = t + 6 + Math.random() * 7; }
      const hs = t - host.hop, lift = hs < .55 ? Math.sin(hs / .55 * Math.PI) * 40 : 0;
      let tx, ty = SH - 22, pose;
      if (practice) {
        // 題目放大後（practice.css）放不下（例如四個長選項）：一格一格縮小，直到不用捲動
        const pb = practice.querySelector(':scope > .body');
        if (pb && pb.scrollHeight > pb.clientHeight + 1) { const z = parseFloat(getComputedStyle(pb).zoom) || 1; if (z > 1.05) pb.style.setProperty('zoom', Math.max(1, z - .1).toFixed(2), 'important'); }
        // 本節練習：每一題（每一張卡）隨機選一個位置，站在「檢查」按鈕上方的空白處
        if (host.card !== practice) { host.card = practice; host.px = SW - 175 + (Math.random() - .5) * 110; host.pSince = t; host.fbState = ''; }
        const fb = practice.querySelector('.fb'), st = fb && fb.classList.contains('ok') ? 'happy' : fb && fb.classList.contains('no') ? 'oops' : 'think';
        if (st !== host.fbState) { host.fbState = st; host.pSince = t; if (st === 'happy') host.hop = t; }
        tx = host.px; ty = SH - 118; pose = st;
      } else {
        host.card = null;
        const left = want === 'left' || (window.MEIS || {}).side === 'left';
        tx = left ? 110 : SW - 110;
        pose = want && !['off', 'left'].includes(want) ? want : talk ? 'talk' : 'idle';
      }
      const jump = practice && host.fbState === 'happy' && t - host.pSince < 1.2 ? Math.abs(Math.sin((t - host.pSince) / 1.2 * Math.PI * 2)) * 45 : 0;
      host.x = host.x == null || host.svg.style.opacity === '0' ? tx : host.x + (tx - host.x) * .08;   // 換位置時滑過去
      host.y = host.y == null || host.svg.style.opacity === '0' ? ty : host.y + (ty - host.y) * .08;
      host.svg.setAttribute('transform', `translate(${host.x},${host.y}) scale(${practice ? .5 : .42})`);
      host.update(t, { pose, open: practice ? 0 : open, lift: Math.max(lift, jump), showBubble: !practice });
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();
