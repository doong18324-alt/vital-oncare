import { photoForm } from './photokit.js';

export function run(root, ctx) {
  photoForm(root, ctx, {
    intro: '부종이나 피부 상처를 같은 거리·조명에서 찍고, 옆에 자나 동전을 두어 크기를 비교할 수 있게 합니다. 다음 방문 때 이전 사진과 나란히 비교됩니다.',
    views: [['site', '부위 전체'], ['close', '가까이'], ['ruler', '자 대고']],
    checkTitle: '관찰 기록',
    items: [
      { id: 'type', label: '관찰 유형', options: [['부종', 'edema'], ['상처·찰과상', 'wound'], ['욕창 의심(뼈 돌출부 발적·궤양)', 'pressure'], ['피부 변색·멍', 'color']] },
      { id: 'site', label: '부위', options: [['발·발목', 'foot'], ['종아리·무릎', 'leg'], ['엉치·꼬리뼈', 'sacrum'], ['엉덩이', 'hip'], ['팔·손', 'arm'], ['기타', 'etc']] },
      { id: 'pit', label: '함요부종(손가락으로 5초 누른 뒤 들어간 깊이)', options: [['없음', 0], ['1+ (2mm)', 1], ['2+ (4mm)', 2], ['3+ (6mm)', 3], ['4+ (8mm 이상)', 4]] },
      { id: 'size', label: '가로 길이', type: 'number', unit: 'cm', step: 0.1, optional: true },
      { id: 'inf', label: '감염 징후(발적 확대, 열감, 고름, 악취)', options: [['없음', 0], ['있음', 1]] },
      { id: 'new', label: '새로 생겼거나 커졌습니까?', options: [['아니오', 0], ['예', 1]] }
    ],
    score(a) {
      const flags = [];
      if (a.type === 'pressure') flags.push({ domain: 'safety', level: 'risk', text: '욕창 의심: 체위 변경·감압, 지도교수·의료기관 확인' });
      if (a.inf) flags.push({ domain: 'safety', level: 'risk', text: '피부 감염 징후, 의료기관 진료 권장' });
      if (a.pit >= 2) flags.push({ domain: 'cardio', level: a.pit >= 3 ? 'risk' : 'warn', text: `함요부종 ${a.pit}+${a.new ? ', 새로 생김' : ''} (심장·신장 기능 확인 권장)` });
      if (!flags.length) flags.push({ domain: 'safety', level: a.new ? 'warn' : 'note', text: `피부 관찰 기록${a.size ? ' ' + a.size + 'cm' : ''}` });
      return { metrics: { pit: a.pit, size: a.size ?? null, infection: a.inf }, flags, summary: `${{ edema: '부종', wound: '상처', pressure: '욕창 의심', color: '피부 변색' }[a.type]}${a.pit ? ' ' + a.pit + '+' : ''}${a.size ? ', ' + a.size + 'cm' : ''}` };
    }
  });
}
