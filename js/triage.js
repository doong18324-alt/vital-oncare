// 통합 문진 → 필수·선택 검사 매칭 규칙과 네트워크 그림
import { esc } from './ui.js';

const A = ['child', 'teen', 'adult', 'older'], AD = ['adult', 'older'], TAO = ['teen', 'adult', 'older'];
const FREQ = [['전혀 없음', 0], ['며칠 동안', 1], ['일주일 이상', 2], ['거의 매일', 3]];

// 1단계 통합 선별: 영역별 짧은 질문 + 간이 측정(측정은 선택 입력)
export const SECTIONS = [
  { name: '이동·낙상', items: [
    { id: 'fall', type: 'yesno', label: '최근 1년 동안 넘어진 적이 있습니까?', ages: AD },
    { id: 'walk', type: 'yesno', label: '걷기나 계단 오르기가 예전보다 힘듭니까?', ages: AD },
    { id: 'sts5', type: 'number', label: '간이 측정: 팔짱 끼고 의자에서 5번 일어서기 시간', unit: '초', min: 2, max: 90, step: 0.1, optional: true, ages: AD, hint: '측정하지 않았으면 비워 둡니다. 12초 이상이면 살펴봅니다.' },
    { id: 'adlhelp', type: 'yesno', label: '씻기, 옷 입기, 장보기 같은 일상 활동에 도움이 필요합니까?', ages: AD }
  ] },
  { name: '통증', items: [
    { id: 'pain', type: 'yesno', label: '3개월 이상 계속되는 통증이 있습니까?', ages: TAO },
    { id: 'nrs', type: 'number', label: '간이 측정: 지난 1주 평균 통증 점수', unit: '/10', min: 0, max: 10, step: 1, optional: true, ages: TAO, show: a => a.pain === 1, hint: '0 없음 ~ 10 상상할 수 있는 가장 심한 통증' }
  ] },
  { name: '심장·대사', items: [
    { id: 'breath', type: 'yesno', label: '조금만 움직여도 숨이 차거나 가슴이 두근거립니까?', ages: TAO },
    { id: 'chronic', type: 'yesno', label: '고혈압, 당뇨, 고지혈증 진단을 받은 적이 있습니까?', ages: AD },
    { id: 'sbp', type: 'number', label: '간이 측정: 혈압 수축기(위 숫자)', unit: 'mmHg', min: 60, max: 260, optional: true, ages: AD, hint: '혈압계로 쟀으면 입력합니다. 140 이상이면 살펴봅니다.' },
    { id: 'meds', type: 'yesno', label: '매일 먹는 약이 5가지 이상입니까?', ages: AD },
    { id: 'swell', type: 'yesno', label: '다리가 붓거나 잘 낫지 않는 상처가 있습니까?', ages: AD }
  ] },
  { name: '영양·구강', items: [
    { id: 'weight', type: 'yesno', label: '최근 6개월 사이 체중이 줄었거나 입맛이 없습니까?', ages: AD },
    { id: 'chew', type: 'yesno', label: '씹거나 삼키기가 불편합니까?', ages: TAO },
    { id: 'tooth', type: 'yesno', label: '이가 아프거나 잇몸에서 피가 납니까?', ages: A }
  ] },
  { name: '보기·듣기', items: [
    { id: 'see', type: 'yesno', label: '멀리 있거나 가까운 글씨가 잘 안 보입니까?', ages: A },
    { id: 'hear', type: 'yesno', label: '대화할 때 다시 묻는 일이 잦습니까?', ages: TAO }
  ] },
  { name: '기억·생각', items: [
    { id: 'memory', type: 'yesno', label: '기억력이 예전보다 나빠졌다고 느낍니까?', ages: AD },
    { id: 'recall', type: 'choice', label: '간이 측정: "사과, 자동차, 연필"을 따라 말하게 하고 1분 뒤 몇 개를 기억했습니까?', options: [['0개', 0], ['1개', 1], ['2개', 2], ['3개', 3]], optional: true, ages: AD, hint: '측정하지 않았으면 건너뜁니다. 1개 이하면 살펴봅니다.' }
  ] },
  { name: '마음', hint: '지난 2주 동안', items: [
    { id: 'phq_a', type: 'choice', label: '일이나 여가에 흥미나 즐거움이 없었다', options: FREQ, ages: TAO },
    { id: 'phq_b', type: 'choice', label: '기분이 가라앉거나 우울하거나 희망이 없다고 느꼈다', options: FREQ, ages: TAO },
    { id: 'gad_a', type: 'choice', label: '초조하거나 불안하거나 조마조마했다', options: FREQ, ages: TAO },
    { id: 'gad_b', type: 'choice', label: '걱정하는 것을 멈추거나 조절할 수 없었다', options: FREQ, ages: TAO },
    { id: 'lonely', type: 'yesno', label: '혼자 지내는 시간이 많거나 외롭다고 느낍니까?', ages: TAO },
    { id: 'sleep', type: 'yesno', label: '잠들기 어렵거나 자주 깨서 낮에도 피곤합니까?', ages: A }
  ] },
  { name: '생활습관', items: [
    { id: 'inactive', type: 'yesno', label: '숨이 찰 정도의 운동을 일주일에 거의 하지 않습니까?', ages: A },
    { id: 'alcohol', type: 'yesno', label: '술을 일주일에 2번 이상 마십니까?', ages: AD },
    { id: 'smoke', type: 'yesno', label: '현재 담배(전자담배 포함)를 피웁니까?', ages: TAO },
    { id: 'screen', type: 'yesno', label: '하루 2시간 넘게 스마트폰·게임을 합니까?', ages: ['child', 'teen'] }
  ] },
  { name: '성장·발달', items: [
    { id: 'growth', type: 'yesno', label: '또래보다 키나 체중이 많이 다르다고 들은 적이 있습니까?', ages: ['child', 'teen'] },
    { id: 'devdelay', type: 'yesno', label: '말하기, 걷기 같은 발달이 또래보다 늦다고 들은 적이 있습니까?', ages: ['child'] }
  ] }
];

