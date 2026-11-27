import { analyzePulse } from '../dsp.js';
import { openCamera, stopStream, onVideoFrame, keepAwake, beep } from '../sensors.js';
import { drawLine, round } from '../ui.js';
import { pulseFlags } from './rppg.js';

const DURATION = 30, FS = 30;

export async function run(root, ctx) {
  root.innerHTML = `
  <div class="card">
    <div class="stage" style="aspect-ratio:4/3"><video id="v" playsinline muted autoplay></video><div class="msg"><span id="st">후면 카메라와 플래시를 손가락 끝으로 가볍게 덮어 주세요</span></div></div>
    <div class="bar"><i id="pg"></i></div>
    <div class="grid g3"><div class="kpi"><div class="k">맥박</div><div class="v" id="hr">--<small>bpm</small></div></div><div class="kpi"><div class="k">신호 품질</div><div class="v" id="q" style="font-size:18px">-</div></div><div class="kpi"><div class="k">남은 시간</div><div class="v" id="left">${DURATION}<small>초</small></div></div></div>
    <canvas id="wave" style="width:100%;height:64px;display:block;margin-top:10px"></canvas>
    <div id="torch" class="muted" style="margin-top:6px"></div>
    <button class="btn primary block" id="go" style="margin-top:10px">측정 시작</button>
  </div>
  <div class="card"><h3>측정 방법</h3><p class="muted">검지 끝으로 카메라 렌즈와 플래시를 함께 덮고, 누르지 말고 가볍게 댑니다. 플래시가 켜지지 않는 기종은 밝은 조명 아래에서 측정합니다.</p></div>`;
  const v = root.querySelector('#v'), work = document.createElement('canvas'), wc = work.getContext('2d', { willReadFrequently: true });
  let stream = null, stopLoop = null, samples = [], t0 = 0, lastLive = 0, covered = 0, total = 0;
  const st = t => root.querySelector('#st').textContent = t;
  const cleanup = () => { stopLoop && stopLoop(); stopStream(stream); keepAwake(false); };

  root.querySelector('#go').onclick = async () => {
    root.querySelector('#go').disabled = true;
    let torchOn = false;
    try { ({ stream, torchOn } = await openCamera('environment', true)); } catch (e) { st('카메라 권한이 필요합니다'); root.querySelector('#go').disabled = false; return; }
    root.querySelector('#torch').textContent = torchOn ? '플래시 켜짐' : '이 기종은 웹에서 플래시를 켤 수 없습니다. 밝은 조명 아래에서 측정하세요.';
    v.srcObject = stream; await v.play().catch(() => {});
    keepAwake(true);
    samples = []; covered = 0; total = 0; lastLive = 0; t0 = performance.now();
    stopLoop = onVideoFrame(v, mt => {
      const W = v.videoWidth, H = v.videoHeight;
      if (!W) return;
      work.width = 64; work.height = 48;
      wc.drawImage(v, W * .25, H * .25, W * .5, H * .5, 0, 0, 64, 48);
      const d = wc.getImageData(0, 0, 64, 48).data;
      let r = 0, g = 0, b = 0;
      for (let i = 0; i < d.length; i += 4) { r += d[i]; g += d[i + 1]; b += d[i + 2]; }
      const n = d.length / 4; r /= n; g /= n; b /= n;
      total++;
      const ok = r > 90 && r > g * 1.6 && r > b * 1.6;
      if (ok) { covered++; samples.push({ t: mt, v: r }); st('측정 중 · 손가락을 움직이지 마세요'); } else st('손가락으로 렌즈를 완전히 덮어 주세요');
      const el = (performance.now() - t0) / 1000;
      root.querySelector('#pg').style.width = Math.min(100, el / DURATION * 100) + '%';
      root.querySelector('#left').innerHTML = Math.max(0, Math.ceil(DURATION - el)) + '<small>초</small>';
      if (el > 6 && performance.now() - lastLive > 1000 && samples.length > FS * 4) {
        lastLive = performance.now();
        const last = samples[samples.length - 1].t, res = analyzePulse(samples.filter(s => s.t >= last - 10), FS, 'mono');
        if (res) {
          root.querySelector('#hr').innerHTML = (res.sqi >= 0.2 ? Math.round(res.hr) : '--') + '<small>bpm</small>';
          root.querySelector('#q').textContent = res.sqi >= 0.5 ? '좋음' : res.sqi >= 0.3 ? '보통' : '낮음';
          drawLine(root.querySelector('#wave'), res.filtered.slice(-FS * 6), '#E8664A');
        }
      }
      if (el >= DURATION) finish(torchOn);
    });
  };

  function finish(torchOn) {
    stopLoop && stopLoop(); stopLoop = null; stopStream(stream); stream = null; keepAwake(false); beep(1320, .3);
    const res = analyzePulse(samples, FS, 'mono');
    if (!res) { st('신호가 부족합니다. 손가락 위치를 바꿔 다시 측정해 주세요'); root.querySelector('#go').disabled = false; return; }
    ctx.save({
      metrics: { hr: round(res.hr, 0), sqi: round(res.sqi, 2), rmssd: round(res.hrv?.rmssd, 0), sdnn: round(res.hrv?.sdnn, 0), pnn50: round(res.hrv?.pnn50, 0), coverage: round(covered / Math.max(1, total) * 100, 0), torch: torchOn ? 1 : 0 },
      flags: pulseFlags(res, ctx, '손가락 카메라'),
      summary: `맥박 ${Math.round(res.hr)}bpm, 신호 품질 ${res.sqi.toFixed(2)}${res.hrv ? `, RMSSD ${Math.round(res.hrv.rmssd)}ms(참고)` : ''}`
    });
  }
  return cleanup;
}
