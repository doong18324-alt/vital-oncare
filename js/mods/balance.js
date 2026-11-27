import { swayMetrics } from '../dsp.js';
import { motionPermission, startMotion, sampleRate, countdown, beep, speak, keepAwake } from '../sensors.js';
import { esc, round } from '../ui.js';

const CONDS = [
  { id: 'feetEO', name: '두 발 모아 서기 · 눈 뜨고', sec: 30, ages: 'all' },
  { id: 'feetEC', name: '두 발 모아 서기 · 눈 감고', sec: 30, ages: 'all' },
  { id: 'semi', name: '반 일렬 서기(세미탠덤)', sec: 10, ages: 'all' },
  { id: 'tandem', name: '일렬 서기(탠덤)', sec: 10, ages: 'all' },
  { id: 'oneR', name: '한발서기 · 오른발', sec: 30, ages: 'all' },
  { id: 'oneL', name: '한발서기 · 왼발', sec: 30, ages: 'all' }
];

export async function run(root, ctx) {
  const done = {};
  let stop = null, timer = null, running = false;
  const cleanup = () => { stop && stop(); clearInterval(timer); keepAwake(false); };

  const render = () => {
    root.innerHTML = `
    <div class="card">
      <h3>준비</h3>
      <p class="muted">휴대폰 화면이 바깥(검사자 쪽)을 보게 세로로 세워 가슴 가운데(흉골)에 대고, 대상자가 두 팔을 X자로 교차해 휴대폰을 고정합니다. 검사자는 옆에서 넘어지지 않게 지켜 주세요.</p>
    </div>
    <div class="card">
      <h3>검사 조건</h3>
      <div class="list">${CONDS.map(c => `<div class="it"><div class="grow"><div class="ttl">${c.name}</div><div class="sub">${c.sec}초${done[c.id] ? ` · 유지 ${done[c.id].hold}초 · 흔들림 ML ${done[c.id].rmsML} / AP ${done[c.id].rmsAP} mg` : ''}</div></div><button class="btn ${done[c.id] ? 'ghost' : 'teal'}" data-c="${c.id}" style="min-height:40px;padding:8px 14px">${done[c.id] ? '다시' : '측정'}</button></div>`).join('')}</div>
    </div>
    <div id="live" class="card hide"><div class="eyebrow" id="lname"></div><div class="bigtime" id="ltime">3</div><svg id="dot" viewBox="-100 -100 200 200" style="width:160px;height:160px;display:block;margin:6px auto"><circle r="95" fill="none" stroke="currentColor" stroke-opacity=".15"/><circle r="47" fill="none" stroke="currentColor" stroke-opacity=".15"/><line x1="-95" x2="95" stroke="currentColor" stroke-opacity=".15"/><line y1="-95" y2="95" stroke="currentColor" stroke-opacity=".15"/><circle id="pt" r="7" fill="#0071e3"/></svg><button class="btn danger block" id="lose">균형 잃음 · 발 닿음</button></div>
    <button class="btn primary block" id="save" ${Object.keys(done).length ? '' : 'disabled'}>결과 저장 (${Object.keys(done).length}개 조건)</button>`;
    root.querySelectorAll('[data-c]').forEach(b => b.onclick = () => measure(CONDS.find(c => c.id === b.dataset.c)));
    root.querySelector('#save').onclick = save;
  };

  async function measure(c) {
    if (running) return;
    const ok = await motionPermission();
    if (!ok) { alert('동작 센서 권한이 필요합니다. 아이폰은 설정 > Safari > 동작 및 방향 접근을 켜 주세요.'); return; }
    running = true;
    const live = root.querySelector('#live');
    live.classList.remove('hide');
    root.querySelector('#lname').textContent = c.name;
    live.scrollIntoView({ behavior: 'smooth', block: 'center' });
    keepAwake(true);
    speak(c.name + '. 준비하세요');
    await countdown(root.querySelector('#ltime'), 3);
    const samples = [];
    let lost = false, t0 = performance.now(), base = null;
    stop = startMotion(s => {
      samples.push(s);
      if (samples.length === 20) base = { x: samples.reduce((a, b) => a + b.x, 0) / 20, z: samples.reduce((a, b) => a + b.z, 0) / 20 };
      if (base) { const p = root.querySelector('#pt'); p && p.setAttribute('cx', Math.max(-90, Math.min(90, (s.x - base.x) * 120))); p && p.setAttribute('cy', Math.max(-90, Math.min(90, (s.z - base.z) * 120))); }
    });
    const end = () => {
      clearInterval(timer); stop && stop(); stop = null; running = false; keepAwake(false);
      beep(lost ? 440 : 1320, .35);
      const hold = Math.min(c.sec, round((performance.now() - t0) / 1000, 1));
      const use = samples.filter(s => s.t > 1 && s.t < hold - 0.3);
      const fs = sampleRate(samples);
      let m = { rmsML: null, rmsAP: null, pathRate: null, area95: null };
      if (use.length > 30) { const r = swayMetrics(use, 50); m = { rmsML: round(r.rmsML, 1), rmsAP: round(r.rmsAP, 1), pathRate: round(r.pathRate, 0), area95: round(r.area95, 0) }; }
      done[c.id] = { hold, full: hold >= c.sec && !lost, fs: round(fs, 0), ...m };
      render();
    };
    root.querySelector('#lose').onclick = () => { lost = true; end(); };
    timer = setInterval(() => {
      const el = (performance.now() - t0) / 1000;
      const t = root.querySelector('#ltime');
      if (t) t.textContent = Math.max(0, c.sec - el).toFixed(1);
      if (el >= c.sec) end();
    }, 100);
  }

  function save() {
    const flags = [], m = {};
    for (const [k, v] of Object.entries(done)) { m[k + 'Hold'] = v.hold; m[k + 'ML'] = v.rmsML; m[k + 'AP'] = v.rmsAP; m[k + 'Area'] = v.area95; m.fs = v.fs; }
    if (done.tandem) { m.tandemHold = done.tandem.hold; flags.push({ domain: 'mobility', level: done.tandem.hold >= 10 ? 'ok' : done.tandem.hold >= 3 ? 'warn' : 'risk', text: `탠덤 서기 ${done.tandem.hold}초 (SPPB 기준 10초)` }); }
    if (done.semi && done.semi.hold < 10) flags.push({ domain: 'mobility', level: 'warn', text: `세미탠덤 서기 ${done.semi.hold}초` });
    const one = [done.oneR, done.oneL].filter(Boolean);
    if (one.length) {
      const best = Math.max(...one.map(o => o.hold));
      m.oneLegBest = best;
      if (ctx.group === 'older' || ctx.group === 'adult') flags.push({ domain: 'mobility', level: best < 5 ? 'risk' : best < 10 ? 'warn' : 'ok', text: `한발서기 최대 ${best}초 (5초 미만은 낙상 손상 위험 신호)` });
      else flags.push({ domain: 'mobility', level: 'note', text: `한발서기 최대 ${best}초` });
    }
    if (done.feetEO?.rmsML && done.feetEC?.rmsML) { const ratio = round((done.feetEC.rmsML + done.feetEC.rmsAP) / (done.feetEO.rmsML + done.feetEO.rmsAP), 2); m.romberg = ratio; flags.push({ domain: 'mobility', level: 'note', text: `눈 감기/뜨기 흔들림 비(롬버그 비) ${ratio}` }); }
    if (!flags.length) flags.push({ domain: 'mobility', level: 'note', text: '흔들림 지표 기록(판정 기준 없음)' });
    ctx.save({ metrics: m, flags, summary: Object.entries(done).map(([k, v]) => `${CONDS.find(c => c.id === k).name} ${v.hold}초`).join(', ') });
  }

  render();
  return cleanup;
}
