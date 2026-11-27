import { results } from '../store.js';
import { beep, speak, keepAwake } from '../sensors.js';
import { esc } from '../ui.js';

const LEVELS = [
  { id: 1, name: '침상 제한형', desc: '대부분 누워서 지냄' },
  { id: 2, name: '좌위 제한형', desc: '앉아 있을 수 있으나 서기·걷기 어려움' },
  { id: 3, name: '실내 의존형', desc: '도움이나 보조기구로 실내 이동' },
  { id: 4, name: '실내 자립형', desc: '실내는 혼자 다니나 외출이 적음' },
  { id: 5, name: '실외 활동형', desc: '혼자 외출하고 활동함' }
];

const EX = {
  1: [
    ['발목 펌프', '누워서 발끝을 몸 쪽으로 당겼다가 아래로 밉니다', 20, 2],
    ['허벅지 힘주기', '무릎 뒤에 수건을 받치고 무릎으로 수건을 꾹 누른 채 5초 버팁니다', 10, 5],
    ['다리 옆으로 벌리기', '누운 채 한쪽 다리를 옆으로 미끄러지듯 벌렸다 모읍니다. 양쪽 번갈아', 10, 3],
    ['팔 위로 올리기', '깍지를 끼고 두 팔을 머리 위로 천천히 올렸다 내립니다', 10, 3],
    ['배로 숨쉬기', '코로 4초 들이마셔 배를 부풀리고 입으로 6초 내쉽니다', 5, 10]
  ],
  2: [
    ['앉아서 무릎 펴기', '의자에 등을 대고 앉아 한쪽 무릎을 쭉 펴서 3초 버틴 뒤 내립니다. 양쪽 번갈아', 10, 4],
    ['발뒤꿈치·발끝 들기', '앉은 채 발뒤꿈치를 들었다 내리고, 이어서 발끝을 들었다 내립니다', 15, 2],
    ['앉아서 제자리 걷기', '앉은 채 무릎을 번갈아 들어 올립니다', 20, 1.5],
    ['팔 위로 뻗기', '두 팔을 머리 위로 뻗었다가 어깨 높이로 내립니다', 10, 3],
    ['상체 돌리기', '팔짱을 끼고 몸통을 천천히 좌우로 돌립니다', 8, 3],
    ['앉았다 일어서기 준비', '엉덩이를 의자 앞쪽으로 당겨 앉고, 코가 발끝을 넘도록 몸을 앞으로 숙였다 돌아옵니다', 8, 3]
  ],
  3: [
    ['의자 잡고 일어서기', '튼튼한 의자 등받이나 식탁을 잡고 천천히 일어섰다 앉습니다', 8, 4],
    ['뒤꿈치 들기', '의자를 잡고 발뒤꿈치를 들었다가 천천히 내립니다', 12, 2.5],
    ['옆으로 다리 들기', '의자를 잡고 한쪽 다리를 옆으로 들었다 내립니다. 양쪽 번갈아', 10, 3],
    ['제자리 걷기', '의자를 잡고 무릎을 번갈아 들며 제자리에서 걷습니다', 30, 1],
    ['앉아서 무릎 펴기', '발목에 가벼운 모래주머니를 차고 무릎을 폅니다', 10, 4]
  ],
  4: [
    ['의자 일어서기', '팔을 가슴에 교차하고 의자에서 일어섰다 앉습니다', 10, 3],
    ['벽 팔굽혀펴기', '벽에서 한 걸음 떨어져 손을 짚고 팔을 굽혔다 폅니다', 10, 3],
    ['일렬로 서기', '의자 옆에서 한 발 뒤꿈치를 다른 발 앞꿈치에 붙여 섭니다. 10초 버티기', 3, 10],
    ['한발서기', '의자를 가볍게 잡고 한 발로 10초 섭니다. 양쪽 번갈아', 4, 10],
    ['옆으로 걷기', '식탁을 따라 옆으로 10걸음 갔다 돌아옵니다', 10, 2],
    ['일렬로 걷기', '벽 옆에서 뒤꿈치와 앞꿈치를 붙이며 앞으로 10걸음 걷습니다', 10, 2]
  ],
  5: [
    ['스쿼트', '발을 어깨너비로 벌리고 의자에 앉듯 엉덩이를 뒤로 뺐다 일어섭니다', 12, 3],
    ['계단 오르기', '계단 한 칸을 올라갔다 내려옵니다. 난간을 잡아도 됩니다', 10, 3],
    ['밴드 당기기', '탄성밴드를 두 손으로 잡고 가슴 앞에서 양옆으로 벌립니다', 12, 3],
    ['한발서기 눈 감기', '안전한 곳에서 한 발로 서서 눈을 감고 10초 버팁니다', 4, 10],
    ['8자 걷기', '두 물건 사이를 8자 모양으로 2바퀴 걷습니다', 2, 20],
    ['종아리·허벅지 스트레칭', '벽을 짚고 한쪽 다리를 뒤로 뻗어 20초 늘립니다. 양쪽', 2, 20]
  ]
};

