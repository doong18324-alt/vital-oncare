import { photoForm } from './photokit.js';

export function run(root, ctx) {
  photoForm(root, ctx, {
    intro: '혈압계, 혈당계, 체온계, 산소포화도계, 콜레스테롤 측정기의 결과 화면을 찍어 원본 기록으로 남기고 값을 함께 입력합니다. 판정은 활력징후·현장검사 항목에서 합니다.',
    views: [['screen', '기기 결과 화면'], ['strip', '시험지·기기 모델']],
    checkTitle: '측정값',
    items: [
      { id: 'dev', label: '기기 종류', options: [['혈압계', 'bp'], ['혈당계', 'glu'], ['체온계', 'temp'], ['산소포화도계', 'spo2'], ['콜레스테롤 측정기', 'chol']] },
      { id: 'v1', label: '값 1 (혈압이면 수축기)', type: 'number', step: 0.1 },
      { id: 'v2', label: '값 2 (혈압이면 이완기, 그 밖에는 비워 두기)', type: 'number', step: 0.1, optional: true },
      { id: 'qc', label: '정도관리(대조액·교정) 확인', options: [['오늘 확인함', 1], ['확인 안 함', 0]] }
    ],
    score(a) {
      const name = { bp: '혈압', glu: '혈당', temp: '체온', spo2: '산소포화도', chol: '총콜레스테롤' }[a.dev];
      return { metrics: { device: a.dev, v1: a.v1, v2: a.v2 ?? null, qc: a.qc }, flags: [{ domain: a.dev === 'glu' || a.dev === 'chol' ? 'metabolic' : 'cardio', level: a.qc ? 'note' : 'warn', text: `${name} 기기 기록 ${a.v1}${a.v2 != null ? '/' + a.v2 : ''}${a.qc ? '' : ', 기기 정도관리 미확인'}` }], summary: `${name} ${a.v1}${a.v2 != null ? '/' + a.v2 : ''} (기기 사진 기록)` };
    }
  });
}
