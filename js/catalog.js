export const DEPTS = {
  pt: '물리치료학과', sep: '시니어운동처방학과', nur: '간호학과', clin: '임상병리학과', emt: '응급구조학과',
  dh: '치위생학과', dt: '치기공학과', opt: '안경광학과', nutr: '식품영양학과', rad: '방사선학과'
};

export const DOMAINS = {
  mobility: { name: '이동·균형', icf: 'd4 이동, b235 전정기능' },
  strength: { name: '근력·체력', icf: 'b730 근력, b455 운동내성' },
  pain: { name: '통증·관절', icf: 'b280 통증, b710 관절가동성' },
  cardio: { name: '심혈관·활력징후', icf: 'b410 심장기능, b420 혈압' },
  metabolic: { name: '대사', icf: 'b540 대사기능' },
  sensory: { name: '감각(시각·청각)', icf: 'b210 시각, b230 청각' },
  oral: { name: '구강', icf: 'b510 섭취기능, s320 구강구조' },
  nutrition: { name: '영양·골건강', icf: 'b530 체중유지, s750 하지구조' },
  cognition: { name: '인지', icf: 'b144 기억, b164 고위인지' },
  mood: { name: '정서', icf: 'b152 정서기능' },
  activity: { name: '신체활동·생활습관', icf: 'd570 건강관리' },
  safety: { name: '안전·응급대비', icf: 'e155 주거환경, d570' },
  function: { name: '일상생활 기능', icf: 'd5 자기관리, d6 가정생활' },
  development: { name: '성장·발달', icf: 'ICF-CY d1 학습, d3 의사소통, d4 이동' }
};

const P = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
export const DOMAIN_STYLE = {
  intake: { c: 'linear-gradient(180deg,#5ac8fa,#0071e3)', i: P('<rect x="6" y="4" width="12" height="17" rx="2"/><path d="M9 4.5V3h6v1.5M9 10h6M9 14h6M9 18h3"/>') },
  mobility: { c: 'linear-gradient(180deg,#ffb340,#ff7a00)', i: P('<circle cx="13" cy="4.5" r="2"/><path d="M10 21l2.5-6 3 3V22M12.5 15l-1.5-4.5 4-2.5 2.5 3.5H20M11 10.5L7 12v3"/>') },
  strength: { c: 'linear-gradient(180deg,#ff6482,#ff2d55)', i: P('<path d="M6.5 7v10M17.5 7v10M3.5 9.5v5M20.5 9.5v5M6.5 12h11"/>') },
  pain: { c: 'linear-gradient(180deg,#da8fff,#af52de)', i: P('<path d="M13 2L5 13.5h6L10 22l8-11.5h-6z"/>') },
  cardio: { c: 'linear-gradient(180deg,#ff6961,#ff3b30)', i: P('<path d="M12 20s-7.5-4.6-9.2-9.4A4.9 4.9 0 0 1 12 6.5a4.9 4.9 0 0 1 9.2 4.1C19.5 15.4 12 20 12 20z"/><path d="M3.5 12h4l1.5-2.5 2.5 5 2-3.5h7"/>') },
  metabolic: { c: 'linear-gradient(180deg,#ffd426,#ff9f0a)', i: P('<path d="M12 3s6 6.8 6 11a6 6 0 0 1-12 0c0-4.2 6-11 6-11z"/>') },
  sensory: { c: 'linear-gradient(180deg,#64d2ff,#0a84ff)', i: P('<path d="M2 12s3.6-6.5 10-6.5S22 12 22 12s-3.6 6.5-10 6.5S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>') },
  oral: { c: 'linear-gradient(180deg,#70d7ff,#30b0c7)', i: P('<path d="M7.5 3.5C5 3.5 4 5.5 4 7.5c0 3 1.2 5 2 8 .8 3 1.2 5.5 2.8 5.5 1.7 0 1.7-4.5 3.2-4.5s1.5 4.5 3.2 4.5c1.6 0 2-2.5 2.8-5.5.8-3 2-5 2-8 0-2-1-4-3.5-4-2 0-2.6 1-4.5 1s-2.5-1-4.5-1z"/>') },
  nutrition: { c: 'linear-gradient(180deg,#66e28a,#34c759)', i: P('<path d="M5 19.5C5 10.5 10.5 5 20 4.5c-.5 9.5-6 15-15 15z"/><path d="M5 19.5l7.5-7.5"/>') },
  cognition: { c: 'linear-gradient(180deg,#7d7aff,#5856d6)', i: P('<path d="M9 18h6M10 21.5h4M12 2.5a6.5 6.5 0 0 0-4 11.6c.8.6 1 1.4 1 2.4h6c0-1 .2-1.8 1-2.4a6.5 6.5 0 0 0-4-11.6z"/>') },
  mood: { c: 'linear-gradient(180deg,#e4a2ff,#bf5af2)', i: P('<circle cx="12" cy="12" r="9"/><path d="M8 14.5s1.5 2 4 2 4-2 4-2M9 9.5h.01M15 9.5h.01"/>') },
  activity: { c: 'linear-gradient(180deg,#ff9f45,#ff5e3a)', i: P('<path d="M12 2.5c.8 3.8 5 5.8 5 10.5a5 5 0 0 1-10 0c0-2.6 1.6-3.8 2-6.5 1 .8 1.8 2 2.3 3.5.6-2.3.9-4.8.7-7.5z"/>') },
  function: { c: 'linear-gradient(180deg,#5ee0d6,#00a7a0)', i: P('<path d="M3 11.5L12 4l9 7.5"/><path d="M5.5 9.5V20h13V9.5"/><path d="M10 20v-5h4v5"/>') },
  development: { c: 'linear-gradient(180deg,#ffd60a,#ffb800)', i: P('<circle cx="12" cy="6" r="2.6"/><path d="M12 9v6M8 11.5h8M9.5 21l2.5-6 2.5 6"/><path d="M4 21h16"/>') },
  exercise: { c: 'linear-gradient(180deg,#5ac8fa,#34c759)', i: P('<circle cx="15" cy="4.5" r="2"/><path d="M5 21l4-6 3 2 1-5 4 3h3M9 9l3-2 2 2"/>') },
  safety: { c: 'linear-gradient(180deg,#a2a2a8,#636366)', i: P('<path d="M12 2.5l8 3v6c0 5-3.5 8.8-8 10.5-4.5-1.7-8-5.5-8-10.5v-6z"/><path d="M8.5 12l2.5 2.5 4.5-5"/>') }
};
export const domIcon = (d, size = '') => { const s = DOMAIN_STYLE[d] || DOMAIN_STYLE.intake; return `<span class="ico ${size}" style="background:${s.c}">${s.i}</span>`; };

