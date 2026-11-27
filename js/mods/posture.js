import { openCamera, stopStream, mediapipe, createWithFallback, beep, countdown } from '../sensors.js';
import { round } from '../ui.js';

const deg = (a, b) => Math.atan2(b.y - a.y, b.x - a.x) * 180 / Math.PI;

export async function run(root, ctx) {
  let stream = null, lm = null, view = 'front';
  const shots = {};
  const cleanup = () => stopStream(stream);
  root.innerHTML = `
  <div class="card"><p class="muted">몸에 붙는 옷을 입고 맨발로 섭니다. 휴대폰을 허리 높이에 세워 2~3m 앞(정면)과 옆(오른쪽)에서 각각 찍습니다. 자세 인식으로 어깨·골반 기울기와 머리 전방 정도를 계산합니다. 방사선 촬영을 대신하지 않는 관찰용 지표입니다.</p></div>
  <div class="seg"><button data-v="front" class="on">정면</button><button data-v="side">옆면</button></div>
  <div class="card">
    <div class="stage" id="stage"><video id="v" playsinline muted autoplay></video><canvas class="ov" id="ov"></canvas><div class="msg"><span id="st">카메라를 켜 주세요</span></div></div>
    <div class="row" style="margin-top:12px"><button class="btn ghost" id="cam">카메라 켜기</button><button class="btn primary" id="snap" disabled>5초 후 촬영</button></div>
    <div id="out" class="muted" style="margin-top:10px"></div>
  </div>
  <button class="btn primary block" id="save" disabled>결과 저장</button>`;
  const v = root.querySelector('#v'), ov = root.querySelector('#ov'), oc = ov.getContext('2d');
  const st = t => root.querySelector('#st').textContent = t;
  root.querySelectorAll('[data-v]').forEach(b => b.onclick = () => { view = b.dataset.v; root.querySelectorAll('[data-v]').forEach(x => x.classList.toggle('on', x === b)); st(view === 'front' ? '정면에서 전신이 보이게 서 주세요' : '오른쪽 옆모습이 보이게 서 주세요'); });
  root.querySelector('#cam').onclick = async () => {
    try { ({ stream } = await openCamera('environment')); } catch (e) { st('카메라 권한이 필요합니다'); return; }
    v.srcObject = stream; await v.play().catch(() => {});
    st('자세 인식 모델 불러오는 중');
    try { const { v: mp, files } = await mediapipe(); lm = lm || await createWithFallback(mp.PoseLandmarker, files, { baseOptions: { modelAssetPath: 'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task' }, runningMode: 'VIDEO', numPoses: 1 }); } catch (e) { lm = null; }
    if (!lm) { st('자세 인식을 쓸 수 없는 환경입니다'); return; }
    st('전신이 화면에 들어오게 서 주세요'); root.querySelector('#snap').disabled = false;
  };
  root.querySelector('#snap').onclick = async () => {
    root.querySelector('#snap').disabled = true;
    await countdown(root.querySelector('#st'), 5);
    const W = v.videoWidth, H = v.videoHeight;
    ov.width = W; ov.height = H; root.querySelector('#stage').style.aspectRatio = `${W}/${H}`;
    let p = null;
    try { p = lm.detectForVideo(v, performance.now()).landmarks?.[0]; } catch (e) {}
    root.querySelector('#snap').disabled = false;
    if (!p) { st('사람을 찾지 못했습니다. 다시 촬영해 주세요'); return; }
    const P = i => ({ x: p[i].x * W, y: p[i].y * H });
    oc.clearRect(0, 0, W, H); oc.lineWidth = 4; oc.strokeStyle = '#30d158'; oc.fillStyle = '#30d158';
    const line = (a, b) => { oc.beginPath(); oc.moveTo(a.x, a.y); oc.lineTo(b.x, b.y); oc.stroke(); };
    if (view === 'front') {
      const sh = Math.abs(deg(P(12), P(11))), hip = Math.abs(deg(P(24), P(23))), head = Math.abs(deg(P(8), P(7)));
      const fix = a => round(a > 90 ? 180 - a : a, 1);
      shots.front = { shoulder: fix(sh), pelvis: fix(hip), head: fix(head) };
      line(P(12), P(11)); line(P(24), P(23)); line(P(8), P(7));
      root.querySelector('#out').textContent = `어깨 기울기 ${shots.front.shoulder}°, 골반 기울기 ${shots.front.pelvis}°, 머리 기울기 ${shots.front.head}°`;
    } else {
      const ear = P(8), sh = P(12), hip = P(24), ank = P(28);
      const fha = round(Math.abs(Math.atan2(ear.x - sh.x, sh.y - ear.y) * 180 / Math.PI), 1);
      const trunk = round(Math.abs(Math.atan2(sh.x - hip.x, hip.y - sh.y) * 180 / Math.PI), 1);
      shots.side = { headForward: fha, trunkLean: trunk };
      line(ear, sh); line(sh, hip); line(hip, ank);
      root.querySelector('#out').textContent = `머리 전방 각도 ${fha}°(귀-어깨선의 수직 대비), 몸통 기울기 ${trunk}°`;
    }
    beep(1320, .2);
    st('촬영 완료');
    root.querySelector('#save').disabled = false;
  };
  root.querySelector('#save').onclick = () => {
    const f = shots.front, s = shots.side, flags = [], m = {};
    if (f) { Object.assign(m, { shoulderTilt: f.shoulder, pelvicTilt: f.pelvis, headTilt: f.head }); flags.push({ domain: 'pain', level: f.shoulder > 4 || f.pelvis > 4 ? 'warn' : 'note', text: `정면 정렬: 어깨 ${f.shoulder}°, 골반 ${f.pelvis}° 기울기` }); }
    if (s) { Object.assign(m, { headForward: s.headForward, trunkLean: s.trunkLean }); flags.push({ domain: 'pain', level: s.headForward > 25 ? 'warn' : 'note', text: `옆면 정렬: 머리 전방 ${s.headForward}°, 몸통 ${s.trunkLean}°` }); }
    ctx.save({ metrics: m, flags, summary: [f ? `어깨 ${f.shoulder}°·골반 ${f.pelvis}°` : null, s ? `머리 전방 ${s.headForward}°` : null].filter(Boolean).join(', ') });
  };
  return cleanup;
}
