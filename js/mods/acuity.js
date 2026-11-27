import { calib } from '../store.js';
import { beep } from '../sensors.js';
import { round } from '../ui.js';

const CARD_MM = 85.6;
const ROT = { R: 0, D: 90, L: 180, U: 270 };
const ARROW = { U: '↑', D: '↓', L: '←', R: '→' };

export function calibrate(root, done) {
  const c = calib.get();
  let w = c.pxPerMm ? Math.round(c.pxPerMm * CARD_MM) : 320;
  root.innerHTML = `
  <div class="card"><h3>화면 크기 보정</h3><p class="muted">신용카드나 학생증(가로 85.6mm)을 화면에 대고, 아래 사각형의 가로 길이가 카드와 똑같아지도록 슬라이더를 움직입니다. 기기마다 한 번만 하면 됩니다.</p>
  <div style="margin:16px 0;overflow:hidden"><div id="card" style="height:${Math.round(w * 0.63)}px;width:${w}px;border-radius:10px;background:linear-gradient(135deg,#0B1F3A,#0E9F8E)"></div></div>
  <input type="range" id="sl" min="150" max="700" value="${w}" style="width:100%">
  <button class="btn primary block" id="ok" style="margin-top:12px">보정 완료</button></div>`;
  const card = root.querySelector('#card');
  root.querySelector('#sl').oninput = e => { w = Number(e.target.value); card.style.width = w + 'px'; card.style.height = Math.round(w * 0.63) + 'px'; };
  root.querySelector('#ok').onclick = () => { calib.set({ pxPerMm: w / CARD_MM }); done(); };
}

export function eSvg(sizePx, dir) {
  return `<svg width="${sizePx}" height="${sizePx}" viewBox="0 0 5 5" style="transform:rotate(${ROT[dir]}deg);display:block" shape-rendering="crispEdges"><rect x="0" y="0" width="1" height="5" fill="#000"/><rect x="0" y="0" width="5" height="1" fill="#000"/><rect x="0" y="2" width="5" height="1" fill="#000"/><rect x="0" y="4" width="5" height="1" fill="#000"/></svg>`;
}

export function runAcuity(root, ctx, opt) {
  const c = calib.get();
  if (!c.pxPerMm) { calibrate(root, () => runAcuity(root, ctx, opt)); return; }
  let distM = opt.distances[0];
  const eyes = opt.eyes;
  const res = {};
  const setup = () => {
    root.innerHTML = `
    <div class="card"><h3>준비</h3><p class="muted">${opt.setup}</p>
      <label class="field" style="margin-top:10px"><span>검사 거리</span><select class="input" id="d">${opt.distances.map(d => `<option value="${d}" ${d === distM ? 'selected' : ''}>${d >= 1 ? d + 'm' : d * 100 + 'cm'}</option>`).join('')}</select></label>
      <div class="row"><button class="btn ghost" id="recal">화면 다시 보정</button></div>
    </div>
    <div class="card"><h3>검사할 눈</h3><div class="list">${eyes.map(e => `<div class="it"><div class="grow"><div class="ttl">${e.name}</div><div class="sub">${res[e.id] != null ? `logMAR ${res[e.id].toFixed(1)} (소수시력 ${round(10 ** -res[e.id], 2)})` : '미측정'}</div></div><button class="btn ${res[e.id] != null ? 'ghost' : 'teal'}" data-e="${e.id}" style="min-height:40px;padding:8px 14px">${res[e.id] != null ? '다시' : '시작'}</button></div>`).join('')}</div>
    <label class="row" style="margin-top:8px"><input type="checkbox" id="glass"> <span class="muted">안경·렌즈 착용 상태로 측정</span></label>
    <button class="btn primary block" id="save" style="margin-top:10px" ${Object.keys(res).length ? '' : 'disabled'}>결과 저장</button></div>`;
    root.querySelector('#d').onchange = e => distM = Number(e.target.value);
    root.querySelector('#recal').onclick = () => calibrate(root, setup);
    root.querySelectorAll('[data-e]').forEach(b => b.onclick = () => test(eyes.find(e => e.id === b.dataset.e)));
    root.querySelector('#save').onclick = () => {
      const glasses = root.querySelector('#glass').checked;
      ctx.save(opt.score(res, ctx, { distM, glasses }));
    };
  };

  const test = eye => {
    const lines = [];
    for (let l = opt.start; l >= opt.end - 1e-9; l = round(l - 0.1, 1)) lines.push(l);
    let li = 0, k = 0, correct = 0, lastPassed = null, dir = 'R';
    const PER = 3;
    root.innerHTML = `
    <div class="card"><div class="row" style="justify-content:space-between"><b>${eye.name}</b><span class="muted" id="lab"></span></div>
    <div class="optotype" id="opto"></div>
    <p class="muted center" style="margin-top:8px">대상자가 가리키는 E의 열린 방향을 누릅니다</p>
    <div class="dirpad"><span></span><button data-d="U">↑</button><span></span><button data-d="L">←</button><button class="c" data-d="X">모름</button><button data-d="R">→</button><span></span><button data-d="D">↓</button><span></span></div>
    <button class="btn ghost block" id="stop" style="margin-top:10px">중단</button></div>`;
    const show = () => {
      const lm = lines[li];
      const mm = distM * 1000 * Math.tan((5 * 10 ** lm / 60) * Math.PI / 180);
      const px = mm * c.pxPerMm;
      const keys = Object.keys(ROT);
      let nd; do { nd = keys[Math.floor(Math.random() * 4)]; } while (nd === dir);
      dir = nd;
      root.querySelector('#opto').innerHTML = eSvg(Math.max(2, px), dir);
      root.querySelector('#lab').textContent = `logMAR ${lm.toFixed(1)} · ${k + 1}/${PER}`;
    };
    const finish = () => { res[eye.id] = lastPassed ?? round(opt.start + 0.1, 1); beep(1320, .3); setup(); };
    root.querySelectorAll('[data-d]').forEach(b => b.onclick = () => {
      if (b.dataset.d === dir) correct++;
      beep(900, .04, .1);
      k++;
      if (k >= PER) {
        if (correct >= 2) { lastPassed = lines[li]; li++; k = 0; correct = 0; if (li >= lines.length) return finish(); }
        else return finish();
      }
      show();
    });
    root.querySelector('#stop').onclick = setup;
    show();
  };
  setup();
}

export const decimal = lm => round(10 ** -lm, 2);
export { ARROW };
