// 解法板（2026-11-30）：學生答對、或按「看答案」之後，在舞台的空白處逐行寫出完整解法。
// 載入順序：lib/engine.js 之後、各節的 <script> 之前（<script src="../solve.js"></script>）。
//
// 用法
//   blanks 的一列：{ parts, why, hint, fx: solWork([...步驟]) }
//   多列題目分欄：fx: solWork([...], { col: 0, of: 2 })、fx: solWork([...], { col: 1, of: 2 })
//   choice：choice(opts, right, why, wrongWhys, solWork([...]))
//
// 步驟（由上往下，一步一步出現）
//   [parts]                         一行算式（M 的 parts：字串、F(n, d)、E(k)）
//   { m: [parts], note, c, ok }     note：算式上方的小字說明；c：顏色；ok：最後答案（框起來、打勾）
//   { t: '中文說明', c }             一行文字
//   { div: [[2, 126], [3, 63], [null, 7]], dc, note }   短除法；一列可以有好幾個數 [2, 60, 90]；dc：除數顏色
//
// 全部名稱以 sol 開頭，避開引擎的保留名稱。
'use strict';

const SOL = { size: 42, gap: 48, pad: 28, step: .8 };

// 舞台座標下，題目卡留下的空白區（x0, y0, x1, y1）
function solRegion() {
  const st = document.getElementById('stage').getBoundingClientRect(), k = st.width / SW;
  const Y = v => (v - st.top) / k, X = v => (v - st.left) / k;
  const c = document.querySelector('.card.quiz');
  if (!c) return [60, 40, SW - 60, SH * .6];
  const r = c.getBoundingClientRect();
  if (c.classList.contains('screen')) {
    // 全螢幕練習：題目、作答列、回饋的下方；右下角的「繼續」按鈕不蓋到
    let top = 0;
    for (const e of c.querySelectorAll('.head, .body, .fb')) { const b = e.getBoundingClientRect(); if (b.height) top = Math.max(top, Y(b.bottom)); }
    const fb = c.querySelector('.fb');
    if (fb && !fb.textContent.trim()) top += 44;   // 回饋文字等一下才會出現
    let x1 = SW - 70;
    const acts = c.querySelector('.acts');
    if (acts) { const b = acts.getBoundingClientRect(); if (b.height && Y(b.top) < SH - 40) x1 = Math.min(x1, X(b.left) - 24); }
    if (typeof meisCreate === 'function') x1 = Math.min(x1, SW - 300);   // 右邊留給小梅斯（meis.js）
    return [70, top + 14, x1, SH - 30];
  }
  if (c.classList.contains('band')) return [60, 34, SW - 60, Y(r.top) - 18];
  // 側邊卡：卡片左邊
  return [60, 40, X(r.left) - 24, SH - 40];
}

// 共用的解法板（同一題各列共用）
function solBoard(of) {
  const q = S.q || qlayer();
  if (q._sol && q._sol.of === of) return q._sol;
  // 全螢幕練習：題目平常放大（practice.css），解法出現時縮回一些，讓出空間給解法板
  const pb = document.querySelector('.card.quiz.screen > .body');
  if (pb) { pb.style.removeProperty('zoom'); pb.classList.add('solving'); }
  const [x0, y0, x1, y1] = solRegion();
  const g = G(q, { o: 0 });
  mk('rect', { x: x0, y: y0, width: x1 - x0, height: y1 - y0, rx: 22, fill: 'var(--sol-bg, #fffdf6)', stroke: COL.faint, 'stroke-width': 2 }, g);
  T(g, '完整解法', { x: x0 + SOL.pad, y: y0 + 38, size: 24, weight: 700, fill: COL.task });
  fx(g, { o: 1 }, 0, .35);
  const top = y0 + 58, w = (x1 - x0 - SOL.pad * 2 - SOL.gap * (of - 1)) / of;
  q._sol = { of, g, x0, top, w, h: y1 - top - SOL.pad * .6, cols: [], wraps: [], side: !!document.querySelector('.card.quiz.screen') };
  for (let i = 0; i < of; i++) q._sol.cols.push(x0 + SOL.pad + i * (w + SOL.gap));
  return q._sol;
}

const solHasFrac = parts => parts.some(p => p && typeof p === 'object' && p.f);

