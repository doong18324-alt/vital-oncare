import { motionPermission, startMotion, beep, keepAwake } from '../sensors.js';
import { round } from '../ui.js';

const JOINTS = [
  { id: 'shFlex', name: '어깨 굽힘', normal: 180, how: '팔 바깥쪽(위팔)에 휴대폰을 세로로 대고, 팔을 내린 자세에서 0점을 잡은 뒤 앞으로 들어 올립니다.' },
  { id: 'shAbd', name: '어깨 벌림', normal: 180, how: '위팔 바깥쪽에 대고 팔을 옆으로 들어 올립니다.' },
  { id: 'elbow', name: '팔꿈치 굽힘', normal: 150, how: '아래팔 바깥쪽에 대고 팔꿈치를 편 자세에서 0점을 잡은 뒤 굽힙니다.' },
  { id: 'hipFlex', name: '엉덩관절 굽힘', normal: 120, how: '누운 자세에서 넓적다리 앞쪽에 대고 무릎을 굽히며 다리를 가슴 쪽으로 올립니다.' },
  { id: 'knee', name: '무릎 굽힘', normal: 135, how: '엎드리거나 앉은 자세에서 정강이 앞쪽에 대고 무릎을 편 자세에서 0점을 잡은 뒤 굽힙니다.' },
  { id: 'ankleDF', name: '발목 등굽힘', normal: 20, how: '정강이 앞쪽에 대고 발을 바닥에 둔 채 무릎을 앞으로 내밉니다(체중 부하 런지).' },
  { id: 'trunk', name: '몸통 굽힘', normal: 80, how: '등 위쪽(흉추)에 대고 선 자세에서 0점을 잡은 뒤 앞으로 숙입니다.' }
];

const angle = (a, b) => { const d = a.x * b.x + a.y * b.y + a.z * b.z, n = Math.hypot(a.x, a.y, a.z) * Math.hypot(b.x, b.y, b.z); return n ? Math.acos(Math.max(-1, Math.min(1, d / n))) * 180 / Math.PI : 0; };

export async function run(root, ctx) {
  let stop = null, j = JOINTS[0], side = 'R';
  const rec = {};
  const cleanup = () => { stop && stop(); keepAwake(false); };
  const render = () => {
    root.innerHTML = `
    <div class="card">
      <label class="field"><span>관절</span><select class="input" id="j">${JOINTS.map(x => `<option value="${x.id}" ${x.id === j.id ? 'selected' : ''}>${x.name} (참고 ${x.normal}°)</option>`).join('')}</select></label>
      <div class="seg"><button data-s="R" class="${side === 'R' ? 'on' : ''}">오른쪽</button><button data-s="L" class="${side === 'L' ? 'on' : ''}">왼쪽</button></div>
      <p class="muted">${j.how}</p>
      <div class="bigtime" id="ang" style="margin-top:12px">0°</div><div class="center muted" id="mx">최대 0°</div>
      <div class="row" style="margin-top:12px"><button class="btn ghost" id="zero">0점 잡기</button><button class="btn teal" id="keep">최대값 기록</button></div>
    </div>
    <div class="card"><h3>기록</h3><div class="list">${Object.entries(rec).map(([k, v]) => `<div class="it"><div class="grow"><div class="ttl">${v.name} ${v.side === 'R' ? '오른쪽' : '왼쪽'}</div><div class="sub">${v.deg}° / 참고 ${v.normal}° (${Math.round(v.deg / v.normal * 100)}%)</div></div></div>`).join('') || '<p class="muted">아직 기록이 없습니다.</p>'}</div>
    <button class="btn primary block" id="save" style="margin-top:10px" ${Object.keys(rec).length ? '' : 'disabled'}>결과 저장</button></div>`;
    root.querySelector('#j').onchange = e => { j = JOINTS.find(x => x.id === e.target.value); render(); };
    root.querySelectorAll('[data-s]').forEach(b => b.onclick = () => { side = b.dataset.s; render(); });
    let zero = null, max = 0, cur = null;
    root.querySelector('#zero').onclick = async () => {
      if (!stop) {
        if (!(await motionPermission())) { alert('동작 센서 권한이 필요합니다.'); return; }
        keepAwake(true);
        stop = startMotion(s => {
          cur = cur ? { x: cur.x * .8 + s.x * .2, y: cur.y * .8 + s.y * .2, z: cur.z * .8 + s.z * .2 } : { x: s.x, y: s.y, z: s.z };
          if (zero) { const a = angle(zero, cur); max = Math.max(max, a); const el = root.querySelector('#ang'); if (el) { el.textContent = Math.round(a) + '°'; root.querySelector('#mx').textContent = `최대 ${Math.round(max)}°`; } }
        });
        setTimeout(() => { zero = cur && { ...cur }; max = 0; beep(); }, 400);
      } else { zero = cur && { ...cur }; max = 0; beep(); }
    };
    root.querySelector('#keep').onclick = () => { if (!zero) return; rec[j.id + side] = { name: j.name, side, deg: Math.round(max), normal: j.normal }; beep(1320); render(); };
    root.querySelector('#save').onclick = () => {
      const flags = Object.values(rec).map(v => ({ domain: 'pain', level: v.deg < v.normal * 0.75 ? 'warn' : 'ok', text: `${v.name}(${v.side === 'R' ? '우' : '좌'}) ${v.deg}°, 참고치의 ${Math.round(v.deg / v.normal * 100)}%` }));
      const metrics = Object.fromEntries(Object.entries(rec).map(([k, v]) => [k, v.deg]));
      ctx.save({ metrics, flags, summary: Object.values(rec).map(v => `${v.name}${v.side === 'R' ? '(우)' : '(좌)'} ${v.deg}°`).join(', ') });
    };
  };
  render();
  return cleanup;
}
