// 온바디: 아이폰·아이패드 카메라 정적 체형분석 시제품
// 판정 기준: 정적 체형분석 판정 기준(2026.11.27 최종본). MediaPipe Pose(33점) + 사람 영역 분할 사용
import { FilesetResolver, PoseLandmarker } from './vendor/vision_bundle.mjs';

const $ = s => document.querySelector(s);
const view = $('#view');
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const toast = t => { const d = document.createElement('div'); d.className = 'toast'; d.textContent = t; document.body.appendChild(d); setTimeout(() => d.remove(), 2600); };
const DEG = 180 / Math.PI;
const median = a => { const s = a.filter(v => v != null && isFinite(v)).sort((x, y) => x - y); if (!s.length) return null; const m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
const sd = a => { const s = a.filter(v => v != null && isFinite(v)); if (s.length < 2) return 0; const m = s.reduce((p, v) => p + v, 0) / s.length; return Math.sqrt(s.reduce((p, v) => p + (v - m) ** 2, 0) / (s.length - 1)); };
const r1 = v => v == null ? null : Math.round(v * 10) / 10;

/* ---------- MediaPipe 33점 번호 ---------- */
const P = { nose: 0, lEar: 7, rEar: 8, lSh: 11, rSh: 12, lWr: 15, rWr: 16, lPinky: 17, rPinky: 18, lIndex: 19, rIndex: 20, lHip: 23, rHip: 24, lKnee: 25, rKnee: 26, lAnk: 27, rAnk: 28, lHeel: 29, rHeel: 30, lToe: 31, rToe: 32 };
const BONES = [[11, 12], [11, 13], [13, 15], [12, 14], [14, 16], [11, 23], [12, 24], [23, 24], [23, 25], [25, 27], [24, 26], [26, 28], [27, 29], [29, 31], [27, 31], [28, 30], [30, 32], [28, 32], [15, 17], [15, 19], [17, 19], [16, 18], [16, 20], [18, 20], [7, 11], [8, 12]];
const MODELS = {
  lite: 'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/latest/pose_landmarker_lite.task',
  full: 'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_full/float16/latest/pose_landmarker_full.task',
  heavy: 'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_heavy/float16/latest/pose_landmarker_heavy.task'
};

/* ---------- 판정 항목 12개 ---------- */
// cut: [노랑 시작, 빨강 시작], dir: 'up'(클수록 나쁨) | 'down'(작을수록 나쁨)
const ITEMS = [
  { id: 'shoulder', name: '어깨 높이 비대칭', view: '정면', unit: '°', cut: [4, 7] },
  { id: 'pelvis', name: '골반 측방 경사', view: '정면', unit: '°', cut: [5, 8] },
  { id: 'rot', name: '골반 수평면 회전', view: '정면+측면', unit: '°', cut: [7, 10], note: '저정밀 지표, 시험 필요' },
  { id: 'leg', name: '하지 관상면 정렬', view: '정면', unit: '°', cut: [3, 6] },
  { id: 'fhp', name: '전방 머리 자세', view: '측면', unit: '°', cut: [25, 40] },
  { id: 'rshoulder', name: '어깨 안쪽 돌림 의심', view: '후면', unit: '', cut: [0.30, 0.55], ratio: true, note: '손 회전 비율(대리 지표), 시험 필요' },
  { id: 'upper', name: '상체 전방 자세', view: '측면', unit: '°', cut: [5, 8], note: '흉추 과후만 대리 지표' },
  { id: 'lordosis', name: '요추 과전만', view: '측면 실루엣', unit: '%', cut: [9, 10.5], ratio: true, strict: true, src: 'waist' },
  { id: 'flat', name: '흉추 후만·요추 전만 감소', view: '측면 실루엣', unit: '%', cut: [6.5, 5], ratio: true, dir: 'down', src: 'waist' },
  { id: 'antTilt', name: '골반 전방 경사 경향', view: '측면 실루엣', unit: '%', cut: [9, 10.5], ratio: true, strict: true, src: 'waist', note: '허리 깊이에서 간접 추정' },
  { id: 'postTilt', name: '골반 후방 경사 경향', view: '측면 실루엣', unit: '%', cut: [6.5, 5], ratio: true, dir: 'down', src: 'waist', note: '허리 깊이에서 간접 추정' },
  { id: 'knee', name: '슬관절 굴곡 자세', view: '측면', unit: '°', cut: [5, 10] }
];
function grade(it, v) {
  if (v == null || !isFinite(v)) return 'x';
  const [a, b] = it.cut;
  if (it.dir === 'down') return v < b ? 'r' : v < a ? 'y' : 'g';
  if (it.strict) return v > b ? 'r' : v > a ? 'y' : 'g';   // 허리 깊이: "초과" 기준
  return v >= b ? 'r' : v >= a ? 'y' : 'g';
}
const GL = { g: '초록', y: '노랑', r: '빨강', x: '판정 불가' };
const nearCut = (it, v) => !it.ratio && v != null && it.cut.some(c => Math.abs(v - c) <= 3);

/* ---------- 기하 계산 (화면 픽셀 좌표) ---------- */
const px = (lm, i, W, H) => ({ x: lm[i].x * W, y: lm[i].y * H, v: lm[i].visibility ?? 1, z: lm[i].z });
const mid = (a, b) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const vsHorizontal = (a, b) => { let t = Math.abs(Math.atan2(b.y - a.y, b.x - a.x) * DEG); if (t > 90) t = 180 - t; return t; };
const angleAt = (a, k, c) => { const v1 = [a.x - k.x, a.y - k.y], v2 = [c.x - k.x, c.y - k.y]; const cos = (v1[0] * v2[0] + v1[1] * v2[1]) / (Math.hypot(...v1) * Math.hypot(...v2)); return Math.acos(Math.max(-1, Math.min(1, cos))) * DEG; };
const deviation = (a, k, c) => 180 - angleAt(a, k, c);
// 기준선(a→c)에서 점 k가 어느 쪽에 있는지: 화면 x 방향 부호 거리
const offsetX = (a, k, c) => { const t = (k.y - a.y) / ((c.y - a.y) || 1e-6); return k.x - (a.x + (c.x - a.x) * t); };

function frontMetrics(lm, W, H) {
  const g = i => px(lm, i, W, H);
  const lSh = g(P.lSh), rSh = g(P.rSh), lHip = g(P.lHip), rHip = g(P.rHip);
  const midX = (lHip.x + rHip.x) / 2;
  const leg = (h, k, a) => { const d = deviation(h, k, a); const off = offsetX(h, k, a); const out = Math.sign(off) === Math.sign(k.x - midX); return { d, kind: d < 0.5 ? '' : out ? '내반(무릎 바깥쪽)' : '외반(무릎 안쪽)' }; };
  const L = leg(lHip, g(P.lKnee), g(P.lAnk)), R = leg(rHip, g(P.rKnee), g(P.rAnk));
  const trunk = Math.abs(mid(lSh, rSh).y - mid(lHip, rHip).y);
  return {
    shoulder: vsHorizontal(rSh, lSh), shoulderHigh: Math.abs(lSh.y - rSh.y) < 1 ? '수평' : lSh.y < rSh.y ? '왼쪽' : '오른쪽',
    pelvis: vsHorizontal(rHip, lHip), pelvisHigh: Math.abs(lHip.y - rHip.y) < 1 ? '수평' : lHip.y < rHip.y ? '왼쪽' : '오른쪽',
    legL: L.d, legLkind: L.kind, legR: R.d, legRkind: R.kind,
    hipWidthNorm: dist(lHip, rHip) / (trunk || 1)
  };
}

function sideInfo(lm, W, H) {
  const g = i => px(lm, i, W, H);
  const zl = [P.lSh, P.lHip, P.lKnee, P.lAnk, P.lEar].reduce((s, i) => s + lm[i].z, 0);
  const zr = [P.rSh, P.rHip, P.rKnee, P.rAnk, P.rEar].reduce((s, i) => s + lm[i].z, 0);
  const left = zl <= zr;   // z가 작을수록 카메라에 가까움
  const S = left ? { ear: P.lEar, sh: P.lSh, hip: P.lHip, knee: P.lKnee, ank: P.lAnk, heel: P.lHeel, toe: P.lToe } : { ear: P.rEar, sh: P.rSh, hip: P.rHip, knee: P.rKnee, ank: P.rAnk, heel: P.rHeel, toe: P.rToe };
  const feet = (g(P.lToe).x - g(P.lHeel).x) + (g(P.rToe).x - g(P.rHeel).x);
  const f = Math.sign(feet) || Math.sign(g(P.nose).x - g(S.ear).x) || 1;   // 바라보는 방향(+1: 화면 오른쪽)
  return { S, f, side: left ? '왼쪽' : '오른쪽' };
}
function sideMetrics(lm, W, H) {
  const g = i => px(lm, i, W, H);
  const { S, f, side } = sideInfo(lm, W, H);
  const ear = g(S.ear), sh = g(S.sh), hip = g(S.hip), knee = g(S.knee), ank = g(S.ank);
  const fhp = Math.atan2((ear.x - sh.x) * f, sh.y - ear.y) * DEG;
  const upper = Math.atan2((sh.x - ank.x) * f, ank.y - sh.y) * DEG;
  const kd = deviation(hip, knee, ank), koff = offsetX(hip, knee, ank) * f;
  const lHip = g(P.lHip), rHip = g(P.rHip);
  const trunk = Math.abs(sh.y - hip.y);
  return {
    side, f, fhp, upper: Math.abs(upper), upperDir: upper >= 0 ? '앞' : '뒤',
    knee: kd, kneeKind: kd < 0.5 ? '' : koff > 0 ? '굴곡(무릎 앞)' : '과신전(무릎 뒤)',
    hipGapNorm: Math.abs(lHip.x - rHip.x) / (trunk || 1),
    pts: { sh, hip }
  };
}
function backMetrics(lm, W, H) {
  const g = i => px(lm, i, W, H);
  const hand = (wr, ix, pk) => { const W_ = g(wr), I = g(ix), K = g(pk); const L = dist(W_, mid(I, K)); return L > 1 ? Math.abs(I.x - K.x) / L : null; };
  const a = hand(P.lWr, P.lIndex, P.lPinky), b = hand(P.rWr, P.rIndex, P.rPinky);
  return { handL: a, handR: b };
}
// 허리 깊이 비율: 측면 사람 영역의 등 쪽 윤곽선
function waistRatio(mask, mw, mh, lm, f) {
  if (!mask) return null;
  const { S } = sideInfo(lm, mw, mh);
  const sh = px(lm, S.sh, mw, mh), hip = px(lm, S.hip, mw, mh);
  const y0 = Math.round(Math.min(sh.y, hip.y)), y1 = Math.round(Math.max(sh.y, hip.y));
  if (y1 - y0 < 20) return null;
  const back = [];
  for (let y = y0; y <= y1; y++) {
    const t = (y - sh.y) / ((hip.y - sh.y) || 1), cx = Math.round(sh.x + (hip.x - sh.x) * t);
    if (cx < 0 || cx >= mw || mask[y * mw + cx] < 0.5) { back.push(null); continue; }
    let x = cx;   // 몸통 선에서 등 쪽으로 사람 영역 끝까지
    const step = -f;
    while (x + step >= 0 && x + step < mw && mask[y * mw + x + step] >= 0.5) x += step;
    back.push(x * -f);   // 클수록 더 뒤
  }
  const n = back.length, half = Math.floor(n / 2);
  const up = back.slice(0, half).filter(v => v != null), lo = back.slice(half).filter(v => v != null);
  if (up.length < 5 || lo.length < 5) return null;
  const d = Math.max(...up) - Math.min(...lo);
  return Math.max(0, d) / (y1 - y0) * 100;
}

/* ---------- 상태 ---------- */
const store = {
  get: (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch (e) { return d; } },
  set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
};
let S = null;            // 현재 측정 세션
let landmarker = null, landmarkerModel = null;
let stream = null, raf = 0, cleanup = null;
let tilt = { roll: null, pitch: null, ok: false };

async function getLandmarker(model) {
  if (landmarker && landmarkerModel === model) return landmarker;
  landmarker?.close?.();
  const fs = await FilesetResolver.forVisionTasks(new URL('./vendor/wasm', location.href).href.replace(/\/$/, ''));
  const make = delegate => PoseLandmarker.createFromOptions(fs, { baseOptions: { modelAssetPath: MODELS[model], delegate }, runningMode: 'VIDEO', numPoses: 1, outputSegmentationMasks: true });
  try { landmarker = await make('GPU'); } catch (e) { landmarker = await make('CPU'); }
  landmarkerModel = model;
  return landmarker;
}
async function openCamera(facing) {
  stopCamera();
  stream = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: facing, width: { ideal: 1280 }, height: { ideal: 1280 }, frameRate: { ideal: 30 } } });
  const v = document.createElement('video'); v.playsInline = true; v.muted = true; v.srcObject = stream; await v.play();
  return v;
}
function stopCamera() { stream?.getTracks().forEach(t => t.stop()); stream = null; }

