import { uid } from './ui.js';

const K = { settings: 'oc.settings', subjects: 'oc.subjects', results: 'oc.results', plans: 'oc.plans', current: 'oc.current', calib: 'oc.calib' };

function read(key, fallback) {
  try { const v = localStorage.getItem(key); return v ? JSON.parse(v) : fallback; } catch (e) { return fallback; }
}
function write(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); return true; } catch (e) { alert('저장 공간이 부족합니다. 성과보고에서 백업 후 오래된 기록을 정리해 주세요.'); return false; }
}

export const settings = {
  get: () => read(K.settings, { assessor: '', dept: '', supervisor: '', site: '' }),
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
    return s;
  },
  remove(id) {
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
    const rec = { id: uid(), time: Date.now(), assessor: s.assessor, dept: s.dept, site: s.site, ...r };
    const list = read(K.results, []);
    list.push(rec);
    write(K.results, list);
    return rec;
  },
  remove(id) { write(K.results, read(K.results, []).filter(r => r.id !== id)); }
};

export const plans = {
  all: () => read(K.plans, []),
  bySubject: id => read(K.plans, []).filter(p => p.subjectId === id).sort((a, b) => b.createdAt - a.createdAt),
  save(p) {
    const list = read(K.plans, []);
    if (!p.id) { p.id = uid(); p.createdAt = Date.now(); list.push(p); }
    else { const i = list.findIndex(x => x.id === p.id); if (i >= 0) list[i] = p; else list.push(p); }
    write(K.plans, list);
    return p;
  },
  remove(id) { write(K.plans, read(K.plans, []).filter(p => p.id !== id)); }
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
  put: rec => tx('readwrite', st => st.put(rec)),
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
