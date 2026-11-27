/**
 * GHU Vital OnCare → Google Sheets 수신 스크립트
 * 1) 새 구글 스프레드시트 > 확장 프로그램 > Apps Script 에 이 코드를 붙여 넣습니다.
 * 2) 프로젝트 설정 > 스크립트 속성에 TOKEN (앱 설정의 보안 토큰과 같은 값)을 추가합니다.
 * 3) 배포 > 새 배포 > 웹 앱, 실행: 나, 액세스: 모든 사용자 로 배포하고 URL을 앱 설정에 넣습니다.
 */
const COLS = {
  subject: ['id', 'code', 'name', 'birthYear', 'sex', 'site', 'consent', 'research', 'memo', 'createdAt', 'updatedAt'],
  result: ['id', 'time', 'subjectId', 'subjectCode', 'moduleId', 'moduleTitle', 'level', 'summary', 'assessor', 'role', 'studentId', 'dept', 'site', 'approved', 'approvedBy', 'approvedAt', 'metrics', 'flags', 'answers', 'memo', 'photoIds'],
  plan: ['id', 'createdAt', 'subjectId', 'subjectCode', 'author', 'confirmed', 'supervisor', 'confirmedAt', 'items'],
  photo: ['id', 'subjectId', 'view', 'time', 'fileUrl'],
  voice: ['id', 'time', 'code', 'name', 'birthYear', 'sex', 'site', 'assessor', 'level', 'phq9', 'item9', 'profile', 'sc_speed', 'sc_flow', 'sc_melody', 'sc_energy', 'sc_clarity', 'sc_mood', 'articRate', 'speechRate', 'pauseMean', 'pausePerMin', 'pauseRatio', 'f0Mean', 'f0SdSt', 'intSd', 'hnr', 'jitterApprox', 'shimmerApprox', 'speechSec', 'summary']
};
const NAMES = { subject: '대상자', result: '평가결과', plan: '맞춤계획', photo: '사진', voice: '온보이스' };
const TIME_COLS = ['time', 'createdAt', 'updatedAt', 'approvedAt', 'confirmedAt'];

function setup() {
  const props = PropertiesService.getScriptProperties();
  let token = props.getProperty('TOKEN');
  if (!token) {
    token = Utilities.getUuid().replace(/-/g, '').slice(0, 24);
    props.setProperty('TOKEN', token);
  }
  ['subject', 'result', 'plan', 'photo', 'voice'].forEach(k => sheetFor(SpreadsheetApp.getActive(), k));
  DriveApp.getRootFolder();
  Logger.log('앱 설정에 넣을 TOKEN: ' + token);
}

function doGet() {
  return out({ ok: true, app: 'vital-oncare', sheet: SpreadsheetApp.getActive().getName() });
}

function doPost(e) {
  let body;
  try { body = JSON.parse(e.postData.contents); } catch (err) { return out({ ok: false, error: 'bad json' }); }
  const token = PropertiesService.getScriptProperties().getProperty('TOKEN');
  // 앱 기본 연결은 토큰 없이 앱 표식(app)만 보냅니다. 토큰을 넣은 기기는 토큰이 맞아야 합니다.
  if (body.app !== 'vital-oncare') return out({ ok: false, error: 'unknown app' });
  if (token && body.token && body.token !== token) return out({ ok: false, error: 'token mismatch' });
  if ((body.items || []).length > 30) return out({ ok: false, error: 'too many items' });
  if (body.ping) return out({ ok: true, sheet: SpreadsheetApp.getActive().getName() });
  const lock = LockService.getScriptLock();
  lock.waitLock(25000);
  try {
    const ss = SpreadsheetApp.getActive();
    (body.items || []).forEach(it => {
      if (!COLS[it.kind]) return;
      if (it.kind === 'photo' && it.op !== 'delete') it.data = savePhoto(it.data);
      upsert(ss, it.kind, it.data, it.op === 'delete');
    });
    return out({ ok: true, n: (body.items || []).length });
  } catch (err) {
    return out({ ok: false, error: String(err) });
  } finally {
    lock.releaseLock();
  }
}

function sheetFor(ss, kind) {
  let sh = ss.getSheetByName(NAMES[kind]);
  if (!sh) {
    sh = ss.insertSheet(NAMES[kind]);
    sh.appendRow(COLS[kind].concat(['deleted', 'syncedAt']));
    sh.setFrozenRows(1);
    sh.getRange(1, 1, 1, COLS[kind].length + 2).setFontWeight('bold').setBackground('#eef2f7');
  }
  return sh;
}

function upsert(ss, kind, d, del) {
  const sh = sheetFor(ss, kind), cols = COLS[kind];
  const found = sh.getRange(2, 1, Math.max(1, sh.getLastRow() - 1), 1).createTextFinder(String(d.id)).matchEntireCell(true).findNext();
  const rowIdx = found ? found.getRow() : null;
  if (del) {
    if (rowIdx) sh.getRange(rowIdx, cols.length + 1, 1, 2).setValues([[true, new Date()]]);
    return;
  }
  const row = cols.map(c => {
    const v = d[c];
    if (v === undefined || v === null) return '';
    if (TIME_COLS.indexOf(c) >= 0 && typeof v === 'number') return new Date(v);
    if (typeof v === 'object') return JSON.stringify(v);
    return v;
  }).concat([false, new Date()]);
  if (rowIdx) sh.getRange(rowIdx, 1, 1, row.length).setValues([row]);
  else sh.appendRow(row);
}

function savePhoto(d) {
  const folderName = 'VitalOnCare_Photos';
  const it = DriveApp.getFoldersByName(folderName);
  const folder = it.hasNext() ? it.next() : DriveApp.createFolder(folderName);
  const m = String(d.data || '').match(/^data:(image\/\w+);base64,(.+)$/);
  if (!m) return { id: d.id, subjectId: d.subjectId, view: d.view, time: d.time, fileUrl: '' };
  const blob = Utilities.newBlob(Utilities.base64Decode(m[2]), m[1], `${d.subjectId}_${d.view}_${d.id}.jpg`);
  const file = folder.createFile(blob);
  return { id: d.id, subjectId: d.subjectId, view: d.view, time: d.time, fileUrl: file.getUrl() };
}

function out(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}
