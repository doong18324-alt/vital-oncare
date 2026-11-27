import { photoForm } from './photokit.js';

const YN = [['없음', 0], ['있음', 1]];

export function run(root, ctx) {
  photoForm(root, ctx, {
    intro: '교합 상태와 보철물(의치·브리지·임플란트 상부구조)을 사진으로 기록하고 점검합니다. 의치는 입에서 뺀 상태로 위·아래·옆면을 찍습니다.',
    views: [['bite', '교합 정면'], ['upperD', '위 의치(뺀 상태)'], ['lowerD', '아래 의치(뺀 상태)'], ['side', '보철물 옆면']],
    checkTitle: '보철·교합 점검',
    items: [
      { id: 'pros', label: '보철물 종류', options: [['없음', 0], ['부분 의치', 1], ['전체 의치', 2], ['브리지·임플란트', 3]] },
      { id: 'crack', label: '의치 균열·파절·인공치아 탈락', options: YN },
      { id: 'wear', label: '인공치아 심한 마모', options: YN },
      { id: 'stain', label: '치석·착색·냄새(세척 불량)', options: YN },
      { id: 'gap', label: '의치와 잇몸 사이 들뜸·흔들림', options: YN },
      { id: 'occl', label: '씹을 때 한쪽만 닿거나 어긋남', options: YN }
    ],
    score(a) {
      const p = a.crack + a.wear + a.stain + a.gap + a.occl;
      const lv = a.crack || a.gap ? 'risk' : p ? 'warn' : 'ok';
      const flags = [{ domain: 'oral', level: a.pros ? lv : (a.occl ? 'warn' : 'ok'), text: a.pros ? `보철물 문제 ${p}개${a.crack || a.gap ? ', 치과·기공 수리·재제작 검토' : ''}` : `보철물 없음${a.occl ? ', 교합 이상 관찰' : ''}` }];
      return { metrics: { pros: a.pros, problems: p }, flags, summary: a.pros ? `보철물 문제 ${p}개` : '보철물 없음' };
    }
  });
}
