import { $, $$, esc, badge, fmtDate, ageOf, ageGroupOf, AGE_LABEL, SEX_LABEL, toast, maxLevel, LEVELS, sparkline, uid } from './ui.js';
import { settings, subjects, current, results, plans, photos, exportAll, importAll, sync, flush, enqueueAll, testSync } from './store.js';
import { MODULES, MOD, DEPTS, DOMAINS, PLAN_TEMPLATES, ICONS, AGES, domIcon } from './catalog.js';
const CHEV = '<svg class="chev" width="8" height="14" viewBox="0 0 8 14"><path d="M1 1l6 6-6 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const modDomain = m => m.icon || (m.id === 'intake' ? 'intake' : m.domains[0]);
import { FORMS, runForm } from './forms.js';
import { TOPICS, TOPIC, topicText } from './learn.js';
import { planOf, TRIAGE } from './triage.js';

const view = $('#view');
let cleanupFn = null;

const TABS = [['check', '건강확인', ICONS.check], ['map', '건강지도', ICONS.map], ['plan', '맞춤계획', ICONS.plan], ['track', '지속관리', ICONS.track], ['report', '성과보고', ICONS.report]];

function shell() {
  $('#tabs').innerHTML = TABS.map(([id, n, ic]) => `<a href="#/${id}" data-tab="${id}">${ic}<span>${n}</span></a>`).join('');
  $('#gear').innerHTML = ICONS.gear;
}

function curSubject() { const id = current.get(); return id ? subjects.get(id) : null; }
function ctxOf(s) { const age = ageOf(s); return { subject: s, age, group: ageGroupOf(age), sex: s?.sex }; }

function updateTop() {
  const s = curSubject();
  $('#subChip').textContent = s ? `${s.code}${s.name ? ' · ' + s.name : ''} · ${AGE_LABEL[ageGroupOf(ageOf(s))] || ''}` : '대상자 선택';
}

function needSubject(title) {
  view.innerHTML = `<div class="wrap"><div class="eyebrow">${esc(title)}</div><h1>대상자를 먼저 선택해 주세요</h1><p class="lead">평가와 계획은 대상자별로 기록됩니다.</p><a class="btn primary block" href="#/subjects">대상자 선택·등록</a></div>`;
}

function latestByModule(subjectId) {
  const map = {};
  for (const r of results.bySubject(subjectId)) if (!map[r.moduleId]) map[r.moduleId] = r;
  return map;
}

function domainState(subjectId, group) {
  const latest = latestByModule(subjectId), out = {};
  for (const d of Object.keys(DOMAINS)) out[d] = { level: 'none', flags: [], modules: [] };
  for (const r of Object.values(latest)) for (const f of r.flags || []) {
    if (!f.domain || !out[f.domain]) continue;
    const o = out[f.domain];
    o.flags.push({ ...f, moduleId: r.moduleId, time: r.time });
    if (!o.modules.includes(r.moduleId)) o.modules.push(r.moduleId);
    if ((LEVELS[f.level]?.rank ?? -1) > (LEVELS[o.level]?.rank ?? -1)) o.level = f.level;
  }
  return out;
}

function download(name, text, type = 'text/plain') {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], { type }));
  a.download = name; document.body.appendChild(a); a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
}

async function copy(text) {
  try { await navigator.clipboard.writeText(text); toast('복사했습니다'); }
  catch (e) { const t = document.createElement('textarea'); t.value = text; document.body.appendChild(t); t.select(); try { document.execCommand('copy'); toast('복사했습니다'); } catch (x) { toast('복사 실패'); } t.remove(); }
}

/* ---------- home ---------- */
function home() {
  const s = curSubject(), st = settings.get(), all = results.all();
  const initials = s ? (s.name || s.code).replace(/[^A-Za-z0-9가-힣]/g, '').slice(0, 2) : '';
  const desc = ['통합 문진과 학과별 휴대폰 측정', '영역별 통합 프로파일', '다학제 문제 목록과 지도교수 확인', '재평가 일정과 변화 추적', '참여·평가·의뢰 실적 집계'];
  view.innerHTML = `<div class="wrap">
    <section class="hero">
      <img class="wordmark" src="icons/logo-wordmark.png" alt="GHU Vital OnCare">
      <h1>온몸. 온 생애.<br><span class="grad">온 학과가 함께.</span></h1>
      <p class="lead">휴대폰 하나로 지역 주민을 평가하고, 10개 보건계열 학과가 하나의 건강지도와 맞춤계획으로 함께 관리합니다.</p>
    </section>
    ${(() => { const today = new Date().toISOString().slice(0, 10); const due = plans.all().flatMap(p => p.items.filter(i => i.status === 'open' && i.due <= addWeeks(1))).length; const pend = all.filter(r => !r.approved).length; return (due || pend) ? `<div class="grid g2" style="margin-bottom:14px">${due ? `<a class="kpi" href="#/track" style="color:inherit"><div class="k">재평가 1주 이내·지남</div><div class="v" style="color:var(--warn)">${due}<small>건</small></div></a>` : ''}${pend ? `<a class="kpi" href="#/review" style="color:inherit"><div class="k">승인 대기</div><div class="v" style="color:var(--blue)">${pend}<small>건</small></div></a>` : ''}</div>` : ''; })()}
    ${!st.assessor ? `<a class="card row" href="#/settings" style="color:inherit">${domIcon('intake')}<div style="flex:1"><b>평가자 정보 입력</b><div class="muted">처음이라면 이름과 학과를 먼저 등록하세요</div></div>${CHEV}</a>` : ''}
    <div class="card">
      ${s ? `<div class="subject-card"><div class="avatar">${esc(initials)}</div><div style="flex:1"><div class="muted" style="font-size:13px">현재 대상자</div><div style="font-size:22px;font-weight:700;letter-spacing:-.03em">${esc(s.code)}${s.name ? ' · ' + esc(s.name) : ''}</div><div class="muted">${AGE_LABEL[ageGroupOf(ageOf(s))]} · ${ageOf(s)}세 · ${SEX_LABEL[s.sex] || ''}</div></div><a class="btn ghost" href="#/subjects" style="min-height:36px;padding:6px 14px;font-size:15px">변경</a></div>
      <a class="btn primary block" href="#/check" style="margin-top:16px">건강확인 시작</a>` : `<h3>대상자를 선택하세요</h3><p class="muted">등록된 주민을 고르거나 새로 등록합니다.</p><a class="btn primary block" href="#/subjects" style="margin-top:14px">대상자 선택·등록</a>`}
    </div>
    <div class="grid g3"><div class="kpi"><div class="k">대상자</div><div class="v">${subjects.all().length}<small>명</small></div></div><div class="kpi"><div class="k">평가</div><div class="v">${all.length}<small>건</small></div></div><div class="kpi"><div class="k">케어플랜</div><div class="v">${plans.all().length}<small>건</small></div></div></div>
    ${(() => { const g = sync.get(), n = sync.pending(); return g.url ? `<div class="card row" style="margin-top:14px">${domIcon('function')}<div style="flex:1"><b style="font-size:17px">구글 시트 전송</b><div class="muted" id="hsyncst">보낼 기록 ${n}건 · 마지막 ${g.last ? fmtDate(g.last, true) : '-'}${g.lastError ? ' · 오류 있음' : ''}</div></div><button class="btn teal" id="hsync" style="flex:none;min-height:38px;padding:6px 14px">지금 보내기</button></div>` : `<a class="card row" href="#/settings" style="color:inherit;margin-top:14px">${domIcon('function')}<div style="flex:1"><b style="font-size:17px">구글 시트 연동하기</b><div class="muted">설정에서 웹 앱 URL과 토큰을 넣으면 기록이 시트로 전송됩니다</div></div>${CHEV}</a>`; })()}
    <a class="card row" href="#/learn" style="color:inherit;margin-top:14px">${domIcon('mood')}<div style="flex:1"><b style="font-size:17px">주민 건강 교육 자료실</b><div class="muted">낙상, 혈압, 구강, 영양 등 ${TOPICS.length}개 안내문</div></div>${CHEV}</a>
    <div class="sechead"><h3>진행 흐름</h3></div>
    <div class="flow">${TABS.map(([id, n, ic], i) => `<a href="#/${id}"><span class="ico" style="background:${['linear-gradient(180deg,#5ac8fa,#0071e3)','linear-gradient(180deg,#ff6961,#ff3b30)','linear-gradient(180deg,#ffb340,#ff7a00)','linear-gradient(180deg,#66e28a,#34c759)','linear-gradient(180deg,#7d7aff,#5856d6)'][i]}">${ic}</span><div style="flex:1"><div class="tt">${n}</div><div class="dd">${desc[i]}</div></div>${CHEV}</a>`).join('')}</div>
    <p class="muted" style="margin-top:24px;font-size:13px">건강관리·교육·선별 목적의 도구이며 진단이나 치료를 대신하지 않습니다. 모든 결과는 면허를 가진 지도교수가 확인합니다. 데이터는 이 기기에 저장되고, 연동하면 내 구글 시트로도 전송됩니다.</p>
  </div>`;
  const hs = $('#hsync');
  if (hs) hs.onclick = async () => { hs.disabled = true; hs.textContent = '보내는 중'; try { const r = await flush(); toast(sync.get().lastError ? '전송 오류: ' + sync.get().lastError : `${r.sent}건 전송했습니다`); } catch (e) { toast('전송 실패: 인터넷 연결을 확인하세요'); } home(); };
}

/* ---------- subjects ---------- */
function subjectList() {
  const list = subjects.all().sort((a, b) => (b.updatedAt || b.createdAt) - (a.updatedAt || a.createdAt));
  const cur = current.get();
  view.innerHTML = `<div class="wrap"><div class="eyebrow">대상자</div><h1>대상자 관리</h1>
    <div class="row" style="margin:14px 0"><input class="input" id="q" placeholder="코드·이름 검색" style="flex:1"><a class="btn primary" href="#/subject/new" style="flex:none">+ 등록</a></div>
    <div class="card list" id="lst">${list.length ? '' : '<p class="muted">등록된 대상자가 없습니다.</p>'}</div></div>`;
  const draw = q => {
    const f = list.filter(s => !q || (s.code + ' ' + (s.name || '')).toLowerCase().includes(q.toLowerCase()));
    $('#lst').innerHTML = f.map(s => {
      const n = results.bySubject(s.id).length, age = ageOf(s);
      return `<div class="it"><div class="grow"><div class="ttl">${esc(s.code)}${s.name ? ' · ' + esc(s.name) : ''} ${s.id === cur ? '<span class="badge lv-ok">선택됨</span>' : ''}</div><div class="sub">${AGE_LABEL[ageGroupOf(age)] || '-'} · ${age ?? '-'}세 · ${SEX_LABEL[s.sex] || '-'} · 평가 ${n}건${s.site ? ' · ' + esc(s.site) : ''}</div></div><a class="btn ghost" href="#/subject/${s.id}" style="min-height:38px;padding:6px 10px">수정</a><button class="btn teal" data-pick="${s.id}" style="min-height:38px;padding:6px 12px">선택</button></div>`;
    }).join('') || (list.length ? '<p class="muted">검색 결과가 없습니다.</p>' : '<p class="muted">등록된 대상자가 없습니다.</p>');
    $$('[data-pick]').forEach(b => b.onclick = () => { current.set(b.dataset.pick); updateTop(); toast('대상자를 선택했습니다'); location.hash = '#/check'; });
  };
  draw('');
  $('#q').oninput = e => draw(e.target.value.trim());
}

