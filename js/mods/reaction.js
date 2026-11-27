import { round } from '../ui.js';
import { median } from '../dsp.js';

export function run(root, ctx) {
  const N = 10;
  let times = [], state = 'idle', t0 = 0, to = null, early = 0;
  const cleanup = () => clearTimeout(to);
  root.innerHTML = `
  <div class="card"><p class="muted">화면이 초록색으로 바뀌는 순간 최대한 빨리 누릅니다. 연습 없이 ${N}회 측정하고 중앙값을 씁니다.</p></div>
  <div class="reactpad" id="pad">눌러서 시작</div>
  <div class="muted center" id="info" style="margin-top:10px"></div>`;
  const pad = root.querySelector('#pad'), info = root.querySelector('#info');
  const arm = () => {
    state = 'wait'; pad.className = 'reactpad'; pad.textContent = '기다리세요…';
    to = setTimeout(() => { state = 'go'; pad.className = 'reactpad go'; pad.textContent = '누르세요!'; t0 = performance.now(); }, 1200 + Math.random() * 2300);
  };
  pad.addEventListener('pointerdown', () => {
    if (state === 'idle') return arm();
    if (state === 'wait') { clearTimeout(to); early++; pad.className = 'reactpad early'; pad.textContent = '너무 빨랐습니다'; state = 'pause'; setTimeout(arm, 1000); return; }
    if (state === 'go') {
      const rt = performance.now() - t0; times.push(rt);
      info.textContent = `${times.length}/${N} · ${Math.round(rt)}ms`;
      if (times.length >= N) {
        state = 'done';
        const md = round(median(times), 0);
        ctx.save({ metrics: { median: md, best: round(Math.min(...times), 0), early }, flags: [{ domain: 'cognition', level: 'note', text: `단순 반응시간 중앙값 ${md}ms (판정 기준 없음, 추적 비교용)` }], summary: `반응시간 중앙값 ${md}ms, 조기 반응 ${early}회` });
        return;
      }
      state = 'pause'; pad.className = 'reactpad'; pad.textContent = `${Math.round(rt)}ms`; setTimeout(arm, 800);
    }
  });
  return cleanup;
}
