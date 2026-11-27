import { esc } from '../ui.js';

const Q = [
  ['길에서 어른이 쓰러져 불러도 반응이 없습니다. 가장 먼저 할 일은?', ['물을 먹인다', '119에 신고하고 자동심장충격기(AED)를 가져와 달라고 한다', '집에 데려다준다', '30분 기다린다'], 1, '반응이 없으면 바로 119 신고와 AED 요청부터 합니다.'],
  ['성인 가슴압박 속도는?', ['분당 60~80회', '분당 80~100회', '분당 100~120회', '분당 150회 이상'], 2, '분당 100~120회로 누릅니다.'],
  ['성인 가슴압박 깊이는?', ['약 1~2cm', '약 3cm', '약 5cm(6cm를 넘지 않게)', '최대한 깊게'], 2, '약 5cm 깊이로, 6cm를 넘지 않게 누릅니다.'],
  ['가슴압박 위치는?', ['배꼽 위', '가슴뼈 아래쪽 절반(가슴 가운데)', '왼쪽 갈비뼈', '목 아래'], 1, '가슴 가운데, 가슴뼈 아래쪽 절반을 누릅니다.'],
  ['AED 패드 위치로 맞는 것은?', ['배 양쪽', '오른쪽 빗장뼈 아래와 왼쪽 젖꼭지 바깥 옆구리', '등 양쪽', '양쪽 팔'], 1, '오른쪽 빗장뼈 아래, 왼쪽 젖꼭지 바깥 겨드랑이 중간선에 붙입니다.'],
  ['뇌졸중이 의심되는 증상이 아닌 것은?', ['갑자기 한쪽 얼굴이 처짐', '갑자기 한쪽 팔다리에 힘이 빠짐', '갑자기 말이 어눌해짐', '운동한 다음 날 허벅지 근육통'], 3, '운동 후 근육통은 뇌졸중 증상이 아닙니다.'],
  ['뇌졸중이 의심될 때 올바른 행동은?', ['청심환을 먹인다', '하룻밤 자고 지켜본다', '증상 시작 시각을 기억하고 바로 119에 신고한다', '손가락을 따 준다'], 2, '치료 가능한 시간이 정해져 있어 시작 시각을 기억하고 바로 119에 신고합니다.'],
  ['어른이 음식이 목에 걸려 말도 기침도 못합니다. 할 일은?', ['물을 마시게 한다', '등 뒤에서 배꼽 위를 위로 강하게 밀어 올린다(하임리히법)', '눕혀서 재운다', '손가락을 깊이 넣는다'], 1, '복부 밀어내기(하임리히법)를 이물이 나오거나 의식을 잃을 때까지 반복합니다.'],
  ['뜨거운 물에 데었을 때 응급처치는?', ['얼음을 직접 댄다', '된장이나 치약을 바른다', '흐르는 시원한 물로 10~20분 식힌다', '물집을 터뜨린다'], 2, '흐르는 시원한 물로 10~20분 식히고, 물집은 터뜨리지 않습니다.'],
  ['당뇨가 있는 분이 식은땀을 흘리며 떨지만 의식은 있습니다. 할 일은?', ['인슐린을 더 놓는다', '사탕·주스 등 당분을 먹인다', '잠을 재운다', '운동을 시킨다'], 1, '저혈당이 의심되면 의식이 있을 때 당분 15g을 먹이고 15분 뒤 다시 확인합니다.']
];

export function run(root, ctx) {
  let i = 0, score = 0;
  const wrong = [];
  const show = () => {
    if (i >= Q.length) return finish();
    const [q, opts] = Q[i];
    root.innerHTML = `<div class="card"><div class="eyebrow" style="margin:0">${i + 1} / ${Q.length}</div><h3 style="margin-top:6px">${esc(q)}</h3><div style="display:grid;gap:8px;margin-top:12px">${opts.map((o, k) => `<button class="opt" data-k="${k}" style="border-radius:14px;padding:14px">${esc(o)}</button>`).join('')}</div><div id="fb"></div></div>`;
    root.querySelectorAll('[data-k]').forEach(b => b.onclick = () => {
      const k = Number(b.dataset.k), ok = k === Q[i][2];
      if (ok) score++; else wrong.push(i);
      root.querySelectorAll('[data-k]').forEach(x => { x.disabled = true; if (Number(x.dataset.k) === Q[i][2]) x.classList.add('on'); });
      root.querySelector('#fb').innerHTML = `<div class="${ok ? 'infobox' : 'warnbox'}">${ok ? '정답입니다. ' : '다시 확인하세요. '}${esc(Q[i][3])}</div><button class="btn primary block" id="nx">${i + 1 < Q.length ? '다음' : '결과 보기'}</button>`;
      root.querySelector('#nx').onclick = () => { i++; show(); };
    });
  };
  const finish = () => ctx.save({ metrics: { score, total: Q.length }, flags: [{ domain: 'safety', level: score >= 8 ? 'ok' : score >= 6 ? 'warn' : 'risk', text: `응급대처 이해 ${score}/${Q.length}점${score < 8 ? ', 응급처치 교육 권장' : ''}` }], summary: `응급대처 퀴즈 ${score}/${Q.length}`, answers: { wrong } });
  show();
}
