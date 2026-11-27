import { esc, round } from './ui.js';

const yn = (id, label, hint) => ({ id, type: 'yesno', label, hint });
const num = (id, label, unit, min, max, step = 1, hint, optional) => ({ id, type: 'number', label, unit, min, max, step, hint, optional });
const ch = (id, label, options, hint) => ({ id, type: 'choice', label, options, hint });
const F = (domain, level, text) => ({ domain, level, text });

const INTAKE_ITEMS = [
  { id: 'fall', label: '최근 1년 동안 넘어진 적이 있습니까?', ages: ['adult', 'older'], rec: ['fall', 'balance', 'tug', 'home'] },
  { id: 'walk', label: '걷기나 계단 오르기가 예전보다 힘듭니까?', ages: ['adult', 'older'], rec: ['gait', 'sts', 'frail', 'grip'] },
  { id: 'pain', label: '3개월 이상 계속되는 통증이 있습니까?', ages: ['teen', 'adult', 'older'], rec: ['pain', 'rom'] },
  { id: 'chronic', label: '고혈압, 당뇨, 고지혈증 진단을 받은 적이 있습니까?', ages: ['adult', 'older'], rec: ['vitals', 'poct', 'meds'] },
  { id: 'meds', label: '매일 먹는 약이 5가지 이상입니까?', ages: ['adult', 'older'], rec: ['meds'] },
  { id: 'weight', label: '최근 6개월 사이 체중이 줄었거나 입맛이 없습니까?', ages: ['adult', 'older'], rec: ['nutrition', 'anthro', 'diet'] },
  { id: 'chew', label: '씹거나 삼키기가 불편합니까?', ages: ['teen', 'adult', 'older'], rec: ['oralcheck', 'oralphoto', 'denture'] },
  { id: 'tooth', label: '이가 아프거나 잇몸에서 피가 납니까?', ages: ['child', 'teen', 'adult', 'older'], rec: ['oralphoto', 'oralhyg'] },
  { id: 'see', label: '멀리 있거나 가까운 글씨가 잘 안 보입니까?', ages: ['child', 'teen', 'adult', 'older'], rec: ['vision', 'near', 'amsler'] },
  { id: 'hear', label: '대화할 때 다시 묻는 일이 잦습니까?', ages: ['teen', 'adult', 'older'], rec: ['hearing'] },
  { id: 'memory', label: '기억력이 예전보다 나빠졌다고 느낍니까?', ages: ['adult', 'older'], rec: ['minicog', 'tmt'] },
  { id: 'mood', label: '최근 2주 동안 우울하거나 의욕이 없었습니까?', ages: ['teen', 'adult', 'older'], rec: ['phq9'] },
  { id: 'inactive', label: '숨이 찰 정도의 운동을 일주일에 거의 하지 않습니까?', ages: ['child', 'teen', 'adult', 'older'], rec: ['activity', 'sts', 'balance'] },
  { id: 'growth', label: '또래보다 키나 체중이 많이 다르다고 들은 적이 있습니까?', ages: ['child', 'teen'], rec: ['anthro', 'diet'] },
  { id: 'screen', label: '하루 2시간 넘게 스마트폰·게임을 합니까?', ages: ['child', 'teen'], rec: ['activity', 'vision'] }
];

const PHQ = ['일 또는 여가 활동을 하는 데 흥미나 즐거움을 느끼지 못함', '기분이 가라앉거나 우울하거나 희망이 없다고 느낌', '잠들기 어렵거나 자주 깨거나, 혹은 너무 많이 잠', '피곤하다고 느끼거나 기운이 거의 없음', '식욕이 줄었거나 혹은 너무 많이 먹음', '내 자신이 실패자로 느껴지거나, 나 자신과 가족을 실망시켰다고 느낌', '신문을 읽거나 TV를 보는 것과 같은 일에 집중하기 어려움', '다른 사람들이 알아챌 정도로 너무 느리게 움직이거나 말함, 또는 반대로 안절부절못하여 평소보다 많이 움직임', '차라리 죽는 것이 낫겠다고 생각하거나, 어떻게든 자해하려고 생각함'];
const PHQ_OPT = [['전혀 없음', 0], ['며칠 동안', 1], ['일주일 이상', 2], ['거의 매일', 3]];

const RJ = { M: [[60, 14], [65, 12], [70, 12], [75, 11], [80, 10], [85, 8], [90, 7]], F: [[60, 12], [65, 11], [70, 10], [75, 10], [80, 9], [85, 8], [90, 4]] };
export const cst30Cut = (age, sex) => { if (age == null || age < 60 || !RJ[sex]) return null; let c = null; for (const [a, v] of RJ[sex]) if (age >= a) c = v; return c; };

