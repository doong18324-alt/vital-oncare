import { openCamera, stopStream, onVideoFrame, mediapipe, createWithFallback, keepAwake, beep, countdown } from '../sensors.js';
import { round } from '../ui.js';

const L1 = 0.15, L2 = 0.85;

function gaitFlags(speed, ctx) {
  if (speed == null) return [{ domain: 'mobility', level: 'risk', text: '보행 수행 불가' }];
  if (ctx.group === 'teen') return [{ domain: 'mobility', level: 'note', text: `보행속도 ${speed} m/s` }];
  return [{ domain: 'mobility', level: speed < 0.8 ? 'risk' : speed < 1.0 ? 'warn' : 'ok', text: `보행속도 ${speed} m/s (1.0 m/s 미만 신체수행 저하)` }];
}

export async function run(root, ctx) {
  let mode = 'camera', stream = null, stopLoop = null, lm = null, timer = null;
  const cleanup = () => { stopLoop && stopLoop(); stopStream(stream); clearInterval(timer); keepAwake(false); };

  const render = () => {
    cleanup();
    root.innerHTML = `
    <div class="seg"><button data-m="camera" class="${mode === 'camera' ? 'on' : ''}">카메라 자동</button><button data-m="manual" class="${mode === 'manual' ? 'on' : ''}">초시계</button></div>
    ${mode === 'camera' ? `
    <div class="card">
      <p class="muted">휴대폰을 걷는 길 옆에 가로로 세워 둡니다. 화면의 두 빨간 선에 맞춰 바닥에 테이프를 붙이고 실제 거리를 입력합니다. 대상자는 첫 선보다 2m 앞에서 출발해 두 번째 선을 지나 2m 더 걷습니다(가속·감속 구간 제외).</p>
      <label class="field" style="margin-top:10px"><span>두 선 사이 실제 거리 (m)</span><input class="input" id="dist" type="number" inputmode="decimal" value="4" step="0.1" min="1" max="10"></label>
      <div class="stage" id="stage" style="aspect-ratio:16/9"><video id="v" playsinline muted autoplay></video><canvas class="ov" id="ov"></canvas><div class="msg"><span id="st">카메라를 켜 주세요</span></div></div>
      <div class="grid g2" style="margin-top:10px"><div class="kpi"><div class="k">통과 시간</div><div class="v" id="tt">--<small>초</small></div></div><div class="kpi"><div class="k">보행속도</div><div class="v" id="sp">--<small>m/s</small></div></div></div>
      <div class="row" style="margin-top:10px"><button class="btn teal" id="cam">카메라 켜기</button><button class="btn primary" id="arm" disabled>측정 대기</button></div>
      <div class="list" id="trials" style="margin-top:8px"></div>
      <button class="btn primary block hide" id="save" style="margin-top:8px">빠른 시행 기준으로 저장</button>
    </div>` : `
    <div class="card center">
      <p class="muted" style="text-align:left">4m 구간 앞뒤로 1~2m 여유를 두고 평소 속도로 걷게 합니다. 발이 시작선을 넘는 순간 시작, 끝선을 넘는 순간 정지를 누릅니다.</p>
      <label class="field" style="text-align:left;margin-top:10px"><span>구간 거리 (m)</span><input class="input" id="dist" type="number" inputmode="decimal" value="4" step="0.1" min="1" max="10"></label>
      <div class="bigtime" id="t">0.00</div>
      <button class="btn teal big block" id="sw" style="margin-top:12px">시작</button>
      <div class="list" id="trials" style="margin-top:8px;text-align:left"></div>
      <button class="btn primary block hide" id="save" style="margin-top:8px">빠른 시행 기준으로 저장</button>
    </div>`}`;
    root.querySelectorAll('[data-m]').forEach(b => b.onclick = () => { mode = b.dataset.m; render(); });
    trials = [];
    if (mode === 'camera') setupCamera(); else setupManual();
    root.querySelector('#save').onclick = save;
  };

  let trials = [];
  const addTrial = (time) => {
    const d = Number(root.querySelector('#dist').value) || 4;
    trials.push({ time: round(time, 2), dist: d, speed: round(d / time, 2) });
    root.querySelector('#trials').innerHTML = trials.map((t, i) => `<div class="it"><div class="grow"><div class="ttl">${i + 1}회: ${t.speed} m/s</div><div class="sub">${t.dist}m / ${t.time}초</div></div></div>`).join('');
    root.querySelector('#save').classList.remove('hide');
  };

  function save() {
    const best = trials.reduce((a, b) => (b.speed > (a?.speed || 0) ? b : a), null);
    const mean = round(trials.reduce((s, t) => s + t.speed, 0) / trials.length, 2);
    ctx.save({ metrics: { speed: best.speed, meanSpeed: mean, trials: trials.length, dist: best.dist, method: mode }, flags: gaitFlags(best.speed, ctx), summary: `보행속도 ${best.speed} m/s (${trials.length}회 중 최고, ${mode === 'camera' ? '카메라' : '초시계'})` });
  }

  function setupManual() {
    let t0 = null;
    const btn = root.querySelector('#sw');
    btn.onclick = () => {
      if (t0 == null) { t0 = performance.now(); beep(1000, .1); btn.textContent = '정지'; timer = setInterval(() => root.querySelector('#t').textContent = ((performance.now() - t0) / 1000).toFixed(2), 50); }
      else { clearInterval(timer); const t = (performance.now() - t0) / 1000; t0 = null; beep(1320, .1); btn.textContent = '다음 시행 시작'; addTrial(t); }
    };
  }

  function setupCamera() {
    const v = root.querySelector('#v'), ov = root.querySelector('#ov'), oc = ov.getContext('2d');
    const st = t => root.querySelector('#st').textContent = t;
    let armed = false, crossed1 = null, prevX = null, dir = 0;
    const drawLines = (W, H, hx) => {
      oc.clearRect(0, 0, W, H);
      oc.strokeStyle = '#ff3b30'; oc.lineWidth = 4;
      [L1, L2].forEach(p => { oc.beginPath(); oc.moveTo(W * p, 0); oc.lineTo(W * p, H); oc.stroke(); });
      if (hx != null) { oc.fillStyle = '#30d158'; oc.beginPath(); oc.arc(hx * W, H * 0.5, 10, 0, Math.PI * 2); oc.fill(); }
    };
    root.querySelector('#cam').onclick = async () => {
      try { ({ stream } = await openCamera('environment')); } catch (e) { st('카메라 권한이 필요합니다'); return; }
      v.srcObject = stream; await v.play().catch(() => {});
      st('자세 인식 모델 불러오는 중');
      try {
        const { v: mp, files } = await mediapipe();
        lm = lm || await createWithFallback(mp.PoseLandmarker, files, { baseOptions: { modelAssetPath: 'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task' }, runningMode: 'VIDEO', numPoses: 1 });
      } catch (e) { lm = null; }
      if (!lm) { st('자세 인식을 쓸 수 없습니다. 초시계 모드를 사용하세요'); return; }
      st('준비되면 측정 대기를 누르세요');
      root.querySelector('#arm').disabled = false;
      keepAwake(true);
      stopLoop = onVideoFrame(v, () => {
        const W = v.videoWidth, H = v.videoHeight;
        if (!W) return;
        if (ov.width !== W) { ov.width = W; ov.height = H; root.querySelector('#stage').style.aspectRatio = `${W}/${H}`; }
        let hx = null;
        try {
          const r = lm.detectForVideo(v, performance.now());
          const p = r.landmarks?.[0];
          if (p && p[23] && p[24] && (p[23].visibility ?? 1) > 0.3) hx = (p[23].x + p[24].x) / 2;
        } catch (e) {}
        drawLines(W, H, hx);
        const now = performance.now() / 1000;
        if (armed && hx != null && prevX != null) {
          for (const [lineIdx, L] of [[1, L1], [2, L2]]) {
            const crossedNow = (prevX - L) * (hx - L) < 0;
            if (!crossedNow) continue;
            const tc = now;
            if (crossed1 == null) { crossed1 = { t: tc, line: lineIdx }; dir = lineIdx; beep(1000, .1); st('통과 중'); }
            else if (lineIdx !== crossed1.line) {
              const time = tc - crossed1.t; armed = false; crossed1 = null; beep(1320, .2);
              root.querySelector('#tt').innerHTML = time.toFixed(2) + '<small>초</small>';
              const d = Number(root.querySelector('#dist').value) || 4;
              root.querySelector('#sp').innerHTML = (d / time).toFixed(2) + '<small>m/s</small>';
              addTrial(time);
              st('완료. 다음 시행은 측정 대기를 누르세요');
              root.querySelector('#arm').disabled = false;
            }
          }
        }
        prevX = hx;
      });
    };
    root.querySelector('#arm').onclick = async () => { root.querySelector('#arm').disabled = true; crossed1 = null; await countdown(root.querySelector('#st'), 3); st('걸어오세요'); armed = true; };
  }
  render();
  return cleanup;
}