export const AGES = ['child', 'teen', 'adult', 'older'];
const ALL = AGES, NOCHILD = ['teen', 'adult', 'older'], ADULTUP = ['adult', 'older'];

export const MODULES = [
  { id: 'intake', title: '통합 문진', desc: '연령대별 공통 질문으로 필요한 평가를 추천합니다', dept: ['nur', 'pt'], domains: [], ages: ALL, kind: 'form', min: 3, sensor: '문진' },

  { id: 'balance', title: '균형 검사', desc: '휴대폰을 가슴에 대고 서서 흔들림을 측정합니다', dept: ['pt', 'sep'], domains: ['mobility'], ages: ALL, kind: 'sensor', min: 5, sensor: '동작 센서', key: { m: 'tandemHold', label: '탠덤 유지시간', unit: '초', better: 'higher' } },
  { id: 'sts', title: '의자 일어서기', desc: '5회 일어서기 시간 또는 30초 일어서기 횟수', dept: ['sep', 'pt'], domains: ['strength', 'mobility'], ages: NOCHILD, kind: 'sensor', min: 3, sensor: '동작 센서', key: { m: 'value', label: '결과', unit: '', better: 'auto' } },
  { id: 'tug', title: '일어나 걸어가기(TUG)', desc: '3m 왕복 시간과 회전 구간을 측정합니다', dept: ['pt', 'sep'], domains: ['mobility'], ages: ADULTUP, kind: 'sensor', min: 3, sensor: '동작 센서', key: { m: 'time', label: 'TUG', unit: '초', better: 'lower' } },
  { id: 'gait', title: '보행속도', desc: '카메라로 4m 구간 통과 시간을 잽니다', dept: ['pt', 'sep'], domains: ['mobility'], ages: NOCHILD, kind: 'sensor', min: 3, sensor: '카메라', key: { m: 'speed', label: '보행속도', unit: 'm/s', better: 'higher' } },
  { id: 'grip', title: '악력', desc: '악력계 측정값을 기록합니다', dept: ['sep', 'pt'], domains: ['strength'], ages: NOCHILD, kind: 'form', min: 3, sensor: '입력', key: { m: 'max', label: '최대 악력', unit: 'kg', better: 'higher' } },
  { id: 'rom', title: '관절가동범위', desc: '휴대폰을 경사계로 써서 관절 각도를 잽니다', dept: ['pt'], domains: ['pain'], ages: NOCHILD, kind: 'sensor', min: 3, sensor: '동작 센서' },
  { id: 'pain', title: '통증 평가', desc: '통증 강도, 부위, 기간과 생활 지장', dept: ['pt', 'nur'], domains: ['pain'], ages: ALL, kind: 'form', min: 2, sensor: '문진', key: { m: 'nrs', label: '통증 NRS', unit: '점', better: 'lower' } },
  { id: 'sarcf', title: '근감소 선별(SARC-F)', desc: '들기, 걷기, 일어서기, 계단, 낙상 5문항', dept: ['sep', 'pt'], domains: ['strength'], ages: ADULTUP, kind: 'form', min: 2, sensor: '문진', key: { m: 'score', label: 'SARC-F', unit: '점', better: 'lower' } },
  { id: 'posture', title: '자세 정렬', desc: '카메라로 어깨·골반 기울기와 머리 전방 정도를 봅니다', dept: ['rad', 'pt'], domains: ['pain'], ages: ALL, kind: 'sensor', min: 3, sensor: '카메라', key: { m: 'headForward', label: '머리 전방 각도', unit: '°', better: 'lower' } },
  { id: 'frail', title: '노쇠 선별(FRAIL)', desc: '피로, 계단, 보행, 질병 수, 체중 감소 5문항', dept: ['sep', 'nur'], domains: ['strength', 'mobility'], ages: ADULTUP, kind: 'form', min: 2, sensor: '문진', key: { m: 'score', label: 'FRAIL 점수', unit: '점', better: 'lower' } },
  { id: 'activity', title: '신체활동', desc: '주간 중강도 이상 활동과 앉아 있는 시간', dept: ['sep'], domains: ['activity'], ages: ALL, kind: 'form', min: 2, sensor: '문진', key: { m: 'mvpa', label: '주간 활동', unit: '분', better: 'higher' } },

  { id: 'exrx', title: '맞춤 운동처방', desc: '기능 수준을 나누고 운동 프로그램과 음성 안내 세션을 제공합니다', dept: ['sep', 'pt'], domains: ['activity'], ages: ALL, kind: 'sensor', min: 5, sensor: '처방·세션', icon: 'exercise' },
  { id: 'adl', title: '일상생활 기능(ADL)', desc: '목욕, 옷 입기, 화장실, 이동, 배변, 식사 6항목', dept: ['nur', 'pt'], domains: ['function'], ages: ADULTUP, kind: 'form', min: 2, sensor: '문진', key: { m: 'score', label: 'ADL 자립', unit: '/6', better: 'higher' } },
  { id: 'iadl', title: '도구적 일상생활(IADL)', desc: '전화, 장보기, 식사 준비, 집안일, 교통, 약, 돈 관리', dept: ['nur', 'sep'], domains: ['function'], ages: ADULTUP, kind: 'form', min: 3, sensor: '문진', key: { m: 'score', label: 'IADL 자립', unit: '/8', better: 'higher' } },
  { id: 'dev', title: '영유아 발달 이정표', desc: '월령별 대근육·소근육·언어·사회성 이정표 확인', dept: ['nur'], domains: ['development'], ages: ['child'], kind: 'form', min: 3, sensor: '보호자 문진' },
  { id: 'sleep', title: '수면', desc: '수면 시간, 잠들기, 깨는 횟수, 낮 졸림, 코골이', dept: ['nur'], domains: ['activity'], ages: ALL, kind: 'form', min: 2, sensor: '문진' },
  { id: 'audit', title: '음주(AUDIT-C)', desc: '음주 빈도, 양, 폭음 빈도 3문항', dept: ['nur'], domains: ['activity'], ages: ADULTUP, kind: 'form', min: 1, sensor: '문진', key: { m: 'score', label: 'AUDIT-C', unit: '점', better: 'lower' } },
  { id: 'smoke', title: '흡연', desc: '흡연 상태, 하루 개비 수, 첫 흡연 시간', dept: ['nur', 'dh'], domains: ['activity'], ages: NOCHILD, kind: 'form', min: 1, sensor: '문진' },
  { id: 'gad7', title: '불안 선별(GAD-7)', desc: '최근 2주 불안 증상 7문항', dept: ['nur'], domains: ['mood'], ages: NOCHILD, kind: 'form', min: 2, sensor: '문진', key: { m: 'total', label: 'GAD-7', unit: '점', better: 'lower' } },
  { id: 'lonely', title: '외로움·사회관계', desc: '외로움 3문항과 사회적 접촉 빈도', dept: ['nur'], domains: ['mood'], ages: NOCHILD, kind: 'form', min: 2, sensor: '문진', key: { m: 'score', label: '외로움', unit: '점', better: 'lower' } },
  { id: 'scoliosis', title: '척추측만 선별', desc: '앞으로 숙인 등에 휴대폰을 올려 몸통 회전각을 잽니다', dept: ['pt', 'rad'], domains: ['pain'], ages: ['child', 'teen', 'adult'], kind: 'sensor', min: 3, sensor: '동작 센서', key: { m: 'max', label: '몸통 회전각', unit: '°', better: 'lower' } },
  { id: 'painmap', title: '통증 부위 지도', desc: '몸 그림에서 아픈 부위와 강도를 표시합니다', dept: ['pt'], domains: ['pain'], ages: ALL, kind: 'sensor', min: 2, sensor: '터치' },
  { id: 'imugait', title: '센서 보행 분석', desc: '주머니 속 휴대폰으로 분속수·변동성·좌우 대칭을 봅니다', dept: ['pt', 'sep'], domains: ['mobility'], ages: NOCHILD, kind: 'sensor', min: 3, sensor: '동작 센서', key: { m: 'cadence', label: '분속수', unit: '보/분', better: 'higher' } },
  { id: 'sft', title: '노인체력검사(SFT)', desc: '팔 굽히기, 2분 제자리 걷기, 유연성 2종, 2.44m 왕복', dept: ['sep'], domains: ['strength'], ages: ADULTUP, kind: 'form', min: 10, sensor: '입력' },
  { id: 'walk6', title: '6분 걷기', desc: '음성 안내와 걸음 수로 6분 걷기 거리를 잽니다', dept: ['sep', 'pt'], domains: ['strength'], ages: ADULTUP, kind: 'sensor', min: 8, sensor: '동작 센서', key: { m: 'dist', label: '6분 걷기', unit: 'm', better: 'higher' } },
  { id: 'resp', title: '호흡수', desc: '배 위에 휴대폰을 올려 60초 호흡수를 잽니다', dept: ['nur'], domains: ['cardio'], ages: ALL, kind: 'sensor', min: 2, sensor: '동작 센서', key: { m: 'rr', label: '호흡수', unit: '회/분', better: 'none' } },
  { id: 'skinphoto', title: '부종·피부 상처 기록', desc: '사진과 함요부종 등급, 감염 징후를 기록합니다', dept: ['nur'], domains: ['safety'], ages: ALL, kind: 'sensor', min: 3, sensor: '카메라' },
  { id: 'medplan', title: '복약 시간표 만들기', desc: '먹는 약을 넣으면 시간표를 만들어 인쇄합니다', dept: ['nur'], domains: ['safety'], ages: ADULTUP, kind: 'sensor', min: 5, sensor: '입력' },
  { id: 'devphoto', title: '측정기기 결과 사진 기록', desc: '혈압계·혈당계 화면을 찍어 원본으로 남깁니다', dept: ['clin', 'nur'], domains: ['metabolic'], ages: ALL, kind: 'sensor', min: 2, sensor: '카메라' },
  { id: 'emquiz', title: '응급대처 퀴즈', desc: '심정지, 뇌졸중, 기도 막힘, 화상, 저혈당 10문항', dept: ['emt'], domains: ['safety'], ages: NOCHILD, kind: 'sensor', min: 4, sensor: '터치', key: { m: 'score', label: '응급 퀴즈', unit: '/10', better: 'higher' } },
  { id: 'ecard', title: '응급 정보 카드', desc: '병력·약·보호자 연락처 카드를 만들어 인쇄합니다', dept: ['emt'], domains: ['safety'], ages: ALL, kind: 'sensor', min: 4, sensor: '입력' },
  { id: 'plaque', title: '치태지수(PCR)', desc: "착색제로 O'Leary 치태지수를 계산합니다", dept: ['dh'], domains: ['oral'], ages: ALL, kind: 'form', min: 5, sensor: '입력', key: { m: 'pcr', label: '치태지수', unit: '%', better: 'lower' } },
  { id: 'odk', title: '혀·입술 운동(파타카)', desc: '마이크로 5초간 반복 횟수를 셉니다(녹음 없음)', dept: ['dh'], domains: ['oral'], ages: ADULTUP, kind: 'sensor', min: 3, sensor: '마이크', key: { m: 'pa', label: '/파/ 횟수', unit: '회/초', better: 'higher' } },
  { id: 'contrast', title: '대비감도', desc: '점점 흐려지는 E로 저대비 시력을 봅니다', dept: ['opt'], domains: ['sensory'], ages: NOCHILD, kind: 'sensor', min: 3, sensor: '화면' },
  { id: 'colorarr', title: '색 배열 검사', desc: '비슷한 색을 차례로 이어 색각 이상을 선별합니다', dept: ['opt'], domains: ['sensory'], ages: ['child', 'teen', 'adult'], kind: 'sensor', min: 3, sensor: '화면' },
  { id: 'visfield', title: '대면 시야검사', desc: '사분면별 손가락 세기로 시야 결손을 선별합니다', dept: ['opt'], domains: ['sensory'], ages: NOCHILD, kind: 'form', min: 4, sensor: '검사자' },
  { id: 'nearpoint', title: '조절력·폭주근점', desc: '근점 거리로 조절력과 폭주 기능을 봅니다', dept: ['opt'], domains: ['sensory'], ages: NOCHILD, kind: 'form', min: 3, sensor: '줄자' },
  { id: 'growth', title: '성장도표(WHO)', desc: '5세 미만 키·체중·BMI·머리둘레 백분위', dept: ['nutr', 'nur'], domains: ['development'], ages: ['child'], kind: 'sensor', min: 3, sensor: '입력' },
  { id: 'mealrec', title: '식사 사진 기록', desc: '끼니 사진과 식품군 횟수로 식사 다양성을 봅니다', dept: ['nutr'], domains: ['nutrition'], ages: ALL, kind: 'sensor', min: 4, sensor: '카메라', key: { m: 'dds', label: '식사 다양성', unit: '/5', better: 'higher' } },
  { id: 'bmd', title: '골밀도 결과 해석', desc: 'DXA T·Z점수를 WHO 기준으로 해석합니다', dept: ['rad'], domains: ['nutrition'], ages: ADULTUP, kind: 'form', min: 2, sensor: '입력', key: { m: 't', label: 'T-점수', unit: '', better: 'higher' } },
  { id: 'dose', title: '영상검사 피폭 기록', desc: '최근 1년 촬영 횟수로 추정 선량을 설명합니다', dept: ['rad'], domains: ['safety'], ages: ALL, kind: 'form', min: 2, sensor: '입력' },
  { id: 'rppg', title: '얼굴 카메라 맥박', desc: '전면 카메라로 맥박과 심박변이도를 추정합니다', dept: ['nur'], domains: ['cardio'], ages: NOCHILD, kind: 'sensor', min: 1, sensor: '카메라', key: { m: 'hr', label: '맥박', unit: 'bpm', better: 'none' } },
  { id: 'finger', title: '손가락 카메라 맥박', desc: '후면 카메라와 플래시에 손가락을 대고 측정합니다', dept: ['nur'], domains: ['cardio'], ages: NOCHILD, kind: 'sensor', min: 1, sensor: '카메라', key: { m: 'hr', label: '맥박', unit: 'bpm', better: 'none' } },
  { id: 'vitals', title: '활력징후', desc: '혈압, 맥박, 체온, 산소포화도 측정값 기록', dept: ['nur'], domains: ['cardio'], ages: ALL, kind: 'form', min: 3, sensor: '입력', key: { m: 'sbp', label: '수축기혈압', unit: 'mmHg', better: 'lower' } },
  { id: 'poct', title: '현장검사(혈당·콜레스테롤)', desc: '현장검사 기기 결과를 기록하고 판정합니다', dept: ['clin'], domains: ['metabolic'], ages: NOCHILD, kind: 'form', min: 3, sensor: '입력', key: { m: 'glucose', label: '혈당', unit: 'mg/dL', better: 'lower' } },
  { id: 'urinestrip', title: '소변 시험지 기록', desc: '시험지 사진과 판독값을 기록합니다', dept: ['clin'], domains: ['metabolic'], ages: ALL, kind: 'sensor', min: 3, sensor: '카메라' },
  { id: 'meds', title: '복용약 점검', desc: '정기 복용약 수와 복약 어려움', dept: ['nur'], domains: ['safety'], ages: ADULTUP, kind: 'form', min: 2, sensor: '문진' },
  { id: 'phq9', title: '우울 선별(PHQ-9)', desc: '최근 2주 기분 상태 9문항', dept: ['nur'], domains: ['mood'], ages: NOCHILD, kind: 'form', min: 3, sensor: '문진', key: { m: 'total', label: 'PHQ-9', unit: '점', better: 'lower' } },
  { id: 'fall', title: '낙상 이력', desc: '최근 1년 낙상과 낙상 두려움', dept: ['emt', 'pt'], domains: ['safety', 'mobility'], ages: ADULTUP, kind: 'form', min: 1, sensor: '문진' },
  { id: 'home', title: '가정 안전 점검', desc: '낙상·화재·응급 대비 환경 체크리스트', dept: ['emt'], domains: ['safety'], ages: ALL, kind: 'form', min: 3, sensor: '체크리스트' },
  { id: 'cpr', title: 'CPR 교육 피드백', desc: '마네킹 가슴압박 속도와 깊이를 측정합니다', dept: ['emt'], domains: ['safety'], ages: NOCHILD, kind: 'sensor', min: 3, sensor: '동작 센서', key: { m: 'rate', label: '압박 속도', unit: '회/분', better: 'none' } },

  { id: 'oralcheck', title: '구강기능 자가점검', desc: '씹기, 사레, 입마름, 잔존 치아 수', dept: ['dh'], domains: ['oral'], ages: NOCHILD, kind: 'form', min: 2, sensor: '문진' },
  { id: 'oralhyg', title: '구강위생 습관', desc: '칫솔질, 치간관리, 치과 검진', dept: ['dh'], domains: ['oral'], ages: ALL, kind: 'form', min: 2, sensor: '문진' },
  { id: 'oralphoto', title: '구강 사진 촬영', desc: '5방향 구강 사진과 판독 체크리스트', dept: ['dh'], domains: ['oral'], ages: ALL, kind: 'sensor', min: 5, sensor: '카메라' },
  { id: 'denture', title: '의치 점검', desc: '의치 적합, 통증, 파손, 세척 관리', dept: ['dt'], domains: ['oral'], ages: ADULTUP, kind: 'form', min: 2, sensor: '체크리스트' },
  { id: 'occlusion', title: '교합·보철 사진 점검', desc: '교합과 의치·보철물 상태를 사진으로 점검합니다', dept: ['dt'], domains: ['oral'], ages: ADULTUP, kind: 'sensor', min: 4, sensor: '카메라' },
  { id: 'vision', title: '원거리 시력', desc: '화면 보정 후 Tumbling E로 시력을 잽니다', dept: ['opt'], domains: ['sensory'], ages: ALL, kind: 'sensor', min: 5, sensor: '화면', key: { m: 'best', label: '좋은 눈 logMAR', unit: '', better: 'lower' } },
  { id: 'near', title: '근거리 시력', desc: '40cm 거리 근거리 시력과 노안 선별', dept: ['opt'], domains: ['sensory'], ages: NOCHILD, kind: 'sensor', min: 3, sensor: '화면', key: { m: 'best', label: '근거리 logMAR', unit: '', better: 'lower' } },
  { id: 'amsler', title: '암슬러 격자', desc: '황반 이상 선별을 위한 격자 검사', dept: ['opt'], domains: ['sensory'], ages: ADULTUP, kind: 'sensor', min: 2, sensor: '화면' },
  { id: 'hearing', title: '청력 선별(숫자 듣기)', desc: '이어폰으로 소음 속 숫자를 듣고 입력합니다', dept: ['nur'], domains: ['sensory'], ages: NOCHILD, kind: 'sensor', min: 4, sensor: '이어폰', key: { m: 'srt', label: '상대 SRT', unit: 'dB', better: 'lower' } },

  { id: 'anthro', title: '신체계측', desc: '키, 체중, 허리둘레, 종아리둘레', dept: ['nutr', 'nur'], domains: ['nutrition', 'metabolic'], ages: ALL, kind: 'form', min: 3, sensor: '입력', key: { m: 'bmi', label: 'BMI', unit: 'kg/m²', better: 'none' } },
  { id: 'nutrition', title: '영양 선별', desc: '식사량, 체중 변화, 거동, 스트레스, 체질량', dept: ['nutr'], domains: ['nutrition'], ages: ADULTUP, kind: 'form', min: 3, sensor: '문진', key: { m: 'score', label: '영양 선별 점수', unit: '점', better: 'higher' } },
  { id: 'diet', title: '식습관', desc: '아침 식사, 채소·과일, 단백질, 당음료', dept: ['nutr'], domains: ['nutrition'], ages: ALL, kind: 'form', min: 2, sensor: '문진' },
  { id: 'bone', title: '골다공증 위험(OSTA)', desc: '나이와 체중으로 골다공증 위험을 계산합니다', dept: ['rad', 'nutr'], domains: ['nutrition'], ages: ADULTUP, kind: 'form', min: 2, sensor: '입력' },
  { id: 'imaging', title: '검진·영상검사 이력', desc: '국가검진, 골밀도, 영상검사 노출 이력', dept: ['rad'], domains: ['safety', 'nutrition'], ages: ALL, kind: 'form', min: 2, sensor: '문진' },

  { id: 'minicog', title: '인지 선별(Mini-Cog)', desc: '단어 기억과 시계 그리기', dept: ['nur'], domains: ['cognition'], ages: ADULTUP, kind: 'sensor', min: 4, sensor: '터치', key: { m: 'total', label: 'Mini-Cog', unit: '점', better: 'higher' } },
  { id: 'tmt', title: '선 잇기(TMT-A)', desc: '1부터 25까지 순서대로 누릅니다', dept: ['nur'], domains: ['cognition'], ages: NOCHILD, kind: 'sensor', min: 2, sensor: '터치', key: { m: 'time', label: 'TMT-A', unit: '초', better: 'lower' } },
  { id: 'reaction', title: '반응속도', desc: '화면 색이 바뀌면 바로 누릅니다', dept: ['nur', 'sep'], domains: ['cognition'], ages: ALL, kind: 'sensor', min: 2, sensor: '터치', key: { m: 'median', label: '반응시간', unit: 'ms', better: 'lower' } }
];