export const FORMS = {
  intake: {
    items: ctx => INTAKE_ITEMS.filter(i => i.ages.includes(ctx.group)).map(i => yn(i.id, i.label)),
    score(a, ctx) {
      const pos = INTAKE_ITEMS.filter(i => i.ages.includes(ctx.group) && a[i.id] === 1);
      const recommend = [...new Set(pos.flatMap(i => i.rec))];
      return {
        metrics: { positives: pos.length, recommend },
        flags: pos.map(i => F(null, 'note', i.label.replace(/습니까\?|입니까\?|니까\?/, '다고 응답'))),
        summary: pos.length ? `해당 문항 ${pos.length}개, 추천 평가 ${recommend.length}개` : '해당 문항 없음. 연령대 기본 평가를 권합니다.'
      };
    }
  },

  grip: {
    items: () => [num('r1', '오른손 1회', 'kg', 0, 90, 0.1), num('l1', '왼손 1회', 'kg', 0, 90, 0.1), num('r2', '오른손 2회', 'kg', 0, 90, 0.1, null, true), num('l2', '왼손 2회', 'kg', 0, 90, 0.1, null, true)],
    intro: '앉은 자세에서 팔꿈치를 90도로 굽히고(또는 선 자세에서 팔을 편 상태로) 좌우 번갈아 2회씩 측정합니다.',
    score(a, ctx) {
      const v = ['r1', 'l1', 'r2', 'l2'].map(k => a[k]).filter(x => x != null);
      const max = v.length ? Math.max(...v) : null;
      const cut = ctx.sex === 'M' ? 28 : 18;
      const flags = [];
      if (max != null && ctx.group !== 'teen') flags.push(max < cut ? F('strength', 'warn', `최대 악력 ${max}kg, 기준(${ctx.sex === 'M' ? '남' : '여'} ${cut}kg) 미만`) : F('strength', 'ok', `최대 악력 ${max}kg`));
      return { metrics: { max, right: Math.max(a.r1 ?? 0, a.r2 ?? 0), left: Math.max(a.l1 ?? 0, a.l2 ?? 0) }, flags, summary: `최대 악력 ${max ?? '-'}kg (AWGS 2019 기준 남 28kg, 여 18kg)` };
    }
  },

  pain: {
    items: ctx => [
      ch('has', '현재 통증이 있습니까?', [['없음', 0], ['있음', 1]]),
      ch('nrs', '가장 심할 때 통증 강도 (0 = 없음, 10 = 상상할 수 있는 가장 심한 통증)', Array.from({ length: 11 }, (_, i) => [String(i), i])),
      { id: 'site', type: 'multi', label: '통증 부위 (여러 개 선택)', options: ['목', '어깨', '팔꿈치·손목·손', '등', '허리', '엉덩이·고관절', '무릎', '발목·발', '머리', '가슴·배'] },
      ch('dur', '통증 기간', [['1개월 미만', 0], ['1~3개월', 1], ['3개월 이상', 2]]),
      ch('adl', '통증 때문에 일상생활에 지장이 있습니까?', [['없음', 0], ['약간', 1], ['많음', 2]]),
      ch('red', '밤에 잠을 깰 정도의 통증, 이유 없는 체중 감소, 다리 저림·힘 빠짐 중 하나라도 있습니까?', [['아니오', 0], ['예', 1]])
    ],
    show: { nrs: a => a.has === 1, site: a => a.has === 1, dur: a => a.has === 1, adl: a => a.has === 1, red: a => a.has === 1 },
    optional: ['site'],
    score(a) {
      if (a.has !== 1) return { metrics: { nrs: 0 }, flags: [F('pain', 'ok', '현재 통증 없음')], summary: '현재 통증 없음' };
      const flags = [];
      const lv = a.red === 1 ? 'risk' : a.nrs >= 7 || (a.dur === 2 && a.adl === 2) ? 'risk' : a.nrs >= 4 || a.dur === 2 ? 'warn' : 'ok';
      flags.push(F('pain', lv, `통증 ${a.nrs}점, ${['1개월 미만', '1~3개월', '3개월 이상'][a.dur]}${(a.site || []).length ? ', ' + a.site.join('·') : ''}`));
      if (a.red === 1) flags.push(F('pain', 'risk', '위험 신호(야간 통증·체중 감소·신경 증상) 있음, 의료기관 의뢰'));
      return { metrics: { nrs: a.nrs, chronic: a.dur === 2 ? 1 : 0, sites: (a.site || []).length }, flags, summary: `통증 NRS ${a.nrs}점${a.dur === 2 ? ' (만성)' : ''}` };
    }
  },

  frail: {
    items: () => [
      ch('f', '지난 4주 동안 대부분 또는 항상 피곤하다고 느꼈습니까?', [['아니오', 0], ['예', 1]]),
      ch('r', '쉬지 않고 계단 10개를 혼자 오르기 어렵습니까?', [['아니오', 0], ['예', 1]]),
      ch('am', '300m(한 블록)를 혼자 걷기 어렵습니까?', [['아니오', 0], ['예', 1]]),
      ch('i', '의사에게 진단받은 질환이 5개 이상입니까? (고혈압, 당뇨, 암, 만성폐질환, 심장질환, 뇌졸중, 관절염, 신장질환 등)', [['아니오', 0], ['예', 1]]),
      ch('l', '최근 1년 동안 체중이 5% 이상 줄었습니까?', [['아니오', 0], ['예', 1]])
    ],
    score(a) {
      const s = a.f + a.r + a.am + a.i + a.l;
      const lv = s >= 3 ? 'risk' : s >= 1 ? 'warn' : 'ok';
      const st = s >= 3 ? '노쇠' : s >= 1 ? '노쇠 전단계' : '건강';
      return { metrics: { score: s }, flags: [F('strength', lv, `FRAIL ${s}점, ${st}`)], summary: `FRAIL ${s}점 (${st})` };
    }
  },

  sarcf: {
    items: () => [
      ch('s', '4.5kg(쌀 5kg 정도)를 들어 옮기기가 얼마나 어렵습니까?', [['전혀 어렵지 않음', 0], ['조금 어려움', 1], ['많이 어렵거나 못함', 2]]),
      ch('a', '방 안을 가로질러 걷기가 얼마나 어렵습니까?', [['전혀 어렵지 않음', 0], ['조금 어려움', 1], ['많이 어렵거나 보조도구·도움 필요', 2]]),
      ch('r', '의자나 침대에서 일어나기가 얼마나 어렵습니까?', [['전혀 어렵지 않음', 0], ['조금 어려움', 1], ['많이 어렵거나 도움 없이는 못함', 2]]),
      ch('c', '계단 10개를 오르기가 얼마나 어렵습니까?', [['전혀 어렵지 않음', 0], ['조금 어려움', 1], ['많이 어렵거나 못함', 2]]),
      ch('f', '지난 1년 동안 몇 번 넘어졌습니까?', [['없음', 0], ['1~3회', 1], ['4회 이상', 2]])
    ],
    score(a) {
      const s = a.s + a.a + a.r + a.c + a.f;
      return { metrics: { score: s }, flags: [{ domain: 'strength', level: s >= 4 ? 'warn' : 'ok', text: `SARC-F ${s}점${s >= 4 ? ', 근감소증 선별 양성(악력·신체수행 확인 필요)' : ''}` }], summary: `SARC-F ${s}/10점` };
    }
  },

  activity: {
    items: ctx => ctx.group === 'child' || ctx.group === 'teen'
      ? [num('days60', '하루 60분 이상 숨이 찰 정도로 활동한 날 (최근 7일)', '일', 0, 7), num('screen', '하루 평균 화면 사용 시간(공부 제외)', '시간', 0, 24, 0.5)]
      : [num('mod', '중강도 활동(빠르게 걷기 등) 하루 평균', '분', 0, 600, 5), num('modDays', '중강도 활동을 한 날 (최근 7일)', '일', 0, 7), num('vig', '고강도 활동(달리기 등) 하루 평균', '분', 0, 600, 5), num('vigDays', '고강도 활동을 한 날 (최근 7일)', '일', 0, 7), num('sit', '하루 앉아 있는 시간', '시간', 0, 24, 0.5), ch('str', '근력운동을 주 2일 이상 합니까?', [['아니오', 0], ['예', 1]])],
    score(a, ctx) {
      if (ctx.group === 'child' || ctx.group === 'teen') {
        const lv = a.days60 >= 7 ? 'ok' : a.days60 >= 3 ? 'warn' : 'risk';
        const flags = [F('activity', lv, `하루 60분 활동 ${a.days60}일/주 (권고 매일)`)];
        if (a.screen > 2) flags.push(F('activity', 'warn', `화면 사용 하루 ${a.screen}시간`));
        return { metrics: { mvpa: a.days60 * 60, days60: a.days60, screen: a.screen }, flags, summary: `60분 활동 ${a.days60}일/주` };
      }
      const mvpa = a.mod * a.modDays + 2 * a.vig * a.vigDays;
      const lv = mvpa >= 150 && a.str === 1 ? 'ok' : mvpa >= 150 || mvpa >= 75 ? 'warn' : 'risk';
      const flags = [F('activity', lv, `중강도 환산 ${mvpa}분/주 (WHO 권고 150분), 근력운동 ${a.str ? '실천' : '미실천'}`)];
      if (a.sit >= 8) flags.push(F('activity', 'warn', `앉아 있는 시간 하루 ${a.sit}시간`));
      return { metrics: { mvpa, sit: a.sit, strength: a.str }, flags, summary: `중강도 환산 ${mvpa}분/주` };
    }
  },

  vitals: {
    items: () => [num('sbp', '수축기 혈압', 'mmHg', 60, 260), num('dbp', '이완기 혈압', 'mmHg', 30, 160), num('hr', '맥박', '회/분', 30, 220), num('temp', '체온', '℃', 34, 42, 0.1, null, true), num('spo2', '산소포화도', '%', 70, 100, 1, null, true), ch('arm', '측정 팔', [['오른팔', 'R'], ['왼팔', 'L']])],
    intro: '5분 이상 앉아 쉰 뒤, 팔을 심장 높이에 두고 측정합니다. 1~2분 간격 2회 측정 평균을 권합니다.',
    score(a, ctx) {
      const flags = [];
      if (ctx.group === 'adult' || ctx.group === 'older') {
        const { sbp: s, dbp: d } = a;
        let lv = 'ok', t = '정상 혈압';
        if (s >= 180 || d >= 110) { lv = 'risk'; t = '고혈압 위기 수준, 즉시 의료기관 확인'; }
        else if (s >= 140 || d >= 90) { lv = 'risk'; t = '고혈압 범위'; }
        else if (s >= 130 || d >= 80) { lv = 'warn'; t = '고혈압 전단계'; }
        else if (s >= 120) { lv = 'warn'; t = '주의 혈압'; }
        flags.push(F('cardio', lv, `혈압 ${s}/${d} mmHg, ${t}`));
      } else flags.push(F('cardio', 'note', `혈압 ${a.sbp}/${a.dbp} mmHg (소아청소년은 키·성별 백분위 기준으로 판정)`));
      if (a.hr != null && (a.hr < 50 || a.hr > 100) && ctx.group !== 'child') flags.push(F('cardio', 'warn', `안정 시 맥박 ${a.hr}회/분`));
      if (a.temp != null && a.temp >= 37.8) flags.push(F('cardio', 'warn', `체온 ${a.temp}℃`));
      if (a.spo2 != null && a.spo2 < 95) flags.push(F('cardio', a.spo2 < 90 ? 'risk' : 'warn', `산소포화도 ${a.spo2}%`));
      return { metrics: { sbp: a.sbp, dbp: a.dbp, hr: a.hr, temp: a.temp, spo2: a.spo2 }, flags, summary: `혈압 ${a.sbp}/${a.dbp}, 맥박 ${a.hr ?? '-'}` };
    }
  },

  poct: {
    items: () => [ch('state', '혈당 측정 상태', [['공복(8시간 이상)', 'fast'], ['식후 2시간', 'pp'], ['무작위', 'rand'], ['측정 안 함', 'none']]), num('glucose', '혈당', 'mg/dL', 20, 600), num('tc', '총콜레스테롤', 'mg/dL', 50, 500, 1, '측정하지 않았으면 비워 두세요', true), num('hb', '혈색소', 'g/dL', 4, 22, 0.1, '측정하지 않았으면 비워 두세요', true)],
    show: { glucose: a => a.state && a.state !== 'none' },
    intro: '손가락 채혈은 침습적 행위입니다. IRB 승인 범위 안에서 면허 소지 교수의 지도 아래 시행해 주세요.',
    score(a, ctx) {
      const flags = [], g = a.glucose;
      if (a.state === 'fast' && g != null) flags.push(F('metabolic', g >= 126 ? 'risk' : g >= 100 ? 'warn' : 'ok', `공복혈당 ${g}mg/dL${g >= 126 ? ', 당뇨 의심' : g >= 100 ? ', 공복혈당장애 범위' : ''}`));
      if (a.state === 'pp' && g != null) flags.push(F('metabolic', g >= 200 ? 'risk' : g >= 140 ? 'warn' : 'ok', `식후 2시간 혈당 ${g}mg/dL`));
      if (a.state === 'rand' && g != null) flags.push(F('metabolic', g >= 200 ? 'risk' : 'note', `무작위 혈당 ${g}mg/dL`));
      if (a.tc != null) flags.push(F('metabolic', a.tc >= 240 ? 'risk' : a.tc >= 200 ? 'warn' : 'ok', `총콜레스테롤 ${a.tc}mg/dL`));
      if (a.hb != null) { const cut = ctx.sex === 'M' ? 13 : 12; if (a.hb < cut && ctx.group !== 'child') flags.push(F('nutrition', 'warn', `혈색소 ${a.hb}g/dL, 빈혈 기준(${cut}) 미만`)); }
      return { metrics: { glucose: g ?? null, glucoseState: a.state, tc: a.tc ?? null, hb: a.hb ?? null }, flags, summary: [g != null ? `혈당 ${g}` : null, a.tc != null ? `TC ${a.tc}` : null].filter(Boolean).join(', ') || '기록 없음' };
    }
  },

  meds: {
    items: () => [num('n', '매일 정기적으로 먹는 약 종류 수 (처방약 + 영양제)', '개', 0, 40), ch('miss', '약 먹는 것을 자주 잊습니까?', [['아니오', 0], ['예', 1]]), ch('confuse', '어떤 약을 언제 먹는지 헷갈립니까?', [['아니오', 0], ['예', 1]]), ch('sed', '수면제·안정제·진통제를 정기적으로 먹습니까?', [['아니오', 0], ['예', 1]])],
    score(a) {
      const flags = [];
      flags.push(F('safety', a.n >= 10 ? 'risk' : a.n >= 5 ? 'warn' : 'ok', `정기 복용약 ${a.n}종${a.n >= 5 ? ' (다약제)' : ''}`));
      if (a.miss || a.confuse) flags.push(F('safety', 'warn', '복약 순응 어려움'));
      if (a.sed) flags.push(F('mobility', 'warn', '낙상 위험 약물(수면제·안정제 등) 복용'));
      return { metrics: { n: a.n }, flags, summary: `정기 복용약 ${a.n}종` };
    }
  },

  phq9: {
    items: () => PHQ.map((t, i) => ch('q' + (i + 1), `지난 2주 동안: ${t}`, PHQ_OPT)).concat([ch('func', '이 문제들 때문에 일, 집안일, 대인관계가 얼마나 어려웠습니까?', [['전혀 어렵지 않음', 0], ['약간 어려움', 1], ['많이 어려움', 2], ['매우 어려움', 3]])]),
    intro: 'PHQ-9는 Pfizer가 무상 사용을 허용한 선별 도구입니다. 결과는 진단이 아니며, 점수가 높으면 전문기관에 연결합니다.',
    score(a) {
      const total = Array.from({ length: 9 }, (_, i) => a['q' + (i + 1)]).reduce((s, v) => s + v, 0);
      const sev = total >= 20 ? '심한 우울' : total >= 15 ? '중등도-심한 우울' : total >= 10 ? '중등도 우울' : total >= 5 ? '가벼운 우울' : '우울 아님';
      const flags = [F('mood', total >= 10 ? 'risk' : total >= 5 ? 'warn' : 'ok', `PHQ-9 ${total}점, ${sev}`)];
      if (a.q9 > 0) flags.push(F('mood', 'risk', '9번 문항 양성: 즉시 안전 확인, 자살예방상담전화 109 안내, 지도교수 보고'));
      return { metrics: { total, item9: a.q9 }, flags, summary: `PHQ-9 ${total}점 (${sev})`, alert: a.q9 > 0 ? '자해·자살 생각에 응답했습니다. 혼자 두지 말고 지도교수에게 바로 알리고, 자살예방상담전화 109(24시간)를 안내해 주세요. 위급하면 119에 연락합니다.' : null };
    }
  },

  fall: {
    items: () => [num('n', '최근 1년 동안 넘어진 횟수', '회', 0, 50), ch('inj', '넘어져서 다친 적이 있습니까?', [['아니오', 0], ['예', 1]]), ch('fear', '넘어질까 봐 걱정되어 활동을 줄였습니까?', [['아니오', 0], ['예', 1]]), ch('unsteady', '서 있거나 걸을 때 휘청거립니까?', [['아니오', 0], ['예', 1]])],
    show: { inj: a => a.n > 0 },
    score(a) {
      const lv = a.n >= 2 || a.inj === 1 ? 'risk' : a.n === 1 || a.unsteady || a.fear ? 'warn' : 'ok';
      const flags = [F('mobility', lv, `최근 1년 낙상 ${a.n}회${a.inj ? ', 부상 동반' : ''}${a.fear ? ', 낙상 두려움' : ''}`)];
      if (lv !== 'ok') flags.push(F('safety', 'warn', '가정 안전 점검 권장'));
      return { metrics: { falls: a.n, fear: a.fear }, flags, summary: `낙상 ${a.n}회` };
    }
  },

  home: {
    items: () => [
      ['light', '밤에 화장실 가는 길에 조명(수면등)이 있다'], ['bath', '욕실 바닥에 미끄럼 방지 매트나 손잡이가 있다'], ['floor', '바닥에 걸려 넘어질 전선, 문턱, 깔개가 없다'], ['stair', '계단·현관에 손잡이가 있다'],
      ['smoke', '화재경보기(단독경보형 감지기)와 소화기가 있다'], ['gas', '가스·전기 안전장치를 점검했다'], ['call', '비상연락처가 전화기 옆이나 휴대폰 단축번호에 있다'], ['medlist', '복용약 목록과 병력을 적어 둔 메모가 있다']
    ].map(([id, l]) => ch(id, l, [['예', 1], ['아니오', 0]])),
    score(a) {
      const keys = ['light', 'bath', 'floor', 'stair', 'smoke', 'gas', 'call', 'medlist'];
      const no = keys.filter(k => a[k] === 0).length;
      return { metrics: { unsafe: no }, flags: [F('safety', no >= 4 ? 'risk' : no >= 2 ? 'warn' : 'ok', `안전 미비 항목 ${no}개`)], summary: `안전 미비 ${no}/8` };
    }
  },

  oralcheck: {
    items: () => [ch('hard', '반년 전보다 딱딱한 음식을 씹기 어려워졌습니까?', [['아니오', 0], ['예', 1]]), ch('choke', '차나 국물을 마실 때 사레가 들립니까?', [['아니오', 0], ['예', 1]]), ch('dry', '입이 마르는 것이 신경 쓰입니까?', [['아니오', 0], ['예', 1]]), num('teeth', '남아 있는 자연치아 수 (모르면 비워 두기)', '개', 0, 32, 1, '사랑니 포함, 임플란트·의치 제외', true)],
    score(a) {
      const pos = a.hard + a.choke + a.dry, flags = [];
      flags.push(F('oral', pos >= 2 ? 'risk' : pos === 1 ? 'warn' : 'ok', `구강기능 저하 문항 ${pos}/3`));
      if (a.teeth != null && a.teeth < 20) flags.push(F('oral', 'warn', `자연치아 ${a.teeth}개 (20개 미만)`));
      if (a.choke) flags.push(F('nutrition', 'warn', '삼킴 문제 가능성, 식사 형태 점검'));
      return { metrics: { positives: pos, teeth: a.teeth ?? null }, flags, summary: `구강기능 저하 ${pos}/3` };
    }
  },

  oralhyg: {
    items: ctx => [ch('brush', '하루 칫솔질 횟수', [['0~1회', 1], ['2회', 2], ['3회 이상', 3]]), ch('night', '잠들기 전에 칫솔질을 합니까?', [['아니오', 0], ['예', 1]]), ch('floss', '치실이나 치간칫솔을 씁니까?', [['안 씀', 0], ['가끔', 1], ['매일', 2]]), ch('visit', '최근 1년 안에 치과 검진(스케일링 포함)을 받았습니까?', [['아니오', 0], ['예', 1]])].concat(ctx.group === 'child' || ctx.group === 'teen' ? [ch('snack', '사탕·탄산음료를 하루 2번 이상 먹습니까?', [['아니오', 0], ['예', 1]])] : [ch('smoke', '담배를 피웁니까?', [['아니오', 0], ['예', 1]])]),
    score(a) {
      let risk = 0;
      if (a.brush < 2) risk++; if (!a.night) risk++; if (a.floss === 0) risk++; if (!a.visit) risk++; if (a.snack) risk++; if (a.smoke) risk++;
      return { metrics: { risk }, flags: [F('oral', risk >= 3 ? 'warn' : 'ok', `구강위생 위험 습관 ${risk}개`)], summary: `위험 습관 ${risk}개` };
    }
  },

  denture: {
    items: () => [ch('use', '의치(틀니)를 사용합니까?', [['아니오', 0], ['부분 의치', 1], ['전체 의치', 2]]), ch('loose', '의치가 헐겁거나 움직입니까?', [['아니오', 0], ['예', 1]]), ch('sore', '의치 때문에 잇몸이 아프거나 헐었습니까?', [['아니오', 0], ['예', 1]]), ch('broken', '의치에 금, 깨짐, 인공치아 탈락이 있습니까?', [['아니오', 0], ['예', 1]]), ch('clean', '의치를 매일 세척합니까?', [['예', 1], ['아니오', 0]]), ch('night', '잘 때 의치를 빼 둡니까?', [['예', 1], ['아니오', 0]]), num('age', '현재 의치 사용 기간', '년', 0, 50, 1, null, true)],
    show: { loose: a => a.use > 0, sore: a => a.use > 0, broken: a => a.use > 0, clean: a => a.use > 0, night: a => a.use > 0, age: a => a.use > 0 },
    score(a) {
      if (!a.use) return { metrics: { use: 0 }, flags: [F('oral', 'note', '의치 사용 안 함')], summary: '의치 사용 안 함' };
      const prob = a.loose + a.sore + a.broken, care = (a.clean ? 0 : 1) + (a.night ? 0 : 1);
      const flags = [F('oral', a.sore || a.broken ? 'risk' : prob || care ? 'warn' : 'ok', `의치 문제 ${prob}개, 관리 미흡 ${care}개`)];
      if (a.age >= 5) flags.push(F('oral', 'warn', `의치 사용 ${a.age}년, 적합성 재평가 권장`));
      return { metrics: { use: a.use, problems: prob, care }, flags, summary: `의치 문제 ${prob}개` };
    }
  },

  anthro: {
    items: () => [num('h', '키', 'cm', 40, 220, 0.1), num('w', '체중', 'kg', 2, 250, 0.1), num('waist', '허리둘레', 'cm', 30, 200, 0.1, '갈비뼈 아래와 골반 위 중간, 숨을 내쉰 상태', true), num('calf', '종아리둘레', 'cm', 10, 70, 0.1, '가장 굵은 부위', true)],
    score(a, ctx) {
      const bmi = round(a.w / (a.h / 100) ** 2, 1), flags = [];
      if (ctx.group === 'adult' || ctx.group === 'older') {
        const lv = bmi < 18.5 ? 'warn' : bmi >= 25 ? 'risk' : bmi >= 23 ? 'warn' : 'ok';
        const t = bmi < 18.5 ? '저체중' : bmi >= 30 ? '2단계 비만 이상' : bmi >= 25 ? '비만' : bmi >= 23 ? '비만 전단계' : '정상';
        flags.push(F('nutrition', lv, `BMI ${bmi}, ${t}`));
        if (a.waist != null) { const cut = ctx.sex === 'M' ? 90 : 85; if (a.waist >= cut) flags.push(F('metabolic', 'warn', `허리둘레 ${a.waist}cm, 복부비만(${cut}cm 이상)`)); }
        if (a.calf != null && ctx.group === 'older') { const cut = ctx.sex === 'M' ? 34 : 33; flags.push(F('strength', a.calf < cut ? 'warn' : 'ok', `종아리둘레 ${a.calf}cm${a.calf < cut ? `, 근감소 선별 기준(${cut}cm) 미만` : ''}`)); }
      } else flags.push(F('nutrition', 'note', `BMI ${bmi} (소아청소년은 성장도표 백분위로 판정)`));
      return { metrics: { bmi, height: a.h, weight: a.w, waist: a.waist ?? null, calf: a.calf ?? null }, flags, summary: `키 ${a.h}cm, 체중 ${a.w}kg, BMI ${bmi}` };
    }
  },

  nutrition: {
    items: () => [
      ch('A', '지난 3개월 동안 식욕 저하, 소화 문제, 씹기·삼키기 어려움으로 식사량이 줄었습니까?', [['많이 줄었다', 0], ['조금 줄었다', 1], ['줄지 않았다', 2]]),
      ch('B', '지난 3개월 동안 체중이 줄었습니까?', [['3kg 넘게 줄었다', 0], ['모르겠다', 1], ['1~3kg 줄었다', 2], ['줄지 않았다', 3]]),
      ch('C', '거동 상태', [['침대나 의자에서 생활', 0], ['집 안에서만 움직임', 1], ['외출 가능', 2]]),
      ch('D', '지난 3개월 동안 심한 스트레스나 급성 질환을 겪었습니까?', [['예', 0], ['아니오', 2]]),
      ch('E', '인지·정서 문제', [['심한 치매나 우울', 0], ['가벼운 인지 저하', 1], ['문제 없음', 2]]),
      num('h', '키', 'cm', 100, 210, 0.1, '종아리둘레만 잴 수 있으면 비워 두기', true), num('w', '체중', 'kg', 20, 200, 0.1, null, true), num('calf', '종아리둘레(키·체중을 모를 때)', 'cm', 10, 70, 0.1, null, true)
    ],
    intro: '간이 영양평가(MNA-SF)의 6개 영역 구조를 따른 선별입니다. 원 도구 문항은 저작권자 사용 조건에 맞춰 사용해 주세요.',
    score(a) {
      let f = null, bmi = null;
      if (a.h && a.w) { bmi = a.w / (a.h / 100) ** 2; f = bmi < 19 ? 0 : bmi < 21 ? 1 : bmi < 23 ? 2 : 3; }
      else if (a.calf != null) f = a.calf < 31 ? 0 : 3;
      const s = a.A + a.B + a.C + a.D + a.E + (f ?? 0);
      const st = s >= 12 ? '정상 영양' : s >= 8 ? '영양불량 위험' : '영양불량';
      return { metrics: { score: s, bmi: round(bmi, 1) }, flags: [F('nutrition', s >= 12 ? 'ok' : s >= 8 ? 'warn' : 'risk', `영양 선별 ${s}/14점, ${st}${f == null ? ' (체질량 항목 미입력)' : ''}`)], summary: `영양 선별 ${s}/14 (${st})` };
    }
  },

  diet: {
    items: () => [ch('bf', '아침 식사를 주 5회 이상 합니까?', [['예', 1], ['아니오', 0]]), ch('veg', '채소를 매끼 먹습니까?', [['예', 1], ['아니오', 0]]), ch('fruit', '과일을 매일 먹습니까?', [['예', 1], ['아니오', 0]]), ch('prot', '고기·생선·달걀·콩 중 하나를 매끼 먹습니까?', [['예', 1], ['아니오', 0]]), ch('milk', '우유·유제품을 매일 먹습니까?', [['예', 1], ['아니오', 0]]), ch('sweet', '단 음료(탄산, 가당 커피 등)를 하루 1잔 넘게 마십니까?', [['아니오', 1], ['예', 0]]), ch('salt', '국물을 다 마시거나 짜게 먹는 편입니까?', [['아니오', 1], ['예', 0]])],
    score(a) {
      const good = ['bf', 'veg', 'fruit', 'prot', 'milk', 'sweet', 'salt'].reduce((s, k) => s + (a[k] || 0), 0);
      return { metrics: { good }, flags: [F('nutrition', good >= 5 ? 'ok' : good >= 3 ? 'warn' : 'risk', `바람직한 식습관 ${good}/7`)], summary: `식습관 ${good}/7` };
    }
  },

  bone: {
    items: () => [num('w', '체중', 'kg', 25, 200, 0.1), ch('fx', '50세 이후 가벼운 충격에 뼈가 부러진 적이 있습니까?', [['아니오', 0], ['예', 1]]), ch('parent', '부모가 고관절 골절을 겪었습니까?', [['아니오', 0], ['예', 1], ['모름', 0]]), ch('steroid', '스테로이드를 3개월 넘게 복용하고 있습니까?', [['아니오', 0], ['예', 1]]), ch('bmd', '골밀도 검사를 받은 시기', [['2년 이내', 2], ['2년보다 전', 1], ['받은 적 없음', 0]])],
    intro: 'OSTA 지수 = (체중 kg − 나이) × 0.2. 아시아 폐경 후 여성에서 개발된 도구라 남성은 참고값으로만 봅니다.',
    score(a, ctx) {
      const osta = round((a.w - ctx.age) * 0.2, 1), flags = [];
      const lv = osta < -4 ? 'risk' : osta <= -1 ? 'warn' : 'ok';
      flags.push(F('nutrition', ctx.sex === 'F' ? lv : 'note', `OSTA ${osta} (${osta < -4 ? '고위험' : osta <= -1 ? '중간 위험' : '저위험'})${ctx.sex === 'F' ? '' : ', 남성 참고값'}`));
      if (a.fx) flags.push(F('nutrition', 'risk', '취약 골절 이력'));
      if ((lv !== 'ok' || a.fx || a.steroid) && a.bmd < 2) flags.push(F('nutrition', 'warn', '골밀도 검사 의뢰 권장'));
      return { metrics: { osta, fracture: a.fx }, flags, summary: `OSTA ${osta}` };
    }
  },

  imaging: {
    items: ctx => [ch('nhc', '최근 2년 안에 국가건강검진을 받았습니까?', [['예', 1], ['아니오', 0]]), num('xr', '최근 1년 일반 X선 촬영 횟수', '회', 0, 50, 1, null, true), num('ct', '최근 1년 CT 촬영 횟수', '회', 0, 30, 1, null, true), ch('preg', '임신 가능성이 있습니까?', [['아니오', 0], ['예', 1], ['해당 없음', 0]])].concat(ctx.group === 'older' || ctx.group === 'adult' ? [ch('bmd', '골밀도 검사를 받은 적이 있습니까?', [['예', 1], ['아니오', 0]])] : []),
    score(a, ctx) {
      const flags = [];
      if (!a.nhc && ctx.group !== 'child') flags.push(F('safety', 'warn', '국가건강검진 미수검, 수검 안내'));
      if ((a.ct || 0) >= 3) flags.push(F('safety', 'note', `최근 1년 CT ${a.ct}회, 촬영 이력 공유 안내`));
      if (a.preg) flags.push(F('safety', 'note', '임신 가능성: 영상검사 전 의료진에게 알리도록 안내'));
      if (ctx.group === 'older' && ctx.sex === 'F' && a.bmd === 0) flags.push(F('nutrition', 'warn', '골밀도 검사 이력 없음, 검사 안내(국가검진 54·66세 여성 대상)'));
      if (!flags.length) flags.push(F('safety', 'ok', '검진·영상검사 이력 특이사항 없음'));
      return { metrics: { ct: a.ct ?? 0, xr: a.xr ?? 0 }, flags, summary: `검진 ${a.nhc ? '수검' : '미수검'}, CT ${a.ct ?? 0}회` };
    }
  }
};

