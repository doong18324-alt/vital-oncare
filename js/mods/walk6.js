import { motionPermission, startMotion, countdown, beep, speak, keepAwake } from '../sensors.js';
import { results } from '../store.js';
import { round } from '../ui.js';
import { analyzeSteps } from './imugait.js';

const MSG = { 60: '잘하고 있습니다. 5분 남았습니다.', 120: '계속 잘하고 있습니다. 4분 남았습니다.', 180: '잘하고 있습니다. 절반 왔습니다.', 240: '계속 잘하고 있습니다. 2분 남았습니다.', 300: '잘하고 있습니다. 1분 남았습니다.', 345: '15초 뒤 멈추라고 하면 그 자리에 서 주세요.' };

export async function run(root, ctx) {
  let stop = null, timer = null;
  const cleanup = () => { stop && stop(); clearInterval(timer); keepAwake(false); try { speechSynthesis.cancel(); } catch (e) {} };
  const an = results.latest(ctx.subject.id, 'anthro')?.metrics || {};
  root.innerHTML = `
  <div class="card"><p class="muted">30m(또는 20m) 직선 복도 양 끝에 표시를 둡니다. 6분 동안 최대한 많이 왕복해 걷습니다. 뛰지는 않고, 힘들면 멈춰 쉬어도 시간은 계속 갑니다. 휴대폰을 주머니에 넣으면 걸음 수를 함께 셉니다. 1분마다 표준 안내 문구를 음성으로 들려줍니다.</p>
  <div class="warnbox">안정 시 맥박 120회 이상, 혈압 180/100 이상, 최근 1개월 내 불안정 협심증·심근경색이면 시행하지 않습니다. 가슴 통증, 심한 호흡곤란, 어지럼이 있으면 즉시 중단합니다.</div></div>
  <div class="card center"><div class="bigtime" id="t">6:00</div><div class="muted" id="steps"></div>
    <button class="btn teal big block" id="go" style="margin-top:12px">시작</button><button class="btn ghost block hide" id="stopbtn" style="margin-top:10px">중단</button></div>
  <div class="card hide" id="res"><h3>거리 입력</h3>
    <div class="grid g3"><label class="field"><span>구간 길이(m)</span><input class="input" id="len" type="number" value="30"></label><label class="field"><span>왕복 횟수</span><input class="input" id="laps" type="number" inputmode="numeric"></label><label class="field"><span>추가 거리(m)</span><input class="input" id="extra" type="number" value="0"></label></div>
    <div class="grid g2"><label class="field"><span>키(cm)</span><input class="input" id="h" type="number" value="${an.height ?? ''}"></label><label class="field"><span>체중(kg)</span><input class="input" id="w" type="number" value="${an.weight ?? ''}"></label></div>
    <label class="field"><span>운동 후 숨찬 정도(Borg 0~10)</span><input class="input" id="borg" type="number" min="0" max="10"></label>
    <div id="err"></div><button class="btn primary block" id="save">결과 저장</button></div>`;
  let samples = [], t0 = 0, stopped = false;
  const end = early => {
    clearInterval(timer); stop && stop(); stop = null; keepAwake(false); beep(1320, .5); speak('멈추세요. 그 자리에 서 주세요.');
    stopped = early;
    const r = analyzeSteps(samples.filter(s => s.t > 2));
    if (r) root.querySelector('#steps').textContent = `걸음 약 ${r.steps}보 · 분속수 ${Math.round(r.cadence)}`;
    root.querySelector('#stopbtn').classList.add('hide');
    root.querySelector('#res').classList.remove('hide');
    root.querySelector('#res')._steps = r;
    root.querySelector('#res')._time = round((performance.now() - t0) / 1000, 0);
  };
  root.querySelector('#go').onclick = async () => {
    const ok = await motionPermission();
    keepAwake(true); root.querySelector('#go').classList.add('hide');
    await countdown(root.querySelector('#t'), 3);
    speak('6분 동안 최대한 많이 걸으세요. 시작하세요.');
    samples = []; if (ok) stop = startMotion(s => samples.push(s));
    t0 = performance.now(); const said = new Set();
    root.querySelector('#stopbtn').classList.remove('hide');
    timer = setInterval(() => {
      const el = (performance.now() - t0) / 1000, left = Math.max(0, 360 - el);
      root.querySelector('#t').textContent = `${Math.floor(left / 60)}:${String(Math.floor(left % 60)).padStart(2, '0')}`;
      for (const k of Object.keys(MSG)) if (el >= k && !said.has(k)) { said.add(k); speak(MSG[k]); }
      if (el >= 360) end(false);
    }, 250);
    root.querySelector('#stopbtn').onclick = () => end(true);
  };
  root.querySelector('#save').onclick = () => {
    const v = id => Number(root.querySelector('#' + id).value);
    const len = v('len'), laps = v('laps'), extra = v('extra') || 0, h = v('h'), w = v('w');
    if (!len || isNaN(laps) || root.querySelector('#laps').value === '') { root.querySelector('#err').innerHTML = '<div class="riskbox">구간 길이와 왕복 횟수를 입력해 주세요.</div>'; return; }
    const dist = Math.round(len * 2 * laps + extra), age = ctx.age, flags = [];
    let pred = null, lln = null;
    if (h && w && age >= 40) {
      pred = ctx.sex === 'M' ? 7.57 * h - 5.02 * age - 1.76 * w - 309 : 2.11 * h - 2.29 * w - 5.78 * age + 667;
      lln = pred - (ctx.sex === 'M' ? 153 : 139);
      flags.push({ domain: 'strength', level: dist < lln ? 'warn' : 'ok', text: `6분 걷기 ${dist}m (예측치 ${Math.round(pred)}m의 ${Math.round(dist / pred * 100)}%${dist < lln ? ', 정상 하한 미만' : ''})` });
    } else flags.push({ domain: 'strength', level: 'note', text: `6분 걷기 ${dist}m` });
    if (stopped) flags.push({ domain: 'strength', level: 'warn', text: '6분 이전에 중단' });
    const st = root.querySelector('#res')._steps;
    ctx.save({ metrics: { dist, pred: round(pred, 0), pctPred: pred ? round(dist / pred * 100, 0) : null, borg: root.querySelector('#borg').value === '' ? null : v('borg'), steps: st?.steps ?? null, cadence: st ? round(st.cadence, 0) : null, early: stopped ? 1 : 0 }, flags, summary: `6분 걷기 ${dist}m${pred ? ` (예측치 ${Math.round(dist / pred * 100)}%)` : ''}` });
  };
  return cleanup;
}
