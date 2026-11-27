import { audio } from '../sensors.js';
import { round } from '../ui.js';
import { mean } from '../dsp.js';

const DIGITS = ['공', '일', '이', '삼', '사', '오', '육', '칠', '팔', '구'];
const TRIALS = 20;

function noiseNode(a) {
  const len = a.sampleRate * 2, buf = a.createBuffer(1, len, a.sampleRate), d = buf.getChannelData(0);
  let b0 = 0, b1 = 0, b2 = 0;
  for (let i = 0; i < len; i++) { const w = Math.random() * 2 - 1; b0 = .99765 * b0 + w * .099046; b1 = .963 * b1 + w * .2965164; b2 = .57 * b2 + w * 1.0526913; d[i] = (b0 + b1 + b2 + w * .1848) * .11; }
  const src = a.createBufferSource(); src.buffer = buf; src.loop = true;
  const lp = a.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 4000;
  const g = a.createGain(); g.gain.value = 0;
  src.connect(lp).connect(g).connect(a.destination); src.start();
  return { src, g };
}

function say(text) {
  return new Promise(res => {
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'ko-KR'; u.rate = 0.95; u.volume = 1;
    const v = speechSynthesis.getVoices().find(v => v.lang && v.lang.startsWith('ko'));
    if (v) u.voice = v;
    u.onend = res; u.onerror = res;
    speechSynthesis.speak(u);
    setTimeout(res, 4000);
  });
}

export function run(root, ctx) {
  let noise = null;
  const cleanup = () => { try { noise && noise.src.stop(); } catch (e) {} try { speechSynthesis.cancel(); } catch (e) {} };
  const self = {};
  root.innerHTML = `
  <div class="infobox">시험판 도구입니다. WHO hearWHO와 같은 숫자-소음(digits-in-noise) 방식을 따르지만, 한국어 음성 합성과 보정되지 않은 이어폰을 쓰므로 결과는 상대값입니다. 판정은 아래 자가보고 문항으로 하고, 숫자 검사 결과는 추적 비교용으로 기록합니다.</div>
  <div class="card"><h3>자가보고</h3>
    ${[['hard', '여러 사람과 대화할 때 알아듣기 어렵습니까?'], ['tv', 'TV 소리를 다른 가족보다 크게 틀어 놓습니까?'], ['ring', '귀에서 소리가 나는 이명이 자주 있습니까?']].map(([id, q]) => `<div class="q"><div class="ql">${q}</div><div class="opts"><button class="opt" data-q="${id}" data-v="1">예</button><button class="opt" data-q="${id}" data-v="0">아니오</button></div></div>`).join('')}
  </div>
  <div class="card center" id="din">
    <p class="muted" style="text-align:left">조용한 곳에서 이어폰을 양쪽에 끼고, 휴대폰 볼륨을 편안하게 들리는 정도로 맞춥니다. 소음 속에서 들리는 숫자 3개를 순서대로 누릅니다.</p>
    <button class="btn teal block" id="start" style="margin-top:10px">숫자 듣기 시작</button>
    <div id="pad" class="hide"><div class="bigtime" id="disp" style="font-size:40px;margin-top:10px">_ _ _</div><div class="muted" id="prog"></div>
      <div class="keypad">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map(d => `<button data-k="${d}">${d}</button>`).join('')}<button data-k="del" style="font-size:16px">지우기</button><button data-k="0">0</button><button data-k="ok" style="font-size:16px;background:var(--label);color:#fff">확인</button></div></div>
  </div>
  <div id="err"></div>
  <button class="btn primary block" id="save">결과 저장</button>`;
  root.querySelectorAll('[data-q]').forEach(b => b.onclick = () => { self[b.dataset.q] = Number(b.dataset.v); root.querySelectorAll(`[data-q="${b.dataset.q}"]`).forEach(x => x.classList.toggle('on', x === b)); });

  let snr = 0, trial = 0, input = [], cur = null, track = [], correctN = 0;
  const setNoise = () => { noise.g.gain.value = Math.min(4, 0.5 * 10 ** (-snr / 20)); };
  const next = async () => {
    if (trial >= TRIALS) return end();
    cur = [0, 0, 0].map(() => Math.floor(Math.random() * 10));
    input = []; root.querySelector('#disp').textContent = '_ _ _';
    root.querySelector('#prog').textContent = `${trial + 1} / ${TRIALS}`;
    setNoise();
    await new Promise(r => setTimeout(r, 500));
    await say(cur.map(d => DIGITS[d]).join(', '));
  };
  const end = () => {
    noise.g.gain.value = 0;
    const srt = round(mean(track.slice(4)), 1);
    root.querySelector('#pad').innerHTML = `<div class="kpi" style="margin-top:12px"><div class="k">상대 SRT (낮을수록 좋음)</div><div class="v">${srt}<small>dB</small></div></div>`;
    self._srt = srt; self._correct = correctN;
  };
  root.querySelector('#start').onclick = async () => {
    const a = audio();
    if (!a || !window.speechSynthesis) { root.querySelector('#err').innerHTML = '<div class="riskbox">이 브라우저는 음성 합성을 지원하지 않습니다.</div>'; return; }
    noise = noise || noiseNode(a);
    root.querySelector('#start').classList.add('hide'); root.querySelector('#pad').classList.remove('hide');
    snr = 0; trial = 0; track = []; correctN = 0;
    next();
  };
  root.querySelector('#pad').addEventListener('click', e => {
    const k = e.target.dataset?.k;
    if (!k || !cur) return;
    if (k === 'del') input.pop();
    else if (k === 'ok') {
      if (input.length < 3) return;
      const ok = input.every((d, i) => d === cur[i]);
      track.push(snr); if (ok) correctN++;
      snr += ok ? -2 : 2; trial++; cur = null; next(); return;
    } else if (input.length < 3) input.push(Number(k));
    root.querySelector('#disp').textContent = [0, 1, 2].map(i => input[i] ?? '_').join(' ');
  });
  root.querySelector('#save').onclick = () => {
    const keys = ['hard', 'tv', 'ring'];
    if (keys.some(k => self[k] == null)) { root.querySelector('#err').innerHTML = '<div class="riskbox">자가보고 3문항에 답해 주세요.</div>'; return; }
    const pos = keys.reduce((s, k) => s + self[k], 0);
    const flags = [{ domain: 'sensory', level: pos >= 2 ? 'warn' : 'ok', text: `청력 자가보고 양성 ${pos}/3${pos >= 2 ? ', 이비인후과 청력검사 권장' : ''}` }];
    if (self._srt != null) flags.push({ domain: 'sensory', level: 'note', text: `숫자 듣기 상대 SRT ${self._srt}dB (시험판, 추적 비교용)` });
    cleanup();
    ctx.save({ metrics: { selfPos: pos, srt: self._srt ?? null, correct: self._correct ?? null }, flags, summary: `자가보고 ${pos}/3${self._srt != null ? `, 상대 SRT ${self._srt}dB` : ''}` });
  };
  return cleanup;
}