/* ---------- 기울기(수평) 센서 ---------- */
function onMotion(e) {
  const a = e.accelerationIncludingGravity; if (!a || a.x == null) return;
  const land = Math.abs(screen.orientation?.angle ?? window.orientation ?? 0) === 90;
  const gx = land ? a.y : a.x, gy = land ? a.x : a.y;
  let roll = Math.atan2(gx, gy) * DEG; if (roll > 90) roll -= 180; if (roll < -90) roll += 180;
  const pitch = Math.atan2(a.z, Math.hypot(a.x, a.y)) * DEG;
  tilt = { roll, pitch, ok: Math.abs(roll) <= 1.5 && Math.abs(pitch) <= 6 };
}
async function startMotion() {
  try { if (typeof DeviceMotionEvent?.requestPermission === 'function') { const r = await DeviceMotionEvent.requestPermission(); if (r !== 'granted') return false; } } catch (e) { return false; }
  window.addEventListener('devicemotion', onMotion);
  return true;
}

/* ---------- 화면: 시작 ---------- */
function home() {
  stopCamera(); cancelAnimationFrame(raf);
  const st = store.get('ob.settings', { model: 'full', facing: 'environment', sex: '' });
  const hist = store.get('ob.sessions', []);
  view.innerHTML = `
    <h1>정적 체형분석</h1>
    <p class="muted">정면, 측면, 후면을 5초씩 촬영해 12개 항목을 초록·노랑·빨강으로 표시합니다. 자세 정렬의 단계이며 질환 판정이 아닙니다.</p>
    <div class="card">
      <label class="field"><span>대상자 코드</span><input class="input" id="code" placeholder="예: OB-001" value="${esc(st.lastCode || '')}"></label>
      <label class="field"><span>성별(허리 깊이 참고 범위 표시용)</span><div class="seg" id="sex"><button data-v="M">남성</button><button data-v="F">여성</button><button data-v="">선택 안 함</button></div></label>
      <label class="field"><span>카메라</span><div class="seg" id="cam"><button data-v="environment">후면 카메라</button><button data-v="user">전면(셀프)</button></div></label>
      <label class="field"><span>인식 모델</span><div class="seg" id="mdl"><button data-v="lite">빠름</button><button data-v="full">기본</button><button data-v="heavy">정밀</button></div></label>
      <button class="btn block" id="go" style="margin-top:14px">촬영 시작</button>
    </div>
    <div class="card"><h2>촬영 준비</h2>
      <ul class="checks">
        <li><span class="dot ok"></span>휴대폰은 세로로 삼각대에 고정, 높이는 골반 정도(약 90cm)</li>
        <li><span class="dot ok"></span>대상자와 거리 2.5~3m, 머리부터 발끝까지 화면에 모두 보이게</li>
        <li><span class="dot ok"></span>몸에 붙는 옷, 맨발 또는 얇은 양말, 머리카락은 귀가 보이게</li>
        <li><span class="dot ok"></span>측면 촬영 때는 두 팔을 가슴 앞에 가볍게 포개기(등 윤곽선 측정용)</li>
        <li><span class="dot ok"></span>후면 촬영 때는 팔을 편하게 내리고 손을 펴기</li>
      </ul></div>
    ${hist.length ? `<div class="card"><h2>이 기기의 측정 기록 ${hist.length}건</h2>${hist.slice(-8).reverse().map(h => `<div class="row" style="justify-content:space-between;padding:8px 0;border-bottom:1px solid var(--line)"><span>${esc(h.code)} · ${new Date(h.time).toLocaleString('ko-KR')}</span><button class="btn ghost" data-open="${h.id}" style="padding:8px 14px;font-size:15px">결과</button></div>`).join('')}
      <div class="row" style="margin-top:12px"><button class="btn ghost" id="csv">CSV 내려받기</button></div></div>` : ''}`;
  const seg = (id, key) => { const el = $(id); const set = v => { st[key] = v; el.querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.v === v)); }; el.querySelectorAll('button').forEach(b => b.onclick = () => set(b.dataset.v)); set(st[key] ?? ''); };
  seg('#sex', 'sex'); seg('#cam', 'facing'); seg('#mdl', 'model');
  view.querySelectorAll('[data-open]').forEach(b => b.onclick = () => { const s = hist.find(x => x.id === b.dataset.open); if (s) result(s); });
  $('#csv') && ($('#csv').onclick = () => exportCSV(hist));
  $('#go').onclick = async () => {
    const code = $('#code').value.trim(); if (!code) { toast('대상자 코드를 입력해 주세요'); return; }
    st.lastCode = code; store.set('ob.settings', st);
    const motion = await startMotion();
    S = { id: 'ob' + Date.now(), code, sex: st.sex, time: Date.now(), model: st.model, facing: st.facing, motion, views: {} };
    capture('front');
  };
}

