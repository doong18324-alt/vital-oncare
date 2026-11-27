import { calib } from '../store.js';
import { calibrate, eSvg } from './acuity.js';
import { beep } from '../sensors.js';
import { round } from '../ui.js';

export function run(root, ctx) {
  const c = calib.get();
  if (!c.pxPerMm) { calibrate(root, () => run(root, ctx)); return; }
  const res = {};
  const setup = () => {
    root.innerHTML = `<div class="card"><p class="muted">화면 밝기를 최대로, 실내 조명은 밝게 합니다. 1m 거리에서 크게 보이는 E의 방향을 답합니다. E가 점점 흐려지며, 3번 중 2번 이상 맞히면 더 흐린 단계로 넘어갑니다. 평소 안경을 낀 상태로 양눈을 함께 검사합니다.</p></div>
      <div class="card center"><div class="muted">${res.lcs != null ? `대비감도 log ${res.lcs.toFixed(2)}` : '미측정'}</div><button class="btn teal block" id="go" style="margin-top:10px">${res.lcs != null ? '다시' : '시작'}</button></div>
      <button class="btn primary block" id="save" ${res.lcs != null ? '' : 'disabled'}>결과 저장</button>`;
    root.querySelector('#go').onclick = test;
    root.querySelector('#save').onclick = () => ctx.save({ metrics: { lcs: res.lcs }, flags: [{ domain: 'sensory', level: res.lcs < 1.35 ? 'risk' : res.lcs < 1.65 ? 'warn' : 'ok', text: `대비감도 log ${res.lcs.toFixed(2)}${res.lcs < 1.65 ? ' (1.65 미만: 저대비 시력 저하, 백내장·녹내장 등 안과 확인 권장)' : ''} · 간이 검사` }], summary: `대비감도 log ${res.lcs.toFixed(2)}` });
  };
  const test = () => {
    const size = 1000 * Math.tan((5 * 10 ** 1.0 / 60) * Math.PI / 180) * c.pxPerMm;
    let lv = 0, k = 0, ok = 0, last = null, dir = 'R';
    root.innerHTML = `<div class="card"><div class="muted center" id="lab"></div><div class="optotype" id="o" style="background:#fff"></div>
      <div class="dirpad"><span></span><button data-d="U">↑</button><span></span><button data-d="L">←</button><button class="c" data-d="X">모름</button><button data-d="R">→</button><span></span><button data-d="D">↓</button><span></span></div></div>`;
    const show = () => {
      const lcs = lv * 0.15, contrast = 10 ** -lcs, g = Math.round(255 * (1 - contrast));
      const keys = ['R', 'D', 'L', 'U']; let nd; do { nd = keys[Math.floor(Math.random() * 4)]; } while (nd === dir); dir = nd;
      root.querySelector('#o').innerHTML = eSvg(size, dir).replaceAll('#000', `rgb(${g},${g},${g})`);
      root.querySelector('#lab').textContent = `log ${lcs.toFixed(2)} · ${k + 1}/3`;
    };
    root.querySelectorAll('[data-d]').forEach(b => b.onclick = () => {
      if (b.dataset.d === dir) ok++;
      beep(900, .04, .1); k++;
      if (k >= 3) { if (ok >= 2) { last = lv * 0.15; lv++; k = 0; ok = 0; if (lv > 15) { res.lcs = last; return setup(); } } else { res.lcs = last ?? 0; return setup(); } }
      show();
    });
    show();
  };
  setup();
}