export const MOD = Object.fromEntries(MODULES.map(m => [m.id, m]));

export const PLAN_TEMPLATES = {
  mobility: { dept: 'pt', goal: '낙상 위험을 줄이고 독립 보행을 유지한다', iv: '균형·보행 운동 주 3회(탠덤 서기, 한발서기, 방향 전환 걷기), 보조도구 점검, 낙상 예방 교육', ref: 'TUG 13.5초 이상이거나 최근 낙상 2회 이상이면 재활의학과·정형외과 의뢰 검토', weeks: { warn: 12, risk: 4 } },
  strength: { dept: 'sep', goal: '하지 근력과 기능 체력을 향상한다', iv: '의자 일어서기, 밴드 저항운동 주 2~3회, 단백질 섭취 교육(식품영양 연계)', ref: '악력과 신체수행이 모두 낮으면 근감소증 정밀평가 의뢰 검토', weeks: { warn: 12, risk: 8 } },
  pain: { dept: 'pt', goal: '통증을 관리하고 일상 활동 참여를 늘린다', iv: '통증 교육, 단계적 활동 늘리기, 관절가동·근력 운동', ref: '야간 통증, 원인 모를 체중 감소, 신경학적 증상이 있으면 즉시 의료기관 의뢰', weeks: { warn: 8, risk: 4 } },
  cardio: { dept: 'nur', goal: '혈압과 맥박을 정상 범위로 관리한다', iv: '가정혈압 측정 교육, 염분 줄이기, 복약 순응 점검, 유산소 운동', ref: '혈압 140/90 이상 반복 또는 180/110 이상이면 의료기관 의뢰', weeks: { warn: 8, risk: 2 } },
  metabolic: { dept: 'clin', goal: '혈당·지질을 관리하고 정밀검사 연계 여부를 결정한다', iv: '검사 결과 설명, 식사·운동 교육, 재검 일정', ref: '공복혈당 126 이상 또는 총콜레스테롤 240 이상이면 의료기관 정밀검사 의뢰', weeks: { warn: 12, risk: 4 } },
  sensory: { dept: 'opt', goal: '시각·청각 불편을 확인하고 교정 또는 의뢰한다', iv: '안경 적합성 점검, 조명·글씨 크기 환경 조정, 청력 보호 교육', ref: '시력 0.5(logMAR 0.3) 미만, 암슬러 이상, 청력 선별 실패 시 안과·이비인후과 의뢰', weeks: { warn: 24, risk: 8 } },
  oral: { dept: 'dh', goal: '구강위생과 씹기 기능을 개선한다', iv: '칫솔질·치간관리 교육, 구강체조, 의치 관리 교육(치기공 연계)', ref: '우식·치주질환 의심, 점막 이상, 의치 부적합 시 치과 의뢰', weeks: { warn: 12, risk: 4 } },
  nutrition: { dept: 'nutr', goal: '적정 체중과 영양 상태, 골건강을 유지한다', iv: '식단 상담, 단백질·칼슘·비타민D 섭취 교육, 체중 모니터링', ref: '영양불량 범위이거나 골다공증 고위험이면 의료기관 골밀도 검사·영양 정밀평가 의뢰', weeks: { warn: 12, risk: 4 } },
  cognition: { dept: 'nur', goal: '인지 상태를 확인하고 정밀검사 연계를 결정한다', iv: '인지 자극 활동 안내, 보호자 교육, 치매안심센터 안내', ref: 'Mini-Cog 3점 미만이면 치매안심센터 또는 의료기관 정밀검사 의뢰', weeks: { warn: 24, risk: 4 } },
  mood: { dept: 'nur', goal: '정서 상태를 확인하고 필요한 지원에 연결한다', iv: '정서 지지, 사회 활동 연계, 정신건강복지센터 안내', ref: 'PHQ-9 10점 이상이면 정신건강복지센터 연계, 9번 문항 양성이면 즉시 안전 확인과 자살예방상담전화 109 안내', weeks: { warn: 8, risk: 2 } },
  activity: { dept: 'sep', goal: '권장 신체활동량을 달성한다', iv: '개인 맞춤 운동처방, 걷기 목표 설정, 좌식 시간 줄이기', ref: '운동 중 흉통·호흡곤란이 있으면 운동 전 의료기관 확인', weeks: { warn: 12, risk: 8 } },
  function: { dept: 'nur', goal: '일상생활 자립도를 유지하고 필요한 돌봄을 연결한다', iv: '자립이 어려운 동작별 보조 방법 교육, 보조기구 안내, 기능 운동(시니어운동처방 연계)', ref: 'ADL 의존이 새로 생겼거나 혼자 생활이 어려우면 통합돌봄 창구(읍면동)·장기요양 등급 신청 안내', weeks: { warn: 12, risk: 4 } },
  development: { dept: 'nur', goal: '발달 지연 가능성을 확인하고 정밀 선별에 연결한다', iv: '연령별 발달 놀이 안내, 보호자 상담, 영유아건강검진 일정 확인', ref: '발달 이정표 미달 항목이 있으면 영유아건강검진 발달선별검사(K-DST) 또는 소아청소년과 상담 권장', weeks: { warn: 12, risk: 4 } },
  safety: { dept: 'emt', goal: '가정 내 위험 요인을 줄이고 응급 대응 능력을 높인다', iv: '가정 환경 개선 안내, 비상연락망 정리, 심폐소생술 교육, 복약 정리', ref: '다약제 10종 이상 또는 복약 혼란이 있으면 의료기관·약국 복약 검토 의뢰', weeks: { warn: 12, risk: 4 } }
};

export const ICONS = {
  check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M9 11l3 3 8-8"/><path d="M20 12v6a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h9"/></svg>',
  map: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="5" r="2.2"/><path d="M12 8v7M8 10.5h8M10 21l2-6 2 6"/><circle cx="12" cy="12" r="9.5" stroke-dasharray="2 3"/></svg>',
  plan: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 8h8M8 12h8M8 16h5"/></svg>',
  track: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M3 17l5-5 4 4 8-8"/><path d="M15 8h5v5"/></svg>',
  report: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/></svg>',
  gear: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>'
};
