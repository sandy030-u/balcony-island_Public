/**
 * 小陽台島｜Google Apps Script 後端
 * 貼在「試算表 → 擴充功能 → Apps Script」裡，部署成網頁應用程式（執行身分：我；存取：所有人）。
 * 分頁：plants / inv / logs / members（每列：id | json | 更新時間），meta（key | value）。
 * 照片存在雲端硬碟「小陽台島照片」資料夾，設為「知道連結的人可檢視」。
 */
const TABLES = ['plants', 'inv', 'logs', 'members'];
const SS = SpreadsheetApp.getActiveSpreadsheet();

function sh_(name) {
  let s = SS.getSheetByName(name);
  if (!s) {
    s = SS.insertSheet(name);
    s.getRange('A:A').setNumberFormat('@');
    s.getRange(1, 1, 1, 3).setValues([name === 'meta' ? ['key', 'value', ''] : ['id', 'json', 'updated']]);
    s.setFrozenRows(1);
  }
  return s;
}

function out_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}

function rows_(name) {
  const s = sh_(name), n = s.getLastRow() - 1;
  if (n < 1) return [];
  return s.getRange(2, 1, n, 2).getValues()
    .filter(r => r[0] !== '')
    .map(r => { try { return JSON.parse(r[1]); } catch (e) { return null; } })
    .filter(Boolean);
}

function getMeta_() {
  const s = sh_('meta'), n = s.getLastRow() - 1, o = {};
  if (n > 0) s.getRange(2, 1, n, 2).getValues().forEach(r => { if (r[0]) o[r[0]] = r[1]; });
  return o;
}

function setMeta_(obj) {
  const s = sh_('meta'), n = s.getLastRow() - 1;
  const keys = n > 0 ? s.getRange(2, 1, n, 1).getValues().map(r => String(r[0])) : [];
  Object.keys(obj).forEach(k => {
    const i = keys.indexOf(k);
    if (i >= 0) s.getRange(i + 2, 2).setValue(obj[k]);
    else { s.appendRow([k, obj[k]]); keys.push(k); }
  });
}

function ids_(s) {
  const n = s.getLastRow() - 1;
  return n > 0 ? s.getRange(2, 1, n, 1).getValues().map(r => String(r[0])) : [];
}

function upsert_(name, list) {
  if (!list || !list.length) return;
  const s = sh_(name), idx = {}, now = new Date(), add = [];
  ids_(s).forEach((id, i) => idx[id] = i + 2);
  list.forEach(o => {
    if (!o || !o.id) return;
    const j = JSON.stringify(o);
    if (idx[o.id] > 0) s.getRange(idx[o.id], 2, 1, 2).setValues([[j, now]]);
    else if (idx[o.id] !== -1) { add.push([String(o.id), j, now]); idx[o.id] = -1; }
  });
  if (add.length) s.getRange(s.getLastRow() + 1, 1, add.length, 3).setValues(add);
}

function remove_(name, del) {
  if (!del || !del.length) return;
  const s = sh_(name), ids = ids_(s), D = {};
  del.forEach(x => D[String(x)] = 1);
  for (let i = ids.length - 1; i >= 0; i--) if (D[ids[i]]) s.deleteRow(i + 2);
}

function folder_() {
  const p = PropertiesService.getScriptProperties(), id = p.getProperty('PHOTO_FOLDER');
  if (id) { try { return DriveApp.getFolderById(id); } catch (e) {} }
  const f = DriveApp.createFolder('小陽台島照片');
  p.setProperty('PHOTO_FOLDER', f.getId());
  return f;
}

function doGet(e) {
  const o = { ok: 1, meta: getMeta_() };
  TABLES.forEach(t => o[t] = rows_(t));
  return out_(o);
}

function doPost(e) {
  let b;
  try { b = JSON.parse(e.postData.contents); } catch (err) { return out_({ ok: 0, error: 'bad json' }); }

  if (b.a === 'photo') {
    const blob = Utilities.newBlob(Utilities.base64Decode(b.data), 'image/jpeg', b.name || 'photo.jpg');
    const f = folder_().createFile(blob);
    f.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
    return out_({ ok: 1, id: f.getId() });
  }
  if (b.a === 'delphoto') {
    try { DriveApp.getFileById(b.id).setTrashed(true); } catch (err) {}
    return out_({ ok: 1 });
  }
  if (b.a === 'sync') {
    const lock = LockService.getScriptLock();
    lock.waitLock(20000);
    try {
      TABLES.forEach(t => {
        upsert_(t, (b.put || {})[t]);
        remove_(t, (b.del || {})[t]);
      });
      if (b.meta) setMeta_(b.meta);
    } finally { lock.releaseLock(); }
    return out_({ ok: 1 });
  }
  return out_({ ok: 0, error: 'unknown action' });
}

/** 部署前可以在編輯器裡選這個函式按「執行」，先完成授權並建立分頁。 */
function setup() {
  TABLES.concat(['meta']).forEach(sh_);
  folder_();
}