export function runForm(id, root, ctx) {
  const def = FORMS[id];
  const items = typeof def.items === 'function' ? def.items(ctx) : def.items;
  const ans = {};
  const visible = it => !def.show?.[it.id] || def.show[it.id](ans);
  const optional = it => it.optional || def.optional?.includes(it.id);

  const renderItem = it => {
    const hint = it.hint ? `<div class="qh">${esc(it.hint)}</div>` : '';
    let body = '';
    if (it.type === 'yesno') body = `<div class="opts">${[['예', 1], ['아니오', 0]].map(([l, v]) => `<button class="opt" data-q="${it.id}" data-v="${v}">${l}</button>`).join('')}</div>`;
    else if (it.type === 'choice') body = `<div class="opts">${it.options.map(([l, v]) => `<button class="opt" data-q="${it.id}" data-v='${JSON.stringify(v)}'>${esc(l)}</button>`).join('')}</div>`;
    else if (it.type === 'multi') body = `<div class="opts">${it.options.map(l => `<button class="opt" data-m="${it.id}" data-v="${esc(l)}">${esc(l)}</button>`).join('')}</div>`;
    else if (it.type === 'number') body = `<div class="row"><input class="input" style="flex:1" type="number" inputmode="decimal" step="${it.step}" min="${it.min}" max="${it.max}" data-n="${it.id}" placeholder="${it.min}~${it.max}"><span class="muted" style="min-width:48px">${esc(it.unit || '')}</span></div>`;
    return `<div class="q" data-item="${it.id}"><div class="ql">${esc(it.label)}${optional(it) ? ' <span class="muted">(선택)</span>' : ''}</div>${hint}${body}</div>`;
  };

  root.innerHTML = `${def.intro ? `<div class="infobox">${esc(def.intro)}</div>` : ''}<div class="card" id="fq">${items.map(renderItem).join('')}</div><div id="ferr"></div><button class="btn primary block" id="fsave">결과 저장</button>`;

  const refresh = () => items.forEach(it => { const el = root.querySelector(`[data-item="${it.id}"]`); el.classList.toggle('hide', !visible(it)); });
  root.querySelectorAll('[data-q]').forEach(b => b.addEventListener('click', () => {
    const q = b.dataset.q;
    ans[q] = JSON.parse(b.dataset.v);
    root.querySelectorAll(`[data-q="${q}"]`).forEach(x => x.classList.toggle('on', x === b));
    refresh();
  }));
  root.querySelectorAll('[data-m]').forEach(b => b.addEventListener('click', () => {
    const q = b.dataset.m;
    b.classList.toggle('on');
    ans[q] = [...root.querySelectorAll(`[data-m="${q}"].on`)].map(x => x.dataset.v);
  }));
  root.querySelectorAll('[data-n]').forEach(inp => inp.addEventListener('input', () => {
    const v = inp.value === '' ? null : Number(inp.value);
    ans[inp.dataset.n] = v;
    refresh();
  }));
  refresh();

  root.querySelector('#fsave').addEventListener('click', () => {
    const missing = [], bad = [];
    for (const it of items) {
      if (!visible(it)) { if (it.type !== 'multi') delete ans[it.id]; continue; }
      const v = ans[it.id];
      if (it.type === 'number' && v != null && (v < it.min || v > it.max)) bad.push(it.label);
      if ((v == null || (Array.isArray(v) && !v.length)) && !optional(it) && it.type !== 'multi') missing.push(it.label);
    }
    const err = root.querySelector('#ferr');
    if (missing.length || bad.length) {
      err.innerHTML = `<div class="riskbox">${missing.length ? `응답하지 않은 문항이 ${missing.length}개 있습니다: ${esc(missing.slice(0, 3).join(' / '))}${missing.length > 3 ? ' 외' : ''}` : ''}${bad.length ? `<br>범위를 벗어난 값: ${esc(bad.join(', '))}` : ''}</div>`;
      return;
    }
    err.innerHTML = '';
    const r = def.score(ans, ctx);
    ctx.save({ ...r, answers: ans });
  });
}
