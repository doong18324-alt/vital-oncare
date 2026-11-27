import { uid, maxLevel } from './ui.js';
import { MOD } from './catalog.js';

const K = { sync: 'oc.sync', outbox: 'oc.outbox', settings: 'oc.settings', subjects: 'oc.subjects', results: 'oc.results', plans: 'oc.plans', current: 'oc.current', calib: 'oc.calib' };

function read(key, fallback) {
  try { const v = localStorage.getItem(key); return v ? JSON.parse(v) : fallback; } catch (e) { return fallback; }
}
function write(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); return true; } catch (e) { alert('저장 공간이 부족합니다. 성과보고에서 백업 후 오래된 기록을 정리해 주세요.'); return false; }
}

export const settings = {
  get: () => ({ assessor: '', dept: '', supervisor: '', site: '', role: 'student', studentId: '', ...read(K.settings, {}) }),
  set: v => write(K.settings, v)
};

export const calib = {
  get: () => read(K.calib, { pxPerMm: null }),
  set: v => write(K.calib, v)
};

export const subjects = {
  all: () => read(K.subjects, []),
  get: id => read(K.subjects, []).find(s => s.id === id) || null,
  save(s) {
    const list = read(K.subjects, []);
    if (!s.id) { s.id = uid(); s.createdAt = Date.now(); list.push(s); }
    else { const i = list.findIndex(x => x.id === s.id); if (i >= 0) list[i] = s; else list.push(s); }
    write(K.subjects, list);
    enqueue('subject', s.id);
    return s;
  },
  remove(id) {
    read(K.results, []).filter(r => r.subjectId === id).forEach(r => enqueue('result', r.id, 'delete'));
    read(K.plans, []).filter(p => p.subjectId === id).forEach(p => enqueue('plan', p.id, 'delete'));
    enqueue('subject', id, 'delete');
    write(K.subjects, read(K.subjects, []).filter(s => s.id !== id));
    write(K.results, read(K.results, []).filter(r => r.subjectId !== id));
    write(K.plans, read(K.plans, []).filter(p => p.subjectId !== id));
    photos.removeBySubject(id);
    if (current.get() === id) current.set(null);
  }
};

export const current = {
  get: () => read(K.current, null),
  set: id => write(K.current, id)
};

export const results = {
  all: () => read(K.results, []),
  bySubject: id => read(K.results, []).filter(r => r.subjectId === id).sort((a, b) => b.time - a.time),
  latest(subjectId, moduleId) {
    return read(K.results, []).filter(r => r.subjectId === subjectId && r.moduleId === moduleId).sort((a, b) => b.time - a.time)[0] || null;
  },
  add(r) {
    const s = settings.get();
    const rec = { id: uid(), time: Date.now(), assessor: s.assessor, dept: s.dept, site: s.site, role: s.role, studentId: s.studentId, approved: s.role === 'faculty', approvedBy: s.role === 'faculty' ? s.assessor : null, ...r };
    const list = read(K.results, []);
    list.push(rec);
    write(K.results, list);
    enqueue('result', rec.id);
    return rec;
  },
  remove(id) { write(K.results, read(K.results, []).filter(r => r.id !== id)); enqueue('result', id, 'delete'); },
  update(id, patch) { const list = read(K.results, []); const i = list.findIndex(r => r.id === id); if (i >= 0) { list[i] = { ...list[i], ...patch }; write(K.results, list); enqueue('result', id); } }
};

export const plans = {
  all: () => read(K.plans, []),
  bySubject: id => read(K.plans, []).filter(p => p.subjectId === id).sort((a, b) => b.createdAt - a.createdAt),
  save(p) {
    const list = read(K.plans, []);
    if (!p.id) { p.id = uid(); p.createdAt = Date.now(); list.push(p); }
    else { const i = list.findIndex(x => x.id === p.id); if (i >= 0) list[i] = p; else list.push(p); }
    write(K.plans, list);
    enqueue('plan', p.id);
    return p;
  },
  remove(id) { write(K.plans, read(K.plans, []).filter(p => p.id !== id)); enqueue('plan', id, 'delete'); }
};