function subjectForm(id) {
  const s = id === 'new' ? { sex: '', consent: false } : subjects.get(id);
  if (!s) { location.hash = '#/subjects'; return; }
  const yr = new Date().getFullYear();
  view.innerHTML = `<div class="wrap"><div class="eyebrow">대상자</div><h1>${id === 'new' ? '새 대상자 등록' : '대상자 정보 수정'}</h1>
    <div class="card" style="margin-top:14px">
      <label class="field"><span>식별 코드 (필수)</span><input class="input" id="code" value="${esc(s.code || '')}" placeholder="예: SCV-0012"></label>
      <label class="field"><span>이름 또는 이니셜 (선택, 실명 대신 이니셜 권장)</span><input class="input" id="name" value="${esc(s.name || '')}"></label>
      <div class="grid g2"><label class="field"><span>출생 연도</span><input class="input" id="by" type="number" inputmode="numeric" min="1900" max="${yr}" value="${esc(s.birthYear || '')}"></label>
      <label class="field"><span>성별</span><select class="input" id="sex"><option value="">선택</option><option value="M" ${s.sex === 'M' ? 'selected' : ''}>남</option><option value="F" ${s.sex === 'F' ? 'selected' : ''}>여</option></select></label></div>
      <label class="field"><span>활동 거점 (선택)</span><input class="input" id="site" value="${esc(s.site || settings.get().site || '')}" placeholder="예: 스마트케어빌리지"></label>
      <label class="field"><span>보호자·연락 메모 (선택)</span><textarea class="input" id="memo">${esc(s.memo || '')}</textarea></label>
      <div class="infobox">건강정보는 민감정보입니다. 수집·이용 목적(지역사회 건강관리 교육 실습과 의뢰 연계), 보관 기간, 거부 권리를 설명하고 서면 동의를 받은 뒤 체크합니다. 연구에 쓰려면 IRB 승인과 별도 연구 동의가 필요합니다.</div>
      <label class="row" style="margin:8px 0"><input type="checkbox" id="consent" ${s.consent ? 'checked' : ''}> <span>개인정보·민감정보 수집·이용 동의를 받았습니다 (필수)</span></label>
      <label class="row" style="margin:8px 0"><input type="checkbox" id="research" ${s.research ? 'checked' : ''}> <span>연구 활용 동의를 받았습니다 (선택)</span></label>
      <div id="err"></div>
      <button class="btn primary block" id="save" style="margin-top:8px">저장하고 선택</button>
      ${id !== 'new' ? '<button class="btn danger block" id="del" style="margin-top:8px">대상자와 모든 기록 삭제</button>' : ''}
    </div></div>`;
  $('#save').onclick = () => {
    const code = $('#code').value.trim(), by = Number($('#by').value), sex = $('#sex').value;
    const errs = [];
    if (!code) errs.push('식별 코드'); if (!by || by < 1900 || by > yr) errs.push('출생 연도'); if (!sex) errs.push('성별'); if (!$('#consent').checked) errs.push('수집·이용 동의');
    if (errs.length) { $('#err').innerHTML = `<div class="riskbox">확인해 주세요: ${errs.join(', ')}</div>`; return; }
    const saved = subjects.save({ ...s, code, name: $('#name').value.trim(), birthYear: by, sex, site: $('#site').value.trim(), memo: $('#memo').value.trim(), consent: true, research: $('#research').checked, updatedAt: Date.now() });
    current.set(saved.id); updateTop(); toast('저장했습니다'); location.hash = '#/check';
  };
  if ($('#del')) $('#del').onclick = () => { if (confirm('이 대상자의 모든 평가·계획·사진이 삭제됩니다. 계속할까요?')) { subjects.remove(id); updateTop(); location.hash = '#/subjects'; } };
}

/* ---------- check ---------- */
let checkMode = null;

function pathHtml(latest, ctx, compact) {
  const plan = planOf(latest.intake);
  const okAge = id => MOD[id]?.ages.includes(ctx.group);
  plan.required = plan.required.filter(okAge); plan.optional = plan.optional.filter(okAge);
  if (!latest.intake) return `<div class="card"><h3>맞춤 검사 경로</h3><p class="muted">통합 문진을 하면 응답에 맞춰 어떤 검사를 하면 좋을지 추천해 드립니다.</p><a class="btn primary block" href="#/run/intake" style="margin-top:8px">통합 문진 하기</a></div>`;
  const reqDone = plan.required.filter(id => latest[id]).length;
  const nextReq = plan.required.find(id => !latest[id]);
  const chip = id => `<a class="chip ${latest[id] ? 'done' : ''}" href="#/run/${id}">${latest[id] ? '✓ ' : ''}${esc(MOD[id].title)}</a>`;
  const sources = [...new Set(plan.edges.map(e => e.from))];
  const cardOf = src => {
    const es = plan.edges.filter(e => e.from === src && MOD[e.to] && okAge(e.to));
    const req = [...new Set(es.filter(e => e.kind === 'req').map(e => e.to))];
    const opt = [...new Set(es.filter(e => e.kind !== 'req' && !req.includes(e.to)).map(e => e.to))];
    if (!req.length && !opt.length) return '';
    const combo = src.includes('+'), base = src === 'base';
    const title = base ? '연령대 기본 검사' : src === 'old' ? '이전 문진 추천' : combo ? (plan.combos.find(c => c.id === src)?.why || src) : (TRIAGE.find(t => t.id === src)?.short || src);
    const allDone = req.length && req.every(id => latest[id]);
    return `<div class="rcard ${combo ? 'combo' : base ? 'base' : ''}">
      <div class="rhead">${combo ? '⚠ ' : ''}<b>${esc(title)}</b>${plan.srcWhy?.[src] ? `<span class="muted" style="font-size:12.5px">${esc(plan.srcWhy[src])}</span>` : ''}${allDone ? '<span class="badge lv-ok">완료</span>' : ''}</div>
      ${req.length ? `<div class="rrow"><span class="rlab req">${combo ? '함께 추천' : '추천'}</span><div class="chips">${req.map(chip).join('')}</div></div>` : ''}
      ${opt.length ? `<details class="rrow"><summary><span class="rlab opt">고려</span><span class="muted">▸ ${opt.length}개 더보기</span></summary><div class="chips" style="margin-top:6px">${opt.map(chip).join('')}</div></details>` : ''}
    </div>`;
  };
  const order = [...sources.filter(x => x === 'base'), ...sources.filter(x => x !== 'base' && !x.includes('+')), ...sources.filter(x => x.includes('+'))];
  return `<div class="card"><div class="row" style="justify-content:space-between"><h3>맞춤 검사 경로</h3><span class="muted" style="font-size:13px">추천 ${reqDone}/${plan.required.length} 완료</span></div>
    <div class="bar" style="margin:8px 0 12px"><i style="width:${plan.required.length ? reqDone / plan.required.length * 100 : 0}%"></i></div>
    ${plan.sections?.length ? `<div class="secgrid">${plan.sections.map(x => `<div class="secpill ${x.hits.length ? 'hit' : ''}"><b>${esc(x.name)}</b><span>${x.hits.length ? '살펴보기' : '양호'}</span></div>`).join('')}</div><div class="muted" style="font-size:12.5px;margin:6px 0 10px">1단계 통합 선별 결과 · 살펴보기 영역에 맞는 검사를 추천합니다 · 최종 판단은 현장에서</div>` : ''}
    <div class="rcards">${order.map(cardOf).join('')}</div>
    ${nextReq ? `<a class="btn primary block" href="#/run/${nextReq}" style="margin-top:12px">다음 추천 검사: ${esc(MOD[nextReq].title)} ▶</a>` : plan.required.length ? '<div class="infobox" style="margin-top:12px">추천 검사를 모두 마쳤습니다. 필요하면 고려 검사를 더 하고 건강지도로 넘어갑니다.</div>' : ''}</div>`;
}
function check() {
  const s = curSubject();
  if (!s) return needSubject('건강확인');
  const ctx = ctxOf(s), latest = latestByModule(s.id);
  const plan0 = planOf(latest.intake), reqSet = new Set(plan0.required), optSet = new Set(plan0.optional);
  const rec = new Set([...reqSet, ...optSet]);
  const mods = MODULES.filter(m => m.ages.includes(ctx.group));
  if (!checkMode) checkMode = latest.intake ? 'path' : 'domain';
  const card = m => {
    const r = latest[m.id];
    return `<a class="mod ${reqSet.has(m.id) ? 'rec' : ''}" href="#/run/${m.id}">${r ? `<span class="done">${badge(maxLevel(r.flags))}</span>` : ''}${domIcon(modDomain(m))}<div><div class="t">${esc(m.title)}</div><div class="d">${esc(m.desc)}</div></div><div class="meta">${reqSet.has(m.id) ? '<span class="tag req">추천</span>' : optSet.has(m.id) ? '<span class="tag opt">고려</span>' : ''}<span class="tag">${m.sensor}</span><span class="tag">${m.min}분</span>${r ? `<span class="tag">${fmtDate(r.time).slice(5)}</span>` : ''}</div></a>`;
  };
  let body = '';
  if (checkMode === 'domain') {
    const groups = [['intake', '통합 문진', mods.filter(m => m.id === 'intake')]].concat(Object.entries(DOMAINS).map(([d, v]) => [d, v.name, mods.filter(m => m.id !== 'intake' && m.domains[0] === d)]));
    body = groups.filter(g => g[2].length).map(([d, n, list]) => `<div class="sechead"><h3>${n}</h3><span class="muted" style="font-size:13px">${d === 'intake' ? '' : DOMAINS[d].icf.split(',')[0]}</span></div><div class="grid g-auto">${list.map(card).join('')}</div>`).join('');
  } else if (checkMode === 'dept') {
    body = Object.entries(DEPTS).map(([d, n]) => { const list = mods.filter(m => m.dept[0] === d); return list.length ? `<div class="sechead"><h3>${n}</h3></div><div class="grid g-auto">${list.map(card).join('')}</div>` : ''; }).join('');
  } else {
    body = pathHtml(latest, ctx);
  }
  const doneN = mods.filter(m => latest[m.id]).length;
  view.innerHTML = `<div class="wrap"><div class="eyebrow">1단계 · 건강확인</div><h1>${esc(s.code)} 님 평가</h1>
    <p class="lead">${AGE_LABEL[ctx.group]} 대상 ${mods.length}개 항목 중 ${doneN}개 완료. 파란 테두리는 통합 문진에서 추천된 검사입니다. 실제 검사 여부는 현장에서 판단합니다.</p>
    ${!latest.intake ? `<a class="btn teal block" href="#/run/intake" style="margin-bottom:12px">통합 문진부터 시작</a>` : ''}
    <div class="seg"><button data-m="path" class="${checkMode === 'path' ? 'on' : ''}">맞춤 경로 ${reqSet.size ? reqSet.size : ''}</button><button data-m="domain" class="${checkMode === 'domain' ? 'on' : ''}">영역별</button><button data-m="dept" class="${checkMode === 'dept' ? 'on' : ''}">학과별</button></div>
    ${body}
    <a class="btn primary block" href="#/map" style="margin-top:16px">건강지도 보기</a></div>`;
  $$('[data-m]').forEach(b => b.onclick = () => { checkMode = b.dataset.m; check(); });
}

