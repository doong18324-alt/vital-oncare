import { motionPermission, startMotion, countdown, beep, keepAwake } from '../sensors.js';
import { resample, bandpass, spectralPeak, findPeaks } from '../dsp.js';
import { round, drawLine } from '../ui.js';

const RANGE = { child: [18, 30], teen: [12, 20], adult: [12, 20], older: [12, 20] };

export async function run(root, ctx) {
  let stop = null, timer = null;
  const cleanup = () => { stop && stop(); clearInterval(timer); keepAwake(false); };
  root.innerHTML = `
  <div class="card"><p class="muted">대상자가 편하게 눕거나 등받이에 기대 앉고, 휴대폰을 화면이 위로 오게 명치 아래 배 위에 올립니다. 60초 동안 말하지 않고 평소처럼 숨 쉽니다. 배가 오르내리는 움직임으로 호흡수를 계산합니다.</p></div>
  <div class="card center"><div class="bigtime" id="t">60</div><canvas id="wave" style="width:100%;height:60px;display:block;margin-top:8px"></canvas>
    <button class="btn teal big block" id="go" style="margin-top:12px">시작</button></div>`;
  root.querySelector('#go').onclick = async () => {
    if (!(await motionPermission())) { alert('동작 센서 권한이 필요합니다.'); return; }
    keepAwake(true); root.querySelector('#go').disabled = true;
    await countdown(root.querySelector('#t'), 3);
    const samples = []; stop = startMotion(s => samples.push(s));
    const t0 = performance.now();
    timer = setInterval(() => {
      const el = (performance.now() - t0) / 1000;
      root.querySelector('#t').textContent = Math.max(0, 60 - el).toFixed(0);
      if (samples.length > 200 && Math.round(el * 4) % 4 === 0) { const r = resample(samples, 20, ['z']); drawLine(root.querySelector('#wave'), bandpass(r.z, 20, 0.1, 0.8).slice(-400)); }
      if (el >= 60) {
        clearInterval(timer); stop(); stop = null; keepAwake(false); beep(1320, .3);
        const fs = 20, r = resample(samples.filter(s => s.t > 2), fs, ['x', 'y', 'z']);
        const sig = ['x', 'y', 'z'].map(k => bandpass(r[k], fs, 0.1, 0.8)).sort((a, b) => Math.max(...b.map(Math.abs)) - Math.max(...a.map(Math.abs)))[0];
        const pk = spectralPeak(sig, fs, 0.1, 0.8, false), rr = pk.f * 60, peaks = findPeaks(sig, fs, rr).length * 60 / (sig.length / fs);
        const [lo, hi] = RANGE[ctx.group] || [12, 20];
        ctx.save({ metrics: { rr: round(rr, 0), rrPeaks: round(peaks, 0), sqi: round(pk.sqi, 2) }, flags: [{ domain: 'cardio', level: pk.sqi < 0.3 ? 'note' : rr < lo || rr > hi ? 'warn' : 'ok', text: `호흡수 ${Math.round(rr)}회/분 (참고 범위 ${lo}~${hi})${pk.sqi < 0.3 ? ', 신호 약함' : ''}` }], summary: `호흡수 ${Math.round(rr)}회/분` });
      }
    }, 250);
  };
  return cleanup;
}
