import { photos } from '../store.js';
import { uid, esc } from '../ui.js';

export function shrink(file, max = 800) {
  return new Promise((res, rej) => {
    const img = new Image();
    img.onload = () => {
      const s = Math.min(1, max / Math.max(img.width, img.height)), c = document.createElement('canvas');
      c.width = img.width * s; c.height = img.height * s;
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(img.src);
      res(c.toDataURL('image/jpeg', 0.75));
    };
    img.onerror = rej;
    img.src = URL.createObjectURL(file);
  });
}

export function photoForm(root, ctx, cfg) {
  const shots = {}, ans = {};
  root.innerHTML = `
  <div class="card"><p class="muted">${esc(cfg.intro)}</p></div>
  <div class="card"><div class="photo-grid">${cfg.views.map(([id, n]) => `<div class="photo-slot"><img id="img-${id}" alt="${esc(n)}"><label>${esc(n)}<input type="file" accept="image/*" capture="environment" data-v="${id}" hidden></label></div>`).join('')}</div></div>
  <div class="card"><h3>${esc(cfg.checkTitle)}</h3>${cfg.items.map(it => it.type === 'number' ? `<div class="q"><div class="ql">${esc(it.label)}${it.optional ? ' <span class="muted">(선택)</span>' : ''}</div><div class="row"><input class="input" style="flex:1" type="number" inputmode="decimal" step="${it.step || 1}" data-n="${it.id}"><span class="muted">${esc(it.unit || '')}</span></div></div>` : `<div class="q"><div class="ql">${esc(it.label)}</div><div class="opts">${it.options.map(([l, v]) => `<button class="opt" data-k="${it.id}" data-x='${JSON.stringify(v)}'>${esc(l)}</button>`).join('')}</div></div>`).join('')}
  <label class="field" style="margin-top:12px"><span>메모 (선택)</span><textarea class="input" id="memo"></textarea></label></div>
  <div id="err"></div><button class="btn primary block" id="save">결과 저장</button>`;
  root.querySelectorAll('input[type=file]').forEach(inp => inp.onchange = async () => {
    const f = inp.files[0]; if (!f) return;
    const d = await shrink(f); shots[inp.dataset.v] = d; root.querySelector('#img-' + inp.dataset.v).src = d;
  });
  root.querySelectorAll('[data-k]').forEach(b => b.onclick = () => { ans[b.dataset.k] = JSON.parse(b.dataset.x); root.querySelectorAll(`[data-k="${b.dataset.k}"]`).forEach(x => x.classList.toggle('on', x === b)); });
  root.querySelectorAll('[data-n]').forEach(i => i.oninput = () => { ans[i.dataset.n] = i.value === '' ? null : Number(i.value); });
  root.querySelector('#save').onclick = async () => {
    if (cfg.items.some(it => ans[it.id] == null && !it.optional)) { root.querySelector('#err').innerHTML = '<div class="riskbox">모든 항목에 답해 주세요.</div>'; return; }
    const ids = [];
    for (const [v, data] of Object.entries(shots)) { const id = uid(); ids.push(id); try { await photos.put({ id, subjectId: ctx.subject.id, view: v, data, time: Date.now() }); } catch (e) {} }
    const r = cfg.score(ans, ctx);
    ctx.save({ ...r, metrics: { ...r.metrics, photos: ids.length }, photoIds: ids, memo: root.querySelector('#memo').value, answers: ans });
  };
}
