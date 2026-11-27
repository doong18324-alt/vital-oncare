import { round } from '../ui.js';

function layout(n) {
  const pts = [];
  let guard = 0;
  while (pts.length < n && guard++ < 5000) {
    const p = { x: 10 + Math.random() * 80, y: 8 + Math.random() * 84 };
    if (pts.every(q => Math.hypot((p.x - q.x), (p.y - q.y) * 0.75) > 14)) pts.push(p);
  }
  return pts.length === n ? pts : layout(n);
}

export function run(root, ctx) {
  const N = 25;
  let next = 1, errors = 0, t0 = null, timer = null;
  const cleanup = () => clearInterval(timer);
  const pts = layout(N);
  root.innerHTML = `
  <div class="card"><p class="muted">1부터 ${N}까지 숫자를 순서대로 최대한 빨리 누릅니다. 1을 누르는 순간 시간이 시작됩니다. 틀리면 빨간색으로 표시되고 다시 맞는 숫자를 누르면 됩니다.</p></div>
  <div class="row" style="justify-content:space-between;margin-bottom:8px"><b id="t">0.0초</b><span class="muted" id="e">오류 0</span></div>
  <div class="tmt" id="board">${pts.map((p, i) => `<button data-n="${i + 1}" style="left:${p.x}%;top:${p.y}%">${i + 1}</button>`).join('')}</div>`;
  root.querySelector('#board').addEventListener('pointerdown', e => {
    const b = e.target.closest('button'); if (!b) return;
    const n = Number(b.dataset.n);
    if (n === next) {
      if (n === 1) { t0 = performance.now(); timer = setInterval(() => root.querySelector('#t').textContent = ((performance.now() - t0) / 1000).toFixed(1) + '초', 100); }
      b.classList.add('ok'); next++;
      if (next > N) {
        clearInterval(timer);
        const time = round((performance.now() - t0) / 1000, 1);
        ctx.save({ metrics: { time, errors }, flags: [{ domain: 'cognition', level: 'note', text: `선 잇기 A형 ${time}초, 오류 ${errors}회 (디지털판, 종이 검사 규준과 직접 비교 불가)` }], summary: `TMT-A ${time}초, 오류 ${errors}` });
      }
    } else if (!b.classList.contains('ok')) {
      errors++; root.querySelector('#e').textContent = `오류 ${errors}`;
      b.classList.add('err'); setTimeout(() => b.classList.remove('err'), 400);
    }
  });
  return cleanup;
}
