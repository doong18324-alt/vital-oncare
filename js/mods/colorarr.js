const N = 15;
const hue = i => 300 - i * (300 / N);

export function run(root, ctx) {
  const caps = Array.from({ length: N }, (_, i) => i + 1);
  const shuffled = caps.slice().sort(() => Math.random() - 0.5);
  const order = [];
  const col = i => `hsl(${hue(i)},38%,62%)`;
  const render = () => {
    root.innerHTML = `<div class="infobox">표준 Farnsworth D-15를 대신하는 간이 색 배열 선별입니다. 색각 이상이 의심되면 안경원·안과에서 표준 검사를 받습니다.</div>
    <div class="card"><p class="muted">왼쪽 기준색에서 시작해, 바로 앞에 고른 색과 가장 비슷한 색을 차례로 눌러 15개를 모두 이어 줍니다. 밝은 곳에서 화면 밝기를 높이고 합니다.</p>
      <div class="row" style="gap:6px;margin-top:12px;align-items:center"><span style="width:38px;height:38px;border-radius:50%;background:${col(0)};display:inline-block;box-shadow:inset 0 0 0 2px #fff"></span><span class="muted">기준</span>${order.map(i => `<span style="width:28px;height:28px;border-radius:50%;background:${col(i)};display:inline-block"></span>`).join('')}</div></div>
    <div class="card"><div style="display:grid;grid-template-columns:repeat(5,1fr);gap:12px">${shuffled.map(i => `<button data-c="${i}" style="aspect-ratio:1;border-radius:50%;border:0;background:${col(i)};opacity:${order.includes(i) ? .12 : 1};cursor:pointer" ${order.includes(i) ? 'disabled' : ''} aria-label="색"></button>`).join('')}</div>
      <div class="row" style="margin-top:12px"><button class="btn ghost" id="undo" ${order.length ? '' : 'disabled'}>한 칸 되돌리기</button></div></div>
    <button class="btn primary block" id="save" ${order.length === N ? '' : 'disabled'}>결과 저장</button>`;
    root.querySelectorAll('[data-c]').forEach(b => b.onclick = () => { order.push(Number(b.dataset.c)); render(); });
    root.querySelector('#undo').onclick = () => { order.pop(); render(); };
    root.querySelector('#save').onclick = () => {
      const seq = [0, ...order];
      let cross = 0, tes = 0;
      for (let i = 1; i < seq.length; i++) { const d = Math.abs(seq[i] - seq[i - 1]); tes += d; if (d >= 3) cross++; }
      const lv = cross >= 2 ? 'warn' : 'ok';
      ctx.save({ metrics: { crossings: cross, errorScore: tes - N }, flags: [{ domain: 'sensory', level: lv, text: `색 배열 큰 교차 ${cross}회${cross >= 2 ? ', 색각 이상 의심(표준 검사 권장)' : ''} · 간이 검사` }], summary: `색 배열 교차 ${cross}회`, answers: { order } });
    };
  };
  render();
}
