import { runAcuity, decimal } from './acuity.js';

export function run(root, ctx) {
  runAcuity(root, ctx, {
    distances: [0.4],
    start: 1.0, end: 0.1,
    eyes: [{ id: 'B', name: '양눈' }, { id: 'R', name: '오른눈' }, { id: 'L', name: '왼눈' }],
    setup: '평소 읽을 때 쓰는 안경을 끼고, 줄자로 눈과 화면 사이를 40cm로 맞춥니다. 대상자가 휴대폰을 직접 들게 하고 검사자는 옆에서 방향을 입력합니다.',
    score(res, ctx, o) {
      const vals = Object.values(res).filter(v => v != null), best = vals.length ? Math.min(...vals) : null;
      const flags = best == null ? [] : [{ domain: 'sensory', level: best > 0.5 ? 'risk' : best > 0.3 ? 'warn' : 'ok', text: `근거리 시력(40cm) 소수 ${decimal(best)}${best > 0.3 ? ', 근거리 시력 저하(N6 기준 미달 수준)' : ''}` }];
      return { metrics: { best, B: res.B ?? null, R: res.R ?? null, L: res.L ?? null, glasses: o.glasses ? 1 : 0 }, flags, summary: `근거리 시력 ${best != null ? decimal(best) : '-'} (40cm)` };
    }
  });
}