// 一欄的內容：畫好（全部 o: 0）之後量大小，再縮到放得下。
// 全螢幕練習的解法板比較矮：短除法放左邊，後面的算式接在它右邊。
function solColumn(b, col, steps, title) {
  const wrap = G(b.g, { x: b.cols[col], y: b.top });
  const items = [];   // [elements, delay]
  let x = 0, y = 0, n = 0;
  const add = els => { if (els.length) items.push([els, .35 + n * SOL.step]); };
  const place = (e, gap = 10) => {   // 元素靠左放在 x，上緣放在 y
    const bb = e.getBBox();
    put(e, { x, y: st(e).y + y - bb.y });
    y += bb.height + gap;
    return e;
  };
  if (title) add([place(T(wrap, title, { size: 24, weight: 700, fill: COL.dim, o: 0 }), 8)]);
  for (const s0 of steps) {
    const s = Array.isArray(s0) ? { m: s0 } : s0;
    const els = [];
    if (s.note) els.push(place(T(wrap, s.note, { size: 24, fill: COL.task, weight: 600, o: 0 }), 4));
    if (s.t) els.push(place(T(wrap, s.t, { size: 28, fill: s.c || COL.chalk, o: 0 }), 12));
    if (s.m) {
      const size = SOL.size * (solHasFrac(s.m) ? 1.3 : 1);
      const e = M(wrap, s.m, { size, fill: s.c || (s.ok ? COL.task : COL.chalk), anchor: 'start', o: 0 });
      place(e, solHasFrac(s.m) ? 16 : 12);
      els.push(e);
      if (s.ok) {
        const bb = e.getBBox(), xx = st(e).x, yy = st(e).y;
        const fr = mk('rect', { x: xx + bb.x - 10, y: yy + bb.y - 6, width: bb.width + 20, height: bb.height + 12, rx: 12, fill: 'none', stroke: COL.task, 'stroke-width': 3 }, G(wrap, { o: 0 }));
        const ck = T(wrap, '✓', { x: xx + bb.x + bb.width + 24, y: yy + bb.y + bb.height * .8, size: 40, weight: 700, fill: COL.good, o: 0 });
        els.push(fr.parentNode, ck);
      }
    }
    if (s.div) {
      add(els); if (els.length) n += .6;   // 說明先出現
      const sz = 38, dy = sz * 1.45, dx = sz * 2.1, top = y, g = G(wrap, { x, y });
      const rows = s.div, last = rows.length - 1;
      rows.forEach(([d, ...v], k) => {
        const yy = k * dy + sz * .8, re = [];
        v.forEach((u, j) => re.push(M(g, [String(u)], { x: 80 + j * dx, y: yy, size: sz, o: 0, fill: k === last ? (s.lc || COL.chalk) : COL.chalk })));
        if (d != null) {
          re.push(M(g, [String(d)], { x: 18, y: yy, size: sz, o: 0, fill: s.dc || COL.task }));
          re.push(path(g, `M44 ${yy - sz * .78}V${yy + sz * .3}H${80 + (v.length - 1) * dx + sz * .9}`, { stroke: COL.chalk, 'stroke-width': 2.5, fill: 'none' }, { o: 0 }));
        }
        items.push([re, .35 + n * SOL.step + k * .45]);
      });
      n += rows.length * .55;   // 短除法佔的時間比一行長
      if (b.side) {   // 後面的算式接在短除法右邊
        const gb = g.getBBox();
        x += gb.x + gb.width + 56;
        y = top + 10;
      } else y += rows.length * dy + 14;
      continue;
    }
    add(els);
    n++;
  }
  // 空間夠就放大一點（投影時後排也看得清楚），最多 1.4 倍；太寬或太高就縮小。
  // 同一題的各欄用同一個比例，字才會一樣大。
  const bb = wrap.getBBox(), W = Math.max(1, bb.x + bb.width), H = Math.max(1, bb.y + bb.height);
  b.wraps.push({ wrap, col, W, k: Math.min(1.4, b.w / W, b.h / H) });
  const k = Math.min(...b.wraps.map(o => o.k));
  // 整塊放在欄的中間（每一行仍靠左對齊）
  for (const o of b.wraps) put(o.wrap, { s: k, x: b.cols[o.col] + Math.max(0, (b.w - o.W * k) / 2) });
  for (const [els, t] of items) for (const e of els) if (e) fx(e, { o: 1 }, t, .45);
}

// 交給 blanks 的 fx 或 choice 的 onRight
function solWork(steps, { col = 0, of = 1, title } = {}) {
  return () => {
    // 等題目卡把回饋、各列說明更新完，再量空白區；這段時間內已經離開這一題就不畫
    const card = document.querySelector('.card.quiz');
    setTimeout(() => {
      if (!card || !card.isConnected) return;
      const b = solBoard(of);
      if (b['c' + col]) return;
      b['c' + col] = true;
      solColumn(b, col, steps, title ?? (of > 1 ? `第 ${col + 1} 題` : null));
    }, 60);
  };
}
