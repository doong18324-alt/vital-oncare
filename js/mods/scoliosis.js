import { motionPermission, startMotion, beep, keepAwake } from '../sensors.js';
import { round } from '../ui.js';

const ang = (a, b) => { const d = a.x * b.x + a.y * b.y + a.z * b.z, n = Math.hypot(a.x, a.y, a.z) * Math.hypot(b.x, b.y, b.z); return n ? Math.acos(Math.max(-1, Math.min(1, d / n))) * 180 / Math.PI : 0; };

export async function run(root, ctx) {
  let stop = null, cur = null, zero = null;
  const rec = {};
  const cleanup = () => { stop && stop(); keepAwake(false); };
  root.innerHTML = `
  <div class="card"><h3>척추측만 선별(아담스 전방 굴곡 검사)</h3><p class="muted">1) 휴대폰을 평평한 책상에 화면이 위로 오게 놓고 "0점 잡기"를 누릅니다. 2) 대상자는 두 발을 모으고 무릎을 편 채 두 팔을 늘어뜨려 천천히 앞으로 숙입니다. 3) 휴대폰을 가로로 눕혀 등 위에 올리고, 가장 튀어나온 부위(가슴 높이, 허리 높이)에서 각도를 기록합니다.</p></div>
  <div class="card center"><div class="bigtime" id="a">-</div><div class="muted">몸통 회전각(ATR)</div>
    <div class="row" style="margin-top:12px"><button class="btn ghost" id="z">0점 잡기</button></div>
    <div class="row" style="margin-top:10px"><button class="btn teal" data-k="thor">가슴 높이 기록</button><button class="btn teal" data-k="lumb">허리 높이 기록</button></div>
    <div class="muted" id="rec" style="margin-top:10px"></div></div>
  <button class="btn primary block" id="save" disabled>결과 저장</button>`;
  const show = () => { root.querySelector('#rec').textContent = [rec.thor != null ? `가슴 ${rec.thor}°` : null, rec.lumb != null ? `허리 ${rec.lumb}°` : null].filter(Boolean).join(' · '); root.querySelector('#save').disabled = !Object.keys(rec).length; };
  root.querySelector('#z').onclick = async () => {
    if (!stop) {
      if (!(await motionPermission())) { alert('동작 센서 권한이 필요합니다.'); return; }
      keepAwake(true);
      stop = startMotion(s => {
        cur = cur ? { x: cur.x * .85 + s.x * .15, y: cur.y * .85 + s.y * .15, z: cur.z * .85 + s.z * .15 } : { x: s.x, y: s.y, z: s.z };
        if (zero) { const el = root.querySelector('#a'); if (el) el.textContent = ang(zero, cur).toFixed(1) + '°'; }
      });
      setTimeout(() => { zero = cur && { ...cur }; beep(); }, 500);
    } else { zero = cur && { ...cur }; beep(); }
  };
  root.querySelectorAll('[data-k]').forEach(b => b.onclick = () => { if (!zero || !cur) return; rec[b.dataset.k] = round(ang(zero, cur), 1); beep(1320); show(); });
  root.querySelector('#save').onclick = () => {
    const mx = Math.max(...Object.values(rec));
    const lv = mx >= 7 ? 'risk' : mx >= 5 ? 'warn' : 'ok';
    ctx.save({ metrics: { thor: rec.thor ?? null, lumb: rec.lumb ?? null, max: mx }, flags: [{ domain: 'pain', level: lv, text: `몸통 회전각 최대 ${mx}°${mx >= 7 ? ', 척추측만 정밀검사(X선) 의뢰 기준' : mx >= 5 ? ', 경계(6~12개월 뒤 재확인)' : ''}` }], summary: `ATR 최대 ${mx}°` });
  };
  return cleanup;
}
