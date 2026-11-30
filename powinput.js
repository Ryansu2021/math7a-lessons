// 指數答題框（2026-11-30）：答案可以寫成「底數＋指數」，例如 2³、100³。
// 載入順序：lib/engine.js 之後、各節的 <script> 之前（<script src="../powinput.js"></script>）。
//
// 用法：把 blanks 換成 powBlanks，答案框寫 { pow: ['2', '3'] }（底數、指數）；一般的 { box: '8' } 照樣可以混用。
//   { pow: ['2', '3'] }                 看值：填 2³ 或 8 都算對（指數框空著就是一般的數）
//   { pow: ['5', '7'], form: 'pow' }    要寫成指數形式：值要對，而且指數要填 2 以上（5⁷ 對，78125 不算）
//   { pow: ['5', '7'], exact: true }    底數、指數都要和答案一樣
// 操作：在底數框打 ^ 或按 ↑ 跳到指數框；指數框按 ↓、或在空的指數框按 Backspace 回到底數框。
// 列的 why、hint、fx（solWork）和 blanks 一樣。名稱都以 pow 開頭，避開引擎的保留名稱。
'use strict';

(() => {
  const css = `
.pw { display: inline-flex; align-items: flex-start; margin: 0 6px; vertical-align: -6px; }
.pw .box.base { margin: 0; }
.pw .box.exp { height: 36px; margin: -16px 0 0 4px; padding: 0 4px; font-size: 24px; border-bottom-width: 2px; }`;
  const s = document.createElement('style');
  s.textContent = css;
  document.head.append(s);
})();

// 整數次方的精確值：[分子, 分母]（BigInt）；指數要是 0～40 的整數
function powValue(base, exp) {
  const b = rat(base);
  if (!b) return null;
  let n = BigInt(b[0]), d = BigInt(b[1]);
  if (exp === undefined || String(exp).trim() === '') return [n, d];
  const e = String(exp).trim();
  if (!/^\d{1,2}$/.test(e) || Number(e) > 40) return null;
  const k = BigInt(e);
  if (n === 0n && k === 0n) return null;   // 0 的 0 次方沒有意義
  return [n ** k, d ** k];
}
const powSame = (a, b) => !!a && !!b && a[0] * b[1] === b[0] * a[1];