/* ---------- 화면: 촬영 ---------- */
const VIEWS = { front: { name: '정면', next: 'side', tip: '카메라를 정면으로 보고 편하게 서 주세요. 발은 골반 너비로.' }, side: { name: '측면', next: 'back', tip: '옆으로 서서 앞을 보고, 두 팔은 가슴 앞에 가볍게 포개 주세요.' }, back: { name: '후면', next: null, tip: '카메라를 등지고 서서 팔은 편하게 내리고 손을 펴 주세요.' } };
async function capture(vk) {
  cancelAnimationFrame(raf);
  const V = VIEWS[vk], idx = ['front', 'side', 'back'].indexOf(vk);
  view.innerHTML = `
    <div class="steps">${[0, 1, 2, 3].map(i => `<i class="${i <= idx ? 'on' : ''}"></i>`).join('')}</div>
    <h1>${V.name} 촬영</h1><p class="muted" style="margin-top:0">${V.tip}</p>
    <div class="cap">
      <div><div class="stage" id="stage"><canvas id="cv"></canvas><div class="guide"></div><div class="badge" id="badge">불러오는 중…</div><div class="count" id="count"></div></div></div>
      <div>
        <div class="card"><h2>촬영 조건</h2><ul class="checks" id="checks"></ul>
          <div class="row" style="margin-top:14px"><button class="btn" id="shot" disabled style="flex:1">5초 촬영</button><button class="btn ghost" id="skip">건너뛰기</button></div>
          <div class="seg" style="margin-top:12px" id="mode"><button data-v="body" class="on">사람 형태</button><button data-v="bone">골격만</button><button data-v="3d">3D</button></div>
          <div class="three" id="three" hidden></div></div>
        <div class="card"><h2>실시간 값</h2><div class="live" id="live"></div></div>
      </div>
    </div>`;
  const cv = $('#cv'), ctx = cv.getContext('2d');
  let video, lm;
  try {
    $('#badge').textContent = '카메라 여는 중…';
    video = await openCamera(S.facing);
    $('#badge').textContent = '인식 모델 받는 중…';
    lm = await getLandmarker(S.model);
  } catch (e) {
    $('#badge').textContent = '시작하지 못했습니다';
    toast('카메라 또는 모델을 열지 못했습니다: ' + e.message); return;
  }
  $('#badge').textContent = V.name;
  // 처리용 캔버스: 긴 변 640px
  const vw = video.videoWidth, vh = video.videoHeight, sc = Math.min(1, 640 / Math.max(vw, vh));
  const W = Math.round(vw * sc), H = Math.round(vh * sc);
  const pc = document.createElement('canvas'); pc.width = W; pc.height = H; const pctx = pc.getContext('2d', { willReadFrequently: true });
  cv.width = W; cv.height = H;
  const mc = document.createElement('canvas'); mc.width = W; mc.height = H; const mctx = mc.getContext('2d');
  let mode = 'body', three = null, rec = null, last = null, lastMask = null, ts = 0;
  document.querySelectorAll('#mode button').forEach(b => b.onclick = async () => {
    mode = b.dataset.v; document.querySelectorAll('#mode button').forEach(x => x.classList.toggle('on', x === b));
    $('#three').hidden = mode !== '3d';
    if (mode === '3d' && !three) three = await makeThree($('#three'));
  });
  if (S.facing === 'user') cv.style.transform = 'scaleX(-1)';   // 화면만 거울처럼, 분석은 원본 방향
  const loop = () => {
    raf = requestAnimationFrame(loop);
    if (video.readyState < 2) return;
    pctx.drawImage(video, 0, 0, W, H);
    const now = performance.now(); if (now <= ts) return; ts = now;
    let res = null, mask = null;
    lm.detectForVideo(pc, now, r => {
      res = r.landmarks?.[0] ? { lm: r.landmarks[0].map(p => ({ x: p.x, y: p.y, z: p.z, visibility: p.visibility })), world: r.worldLandmarks?.[0]?.map(p => ({ x: p.x, y: p.y, z: p.z })) } : null;
      const m = r.segmentationMasks?.[0]; if (m && (mode === 'body' || (rec && vk === 'side'))) mask = { data: m.getAsFloat32Array(), w: m.width, h: m.height };
    });
    ctx.drawImage(pc, 0, 0);
    if (mask && mode === 'body') {
      const img = mctx.createImageData(mask.w, mask.h);
      for (let i = 0; i < mask.data.length; i++) if (mask.data[i] > 0.5) { img.data[i * 4] = 10; img.data[i * 4 + 1] = 132; img.data[i * 4 + 2] = 255; img.data[i * 4 + 3] = 105; }
      mctx.putImageData(img, 0, 0); ctx.drawImage(mc, 0, 0, W, H);
    }
    last = res; lastMask = mask;
    if (res) drawSkeleton(ctx, res.lm, W, H, vk);
    if (res && three && mode === '3d') three.update(res.world);
    const q = quality(res, W, H, vk);
    renderChecks(q);
    renderLive(res, W, H, vk, mask);
    $('#shot').disabled = !!rec || !q.ready;
    if (rec && res) {
      rec.frames.push(res.lm);
      const m = metricsOf(vk, res.lm, W, H, mask);
      rec.vals.push(m);
      if (now - rec.t0 >= 5000) finish();
    }
  };
  loop();
  const finish = () => {
    const r = rec; rec = null; $('#count').textContent = '';
    if (r.frames.length < 30) { toast('인식된 프레임이 부족합니다. 다시 촬영해 주세요'); return; }
    const keys = Object.keys(r.vals[0]).filter(k => typeof r.vals[0][k] === 'number');
    const med = {}; keys.forEach(k => med[k] = median(r.vals.map(v => v[k])));
    const strs = {}; Object.keys(r.vals[0]).filter(k => typeof r.vals[0][k] === 'string').forEach(k => { const c = {}; r.vals.forEach(v => c[v[k]] = (c[v[k]] || 0) + 1); strs[k] = Object.entries(c).sort((a, b) => b[1] - a[1])[0][0]; });
    // 정지 확인: 어깨 중점의 흔들림(화면 높이 대비)
    const shY = r.frames.map(f => (f[P.lSh].y + f[P.rSh].y) / 2), shX = r.frames.map(f => (f[P.lSh].x + f[P.rSh].x) / 2);
    const sway = Math.max(sd(shY), sd(shX)) * 100;
    S.views[vk] = { med, strs, n: r.frames.length, sway: r1(sway), tilt: r.tilt, W, H, frames: r.frames.map(f => f.map(p => [r4(p.x), r4(p.y), r4(p.z), r4(p.visibility)])) };
    if (sway > 1.5) toast('촬영 중 움직임이 커서 값이 흔들릴 수 있습니다');
    next();
  };
  const r4 = v => Math.round(v * 1e4) / 1e4;
  const next = () => { cleanupCapture(); V.next ? capture(V.next) : done(); };
  const cleanupCapture = () => { cancelAnimationFrame(raf); three?.dispose(); };
  $('#skip').onclick = () => { delete S.views[vk]; next(); };
  $('#shot').onclick = () => {
    let c = 3; $('#count').textContent = c;
    const iv = setInterval(() => {
      c--; if (c > 0) { $('#count').textContent = c; return; }
      clearInterval(iv); $('#count').textContent = '●';
      rec = { t0: performance.now(), frames: [], vals: [], tilt: tilt.roll == null ? null : { roll: r1(tilt.roll), pitch: r1(tilt.pitch) } };
    }, 1000);
  };
}
function metricsOf(vk, lm, W, H, mask) {
  if (vk === 'front') return frontMetrics(lm, W, H);
  if (vk === 'side') { const m = sideMetrics(lm, W, H); delete m.pts; m.waist = mask ? waistRatio(mask.data, mask.w, mask.h, lm, m.f) : null; return m; }
  return backMetrics(lm, W, H);
}

