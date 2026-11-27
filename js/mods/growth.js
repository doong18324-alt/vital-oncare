import { round } from '../ui.js';

const LIB = 'https://cdn.jsdelivr.net/npm/who-growth-standards@1.0.1/dist/index.js';

export async function run(root, ctx) {
  root.innerHTML = `
  <div class="card"><p class="muted">만 5세(60개월) 미만은 WHO 아동성장표준(LMS 표)으로 백분위를 계산합니다. 우리나라 2017 소아청소년 성장도표도 36개월 미만은 WHO 표준을 씁니다. 5세 이상은 BMI만 계산하고 질병관리청 성장도표로 확인하도록 안내합니다.</p>
    <label class="field" style="margin-top:12px"><span>월령 (개월, 생일 기준)</span><input class="input" id="m" type="number" inputmode="numeric" min="0" max="228"></label>
    <div class="grid g2"><label class="field"><span>키(누운 키) cm</span><input class="input" id="h" type="number" step="0.1"></label><label class="field"><span>체중 kg</span><input class="input" id="w" type="number" step="0.1"></label></div>
    <label class="field"><span>머리둘레 cm (2세 미만, 선택)</span><input class="input" id="hc" type="number" step="0.1"></label>
    <div id="err"></div><button class="btn primary block" id="calc">계산하고 저장</button></div>`;
  root.querySelector('#calc').onclick = async () => {
    const m = Number(root.querySelector('#m').value), h = Number(root.querySelector('#h').value), w = Number(root.querySelector('#w').value), hc = Number(root.querySelector('#hc').value) || null;
    if (root.querySelector('#m').value === '' || !h || !w) { root.querySelector('#err').innerHTML = '<div class="riskbox">월령, 키, 체중을 입력해 주세요.</div>'; return; }
    const bmi = round(w / (h / 100) ** 2, 1), sex = ctx.sex === 'M' ? 'male' : 'female';
    if (m >= 60) {
      ctx.save({ metrics: { months: m, height: h, weight: w, bmi }, flags: [{ domain: 'development', level: 'note', text: `BMI ${bmi} (만 5세 이상: 질병관리청 소아청소년 성장도표 BMI 백분위로 판정)` }], summary: `키 ${h}cm, 체중 ${w}kg, BMI ${bmi}` });
      return;
    }
    let G;
    try { G = await import(LIB); } catch (e) { root.querySelector('#err').innerHTML = '<div class="riskbox">성장표준 자료를 불러오지 못했습니다. 인터넷 연결을 확인해 주세요.</div>'; return; }
    const ageDays = Math.round(m * 30.4375), o = { sex, ageDays }, safe = f => { try { return f(); } catch (e) { return null; } };
    const hz = safe(() => G.heightForAge(h, o)), wz = safe(() => G.weightForAge(w, o)), bz = safe(() => G.bmiForAge(bmi, o)), cz = hc && m < 24 ? safe(() => G.headCircumferenceForAge(hc, o)) : null;
    const flags = [], P = r => r ? `${Math.round(r.percentile)}백분위` : '-';
    if (hz) flags.push({ domain: 'development', level: hz.zScore < -2 ? 'risk' : hz.zScore < -1.6 ? 'warn' : 'ok', text: `키 ${h}cm, ${P(hz)}${hz.zScore < -2 ? ' (저신장 기준, Z<-2)' : ''}` });
    if (wz) flags.push({ domain: 'nutrition', level: wz.zScore < -2 ? 'risk' : 'ok', text: `체중 ${w}kg, ${P(wz)}${wz.zScore < -2 ? ' (저체중 기준)' : ''}` });
    if (bz) flags.push({ domain: 'nutrition', level: bz.zScore > 2 ? 'warn' : bz.zScore < -2 ? 'risk' : 'ok', text: `BMI ${bmi}, ${P(bz)}${bz.zScore > 2 ? ' (과체중 위험)' : bz.zScore < -2 ? ' (마름)' : ''}` });
    if (cz) flags.push({ domain: 'development', level: Math.abs(cz.zScore) > 2 ? 'risk' : 'ok', text: `머리둘레 ${hc}cm, ${P(cz)}` });
    ctx.save({ metrics: { months: m, height: h, weight: w, bmi, hPct: round(hz?.percentile, 0), wPct: round(wz?.percentile, 0), bmiPct: round(bz?.percentile, 0), hcPct: round(cz?.percentile, 0) }, flags, summary: `키 ${P(hz)}, 체중 ${P(wz)}, BMI ${P(bz)} (WHO)` });
  };
}