const powBlanks = rowsIn => (body, api) => {
  const all = [];
  const mkBox = (ans, cls, width) => {
    const b = h('input', 'box' + (cls ? ' ' + cls : ''));
    Object.assign(b, { type: 'text', inputMode: cls === 'exp' ? 'numeric' : 'decimal', autocomplete: 'off', spellcheck: false });
    b.setAttribute('aria-label', cls === 'exp' ? '指數' : cls === 'base' ? '底數' : translate('answerBox'));
    b.dataset.ans = ans;
    b.style.width = `${width}ch`;
    b.addEventListener('input', () => { b.style.width = `${Math.max(width, b.value.length + (cls === 'exp' ? 1.6 : 2))}ch`; });
    all.push(b);
    return b;
  };
  const rows = rowsIn.map(it => {
    const line = h('div', 'bline'), mark = h('span', 'mark'), why = h('div', 'why');
    let run = [];
    const flush = () => { if (run.length) line.append(mathEl(run, 34)); run = []; };
    const slots = [];   // { kind: 'box', b } 或 { kind: 'pow', base, exp, p }
    for (const p of it.parts) {
      if (p && p.pow) {
        flush();
        const [ab, ae] = p.pow.map(String);
        const base = mkBox(ab, 'base', Math.max(3, ab.length + 2)), exp = mkBox(ae, 'exp', Math.max(2.4, ae.length + 1.6));
        base.addEventListener('keydown', e => {
          if (e.key === '^' || (e.key === 'ArrowUp' && !e.shiftKey)) { e.preventDefault(); exp.focus(); exp.select(); }
        });
        exp.addEventListener('keydown', e => {
          if (e.key === 'ArrowDown' || (e.key === 'Backspace' && !exp.value)) { e.preventDefault(); base.focus(); }
          if (e.key === '^') e.preventDefault();
        });
        line.append(h('span', 'pw', [base, exp]));
        slots.push({ kind: 'pow', base, exp, p });
      } else if (p && p.box !== undefined) {
        flush();
        const b = mkBox(String(p.box), '', Math.max(2, String(p.box).length) + 2);
        if (p.lowest) b.dataset.lowest = '1';
        line.append(b);
        slots.push({ kind: 'box', b });
      } else run.push(p);
    }
    flush();
    line.append(mark);
    body.append(h('div', 'brow', [line, why]));
    return { it, slots, mark, why, played: false };
  });
  body.classList.add('blanks');
  const single = rows.length === 1;
  const paint = (els, good) => els.forEach(b => { b.classList.toggle('good', good); b.classList.toggle('bad', !good); });
  const judgeSlot = sl => {
    if (sl.kind === 'box') {
      const want = rat(sl.b.dataset.ans), got = rat(sl.b.value);
      const good = !!got && !!want && BigInt(got[0]) * BigInt(want[1]) === BigInt(want[0]) * BigInt(got[1]) && (!sl.b.dataset.lowest || lowest(got));
      paint([sl.b], good);
      return good;
    }
    const { base, exp, p } = sl;
    const want = powValue(p.pow[0], p.pow[1]), got = powValue(base.value, exp.value);
    const value = powSame(got, want), e = exp.value.trim();
    let good = value;
    if (good && p.form === 'pow') good = /^\d+$/.test(e) && Number(e) >= 2;
    if (good && p.exact) good = powSame(powValue(base.value), powValue(p.pow[0])) && Number(e) === Number(p.pow[1]);
    paint([base, exp], good);
    sl.formOnly = value && !good;   // 值對了，只是沒寫成要的指數形式
    return good;
  };
  const POW_FORM_HINT = '值是對的，請寫成指數形式：底數填在大框，指數填在右上的小框。';
  const rowHint = r => r.slots.some(s => s.formOnly) ? POW_FORM_HINT : r.it.hint ?? r.it.why;
  const judge = r => {
    const ok = r.slots.map(judgeSlot).every(Boolean);
    r.mark.className = 'mark ' + (ok ? 'good' : 'bad');
    r.mark.textContent = ok ? '✓' : '✗';
    r.why.replaceChildren(ok || single ? '' : rich(rowHint(r), 20));
    if (ok && !r.played) { r.played = true; r.it.fx?.(); }
    return ok;
  };
  requestAnimationFrame(() => { if (P.started) all[0]?.focus({ preventScroll: true }); });
  const hasPow = rows.some(r => r.slots.some(s => s.kind === 'pow'));
  return {
    check() {
      const right = rows.filter(judge).length, done = right === rows.length;
      const msg = single ? (done ? rows[0].it.why : rowHint(rows[0]))
        : done ? [] : [translate('rowsRight', { r: right, n: rows.length })];
      api.grade(done, msg, { right, total: rows.length });
    },
    reveal() {
      for (const r of rows) {
        for (const sl of r.slots) {
          const fill = b => { b.value = b.dataset.ans.replace('-', '−'); };
          if (sl.kind === 'box') fill(sl.b); else { fill(sl.base); fill(sl.exp); }
        }
        judge(r);
        if (!single) r.why.replaceChildren(rich(r.it.why, 20));
      }
      return single ? rows[0].it.why : translate('numbersShown');
    },
    lock() { all.forEach(b => { b.disabled = true; }); },
    hint: [translate('hintTypeNumber'), ...(hasPow ? [kbd('^'), '跳到指數，'] : []),
      kbd('Tab'), translate('hintNextBox'), kbd('Enter'), translate('hintCheck'), kbd('Esc'), translate('hintLeaveBox')],
  };
};