/* ---------- 촬영 조건 확인 ---------- */
function quality(res, W, H, vk) {
  const out = [];
  if (!res) { out.push(['사람이 화면에 보이지 않습니다', 'no']); return { items: out, ready: false }; }
  const lm = res.lm, need = [P.nose, P.lSh, P.rSh, P.lHip, P.rHip, P.lKnee, P.rKnee, P.lAnk, P.rAnk];
  const inFrame = need.every(i => lm[i].x > 0.02 && lm[i].x < 0.98 && lm[i].y > 0.02 && lm[i].y < 0.98);
  const heelsIn = Math.max(lm[P.lHeel].y, lm[P.rHeel].y) < 0.97;
  out.push([inFrame && heelsIn ? '머리부터 발끝까지 보임' : '전신이 화면 안에 들어오게 해 주세요', inFrame && heelsIn ? 'ok' : 'no']);
  const span = (Math.max(lm[P.lHeel].y, lm[P.rHeel].y) - lm[P.nose].y);
  const sizeOk = span > 0.5 && span < 0.88;
  out.push([sizeOk ? `거리 적당(몸 높이 ${Math.round(span * 100)}%)` : span <= 0.5 ? '조금 더 가까이(몸이 작게 보임)' : '조금 더 멀리(몸이 화면에 꽉 참)', sizeOk ? 'ok' : 'y']);
  const shW = Math.abs(lm[P.lSh].x - lm[P.rSh].x) * W, trunk = Math.abs((lm[P.lSh].y + lm[P.rSh].y) / 2 - (lm[P.lHip].y + lm[P.rHip].y) / 2) * H;
  const r = shW / (trunk || 1);
  const dirOk = vk === 'side' ? r < 0.35 : r > 0.55;
  out.push([dirOk ? `${VIEWS[vk].name} 방향 확인` : vk === 'side' ? '몸을 완전히 옆으로 돌려 주세요' : '몸을 카메라와 나란히 돌려 주세요', dirOk ? 'ok' : 'no']);
  if (tilt.roll == null) out.push(['기울기 센서 없음: 휴대폰 수평을 눈으로 맞춰 주세요', 'y']);
  else out.push([tilt.ok ? `수평 맞음(좌우 ${r1(tilt.roll)}°, 앞뒤 ${r1(tilt.pitch)}°)` : `휴대폰 수평을 맞춰 주세요(좌우 ${r1(tilt.roll)}°, 앞뒤 ${r1(tilt.pitch)}°)`, tilt.ok ? 'ok' : 'no']);
  const vis = need.every(i => (lm[i].visibility ?? 1) > 0.5);
  out.push([vis ? '관절 인식 양호' : '일부 관절 인식이 약합니다(조명·옷 확인)', vis ? 'ok' : 'y']);
  const ready = inFrame && heelsIn && dirOk && (tilt.roll == null || tilt.ok);
  return { items: out, ready };
}
function renderChecks(q) { const el = $('#checks'); if (!el) return; const h = q.items.map(([t, c]) => `<li><span class="dot ${c}"></span>${esc(t)}</li>`).join(''); if (el._h !== h) { el.innerHTML = h; el._h = h; } }
let liveT = 0;
function renderLive(res, W, H, vk, mask) {
  const now = performance.now(); if (now - liveT < 250) return; liveT = now;
  const el = $('#live'); if (!el) return;
  if (!res) { el.innerHTML = '<p class="muted">인식 대기</p>'; return; }
  const m = metricsOf(vk, res.lm, W, H, vk === 'side' ? mask : null), rows = [];
  if (vk === 'front') rows.push(['어깨 높이 비대칭', `${r1(m.shoulder)}° (${m.shoulderHigh} 높음)`], ['골반 측방 경사', `${r1(m.pelvis)}° (${m.pelvisHigh} 높음)`], ['하지 정렬 왼쪽', `${r1(m.legL)}° ${m.legLkind}`], ['하지 정렬 오른쪽', `${r1(m.legR)}° ${m.legRkind}`]);
  if (vk === 'side') rows.push(['측정 쪽', m.side], ['전방 머리 자세', `${r1(m.fhp)}°`], ['상체 전방 자세', `${r1(m.upper)}° ${m.upperDir}`], ['슬관절', `${r1(m.knee)}° ${m.kneeKind}`], ['허리 깊이 비율', m.waist == null ? (mask ? '윤곽선 인식 실패' : '사람 형태 보기에서 계산') : `${r1(m.waist)}%`]);
  if (vk === 'back') rows.push(['손 회전 비율 왼쪽', m.handL == null ? '-' : m.handL.toFixed(2)], ['손 회전 비율 오른쪽', m.handR == null ? '-' : m.handR.toFixed(2)]);
  el.innerHTML = rows.map(([a, b]) => `<div><span>${a}</span><b>${esc(b)}</b></div>`).join('');
}
function drawSkeleton(ctx, lm, W, H, vk) {
  ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(255,255,255,.9)';
  BONES.forEach(([a, b]) => { if ((lm[a].visibility ?? 1) < 0.3 || (lm[b].visibility ?? 1) < 0.3) return; ctx.beginPath(); ctx.moveTo(lm[a].x * W, lm[a].y * H); ctx.lineTo(lm[b].x * W, lm[b].y * H); ctx.stroke(); });
  const key = vk === 'side' ? Object.values(sideInfo(lm, W, H).S) : [P.lSh, P.rSh, P.lHip, P.rHip, P.lKnee, P.rKnee, P.lAnk, P.rAnk, P.lEar, P.rEar, P.lWr, P.rWr, P.lIndex, P.rIndex, P.lPinky, P.rPinky];
  key.forEach(i => { ctx.fillStyle = '#ffcc00'; ctx.beginPath(); ctx.arc(lm[i].x * W, lm[i].y * H, 5, 0, 7); ctx.fill(); });
  // 수직 기준선(측면): 발목에서 위로
  if (vk === 'side') { const { S } = sideInfo(lm, W, H); const a = lm[S.ank]; ctx.strokeStyle = 'rgba(255,204,0,.6)'; ctx.setLineDash([8, 8]); ctx.beginPath(); ctx.moveTo(a.x * W, a.y * H); ctx.lineTo(a.x * W, 0); ctx.stroke(); ctx.setLineDash([]); }
}

