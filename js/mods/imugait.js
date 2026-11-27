import { motionPermission, startMotion, countdown, beep, keepAwake, sampleRate } from '../sensors.js';
import { resample, bandpass, findPeaks, spectralPeak, mean, std } from '../dsp.js';
import { round } from '../ui.js';

export function analyzeSteps(samples) {
  if (samples.length < 100) return null;
  const fs = 50, r = resample(samples, fs, ['x', 'y', 'z']);
  const mag = r.x.map((v, i) => Math.hypot(v, r.y[i], r.z[i]));
  const f = bandpass(mag, fs, 0.6, 3.2);
  const pk = spectralPeak(f, fs, 0.6, 3.2, false);
  const peaks = findPeaks(f, fs, pk.f * 60 * 0.9).filter((t, i, a) => true);
  const thr = std(f) * 0.4;
  const idx = peaks.filter(t => f[Math.round(t * fs)] > thr);
  if (idx.length < 6) return null;
  const st = []; for (let i = 1; i < idx.length; i++) st.push(idx[i] - idx[i - 1]);
  const med = st.slice().sort((a, b) => a - b)[Math.floor(st.length / 2)];
  const clean = st.filter(v => v > med * 0.6 && v < med * 1.5);
  const odd = clean.filter((_, i) => i % 2 === 0), even = clean.filter((_, i) => i % 2 === 1);
  return { steps: idx.length, cadence: 60 / mean(clean), cv: std(clean) / mean(clean) * 100, sym: Math.min(mean(odd), mean(even)) / Math.max(mean(odd), mean(even)) * 100 };
}

export async function run(root, ctx) {
  let stop = null, timer = null;
  const cleanup = () => { stop && stop(); clearInterval(timer); keepAwake(false); };
  root.innerHTML = `
  <div class="card"><p class="muted">휴대폰을 바지 앞주머니나 허리 가운데(벨트)에 고정합니다. 신호가 나면 평소 속도로 20m 이상 곧게 걷고, 멈춘 뒤 정지를 누릅니다. 걸음 신호로 분속수, 걸음 시간 변동성, 좌우 대칭을 계산합니다.</p></div>
  <div class="card center"><div class="bigtime" id="t">0</div><div class="muted">초</div>
    <button class="btn teal big block" id="go" style="margin-top:12px">시작</button><button class="btn primary big block hide" id="stop" style="margin-top:10px">정지</button></div>`;
  root.querySelector('#go').onclick = async () => {
    if (!(await motionPermission())) { alert('동작 센서 권한이 필요합니다.'); return; }
    keepAwake(true); root.querySelector('#go').classList.add('hide');
    await countdown(root.querySelector('#t'), 3);
    const samples = []; stop = startMotion(s => samples.push(s));
    const t0 = performance.now();
    root.querySelector('#stop').classList.remove('hide');
    timer = setInterval(() => root.querySelector('#t').textContent = ((performance.now() - t0) / 1000).toFixed(0), 200);
    root.querySelector('#stop').onclick = () => {
      clearInterval(timer); stop(); stop = null; keepAwake(false); beep(1320, .3);
      const use = samples.filter(s => s.t > 1.5 && s.t < samples[samples.length - 1].t - 1.5);
      const r = analyzeSteps(use);
      if (!r) { root.querySelector('#t').textContent = '다시'; root.querySelector('#go').classList.remove('hide'); root.querySelector('#stop').classList.add('hide'); alert('걸음 신호가 부족합니다. 휴대폰을 몸에 고정하고 더 길게 걸어 주세요.'); return; }
      const flags = [{ domain: 'mobility', level: r.cadence < 100 && ctx.group !== 'child' ? 'warn' : 'ok', text: `분속수 ${Math.round(r.cadence)}보/분${r.cadence < 100 ? ' (100보/분 미만: 중강도 미만 보행)' : ''}` }];
      flags.push({ domain: 'mobility', level: r.cv > 5 ? 'warn' : 'note', text: `걸음 시간 변동 ${r.cv.toFixed(1)}%, 좌우 대칭 ${Math.round(r.sym)}%` });
      ctx.save({ metrics: { cadence: round(r.cadence, 0), cv: round(r.cv, 1), symmetry: round(r.sym, 0), steps: r.steps, fs: round(sampleRate(samples), 0) }, flags, summary: `분속수 ${Math.round(r.cadence)}보/분, 변동 ${r.cv.toFixed(1)}%, 대칭 ${Math.round(r.sym)}%` });
    };
  };
  return cleanup;
}
