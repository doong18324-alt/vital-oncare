import { photoForm } from './photokit.js';

const LV = [['음성', 0], ['±', 0.5], ['1+', 1], ['2+', 2], ['3+ 이상', 3]];

export function run(root, ctx) {
  photoForm(root, ctx, {
    intro: '시판 소변 시험지를 사용 설명서 시간에 맞춰 판독하고, 시험지와 색상표를 함께 찍어 기록합니다. 앱이 색을 자동 판독하지 않으며(의료기기 규제 대상), 판독값은 임상병리 지도교수가 확인합니다.',
    views: [['strip', '시험지와 색상표']],
    checkTitle: '판독값',
    items: [
      { id: 'glu', label: '포도당', options: LV }, { id: 'pro', label: '단백질', options: LV },
      { id: 'bld', label: '잠혈', options: LV }, { id: 'ket', label: '케톤', options: LV },
      { id: 'nit', label: '아질산염', options: [['음성', 0], ['양성', 1]] }, { id: 'leu', label: '백혈구', options: LV }
    ],
    score(a) {
      const flags = [];
      const pos = (k, n, lv = 'warn') => { if (a[k] >= 1) flags.push({ domain: 'metabolic', level: lv, text: `소변 ${n} 양성(${a[k] >= 3 ? '3+' : a[k] + '+'})` }); };
      pos('glu', '포도당', 'risk'); pos('pro', '단백질'); pos('bld', '잠혈'); pos('ket', '케톤');
      if (a.nit === 1 || a.leu >= 1) flags.push({ domain: 'metabolic', level: 'warn', text: '요로감염 의심 소견(아질산염·백혈구)' });
      if (!flags.length) flags.push({ domain: 'metabolic', level: 'ok', text: '소변 시험지 주요 항목 음성' });
      const n = flags.filter(f => f.level !== 'ok').length;
      return { metrics: { glu: a.glu, pro: a.pro, bld: a.bld, ket: a.ket, nit: a.nit, leu: a.leu }, flags, summary: n ? `소변 시험지 양성 소견 ${n}개` : '소변 시험지 음성' };
    }
  });
}