/* ---------- 3D 마네킹 ---------- */
async function makeThree(host) {
  const THREE = await import('three');
  const { OrbitControls } = await import('./vendor/OrbitControls.js');
  const w = host.clientWidth, h = host.clientHeight;
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true }); renderer.setPixelRatio(Math.min(2, devicePixelRatio)); renderer.setSize(w, h); host.appendChild(renderer.domElement);
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(35, w / h, 0.1, 20); cam.position.set(0, 0.1, 3.2);
  const ctl = new OrbitControls(cam, renderer.domElement); ctl.target.set(0, 0, 0);
  scene.add(new THREE.HemisphereLight(0xffffff, 0x99a0b0, 2.2)); const dl = new THREE.DirectionalLight(0xffffff, 1.4); dl.position.set(1, 2, 2); scene.add(dl);
  const mat = new THREE.MeshStandardMaterial({ color: 0x8fb4ff, roughness: .55 });
  const limbs = [[11, 13, .045], [13, 15, .04], [12, 14, .045], [14, 16, .04], [23, 25, .07], [25, 27, .055], [24, 26, .07], [26, 28, .055], [27, 31, .035], [28, 32, .035], [11, 12, .05], [23, 24, .07]];
  const meshes = limbs.map(([, , r]) => { const m = new THREE.Mesh(new THREE.CapsuleGeometry(r, 1, 6, 12), mat); scene.add(m); return m; });
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.13, 1, 6, 16), mat); torso.scale.set(1, 1, .6); scene.add(torso);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.11, 24, 16), mat); scene.add(head);
  const floor = new THREE.Mesh(new THREE.CircleGeometry(0.8, 48), new THREE.MeshBasicMaterial({ color: 0xd9dde6 })); floor.rotation.x = -Math.PI / 2; scene.add(floor);
  const v = p => new THREE.Vector3(p.x, -p.y, -p.z), up = new THREE.Vector3(0, 1, 0);
  const place = (m, a, b) => { const d = new THREE.Vector3().subVectors(b, a), len = d.length(); m.position.copy(a).addScaledVector(d, .5); m.quaternion.setFromUnitVectors(up, d.normalize()); m.scale.y = Math.max(.01, len); };
  let alive = true;
  const tick = () => { if (!alive) return; requestAnimationFrame(tick); ctl.update(); renderer.render(scene, cam); };
  tick();
  return {
    update(w) {
      if (!w) return;
      limbs.forEach(([a, b], i) => place(meshes[i], v(w[a]), v(w[b])));
      const sh = v(w[11]).add(v(w[12])).multiplyScalar(.5), hp = v(w[23]).add(v(w[24])).multiplyScalar(.5);
      place(torso, hp, sh); torso.scale.x = 1; torso.scale.z = .6;
      const ear = v(w[7]).add(v(w[8])).multiplyScalar(.5); head.position.copy(ear);
      floor.position.y = Math.min(v(w[29]).y, v(w[30]).y) - 0.02;
    },
    dispose() { alive = false; renderer.dispose(); }
  };
}