/* ---------- run module ---------- */
async function runModule(id) {
  const s = curSubject();
  if (!s) return needSubject('건강확인');
  const m = MOD[id];
  if (!m) { location.hash = '#/check'; return; }
  const ctx = ctxOf(s);
  view.innerHTML = `<div class="wrap"><a href="#/check" style="font-size:17px;display:inline-block;margin-top:8px">‹ 건강확인</a>
    <div class="row" style="margin-top:14px;gap:12px">${domIcon(modDomain(m), 'lg')}<div><div class="eyebrow" style="margin:0">${m.dept.map(d => DEPTS[d]).join(' · ')}</div><h1 style="font-size:28px">${esc(m.title)}</h1></div></div>
    <p class="lead">${esc(s.code)} · ${AGE_LABEL[ctx.group]} ${ctx.age}세 · ${SEX_LABEL[s.sex]}</p>
    ${!m.ages.includes(ctx.group) ? '<div class="warnbox">이 연령대에 권장되지 않는 항목입니다.</div>' : ''}
    <div id="mod"></div></div>`;
  const box = $('#mod');
  ctx.save = async r => {
    const extra = {};
    if (r.image) { const pid = uid(); try { await photos.put({ id: pid, subjectId: s.id, view: id, data: r.image, time: Date.now() }); extra.photoIds = [pid]; } catch (e) {} }
    const { image, ...rest } = r;
    const rec = results.add({ subjectId: s.id, moduleId: id, ...rest, ...extra });
    if (cleanupFn) { try { cleanupFn(); } catch (e) {} cleanupFn = null; }
    location.hash = '#/result/' + rec.id;
  };
  if (m.kind === 'form') { runForm(id, box, ctx); return; }
  try {
    const mod = await import(`./mods/${id}.js`);
    const c = await mod.run(box, ctx);
    if (typeof c === 'function') cleanupFn = c;
  } catch (e) {
    box.innerHTML = `<div class="riskbox">모듈을 불러오지 못했습니다: ${esc(e.message)}</div>`;
  }
}

async function resultView(rid) {
  const r = results.all().find(x => x.id === rid);
  if (!r) { location.hash = '#/check'; return; }
  const m = MOD[r.moduleId], s = subjects.get(r.subjectId), ctx = ctxOf(s);
  const latest = latestByModule(r.subjectId);
  const pl = planOf(latest.intake);
  const rec = [...pl.required, ...pl.optional].filter(x => !latest[x] && MOD[x]?.ages.includes(ctx.group)).slice(0, 4);
  const metrics = Object.entries(r.metrics || {}).filter(([k, v]) => v != null && typeof v !== 'object');
  view.innerHTML = `<div class="wrap"><div class="eyebrow">${esc(m.title)} 결과</div><h1>${esc(r.summary || '')}</h1>
    <p class="lead">${esc(s.code)} · ${fmtDate(r.time, true)} · 평가자 ${esc(r.assessor || '-')} · ${r.approved ? `<span class="badge lv-ok">승인 ${esc(r.approvedBy || '')}</span>` : '<a class="badge lv-warn" href="#/review">승인 대기</a>'}</p>
    ${r.alert ? `<div class="riskbox">${esc(r.alert)}</div>` : ''}
    <div class="card"><h3>판정</h3><div style="height:6px"></div><ul class="flags">${(r.flags || []).map(f => `<li>${badge(f.level)}<span>${esc(f.text)}${f.domain ? ` <span class="muted">· ${DOMAINS[f.domain]?.name}</span>` : ''}</span></li>`).join('') || '<li class="muted">판정 없음</li>'}</ul></div>
    ${metrics.length ? `<div class="card"><h3>측정값</h3><div class="scroll"><table class="t">${metrics.map(([k, v]) => `<tr><td>${esc(k)}</td><td class="n">${esc(v)}</td></tr>`).join('')}</table></div></div>` : ''}
    <div id="ph"></div>
    ${(() => { const ds = [...new Set((r.flags || []).filter(f => f.domain && (f.level === 'warn' || f.level === 'risk')).map(f => f.domain))]; const ts = ds.flatMap(topicsFor); return ts.length ? `<div class="card"><h3>함께 안내할 교육 자료</h3><div class="list">${ts.map(t => `<a class="it" href="#/learn/${t.id}">${domIcon(t.domain, 'sm')}<div class="grow"><div class="ttl">${esc(t.title)}</div></div>${CHEV}</a>`).join('')}</div></div>` : ''; })()}
    ${r.moduleId === 'intake' ? pathHtml(latest, ctx) : ''}
    ${r.moduleId !== 'intake' && rec.length ? `<div class="sechead"><h3>다음 검사</h3></div><div class="grid g2">${rec.map(x => `<a class="mod" href="#/run/${x}" style="min-height:auto"><div class="t">${esc(MOD[x].title)} ${pl.required.includes(x) ? '<span class="tag req">추천</span>' : '<span class="tag opt">고려</span>'}</div><div class="d">${esc(MOD[x].desc)}</div></a>`).join('')}</div>` : ''}
    <div class="row" style="margin-top:14px"><a class="btn ghost" href="#/check">다른 항목</a><a class="btn primary" href="#/map">건강지도</a></div>
    <button class="btn danger block" id="del" style="margin-top:10px">이 결과 삭제</button></div>`;
  $('#del').onclick = () => { if (confirm('이 결과를 삭제할까요?')) { results.remove(r.id); location.hash = '#/check'; } };
  if (r.photoIds?.length) {
    const imgs = [];
    for (const id of r.photoIds) { try { const p = await photos.get(id); if (p) imgs.push(p); } catch (e) {} }
    const prev = results.bySubject(r.subjectId).find(x => x.moduleId === r.moduleId && x.time < r.time && x.photoIds?.length);
    const pimgs = [];
    if (prev) for (const id of prev.photoIds) { try { const p = await photos.get(id); if (p) pimgs.push(p); } catch (e) {} }
    if (imgs.length) $('#ph').innerHTML = `<div class="card"><h3>사진${pimgs.length ? ' · 이전 기록과 비교' : ''}</h3>${pimgs.length ? `<div class="grid g2"><div><div class="muted" style="margin-bottom:6px">이전 ${fmtDate(prev.time)}</div><div class="photo-grid" style="grid-template-columns:1fr">${pimgs.map(p => `<div class="photo-slot"><img src="${p.data}" alt="">${esc(p.view)}</div>`).join('')}</div></div><div><div class="muted" style="margin-bottom:6px">이번 ${fmtDate(r.time)}</div><div class="photo-grid" style="grid-template-columns:1fr">${imgs.map(p => `<div class="photo-slot"><img src="${p.data}" alt="">${esc(p.view)}</div>`).join('')}</div></div></div>` : `<div class="photo-grid">${imgs.map(p => `<div class="photo-slot"><img src="${p.data}" alt="">${esc(p.view)}</div>`).join('')}</div>`}</div>`;
  }
}

