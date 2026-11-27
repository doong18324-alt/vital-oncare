import { beep, countdown } from '../sensors.js';
import { round } from '../ui.js';

const SYL = ['파', '타', '카'];

export async function run(root, ctx) {
  let stream = null, actx = null, raf = null;
  const cleanup = () => { cancelAnimationFrame(raf); if (stream) stream.getTracks().forEach(t => t.stop()); try { actx && actx.close(); } catch (e) {} };
  const res = {};
  const render = () => {
    root.innerHTML = `
    <div class="infobox">마이크 소리의 크기 변화만 실시간으로 세며, 소리를 녹음하거나 저장·전송하지 않습니다.</div>
    <div class="card"><p class="muted">조용한 곳에서 휴대폰을 입 앞 20cm에 둡니다. 시작 신호 뒤 5초 동안 한 음절을 최대한 빠르고 또박또박 반복합니다(예: 파파파파…).</p>
    <div class="list" style="margin-top:8px">${SYL.map(s => `<div class="it"><div class="grow"><div class="ttl">/${s}/</div><div class="sub">${res[s] != null ? `${res[s]}회/초` : '미측정'}</div></div><button class="btn ${res[s] != null ? 'ghost' : 'teal'}" data-s="${s}" style="min-height:38px;padding:6px 14px">${res[s] != null ? '다시' : '측정'}</button></div>`).join('')}</div></div>
    <div class="card center hide" id="live"><div class="bigtime" id="t">5</div><div class="muted" id="cnt"></div></div>
    <button class="btn primary block" id="save" ${Object.keys(res).length ? '' : 'disabled'}>결과 저장</button>`;
    root.querySelectorAll('[data-s]').forEach(b => b.onclick = () => measure(b.dataset.s));
    root.querySelector('#save').onclick = save;
  };
  async function measure(s) {
    try { stream = stream || await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } }); } catch (e) { alert('마이크 권한이 필요합니다.'); return; }
    actx = actx || new (window.AudioContext || window.webkitAudioContext)();
    if (actx.state === 'suspended') await actx.resume();
    const src = actx.createMediaStreamSource(stream), an = actx.createAnalyser(); an.fftSize = 512; src.connect(an);
    const buf = new Float32Array(an.fftSize);
    const live = root.querySelector('#live'); live.classList.remove('hide');
    await countdown(root.querySelector('#t'), 3);
    const env = []; const t0 = performance.now();
    const loop = () => {
      an.getFloatTimeDomainData(buf);
      let e = 0; for (const v of buf) e += v * v;
      env.push({ t: (performance.now() - t0) / 1000, e: Math.sqrt(e / buf.length) });
      const el = (performance.now() - t0) / 1000;
      root.querySelector('#t').textContent = Math.max(0, 5 - el).toFixed(1);
      if (el < 5) raf = requestAnimationFrame(loop);
      else {
        src.disconnect(); beep(1320, .2);
        const vals = env.map(x => x.e).sort((a, b) => a - b), floor = vals[Math.floor(vals.length * 0.1)], peak = vals[Math.floor(vals.length * 0.95)];
        const hi = floor + (peak - floor) * 0.45, lo = floor + (peak - floor) * 0.25;
        let n = 0, on = false, last = -1, first = null, lastT = null;
        for (const x of env) { if (!on && x.e > hi && x.t - last > 0.07) { on = true; n++; last = x.t; first = first ?? x.t; lastT = x.t; } else if (on && x.e < lo) on = false; }
        const dur = first != null && lastT > first ? (lastT - first) : 5;
        res[s] = round(n > 1 ? (n - 1) / dur : n / 5, 1);
        render();
      }
    };
    raf = requestAnimationFrame(loop);
  }
  function save() {
    const low = SYL.filter(s => res[s] != null && res[s] < 6);
    ctx.save({ metrics: { pa: res['파'] ?? null, ta: res['타'] ?? null, ka: res['카'] ?? null }, flags: [{ domain: 'oral', level: low.length ? 'warn' : 'ok', text: `구강 교호운동 ${SYL.map(s => `${s} ${res[s] ?? '-'}`).join(', ')}회/초${low.length ? ` (${low.join('·')} 6회/초 미만: 혀·입술 운동기능 저하 기준)` : ''}` }], summary: `파 ${res['파'] ?? '-'} · 타 ${res['타'] ?? '-'} · 카 ${res['카'] ?? '-'} 회/초` });
  }
  render();
  return cleanup;
}
