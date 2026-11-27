import { motionPermission, startMotion, countdown, beep, keepAwake, sampleRate } from '../sensors.js';
import { resample, bandpass, spectralPeak, std } from '../dsp.js';
import { round } from '../ui.js';

function analyze(samples) {
  if (samples.length < 60) return null;
  const fs = 50;
  const r = resample(samples, fs, ['x', 'y', 'z']);
  const mag = r.x.map((v, i) => Math.hypot(v, r.y[i], r.z[i]));
  const f = bandpass(mag, fs, 0.8, 4);
  const pk = spectralPeak(f, fs, 0.8, 3.5, false);
  const rate = pk.f * 60;
  const amp = std(f) * Math.SQRT2;
  const depthCm = 2 * amp / (2 * Math.PI * pk.f) ** 2 * 100;
  return { rate, depthCm, sqi: pk.sqi };
}

export async function run(root, ctx) {
  let stop = null, timer = null, samples = [];
  const cleanup = () => { stop && stop(); clearInterval(timer); keepAwake(false); };
  root.innerHTML = `
  <div class="card"><p class="muted">교육용 마네킹 가슴 위, 압박하는 손등 위에 휴대폰을 고무밴드로 고정합니다(또는 손바닥 사이에 끼웁니다). 30초 동안 가슴압박을 하면 속도와 대략적인 깊이를 보여 줍니다. 깊이는 가속도로 추정한 교육용 참고값입니다.</p></div>
  <div class="card center">
    <div class="grid g2"><div class="kpi"><div class="k">압박 속도</div><div class="v" id="rate">--<small>회/분</small></div></div><div class="kpi"><div class="k">추정 깊이</div><div class="v" id="depth">--<small>cm</small></div></div></div>
    <div class="bigtime" id="t" style="font-size:44px;margin-top:10px">30</div>
    <div id="cue" class="muted">목표: 분당 100~120회, 깊이 5~6cm</div>
    <button class="btn teal big block" id="go" style="margin-top:12px">시작</button>
  </div>`;
  root.querySelector('#go').onclick = async () => {
    if (!(await motionPermission())) { alert('동작 센서 권한이 필요합니다.'); return; }
    root.querySelector('#go').disabled = true;
    keepAwake(true);
    await countdown(root.querySelector('#t'), 3);
    samples = [];
    stop = startMotion(s => samples.push(s));
    const t0 = performance.now();
    let metro = 0, hist = [];
    timer = setInterval(() => {
      const el = (performance.now() - t0) / 1000;
      root.querySelector('#t').textContent = Math.max(0, 30 - el).toFixed(0);
      if (performance.now() - metro > 545) { metro = performance.now(); beep(1500, .03, .12); }
      if (el > 3 && Math.round(el * 10) % 10 === 0) {
        const last = samples[samples.length - 1]?.t ?? 0, a = analyze(samples.filter(s => s.t > last - 5));
        if (a) {
          hist.push(a);
          root.querySelector('#rate').innerHTML = Math.round(a.rate) + '<small>회/분</small>';
          root.querySelector('#depth').innerHTML = a.depthCm.toFixed(1) + '<small>cm</small>';
          root.querySelector('#cue').textContent = a.rate < 100 ? '더 빠르게' : a.rate > 120 ? '조금 천천히' : a.depthCm < 5 ? '더 깊게' : a.depthCm > 6.5 ? '조금 얕게' : '좋습니다';
        }
      }
      if (el >= 30) {
        clearInterval(timer); stop(); stop = null; keepAwake(false); beep(1320, .4);
        const a = analyze(samples.filter(s => s.t > 2));
        if (!a) { root.querySelector('#cue').textContent = '신호가 부족합니다'; root.querySelector('#go').disabled = false; return; }
        const inRate = hist.filter(h => h.rate >= 100 && h.rate <= 120).length / Math.max(1, hist.length) * 100;
        const okRate = a.rate >= 100 && a.rate <= 120, okDepth = a.depthCm >= 5 && a.depthCm <= 6.5;
        ctx.save({
          metrics: { rate: round(a.rate, 0), depth: round(a.depthCm, 1), inRatePct: round(inRate, 0), fs: round(sampleRate(samples), 0) },
          flags: [{ domain: 'safety', level: okRate && okDepth ? 'ok' : 'warn', text: `CPR 교육: 압박 ${Math.round(a.rate)}회/분, 추정 깊이 ${a.depthCm.toFixed(1)}cm, 목표 속도 유지 ${Math.round(inRate)}%` }],
          summary: `압박 ${Math.round(a.rate)}회/분, 깊이 약 ${a.depthCm.toFixed(1)}cm`
        });
      }
    }, 100);
  };
  return cleanup;
}
