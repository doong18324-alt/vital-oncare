import { motionPermission, startMotion, countdown, beep, speak, keepAwake } from '../sensors.js';
import { round } from '../ui.js';

function turns(samples) {
  if (samples.length < 30) return [];
  const g = samples.map(s => Math.abs(s.rg));
  const sm = g.map((v, i) => { let a = 0, n = 0; for (let k = i - 5; k <= i + 5; k++) if (k >= 0 && k < g.length) { a += g[k]; n++; } return a / n; });
  const out = [];
  let st = null, peak = 0;
  for (let i = 0; i < sm.length; i++) {
    if (st == null && sm[i] > 45) { st = i; peak = sm[i]; }
    else if (st != null) {
      peak = Math.max(peak, sm[i]);
      if (sm[i] < 25) { const d = samples[i].t - samples[st].t; if (d > 0.4) out.push({ start: samples[st].t, dur: d, peak }); st = null; }
    }
  }
  return out;
}

export async function run(root, ctx) {
  let stop = null, timer = null;
  const cleanup = () => { stop && stop(); clearInterval(timer); keepAwake(false); };
  root.innerHTML = `
  <div class="card"><p class="muted">팔걸이 의자에 등을 대고 앉습니다. 3m 앞 바닥에 표시를 둡니다. 시작 신호에 일어나 평소 속도로 3m를 걸어가 돌아와서 다시 앉습니다. 평소 쓰는 보조도구는 사용할 수 있습니다. 휴대폰을 가슴에 대거나 셔츠 주머니에 넣으면 회전 구간을 함께 측정합니다.</p></div>
  <div class="card center"><div class="bigtime" id="t">0.0</div><div class="muted">초</div>
    <label class="row" style="justify-content:center;margin-top:8px"><input type="checkbox" id="aid"> <span class="muted">보조도구 사용</span></label>
    <button class="btn teal big block" id="start" style="margin-top:12px">시작</button>
    <button class="btn primary big block hide" id="stop" style="margin-top:10px">착석 완료</button>
    <button class="btn ghost block hide" id="abort" style="margin-top:8px">중단(수행 불가)</button></div>`;
  root.querySelector('#start').onclick = async () => {
    const sensorOk = await motionPermission();
    keepAwake(true);
    root.querySelector('#start').classList.add('hide');
    speak('준비');
    await countdown(root.querySelector('#t'), 3);
    speak('출발');
    const samples = [];
    if (sensorOk) stop = startMotion(s => samples.push(s));
    const t0 = performance.now();
    root.querySelector('#stop').classList.remove('hide'); root.querySelector('#abort').classList.remove('hide');
    timer = setInterval(() => root.querySelector('#t').textContent = ((performance.now() - t0) / 1000).toFixed(1), 100);
    const end = abort => {
      clearInterval(timer); stop && stop(); stop = null; keepAwake(false); beep(1320, .35);
      const time = round((performance.now() - t0) / 1000, 1), tr = turns(samples), aid = root.querySelector('#aid').checked;
      const flags = [];
      if (abort) flags.push({ domain: 'mobility', level: 'risk', text: 'TUG 수행 불가' });
      else flags.push({ domain: 'mobility', level: time >= 13.5 ? 'risk' : time >= 12 ? 'warn' : 'ok', text: `TUG ${time}초${aid ? ' (보조도구)' : ''} (12초 이상 낙상 위험 선별 양성, 13.5초 이상 고위험)` });
      const m = { time: abort ? null : time, aid: aid ? 1 : 0, turns: tr.length, turn1: round(tr[0]?.dur, 2), turn2: round(tr[1]?.dur, 2), turnPeak: round(Math.max(0, ...tr.map(x => x.peak)), 0) };
      ctx.save({ metrics: m, flags, summary: abort ? 'TUG 수행 불가' : `TUG ${time}초${tr.length ? `, 회전 ${tr.length}회 감지(첫 회전 ${m.turn1}초)` : ''}` });
    };
    root.querySelector('#stop').onclick = () => end(false);
    root.querySelector('#abort').onclick = () => end(true);
  };
  return cleanup;
}
