const REG = [
  ['head', '머리', 40, 2, 20, 16], ['neck', '목', 44, 18, 12, 6],
  ['shR', '오른어깨', 22, 24, 16, 9], ['shL', '왼어깨', 62, 24, 16, 9],
  ['chest', '가슴·등 위', 38, 24, 24, 16], ['abd', '배·허리', 38, 40, 24, 14],
  ['uaR', '오른위팔', 16, 33, 10, 16], ['uaL', '왼위팔', 74, 33, 10, 16],
  ['faR', '오른팔꿈치·아래팔', 12, 49, 10, 16], ['faL', '왼팔꿈치·아래팔', 78, 49, 10, 16],
  ['hR', '오른손', 9, 65, 11, 9], ['hL', '왼손', 80, 65, 11, 9],
  ['hipR', '오른엉덩이·골반', 36, 54, 13, 10], ['hipL', '왼엉덩이·골반', 51, 54, 13, 10],
  ['thR', '오른허벅지', 36, 64, 12, 16], ['thL', '왼허벅지', 52, 64, 12, 16],
  ['knR', '오른무릎', 37, 80, 11, 7], ['knL', '왼무릎', 52, 80, 11, 7],
  ['lgR', '오른정강이·종아리', 37, 87, 10, 11], ['lgL', '왼정강이·종아리', 53, 87, 10, 11],
  ['ftR', '오른발', 34, 98, 13, 5], ['ftL', '왼발', 53, 98, 13, 5]
];
const COL = ['transparent', 'rgba(255,204,0,.75)', 'rgba(255,149,0,.85)', 'rgba(255,59,48,.9)'];
const LAB = ['없음', '약함', '중간', '심함'];

export function run(root, ctx) {
  const st = {};
  const draw = () => {
    root.querySelector('#map').innerHTML = `<svg viewBox="0 0 100 105" style="width:100%;max-width:360px;display:block;margin:0 auto;touch-action:manipulation">${REG.map(([id, n, x, y, w, h]) => `<rect data-r="${id}" x="${x}" y="${y}" width="${w}" height="${h}" rx="${Math.min(w, h) / 2.4}" fill="${COL[st[id] || 0]}" stroke="currentColor" stroke-opacity=".35" stroke-width=".5" style="cursor:pointer"><title>${n}</title></rect>`).join('')}</svg>`;
    root.querySelectorAll('[data-r]').forEach(r => r.onclick = () => { st[r.dataset.r] = ((st[r.dataset.r] || 0) + 1) % 4; draw(); list(); });
  };
  const list = () => {
    const on = REG.filter(r => st[r[0]]);
    root.querySelector('#ls').innerHTML = on.length ? on.map(r => `<span class="tag">${r[1]} · ${LAB[st[r[0]]]}</span>`).join(' ') : '<span class="muted">아픈 부위를 누르세요. 누를 때마다 약함 → 중간 → 심함 → 없음 순으로 바뀝니다.</span>';
  };
  root.innerHTML = `<div class="card"><h3>통증 부위 지도</h3><p class="muted">정면 기준 그림입니다(등·허리 통증은 몸통 부위로 표시). 지난 1주 동안 아팠던 곳을 표시합니다.</p><div id="map" style="margin-top:12px"></div><div id="ls" class="row" style="gap:6px;margin-top:12px"></div></div><button class="btn primary block" id="save">결과 저장</button>`;
  draw(); list();
  root.querySelector('#save').onclick = () => {
    const on = REG.filter(r => st[r[0]]), n = on.length, mx = Math.max(0, ...on.map(r => st[r[0]]));
    const sides = new Set(on.map(r => r[0].endsWith('R') ? 'R' : r[0].endsWith('L') ? 'L' : 'C'));
    const wide = n >= 7 && sides.has('R') && sides.has('L');
    const flags = n ? [{ domain: 'pain', level: mx === 3 || wide ? 'warn' : 'note', text: `통증 부위 ${n}곳, 최대 ${LAB[mx]}${wide ? ', 광범위 통증(양측 7부위 이상)' : ''}` }] : [{ domain: 'pain', level: 'ok', text: '표시된 통증 부위 없음' }];
    if (wide) flags.push({ domain: 'pain', level: 'note', text: '광범위 통증: 통각가소성(nociplastic) 통증 가능성 평가 권장' });
    ctx.save({ metrics: { regions: n, max: mx, widespread: wide ? 1 : 0 }, flags, summary: n ? `통증 ${n}부위 (${on.map(r => r[1]).slice(0, 4).join(', ')}${n > 4 ? ' 외' : ''})` : '통증 부위 없음', answers: st });
  };
}
