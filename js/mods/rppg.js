import { analyzePulse } from '../dsp.js';
import { openCamera, stopStream, onVideoFrame, mediapipe, createWithFallback, keepAwake, beep } from '../sensors.js';
import { drawLine, round } from '../ui.js';

const DURATION = 30, FS = 30;

export function pulseFlags(res, ctx, src) {
  const flags = [];
  if (!res) return flags;
  const hr = Math.round(res.hr);
  if (res.sqi < 0.3) flags.push({ domain: 'cardio', level: 'note', text: `${src} 맥박 ${hr}bpm, 신호 품질 낮음(재측정 권장)` });
  else flags.push({ domain: 'cardio', level: hr < 50 || hr > 100 ? 'warn' : 'ok', text: `${src} 맥박 ${hr}bpm` });
  return flags;
}

const WARM = 3;
const isSkin = (R, G, B) => {
  const Y = .299 * R + .587 * G + .114 * B, Cr = .5 * R - .4187 * G - .0813 * B + 128, Cb = -.1687 * R - .3313 * G + .5 * B + 128;
  return Y > 35 && Y < 245 && Cr >= 133 && Cr <= 178 && Cb >= 72 && Cb <= 130;
};

async function lockCamera(stream) {
  const tr = stream && stream.getVideoTracks()[0];
  if (!tr || !tr.getCapabilities) return false;
  try {
    const c = tr.getCapabilities(), cur = tr.getSettings(), adv = {};
    if (c.whiteBalanceMode && c.whiteBalanceMode.includes('manual')) adv.whiteBalanceMode = 'manual';
    if (c.exposureMode && c.exposureMode.includes('manual') && c.exposureTime && cur.exposureTime) { adv.exposureMode = 'manual'; adv.exposureTime = cur.exposureTime; }
    if (!Object.keys(adv).length) return false;
    await tr.applyConstraints({ advanced: [adv] });
    return true;
  } catch (e) { return false; }
}

