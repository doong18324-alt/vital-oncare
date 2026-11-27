// 통합 문진 → 필수·선택 검사 매칭 규칙과 네트워크 그림
import { esc } from './ui.js';

// req: 해당 응답이면 꼭 할 검사, opt: 상황에 따라 추가할 검사
export const TRIAGE = [
  { id: 'fall', short: '넘어짐', label: '최근 1년 동안 넘어진 적이 있습니까?', ages: ['adult', 'older'], req: ['fall', 'tug', 'balance'], opt: ['home', 'sts', 'vision', 'meds'] },
  { id: 'walk', short: '걷기 어려움', label: '걷기나 계단 오르기가 예전보다 힘듭니까?', ages: ['adult', 'older'], req: ['gait', 'sts'], opt: ['frail', 'sft', 'walk6', 'imugait'] },
  { id: 'adlhelp', short: '일상 도움', label: '씻기, 옷 입기, 장보기 같은 일상 활동에 도움이 필요합니까?', ages: ['adult', 'older'], req: ['adl', 'iadl'], opt: ['home', 'frail'] },
  { id: 'pain', short: '만성 통증', label: '3개월 이상 계속되는 통증이 있습니까?', ages: ['teen', 'adult', 'older'], req: ['pain', 'painmap'], opt: ['rom', 'posture', 'exrx'] },
  { id: 'inactive', short: '운동 부족', label: '숨이 찰 정도의 운동을 일주일에 거의 하지 않습니까?', ages: ['child', 'teen', 'adult', 'older'], req: ['activity'], opt: ['exrx', 'sts', 'walk6'] },
  { id: 'breath', short: '숨참·두근거림', label: '조금만 움직여도 숨이 차거나 가슴이 두근거립니까?', ages: ['teen', 'adult', 'older'], req: ['vitals', 'resp'], opt: ['rppg', 'walk6'] },
  { id: 'chronic', short: '만성질환', label: '고혈압, 당뇨, 고지혈증 진단을 받은 적이 있습니까?', ages: ['adult', 'older'], req: ['vitals', 'poct'], opt: ['meds', 'rppg', 'devphoto', 'urinestrip'] },
  { id: 'meds', short: '약 5가지 이상', label: '매일 먹는 약이 5가지 이상입니까?', ages: ['adult', 'older'], req: ['meds'], opt: ['medplan', 'fall'] },
  { id: 'swell', short: '부종·상처', label: '다리가 붓거나 잘 낫지 않는 상처가 있습니까?', ages: ['adult', 'older'], req: ['skinphoto'], opt: ['vitals'] },
  { id: 'weight', short: '체중 감소', label: '최근 6개월 사이 체중이 줄었거나 입맛이 없습니까?', ages: ['adult', 'older'], req: ['nutrition', 'anthro'], opt: ['diet', 'mealrec', 'sarcf', 'grip'] },
  { id: 'chew', short: '씹기·삼키기', label: '씹거나 삼키기가 불편합니까?', ages: ['teen', 'adult', 'older'], req: ['oralcheck', 'odk'], opt: ['oralphoto', 'denture', 'occlusion'] },
  { id: 'tooth', short: '치아·잇몸', label: '이가 아프거나 잇몸에서 피가 납니까?', ages: ['child', 'teen', 'adult', 'older'], req: ['oralphoto'], opt: ['oralhyg', 'plaque'] },
  { id: 'see', short: '시력 저하', label: '멀리 있거나 가까운 글씨가 잘 안 보입니까?', ages: ['child', 'teen', 'adult', 'older'], req: ['vision'], opt: ['near', 'contrast', 'amsler', 'visfield'] },
  { id: 'hear', short: '청력 저하', label: '대화할 때 다시 묻는 일이 잦습니까?', ages: ['teen', 'adult', 'older'], req: ['hearing'], opt: [] },
  { id: 'memory', short: '기억력 저하', label: '기억력이 예전보다 나빠졌다고 느낍니까?', ages: ['adult', 'older'], req: ['minicog'], opt: ['tmt', 'reaction', 'iadl', 'medplan'] },
  { id: 'mood', short: '우울감', label: '최근 2주 동안 우울하거나 의욕이 없었습니까?', ages: ['teen', 'adult', 'older'], req: ['phq9'], opt: ['gad7', 'lonely', 'sleep'] },
  { id: 'anxiety', short: '불안·걱정', label: '걱정이나 불안 때문에 마음이 편치 않은 날이 많습니까?', ages: ['teen', 'adult', 'older'], req: ['gad7'], opt: ['phq9', 'sleep'] },
  { id: 'lonely', short: '외로움', label: '혼자 지내는 시간이 많거나 외롭다고 느낍니까?', ages: ['teen', 'adult', 'older'], req: ['lonely'], opt: ['phq9'] },
  { id: 'sleep', short: '수면 문제', label: '잠들기 어렵거나 자주 깨서 낮에도 피곤합니까?', ages: ['child', 'teen', 'adult', 'older'], req: ['sleep'], opt: ['phq9', 'activity'] },
  { id: 'alcohol', short: '음주', label: '술을 일주일에 2번 이상 마십니까?', ages: ['adult', 'older'], req: ['audit'], opt: ['poct'] },
  { id: 'smoke', short: '흡연', label: '현재 담배(전자담배 포함)를 피웁니까?', ages: ['teen', 'adult', 'older'], req: ['smoke'], opt: ['resp', 'walk6'] },
  { id: 'growth', short: '성장 걱정', label: '또래보다 키나 체중이 많이 다르다고 들은 적이 있습니까?', ages: ['child', 'teen'], req: ['anthro'], opt: ['growth', 'diet', 'activity'] },
  { id: 'devdelay', short: '발달 걱정', label: '말하기, 걷기 같은 발달이 또래보다 늦다고 들은 적이 있습니까?', ages: ['child'], req: ['dev'], opt: ['growth', 'hearing'] },
  { id: 'screen', short: '화면 과다', label: '하루 2시간 넘게 스마트폰·게임을 합니까?', ages: ['child', 'teen'], req: ['activity'], opt: ['vision', 'posture', 'sleep'] }
];

