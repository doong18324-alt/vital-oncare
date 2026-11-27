import { motionPermission, startMotion, countdown, beep, speak, keepAwake } from '../sensors.js';
import { round } from '../ui.js';
import { cst30Cut } from '../forms.js';

function leanCount(samples) {
  if (samples.length < 20) return 0;
  const ang = samples.map(s => Math.atan2(s.z, Math.hypot(s.x, s.y)) * 180 / Math.PI);
  const sm = ang.map((v, i) => { let a = 0, n = 0; for (let k = i - 4; k <= i + 4; k++) if (k >= 0 && k < ang.length) { a += ang[k]; n++; } return a / n; });
  const base = sm.slice(0, 15).reduce((a, b) => a + b, 0) / 15;
  let peaks = 0, armed = true;
  for (let i = 0; i < sm.length; i++) {
    const d = Math.abs(sm[i] - base);
    if (armed && d > 15) { peaks++; armed = false; }
    else if (!armed && d < 7) armed = true;
  }
  return peaks;
}

export async function run(root, ctx) {
  let mode = '5x', stop = null, timer = null, samples = [];
  const cleanup = () => { stop && stop(); clearInterval(timer); keepAwake(false); };

  const render = () => {
    root.innerHTML = `
    <div class="seg"><button data-m="5x" class="${mode === '5x' ? 'on' : ''}">5회 일어서기</button><button data-m="30s" class="${mode === '30s' ? 'on' : ''}">30초 일어서기</button></div>
    <div class="card"><p class="muted">${mode === '5x' ? '팔걸이 없는 의자(약 43cm)에 앉아 팔을 가슴 앞에 X자로 교차합니다. 시작 신호에 최대한 빨리 5번 완전히 일어섰다 앉습니다. 5번째에 완전히 일어선 순간 검사자가 완료를 누릅니다.' : '팔을 가슴 앞에 교차하고 30초 동안 완전히 일어선 횟수를 셉니다. 일어설 때마다 검사자가 +1을 누릅니다.'} 휴대폰은 가슴에 대거나 셔츠 주머니에 넣으면 몸통 기울기로 횟수를 보조 계산합니다.</p></div>
    <div class="card center"><div class="bigtime" id="t">${mode === '5x' ? '0.0' : '30'}</div><div class="muted" id="info">${mode === '30s' ? '0회' : ''}</div>
      <button class="btn teal big block" id="start" style="margin-top:12px">시작</button>
      <button class="btn primary big block hide" id="act" style="margin-top:10px">${mode === '5x' ? '완료' : '+1 일어섬'}</button>
      <button class="btn ghost block hide" id="abort" style="margin-top:8px">중단(수행 불가)</button>
    </div>`;
    root.querySelectorAll('[data-m]').forEach(b => b.onclick = () => { mode = b.dataset.m; render(); });
    root.querySelector('#start').onclick = start;
  };

  async function start() {
    const sensorOk = await motionPermission();
    keepAwake(true);
    root.querySelector('#start').classList.add('hide');
    speak('준비');
    await countdown(root.querySelector('#t'), 3);
    samples = [];
    if (sensorOk) stop = startMotion(s => samples.push(s));
    const t0 = performance.now();
    let count = 0, ended = false;
    const act = root.querySelector('#act'), ab = root.querySelector('#abort');
    act.classList.remove('hide'); ab.classList.remove('hide');
    const end = (status) => {
      if (ended) return; ended = true;
      clearInterval(timer); stop && stop(); stop = null; keepAwake(false); beep(1320, .35);
      const time = round((performance.now() - t0) / 1000, 1), auto = sensorOk ? Math.floor(leanCount(samples) / 2) : null;
      const flags = [], m = { mode, autoReps: auto };
      if (mode === '5x') {
        m.time = status === 'abort' ? null : time; m.value = m.time;
        if (status === 'abort') flags.push({ domain: 'strength', level: 'risk', text: '5회 일어서기 수행 불가' });
        else flags.push({ domain: 'strength', level: time >= 15 ? 'risk' : time >= 12 ? 'warn' : 'ok', text: `5회 일어서기 ${time}초 (12초 이상 신체수행 저하, 15초 이상 반복 낙상 위험)` });
        ctx.save({ metrics: m, flags, summary: status === 'abort' ? '수행 불가' : `5회 일어서기 ${time}초` });
      } else {
        m.count = count; m.value = count;
        const cut = cst30Cut(ctx.age, ctx.sex);
        flags.push(cut != null ? { domain: 'strength', level: count < cut ? 'warn' : 'ok', text: `30초 일어서기 ${count}회 (연령·성별 정상 하한 ${cut}회)` } : { domain: 'strength', level: 'note', text: `30초 일어서기 ${count}회` });
        ctx.save({ metrics: m, flags, summary: `30초 일어서기 ${count}회` });
      }
    };
    act.onclick = () => {
      if (mode === '5x') end('done');
      else { count++; beep(1000, .08); root.querySelector('#info').textContent = `${count}회`; }
    };
    ab.onclick = () => end('abort');
    timer = setInterval(() => {
      const el = (performance.now() - t0) / 1000;
      root.querySelector('#t').textContent = mode === '5x' ? el.toFixed(1) : Math.max(0, 30 - el).toFixed(0);
      if (mode === '30s' && el >= 30) end('done');
      if (mode === '5x' && el > 60) end('abort');
    }, 100);
  }
  render();
  return cleanup;
}