const sum2 = (a, x, y) => a[x] == null || a[y] == null ? null : a[x] + a[y];

// 2단계 연결 규칙: 신호(test)가 나오면 필수(req)·선택(opt) 정밀 검사로 이어짐
export const TRIAGE = [
  { id: 'fall', sec: '이동·낙상', short: '넘어짐', test: a => a.fall === 1, ages: AD, req: ['fall', 'tug', 'balance'], opt: ['home', 'sts', 'vision', 'meds'] },
  { id: 'walk', sec: '이동·낙상', short: '걷기 어려움', test: a => a.walk === 1 || (a.sts5 != null && a.sts5 >= 12), why: a => a.sts5 >= 12 ? `의자 5회 ${a.sts5}초` : null, ages: AD, req: ['gait', 'sts'], opt: ['frail', 'sft', 'walk6', 'imugait'] },
  { id: 'adlhelp', sec: '이동·낙상', short: '일상 도움', test: a => a.adlhelp === 1, ages: AD, req: ['adl', 'iadl'], opt: ['home', 'frail'] },
  { id: 'pain', sec: '통증', short: '만성 통증', test: a => a.pain === 1 && (a.nrs == null || a.nrs >= 4), why: a => a.nrs != null ? `통증 ${a.nrs}/10` : null, ages: TAO, req: ['pain', 'painmap'], opt: ['rom', 'posture', 'exrx'] },
  { id: 'breath', sec: '심장·대사', short: '숨참·두근거림', test: a => a.breath === 1, ages: TAO, req: ['vitals', 'resp'], opt: ['rppg', 'walk6'] },
  { id: 'chronic', sec: '심장·대사', short: '만성질환·혈압', test: a => a.chronic === 1 || (a.sbp != null && a.sbp >= 140), why: a => a.sbp >= 140 ? `수축기 ${a.sbp}` : null, ages: AD, req: ['vitals', 'poct'], opt: ['meds', 'rppg', 'devphoto', 'urinestrip'] },
  { id: 'meds', sec: '심장·대사', short: '약 5가지 이상', test: a => a.meds === 1, ages: AD, req: ['meds'], opt: ['medplan', 'fall'] },
  { id: 'swell', sec: '심장·대사', short: '부종·상처', test: a => a.swell === 1, ages: AD, req: ['skinphoto'], opt: ['vitals'] },
  { id: 'weight', sec: '영양·구강', short: '체중 감소', test: a => a.weight === 1, ages: AD, req: ['nutrition', 'anthro'], opt: ['diet', 'mealrec', 'sarcf', 'grip'] },
  { id: 'chew', sec: '영양·구강', short: '씹기·삼키기', test: a => a.chew === 1, ages: TAO, req: ['oralcheck', 'odk'], opt: ['oralphoto', 'denture', 'occlusion'] },
  { id: 'tooth', sec: '영양·구강', short: '치아·잇몸', test: a => a.tooth === 1, ages: A, req: ['oralphoto'], opt: ['oralhyg', 'plaque'] },
  { id: 'see', sec: '보기·듣기', short: '시력 저하', test: a => a.see === 1, ages: A, req: ['vision'], opt: ['near', 'contrast', 'amsler', 'visfield'] },
  { id: 'hear', sec: '보기·듣기', short: '청력 저하', test: a => a.hear === 1, ages: TAO, req: ['hearing'], opt: [] },
  { id: 'memory', sec: '기억·생각', short: '기억력 저하', test: a => a.memory === 1 || (a.recall != null && a.recall <= 1), why: a => a.recall != null && a.recall <= 1 ? `3단어 중 ${a.recall}개 기억` : null, ages: AD, req: ['minicog'], opt: ['tmt', 'reaction', 'iadl', 'medplan'] },
  { id: 'mood', sec: '마음', short: '우울감', test: a => sum2(a, 'phq_a', 'phq_b') >= 3, why: a => `PHQ-2 ${sum2(a, 'phq_a', 'phq_b')}점`, ages: TAO, req: ['phq9'], opt: ['gad7', 'lonely', 'sleep'] },
  { id: 'anxiety', sec: '마음', short: '불안', test: a => sum2(a, 'gad_a', 'gad_b') >= 3, why: a => `GAD-2 ${sum2(a, 'gad_a', 'gad_b')}점`, ages: TAO, req: ['gad7'], opt: ['phq9', 'sleep'] },
  { id: 'lonely', sec: '마음', short: '외로움', test: a => a.lonely === 1, ages: TAO, req: ['lonely'], opt: ['phq9'] },
  { id: 'sleep', sec: '마음', short: '수면 문제', test: a => a.sleep === 1, ages: A, req: ['sleep'], opt: ['phq9', 'activity'] },
  { id: 'inactive', sec: '생활습관', short: '운동 부족', test: a => a.inactive === 1, ages: A, req: ['activity'], opt: ['exrx', 'sts', 'walk6'] },
  { id: 'alcohol', sec: '생활습관', short: '음주', test: a => a.alcohol === 1, ages: AD, req: ['audit'], opt: ['poct'] },
  { id: 'smoke', sec: '생활습관', short: '흡연', test: a => a.smoke === 1, ages: TAO, req: ['smoke'], opt: ['resp', 'walk6'] },
  { id: 'screen', sec: '생활습관', short: '화면 과다', test: a => a.screen === 1, ages: ['child', 'teen'], req: ['activity'], opt: ['vision', 'posture', 'sleep'] },
  { id: 'growth', sec: '성장·발달', short: '성장 걱정', test: a => a.growth === 1, ages: ['child', 'teen'], req: ['anthro'], opt: ['growth', 'diet', 'activity'] },
  { id: 'devdelay', sec: '성장·발달', short: '발달 걱정', test: a => a.devdelay === 1, ages: ['child'], req: ['dev'], opt: ['growth', 'hearing'] }
];