/* ---------- map ---------- */
function mapView() {
  const s = curSubject();
  if (!s) return needSubject('건강지도');
  const ctx = ctxOf(s), ds = domainState(s.id, ctx.group);
  const cnt = { ok: 0, warn: 0, risk: 0, none: 0, note: 0 };
  Object.values(ds).forEach(d => cnt[d.level]++);
  const order = Object.keys(DOMAINS).sort((a, b) => (LEVELS[ds[b].level].rank) - (LEVELS[ds[a].level].rank));
  const R = 120, n = order.length;
  const radar = order.map((d, i) => {
    const a = -Math.PI / 2 + i * 2 * Math.PI / n, lv = ds[d].level;
    const rr = lv === 'risk' ? 1 : lv === 'warn' ? 0.66 : lv === 'ok' ? 0.33 : lv === 'note' ? 0.2 : 0;
    return { d, a, rr, lv };
  });
  const color = { risk: '#ff3b30', warn: '#ff9500', ok: '#34c759', note: '#8e8e93', none: '#c7c7cc' };
  const poly = radar.map(p => `${150 + Math.cos(p.a) * R * Math.max(p.rr, 0.06)},${150 + Math.sin(p.a) * R * Math.max(p.rr, 0.06)}`).join(' ');
  const svg = `<svg viewBox="0 0 300 300" style="width:100%;max-width:340px;display:block;margin:0 auto" role="img" aria-label="영역별 위험 수준 레이더">
    ${[0.33, 0.66, 1].map(k => `<circle cx="150" cy="150" r="${R * k}" fill="none" stroke="currentColor" stroke-opacity=".12"/>`).join('')}
    ${radar.map(p => `<line x1="150" y1="150" x2="${150 + Math.cos(p.a) * R}" y2="${150 + Math.sin(p.a) * R}" stroke="currentColor" stroke-opacity=".08"/>`).join('')}
    <polygon points="${poly}" fill="rgba(255,59,48,.10)" stroke="#ff3b30" stroke-width="1.5" stroke-linejoin="round"/>
    ${radar.map(p => `<circle cx="${150 + Math.cos(p.a) * R * Math.max(p.rr, 0.06)}" cy="${150 + Math.sin(p.a) * R * Math.max(p.rr, 0.06)}" r="4.5" fill="${color[p.lv]}"/><text x="${150 + Math.cos(p.a) * (R + 16)}" y="${150 + Math.sin(p.a) * (R + 16)}" font-size="10" font-weight="600" fill="currentColor" fill-opacity=".7" text-anchor="middle" dominant-baseline="middle">${esc(DOMAINS[p.d].name.split('(')[0].split('·')[0])}</text>`).join('')}
    <circle cx="150" cy="150" r="3" fill="currentColor"/>
  </svg>`;
  view.innerHTML = `<div class="wrap"><div class="eyebrow">2단계 · 건강지도</div><h1>${esc(s.code)} 님의 건강지도</h1>
    <p class="lead">영역별로 가장 최근 평가의 가장 높은 위험 수준을 보여 줍니다. 바깥쪽일수록 관리가 필요합니다.</p>
    <div class="card">${svg}
      <div class="grid g3" style="margin-top:10px"><div class="kpi"><div class="k">위험</div><div class="v" style="color:var(--risk)">${cnt.risk}</div></div><div class="kpi"><div class="k">주의</div><div class="v" style="color:var(--warn)">${cnt.warn}</div></div><div class="kpi"><div class="k">미평가</div><div class="v" style="color:var(--label2)">${cnt.none}</div></div></div></div>
    ${(() => { const c = composites(s); return c.length ? `<div class="sechead"><h3>학과 통합 지표</h3></div><div class="card">${c.map(x => `<div class="list"><div class="it">${domIcon(x.domain, 'sm')}<div class="grow"><div class="ttl">${x.name} <span style="font-weight:700">${esc(x.value)}</span></div><div class="sub">${esc(x.text)}</div><div class="sub" style="font-size:12px;opacity:.7">${esc(x.src)}</div></div>${badge(x.level)}</div></div>`).join('')}</div>` : ''; })()}
    <div class="sechead"><h3>영역별 상태</h3></div>
    <div class="grid" style="grid-template-columns:repeat(auto-fill,minmax(min(100%,320px),1fr))">${order.map(d => { const o = ds[d]; return `<div class="dom"><div class="hd">${domIcon(d, 'sm')}<span class="n">${DOMAINS[d].name}</span>${badge(o.level)}</div><div class="s">${o.flags.length ? o.flags.filter(f => f.level !== 'ok' || o.level === 'ok').slice(0, 3).map(f => esc(f.text)).join('<br>') : '아직 평가하지 않았습니다'}</div><div class="icf">ICF ${DOMAINS[d].icf}</div></div>`; }).join('')}</div>
    <div class="row" style="margin-top:14px"><a class="btn ghost" href="#/summary">통합 결과지</a><a class="btn primary" href="#/plan">맞춤계획 만들기</a></div></div>`;
}


function composites(s) {
  const L = latestByModule(s.id), M = id => L[id]?.metrics || null, out = [];
  const b = M('balance'), g = M('gait'), st = L.sts && L.sts.metrics.mode === '5x' ? L.sts.metrics : null;
  let bal = null, gs = null, cs = null;
  if (b && b.feetEOHold != null && b.semiHold != null && b.tandemHold != null) bal = (b.feetEOHold >= 10 ? 1 : 0) + (b.feetEOHold >= 10 && b.semiHold >= 10 ? 1 : 0) + (b.feetEOHold >= 10 && b.semiHold >= 10 ? (b.tandemHold >= 10 ? 2 : b.tandemHold >= 3 ? 1 : 0) : 0);
  if (g && g.speed) { const t = 4 / g.speed; gs = t <= 4.82 ? 4 : t <= 6.2 ? 3 : t <= 8.7 ? 2 : 1; }
  if (st) { const t = st.time; cs = t == null ? 0 : t <= 11.19 ? 4 : t <= 13.69 ? 3 : t <= 16.69 ? 2 : t <= 60 ? 1 : 0; }
  const parts = [bal, gs, cs];
  const sppb = parts.every(x => x != null) ? bal + gs + cs : null;
  if (parts.some(x => x != null)) out.push({ name: 'SPPB 신체수행', domain: 'mobility', value: sppb != null ? `${sppb}/12점` : `부분 ${parts.map((x, i) => x != null ? ['균형', '보행', '의자'][i] + ' ' + x : null).filter(Boolean).join(' · ')}`, level: sppb == null ? 'note' : sppb <= 6 ? 'risk' : sppb <= 9 ? 'warn' : 'ok', text: sppb == null ? '균형 3자세·보행속도·5회 일어서기를 모두 하면 총점이 계산됩니다' : sppb <= 9 ? '9점 이하: 신체수행 저하(AWGS 2019)' : '정상 범위', src: '균형 · 보행속도 · 의자 일어서기' });
  if (['adult', 'older'].includes(ageGroupOf(ageOf(s)))) {
    const grip = M('grip')?.max, calf = M('anthro')?.calf, sf = M('sarcf')?.score;
    const lowGrip = grip != null ? grip < (s.sex === 'M' ? 28 : 18) : null;
    const lowPerf = (st && st.time != null && st.time >= 12) || (g && g.speed < 1.0) || (sppb != null && sppb <= 9) || (st && st.time == null) ? true : (st || g || sppb != null) ? false : null;
    const caseF = (calf != null && calf < (s.sex === 'M' ? 34 : 33)) || (sf != null && sf >= 4);
    if (grip != null || lowPerf != null || calf != null || sf != null) {
      const possible = lowGrip || lowPerf;
      out.push({ name: '근감소증 선별', domain: 'strength', value: possible ? '근감소증 가능' : (lowGrip === false && lowPerf === false ? '해당 없음' : '평가 필요'), level: possible ? (lowGrip && lowPerf ? 'risk' : 'warn') : (lowGrip === false && lowPerf === false ? 'ok' : 'note'), text: `선별 ${caseF ? '양성' : calf != null || sf != null ? '음성' : '미시행'} · 근력 ${lowGrip == null ? '미측정' : lowGrip ? '저하' : '정상'} · 신체수행 ${lowPerf == null ? '미측정' : lowPerf ? '저하' : '정상'}${possible ? ' → 근육량 측정(BIA·DXA) 의뢰 검토' : ''}`, src: '악력 · 종아리둘레·SARC-F · 일어서기·보행' });
    }
    const f = M('fall'), t = M('tug'), risk = [];
    if (f?.falls >= 1) risk.push(`낙상 ${f.falls}회`);
    if (f?.fear) risk.push('낙상 두려움');
    if (t?.time != null && t.time >= 12) risk.push(`TUG ${t.time}초`);
    if (b?.tandemHold != null && b.tandemHold < 10) risk.push('탠덤 10초 미만');
    if (b?.oneLegBest != null && b.oneLegBest < 5) risk.push('한발서기 5초 미만');
    if (M('meds')?.n >= 5) risk.push('다약제');
    if (M('vision')?.best > 0.3) risk.push('시력 저하');
    if (f || t || b) out.push({ name: '낙상 위험 종합', domain: 'safety', value: `위험 요인 ${risk.length}개`, level: risk.length >= 3 ? 'risk' : risk.length ? 'warn' : 'ok', text: risk.join(' · ') || '확인된 위험 요인 없음', src: '낙상 이력 · TUG · 균형 · 복용약 · 시력' });
  }
  return out;
}

/* ---------- plan ---------- */
function addWeeks(w) { const d = new Date(); d.setDate(d.getDate() + w * 7); return d.toISOString().slice(0, 10); }

function buildPlanItems(s) {
  const ds = domainState(s.id);
  return Object.entries(ds).filter(([, o]) => o.level === 'warn' || o.level === 'risk').sort((a, b) => LEVELS[b[1].level].rank - LEVELS[a[1].level].rank).map(([d, o]) => {
    const t = PLAN_TEMPLATES[d];
    return { id: uid(), domain: d, level: o.level, problem: o.flags.filter(f => f.level === 'warn' || f.level === 'risk').map(f => f.text).join(' / '), dept: t.dept, goal: t.goal, iv: t.iv, referral: o.level === 'risk', refText: t.ref, due: addWeeks(t.weeks[o.level]), status: 'open' };
  });
}