const FITT = {
  1: ['매일 1~2회, 회당 10분', '통증 없이 할 수 있는 범위에서', '관절 움직임 유지와 혈액순환, 욕창·혈전 예방', '자세를 2시간마다 바꾸고, 보호자와 함께 합니다'],
  2: ['매일, 회당 15분', '약간 힘들다(10점 중 3~4점)', '앉은 자세 근력과 일어서기 준비', '어지럼이 있으면 바로 쉽니다'],
  3: ['주 3~5일, 회당 20분', '약간 힘들다(3~4점)', '하지 근력과 지지 서기 균형', '반드시 붙잡을 곳을 두고, 처음에는 보호자가 옆에 섭니다'],
  4: ['근력 주 2~3일, 균형 주 3일, 걷기 매일 10~20분', '조금 힘들다(4~5점)', '독립 보행과 낙상 예방', '균형 운동은 벽이나 의자 옆에서 합니다'],
  5: ['유산소 주 150분(하루 30분×5일), 근력 주 2~3일, 균형 주 3일', '숨이 차지만 대화는 가능(5~6점)', '체력 향상과 만성질환 관리', '운동 전후 5분 준비·정리운동을 합니다']
};

export async function run(root, ctx) {
  const vit = results.latest(ctx.subject.id, 'vitals')?.metrics;
  const sppbHint = results.latest(ctx.subject.id, 'sts')?.metrics;
  let level = null, stopSession = null;
  const cleanup = () => { stopSession && stopSession(); keepAwake(false); try { speechSynthesis.cancel(); } catch (e) {} };

  const young = ctx.group === 'child' || ctx.group === 'teen';
  const screen = () => {
    root.innerHTML = `
    <div class="card"><h3>운동 전 안전 확인</h3>
      ${[['chest', '최근 운동하거나 움직일 때 가슴 통증·압박감이 있었습니까?'], ['dizzy', '최근 어지러워 쓰러질 뻔하거나 의식을 잃은 적이 있습니까?'], ['acute', '최근 1주 안에 열, 급성 통증, 새로 생긴 부종이 있습니까?']].map(([id, q]) => `<div class="q"><div class="ql">${q}</div><div class="opts"><button class="opt" data-s="${id}" data-v="1">예</button><button class="opt" data-s="${id}" data-v="0">아니오</button></div></div>`).join('')}
      ${vit?.sbp ? `<div class="infobox">최근 혈압 ${vit.sbp}/${vit.dbp} mmHg${vit.sbp >= 180 || vit.dbp >= 110 ? ' · 운동 전에 의료진 확인이 필요합니다' : ''}</div>` : ''}
    </div>
    ${young ? '' : `<div class="card"><h3>생활공간 기능 수준</h3><p class="muted">평소 모습에 가장 가까운 단계를 고릅니다.</p><div class="list" style="margin-top:8px">${LEVELS.map(l => `<button class="it opt" data-l="${l.id}" style="width:100%;border-radius:14px;margin-top:6px;padding:12px 14px;display:flex"><div class="grow" style="text-align:left"><div class="ttl">${l.id}단계 · ${l.name}</div><div class="sub">${l.desc}</div></div></button>`).join('')}</div></div>`}
    <div id="err"></div><button class="btn primary block" id="next">${young ? '권고 보기' : '운동처방 만들기'}</button>`;
    const safe = {};
    root.querySelectorAll('[data-s]').forEach(b => b.onclick = () => { safe[b.dataset.s] = Number(b.dataset.v); root.querySelectorAll(`[data-s="${b.dataset.s}"]`).forEach(x => x.classList.toggle('on', x === b)); });
    root.querySelectorAll('[data-l]').forEach(b => b.onclick = () => { level = Number(b.dataset.l); root.querySelectorAll('[data-l]').forEach(x => x.classList.toggle('on', x === b)); });
    root.querySelector('#next').onclick = () => {
      if (['chest', 'dizzy', 'acute'].some(k => safe[k] == null) || (!young && !level)) { root.querySelector('#err').innerHTML = '<div class="riskbox">안전 확인 질문과 기능 수준을 모두 선택해 주세요.</div>'; return; }
      const hold = safe.chest || safe.dizzy || (vit && (vit.sbp >= 180 || vit.dbp >= 110));
      if (hold) {
        root.innerHTML = `<div class="riskbox">운동을 시작하기 전에 의료진 확인이 필요합니다. 가슴 통증, 실신, 조절되지 않는 혈압이 있으면 운동처방을 보류하고 지도교수에게 보고합니다.</div>`;
        ctx.save({ metrics: { hold: 1 }, flags: [{ domain: 'activity', level: 'risk', text: '운동 전 안전 확인 양성: 운동 보류, 의료기관 확인 필요' }], summary: '운동처방 보류(안전 확인 양성)' });
        return;
      }
      young ? youth(safe.acute) : program(safe.acute);
    };
  };

  const youth = acute => {
    const teen = ctx.group === 'teen';
    root.innerHTML = `<div class="card"><h3>${teen ? '청소년' : '아동'} 신체활동 처방</h3>
      <table class="t"><tr><td>유산소</td><td>매일 60분 이상, 숨이 찰 정도(달리기, 줄넘기, 자전거, 공놀이)</td></tr><tr><td>근력·뼈</td><td>주 3일 이상(${teen ? '맨몸 스쿼트, 팔굽혀펴기, 플랭크' : '매달리기, 점프 놀이, 계단 오르기'})</td></tr><tr><td>좌식</td><td>여가 화면 사용 하루 2시간 이내, 30분마다 일어나기</td></tr><tr><td>자세</td><td>공부·스마트폰 사용 시 화면을 눈높이로, 20분마다 목·어깨 스트레칭</td></tr></table>
      ${acute ? '<div class="warnbox">급성 증상이 있으니 좋아진 뒤 시작합니다.</div>' : ''}</div>
      <button class="btn primary block" id="save">처방 저장</button>`;
    root.querySelector('#save').onclick = () => ctx.save({ metrics: { level: 0 }, flags: [{ domain: 'activity', level: 'note', text: `${teen ? '청소년' : '아동'} 신체활동 권고 제공(매일 60분, 근력 주 3일)` }], summary: '아동·청소년 신체활동 처방' });
  };

  const program = acute => {
    const ex = EX[level], f = FITT[level];
    root.innerHTML = `
    <div class="card"><div class="eyebrow" style="margin:0">${level}단계 · ${LEVELS[level - 1].name}</div><h3 style="margin-top:4px">맞춤 운동처방 (FITT)</h3>
      <table class="t"><tr><th>빈도·시간</th><td>${f[0]}</td></tr><tr><th>강도</th><td>${f[1]}</td></tr><tr><th>목표</th><td>${f[2]}</td></tr><tr><th>안전</th><td>${f[3]}</td></tr></table>
      ${acute ? '<div class="warnbox">최근 급성 증상이 있으니 증상이 가라앉을 때까지 강도를 한 단계 낮춥니다.</div>' : ''}
      ${sppbHint?.time >= 15 && level >= 4 ? '<div class="warnbox">5회 일어서기가 15초 이상입니다. 3단계 운동부터 시작하는 것도 고려합니다.</div>' : ''}</div>
    <div class="card"><h3>운동 목록</h3><div class="list">${ex.map(([n, how, reps, sec], i) => `<div class="it"><span class="ico sm" style="background:linear-gradient(180deg,#5ac8fa,#34c759)"><b style="font-size:13px">${i + 1}</b></span><div class="grow"><div class="ttl">${esc(n)}</div><div class="sub">${esc(how)}</div><div class="sub" style="color:var(--blue)">${reps}회 × 2세트</div></div></div>`).join('')}</div></div>
    <button class="btn teal block" id="play">음성 안내로 따라 하기</button>
    <button class="btn primary block" id="save" style="margin-top:10px">처방 저장</button>`;
    root.querySelector('#play').onclick = () => session(ex);
    root.querySelector('#save').onclick = () => ctx.save({ metrics: { level, exercises: ex.length }, flags: [{ domain: 'activity', level: 'note', text: `${level}단계(${LEVELS[level - 1].name}) 운동처방 제공: ${f[0]}` }], summary: `${level}단계 ${LEVELS[level - 1].name} 운동처방` });
  };

  const session = ex => {
    keepAwake(true);
    let i = 0, set = 1, rep = 0, paused = false, timer = null;
    root.innerHTML = `<div class="card center"><div class="eyebrow" id="sx" style="margin:0"></div><h2 id="sn" style="margin-top:6px"></h2><p class="muted" id="sh"></p>
      <div class="bigtime" id="sc" style="margin-top:14px">0</div><div class="muted" id="ss"></div><div class="bar"><i id="sp"></i></div>
      <div class="row" style="margin-top:10px"><button class="btn ghost" id="pause">일시정지</button><button class="btn ghost" id="skip">다음 운동</button></div>
      <button class="btn line block" id="end" style="margin-top:10px">끝내기</button></div>`;
    const show = () => {
      const [n, how, reps] = ex[i];
      root.querySelector('#sx').textContent = `${i + 1} / ${ex.length} · ${set}세트`;
      root.querySelector('#sn').textContent = n; root.querySelector('#sh').textContent = how;
      root.querySelector('#sc').textContent = rep; root.querySelector('#ss').textContent = `목표 ${reps}회`;
      root.querySelector('#sp').style.width = (rep / reps * 100) + '%';
    };
    const tick = () => {
      if (paused) return;
      const [n, , reps, sec] = ex[i];
      rep++; beep(rep === reps ? 1320 : 900, .08);
      if (rep <= 10 || rep === reps) speak(String(rep), 1.1);
      show();
      if (rep >= reps) {
        clearInterval(timer);
        if (set < 2) { set++; rep = 0; speak('잠시 쉬세요. 15초'); setTimeout(() => { speak('다시 시작'); start(); }, 15000); show(); }
        else { i++; set = 1; rep = 0; if (i >= ex.length) return done(); speak('다음 운동, ' + ex[i][0]); setTimeout(start, 4000); show(); }
      }
    };
    const start = () => { clearInterval(timer); timer = setInterval(tick, ex[i][3] * 1000); };
    const done = () => { clearInterval(timer); keepAwake(false); speak('수고하셨습니다. 운동을 마쳤습니다'); beep(1320, .4); program(false); };
    stopSession = () => clearInterval(timer);
    root.querySelector('#pause').onclick = e => { paused = !paused; e.target.textContent = paused ? '계속' : '일시정지'; };
    root.querySelector('#skip').onclick = () => { clearInterval(timer); i++; set = 1; rep = 0; if (i >= ex.length) return done(); speak(ex[i][0]); show(); setTimeout(start, 2500); };
    root.querySelector('#end').onclick = done;
    show(); speak(ex[0][0] + '. 시작합니다'); setTimeout(start, 3000);
  };

  screen();
  return cleanup;
}
