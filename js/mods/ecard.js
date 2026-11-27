import { esc } from '../ui.js';
import { results } from '../store.js';

export function run(root, ctx) {
  const meds = results.latest(ctx.subject.id, 'medplan')?.answers?.meds?.map(m => m.name).join(', ') || '';
  const F = [['name', '이름', ctx.subject.name || ''], ['birth', '생년(월일)', String(ctx.subject.birthYear || '')], ['blood', '혈액형', ''], ['dx', '앓고 있는 병', ''], ['meds', '먹는 약', meds], ['allergy', '약·음식 알레르기', ''], ['hosp', '다니는 병원·주치의', ''], ['c1', '보호자 1 (이름·관계·전화)', ''], ['c2', '보호자 2 (이름·관계·전화)', '']];
  root.innerHTML = `<div class="card"><p class="muted">응급 상황에서 구급대원이 바로 볼 수 있도록 냉장고 문이나 지갑에 둘 카드를 만듭니다. 본인 동의를 받아 작성합니다.</p>
    ${F.map(([id, l, v]) => `<label class="field"><span>${l}</span><input class="input" data-f="${id}" value="${esc(v)}"></label>`).join('')}</div>
    <div class="card" id="card" style="border:2px solid var(--red)"></div>
    <div class="row noprint"><button class="btn line" id="pr">인쇄</button><button class="btn line" id="cp">복사</button></div>
    <button class="btn primary block noprint" id="save" style="margin-top:10px">저장</button>`;
  const val = () => Object.fromEntries([...root.querySelectorAll('[data-f]')].map(i => [i.dataset.f, i.value.trim()]));
  const draw = () => { const v = val(); root.querySelector('#card').innerHTML = `<div style="color:var(--red);font-weight:700;font-size:20px">응급 정보 카드 🚑</div><table class="t" style="margin-top:8px">${F.map(([id, l]) => `<tr><th>${l}</th><td>${esc(v[id] || '-')}</td></tr>`).join('')}</table><p class="muted" style="font-size:12px;margin-top:6px">작성 ${new Date().toLocaleDateString('ko-KR')} · 광주보건대 Vital OnCare</p>`; };
  root.querySelectorAll('[data-f]').forEach(i => i.oninput = draw); draw();
  root.querySelector('#pr').onclick = () => window.print();
  root.querySelector('#cp').onclick = async () => { const v = val(); try { await navigator.clipboard.writeText(['[응급 정보 카드]', ...F.map(([id, l]) => `${l}: ${v[id] || '-'}`)].join('\n')); root.querySelector('#cp').textContent = '복사했습니다'; } catch (e) {} };
  root.querySelector('#save').onclick = () => { const v = val(), filled = F.filter(([id]) => v[id]).length; ctx.save({ metrics: { filled }, flags: [{ domain: 'safety', level: v.c1 ? 'ok' : 'warn', text: `응급 정보 카드 작성(${filled}/${F.length} 항목)${v.c1 ? '' : ', 보호자 연락처 없음'}` }], summary: `응급 카드 ${filled}/${F.length} 항목`, answers: v }); };
}