export async function run(root, ctx) {
  root.innerHTML = `
  <div class="card">
    <div class="stage" id="stage"><video id="v" class="mirror" playsinline muted autoplay></video><canvas class="ov mirror" id="ov"></canvas><div class="msg"><span id="st">얼굴을 화면 가운데에 맞춰 주세요</span></div></div>
    <div class="bar"><i id="pg"></i></div>
    <div class="grid g3"><div class="kpi"><div class="k">맥박</div><div class="v" id="hr">--<small>bpm</small></div></div><div class="kpi"><div class="k">신호 품질</div><div class="v" id="q" style="font-size:18px">-</div></div><div class="kpi"><div class="k">남은 시간</div><div class="v" id="left">${DURATION + WARM}<small>초</small></div></div></div>
    <canvas id="wave" style="width:100%;height:64px;display:block;margin-top:10px"></canvas>
    <button class="btn primary block" id="go" style="margin-top:10px">측정 시작</button>
  </div>
  <div class="card"><h3>정확하게 재는 방법</h3><p class="muted">휴대폰을 거치대나 책상에 세워 고정하고, 얼굴이 화면의 1/3 이상 차도록 30~50cm 앞에 앉습니다. 창문이나 조명을 정면으로 마주 보고(역광·형광등 깜빡임 피하기), 앞머리로 이마를 가리지 않습니다. 측정 중에는 말하지 말고 편하게 숨 쉬며 움직이지 않습니다. 처음 3초는 카메라 안정화 시간입니다. 영상은 저장·전송하지 않습니다. 건강관리 참고용이며 의료기기가 아닙니다.</p></div>`;

  const v = root.querySelector('#v'), ov = root.querySelector('#ov'), oc = ov.getContext('2d');
  const work = document.createElement('canvas'), wc = work.getContext('2d', { willReadFrequently: true });
  let stream = null, stopLoop = null, det = null, box = null, raw = null, samples = [], rs = [[], [], []], t0 = 0, lastLive = 0, frame = 0, moves = 0, lastC = null, lumS = 0, lumN = 0, locked = false, misses = 0;

  const cleanup = () => { stopLoop && stopLoop(); stopStream(stream); keepAwake(false); };
  const st = t => root.querySelector('#st').textContent = t;

  root.querySelector('#go').onclick = async () => {
    const btn = root.querySelector('#go');
    btn.disabled = true;
    try { ({ stream } = await openCamera('user')); } catch (e) { st('카메라 권한이 필요합니다 (https 주소에서 허용)'); btn.disabled = false; return; }
    v.srcObject = stream; await v.play().catch(() => {});
    keepAwake(true);
    st('얼굴 인식 모델 불러오는 중');
    if (!det) {
      try {
        const { v: mp, files } = await mediapipe();
        det = await createWithFallback(mp.FaceDetector, files, { baseOptions: { modelAssetPath: 'https://storage.googleapis.com/mediapipe-models/face_detector/blaze_face_short_range/float16/1/blaze_face_short_range.tflite' }, runningMode: 'VIDEO', minDetectionConfidence: 0.5 });
      } catch (e) { det = null; }
    }
    samples = []; rs = [[], [], []]; box = null; raw = null; frame = 0; moves = 0; lastC = null; lumS = 0; lumN = 0; lastLive = 0; locked = false; misses = 0;
    t0 = performance.now();
    stopLoop = onVideoFrame(v, mt => {
      const W = v.videoWidth, H = v.videoHeight;
      if (!W) return;
      if (work.width !== W) { work.width = W; work.height = H; ov.width = W; ov.height = H; root.querySelector('#stage').style.aspectRatio = `${W}/${H}`; }
      wc.drawImage(v, 0, 0, W, H);
      frame++;
      const el = (performance.now() - t0) / 1000;
      if (!locked && el > WARM - 0.5) { locked = true; lockCamera(stream); }
      if (det && frame % 3 === 0) {
        try {
          const r = det.detectForVideo(v, performance.now());
          const bb = r.detections?.[0]?.boundingBox;
          if (bb) { raw = { x: bb.originX, y: bb.originY, w: bb.width, h: bb.height }; misses = 0; }
          else if (++misses > 10) { raw = null; box = null; }
        } catch (e) {}
      } else if (!det) { const bw = W * 0.45; raw = { x: (W - bw) / 2, y: H * 0.2, w: bw, h: bw * 1.2 }; }
      if (raw) {
        if (!box) box = { ...raw };
        else {
          const dc = Math.hypot(raw.x + raw.w / 2 - box.x - box.w / 2, raw.y + raw.h / 2 - box.y - box.h / 2), ds = Math.abs(raw.w - box.w) / box.w;
          if (dc > box.w * 0.03 || ds > 0.05) { const a = dc > box.w * 0.15 ? 0.5 : 0.15; box = { x: box.x + a * (raw.x - box.x), y: box.y + a * (raw.y - box.y), w: box.w + a * (raw.w - box.w), h: box.h + a * (raw.h - box.h) }; }
        }
      }
      oc.clearRect(0, 0, W, H);
      if (box) {
        const c = { x: box.x + box.w / 2, y: box.y + box.h / 2 };
        if (lastC && Math.hypot(c.x - lastC.x, c.y - lastC.y) > box.w * 0.06) moves++;
        lastC = c;
        const rois = [[.3, .02, .4, .14], [.14, .52, .22, .16], [.64, .52, .22, .16]].map(([a, b, c2, d]) => ({ x: box.x + box.w * a, y: box.y + box.h * b, w: box.w * c2, h: box.h * d }));
        let r = 0, g = 0, b = 0, n = 0, lum = 0, all = 0;
        const per = [];
        for (const q of rois) {
          const x = Math.max(0, q.x | 0), y = Math.max(0, q.y | 0), w = Math.min(W - x, q.w | 0), h = Math.min(H - y, q.h | 0);
          let pr = 0, pg = 0, pb = 0, pn = 0;
          if (w >= 2 && h >= 2) {
            const d = wc.getImageData(x, y, w, h).data;
            for (let i = 0; i < d.length; i += 4) { const R = d[i], G = d[i + 1], B = d[i + 2]; lum += .299 * R + .587 * G + .114 * B; all++; if (isSkin(R, G, B)) { pr += R; pg += G; pb += B; pn++; } }
          }
          per.push(pn > 30 ? { r: pr / pn, g: pg / pn, b: pb / pn } : null);
          r += pr; g += pg; b += pb; n += pn;
        }
        const L = all ? lum / all : 0;
        if (el >= WARM && n > 80) {
          samples.push({ t: mt, r: r / n, g: g / n, b: b / n });
          per.forEach((p, k) => p && rs[k].push({ t: mt, ...p }));
          lumS += L; lumN++;
        }
        st(el < WARM ? '카메라 안정화 중' : box.w < W * 0.22 ? '조금 더 가까이 와 주세요' : L < 60 ? '조명이 어둡습니다' : L > 215 ? '너무 밝습니다' : '측정 중 · 움직이지 마세요');
        oc.lineWidth = 3; oc.strokeStyle = '#30d158'; oc.strokeRect(box.x, box.y, box.w, box.h);
        oc.fillStyle = 'rgba(48,209,88,.22)'; rois.forEach(q => oc.fillRect(q.x, q.y, q.w, q.h));
      } else st('얼굴을 찾고 있습니다');
      const tot = DURATION + WARM;
      root.querySelector('#pg').style.width = Math.min(100, el / tot * 100) + '%';
      root.querySelector('#left').innerHTML = Math.max(0, Math.ceil(tot - el)) + '<small>초</small>';
      if (el > WARM + 8 && performance.now() - lastLive > 1000 && samples.length > FS * 6) {
        lastLive = performance.now();
        const last = samples[samples.length - 1].t, res = analyzePulse(samples.filter(s => s.t >= last - 12), FS);
        if (res) {
          root.querySelector('#hr').innerHTML = (res.sqi >= 0.25 ? Math.round(res.hr) : '--') + '<small>bpm</small>';
          root.querySelector('#q').textContent = res.sqi >= 0.5 ? '좋음' : res.sqi >= 0.3 ? '보통' : '낮음';
          drawLine(root.querySelector('#wave'), res.filtered.slice(-FS * 6));
        }
      }
      if (el >= tot) finish();
    });
  };

  function finish() {
    stopLoop && stopLoop(); stopLoop = null; stopStream(stream); stream = null; keepAwake(false); beep(1320, .3);
    const span = samples.length > 1 ? samples[samples.length - 1].t - samples[0].t : 0;
    const fps = span ? (samples.length - 1) / span : 0;
    const cands = [['전체', samples], ['이마', rs[0]], ['왼뺨', rs[1]], ['오른뺨', rs[2]]]
      .map(([roi, ss]) => { const r = ss.length > FS * 10 ? analyzePulse(ss, FS) : null; return r && { ...r, roi }; }).filter(Boolean);
    if (!cands.length) { st('얼굴 신호가 부족합니다. 다시 측정해 주세요'); root.querySelector('#go').disabled = false; return; }
    cands.sort((a, b) => b.sqi - a.sqi);
    let res = cands[0];
    const agree = cands.filter(c => c.sqi >= 0.3 && Math.abs(c.hr - res.hr) <= 6);
    if (agree.length >= 2) res = { ...res, hr: agree.reduce((s, c) => s + c.hr * c.sqi, 0) / agree.reduce((s, c) => s + c.sqi, 0) };
    root.querySelector('#hr').innerHTML = Math.round(res.hr) + '<small>bpm</small>';
    const flags = pulseFlags(res, ctx, '얼굴 카메라');
    if (moves > 15) flags.push({ domain: 'cardio', level: 'note', text: '측정 중 움직임 많음' });
    if (fps && fps < 20) flags.push({ domain: 'cardio', level: 'note', text: `카메라 프레임 낮음(${fps.toFixed(0)}fps), 밝은 곳에서 재측정 권장` });
    ctx.save({
      metrics: { hr: round(res.hr, 0), sqi: round(res.sqi, 2), method: res.method, roi: res.roi, agree: agree.length, rmssd: round(res.hrv?.rmssd, 0), sdnn: round(res.hrv?.sdnn, 0), pnn50: round(res.hrv?.pnn50, 0), beats: res.hrv?.beats ?? null, fps: round(fps, 1), moves, light: round(lumN ? lumS / lumN : 0, 0), detector: det ? 'auto' : 'guide' },
      flags,
      summary: `맥박 ${Math.round(res.hr)}bpm, 신호 품질 ${res.sqi.toFixed(2)}${res.hrv ? `, RMSSD ${Math.round(res.hrv.rmssd)}ms(참고)` : ''}`
    });
  }
  return cleanup;
}