// 두 응답이 함께 있을 때 필수로 올리는 조합 규칙
export const COMBOS = [
  { when: ['walk', 'weight'], req: ['sarcf', 'grip'], why: '보행 저하와 체중 감소가 함께 있어 근감소 확인 필요' },
  { when: ['fall', 'see'], req: ['vision'], why: '낙상과 시력 저하가 함께 있음' },
  { when: ['fall', 'meds'], req: ['meds'], why: '낙상과 다약제 복용이 함께 있음' },
  { when: ['memory', 'meds'], req: ['medplan'], why: '기억력 저하가 있어 복약 관리 필요' },
  { when: ['mood', 'lonely'], req: ['lonely'], why: '우울감과 외로움이 함께 있음' },
  { when: ['chronic', 'inactive'], req: ['activity', 'exrx'], why: '만성질환이 있고 운동이 부족함' },
  { when: ['walk', 'fall'], req: ['frail'], why: '보행 저하와 낙상이 함께 있어 노쇠 확인 필요' }
];

// 연령대 기본 필수
export const BASE = { child: ['anthro', 'growth', 'vision', 'oralhyg'], teen: ['anthro', 'vision', 'activity'], adult: ['vitals', 'anthro'], older: ['vitals', 'anthro', 'sts', 'gait'] };

export const triageItems = group => TRIAGE.filter(t => t.ages.includes(group));

export function buildPlan(ans, group, available) {
  const ok = id => available.has(id);
  const req = new Map(), opt = new Map(), edges = [];
  const add = (map, id, why, from) => { if (!ok(id)) return; if (!map.has(id)) map.set(id, []); map.get(id).push(why); edges.push({ from, to: id, kind: map === req ? 'req' : 'opt' }); };
  (BASE[group] || []).forEach(id => add(req, id, '연령대 기본 검사', 'base'));
  const pos = triageItems(group).filter(t => ans[t.id] === 1);
  pos.forEach(t => { t.req.forEach(id => add(req, id, t.short, t.id)); t.opt.forEach(id => add(opt, id, t.short, t.id)); });
  COMBOS.filter(c => c.when.every(w => ans[w] === 1)).forEach(c => c.req.forEach(id => add(req, id, c.why, c.when.join('+'))));
  for (const id of req.keys()) if (opt.has(id)) { req.get(id).push(...opt.get(id)); opt.delete(id); }
  edges.forEach(e => { if (e.kind === 'opt' && req.has(e.to)) e.kind = 'req2'; });
  const combos = COMBOS.filter(c => c.when.every(w => ans[w] === 1)).map(c => ({ id: c.when.join('+'), why: c.why, when: c.when }));
  return {
    positives: pos.map(t => t.id),
    required: [...req.keys()], optional: [...opt.keys()],
    reasons: Object.fromEntries([...req, ...opt].map(([k, v]) => [k, [...new Set(v)]])),
    edges, combos
  };
}

// 예전 문진 결과(추천만 있던 형식)도 그릴 수 있게 변환
export function planOf(intake) {
  const m = intake?.metrics || {};
  if (m.required) return m;
  return { positives: [], required: [], optional: m.recommend || [], reasons: {}, edges: (m.recommend || []).map(id => ({ from: 'old', to: id, kind: 'opt' })), combos: [] };
}

const shortOf = id => id === 'base' ? '연령 기본' : id === 'old' ? '이전 문진' : (TRIAGE.find(t => t.id === id)?.short || id.split('+').map(x => TRIAGE.find(t => t.id === x)?.short || x).join('+'));