/* ---------- 판정 ---------- */
function done() {
  stopCamera();
  S.result = judge(S);
  const all = store.get('ob.sessions', []);
  const prev = all.filter(x => x.code === S.code).pop();
  if (prev) S.result.forEach(r => { if (r.border) { const p = prev.result?.find(x => x.id === r.id); r.confirmed = p && p.g === r.g; } });
  // 좌표 원본은 크기가 커서 기기 기록에는 요약만 남기고, 원본은 결과 화면에서 내려받는다
  const lite = JSON.parse(JSON.stringify(S)); Object.values(lite.views).forEach(v => delete v.frames);
  store.set('ob.sessions', all.concat([lite]).slice(-200));
  result(S);
}
function judge(s) {
  const F = s.views.front?.med, Fs = s.views.front?.strs, Sd = s.views.side?.med, Ss = s.views.side?.strs, B = s.views.back?.med;
  const val = {}, note = {};
  if (F) {
    val.shoulder = F.shoulder; note.shoulder = Fs.shoulderHigh === '수평' ? '' : `${Fs.shoulderHigh} 어깨가 높음`;
    val.pelvis = F.pelvis; note.pelvis = Fs.pelvisHigh === '수평' ? '' : `${Fs.pelvisHigh} 골반이 높음`;
    const worse = F.legL >= F.legR ? ['왼쪽', F.legL, Fs.legLkind] : ['오른쪽', F.legR, Fs.legRkind];
    val.leg = worse[1]; note.leg = `왼쪽 ${r1(F.legL)}° ${Fs.legLkind || ''}, 오른쪽 ${r1(F.legR)}° ${Fs.legRkind || ''}`.trim();
  }
  if (F && Sd && F.hipWidthNorm > 0.05) { const x = Math.min(1, Sd.hipGapNorm / F.hipWidthNorm); val.rot = Math.asin(x) * DEG; }
  if (Sd) {
    val.fhp = Sd.fhp; val.upper = Sd.upper; note.upper = `${Ss.upperDir}쪽으로 기움, 측정 쪽 ${Ss.side}`;
    val.knee = Sd.knee; note.knee = Ss.kneeKind || '';
    if (Sd.waist != null) ['lordosis', 'flat', 'antTilt', 'postTilt'].forEach(k => val[k] = Sd.waist);
  }
  if (B) { const h = [B.handL, B.handR].filter(v => v != null); if (h.length) { val.rshoulder = Math.max(...h); note.rshoulder = `왼손 ${B.handL == null ? '-' : B.handL.toFixed(2)}, 오른손 ${B.handR == null ? '-' : B.handR.toFixed(2)}`; } }
  return ITEMS.map(it => { const v = val[it.id]; const g = grade(it, v); return { id: it.id, v: v == null ? null : (it.ratio && it.unit === '' ? Math.round(v * 100) / 100 : r1(v)), g, border: g !== 'x' && nearCut(it, v), note: note[it.id] || '' }; });
}