function planView() {
  const s = curSubject();
  if (!s) return needSubject('맞춤계획');
  let p = plans.bySubject(s.id)[0];
  const st = settings.get();
  if (!p) {
    view.innerHTML = `<div class="wrap"><div class="eyebrow">3단계 · 맞춤계획</div><h1>${esc(s.code)} 님 맞춤계획</h1><p class="lead">건강지도에서 주의·위험으로 나온 영역으로 다학제 문제 목록을 만듭니다.</p><button class="btn primary block" id="gen">건강지도에서 계획 만들기</button></div>`;
    $('#gen').onclick = () => { const items = buildPlanItems(s); if (!items.length) { toast('주의·위험 영역이 없습니다'); } plans.save({ subjectId: s.id, items, confirmed: false, author: st.assessor }); planView(); };
    return;
  }
  const locked = p.confirmed;
  view.innerHTML = `<div class="wrap"><div class="eyebrow">3단계 · 맞춤계획</div><h1>${esc(s.code)} 님 맞춤계획</h1>
    <p class="lead">${fmtDate(p.createdAt)} 작성 · ${locked ? `지도교수 ${esc(p.supervisor)} 확인 (${fmtDate(p.confirmedAt)})` : '작성 중'}</p>
    ${p.items.length ? '' : '<div class="infobox">주의·위험 영역이 없어 문제 목록이 비어 있습니다. 건강 유지 교육 위주로 관리합니다.</div>'}
    <div id="items">${p.items.map((it, i) => `
      <div class="card" data-i="${i}">
        <div class="row" style="gap:12px">${domIcon(it.domain)}<h3 style="margin:0;flex:1">${DOMAINS[it.domain].name}</h3>${badge(it.level)}</div>
        <p class="muted" style="margin:6px 0 10px">${esc(it.problem)}</p>
        <label class="field"><span>담당 학과</span><select class="input" data-f="dept" ${locked ? 'disabled' : ''}>${Object.entries(DEPTS).map(([k, n]) => `<option value="${k}" ${k === it.dept ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
        <label class="field"><span>목표</span><textarea class="input" data-f="goal" ${locked ? 'disabled' : ''}>${esc(it.goal)}</textarea></label>
        <label class="field"><span>중재·교육</span><textarea class="input" data-f="iv" ${locked ? 'disabled' : ''}>${esc(it.iv)}</textarea></label>
        <label class="row" style="margin-bottom:6px"><input type="checkbox" data-f="referral" ${it.referral ? 'checked' : ''} ${locked ? 'disabled' : ''}> <span>외부 기관 의뢰 필요</span></label>
        ${topicsFor(it.domain).length ? `<div class="row noprint" style="gap:6px;margin-bottom:12px">${topicsFor(it.domain).map(t => `<a class="tag blue" href="#/learn/${t.id}">교육: ${esc(t.title)}</a>`).join('')}</div>` : ''}
        <label class="field"><span>의뢰 기준·기관</span><textarea class="input" data-f="refText" ${locked ? 'disabled' : ''}>${esc(it.refText)}</textarea></label>
        <div class="grid g2"><label class="field"><span>재평가일</span><input class="input" type="date" data-f="due" value="${esc(it.due)}" ${locked ? 'disabled' : ''}></label>
        <label class="field"><span>상태</span><select class="input" data-f="status"><option value="open" ${it.status === 'open' ? 'selected' : ''}>진행 중</option><option value="done" ${it.status === 'done' ? 'selected' : ''}>목표 달성</option><option value="referred" ${it.status === 'referred' ? 'selected' : ''}>의뢰 완료</option><option value="stopped" ${it.status === 'stopped' ? 'selected' : ''}>중단</option></select></label></div>
      </div>`).join('')}</div>
    ${!locked ? `<div class="card"><h3>지도교수 확인</h3><p class="muted">학생이 작성한 계획은 면허를 가진 지도교수가 확인해야 확정됩니다.</p>
      <label class="field" style="margin-top:8px"><span>지도교수 성명</span><input class="input" id="sup" value="${esc(st.supervisor || '')}"></label>
      <label class="row"><input type="checkbox" id="supok"> <span>위 계획을 검토하고 확인했습니다</span></label></div>` : ''}
    <div id="err"></div>
    <div class="row noprint"><button class="btn ghost" id="save">${locked ? '상태 저장' : '임시 저장'}</button>${!locked ? '<button class="btn primary" id="confirm">확정</button>' : ''}</div>
    <div class="row noprint" style="margin-top:8px"><button class="btn line" id="print">인쇄·PDF</button><button class="btn line" id="copy">주민 안내문 복사</button></div>
    <button class="btn ghost block noprint" id="regen" style="margin-top:8px">새 계획 만들기(최신 건강지도 반영)</button></div>`;
  const collect = () => {
    $$('#items [data-i]').forEach(card => {
      const it = p.items[Number(card.dataset.i)];
      card.querySelectorAll('[data-f]').forEach(el => { it[el.dataset.f] = el.type === 'checkbox' ? el.checked : el.value; });
    });
  };
  $('#save').onclick = () => { collect(); plans.save(p); toast('저장했습니다'); };
  if ($('#confirm')) $('#confirm').onclick = () => {
    collect();
    const sup = $('#sup').value.trim();
    if (!sup || !$('#supok').checked) { $('#err').innerHTML = '<div class="riskbox">지도교수 성명을 입력하고 확인에 체크해 주세요.</div>'; return; }
    p.confirmed = true; p.supervisor = sup; p.confirmedAt = Date.now(); plans.save(p); toast('계획을 확정했습니다'); planView();
  };
  $('#print').onclick = () => window.print();
  $('#copy').onclick = () => copy(residentLetter(s, p));
  $('#regen').onclick = () => { if (confirm('최신 건강지도로 새 계획을 만듭니다. 기존 계획은 기록으로 남습니다.')) { plans.save({ subjectId: s.id, items: buildPlanItems(s), confirmed: false, author: st.assessor }); planView(); } };
}

function residentLetter(s, p) {
  const lines = [`[광주보건대학교 Vital OnCare 건강관리 안내]`, `${s.name || s.code} 님, 오늘 건강확인에 참여해 주셔서 감사합니다.`, ''];
  if (!p.items.length) lines.push('이번 확인에서 특별히 관리가 필요한 영역은 없었습니다. 지금처럼 꾸준히 움직이고 골고루 드세요.');
  p.items.forEach((it, i) => {
    lines.push(`${i + 1}. ${DOMAINS[it.domain].name}`);
    lines.push(`  · 목표: ${it.goal}`);
    lines.push(`  · 실천: ${it.iv}`);
    if (it.referral) lines.push(`  · 병원·기관 방문 권유: ${it.refText}`);
    lines.push(`  · 다음 확인 예정일: ${it.due}`);
  });
  lines.push('', '이 안내는 건강관리 참고용이며 진단이 아닙니다. 불편한 증상이 있으면 가까운 의료기관을 방문하세요.');
  return lines.join('\n');
}

/* ---------- track ---------- */
function trackView() {
  const s = curSubject();
  const today = new Date().toISOString().slice(0, 10);
  const dueAll = [];
  for (const p of plans.all()) { const sub = subjects.get(p.subjectId); if (!sub) continue; for (const it of p.items) if (it.status === 'open') dueAll.push({ sub, it, p }); }
  dueAll.sort((a, b) => a.it.due.localeCompare(b.it.due));
  const dueHtml = dueAll.slice(0, 12).map(({ sub, it }) => `<div class="it"><div class="grow"><div class="ttl">${esc(sub.code)} · ${DOMAINS[it.domain].name}</div><div class="sub">재평가 ${it.due} · ${DEPTS[it.dept]}</div></div>${it.due < today ? '<span class="badge lv-risk">지남</span>' : it.due <= addWeeks(1) ? '<span class="badge lv-warn">1주 이내</span>' : '<span class="badge lv-none">예정</span>'}<button class="btn ghost" data-go="${sub.id}" style="min-height:36px;padding:6px 10px">열기</button></div>`).join('');
  if (!s) {
    view.innerHTML = `<div class="wrap"><div class="eyebrow">4단계 · 지속관리</div><h1>재평가 일정</h1><div class="card list" style="margin-top:12px">${dueHtml || '<p class="muted">예정된 재평가가 없습니다.</p>'}</div><a class="btn primary block" href="#/subjects">대상자 선택</a></div>`;
  } else {
    const rs = results.bySubject(s.id);
    const trend = MODULES.filter(m => m.key).map(m => {
      const list = rs.filter(r => r.moduleId === m.id).reverse();
      if (!list.length) return null;
      const vals = list.map(r => typeof r.metrics?.[m.key.m] === 'number' ? r.metrics[m.key.m] : null);
      const last = vals[vals.length - 1], prev = vals.length > 1 ? vals[vals.length - 2] : null;
      let arrow = '';
      if (last != null && prev != null && m.key.better !== 'none' && m.key.better !== 'auto') { const better = m.key.better === 'higher' ? last > prev : last < prev; arrow = last === prev ? '<span class="badge lv-none">변화 없음</span>' : better ? '<span class="badge lv-ok">개선</span>' : '<span class="badge lv-warn">악화</span>'; }
      return { m, vals, last, arrow, n: list.length };
    }).filter(Boolean);
    view.innerHTML = `<div class="wrap"><div class="eyebrow">4단계 · 지속관리</div><h1>${esc(s.code)} 님 변화 추적</h1>
      <p class="lead">같은 항목을 다시 평가하면 변화가 자동으로 그려집니다.</p>
      <div class="sechead"><h3>핵심 지표</h3></div>
      ${trend.length ? `<div class="grid g2">${trend.map((t, i) => `<div class="card" style="margin:0;padding:16px"><div class="row" style="gap:8px">${domIcon(modDomain(t.m), 'sm')}<span style="font-weight:600;font-size:15px;flex:1">${esc(t.m.key.label)}</span></div><div style="font-size:30px;font-weight:700;letter-spacing:-.035em;margin-top:8px">${t.last ?? '-'} <small class="muted">${esc(t.m.key.unit)}</small></div>${t.arrow}<canvas class="spark" data-sp="${i}"></canvas><div class="muted">${t.n}회 측정</div></div>`).join('')}</div>` : '<div class="card"><p class="muted">아직 기록이 없습니다.</p></div>'}
      <div class="sechead"><h3>전체 재평가 일정</h3></div><div class="card list">${dueHtml || '<p class="muted">예정된 재평가가 없습니다.</p>'}</div>
      <div class="sechead"><h3>평가 기록</h3></div>
      <div class="card list">${rs.map(r => `<a class="it" href="#/result/${r.id}">${MOD[r.moduleId] ? domIcon(modDomain(MOD[r.moduleId]), 'sm') : ''}<div class="grow"><div class="ttl">${esc(MOD[r.moduleId]?.title || r.moduleId)}</div><div class="sub">${fmtDate(r.time, true)} · ${esc(r.summary || '')}</div></div>${badge(maxLevel(r.flags))}${CHEV}</a>`).join('') || '<p class="muted">기록이 없습니다.</p>'}</div></div>`;
    trend.forEach((t, i) => { const c = $(`[data-sp="${i}"]`); if (c) sparkline(c, t.vals); });
  }
  $$('[data-go]').forEach(b => b.onclick = () => { current.set(b.dataset.go); updateTop(); location.hash = '#/map'; });
}

/* ---------- report ---------- */
let period = 'all';
function inPeriod(t) {
  if (period === 'all') return true;
  const d = new Date(t), n = new Date();
  if (period === 'month') return d.getFullYear() === n.getFullYear() && d.getMonth() === n.getMonth();
  if (period === 'year') return d.getFullYear() === n.getFullYear();
  return true;
}

function reportData() {
  const rs = results.all().filter(r => inPeriod(r.time));
  const subIds = new Set(rs.map(r => r.subjectId));
  const subs = subjects.all().filter(s => subIds.has(s.id));
  const ps = plans.all().filter(p => inPeriod(p.createdAt));
  const byAge = Object.fromEntries(AGES.map(a => [a, 0]));
  subs.forEach(s => { const g = ageGroupOf(ageOf(s)); if (g) byAge[g]++; });
  const byDept = Object.fromEntries(Object.keys(DEPTS).map(d => [d, 0]));
  rs.forEach(r => { const m = MOD[r.moduleId]; if (m) byDept[m.dept[0]]++; });
  const byMod = {};
  rs.forEach(r => byMod[r.moduleId] = (byMod[r.moduleId] || 0) + 1);
  const dom = {};
  for (const sid of subIds) {
    const ds = domainState(sid);
    for (const [d, o] of Object.entries(ds)) { if (o.level === 'none') continue; dom[d] = dom[d] || { n: 0, warn: 0, risk: 0 }; dom[d].n++; if (o.level === 'warn') dom[d].warn++; if (o.level === 'risk') dom[d].risk++; }
  }
  const items = ps.flatMap(p => p.items.map(it => ({ ...it, subjectId: p.subjectId, createdAt: p.createdAt })));
  const referrals = items.filter(i => i.referral).length;
  const followed = items.filter(it => results.all().some(r => r.subjectId === it.subjectId && r.time > it.createdAt && (r.flags || []).some(f => f.domain === it.domain))).length;
  const sensorN = rs.filter(r => MOD[r.moduleId]?.kind === 'sensor').length;
  const comp = { sppbLow: 0, sppbN: 0, sarco: 0, sarcoN: 0, fallHigh: 0, fallN: 0 };
  subs.forEach(s => composites(s).forEach(c => { if (c.name.startsWith('SPPB') && c.level !== 'note') { comp.sppbN++; if (c.level !== 'ok') comp.sppbLow++; } if (c.name.startsWith('근감소') && c.level !== 'note') { comp.sarcoN++; if (c.level !== 'ok') comp.sarco++; } if (c.name.startsWith('낙상')) { comp.fallN++; if (c.level === 'risk') comp.fallHigh++; } }));
  const byAssessor = {};
  rs.forEach(r => { const k = (r.assessor || '미입력') + '|' + (r.dept || '') + '|' + (r.role || ''); byAssessor[k] = byAssessor[k] || { n: 0, ok: 0, subs: new Set() }; byAssessor[k].n++; if (r.approved) byAssessor[k].ok++; byAssessor[k].subs.add(r.subjectId); });
  const approved = rs.filter(r => r.approved).length;
  return { byAssessor, approved, comp, rs, subs, ps, byAge, byDept, byMod, dom, items, referrals, followed, sensorN, depts: Object.values(byDept).filter(Boolean).length };
}

function reportView() {
  const d = reportData();
  const maxDept = Math.max(1, ...Object.values(d.byDept));
  view.innerHTML = `<div class="wrap"><div class="eyebrow">5단계 · 성과보고</div><h1>Vital OnCare 성과</h1>
    <div class="seg" style="margin-top:12px"><button data-p="all" class="${period === 'all' ? 'on' : ''}">전체</button><button data-p="year" class="${period === 'year' ? 'on' : ''}">올해</button><button data-p="month" class="${period === 'month' ? 'on' : ''}">이번 달</button></div>
    <div class="grid g3"><div class="kpi"><div class="k">참여 주민</div><div class="v">${d.subs.length}<small>명</small></div></div><div class="kpi"><div class="k">평가</div><div class="v">${d.rs.length}<small>건</small></div></div><div class="kpi"><div class="k">휴대폰 측정</div><div class="v">${d.sensorN}<small>건</small></div></div>
    <div class="kpi"><div class="k">참여 학과</div><div class="v">${d.depts}<small>개</small></div></div><div class="kpi"><div class="k">케어플랜(확정)</div><div class="v">${d.ps.length}<small>(${d.ps.filter(p => p.confirmed).length})</small></div></div><div class="kpi"><div class="k">외부 의뢰</div><div class="v">${d.referrals}<small>건</small></div></div></div>
    <div class="kpi" style="margin-top:10px"><div class="k">계획 후 재평가 완료율</div><div class="v">${d.items.length ? Math.round(d.followed / d.items.length * 100) : 0}<small>% (${d.followed}/${d.items.length})</small></div></div>
    <div class="kpi" style="margin-top:10px"><div class="k">지도교수 승인 결과</div><div class="v">${d.rs.length ? Math.round(d.approved / d.rs.length * 100) : 0}<small>% (${d.approved}/${d.rs.length})</small></div></div>
    <div class="sechead"><h3>평가자별 실습 실적</h3><a href="#/review">승인하기</a></div><div class="card scroll"><table class="t"><tr><th>평가자</th><th>학과</th><th>주민</th><th>평가</th><th>승인</th></tr>${Object.entries(d.byAssessor).sort((a, b) => b[1].n - a[1].n).map(([k, v]) => { const [n, dp, rl] = k.split('|'); return `<tr><td>${esc(n)}${rl === 'faculty' ? ' <span class="muted">(교수)</span>' : ''}</td><td>${DEPTS[dp] || '-'}</td><td class="n">${v.subs.size}</td><td class="n">${v.n}</td><td class="n">${v.ok}</td></tr>`; }).join('') || '<tr><td colspan="5" class="muted">기록 없음</td></tr>'}</table></div>
    <div class="sechead"><h3>학과 통합 지표</h3></div><div class="card"><div class="grid g3"><div class="kpi"><div class="k">SPPB 9점 이하</div><div class="v">${d.comp.sppbLow}<small>/${d.comp.sppbN}명</small></div></div><div class="kpi"><div class="k">근감소증 가능</div><div class="v">${d.comp.sarco}<small>/${d.comp.sarcoN}명</small></div></div><div class="kpi"><div class="k">낙상 고위험</div><div class="v">${d.comp.fallHigh}<small>/${d.comp.fallN}명</small></div></div></div></div>
    <div class="sechead"><h3>연령대별 참여</h3></div><div class="card"><div class="grid g2">${AGES.map(a => `<div class="kpi"><div class="k">${AGE_LABEL[a]}</div><div class="v">${d.byAge[a]}<small>명</small></div></div>`).join('')}</div></div>
    <div class="sechead"><h3>학과별 평가 건수</h3></div><div class="card">${Object.entries(d.byDept).map(([k, v]) => `<div style="margin:6px 0"><div class="row" style="justify-content:space-between;font-size:13px"><b>${DEPTS[k]}</b><span class="muted">${v}건</span></div><div class="bar" style="margin:4px 0"><i style="width:${v / maxDept * 100}%"></i></div></div>`).join('')}</div>
    <div class="sechead"><h3>영역별 위험 비율</h3></div><div class="card scroll"><table class="t"><tr><th>영역</th><th>평가 인원</th><th>주의</th><th>위험</th></tr>${Object.entries(d.dom).map(([k, v]) => `<tr><td>${DOMAINS[k].name}</td><td class="n">${v.n}</td><td class="n">${Math.round(v.warn / v.n * 100)}%</td><td class="n">${Math.round(v.risk / v.n * 100)}%</td></tr>`).join('') || '<tr><td colspan="4" class="muted">기록 없음</td></tr>'}</table></div>
    <div class="sechead"><h3>바이탈 성과 등록용</h3></div>
    <div class="card"><p class="muted">GHU 바이탈 성과 소식 양식에 맞춰 현재 수치로 채운 글을 복사합니다.</p><button class="btn teal block" id="perf" style="margin-top:8px">성과 양식 복사</button></div>
    <div class="sechead"><h3>데이터</h3></div>
    <div class="card"><div class="row"><button class="btn line" id="csv">평가 CSV</button><button class="btn line" id="bk">전체 백업(JSON)</button></div>
      <button class="btn teal block" id="rsync" style="margin-top:8px">구글 시트로 전체 보내기</button>
      <label class="btn ghost block" style="margin-top:8px">백업 불러오기<input type="file" accept="application/json" id="imp" hidden></label>
      <p class="muted" style="margin-top:8px">데이터는 이 기기 브라우저에만 저장됩니다. 정기적으로 백업하고, 바이탈 서버 연동 후에는 학교 서버로 옮깁니다.</p></div></div>`;
  $$('[data-p]').forEach(b => b.onclick = () => { period = b.dataset.p; reportView(); });
  $('#perf').onclick = () => copy(perfText(d));
  $('#rsync').onclick = async () => { if (!sync.get().url) { toast('설정에서 구글 시트 연동을 먼저 하세요'); location.hash = '#/settings'; return; } enqueueAll(); const r = await flush(); toast(sync.get().lastError ? '전송 오류: ' + sync.get().lastError : `${r.sent}건 전송했습니다`); };
  $('#csv').onclick = () => download(`vital-oncare-results-${new Date().toISOString().slice(0, 10)}.csv`, '﻿' + toCsv(d.rs), 'text/csv');
  $('#bk').onclick = () => download(`vital-oncare-backup-${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify(exportAll(), null, 1), 'application/json');
  $('#imp').onchange = async e => { const f = e.target.files[0]; if (!f) return; try { importAll(JSON.parse(await f.text())); toast('불러왔습니다'); reportView(); } catch (x) { alert(x.message); } };
}