// 왼쪽: 문진 응답(원인) / 오른쪽: 검사(필수 위, 선택 아래). 굵은 선 = 필수, 점선 = 선택
export function networkSvg(plan0, MOD, done = {}) {
  let plan = plan0;
  const sources = [...new Set(plan.edges.map(e => e.from))];
  const si = Object.fromEntries(sources.map((x, i) => [x, i]));
  const bary = id => { const f = plan.edges.filter(e => e.to === id).map(e => si[e.from]); return f.length ? f.reduce((a, b) => a + b, 0) / f.length : 99; };
  const order = list => [...list].sort((a, b) => bary(a) - bary(b));
  plan = { ...plan, required: order(plan.required), optional: order(plan.optional), edges: plan.edges.filter((e, i, a) => a.findIndex(x => x.from === e.from && x.to === e.to) === i) };
  const mods = [...plan.required, ...plan.optional];
  if (!mods.length) return '';
  const W = 360, rowL = 44, rowR = 30, top = 34;
  const span = (mods.length - 1) * rowR + (plan.optional.length && plan.required.length ? 26 : 0);
  const step = sources.length > 1 ? Math.max(rowL - 6, span / (sources.length - 1)) : 0;
  const yL = i => top + 14 + (sources.length === 1 ? span / 2 : i * step);
  const H = top + 14 + Math.max(span, (sources.length - 1) * step) + 24;
  const reqN = plan.required.length;
  const yR = i => top + 14 + i * rowR + (i >= reqN ? 26 : 0);
  const xL = 92, xR = 206;
  const ySrc = Object.fromEntries(sources.map((s, i) => [s, Math.min(H - 20, yL(i))]));
  const yMod = Object.fromEntries(mods.map((m, i) => [m, yR(i)]));
  const isCombo = s => s.includes('+');
  const lines = plan.edges.filter(e => yMod[e.to] != null).map(e => {
    const y1 = ySrc[e.from], y2 = yMod[e.to], c = (xL + xR) / 2;
    const req = e.kind !== 'opt';
    return `<path d="M${xL} ${y1} C${c} ${y1},${c} ${y2},${xR - 8} ${y2}" fill="none" stroke="${req ? (isCombo(e.from) ? '#ff375f' : '#5856d6') : '#8e8e93'}" stroke-width="${req ? 2 : 1.3}" ${req ? '' : 'stroke-dasharray="4 4"'} stroke-opacity="${req ? .75 : .55}"/>`;
  }).join('');
  const srcNodes = sources.map(s => {
    const y = ySrc[s], base = s === 'base', combo = isCombo(s);
    const col = base ? '#0071e3' : combo ? '#ff375f' : '#5856d6', bg = base ? '#e8f0ff' : combo ? '#ffe5ec' : '#efeefe', tx = base ? '#0071e3' : combo ? '#d70040' : '#3d3bb0';
    const parts = combo ? s.split('+').map(shortOf) : [shortOf(s)];
    const h = parts.length > 1 ? 14 * parts.length + 8 : 24;
    const text = parts.map((t, k) => `<text x="${(xL + 4) / 2}" y="${y + 4 + (k - (parts.length - 1) / 2) * 14}" text-anchor="middle" class="nl" fill="${tx}">${k ? '+ ' : ''}${esc(t)}</text>`).join('');
    return `<g><rect x="4" y="${y - h / 2}" width="${xL - 4}" height="${h}" rx="12" fill="${bg}" stroke="${col}" stroke-width="1"/>${text}<circle cx="${xL}" cy="${y}" r="3.5" fill="${col}"/></g>`;
  }).join('');
  const modNodes = mods.map((m, i) => { const y = yMod[m], req = i < reqN, d = done[m]; return `<a href="#/run/${m}"><g class="nm"><rect x="${xR - 8}" y="${y - 12}" width="${W - xR + 4}" height="24" rx="7" fill="${req ? '#5856d6' : 'transparent'}" stroke="${req ? '#5856d6' : '#a1a1aa'}" ${req ? '' : 'stroke-dasharray="3 3"'}/><text x="${xR}" y="${y + 4}" class="nl ${req ? 'nlw' : 'nlo'}">${d ? '✓ ' : ''}${esc(MOD[m]?.title || m)}</text></g></a>`; }).join('');
  const heads = `<text x="${(xL + 4) / 2}" y="16" text-anchor="middle" class="nh">문진 응답</text><text x="${xR - 4}" y="16" class="nh">필수 검사 ${reqN}</text>${plan.optional.length ? `<text x="${xR - 4}" y="${yR(reqN) - 18}" class="nh">선택 검사 ${plan.optional.length}</text>` : ''}`;
  return `<svg viewBox="0 0 ${W} ${H}" class="net" role="img" aria-label="문진 응답과 검사 연결 네트워크">${heads}${lines}${srcNodes}${modNodes}</svg>`;
}