/* ---------- 결과 ---------- */
function result(s) {
  cancelAnimationFrame(raf);
  const R = s.result || judge(s);
  const cnt = k => R.filter(r => r.g === k).length;
  const ref = s.sex === 'M' ? '남성 권고 범위 6.5~8.5%' : s.sex === 'F' ? '여성 권고 범위 7~9%' : '권고 범위 남성 6.5~8.5%, 여성 7~9%';
  view.innerHTML = `
    <div class="steps"><i class="on"></i><i class="on"></i><i class="on"></i><i class="on"></i></div>
    <h1>체형분석 결과</h1>
    <p class="muted" style="margin-top:0">${esc(s.code)} · ${new Date(s.time).toLocaleString('ko-KR')} · 초록 ${cnt('g')} · 노랑 ${cnt('y')} · 빨강 ${cnt('r')} · 판정 불가 ${cnt('x')}</p>
    <div class="card"><table class="res">${ITEMS.map(it => { const r = R.find(x => x.id === it.id); return `<tr>
      <td><div class="nm">${it.name}</div><div class="note">${it.view}${it.note ? ' · ' + it.note : ''}${r.note ? ' · ' + esc(r.note) : ''}${it.src === 'waist' && r.v != null ? ' · ' + ref : ''}${r.border ? ` · <b style="color:#b36b00">경계값 ±3° 이내: ${r.confirmed ? '이전 측정과 같은 등급이라 확정' : '다음 측정에서 같은 등급이면 확정'}</b>` : ''}</div></td>
      <td class="v">${r.v == null ? '-' : r.v + (it.unit === '%' ? '%' : it.unit)}</td>
      <td style="text-align:right"><span class="grade ${r.g}">${GL[r.g]}</span></td></tr>`; }).join('')}</table>
      <p class="muted small" style="margin-bottom:0">자세 정렬의 단계이며 질환 판정이 아닙니다. 기준값은 해부학적 지점 기준 문헌 값을 관절 중심점에 적용한 것이라 차이가 있을 수 있습니다. 전방 머리 자세, 어깨 안쪽 돌림, 골반 수평면 회전, 허리 깊이 비율은 시험 촬영 분포로 보정이 필요합니다.</p></div>
    <div class="card"><h2>촬영 정보</h2>${['front', 'side', 'back'].map(k => { const v = s.views[k]; return `<div class="row" style="justify-content:space-between;padding:6px 0;border-bottom:1px solid var(--line)"><span>${VIEWS[k].name}</span><span class="muted">${v ? `프레임 ${v.n} · 흔들림 ${v.sway}% · 수평 ${v.tilt ? v.tilt.roll + '°' : '센서 없음'}` : '촬영 안 함'}</span></div>`; }).join('')}
      <p class="muted small">인식 모델: ${s.model} · 카메라: ${s.facing === 'user' ? '전면' : '후면'}</p></div>
    <div class="row"><button class="btn" id="again">새 측정</button>${s.views.front?.frames || s.views.side?.frames || s.views.back?.frames ? '<button class="btn ghost" id="json">좌표 원본 내려받기</button>' : ''}<button class="btn ghost" id="home">처음으로</button></div>`;
  $('#again').onclick = home; $('#home').onclick = home;
  $('#json') && ($('#json').onclick = () => download(`onbody-${s.code}-${new Date(s.time).toISOString().slice(0, 16).replace(/[:T]/g, '')}.json`, JSON.stringify({ app: 'onbody', version: 1, landmarkModel: 'MediaPipe Pose ' + s.model, ...s }), 'application/json'));
}
function download(name, text, type) { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type })); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000); }
function exportCSV(hist) {
  const head = ['id', 'time', 'code', 'sex', ...ITEMS.flatMap(it => [it.id, it.id + '_grade'])];
  const rows = hist.map(s => [s.id, new Date(s.time).toISOString(), s.code, s.sex, ...ITEMS.flatMap(it => { const r = s.result?.find(x => x.id === it.id); return [r?.v ?? '', r ? GL[r.g] : '']; })]);
  download(`onbody-${new Date().toISOString().slice(0, 10)}.csv`, '﻿' + [head, ...rows].map(r => r.map(v => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n'), 'text/csv');
}

window.addEventListener('pagehide', stopCamera);
home();
