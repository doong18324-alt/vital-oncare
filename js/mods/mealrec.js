import { photoForm } from './photokit.js';

const G = [['grain', '곡류(밥·빵·면)'], ['veg', '채소(김치 제외)'], ['fruit', '과일'], ['prot', '고기·생선·달걀·콩'], ['dairy', '우유·유제품']];

export function run(root, ctx) {
  photoForm(root, ctx, {
    intro: '어제 하루 먹은 식사를 사진(있으면)과 함께 기록합니다. 끼니별 사진을 찍어 두면 식품영양 지도교수가 확인합니다. 식품군을 몇 번 먹었는지 세어 식사 다양성을 봅니다.',
    views: [['b', '아침'], ['l', '점심'], ['d', '저녁'], ['s', '간식']],
    checkTitle: '어제 먹은 횟수 (끼니 기준)',
    items: G.map(([id, l]) => ({ id, label: l, options: [['0번', 0], ['1번', 1], ['2번', 2], ['3번 이상', 3]] })).concat([{ id: 'meals', label: '어제 식사 끼니 수', options: [['1끼', 1], ['2끼', 2], ['3끼', 3]] }, { id: 'sugar', label: '단 음료·과자', options: [['없음', 0], ['1번', 1], ['2번 이상', 2]] }]),
    score(a) {
      const dds = G.filter(([id]) => a[id] > 0).length, flags = [];
      flags.push({ domain: 'nutrition', level: dds >= 4 ? 'ok' : dds === 3 ? 'warn' : 'risk', text: `식사 다양성 ${dds}/5 식품군${a.meals < 3 ? `, 하루 ${a.meals}끼` : ''}` });
      if (a.prot < 2) flags.push({ domain: 'nutrition', level: 'warn', text: '단백질 식품 하루 2번 미만' });
      if (a.sugar >= 2) flags.push({ domain: 'metabolic', level: 'warn', text: '단 음료·과자 하루 2번 이상' });
      return { metrics: { dds, meals: a.meals, protein: a.prot }, flags, summary: `식사 다양성 ${dds}/5, ${a.meals}끼` };
    }
  });
}