function toCsv(rs) {
  const keys = new Set();
  rs.forEach(r => Object.entries(r.metrics || {}).forEach(([k, v]) => { if (typeof v !== 'object') keys.add(k); }));
  const mk = [...keys];
  const head = ['time', 'subject_code', 'age', 'sex', 'age_group', 'module', 'dept', 'level', 'summary', 'assessor', 'site', ...mk.map(k => 'm_' + k)];
  const q = v => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const rows = rs.map(r => { const s = subjects.get(r.subjectId) || {}, age = ageOf(s); return [new Date(r.time).toISOString(), s.code, age, s.sex, ageGroupOf(age), r.moduleId, MOD[r.moduleId]?.dept[0], maxLevel(r.flags), r.summary, r.assessor, r.site || s.site, ...mk.map(k => r.metrics?.[k])].map(q).join(','); });
  return [head.join(','), ...rows].join('\n');
}

function perfText(d) {
  const st = settings.get();
  const usedDepts = Object.entries(d.byDept).filter(([, v]) => v).map(([k]) => DEPTS[k]);
  const ages = AGES.filter(a => d.byAge[a]).map(a => AGE_LABEL[a]);
  const sensors = [...new Set(MODULES.filter(m => m.kind === 'sensor').map(m => m.title))];
  const now = new Date();
  return `제목: GHU 바이탈 온케어(Vital OnCare): 휴대폰 하나로 하는 다학제 지역사회 전신 건강관리
작성자: ${st.assessor || ''}
소속: ${st.dept ? DEPTS[st.dept] || st.dept : ''}
날짜: ${now.getFullYear()}. ${now.getMonth() + 1}.

1. 해결하려는 문제 (2~3줄)
- 지역사회 건강평가가 학과별로 따로 이루어져 한 주민의 상태를 전신 관점에서 함께 보기 어렵고, 장비가 없는 현장에서는 객관적 측정이 어렵습니다.
- 휴대폰 센서와 카메라로 현장에서 바로 측정하고, 여러 학과의 결과를 하나의 건강지도와 맞춤계획으로 묶어 지속 관리하고자 합니다.

2. 만든 것
- 대상 학과: ${Object.values(DEPTS).join(', ')} (10개 학과)
- 대상 연령대: 영유아·아동, 청소년, 성인, 노인 (연령대별로 평가 항목 자동 구성)
- 휴대폰으로 측정하는 항목: ${sensors.join(', ')} (동작 센서·카메라·터치·이어폰 활용, 그 밖에 문진·입력 도구 ${MODULES.filter(m => m.kind === 'form').length}개, 학과 통합 지표 SPPB·근감소증 선별·낙상 위험 자동 산출, 주민 교육 안내문 ${TOPICS.length}종)
- 화면 흐름: 건강확인 → 건강지도 → 맞춤계획 → 지속관리 → 성과보고

3. 지금 단계
- 개발 단계(예: 시제품, 학과 시범 적용 중): 시제품 (웹앱, 아이폰·안드로이드 브라우저에서 설치 없이 실행)
- 실제로 쓴 곳·인원(있을 때만): ${d.subs.length ? `참여 주민 ${d.subs.length}명(${ages.join('·')}), 평가 ${d.rs.length}건, 참여 학과 ${usedDepts.length}개, 케어플랜 ${d.ps.length}건` : ''}

4. 사용한 AI 도구
- Claude(Anthropic): 기획, 평가 항목 근거 검토, 웹앱 설계·코드 작성
- MediaPipe(Google): 얼굴·자세 인식(카메라 맥박, 보행속도)

5. 다음 계획
- 학과별 지도교수 검토로 평가 기준 확정, 기준 장비(보행분석·HRV·악력계)와 휴대폰 측정값 비교 검증
- GHU 바이탈 탑재, 학교 통합인증(SSO)·서버 저장 연동, 스마트케어빌리지 등 거점 시범 적용

링크(배포 주소, 있으면): ${location.origin + location.pathname}`;
}

