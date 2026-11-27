import { calib } from '../store.js';

export function run(root, ctx) {
  const ppm = calib.get().pxPerMm || 4;
  const size = Math.min(window.innerWidth - 64, 100 * ppm * 0.6);
  const n = 20, cell = 100 / n;
  let grid = '';
  for (let i = 0; i <= n; i++) grid += `<line x1="${i * cell}" y1="0" x2="${i * cell}" y2="100" stroke="#000" stroke-width="0.3"/><line x1="0" y1="${i * cell}" x2="100" y2="${i * cell}" stroke="#000" stroke-width="0.3"/>`;
  const qs = [['wavy', '선이 휘어지거나 물결처럼 보이는 곳이 있습니까?'], ['blank', '선이 끊기거나 비어 보이는 곳이 있습니까?'], ['blur', '흐리거나 어둡게 보이는 부분이 있습니까?'], ['size', '칸의 크기가 다르게 보이는 곳이 있습니까?']];
  const ans = { R: {}, L: {} };
  root.innerHTML = `
  <div class="card"><p class="muted">평소 읽기 안경을 끼고 화면을 30~40cm 거리에서 봅니다. 한쪽 눈을 가리고 가운데 점만 바라본 채 아래 질문에 답합니다. 반대쪽 눈도 같은 방법으로 합니다.</p>
  <svg class="amsler" viewBox="0 0 100 100" style="width:${size}px">${grid}<circle cx="50" cy="50" r="1.4" fill="#000"/></svg></div>
  ${['R', 'L'].map(e => `<div class="card"><h3>${e === 'R' ? '오른눈' : '왼눈'}</h3>${qs.map(([id, q]) => `<div class="q"><div class="ql">${q}</div><div class="opts"><button class="opt" data-e="${e}" data-q="${id}" data-v="1">예</button><button class="opt" data-e="${e}" data-q="${id}" data-v="0">아니오</button></div></div>`).join('')}</div>`).join('')}
  <div id="err"></div><button class="btn primary block" id="save">결과 저장</button>`;
  root.querySelectorAll('[data-q]').forEach(b => b.onclick = () => {
    ans[b.dataset.e][b.dataset.q] = Number(b.dataset.v);
    root.querySelectorAll(`[data-e="${b.dataset.e}"][data-q="${b.dataset.q}"]`).forEach(x => x.classList.toggle('on', x === b));
  });
  root.querySelector('#save').onclick = () => {
    const miss = ['R', 'L'].some(e => qs.some(([id]) => ans[e][id] == null));
    if (miss) { root.querySelector('#err').innerHTML = '<div class="riskbox">양쪽 눈의 모든 질문에 답해 주세요.</div>'; return; }
    const pos = e => qs.filter(([id]) => ans[e][id] === 1).length;
    const pr = pos('R'), pl = pos('L');
    const flags = [{ domain: 'sensory', level: pr + pl ? 'risk' : 'ok', text: pr + pl ? `암슬러 격자 이상(우 ${pr}, 좌 ${pl}개 문항), 안과 의뢰 권장` : '암슬러 격자 이상 없음' }];
    ctx.save({ metrics: { right: pr, left: pl }, flags, summary: `우 ${pr} / 좌 ${pl} 이상 문항` });
  };
}
