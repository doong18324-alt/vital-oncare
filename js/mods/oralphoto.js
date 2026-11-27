import { photos } from '../store.js';
import { uid } from '../ui.js';

const VIEWS = [['front', '정면(교합 상태)'], ['upper', '위턱 씹는 면'], ['lower', '아래턱 씹는 면'], ['right', '오른쪽 옆'], ['left', '왼쪽 옆']];
const CHECKS = [['caries', '충치(우식) 의심', 'warn'], ['calculus', '치석', 'warn'], ['gingiva', '잇몸 발적·부종·출혈', 'warn'], ['root', '잔존 치근·심한 파절', 'warn'], ['hygiene', '치태·음식물 잔사 많음', 'warn'], ['mucosa', '구강점막 이상(백반, 궤양 2주 이상 등)', 'risk']];

function shrink(file) {
  return new Promise((res, rej) => {
    const img = new Image();
    img.onload = () => {
      const s = Math.min(1, 800 / Math.max(img.width, img.height)), c = document.createElement('canvas');
      c.width = img.width * s; c.height = img.height * s;
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(img.src);
      res(c.toDataURL('image/jpeg', 0.75));
    };
    img.onerror = rej;
    img.src = URL.createObjectURL(file);
  });
}

export function run(root, ctx) {
  const shots = {}, chk = {};
  root.innerHTML = `
  <div class="card"><p class="muted">구강 견인기(치크 리트랙터)와 밝은 조명을 쓰고, 후면 카메라로 5방향을 찍습니다. 사진은 이 휴대폰에만 저장되며 판독은 치위생 지도교수가 확인합니다.</p></div>
  <div class="card"><div class="photo-grid">${VIEWS.map(([id, n]) => `<div class="photo-slot"><img id="img-${id}" alt="${n}"><label>${n}<input type="file" accept="image/*" capture="environment" data-v="${id}" hidden></label></div>`).join('')}</div></div>
  <div class="card"><h3>판독 체크리스트</h3>${CHECKS.map(([id, n]) => `<div class="q"><div class="ql">${n}</div><div class="opts"><button class="opt" data-k="${id}" data-x="1">있음</button><button class="opt" data-k="${id}" data-x="0">없음</button></div></div>`).join('')}
  <label class="field" style="margin-top:10px"><span>판독 메모 (선택)</span><textarea class="input" id="memo" placeholder="치아 번호, 부위 등"></textarea></label>
  <label class="row"><input type="checkbox" id="pending"> <span class="muted">지도교수 판독 대기로 저장</span></label></div>
  <div id="err"></div><button class="btn primary block" id="save">결과 저장</button>`;
  root.querySelectorAll('input[type=file]').forEach(inp => inp.onchange = async () => {
    const f = inp.files[0]; if (!f) return;
    const data = await shrink(f);
    shots[inp.dataset.v] = data;
    root.querySelector('#img-' + inp.dataset.v).src = data;
  });
  root.querySelectorAll('[data-k]').forEach(b => b.onclick = () => { chk[b.dataset.k] = Number(b.dataset.x); root.querySelectorAll(`[data-k="${b.dataset.k}"]`).forEach(x => x.classList.toggle('on', x === b)); });
  root.querySelector('#save').onclick = async () => {
    const pending = root.querySelector('#pending').checked;
    if (!pending && CHECKS.some(([id]) => chk[id] == null)) { root.querySelector('#err').innerHTML = '<div class="riskbox">체크리스트에 모두 답하거나, 판독 대기로 저장해 주세요.</div>'; return; }
    const ids = [];
    for (const [v, data] of Object.entries(shots)) { const id = uid(); ids.push(id); try { await photos.put({ id, subjectId: ctx.subject.id, view: v, data, time: Date.now() }); } catch (e) {} }
    const found = CHECKS.filter(([id]) => chk[id] === 1);
    const flags = pending ? [{ domain: 'oral', level: 'note', text: '구강 사진 판독 대기' }] : found.length ? found.map(([, n, lv]) => ({ domain: 'oral', level: lv, text: n })) : [{ domain: 'oral', level: 'ok', text: '구강 사진 판독 이상 없음' }];
    ctx.save({ metrics: { photos: ids.length, findings: found.length, pending: pending ? 1 : 0 }, flags, summary: pending ? `사진 ${ids.length}장, 판독 대기` : `사진 ${ids.length}장, 소견 ${found.length}개`, photoIds: ids, memo: root.querySelector('#memo').value });
  };
}