/* ---------- settings ---------- */
function settingsView() {
  const st = settings.get();
  view.innerHTML = `<div class="wrap"><div class="eyebrow">설정</div><h1>설정</h1>
    <div class="card" id="syncCard" style="margin-top:14px"><h3>구글 시트 연동 · 데이터 보내기</h3>
      <p class="muted">기본으로 온케어 구글 시트에 자동 연결되어, 저장할 때마다 대상자·평가·계획·승인 내역이 전송됩니다. 다른 시트를 쓰려면 URL을 바꿉니다.</p>
      <label class="field" style="margin-top:10px"><span>웹 앱 URL (https://script.google.com/macros/s/…/exec)</span><input class="input" id="gu" value="${esc(sync.get().url)}" placeholder="https://script.google.com/macros/s/.../exec"></label>
      <label class="field"><span>보안 토큰 (선택, 다른 시트를 쓸 때만)</span><input class="input" id="gt" value="${esc(sync.get().token)}"></label>
      <label class="row" style="margin-bottom:8px"><input type="checkbox" id="ga" ${sync.get().auto ? 'checked' : ''}> <span>저장할 때 자동 전송</span></label>
      <label class="row" style="margin-bottom:8px"><input type="checkbox" id="gp" ${sync.get().photos ? 'checked' : ''}> <span>사진도 구글 드라이브로 전송</span></label>
      <div class="muted" id="gs" style="margin:8px 0">대기 ${sync.pending()}건 · 마지막 전송 ${sync.get().last ? fmtDate(sync.get().last, true) : '-'}${sync.get().lastError ? ' · 오류: ' + esc(sync.get().lastError) : ''}</div>
      <div class="row"><button class="btn ghost" id="gsave">저장</button><button class="btn ghost" id="gtest">연결 테스트</button></div>
      <div class="row" style="margin-top:8px"><button class="btn line" id="gnow">지금 보내기</button><button class="btn line" id="gall">전체 다시 보내기</button></div>
      <button class="btn ghost block" id="glink" style="margin-top:8px">다른 휴대폰용 연결 링크 복사</button>
      <p class="muted" style="margin-top:6px;font-size:13px">이 링크를 학생·다른 기기에서 한 번 열면 입력 없이 같은 시트로 연결됩니다. 링크에는 토큰이 들어 있으니 단체방 등 공개된 곳에 올리지 마세요.</p></div></div>
    <h2 style="margin-top:22px">평가자 정보</h2>
    <div class="card" style="margin-top:14px">
      <label class="field"><span>평가자 이름</span><input class="input" id="as" value="${esc(st.assessor)}"></label>
      <label class="field"><span>역할</span><select class="input" id="rl"><option value="student" ${st.role === 'student' ? 'selected' : ''}>학생(지도교수 승인 필요)</option><option value="faculty" ${st.role === 'faculty' ? 'selected' : ''}>교수(직접 승인)</option><option value="staff" ${st.role === 'staff' ? 'selected' : ''}>직원·활동가</option></select></label>
      <label class="field"><span>학번 (학생만, 선택)</span><input class="input" id="sid" value="${esc(st.studentId || '')}"></label>
      <label class="field"><span>소속 학과</span><select class="input" id="dp"><option value="">선택</option>${Object.entries(DEPTS).map(([k, n]) => `<option value="${k}" ${k === st.dept ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
      <label class="field"><span>지도교수</span><input class="input" id="sp" value="${esc(st.supervisor)}"></label>
      <label class="field"><span>기본 활동 거점</span><input class="input" id="si" value="${esc(st.site)}" placeholder="예: 스마트케어빌리지"></label>
      <button class="btn primary block" id="save">저장</button></div>
    <a class="card row" href="#/review" style="color:inherit">${domIcon('safety')}<div style="flex:1"><b>지도교수 승인</b><div class="muted">학생이 저장한 결과 확인·승인</div></div>${CHEV}</a>
    <div class="card"><h3>시력검사 화면 보정</h3><p class="muted">기기를 바꿨으면 다시 보정합니다.</p><button class="btn ghost block" id="cal" style="margin-top:8px">보정 초기화</button></div>
    <div class="card"><h3>데이터 초기화</h3><p class="muted">이 기기의 모든 대상자·평가·계획을 지웁니다. 먼저 성과보고에서 백업하세요.</p><button class="btn danger block" id="wipe" style="margin-top:8px">모두 삭제</button></div>
    <p class="muted">Vital OnCare 시제품 v1.1 · 광주보건대학교 · 데이터는 이 기기에 저장되고, 연동 시 내 구글 시트로 전송됩니다.</p></div>`;
  $('#save').onclick = () => { settings.set({ assessor: $('#as').value.trim(), role: $('#rl').value, studentId: $('#sid').value.trim(), dept: $('#dp').value, supervisor: $('#sp').value.trim(), site: $('#si').value.trim() }); toast('저장했습니다'); };
  const gsave = () => sync.set({ url: $('#gu').value.trim(), token: $('#gt').value.trim(), auto: $('#ga').checked, photos: $('#gp').checked });
  const gstat = () => { const g = sync.get(); $('#gs').textContent = `대기 ${sync.pending()}건 · 마지막 전송 ${g.last ? fmtDate(g.last, true) : '-'}${g.lastError ? ' · 오류: ' + g.lastError : ''}`; };
  $('#gsave').onclick = () => { gsave(); toast('연동 설정을 저장했습니다'); gstat(); };
  $('#gtest').onclick = async () => { gsave(); try { const j = await testSync(sync.get().url, sync.get().token); toast(j.ok ? '연결 성공: ' + (j.sheet || '시트') : '연결 실패: ' + (j.error || '')); } catch (e) { toast('연결 실패: URL·배포 권한(모든 사용자)을 확인하세요'); } };
  $('#glink').onclick = () => { gsave(); const g = sync.get(); if (!g.url) return toast('URL을 먼저 넣으세요'); const c = btoa(unescape(encodeURIComponent(JSON.stringify({ u: g.url, t: g.token })))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); copy(location.origin + location.pathname + '#/connect/' + c); };
  $('#gnow').onclick = async () => { gsave(); const r = await flush(); toast(`${r.sent}건 전송`); gstat(); };
  $('#gall').onclick = async () => { gsave(); enqueueAll(); const r = await flush(); toast(`${r.sent}건 전송`); gstat(); };
  $('#cal').onclick = () => { localStorage.removeItem('oc.calib'); toast('보정을 초기화했습니다'); };
  $('#wipe').onclick = () => { if (confirm('정말 모두 삭제할까요? 되돌릴 수 없습니다.')) { ['oc.subjects', 'oc.results', 'oc.plans', 'oc.current'].forEach(k => localStorage.removeItem(k)); indexedDB.deleteDatabase('vital-oncare'); updateTop(); toast('삭제했습니다'); } };
}



/* ---------- review (supervisor approval) ---------- */
function reviewView() {
  const st = settings.get();
  const pending = results.all().filter(r => !r.approved).sort((a, b) => b.time - a.time);
  view.innerHTML = `<div class="wrap"><div class="eyebrow">지도교수 승인</div><h1>승인 대기 ${pending.length}건</h1>
    <p class="lead">학생이 저장한 평가 결과를 확인하고 승인합니다. 승인된 결과만 성과 집계의 "승인 건수"에 들어갑니다.</p>
    <div class="card"><label class="field"><span>승인자(지도교수) 성명</span><input class="input" id="who" value="${esc(st.role === 'faculty' ? st.assessor : st.supervisor || '')}"></label>
    <button class="btn primary block" id="all" ${pending.length ? '' : 'disabled'}>표시된 결과 모두 승인</button></div>
    <div class="card list">${pending.map(r => { const s = subjects.get(r.subjectId); return `<div class="it">${MOD[r.moduleId] ? domIcon(modDomain(MOD[r.moduleId]), 'sm') : ''}<a class="grow" href="#/result/${r.id}" style="color:inherit"><div class="ttl">${esc(MOD[r.moduleId]?.title || r.moduleId)} · ${esc(s?.code || '-')}</div><div class="sub">${fmtDate(r.time, true)} · ${esc(r.assessor || '-')}${r.studentId ? ' (' + esc(r.studentId) + ')' : ''} · ${esc(r.summary || '')}</div></a>${badge(maxLevel(r.flags))}<button class="btn ghost" data-ok="${r.id}" style="min-height:34px;padding:4px 12px;font-size:14px">승인</button></div>`; }).join('') || '<p class="muted">승인 대기 결과가 없습니다.</p>'}</div></div>`;
  const approve = ids => { const who = $('#who').value.trim(); if (!who) { toast('승인자 성명을 입력해 주세요'); return; } ids.forEach(id => results.update(id, { approved: true, approvedBy: who, approvedAt: Date.now() })); toast(`${ids.length}건 승인했습니다`); reviewView(); };
  $$('[data-ok]').forEach(b => b.onclick = () => approve([b.dataset.ok]));
  $('#all').onclick = () => approve(pending.map(r => r.id));
}

/* ---------- integrated summary (printable) ---------- */
function summaryView() {
  const s = curSubject();
  if (!s) return needSubject('통합 결과지');
  const ctx = ctxOf(s), ds = domainState(s.id), comp = composites(s), latest = latestByModule(s.id), p = plans.bySubject(s.id)[0], st = settings.get();
  const rs = Object.values(latest).sort((a, b) => (MOD[a.moduleId]?.domains[0] || '').localeCompare(MOD[b.moduleId]?.domains[0] || ''));
  const refs = rs.flatMap(r => (r.flags || []).filter(f => f.level === 'risk').map(f => ({ ...f, m: MOD[r.moduleId]?.title })));
  const doms = Object.keys(DOMAINS).filter(d => ds[d].level !== 'none');
  const tops = [...new Set(doms.filter(d => ds[d].level === 'warn' || ds[d].level === 'risk'))].flatMap(topicsFor);
  const pend = rs.filter(r => !r.approved).length;
  view.innerHTML = `<div class="wrap">
    <div class="row noprint" style="margin-top:10px"><button class="btn primary" id="pr">인쇄·PDF 저장</button><button class="btn ghost" id="cp">주민용 요약 복사</button></div>
    <div class="card" style="margin-top:14px"><div class="eyebrow" style="margin:0">광주보건대학교 GHU 바이탈 온케어</div><h1 style="font-size:28px">통합 건강확인 결과지</h1>
      <table class="t" style="margin-top:10px"><tr><th>대상자</th><td>${esc(s.code)}${s.name ? ' · ' + esc(s.name) : ''}</td><th>연령·성별</th><td>${ctx.age}세 · ${SEX_LABEL[s.sex]}</td></tr><tr><th>참여 학과</th><td colspan="3">${[...new Set(rs.flatMap(r => MOD[r.moduleId]?.dept || []))].map(d => DEPTS[d]).join(', ') || '-'}</td></tr><tr><th>평가 기간</th><td colspan="3">${rs.length ? fmtDate(Math.min(...rs.map(r => r.time))) + ' ~ ' + fmtDate(Math.max(...rs.map(r => r.time))) : '-'} · 평가 ${rs.length}종</td></tr></table>
      ${pend ? `<div class="warnbox">지도교수 승인 전 결과 ${pend}건이 포함되어 있습니다.</div>` : ''}</div>
    ${comp.length ? `<div class="card"><h3>학과 통합 지표</h3><table class="t">${comp.map(c => `<tr><td>${esc(c.name)}</td><td><b>${esc(c.value)}</b><div class="muted" style="font-size:13px">${esc(c.text)}</div></td><td>${badge(c.level)}</td></tr>`).join('')}</table></div>` : ''}
    <div class="card"><h3>영역별 판정</h3><table class="t">${doms.map(d => `<tr><td style="white-space:nowrap">${DOMAINS[d].name}</td><td style="font-size:14px">${ds[d].flags.filter(f => f.level !== 'ok' || ds[d].level === 'ok').slice(0, 4).map(f => esc(f.text)).join('<br>')}</td><td>${badge(ds[d].level)}</td></tr>`).join('') || '<tr><td class="muted">평가 기록 없음</td></tr>'}</table></div>
    ${refs.length ? `<div class="card"><h3>의뢰 검토 항목</h3><ul style="padding-left:18px;line-height:1.7">${refs.map(f => `<li>${esc(f.text)} <span class="muted">(${esc(f.m)})</span></li>`).join('')}</ul></div>` : ''}
    <div class="card"><h3>평가별 결과</h3><table class="t">${rs.map(r => `<tr><td style="white-space:nowrap">${esc(MOD[r.moduleId]?.title || r.moduleId)}</td><td style="font-size:14px">${esc(r.summary || '')}<div class="muted" style="font-size:12px">${fmtDate(r.time)} · ${esc(r.assessor || '-')}${r.approved ? ' · 승인 ' + esc(r.approvedBy || '') : ' · 미승인'}</div></td></tr>`).join('')}</table></div>
    ${p ? `<div class="card"><h3>맞춤계획 요약</h3><table class="t">${p.items.map(it => `<tr><td style="white-space:nowrap">${DOMAINS[it.domain].name}</td><td style="font-size:14px">${esc(it.goal)}<div class="muted" style="font-size:13px">${esc(it.iv)}${it.referral ? '<br>의뢰: ' + esc(it.refText) : ''}<br>재평가 ${esc(it.due)} · ${DEPTS[it.dept]}</div></td></tr>`).join('')}</table>${p.confirmed ? `<p class="muted" style="margin-top:8px">지도교수 ${esc(p.supervisor)} 확인 (${fmtDate(p.confirmedAt)})</p>` : '<div class="warnbox">계획이 아직 확정되지 않았습니다.</div>'}</div>` : ''}
    ${tops.length ? `<div class="card"><h3>함께 드리는 안내문</h3><p class="muted">${tops.map(t => esc(t.title)).join(' · ')}</p></div>` : ''}
    <div class="card"><table class="t"><tr><th>작성</th><td>${esc(st.assessor || '')}</td><th>지도교수</th><td>${esc(p?.supervisor || st.supervisor || '')} (서명)</td></tr></table>
    <p class="muted" style="margin-top:10px;font-size:13px">본 결과지는 광주보건대학교 보건계열 학과의 지역사회 건강관리·교육 활동 결과이며 의학적 진단이나 건강검진 결과가 아닙니다. 의뢰 검토 항목은 의료기관에서 확인하시기 바랍니다.</p></div></div>`;
  $('#pr').onclick = () => window.print();
  $('#cp').onclick = () => copy([`[광주보건대 Vital OnCare 건강확인 결과] ${s.name || s.code} 님`, ''].concat(comp.map(c => `· ${c.name}: ${c.value}`), doms.filter(d => ds[d].level === 'warn' || ds[d].level === 'risk').map(d => `· ${DOMAINS[d].name}: ${LEVELS[ds[d].level].label}`), refs.length ? ['', '병원·기관 확인이 필요한 항목:'].concat(refs.map(f => `- ${f.text}`)) : [], ['', '건강관리 참고용이며 진단이 아닙니다.']).join('\n'));
}

/* ---------- learn ---------- */
function learnList() {
  view.innerHTML = `<div class="wrap"><div class="eyebrow">교육 자료실</div><h1>주민 건강 교육</h1><p class="lead">평가 결과에 맞춰 주민에게 바로 설명하고 문자·카톡으로 보낼 수 있는 안내문입니다.</p>
    <div class="card list">${TOPICS.map(t => `<a class="it" href="#/learn/${t.id}">${domIcon(t.domain)}<div class="grow"><div class="ttl">${esc(t.title)}</div><div class="sub">${esc(t.for)} · ${DOMAINS[t.domain].name}</div></div>${CHEV}</a>`).join('')}</div></div>`;
}
function learnView(id) {
  const t = TOPIC[id];
  if (!t) { location.hash = '#/learn'; return; }
  view.innerHTML = `<div class="wrap"><a href="#/learn" style="font-size:17px;display:inline-block;margin-top:8px">‹ 교육 자료실</a>
    <div class="row" style="margin-top:14px;gap:12px">${domIcon(t.domain, 'lg')}<div><div class="eyebrow" style="margin:0">${esc(t.for)}</div><h1 style="font-size:28px">${esc(t.title)}</h1></div></div>
    ${t.body.map(([h, ...items]) => `<div class="card" style="margin-top:14px"><h3>${esc(h)}</h3><ul style="padding-left:18px;line-height:1.7">${items.map(i => `<li>${esc(i)}</li>`).join('')}</ul></div>`).join('')}
    <button class="btn primary block" id="cp">안내문 복사</button><p class="muted" style="margin-top:10px;font-size:13px">건강관리 참고용 일반 안내입니다. 개인 상태에 따라 지도교수·의료진의 판단을 따릅니다.</p></div>`;
  $('#cp').onclick = () => copy(topicText(t));
}
const topicsFor = d => TOPICS.filter(t => t.domain === d);

/* ---------- one-tap connect link: #/connect/<base64url({u,t})> ---------- */
async function connectLink(code) {
  try {
    const j = JSON.parse(decodeURIComponent(escape(atob((code || '').replace(/-/g, '+').replace(/_/g, '/')))));
    if (!/^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(j.u || '')) throw new Error('bad url');
    sync.set({ url: j.u, token: j.t || '', auto: true, photos: true, lastError: '' });
    enqueueAll();
    history.replaceState(null, '', location.pathname + '#/home');
    home();
    toast('구글 시트에 연결했습니다. 이제 저장하면 자동으로 전송됩니다');
    const r = await flush().catch(() => null);
    if (r) toast(sync.get().lastError ? '전송 오류: ' + sync.get().lastError : `기존 기록 ${r.sent}건 전송`);
    home();
  } catch (e) { toast('연결 링크가 올바르지 않습니다'); location.hash = '#/settings'; }
}

/* ---------- router ---------- */
function route() {
  if (cleanupFn) { try { cleanupFn(); } catch (e) {} cleanupFn = null; }
  const h = location.hash.replace(/^#\/?/, '');
  const [a, b] = h.split('/');
  $$('#tabs a').forEach(x => x.classList.toggle('on', x.dataset.tab === a || (a === 'run' && x.dataset.tab === 'check') || (a === 'result' && x.dataset.tab === 'check')));
  window.scrollTo(0, 0);
  updateTop();
  if (!a) return home();
  if (a === 'subjects') return subjectList();
  if (a === 'subject') return subjectForm(b);
  if (a === 'check') return check();
  if (a === 'run') return runModule(b);
  if (a === 'result') return resultView(b);
  if (a === 'map') return mapView();
  if (a === 'plan') return planView();
  if (a === 'track') return trackView();
  if (a === 'report') return reportView();
  if (a === 'settings') return settingsView();
  if (a === 'connect') return connectLink(b);
  if (a === 'learn') return b ? learnView(b) : learnList();
  if (a === 'review') return reviewView();
  if (a === 'summary') return summaryView();
  home();
}

shell();
window.addEventListener('scroll', () => document.querySelector('.top').classList.toggle('scrolled', scrollY > 4), { passive: true });
$('#subChip').onclick = () => location.hash = '#/subjects';
window.addEventListener('hashchange', route);
setTimeout(() => {
  if (!localStorage.getItem('oc.syncInit')) { localStorage.setItem('oc.syncInit', '1'); enqueueAll(); }
  if (sync.get().url && sync.get().auto) flush().then(() => { if (!location.hash || location.hash === '#/home') home(); }).catch(() => {});
}, 1500);
route();

if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
