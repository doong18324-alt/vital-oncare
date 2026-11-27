import { runAcuity, decimal } from './acuity.js';
import { round } from '../ui.js';

export function run(root, ctx) {
  runAcuity(root, ctx, {
    distances: [3, 2, 4],
    start: 1.0, end: -0.1,
    eyes: [{ id: 'R', name: '오른눈 (왼눈 가리기)' }, { id: 'L', name: '왼눈 (오른눈 가리기)' }, { id: 'B', name: '양눈' }],
    setup: '휴대폰을 대상자 눈높이에 세우고 정해진 거리만큼 떨어져 앉게 합니다. 화면 밝기를 최대로 하고 반사광을 피합니다. 검사하지 않는 눈은 손바닥이 아닌 가리개로 가립니다.',
    score(res, ctx, o) {
      const R = res.R, L = res.L, vals = [R, L].filter(v => v != null);
      const best = vals.length ? Math.min(...vals) : res.B ?? null, worst = vals.length ? Math.max(...vals) : null;
      const flags = [];
      const child = ctx.group === 'child';
      if (best != null) {
        const lv = child ? (best > 0.2 ? 'warn' : 'ok') : best > 0.5 ? 'risk' : best > 0.3 ? 'warn' : 'ok';
        flags.push({ domain: 'sensory', level: lv, text: `원거리 시력(좋은 눈) 소수 ${decimal(best)}${o.glasses ? ' 교정' : ' 나안'}` });
      }
      if (R != null && L != null && Math.abs(R - L) >= 0.2) flags.push({ domain: 'sensory', level: 'warn', text: `양안 시력 차 ${round(Math.abs(R - L), 1)} logMAR${child ? ', 약시 선별 의뢰 권장' : ''}` });
      if (worst != null && worst > 0.3 && !child) flags.push({ domain: 'sensory', level: 'warn', text: `나쁜 눈 소수시력 ${decimal(worst)}` });
      return { metrics: { R: R ?? null, L: L ?? null, B: res.B ?? null, best, dist: o.distM, glasses: o.glasses ? 1 : 0 }, flags, summary: `우 ${R != null ? decimal(R) : '-'} / 좌 ${L != null ? decimal(L) : '-'}${res.B != null ? ` / 양안 ${decimal(res.B)}` : ''} (소수시력, ${o.distM}m)` };
    }
  });
}