// 문진 화면 문항(영역 제목 포함)
export function screenItems(group) {
  return SECTIONS.flatMap((sec, k) => { const its = sec.items.filter(i => i.ages.includes(group)); return its.length ? [{ id: 'h' + k, type: 'head', label: sec.name, hint: sec.hint }, ...its] : []; });
}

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

// 영역별 상태
export function sectionStatus(ans, group) {
  return SECTIONS.map(sec => ({ name: sec.name, n: sec.items.filter(i => i.ages.includes(group)).length, hits: TRIAGE.filter(t => t.sec === sec.name && t.ages.includes(group) && t.test(ans)).map(t => t.short) })).filter(x => x.n);
}

export function buildPlan(ans, group, available) {
  const ok = id => available.has(id);
  const req = new Map(), opt = new Map(), edges = [];
  const add = (map, id, why, from) => { if (!ok(id)) return; if (!map.has(id)) map.set(id, []); map.get(id).push(why); edges.push({ from, to: id, kind: map === req ? 'req' : 'opt' }); };
  (BASE[group] || []).forEach(id => add(req, id, '연령대 기본 검사', 'base'));
  const pos = triageItems(group).filter(t => t.test(ans));
  const srcWhy = {};
  pos.forEach(t => { const w = t.why?.(ans); if (w) srcWhy[t.id] = w; const r = w ? `${t.short}(${w})` : t.short; t.req.forEach(id => add(req, id, r, t.id)); t.opt.forEach(id => add(opt, id, r, t.id)); });
  const hit = id => pos.some(t => t.id === id);
  COMBOS.filter(c => c.when.every(hit)).forEach(c => c.req.forEach(id => add(req, id, c.why, c.when.join('+'))));
  for (const id of req.keys()) if (opt.has(id)) { req.get(id).push(...opt.get(id)); opt.delete(id); }
  edges.forEach(e => { if (e.kind === 'opt' && req.has(e.to)) e.kind = 'req2'; });
  const combos = COMBOS.filter(c => c.when.every(hit)).map(c => ({ id: c.when.join('+'), why: c.why, when: c.when }));
  return {
    positives: pos.map(t => t.id),
    required: [...req.keys()], optional: [...opt.keys()],
    reasons: Object.fromEntries([...req, ...opt].map(([k, v]) => [k, [...new Set(v)]])),
    edges, combos, srcWhy, sections: sectionStatus(ans, group)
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
