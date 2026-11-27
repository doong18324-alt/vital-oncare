const SETS = [['바나나', '해돋이', '의자'], ['지도자', '계절', '식탁'], ['마을', '부엌', '아기'], ['강', '나라', '손가락']];

export function run(root, ctx) {
  const words = SETS[Math.floor(Math.random() * SETS.length)];
  let step = 1, clock = null;
  const render = () => {
    if (step === 1) root.innerHTML = `
      <div class="infobox">Mini-Cog©(S. Borson)는 임상·교육 목적 무료 사용이 허용된 도구입니다. 상업적 사용은 저작권자 허락이 필요합니다.</div>
      <div class="card"><h3>1단계 · 단어 들려주기</h3><p class="muted">대상자에게 "지금부터 말하는 세 단어를 잘 듣고 따라 말해 보세요. 나중에 다시 여쭤 보겠습니다"라고 말한 뒤 아래 단어를 또박또박 읽어 줍니다. 세 번까지 따라 하게 할 수 있습니다.</p>
      <div class="bigtime" style="font-size:34px;margin:16px 0">${words.join(' · ')}</div>
      <button class="btn primary block" id="n">다음: 시계 그리기</button></div>`;
    if (step === 2) root.innerHTML = `
      <div class="card"><h3>2단계 · 시계 그리기</h3><p class="muted">휴대폰을 대상자에게 건네고 "아래 원 안에 숫자를 모두 써서 시계를 그리고, 바늘이 11시 10분을 가리키게 그려 주세요"라고 말합니다. 3분 안에 그리게 합니다.</p>
      <canvas class="draw" id="cv"></canvas>
      <div class="row" style="margin-top:10px"><button class="btn ghost" id="clr">지우기</button><button class="btn primary" id="n">다 그렸어요</button></div></div>`;
    if (step === 3) root.innerHTML = `
      <div class="card"><h3>3단계 · 시계 채점(검사자)</h3><img src="${clock}" alt="대상자가 그린 시계" style="width:100%;max-width:320px;display:block;margin:0 auto;border:1px solid var(--line);border-radius:12px">
      <p class="muted" style="margin-top:10px">정상 시계(2점): 1~12 숫자가 모두 순서대로 제자리에 있고, 바늘이 11과 2를 가리킵니다. 바늘 길이는 채점하지 않습니다. 하나라도 틀리면 0점입니다.</p>
      <div class="opts" style="margin-top:8px"><button class="opt" data-c="2">정상 (2점)</button><button class="opt" data-c="0">비정상 또는 거부 (0점)</button></div></div>
      <div class="card"><h3>4단계 · 단어 회상</h3><p class="muted">"아까 말씀드린 세 단어를 말해 보세요." 힌트 없이 기억한 단어를 누릅니다.</p>
      <div class="opts">${words.map((w, i) => `<button class="opt" data-w="${i}">${w}</button>`).join('')}</div></div>
      <div id="err"></div><button class="btn primary block" id="save">결과 저장</button>`;
    bind();
  };
  const bind = () => {
    if (step === 1) root.querySelector('#n').onclick = () => { step = 2; render(); };
    if (step === 2) {
      const cv = root.querySelector('#cv'), dpr = window.devicePixelRatio || 1;
      const W = cv.clientWidth; cv.width = W * dpr; cv.height = W * dpr;
      const c = cv.getContext('2d'); c.scale(dpr, dpr);
      const base = () => { c.fillStyle = '#fff'; c.fillRect(0, 0, W, W); c.strokeStyle = '#999'; c.lineWidth = 2; c.beginPath(); c.arc(W / 2, W / 2, W * 0.42, 0, Math.PI * 2); c.stroke(); };
      base();
      let drawing = false;
      const pos = e => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
      cv.onpointerdown = e => { drawing = true; cv.setPointerCapture(e.pointerId); c.strokeStyle = '#111'; c.lineWidth = 3; c.lineCap = 'round'; c.beginPath(); c.moveTo(...pos(e)); };
      cv.onpointermove = e => { if (!drawing) return; c.lineTo(...pos(e)); c.stroke(); };
      cv.onpointerup = () => drawing = false;
      root.querySelector('#clr').onclick = base;
      root.querySelector('#n').onclick = () => { clock = cv.toDataURL('image/jpeg', 0.6); step = 3; render(); };
    }
    if (step === 3) {
      let cscore = null; const rec = new Set();
      root.querySelectorAll('[data-c]').forEach(b => b.onclick = () => { cscore = Number(b.dataset.c); root.querySelectorAll('[data-c]').forEach(x => x.classList.toggle('on', x === b)); });
      root.querySelectorAll('[data-w]').forEach(b => b.onclick = () => { const i = Number(b.dataset.w); rec.has(i) ? rec.delete(i) : rec.add(i); b.classList.toggle('on'); });
      root.querySelector('#save').onclick = () => {
        if (cscore == null) { root.querySelector('#err').innerHTML = '<div class="riskbox">시계 채점을 선택해 주세요.</div>'; return; }
        const recall = rec.size, total = recall + cscore;
        const lv = total < 3 ? 'risk' : 'ok';
        ctx.save({ metrics: { recall, clock: cscore, total }, flags: [{ domain: 'cognition', level: lv, text: `Mini-Cog ${total}/5점 (회상 ${recall}, 시계 ${cscore})${total < 3 ? ', 인지 정밀평가 의뢰 권장' : ''}` }], summary: `Mini-Cog ${total}/5`, image: clock });
      };
    }
  };
  render();
}
