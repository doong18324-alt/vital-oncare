import { esc } from '../ui.js';

const SLOTS = [['am', '아침'], ['noon', '점심'], ['pm', '저녁'], ['bed', '자기 전']];

export function run(root, ctx) {
  const meds = [];
  const render = () => {
    root.innerHTML = `
    <div class="card"><h3>약 추가</h3>
      <label class="field"><span>약 이름 (봉투에 적힌 대로)</span><input class="input" id="n" placeholder="예: 혈압약(암로디핀 5mg)"></label>
      <label class="field"><span>용도 (선택)</span><input class="input" id="u" placeholder="예: 혈압"></label>
      <div class="opts" style="margin-bottom:10px">${SLOTS.map(([k, l]) => `<button class="opt" data-sl="${k}">${l}</button>`).join('')}</div>
      <div class="opts">${[['before', '식전'], ['after', '식후'], ['any', '상관없음']].map(([k, l]) => `<button class="opt" data-mt="${k}">${l}</button>`).join('')}</div>
      <button class="btn ghost block" id="add" style="margin-top:12px">목록에 추가</button></div>
    <div class="card"><h3>복약 시간표</h3>${meds.length ? `<div class="scroll"><table class="t"><tr><th>약</th>${SLOTS.map(([, l]) => `<th style="text-align:center">${l}</th>`).join('')}<th></th></tr>${meds.map((m, i) => `<tr><td><b>${esc(m.name)}</b>${m.use ? `<div class="muted" style="font-size:12px">${esc(m.use)}</div>` : ''}</td>${SLOTS.map(([k]) => `<td style="text-align:center">${m.slots.includes(k) ? (m.meal === 'before' ? '식전' : m.meal === 'after' ? '식후' : '●') : ''}</td>`).join('')}<td><button class="btn ghost" data-del="${i}" style="min-height:30px;padding:2px 10px;font-size:13px">삭제</button></td></tr>`).join('')}</table></div>` : '<p class="muted">약을 추가하면 시간표가 만들어집니다.</p>'}
      <div class="row noprint" style="margin-top:12px"><button class="btn line" id="cp" ${meds.length ? '' : 'disabled'}>시간표 복사</button><button class="btn line" id="pr" ${meds.length ? '' : 'disabled'}>인쇄</button></div></div>
    <button class="btn primary block" id="save" ${meds.length ? '' : 'disabled'}>저장</button>`;
    let slots = new Set(), meal = 'after';
    root.querySelectorAll('[data-sl]').forEach(b => b.onclick = () => { b.classList.toggle('on'); slots.has(b.dataset.sl) ? slots.delete(b.dataset.sl) : slots.add(b.dataset.sl); });
    root.querySelectorAll('[data-mt]').forEach(b => b.onclick = () => { meal = b.dataset.mt; root.querySelectorAll('[data-mt]').forEach(x => x.classList.toggle('on', x === b)); });
    root.querySelector('#add').onclick = () => { const n = root.querySelector('#n').value.trim(); if (!n || !slots.size) { alert('약 이름과 복용 시간을 선택해 주세요.'); return; } meds.push({ name: n, use: root.querySelector('#u').value.trim(), slots: [...slots], meal }); render(); };
    root.querySelectorAll('[data-del]').forEach(b => b.onclick = () => { meds.splice(Number(b.dataset.del), 1); render(); });
    const text = () => ['[복약 시간표]', ...SLOTS.map(([k, l]) => { const list = meds.filter(m => m.slots.includes(k)); return list.length ? `■ ${l}: ${list.map(m => `${m.name}${m.meal === 'before' ? '(식전)' : m.meal === 'after' ? '(식후)' : ''}`).join(', ')}` : null; }).filter(Boolean), '', '약을 빠뜨렸을 때 두 번 몰아 먹지 말고 약사에게 물어보세요.'].join('\n');
    const cp = root.querySelector('#cp'); if (cp) cp.onclick = async () => { try { await navigator.clipboard.writeText(text()); cp.textContent = '복사했습니다'; } catch (e) {} };
    const pr = root.querySelector('#pr'); if (pr) pr.onclick = () => window.print();
    const sv = root.querySelector('#save'); if (sv) sv.onclick = () => {
      const n = meds.length, perDay = meds.reduce((s, m) => s + m.slots.length, 0);
      ctx.save({ metrics: { meds: n, dosesPerDay: perDay }, flags: [{ domain: 'safety', level: n >= 10 ? 'risk' : n >= 5 ? 'warn' : 'ok', text: `복약 시간표 작성: ${n}종, 하루 ${perDay}회 복용${n >= 5 ? ' (다약제, 약사 복약 검토 권장)' : ''}` }], summary: `복약표 ${n}종·하루 ${perDay}회`, answers: { meds } });
    };
  };
  render();
}