let dbp;
function db() {
  if (!dbp) dbp = new Promise((res, rej) => {
    const r = indexedDB.open('vital-oncare', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('photos', { keyPath: 'id' });
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  });
  return dbp;
}
function tx(mode, fn) {
  return db().then(d => new Promise((res, rej) => {
    const t = d.transaction('photos', mode), st = t.objectStore('photos');
    const out = fn(st);
    t.oncomplete = () => res(out && out.result !== undefined ? out.result : out);
    t.onerror = () => rej(t.error);
  }));
}

export const photos = {
  put: rec => tx('readwrite', st => st.put(rec)).then(r => { if (sync.get().photos) enqueue('photo', rec.id); return r; }),
  get: id => tx('readonly', st => st.get(id)),
  all: () => tx('readonly', st => st.getAll()),
  async removeBySubject(subjectId) {
    try {
      const all = await photos.all();
      await tx('readwrite', st => { all.filter(p => p.subjectId === subjectId).forEach(p => st.delete(p.id)); });
    } catch (e) {}
  }
};

export function exportAll() {
  return { app: 'vital-oncare', version: 1, exportedAt: new Date().toISOString(), settings: settings.get(), subjects: subjects.all(), results: results.all(), plans: plans.all() };
}

export function importAll(data, merge = true) {
  if (!data || data.app !== 'vital-oncare') throw new Error('Vital OnCare 백업 파일이 아닙니다.');
  const mergeById = (a, b) => { const m = new Map(a.map(x => [x.id, x])); b.forEach(x => m.set(x.id, x)); return [...m.values()]; };
  write(K.subjects, merge ? mergeById(subjects.all(), data.subjects || []) : data.subjects || []);
  write(K.results, merge ? mergeById(results.all(), data.results || []) : data.results || []);
  write(K.plans, merge ? mergeById(plans.all(), data.plans || []) : data.plans || []);
}

/* ---------- Google Apps Script sync ---------- */
// 기본 저장처: 광주보건대 온케어 구글 시트(VitalOnCare_DB) 수신 웹 앱. 설정에서 다른 시트로 바꿀 수 있습니다.
const DEFAULT_SHEET_URL = 'https://script.google.com/macros/s/AKfycbwrucnseeS3eWrXXztyXH4xT010MJ74qPPoaBZlCS_VKaiJHAieMOZl2p7cL12f4RHw/exec';
export const sync = {
  get: () => { const v = { url: '', token: '', auto: true, photos: true, last: null, lastError: '', ...read(K.sync, {}) }; if (!v.url) v.url = DEFAULT_SHEET_URL; return v; },
  set: v => write(K.sync, { ...sync.get(), ...v }),
  pending: () => read(K.outbox, []).length
};

let flushTimer = null, flushing = false;
export function enqueue(kind, id, op = 'upsert') {
  const s = sync.get();
  if (!s.url) return;
  const box = read(K.outbox, []).filter(x => !(x.kind === kind && x.id === id));
  box.push({ kind, id, op, at: Date.now() });
  write(K.outbox, box);
  if (s.auto) { clearTimeout(flushTimer); flushTimer = setTimeout(() => flush().catch(() => {}), 1500); }
}

export function enqueueAll() {
  subjects.all().forEach(x => enqueue('subject', x.id));
  results.all().forEach(x => enqueue('result', x.id));
  plans.all().forEach(x => enqueue('plan', x.id));
}

async function payloadFor(it) {
  if (it.op === 'delete') return { kind: it.kind, op: 'delete', data: { id: it.id } };
  if (it.kind === 'subject') { const d = subjects.get(it.id); return d && { kind: 'subject', op: 'upsert', data: d }; }
  if (it.kind === 'plan') { const d = read(K.plans, []).find(p => p.id === it.id); const sub = d && subjects.get(d.subjectId); return d && { kind: 'plan', op: 'upsert', data: { ...d, subjectCode: sub?.code || '' } }; }
  if (it.kind === 'result') {
    const d = read(K.results, []).find(r => r.id === it.id); if (!d) return null;
    const sub = subjects.get(d.subjectId);
    return { kind: 'result', op: 'upsert', data: { ...d, subjectCode: sub?.code || '', moduleTitle: MOD[d.moduleId]?.title || d.moduleId, level: maxLevel(d.flags) } };
  }
  if (it.kind === 'photo') { const d = await photos.get(it.id); return d && { kind: 'photo', op: 'upsert', data: d }; }
  return null;
}

export async function flush(max = 15) {
  const s = sync.get();
  if (!s.url || flushing || !navigator.onLine) return { sent: 0 };
  flushing = true;
  let sent = 0;
  try {
    while (true) {
      const box = read(K.outbox, []);
      if (!box.length) break;
      const batch = [], keys = [];
      for (const it of box) {
        if (batch.length >= (it.kind === 'photo' ? 1 : max)) break;
        if (it.kind === 'photo' && batch.length) break;
        const p = await payloadFor(it);
        keys.push(it.kind + ':' + it.id);
        if (p) batch.push(p);
      }
      if (batch.length) {
        const body = JSON.stringify({ token: s.token, app: 'vital-oncare', items: batch });
        let ok = false;
        try {
          const r = await fetch(s.url, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body, redirect: 'follow' });
          const j = await r.json().catch(() => null);
          if (j && j.ok === false) throw new Error(j.error || '서버 오류');
          ok = r.ok || (j && j.ok);
        } catch (e) {
          if (e instanceof TypeError) { await fetch(s.url, { method: 'POST', mode: 'no-cors', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body }); ok = true; }
          else throw e;
        }
        if (!ok) throw new Error('전송 실패');
      }
      write(K.outbox, read(K.outbox, []).filter(x => !keys.includes(x.kind + ':' + x.id)));
      sent += keys.length;
    }
    sync.set({ last: Date.now(), lastError: '' });
  } catch (e) {
    sync.set({ lastError: String(e.message || e) });
  } finally { flushing = false; }
  return { sent };
}

export async function testSync(url, token) {
  const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ token, app: 'vital-oncare', ping: true, items: [] }), redirect: 'follow' });
  return r.json();
}

window.addEventListener('online', () => { if (sync.get().auto) flush().catch(() => {}); });

