/****************************************************************
 *  MY BAKERY – LAB 8 ERD PLATFORM  (Google Apps Script backend)
 *  You do not need to edit this file. Marks and answers are in AnswerKey.gs.
 ****************************************************************/

var SHEET_SUBMISSIONS = 'Submissions';
var SHEET_SETTINGS = 'Settings';
var SHEET_DASHBOARD = 'Dashboard';
var SHEET_LECTURERS = 'Lecturers';
var SHEET_SECTIONS = 'Sections';
var SHEET_ROSTER = 'Roster';   // optional: Matric No | Name | Section. A listed student can only log in to that Section.
var ALL_SECTIONS = ['Sec 1', 'Sec 2', 'Sec 3', 'Sec 4', 'Sec 5', 'Sec 6'];
// Rows added to a new Lecturers tab (Name, PIN, Sections). PINs are typed in the sheet only.
var DEFAULT_LECTURERS = [];

var OLD_SETTINGS = ['ERD_MINUTES', 'SCHEMA_MINUTES', 'LECTURER_BY_SECTION'];
var DEFAULT_SETTINGS = [
  ['LAB_OPEN', true, 'Master switch. Untick to close the lab for everyone. When ticked, each Section must also be ticked Open in the Sections tab (or on the dashboard).'],
  ['RELEASE_ANSWERS', false, 'Tick to let students see the correct answers and their mistakes.'],
  ['SHOW_LEADERBOARD', false, 'Tick to show the class leaderboard to students.'],
  ['ANSWER_VIDEO', '', 'Paste the Google Drive link of the answer video (Share: Anyone with the link, Viewer). Students see it on their result page only when RELEASE_ANSWERS is ticked. Leave empty for no video.'],
  ['LEADERBOARD_SIZE', 10, 'How many students to show on the leaderboard.'],
  ['TOTAL_MINUTES', 90, 'Total time for both missions (ERD + schema), counted from when the student starts Mission 1 (1 hour 30 minutes from Mission 1 to submit; the 10-minute tutorial is watched before logging in and is not timed). Put 0 for no timer.'],
  ['FK_JUSTIFY', 2, 'How many foreign keys each student must justify in Mission 2 before submitting. Each justification counts for marks (see AnswerKey.gs), so it cannot go below that number.'],
  ['LECTURER_SEE_ALL', false, 'Tick to let every lecturer see all Sections. Untick: each lecturer sees only the Sections listed for them in the Lecturers tab.'],
  ['LECTURER_PIN', '1234', 'Main (admin) PIN: opens the dashboard for ALL Sections. Each lecturer has their own PIN in the Lecturers tab. Please change it.']
];

// These are filled in by init_() once AnswerKey.gs is loaded.
var CATS, HEADERS, MAXES, COL_TIME, COL_INTEG, COL_FLAGS, COL_EXPL;
function init_() {
  if (CATS) return;
  var M = ANSWER_KEY.marking;
  CATS = Object.keys(M).map(function (id) { return [id, M[id].label, M[id].group || 'erd']; });
  MAXES = maxMarks_(ANSWER_KEY);
  HEADERS = ['Timestamp', 'Name', 'Matric No', 'Section', 'ERD (' + MAXES.erd + ')', 'Schema (' + MAXES.schema + ')', 'Total (' + MAXES.total + ')']
    .concat(CATS.map(function (c) { return c[1] + ' (' + MAXES.cats[c[0]] + ')'; }))
    .concat(['Time used (min)', 'Integrity', 'Integrity flags (for review, not proof)', 'Explanations (own words)', 'Answer (do not edit)']);
  COL_TIME = 7 + CATS.length; COL_INTEG = COL_TIME + 1; COL_FLAGS = COL_TIME + 2; COL_EXPL = COL_TIME + 3;
}
function isMN_(k) { return k.a !== k.b && k.card[0][0] === 'M' && k.card[0][1] === 'M'; }
function parentKeys_(KEY, k) { return [].concat(KEY.entities[k.a].key || [], KEY.entities[k.b].key || []); }
function maxMarks_(KEY) {
  var q = { entities: Object.keys(KEY.entities).length, attributes: 0, optional: 0, relationships: KEY.relationships.length,
    schema: (KEY.marking.schema && KEY.marking.schema.bestOf) || KEY.schema.length };
  Object.keys(KEY.entities).forEach(function (n) { q.attributes += KEY.entities[n].attrs.length; });
  KEY.relationships.forEach(function (k) { q.attributes += (k.attrs || []).length; if (k.partA[0] === 'P') q.optional++; if (k.partB[0] === 'P') q.optional++; });
  if (KEY.marking.composite) {
    // 50-mark style: M:N relationships are composite entities, counted on their own; their parent keys are attributes
    var mnK = KEY.relationships.filter(function (k) { return isMN_(k); });
    q.composite = mnK.length;
    q.relationships = q.cardinality = KEY.relationships.length - mnK.length;
    mnK.forEach(function (k) { q.attributes += parentKeys_(KEY, k).length; });
    q.schemaCols = q.schemaKeys = KEY.schema.length;
  }
  if (KEY.marking.justify) q.justify = KEY.marking.justify.count || 2;
  if (KEY.marking.explain) q.explain = KEY.marking.explain.count || 2;
  var out = { qty: q, cats: {}, erd: 0, schema: 0, total: 0 };
  Object.keys(KEY.marking).forEach(function (id) {
    var m = KEY.marking[id], v = round2_((q[id] || 0) * m.perItem);
    out.cats[id] = v; out[m.group === 'schema' ? 'schema' : 'erd'] += v;
  });
  out.erd = round2_(out.erd); out.schema = round2_(out.schema); out.total = round2_(out.erd + out.schema);
  return out;
}

/* =============================================================
 *  WEB APP
 * ============================================================= */
// The student page is hosted on GitHub Pages and talks to this script as a JSON API.
// Opening the /exec link directly still shows the page if an "Index" HTML file exists here.
var API_FUNCTIONS = {
  apiConfig: apiConfig, apiCheckMatric: apiCheckMatric, apiStart: apiStart, apiSubmit: apiSubmit, apiResult: apiResult,
  apiLeaderboard: apiLeaderboard, apiDashboard: apiDashboard, apiStudentWork: apiStudentWork, apiReports: apiReports, apiSetSetting: apiSetSetting,
  apiProgress: apiProgress, apiLive: apiLive, apiMyReport: apiMyReport, apiSetSection: apiSetSection,
  apiAddTime: apiAddTime, apiMyTime: apiMyTime
};

function doGet(e) {
  init_();
  setup_();
  if (e && e.parameter && e.parameter.fn) return runApi_(e.parameter.fn, JSON.parse(e.parameter.args || '[]'));
  try {
    return HtmlService.createHtmlOutputFromFile('Index')
      .setTitle('My Bakery ERD Lab')
      .addMetaTag('viewport', 'width=device-width, initial-scale=1')
      .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
  } catch (err) {
    return json_({ ok: true, msg: 'My Bakery ERD Lab API is running. Students use the GitHub Pages link.' });
  }
}

function doPost(e) {
  init_();
  setup_();
  var body = {};
  try { body = JSON.parse((e && e.postData && e.postData.contents) || '{}'); } catch (err) { return json_({ error: 'Bad request' }); }
  return runApi_(body.fn, body.args || []);
}

function runApi_(fn, args) {
  var f = API_FUNCTIONS[fn];
  if (!f) return json_({ error: 'Unknown function: ' + fn });
  try { return json_({ data: f.apply(null, args) }); }
  catch (err) { return json_({ error: String(err && err.message || err) }); }
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

function onOpen() {
  SpreadsheetApp.getUi().createMenu('🧁 Lab 8')
    .addItem('Set up / repair the tabs', 'menuSetup')
    .addSeparator()
    .addItem('Release answers to students', 'menuRelease')
    .addItem('Hide answers again', 'menuHide')
    .addItem('Show leaderboard', 'menuLeaderOn')
    .addItem('Hide leaderboard', 'menuLeaderOff')
    .addSeparator()
    .addItem('Refresh Dashboard tab', 'menuDashboard')
    .addItem('Re-mark all submissions (after changing AnswerKey)', 'menuRegrade')
    .addToUi();
}
function menuSetup() { setup_(); toast_('Tabs are ready.'); }
function menuRelease() { setSetting_('RELEASE_ANSWERS', true); toast_('Answers released. Students can now open their review.'); }
function menuHide() { setSetting_('RELEASE_ANSWERS', false); toast_('Answers hidden.'); }
function menuLeaderOn() { setSetting_('SHOW_LEADERBOARD', true); toast_('Leaderboard is visible.'); }
function menuLeaderOff() { setSetting_('SHOW_LEADERBOARD', false); toast_('Leaderboard hidden.'); }
function menuDashboard() { buildDashboardTab_(); toast_('Dashboard tab updated.'); }
function menuRegrade() {
  init_();
  var sh = sheet_(SHEET_SUBMISSIONS), n = sh.getLastRow();
  for (var r = 2; r <= n; r++) {
    var json = sh.getRange(r, HEADERS.length).getValue();
    if (!json) continue;
    var g = gradeAnswer_(JSON.parse(json), ANSWER_KEY);
    sh.getRange(r, 5, 1, 3 + CATS.length).setValues([[g.erd, g.schema, g.total].concat(CATS.map(function (c) { return g.cats[c[0]].score; }))]);
  }
  toast_('Re-marked ' + Math.max(0, n - 1) + ' submissions.');
}
function toast_(m) { SpreadsheetApp.getActive().toast(m, 'Lab 8', 6); }

/* =============================================================
 *  CALLED FROM THE WEB PAGE
 * ============================================================= */
function apiConfig() {
  init_();
  var s = settings_();
  return {
    labOpen: s.LAB_OPEN, openSections: s.LAB_OPEN ? openSections_() : [], release: s.RELEASE_ANSWERS, leaderboard: s.SHOW_LEADERBOARD,
    totalMinutes: Number(s.TOTAL_MINUTES) || 0, fkJustify: Math.max((ANSWER_KEY.marking.justify || {}).count || 0, s.FK_JUSTIFY === '' || s.FK_JUSTIFY == null ? 2 : Number(s.FK_JUSTIFY) || 0), now: Date.now(),
    max: MAXES, cats: CATS
  };
}

function apiCheckMatric(matric, cls) {
  matric = normMatric_(matric);
  if (!matric) return { ok: false, msg: 'Please enter your matric number.' };
  if (!settings_().LAB_OPEN) return { ok: false, msg: 'The lab is closed right now.' };
  if (!sectionOpen_(cls)) return { ok: false, msg: (cls || 'Your Section') + ' is not open right now. Your lecturer opens it at your lab time.' };
  var wrong = rosterWrong_(matric, cls); if (wrong) return { ok: false, msg: wrong };
  if (findRow_(matric)) return { ok: false, already: true, msg: 'This matric number has already submitted. Use "Check my result" instead.' };
  return { ok: true };
}

// Records when a student first starts Mission 1, so the timer cannot be reset by
// refreshing, clearing the browser or moving to another computer.
function apiStart(matric, name, cls) {
  matric = normMatric_(matric);
  if (!matric) return { ok: false };
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var props = PropertiesService.getScriptProperties(), k = 'start_' + matric;
    var t = Number(props.getProperty(k));
    var wrong = rosterWrong_(matric, cls); if (wrong) return { ok: false, msg: wrong };
    if (!t && cls && !(settings_().LAB_OPEN && sectionOpen_(cls))) return { ok: false, msg: cls + ' is not open right now.' };
    if (!t) { t = Date.now(); props.setProperty(k, String(t)); }
    // Who started, for the lecturer's live counters (Section and which mission)
    var w = {}; try { w = JSON.parse(props.getProperty('live_' + matric) || '{}'); } catch (e) {}
    w.n = String(name || w.n || '').trim().slice(0, 80); w.c = String(cls || w.c || '').trim().slice(0, 20); w.m = w.m || 1;
    props.setProperty('live_' + matric, JSON.stringify(w));
    return { ok: true, startedAt: t, now: Date.now(), extra: Number(props.getProperty('extra_' + matric)) || 0 };
  } finally { lock.releaseLock(); }
}

// Extra minutes a lecturer gave one student (e.g. a toilet break). The student's page asks every 20 s.
function apiMyTime(matric) {
  matric = normMatric_(matric);
  return { ok: true, extra: Number(PropertiesService.getScriptProperties().getProperty('extra_' + matric)) || 0 };
}
// Lecturer only: add (or take back) minutes for one student who has started
function apiAddTime(pin, matric, minutes) {
  var who = lect_(pin); if (!who) return { ok: false, msg: 'Wrong PIN.' };
  matric = normMatric_(matric); minutes = Math.round(Number(minutes) || 0);
  if (!matric || !minutes || Math.abs(minutes) > 60) return { ok: false, msg: 'Choose between 1 and 60 minutes.' };
  var props = PropertiesService.getScriptProperties();
  if (!props.getProperty('start_' + matric)) return { ok: false, msg: 'This student has not started yet.' };
  var w = {}; try { w = JSON.parse(props.getProperty('live_' + matric) || '{}'); } catch (e) {}
  if (!canSee_(who, w.c)) return { ok: false, msg: 'This student is not in your Section.' };
  var extra = Math.max(0, (Number(props.getProperty('extra_' + matric)) || 0) + minutes);
  props.setProperty('extra_' + matric, String(extra));
  return { ok: true, extra: extra };
}

// The student moved on to Mission 2 (for the lecturer's live counters)
function apiProgress(matric, mission) {
  matric = normMatric_(matric);
  if (!matric) return { ok: false };
  var props = PropertiesService.getScriptProperties(), raw = props.getProperty('live_' + matric);
  if (!raw) return { ok: false };
  var w = JSON.parse(raw); w.m = Math.max(Number(w.m) || 1, Number(mission) === 2 ? 2 : 1);
  props.setProperty('live_' + matric, JSON.stringify(w));
  return { ok: true };
}

// Lecturer only: live counts per Section of students who started, are in Mission 1 / 2, and submitted
function apiLive(pin, section) {
  var who = lect_(pin); if (!who) return { ok: false, msg: 'Wrong PIN.' };
  var props = PropertiesService.getScriptProperties().getProperties(), s = settings_();
  var limit = (Number(s.TOTAL_MINUTES) || 0) * 60000, now = Date.now();
  var subm = {}; allRows_().forEach(function (r) { subm[normMatric_(r[2])] = { n: r[1], c: r[3] }; });
  var secs = {}, active = [];
  function bucket(c) { var k = String(c || '').trim() || '(no section)'; return secs[k] = secs[k] || { section: k, started: 0, m1: 0, m2: 0, submitted: 0, timeUp: 0 }; }
  function ok(c) { return canSee_(who, c) && (!section || secKey_(c) === secKey_(section)); }
  Object.keys(props).forEach(function (k) {
    if (k.indexOf('start_') !== 0) return;
    var m = k.slice(6), t = Number(props[k]), w = {};
    try { w = JSON.parse(props['live_' + m] || '{}'); } catch (e) {}
    var sb = subm[m], c = sb ? sb.c : w.c, mins = Math.floor((now - t) / 60000), ex = Number(props['extra_' + m]) || 0;
    if (!ok(c)) return;
    var b = bucket(c); b.started++;
    var st = sb ? 'submitted' : limit && now - t > limit + ex * 60000 + 5 * 60000 ? 'timeUp' : Number(w.m) === 2 ? 'm2' : 'm1';
    b[st]++;
    active.push({ name: (sb && sb.n) || w.n || '', matric: m, cls: c || '', status: st, mins: mins, extra: ex });
  });
  // Submitted students with no start record (e.g. started before this feature) still count
  Object.keys(subm).forEach(function (m) {
    if (props['start_' + m] || !ok(subm[m].c)) return;
    var b = bucket(subm[m].c); b.started++; b.submitted++;
    active.push({ name: subm[m].n, matric: m, cls: subm[m].c, status: 'submitted', mins: null });
  });
  if (!who.all && !section) who.sections.forEach(function (c) { bucket(c); });
  if (section) bucket(section);
  var list = Object.keys(secs).sort().map(function (k) { return secs[k]; });
  var tot = { section: 'Total', started: 0, m1: 0, m2: 0, submitted: 0, timeUp: 0 };
  list.forEach(function (b) { ['started', 'm1', 'm2', 'submitted', 'timeUp'].forEach(function (f) { tot[f] += b[f]; }); });
  var order = { m1: 0, m2: 1, timeUp: 2, submitted: 3 };
  active.sort(function (a, b) { return order[a.status] - order[b.status] || String(a.cls).localeCompare(String(b.cls)) || String(a.name).localeCompare(String(b.name)); });
  return { ok: true, at: now, sections: list, total: tot, people: active, totalMinutes: Number(s.TOTAL_MINUTES) || 0 };
}

function apiSubmit(payload) {
  init_();
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var s = settings_();
    if (!s.LAB_OPEN) return { ok: false, msg: 'The lab is closed. Your answer was not saved. Please tell your lecturer.' };
    var st = payload.student || {};
    var matric = normMatric_(st.matric);
    if (!matric || !st.name) return { ok: false, msg: 'Missing name or matric number.' };
    if (findRow_(matric)) return { ok: false, already: true, msg: 'This matric number has already submitted.' };
    var wrong = rosterWrong_(matric, st.cls); if (wrong) return { ok: false, msg: wrong + ' Your answer was not saved. Please tell your lecturer.' };
    // A Section closed during the lab still accepts work from students who started while it was open
    if (!sectionOpen_(st.cls) && !PropertiesService.getScriptProperties().getProperty('start_' + matric)) return { ok: false, msg: 'Your Section is closed. Your answer was not saved. Please tell your lecturer.' };
    var started = Number(PropertiesService.getScriptProperties().getProperty('start_' + matric));
    if (started) payload.timeUsed = Math.round((Date.now() - started) / 1000);
    var g = gradeAnswer_(payload, ANSWER_KEY);
    var ig = computeIntegrity_(payload.integrity || {}, Math.round(g.total / MAXES.total * 100), payload.timeUsed || 0);
    var json = JSON.stringify({ student: st, erd: payload.erd, schema: payload.schema, timeUsed: payload.timeUsed, integrity: payload.integrity || {} });
    var row = [new Date(), String(st.name).trim(), matric, String(st.cls || '').trim(), g.erd, g.schema, g.total]
      .concat(CATS.map(function (c) { return g.cats[c[0]].score; }))
      .concat([Math.round((payload.timeUsed || 0) / 6) / 10, ig.level, ig.flags.join('; '), explainText_(payload.integrity), json]);
    var sub = sheet_(SHEET_SUBMISSIONS);
    sub.appendRow(row);
    sub.getRange(sub.getLastRow(), COL_INTEG + 1).setBackground({ Green: '#E3F7EF', Yellow: '#FFF6D6', Red: '#FDE3E8' }[ig.level]);
    return { ok: true, result: summary_(g), release: s.RELEASE_ANSWERS, video: s.RELEASE_ANSWERS ? answerVideo_(s) : '' };
  } finally { lock.releaseLock(); }
}

function apiResult(matric, name) {
  init_();
  var hit = findRow_(normMatric_(matric));
  if (!hit) return { ok: false, msg: 'No submission found for this matric number.' };
  var data = JSON.parse(hit.row[HEADERS.length - 1]);
  if (normName_(data.student.name) !== normName_(name)) return { ok: false, msg: 'The name does not match this matric number.' };
  var g = gradeAnswer_(data, ANSWER_KEY);
  var s = settings_();
  var out = { ok: true, student: data.student, result: penSummary_(summary_(g), hit.row), release: s.RELEASE_ANSWERS };
  if (out.release) out.video = answerVideo_(s);
  if (out.release) out.review = { detail: g.detail, erd: data.erd, schema: data.schema, model: modelAnswer_(ANSWER_KEY) };
  return out;
}

// Top students of ONE Section (the student's own); every Section has its own leaderboard
function apiLeaderboard(section) {
  init_();
  var s = settings_();
  if (!s.SHOW_LEADERBOARD) return { ok: false };
  var rows = allRows_().filter(function (r) { return !section || secKey_(r[3]) === secKey_(section); }).map(function (r) { return { name: r[1], cls: r[3], total: Number(r[6]), time: Number(r[COL_TIME]) }; });
  rows.sort(function (a, b) { return b.total - a.total || a.time - b.time; });
  return { ok: true, section: section || '', rows: rows.slice(0, Number(s.LEADERBOARD_SIZE) || 10) };
}

function apiDashboard(pin, section) {
  var who = lect_(pin); if (!who) return { ok: false, msg: 'Wrong PIN.' };
  var rows = allRows_().filter(function (r) { return canSee_(who, r[3]); }), sections = {};
  rows.forEach(function (r) { if (r[3]) sections[r[3]] = 1; });
  if (section) rows = rows.filter(function (r) { return String(r[3]) === String(section); });
  var d = dashboardData_(rows);
  d.sections = Object.keys(sections).sort();
  d.section = section || '';
  d.who = who.name; d.allowed = who.all ? null : who.sections;
  d.sectionsOpen = sectionStates_(who);
  // Class list in Roster tab order, so the Excel export follows the official student list
  d.roster = rosterList_().filter(function (x) { return canSee_(who, x.cls) && (!section || secKey_(x.cls) === secKey_(section)); });
  return { ok: true, data: d, settings: publicSettings_() };
}

// Lecturer only: one student's drawn ERD and schema, marked against the model (any time, not tied to RELEASE_ANSWERS)
function apiStudentWork(pin, matric) {
  init_();
  var who = lect_(pin); if (!who) return { ok: false, msg: 'Wrong PIN.' };
  var hit = findRow_(normMatric_(matric));
  if (!hit || !canSee_(who, hit.row[3])) return { ok: false, msg: 'No submission found for this matric number.' };
  var data = JSON.parse(hit.row[HEADERS.length - 1]);
  var g = gradeAnswer_(data, ANSWER_KEY);
  return { ok: true, student: data.student, result: penSummary_(summary_(g), hit.row), review: { detail: g.detail, erd: data.erd, schema: data.schema, model: modelAnswer_(ANSWER_KEY) } };
}

// Which lecturer a PIN belongs to: the main LECTURER_PIN sees everything; PINs in the Lecturers tab see their Sections
function lect_(pin) {
  init_();
  pin = String(pin || '').trim(); if (!pin) return null;
  var s = settings_();
  if (pin === String(s.LECTURER_PIN).trim()) return { name: 'Admin', all: true, sections: [] };
  var hit = null;
  lecturers_().forEach(function (l) { if (!hit && l.pin && l.pin === pin) hit = l; });
  if (!hit) return null;
  return { name: hit.name, all: s.LECTURER_SEE_ALL === true, sections: hit.sections };
}
function lecturers_() {
  var sh = SpreadsheetApp.getActive().getSheetByName(SHEET_LECTURERS); if (!sh || sh.getLastRow() < 2) return [];
  return sh.getRange(2, 1, sh.getLastRow() - 1, 3).getValues().filter(function (r) { return r[0]; }).map(function (r) {
    return { name: String(r[0]).trim(), pin: String(r[1]).trim(), sections: String(r[2]).split(',').map(function (x) { return x.trim(); }).filter(String) };
  });
}
function secKey_(x) { return String(x || '').replace(/\s+/g, '').toLowerCase(); }
function canSee_(who, sec) { return who.all || who.sections.some(function (x) { return secKey_(x) === secKey_(sec); }); }
// Answer video (ANSWER_VIDEO setting): a Google Drive share link turned into its player link.
// Only sent to students after RELEASE_ANSWERS, because the video shows the answers.
function answerVideo_(s) {
  var v = String(s.ANSWER_VIDEO || '').trim(); if (!v) return '';
  var m = v.match(/\/d\/([\w-]{20,})/) || v.match(/[?&]id=([\w-]{20,})/);
  if (m) return 'https://drive.google.com/file/d/' + m[1] + '/preview';
  return /^https:\/\//.test(v) ? v : '';
}
function publicSettings_() { var s = settings_(); delete s.LECTURER_PIN; return s; }

// Lecturer name for a Section, from the Lecturers tab ("Sec 1, Sec 2 = Name; Sec 4 = Name")
function lecturerFor_(sec) {
  var hit = ''; lecturers_().forEach(function (l) { if (!hit && l.sections.some(function (x) { return secKey_(x) === secKey_(sec); })) hit = l.name; });
  return hit;
}

// Lecturer only: everything needed to build the PDF lab reports (all students, or one section, or one matric)
function apiReports(pin, section, matric) {
  init_();
  var who = lect_(pin); if (!who) return { ok: false, msg: 'Wrong PIN.' };
  var rows = allRows_().filter(function (r) { return canSee_(who, r[3]); });
  if (section) rows = rows.filter(function (r) { return String(r[3]) === String(section); });
  if (matric) rows = rows.filter(function (r) { return normMatric_(r[2]) === normMatric_(matric); });
  return { ok: true, reports: rows.map(function (r) { return reportOf_(r, true); }) };
}
function reportOf_(r, lecturerCopy) {
  var data = {}; try { data = JSON.parse(r[HEADERS.length - 1]); } catch (e) { }
  var g = gradeAnswer_(data, ANSWER_KEY);
  var ts = r[0] instanceof Date ? Utilities.formatDate(r[0], Session.getScriptTimeZone(), 'yyyy-MM-dd HH:mm') : String(r[0] || '');
  var o = { student: { name: String(r[1]), matric: String(r[2]), cls: String(r[3]) }, result: penSummary_(summary_(g), r), erd: data.erd || { entities: [], rels: [] },
    schema: data.schema || { tables: [] }, explain: ((data.integrity || {}).explain || []).map(function (e) { return { q: e.q, a: e.a || '' }; }),
    time: Number(r[COL_TIME]) || 0, submitted: ts, lecturer: lecturerFor_(r[3]), schemaFb: g.detail.schemaFb || null };
  if (lecturerCopy) { o.integ = String(r[COL_INTEG] || ''); o.flags = String(r[COL_FLAGS] || ''); }
  return o;
}

// Student: their OWN report as a PDF (same as the lecturer's, with the integrity record), only after the lecturer releases the answers
function apiMyReport(matric, name) {
  init_();
  if (!settings_().RELEASE_ANSWERS) return { ok: false, msg: 'Your lecturer has not released the answers yet.' };
  var hit = findRow_(normMatric_(matric));
  if (!hit) return { ok: false, msg: 'No submission found for this matric number.' };
  if (normName_(hit.row[1]) !== normName_(name)) return { ok: false, msg: 'The name does not match this matric number.' };
  return { ok: true, report: reportOf_(hit.row, true) };
}

// Open or close one Section (a lecturer can only change their own Sections)
function apiSetSection(pin, section, open) {
  var who = lect_(pin); if (!who) return { ok: false, msg: 'Wrong PIN.' };
  if (!canSee_(who, section)) return { ok: false, msg: 'This is not one of your Sections.' };
  var sh = sheet_(SHEET_SECTIONS), vals = sh.getDataRange().getValues();
  for (var i = 1; i < vals.length; i++) if (secKey_(vals[i][0]) === secKey_(section)) { sh.getRange(i + 1, 2).setValue(!!open); return { ok: true, sections: sectionStates_(who) }; }
  sh.appendRow([String(section), !!open]); sh.getRange(sh.getLastRow(), 2).insertCheckboxes().setValue(!!open);
  return { ok: true, sections: sectionStates_(who) };
}
// Roster tab (optional): Matric No | Name | Section. Names are not checked (short names are fine).
// A listed student may only use their own Section. A Section that has students in the Roster
// only accepts matric numbers listed for it. Sections with nobody in the Roster are not restricted.
function rosterMap_() {
  var c = CacheService.getScriptCache(), raw = c.get('roster');
  if (!raw) {
    var sh = SpreadsheetApp.getActive().getSheetByName(SHEET_ROSTER), map = {};
    if (sh && sh.getLastRow() > 1) sh.getRange(2, 1, sh.getLastRow() - 1, 3).getValues().forEach(function (r) {
      var m = normMatric_(r[0]), sec = String(r[2]).trim();
      if (m && sec) map[m] = /^\d+$/.test(sec) ? 'Sec ' + sec : sec;
    });
    raw = JSON.stringify(map); try { c.put('roster', raw, 120); } catch (e) {}
  }
  return JSON.parse(raw);
}
// The Roster rows in the order they are listed (Matric No | Name | Section)
function rosterList_() {
  var sh = SpreadsheetApp.getActive().getSheetByName(SHEET_ROSTER), out = [];
  if (sh && sh.getLastRow() > 1) sh.getRange(2, 1, sh.getLastRow() - 1, 3).getValues().forEach(function (r) {
    var m = normMatric_(r[0]), sec = String(r[2]).trim();
    if (m) out.push({ matric: m, name: String(r[1] || '').trim(), cls: /^\d+$/.test(sec) ? 'Sec ' + sec : sec });
  });
  return out;
}
function rosterWrong_(matric, cls) {
  var map = rosterMap_(), sec = map[normMatric_(matric)];
  if (sec) return secKey_(sec) === secKey_(cls) ? '' : 'Your matric number is registered in ' + sec + ', not ' + (cls || 'this Section') + '. You can only take the lab in your own Section.';
  var listed = Object.keys(map).some(function (m) { return secKey_(map[m]) === secKey_(cls); });
  return listed ? 'Matric number ' + normMatric_(matric) + ' is not in the ' + cls + ' class list. Check that you typed your matric number exactly as registered, or tell your lecturer.' : '';
}

function sectionRows_() {
  var sh = SpreadsheetApp.getActive().getSheetByName(SHEET_SECTIONS); if (!sh || sh.getLastRow() < 2) return [];
  return sh.getRange(2, 1, sh.getLastRow() - 1, 2).getValues().filter(function (r) { return r[0]; })
    .map(function (r) { return { section: String(r[0]).trim(), open: r[1] === true || String(r[1]).toUpperCase() === 'TRUE' }; });
}
function openSections_() { return sectionRows_().filter(function (r) { return r.open; }).map(function (r) { return r.section; }); }
function sectionOpen_(sec) { var k = secKey_(sec); return !!k && sectionRows_().some(function (r) { return r.open && secKey_(r.section) === k; }); }
function sectionStates_(who) { return sectionRows_().filter(function (r) { return canSee_(who, r.section); }); }

function apiSetSetting(pin, name, value) {
  var who = lect_(pin); if (!who) return { ok: false, msg: 'Wrong PIN.' };
  if (['LAB_OPEN', 'RELEASE_ANSWERS', 'SHOW_LEADERBOARD'].indexOf(name) < 0) return { ok: false };
  setSetting_(name, !!value);
  return { ok: true, settings: publicSettings_() };
}

/* =============================================================
 *  SHEET HELPERS
 * ============================================================= */
function setup_() {
  init_();
  var ss = SpreadsheetApp.getActive();
  var sub = ss.getSheetByName(SHEET_SUBMISSIONS) || ss.insertSheet(SHEET_SUBMISSIONS);
  if (sub.getLastRow() > 0 && sub.getRange(1, 1, 1, sub.getLastColumn()).getValues()[0].join('|') !== HEADERS.join('|')) {
    if (sub.getLastRow() === 1) sub.clear();
    else { sub.setName(SHEET_SUBMISSIONS + ' (old ' + Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy-MM-dd HHmm') + ')'); sub = ss.insertSheet(SHEET_SUBMISSIONS); }
  }
  if (sub.getLastRow() === 0) {
    sub.getRange(1, 1, 1, HEADERS.length).setValues([HEADERS]).setFontWeight('bold').setBackground('#FCE4EC');
    sub.setFrozenRows(1);
  }
  var set = ss.getSheetByName(SHEET_SETTINGS) || ss.insertSheet(SHEET_SETTINGS);
  if (set.getLastRow() === 0) {
    set.getRange(1, 1, 1, 3).setValues([['Setting', 'Value', 'What it does']]).setFontWeight('bold').setBackground('#E0F2F1');
    set.setColumnWidth(1, 170); set.setColumnWidth(3, 460);
  }
  for (var i = set.getLastRow(); i >= 2; i--) if (OLD_SETTINGS.indexOf(set.getRange(i, 1).getValue()) >= 0) set.deleteRow(i);
  var have = set.getRange(1, 1, Math.max(1, set.getLastRow()), 1).getValues().map(function (r) { return r[0]; });
  DEFAULT_SETTINGS.forEach(function (d) {
    if (have.indexOf(d[0]) >= 0) return;
    set.appendRow(d);
    if (typeof d[1] === 'boolean') set.getRange(set.getLastRow(), 2).insertCheckboxes().setValue(d[1]);
  });
  if (!ss.getSheetByName(SHEET_SECTIONS)) {
    var sc = ss.insertSheet(SHEET_SECTIONS);
    sc.getRange(1, 1, 1, 2).setValues([['Section', 'Open (tick at the lab time)']]).setFontWeight('bold').setBackground('#FFF3E0');
    sc.setColumnWidth(1, 140); sc.setColumnWidth(2, 220); sc.setFrozenRows(1);
    sc.getRange(2, 1, ALL_SECTIONS.length, 1).setValues(ALL_SECTIONS.map(function (x) { return [x]; }));
    sc.getRange(2, 2, ALL_SECTIONS.length, 1).insertCheckboxes().setValue(false);
  }
  var lec = ss.getSheetByName(SHEET_LECTURERS);
  if (!lec) {
    lec = ss.insertSheet(SHEET_LECTURERS);
    lec.getRange(1, 1, 1, 3).setValues([['Lecturer name', 'PIN (type it here)', 'Sections (comma separated)']]).setFontWeight('bold').setBackground('#EDE7F6');
    lec.setColumnWidth(1, 220); lec.setColumnWidth(2, 160); lec.setColumnWidth(3, 260); lec.setFrozenRows(1);
    if (DEFAULT_LECTURERS.length) lec.getRange(2, 1, DEFAULT_LECTURERS.length, 3).setValues(DEFAULT_LECTURERS);
    lec.getRange(2, 2, 50, 1).setNumberFormat('@');
  }
}

function sheet_(name) { setup_(); return SpreadsheetApp.getActive().getSheetByName(name); }

function settings_() {
  var vals = sheet_(SHEET_SETTINGS).getDataRange().getValues(), s = {};
  DEFAULT_SETTINGS.forEach(function (d) { s[d[0]] = d[1]; });
  vals.slice(1).forEach(function (r) { if (r[0]) s[r[0]] = r[1]; });
  ['LAB_OPEN', 'RELEASE_ANSWERS', 'SHOW_LEADERBOARD'].forEach(function (k) { s[k] = s[k] === true || String(s[k]).toUpperCase() === 'TRUE'; });
  return s;
}

function setSetting_(name, value) {
  var sh = sheet_(SHEET_SETTINGS), vals = sh.getDataRange().getValues();
  for (var i = 1; i < vals.length; i++) if (vals[i][0] === name) { sh.getRange(i + 1, 2).setValue(value); return; }
}

function allRows_() {
  init_();
  var sh = sheet_(SHEET_SUBMISSIONS);
  if (sh.getLastRow() < 2) return [];
  return sh.getRange(2, 1, sh.getLastRow() - 1, HEADERS.length).getValues().filter(function (r) { return r[2]; }).map(penRow_);
}

function findRow_(matric) {
  if (!matric) return null;
  var rows = allRows_();
  for (var i = 0; i < rows.length; i++) if (normMatric_(rows[i][2]) === matric) return { index: i + 2, row: rows[i] };
  return null;
}

function normMatric_(m) { return String(m || '').replace(/\s+/g, '').toUpperCase(); }
function normName_(n) { return String(n || '').replace(/\s+/g, ' ').trim().toUpperCase(); }

function dashboardData_(rows) {
  init_();
  var d = { max: MAXES.total, integrity: { Green: 0, Yellow: 0, Red: 0 }, count: rows.length, avg: 0, high: 0, low: 0, bins: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0], cats: [], classes: [], mistakes: [], students: [] };
  d.erdMax = MAXES.erd; d.schemaMax = MAXES.schema;
  if (!rows.length) return d;
  var totals = rows.map(function (r) { return Number(r[6]) || 0; });
  d.avg = round1_(totals.reduce(function (a, b) { return a + b; }, 0) / rows.length);
  d.high = Math.max.apply(null, totals); d.low = Math.min.apply(null, totals);
  totals.forEach(function (t) { d.bins[Math.min(9, Math.floor(t / MAXES.total * 10))]++; });
  d.cats = CATS.map(function (c, i) {
    var w = MAXES.cats[c[0]], sum = 0;
    rows.forEach(function (r) { sum += Number(r[7 + i]) || 0; });
    return { id: c[0], label: c[1], pct: w ? Math.round(sum / rows.length / w * 100) : 0 };
  });
  var cls = {};
  rows.forEach(function (r) { var k = r[3] || '(no section)'; cls[k] = cls[k] || { n: 0, sum: 0 }; cls[k].n++; cls[k].sum += Number(r[6]) || 0; });
  d.classes = Object.keys(cls).sort().map(function (k) { return { cls: k, n: cls[k].n, avg: round1_(cls[k].sum / cls[k].n) }; });
  var count = {};
  rows.forEach(function (r) {
    try { gradeAnswer_(JSON.parse(r[HEADERS.length - 1]), ANSWER_KEY).mistakes.forEach(function (m) { count[m] = (count[m] || 0) + 1; }); } catch (e) { }
  });
  d.mistakes = Object.keys(count).map(function (k) { return { text: k, n: count[k], pct: Math.round(count[k] / rows.length * 100) }; })
    .sort(function (a, b) { return b.n - a.n; }).slice(0, 12);
  d.students = rows.map(function (r) {
    var ts = r[0] instanceof Date ? Utilities.formatDate(r[0], Session.getScriptTimeZone(), 'yyyy-MM-dd HH:mm') : String(r[0] || '');
    return { name: r[1], matric: r[2], cls: r[3], erd: Number(r[4]), schema: Number(r[5]), total: Number(r[6]),
      cats: CATS.map(function (c, i) { return Number(r[7 + i]) || 0; }), submitted: ts,
      fkWhy: fkWhy_(r[HEADERS.length - 1]), time: Number(r[COL_TIME]), integ: String(r[COL_INTEG] || ''), flags: String(r[COL_FLAGS] || ''), expl: String(r[COL_EXPL] || ''),
      pen: r.pen ? r.pen.marks : 0, penWhy: r.pen ? r.pen.reason : '' };
  });
  d.erdMax = MAXES.erd; d.schemaMax = MAXES.schema;
  d.catMax = CATS.map(function (c) { return MAXES.cats[c[0]]; });
  d.integrity = { Green: 0, Yellow: 0, Red: 0 };
  d.students.forEach(function (x) { if (d.integrity[x.integ] != null) d.integrity[x.integ]++; });
  return d;
}

function fkWhy_(json) {
  try {
    var j = (JSON.parse(json).schema || {}).fkWhy || [];
    if (!Array.isArray(j)) j = [j];
    return j.filter(function (x) { return x && x.fk; }).map(function (x, i) { return (i + 1) + '. ' + x.fk + ': ' + (x.why || ''); }).join('\n');
  } catch (e) { return ''; }
}

function buildDashboardTab_() {
  init_();
  var ss = SpreadsheetApp.getActive();
  var sh = ss.getSheetByName(SHEET_DASHBOARD) || ss.insertSheet(SHEET_DASHBOARD);
  sh.clear(); sh.getCharts().forEach(function (c) { sh.removeChart(c); });
  var d = dashboardData_(allRows_());
  sh.getRange(1, 1, 4, 2).setValues([['Submissions', d.count], ['Average (/' + MAXES.total + ')', d.avg], ['Highest', d.high], ['Lowest', d.low]]);
  sh.getRange(6, 1, 1, 2).setValues([['Topic', 'Class average %']]).setFontWeight('bold');
  var cats = d.cats.slice().sort(function (a, b) { return a.pct - b.pct; });
  if (cats.length) sh.getRange(7, 1, cats.length, 2).setValues(cats.map(function (c) { return [c.label, c.pct]; }));
  var r0 = 9 + Math.max(cats.length, 1);
  sh.getRange(r0, 1, 1, 3).setValues([['Most common mistakes', 'Students', '% of class']]).setFontWeight('bold');
  if (d.mistakes.length) sh.getRange(r0 + 1, 1, d.mistakes.length, 3).setValues(d.mistakes.map(function (m) { return [m.text, m.n, m.pct]; }));
  sh.setColumnWidth(1, 360);
  if (cats.length) {
    sh.insertChart(sh.newChart().setChartType(Charts.ChartType.BAR).addRange(sh.getRange(6, 1, cats.length + 1, 2))
      .setPosition(1, 5, 0, 0).setOption('title', 'Weakest topics (class average %)').setOption('legend', { position: 'none' })
      .setOption('colors', ['#F48FB1']).setOption('hAxis', { minValue: 0, maxValue: 100 }).setOption('width', 640).setOption('height', 380).build());
  }
}

/* =============================================================
 *  INTEGRITY CHECK (flags for the lecturer to review, NOT proof)
 * ============================================================= */
function computeIntegrity_(ig, pct, timeUsed) {
  var pts = 0, flags = [];
  function add(p, msg) { pts += p; flags.push(msg); }
  ig = ig || {};
  if (ig.webdriver) add(5, 'Browser reports it is controlled by automation software');
  if ((ig.untrusted || 0) > 3) add(4, (ig.untrusted) + ' clicks/keys were generated by a script, not a real person');
  if ((ig.blur || 0) > 8) add(2, 'Left the lab page ' + ig.blur + ' times'); else if ((ig.blur || 0) > 3) add(1, 'Left the lab page ' + ig.blur + ' times');
  if ((ig.hiddenSec || 0) > 300) add(1, 'Away from the lab page for ' + Math.round(ig.hiddenSec / 60) + ' min in total');
  if ((ig.fsExit || 0) > 5) add(2, 'Exited fullscreen ' + ig.fsExit + ' times'); else if ((ig.fsExit || 0) > 2) add(1, 'Exited fullscreen ' + ig.fsExit + ' times');
  var cp = (ig.paste || 0) + (ig.copy || 0);
  if (cp >= 4) add(2, 'Tried to copy or paste ' + cp + ' times'); else if (cp >= 1) add(1, 'Tried to copy or paste ' + cp + ' times');
  if ((ig.ctx || 0) >= 3) add(1, 'Right-clicked ' + ig.ctx + ' times');
  if ((ig.drags || 0) >= 5 && (ig.teleDrags || 0) / ig.drags > 0.5) add(2, ig.teleDrags + ' of ' + ig.drags + ' drags jumped straight to place (no hand movement)');
  if ((ig.mouseActions || 0) >= 10 && (ig.noMoveActions || 0) / ig.mouseActions > 0.6) add(2, 'Most clicks happened without any mouse movement before them');
  if ((ig.actions || 0) > 30 && (ig.moves || 0) < 50) add(2, 'Very little mouse movement for ' + ig.actions + ' actions');
  if ((ig.clickN || 0) >= 20 && ig.clickCV != null && ig.clickCV < 0.2) add(2, 'Clicks were evenly timed like a machine (variation ' + Math.round(ig.clickCV * 100) + '%)');
  if (pct >= 70 && timeUsed > 0 && timeUsed < 300) add(4, 'Scored ' + pct + '% in under 5 minutes');
  else if (pct >= 70 && timeUsed > 0 && timeUsed < 900) add(3, 'Scored ' + pct + '% in under 15 minutes');
  (ig.explain || []).forEach(function (e, i) {
    if (e.pasted) add(2, 'Explanation ' + (i + 1) + ' was pasted');
    else if (e.cps > 12) add(2, 'Explanation ' + (i + 1) + ' was typed faster than a person can type (' + e.cps + ' chars/sec)');
    if (!e.timeout && String(e.a || '').trim().length < 15) add(1, 'Explanation ' + (i + 1) + ' is very short');
  });
  if ((ig.reloads || 0) > 3) add(1, 'Reloaded the page ' + ig.reloads + ' times');
  return { score: pts, level: pts >= 5 ? 'Red' : pts >= 2 ? 'Yellow' : 'Green', flags: flags };
}
function explainText_(ig) {
  return ((ig && ig.explain) || []).map(function (e, i) { return 'Q' + (i + 1) + ': ' + e.q + '\nA: ' + (e.a || '') ; }).join('\n\n');
}

/* =============================================================
 *  MARKING ENGINE (pure JavaScript, no Google services)
 * ============================================================= */
function round1_(x) { return Math.round(x * 10) / 10; }
function round2_(x) { return Math.round(x * 100) / 100; }
function up_(s) { return String(s || '').trim().toUpperCase().replace(/\s+/g, '_'); }
function lc_(s) { return String(s || '').trim().toLowerCase(); }
function many_(c) { c = String(c || '').toUpperCase(); return c === 'N' ? 'M' : c; }
function sameSet_(a, b) {
  var A = a.map(lc_).sort().join('|'), B = b.map(lc_).sort().join('|');
  return A === B;
}
function inList_(name, list) { return (list || []).map(lc_).indexOf(lc_(name)) >= 0; }
function uniq_(list) { var seen = {}; return list.filter(function (x) { var k = lc_(x); if (seen[k]) return false; seen[k] = 1; return true; }); }
function relLabel_(k) { return k.a === k.b ? k.a + ' ' + k.name + ' ' + k.b + ' (recursive)' : k.a + ' ' + k.name + ' ' + k.b; }

function gradeAnswer_(ans, KEY) {
  init_();
  var strict = KEY.strictAttributes !== false, pen = KEY.penaliseExtras !== false;
  var erd = ans.erd || { entities: [], rels: [] }, sch = ans.schema || { tables: [] };
  var ents = erd.entities || [], rels = erd.rels || [];
  var mistakes = [], detail = { entities: {}, missingEntities: [], attrs: {}, rels: {}, missingRels: [], special: [], tables: {}, missingTables: [] };
  var raw = {};

  /* ---- Entities ---- */
  var byName = {}, keyNames = Object.keys(KEY.entities), good = 0, bad = 0;
  ents.forEach(function (e) {
    var n = up_(e.name);
    if (KEY.entities[n] && !byName[n]) { byName[n] = e; good++; detail.entities[e.id] = { ok: true }; }
    else {
      bad++;
      detail.entities[e.id] = { ok: false, hint: (KEY.wrongEntityHints || {})[n] || (byName[n] ? 'This entity is drawn twice.' : 'This is not an entity in the scenario.') };
      mistakes.push('Wrong entity drawn: ' + n);
    }
  });
  keyNames.forEach(function (n) { if (!byName[n]) { detail.missingEntities.push(n); mistakes.push('Missing entity: ' + n); } });
  raw.entities = pen ? Math.max(0, good - bad) : good;

  /* ---- Attributes (entity attributes + relationship attributes) ---- */
  var attrGood = 0, attrBad = 0, multiOk = true, skillMulti = false;
  ents.forEach(function (e) {
    var k = detail.entities[e.id].ok ? KEY.entities[up_(e.name)] : null;
    var list = [], seen = {};
    (e.attrs || []).forEach(function (a) {
      var belongs = !!(k && inList_(a.name, k.attrs.concat(k.optional || [])));
      var keyOk = !k || (!!a.key === inList_(a.name, k.key));
      var mOk = !k || (!!a.multi === inList_(a.name, k.multi));
      if (a.multi && !(k && inList_(a.name, k.multi))) multiOk = false;
      if (k && inList_(a.name, k.multi) && a.multi) skillMulti = true;
      var dup = seen[lc_(a.name)]; seen[lc_(a.name)] = 1;
      var marked = !!(k && !dup && inList_(a.name, k.attrs) && (!strict || (keyOk && mOk)));
      if (marked) attrGood++;
      if (k && !belongs && !dup) attrBad++;
      list.push({ name: a.name, ok: belongs, keyOk: keyOk, multiOk: mOk, marked: marked });
    });
    detail.attrs[e.id] = { list: list, missing: [] };
  });
  keyNames.forEach(function (n) {
    var k = KEY.entities[n], e = byName[n];
    if (!e) return;
    var names = (e.attrs || []).map(function (a) { return a.name; });
    k.attrs.forEach(function (x) { if (!inList_(x, names)) { detail.attrs[e.id].missing.push(x); mistakes.push('Missing attribute: ' + n + '.' + x); } });
    detail.attrs[e.id].list.forEach(function (x) {
      if (!x.ok) mistakes.push('Wrong attribute on ' + n + ': ' + x.name);
      else if (!x.keyOk) mistakes.push('Key not underlined correctly: ' + n + '.' + x.name);
      else if (!x.multiOk) mistakes.push('Multivalued (double oval) wrong: ' + n + '.' + x.name);
    });
  });

  /* ---- Relationships, cardinality, optional circles ---- */
  var entById = {}; ents.forEach(function (e) { entById[e.id] = e; });
  var compBad = 0;
  var used = {}, relGood = 0, relBad = 0, circGood = 0, circBad = 0, recursiveFound = false, unitPriceOk = false, compGood = 0, cardGood = 0;
  rels.forEach(function (r) {
    var A = entById[r.a] ? up_(entById[r.a].name) : '?', B = entById[r.b] ? up_(entById[r.b].name) : '?';
    var idx = -1;
    KEY.relationships.forEach(function (k, i) {
      if (idx < 0 && !used[i] && ((k.a === A && k.b === B) || (k.a === B && k.b === A))) idx = i;
    });
    var rattrs = (r.attrs || []).map(function (a) { return typeof a === 'string' ? a : a.name; });
    // On a composite entity the parent keys are drawn as its key attributes: they are expected, not extra
    if (r.assoc && entById[r.a] && entById[r.b]) {
      var pk = {}; [entById[r.a], entById[r.b]].forEach(function (e) { (e.attrs || []).forEach(function (a) { if (a.key) pk[up_(a.name)] = 1; }); });
      // the model keys of the parents too, so a key the student forgot to underline on the parent is not penalised twice. ros, 13 Dec 2026
      [up_(entById[r.a].name), up_(entById[r.b].name)].forEach(function (n) { ((KEY.entities[n] || {}).key || []).forEach(function (x) { pk[up_(x)] = 1; }); });
      rattrs = rattrs.filter(function (n) { return !pk[up_(n)]; });
    }
    if (idx < 0) {
      relBad++;
      attrBad += rattrs.length;
      if (r.assoc && KEY.marking.composite) compBad++;
      detail.rels[r.id] = { ok: false, hint: A === B ? 'There is no such recursive relationship.' : 'There is no relationship between ' + A + ' and ' + B + ' in the model answer.' };
      mistakes.push('Wrong relationship: ' + A + ' - ' + B);
      return;
    }
    used[idx] = true;
    var k = KEY.relationships[idx];
    var sides = (k.a === k.b) ? [[r.cardA, r.cardB, r.partA, r.partB], [r.cardB, r.cardA, r.partB, r.partA]]
      : (k.a === A) ? [[r.cardA, r.cardB, r.partA, r.partB]] : [[r.cardB, r.cardA, r.partB, r.partA]];
    var best = null;
    sides.forEach(function (s, si) {
      k.card.forEach(function (opt) {
        var cA = many_(s[0]) === opt[0], cB = many_(s[1]) === opt[1];
        var pA = inList_(s[2] || 'T', k.partA), pB = inList_(s[3] || 'T', k.partB);
        var sc = (cA ? 2 : 0) + (cB ? 2 : 0) + (pA ? 1 : 0) + (pB ? 1 : 0);
        if (!best || sc > best.sc) best = { sc: sc, cA: cA, cB: cB, pA: pA, pB: pB, s: s, flip: si === 1 || k.a !== A };
      });
    });
    var mn = k.card[0][0] === 'M' && k.card[0][1] === 'M', mode = KEY.compositeMN || 'either', newM = !!KEY.marking.composite;
    var assocMissing = mn && best.cA && best.cB && !r.assoc && mode !== 'either';
    // a composite entity must also show the key of each parent entity, underlined, so it matches the relational schema
    var needKeys = (r.assoc || KEY.marking.composite) && mn && k.a !== k.b ? [].concat(KEY.entities[k.a].key || [], KEY.entities[k.b].key || []) : [];
    var keyed = {}; (r.attrs || []).forEach(function (a) { if (a && a.key) keyed[up_(a.name)] = 1; });
    var compKeysOk = needKeys.every(function (n) { return keyed[up_(n)]; });
    if (KEY.marking.composite && !r.assoc) compKeysOk = true;
    if (newM) {
      if (mn && k.a !== k.b) {
        // composite entity: 1 mark for the composite (pair + symbol, 1 and M drawn for you); plain M:N diamond gets half
        if (r.assoc) compGood++;
        else if (best.cA && best.cB) { if (mode !== 'required') compGood += 0.5; mistakes.push('M:N not drawn as a composite entity: ' + relLabel_(k)); }
        else mistakes.push('M:N not drawn as a composite entity: ' + relLabel_(k));
        // parent keys are attributes of the composite entity
        needKeys.forEach(function (n) { if (keyed[up_(n)]) attrGood++; else mistakes.push('Composite entity needs the key of each parent entity, underlined: ' + relLabel_(k) + ' (' + n + ')'); });
      } else {
        relGood++;
        if (best.cA && best.cB && !r.assoc) cardGood++; else mistakes.push(r.assoc ? 'Not an M:N relationship, so not a composite entity: ' + relLabel_(k) : 'Wrong cardinality: ' + relLabel_(k));
      }
    }
    else if (best.cA && best.cB && !assocMissing && compKeysOk) relGood++;
    else if (assocMissing) { if (mode === 'half') relGood += 0.5; mistakes.push('M:N not drawn as a composite entity: ' + relLabel_(k)); }
    else if (!compKeysOk && best.cA && best.cB) mistakes.push('Composite entity needs the key of each parent entity, underlined: ' + relLabel_(k));
    else mistakes.push('Wrong cardinality: ' + relLabel_(k));
    // optional circles: a side the student made optional ('P')
    [[best.s[2], k.partA], [best.s[3], k.partB]].forEach(function (x) {
      if ((x[0] || 'T') !== 'P') { if (x[1][0] === 'P') mistakes.push('Missing optional circle: ' + relLabel_(k)); return; }
      if (x[1][0] === 'P') circGood++; else if (!inList_('P', x[1])) { circBad++; mistakes.push('Optional circle not needed: ' + relLabel_(k)); }
    });
    var sA = best.flip ? { c: best.cB, p: best.pB } : { c: best.cA, p: best.pA };
    var sB = best.flip ? { c: best.cA, p: best.pA } : { c: best.cB, p: best.pB };
    var attrOk = sameSet_(uniq_(rattrs), k.attrs || []);
    uniq_(rattrs).forEach(function (a) { if (inList_(a, k.attrs)) attrGood++; else attrBad++; });
    if (k.a === k.b) recursiveFound = true;
    if ((k.attrs || []).length && attrOk) unitPriceOk = true;
    if (!attrOk) mistakes.push('Relationship attribute wrong on: ' + relLabel_(k));
    detail.rels[r.id] = { ok: true, cardA: sA.c && !assocMissing, cardB: sB.c && !assocMissing, partA: sA.p, partB: sB.p, attrOk: attrOk, assocMissing: assocMissing, keysOk: compKeysOk, expected: modelRelText_(k) + (mn && mode !== 'either' ? ', drawn as a composite entity' : '') };
  });
  KEY.relationships.forEach(function (k, i) { if (!used[i]) { detail.missingRels.push(modelRelText_(k)); mistakes.push('Missing relationship: ' + relLabel_(k)); } });
  raw.attributes = pen ? Math.max(0, attrGood - attrBad) : attrGood;
  if (KEY.marking.composite) {
    var plainBad = relBad - compBad;
    raw.relationships = pen ? Math.max(0, relGood - plainBad) : relGood;
    raw.cardinality = cardGood;
    raw.composite = pen ? Math.max(0, compGood - compBad) : compGood;
  } else raw.relationships = pen ? Math.max(0, relGood - relBad) : relGood;
  raw.optional = pen ? Math.max(0, circGood - circBad) : circGood;

  /* ---- Special elements (feedback only) ---- */
  var multiRel = KEY.relationships.filter(function (k) { return (k.attrs || []).length; })[0];
  detail.special = [
  ];
  // Built from the answer key, so it fits any case study
  Object.keys(KEY.entities).forEach(function (n) {
    (KEY.entities[n].multi || []).forEach(function (a) { detail.special.push({ label: a + ' drawn as a multivalued attribute (double oval) of ' + n, ok: skillMulti && multiOk }); });
  });
  KEY.relationships.forEach(function (k) {
    if (k.a === k.b) detail.special.push({ label: k.name + ' drawn as a recursive (unary) relationship on ' + k.a, ok: recursiveFound });
  });
  if (multiRel) detail.special.push({ label: multiRel.attrs.join(', ') + ' drawn on the ' + multiRel.name + ' relationship', ok: unitPriceOk });
  detail.special.forEach(function (x) { if (!x.ok) mistakes.push('Not done: ' + x.label); });

  /* ---- Relational schema: best N correct tables ---- */
  var variants = [KEY.schema].concat((KEY.schemaVariants || []).map(function (v) {
    return KEY.schema.filter(function (t) { return (v.remove || []).indexOf(t.name) < 0; }).map(function (t) {
      var c = (v.change || {})[t.name]; if (!c) return t;
      return { name: t.name, cols: c.cols || t.cols, optional: c.optional || t.optional, pk: c.pk || t.pk, fk: c.fk || t.fk };
    });
  }));
  var bestS = null;
  var sm = KEY.marking.schema || {}, bestOf = sm.bestOf || KEY.schema.length, minFK = Math.min(bestOf, sm.minWithFK || 0);
  variants.forEach(function (tables) {
    var s = gradeSchema_(sch.tables || [], tables, KEY.schemaRequireFK, KEY.schemaColsIgnoreFK);
    // tables without any FK can fill at most (bestOf - minWithFK) of the counted places
    s.correct = Math.min(bestOf, s.correctFK + Math.min(s.correctPlain, bestOf - minFK));
    if (!bestS || s.correct > bestS.correct) bestS = s;
  });
  raw.schema = bestS.correct;
  if (KEY.marking.schemaCols) {
    var bestN = null;
    variants.forEach(function (tables) { var s2 = gradeSchema_(sch.tables || [], tables, KEY.schemaRequireFK, KEY.schemaColsIgnoreFK); if (!bestN || s2.colsOk + s2.keysOk > bestN.colsOk + bestN.keysOk) bestN = s2; });
    bestS = bestN;
    raw.schemaCols = pen ? Math.max(0, bestS.colsOk - bestS.extraTables) : bestS.colsOk;
    raw.schemaKeys = bestS.keysOk;
  }
  detail.tables = bestS.detail; detail.missingTables = bestS.missing; detail.modelSchema = bestS.model;
  detail.schemaFb = schemaFeedback_(sch.tables || [], bestS.detail, KEY);
  mistakes = mistakes.concat(bestS.mistakes);

  /* ---- Foreign key justifications (auto-marked) ---- */
  if (KEY.marking.justify) {
    var jNeed = KEY.marking.justify.count || 2, jGood = 0, jSeen = {};
    detail.fkJustify = (sch.fkWhy || []).slice(0, jNeed).map(function (j, i) {
      var r = fkJustifyCheck_(j, sch.tables || [], bestS.detail, KEY);
      if (r.ok && !jSeen[lc_(j.fk)]) { jGood++; jSeen[lc_(j.fk)] = 1; }
      else if (r.ok) { r.ok = false; r.why = 'The same foreign key was justified twice.'; }
      if (!r.ok) mistakes.push('FK justification ' + (i + 1) + ' (' + (j.fk || 'none') + '): ' + r.why);
      return r;
    });
    raw.justify = jGood;
  }

  /* ---- Explain-your-choice answers (auto-marked) ---- */
  if (KEY.marking.explain) {
    var eNeed = KEY.marking.explain.count || 2, eGood = 0;
    detail.explain = (((ans.integrity || {}).explain) || []).slice(0, eNeed).map(function (e, i) {
      var r = explainCheck_(e, KEY); if (r.ok) eGood++;
      else mistakes.push('Explanation ' + (i + 1) + ': ' + r.why);
      return r;
    });
    raw.explain = eGood;
  }

  /* ---- Scores ---- */
  var cats = {}, erdT = 0, schT = 0;
  CATS.forEach(function (c) {
    var id = c[0], m = KEY.marking[id], qty = MAXES.qty[id] || 0;
    var score = round2_(Math.min(qty, Math.max(0, raw[id] || 0)) * m.perItem);
    cats[id] = { score: score, max: MAXES.cats[id], label: c[1], group: c[2] };
    if (c[2] === 'schema') schT += score; else erdT += score;
  });
  return { cats: cats, erd: round2_(erdT), schema: round2_(schT), total: round2_(erdT + schT), max: MAXES.total, detail: detail, mistakes: uniq_(mistakes) };
}

/* One FK justification earns its mark when (1) the chosen column is a real FK of the matching model table
   and (2) the student's sentence names the table it references (e.g. "CUSTOMER" or "customer"). */
function fkRefTable_(col, KEY) {
  var refs = KEY.fkRefs || {}; if (refs[lc_(col)]) return refs[lc_(col)];
  var t = KEY.schema.filter(function (k) { return k.pk.length === 1 && lc_(k.pk[0]) === lc_(col); })[0];
  return t ? t.name : '';
}
function fkJustifyCheck_(j, tables, tdetail, KEY) {
  var fk = String((j && j.fk) || ''), why = String((j && j.why) || ''), dot = fk.lastIndexOf('.');
  var out = { fk: fk, ok: false, why: '' };
  if (dot < 0) { out.why = 'No foreign key was chosen.'; return out; }
  var tn = fk.slice(0, dot), col = fk.slice(dot + 1);
  var t = tables.filter(function (x) { return (x.name || '(no name)') === tn && (x.cols || []).some(function (c) { return c.fk && lc_(c.name) === lc_(col); }); })[0];
  if (!t) { out.why = 'Choose a column that is marked as FK in your tables.'; return out; }
  var dd = t && tdetail[t.id];
  var kt = dd && dd.ok ? KEY.schema.filter(function (k) { return k.name === dd.matched; })[0] : null;
  if (!kt) { out.why = 'The table ' + tn + ' does not match a table in the model answer.'; return out; }
  if (!inList_(col, kt.fk)) { out.why = col + ' is not a foreign key of ' + kt.name + '.'; return out; }
  var ref = fkRefTable_(col, KEY); out.ref = ref;
  var norm = function (s) { return ' ' + String(s).toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim() + ' '; };
  var text = norm(why), words = text.trim().split(' ').length;
  if (words < 6) { out.why = 'The explanation is too short.'; return out; }
  if (ref && text.indexOf(norm(ref)) < 0 && text.replace(/ /g, '').indexOf(ref.toLowerCase().replace(/[^a-z0-9]/g, '')) < 0) { out.why = 'It does not say which table it references (' + ref + ').'; return out; }
  out.ok = true; return out;
}

/* An explain-your-choice answer earns its mark when it was typed (not pasted), has at least 10 words,
   names something from the case study (an entity, table, attribute or relationship) and uses ERD or schema terms. */
function explainCheck_(e, KEY) {
  var a = String((e && e.a) || ''), out = { q: (e && e.q) || '', ok: false, why: '' };
  var norm = function (s) { return ' ' + String(s).toLowerCase().replace(/[^a-z0-9:]+/g, ' ').trim() + ' '; };
  var text = norm(a), words = text.trim() ? text.trim().split(' ').length : 0;
  if (e && e.pasted) { out.why = 'The answer was pasted, not typed.'; return out; }
  if (words < 10) { out.why = 'The answer is too short (at least 10 words).'; return out; }
  // Only words that belong to this case study count. Everyday words that also fit other cases
  // (name, address, has, place...) are left out, so an answer about another case gets no mark. ros, 12 Dec 2026
  var generic = ['name', 'address', 'location', 'position', 'quantity', 'telephone', 'description', 'has', 'place'].concat(KEY.explainGenericWords || []);
  var names = Object.keys(KEY.entities);
  KEY.schema.forEach(function (t) { names.push(t.name); t.cols.forEach(function (c) { names.push(c); }); });
  KEY.relationships.forEach(function (k) { names.push(k.name); if (k.composite) names.push(k.composite); });
  names = names.filter(function (n) { return generic.indexOf(String(n).toLowerCase()) < 0; });
  var flat = text.replace(/ /g, '');
  // a name may be followed by a plural s ("workers", "branches")
  var onCase = names.some(function (n) { var m = norm(n).trim(); if (m.length < 3) return false;
    return new RegExp(' ' + m.replace(/ /g, ' ?') + '(s|es)? ').test(text) || (m.indexOf(' ') > 0 && flat.indexOf(m.replace(/ /g, '')) >= 0); });
  if (!onCase) { out.why = 'It does not name any entity, table or attribute from the case study.'; return out; }
  var terms = ['one', 'many', '1:m', 'm:n', '1:1', 'cardinality', 'optional', 'mandatory', 'circle', 'participat', 'key', 'unique', 'identif', 'attribute',
    'multivalued', 'recursive', 'unary', 'composite', 'table', 'column', 'primary', 'foreign', 'pk', 'fk', 'references', 'refer', 'relationship', 'entity'];
  // plain words with the same meaning (optional / many / linking), ros, 13 Dec 2026
  var plain = ['may or may not', 'may not', 'not all', 'not a must', 'does not have to', 'a lot of', 'connect'];
  if (plain.some(function (w) { return text.indexOf(' ' + w) >= 0; })) { out.ok = true; return out; }
  if (!terms.some(function (w) { return w.length <= 3 ? text.indexOf(' ' + w + ' ') >= 0 : text.indexOf(w) >= 0; })) { out.why = 'It does not explain using ERD or schema ideas (cardinality, keys, tables...).'; return out; }
  out.ok = true; return out;
}

function gradeSchema_(studentTables, keyTables, requireFK, looseCols) {
  var st = studentTables.map(function (t) {
    var cols = [], seen = {};
    (t.cols || []).forEach(function (c) { var k = lc_(c.name); if (!seen[k]) { seen[k] = 1; cols.push(c); } });
    return { id: t.id, name: t.name, cols: cols };
  });
  var pairs = [];
  keyTables.forEach(function (k, ki) {
    st.forEach(function (t, ti) {
      var S = t.cols.map(function (c) { return c.name; }).filter(function (n) { return !inList_(n, k.optional); });
      var inter = S.filter(function (n) { return inList_(n, k.cols); }).length;
      var jac = inter / (S.length + k.cols.length - inter || 1);
      if (jac >= 0.34) pairs.push({ ki: ki, ti: ti, jac: jac + (up_(t.name) === k.name ? 0.001 : 0) });
    });
  });
  pairs.sort(function (a, b) { return b.jac - a.jac; });
  var kUsed = {}, tUsed = {}, res = { correct: 0, correctFK: 0, correctPlain: 0, colsOk: 0, keysOk: 0, extraTables: 0, tables: 0, pk: 0, fk: 0, max: keyTables.length, detail: {}, missing: [], mistakes: [] };
  pairs.forEach(function (p) {
    if (kUsed[p.ki] || tUsed[p.ti]) return;
    kUsed[p.ki] = tUsed[p.ti] = true;
    var k = keyTables[p.ki], t = st[p.ti];
    var names = t.cols.map(function (c) { return c.name; });
    var hits = names.filter(function (n) { return inList_(n, k.cols); }).length;
    var extras = names.filter(function (n) { return !inList_(n, k.cols.concat(k.optional || [])); });
    var missingCols = k.cols.filter(function (n) { return !inList_(n, names); });
    var colScore = Math.max(0, (hits - extras.length) / k.cols.length);
    if (looseCols) {
      // "Correct columns" ignores foreign keys that are not part of the primary key (those are marked under PK and FK)
      var fkOnly = (k.fk || []).filter(function (n) { return !inList_(n, k.pk); });
      var kc = k.cols.filter(function (n) { return !inList_(n, fkOnly); });
      var sc = t.cols.filter(function (c) { return !inList_(c.name, fkOnly) && !(c.fk && !c.pk && !inList_(c.name, kc)); }).map(function (c) { return c.name; });
      var h2 = sc.filter(function (n) { return inList_(n, kc); }).length, x2 = sc.filter(function (n) { return !inList_(n, kc.concat(k.optional || [])); }).length;
      colScore = kc.length ? Math.max(colScore, (h2 - x2) / kc.length) : colScore;
    }
    var pkOk = p.jac >= 0.5 && sameSet_(t.cols.filter(function (c) { return c.pk; }).map(function (c) { return c.name; }), k.pk);
    var fkOk = p.jac >= 0.5 && sameSet_(t.cols.filter(function (c) { return c.fk; }).map(function (c) { return c.name; }), k.fk);
    res.tables += colScore; if (pkOk) res.pk++; if (fkOk) res.fk++;
    if (colScore >= 1) res.colsOk++; if (pkOk && fkOk) res.keysOk++;
    var counted = colScore >= 1 && pkOk && (!requireFK || fkOk); if (counted) { if (k.fk.length) res.correctFK++; else res.correctPlain++; }
    if (colScore < 1) res.mistakes.push('Wrong columns in table: ' + k.name);
    if (!pkOk) res.mistakes.push('Wrong primary key in table: ' + k.name);
    if (!fkOk && requireFK) res.mistakes.push('Wrong foreign key in table: ' + k.name);
    res.detail[t.id] = {
      ok: true, counted: counted, colsOk: colScore >= 1, matched: k.name, extraCols: extras, missingCols: missingCols, pkOk: pkOk, fkOk: fkOk,
      cols: t.cols.map(function (c) { return { name: c.name, ok: inList_(c.name, k.cols.concat(k.optional || [])), pkOk: !!c.pk === inList_(c.name, k.pk), fkOk: !!c.fk === inList_(c.name, k.fk) }; }),
      expected: schemaText_(k)
    };
  });
  st.forEach(function (t, ti) {
    if (tUsed[ti]) return;
    res.tables -= 0.5; res.extraTables++;
    res.detail[t.id] = { ok: false, hint: 'This table does not match any table in the model answer.' };

  });
  keyTables.forEach(function (k, ki) { if (!kUsed[ki]) res.missing.push(schemaText_(k)); });
  res.tables = Math.max(0, res.tables);
  res.model = keyTables.map(schemaText_);
  return res;
}

/* Plain-language feedback on the relational schema, per student table and overall (shown in the review and the PDF report).
   It only explains; marks come from gradeSchema_. */
function schemaFeedback_(studentTables, det, KEY) {
  var K = KEY.schema, byName = {};
  K.forEach(function (k) { byName[k.name] = k; });
  var refOf = function (col) {
    var f = (KEY.fkRefs || {})[lc_(col)]; if (f) return f;
    var t = K.filter(function (k) { return k.pk.length === 1 && lc_(k.pk[0]) === lc_(col); })[0]; return t ? t.name : '';
  };
  var isComp = function (k) { return k.pk.length >= 2 && k.pk.every(function (c) { return inList_(c, k.fk); }); };
  var multiOf = function (k) { return k.pk.length >= 2 && !isComp(k) ? k.pk.filter(function (c) { return !inList_(c, k.fk); }) : []; };
  var parents = function (k) { return k.fk.map(refOf).filter(String); };
  var plain = function (k) { return k.name + '(' + k.cols.join(', ') + ')'; };
  var compFor = function (a, b) { return K.filter(function (k) { if (!isComp(k)) return false; var p = parents(k); return p.indexOf(a) >= 0 && p.indexOf(b) >= 0; })[0]; };
  var rules = {}, out = { tables: [], general: [] }, penX = KEY.penaliseExtras !== false, explained = {};
  (studentTables || []).forEach(function (t) {
    var td = det[t.id], tName = t.name || '(no name)', notes = [];
    var k;
    if (!td || !td.ok) {
      var hint = (KEY.wrongEntityHints || {})[up_(t.name)], same = byName[up_(t.name)];
      rules.extra = (rules.extra || 0) + 1;
      if (!same) {
        notes.push('This table is not in the model answer, so it gets no marks' + (penX ? ' (and 0.5 is taken off the columns mark).' : '.') + (hint ? ' ' + hint : ''));
        out.tables.push({ id: t.id, name: tName, ok: false, marks: 'Columns 0 / 0.5 · PK and FK 0 / 0.5', notes: notes }); return;
      }
      notes.push('The columns are too different from ' + same.name + ' in the model answer, so this table could not be matched and gets no marks (and 0.5 is taken off the columns mark). The model is ' + plain(same) + '.');
      k = same; td = { pkOk: false, fkOk: false, colsOk: false }; explained[k.name] = 1;
    } else k = byName[td.matched];
    if (!k) return;
    var allK = k.cols.concat(k.optional || []), names = (t.cols || []).map(function (c) { return c.name; });
    var own = k.pk.length === 1 ? k.pk[0] : '';
    if (up_(t.name) !== k.name) notes.push('This table matches ' + k.name + ' in the model answer (check the table name).');
    // columns that should not be here
    (t.cols || []).forEach(function (c) {
      if (inList_(c.name, allK)) return;
      var R = refOf(c.name), RK = byName[R];
      if (R && RK && R !== k.name) {
        if (own && inList_(own, RK.fk)) { rules.side = 1; notes.push(c.name + ' should not be here. ' + k.name + ' is on the "1" side of its relationship with ' + R + ', so the foreign key goes in ' + R + ' (the "many" side): put ' + own + ' in ' + R + ' as a foreign key.'); return; }
        var C = compFor(k.name, R);
        if (C) { rules.mn = 1; notes.push(c.name + ' should not be here. ' + k.name + ' and ' + R + ' have an M:N relationship, so neither table holds the other\'s key. Make a composite table ' + plain(C) + ' instead.'); return; }
        notes.push(c.name + ' should not be here: ' + k.name + ' does not hold the key of ' + R + '.'); return;
      }
      var M = K.filter(function (x) { return inList_(c.name, multiOf(x)) && own && inList_(own, x.fk); })[0];
      if (M) { rules.multi = 1; notes.push(c.name + ' is a multivalued attribute (double oval), so it cannot be a column here. Put it in its own table ' + plain(M) + '.'); return; }
      var X = K.filter(function (x) { return x !== k && inList_(c.name, x.cols) && !inList_(c.name, x.fk); })[0];
      notes.push(c.name + ' does not belong in this table' + (X ? ' (it belongs in ' + X.name + ')' : '') + '.');
    });
    // columns that are missing
    k.cols.forEach(function (n) {
      if (inList_(n, names)) return;
      if (inList_(n, k.fk) && !inList_(n, k.pk)) {
        var R = refOf(n);
        if (R === k.name) notes.push('Missing foreign key ' + n + '. This is a unary (recursive) relationship on ' + k.name + ', so ' + k.name + ' holds ' + n + ', which refers to ' + (own || 'the primary key') + ' of another row in the same table.');
        else { rules.side = 1; notes.push('Missing foreign key ' + n + '. ' + k.name + ' is on the "many" side of its relationship with ' + R + ', so ' + k.name + ' must hold the primary key of ' + R + '.'); }
      }
      else notes.push('Missing column ' + n + '.');
    });
    // key marks on columns that are in the right table
    (t.cols || []).forEach(function (c) {
      if (!inList_(c.name, allK)) return;
      var shouldPK = inList_(c.name, k.pk), shouldFK = inList_(c.name, k.fk);
      if (shouldPK && !c.pk) notes.push('Underline ' + c.name + ': it is ' + (k.pk.length > 1 ? 'part of ' : '') + 'the primary key.');
      if (!shouldPK && c.pk) notes.push(c.name + ' is not ' + (k.pk.length > 1 ? 'part of ' : '') + 'the primary key here.');
      if (shouldFK && !c.fk) notes.push('Mark ' + c.name + ' as a foreign key: it refers to ' + (refOf(c.name) || 'its parent table') + '.');
      if (!shouldFK && c.fk) notes.push(c.name + ' is not a foreign key here.');
    });
    if (td.pkOk && !(t.cols || []).some(function (c) { return c.pk; }) && k.pk.length) notes.push('No primary key is underlined.');
    var cm = td.colsOk ? 0.5 : 0, km = td.pkOk && td.fkOk ? 0.5 : 0;
    out.tables.push({ id: t.id, name: tName, ok: !notes.length, marks: 'Columns ' + cm + ' / 0.5 · PK and FK ' + km + ' / 0.5', notes: notes.length ? notes : ['Correct.'] });
  });
  // tables that are missing
  var used = {}; Object.keys(det).forEach(function (id) { if (det[id] && det[id].ok) used[det[id].matched] = 1; });
  K.forEach(function (k) {
    if (used[k.name] || explained[k.name]) return;
    if (isComp(k)) { rules.mn = 1; var p = parents(k); out.general.push('Missing composite table ' + plain(k) + ' for the M:N relationship between ' + p.join(' and ') + '.'); }
    else if (multiOf(k).length) { rules.multi = 1; out.general.push('Missing table ' + plain(k) + ' for the multivalued attribute ' + multiOf(k).join(', ') + ' of ' + parents(k).join(', ') + '.'); }
    else out.general.push('Missing table ' + plain(k) + '.');
  });
  var R2 = [];
  if (rules.side) R2.push('Rule: in a 1:M relationship the foreign key always goes in the table on the "many" (M) side, never on the "1" side.');
  if (rules.mn) R2.push('Rule: every M:N relationship becomes its own composite table. Its primary key is the primary keys of both parent tables, and each one is also a foreign key.');
  if (rules.multi) R2.push('Rule: a multivalued attribute becomes its own table with the parent\'s primary key plus the attribute, both underlined as the primary key.');
  if (rules.extra && penX && KEY.marking && KEY.marking.schemaCols) out.general.push(rules.extra + ' table(s) did not match any model table, so ' + (rules.extra * 0.5) + ' was taken off the columns mark.');
  out.general = R2.concat(out.general);
  return out;
}

function schemaText_(k) {
  return k.name + '(' + k.cols.concat(k.optional || []).map(function (c) {
    var s = c; if (inList_(c, k.pk)) s = '_' + s + '_'; if (inList_(c, k.fk)) s += '*'; if (inList_(c, k.optional)) s = '[' + s + ']'; return s;
  }).join(', ') + ')';
}

function modelRelText_(k) {
  var c = k.card[0], rec = k.a === k.b;
  var t = k.a + ' ' + c[0] + ' : ' + (c[0] === 'M' && c[1] === 'M' ? 'N' : c[1]) + ' ' + k.b + ' (' + k.name + (rec ? ', recursive' : '') + ')';
  var circ = [];
  if (k.partA[0] === 'P') circ.push(rec ? 'on the ' + c[1] + ' side' : 'next to ' + k.b);
  if (k.partB[0] === 'P') circ.push(rec ? 'on the ' + c[0] + ' side' : 'next to ' + k.a);
  return t + (circ.length ? ', optional circle ' + circ.join(' and ') : ', no optional circle') + ((k.attrs || []).length ? ', attribute ' + k.attrs.join(', ') + ' on the diamond' : '');
}

function modelAnswer_(KEY) {
  var L = KEY.modelLayout || { entities: {}, relationships: {} }, i = 0;
  var entities = Object.keys(KEY.entities).map(function (n) {
    var k = KEY.entities[n], p = L.entities[n] || [200 + (i % 4) * 400, 200 + Math.floor(i / 4) * 400]; i++;
    return { id: 'm_' + n, name: n, x: p[0], y: p[1], attrs: k.attrs.concat(k.optional || []).map(function (a) { return { name: a, key: inList_(a, k.key), multi: inList_(a, k.multi), optional: inList_(a, k.optional) }; }) };
  });
  var rels = KEY.relationships.map(function (k, j) {
    var p = L.relationships[k.a + '|' + k.b];
    return { id: 'mr' + j, name: k.name, a: 'm_' + k.a, b: 'm_' + k.b, cardA: k.card[0][0], cardB: k.card[0][1] === 'M' && k.card[0][0] === 'M' ? 'N' : k.card[0][1],
      partA: k.partA[0], partB: k.partB[0], attrs: (k.attrs || []).map(function (a) { return { name: a }; }), x: p ? p[0] : null, y: p ? p[1] : null, pinned: !!p };
  });
  rels.forEach(function (r, j) {
    var k = KEY.relationships[j];
    if (KEY.compositeMN && KEY.compositeMN !== 'either' && k.a !== k.b && k.card[0][0] === 'M' && k.card[0][1] === 'M') {
      r.assoc = true; if (k.composite) r.name = k.composite;
      var keys = [].concat(KEY.entities[k.a].key || [], KEY.entities[k.b].key || []).map(function (n) { return { name: n, key: true }; });
      r.attrs = keys.concat(r.attrs); r.pinned = false;
    }
  });
  return { entities: entities, rels: rels };
}

function summary_(g) {
  init_();
  return { total: g.total, max: MAXES.total, erdMax: MAXES.erd, schemaMax: MAXES.schema, erd: g.erd, schema: g.schema, cats: CATS.map(function (c) { return { id: c[0], label: c[1], group: c[2], score: g.cats[c[0]].score, max: g.cats[c[0]].max }; }) };
}

if (typeof module !== 'undefined') module.exports = { gradeAnswer_: gradeAnswer_, modelAnswer_: modelAnswer_, summary_: summary_, dashboardData_: dashboardData_, computeIntegrity_: computeIntegrity_, maxMarks_: maxMarks_, init_: init_ };

/* One-off (11 Dec 2026): re-mark "Schema tables: correct columns" for every submission with the current AnswerKey.
   Run remarkSchemaColumns to SEE the changes in the Execution log. Run remarkSchemaColumnsSAVE to write them.
   Only that column changes; Schema and Total move by the same amount, so other manual edits are kept. */
function remarkSchemaColumns() { return remarkSchemaCols_(false); }
function remarkSchemaColumnsSAVE() { return remarkSchemaCols_(true); }
function remarkSchemaCols_(save) {
  init_();
  var sh = sheet_(SHEET_SUBMISSIONS), n = sh.getLastRow() - 1; if (n < 1) return 'No submissions.';
  var vals = sh.getRange(2, 1, n, HEADERS.length).getValues();
  var ci = 7 + CATS.map(function (c) { return c[0]; }).indexOf('schemaCols');
  var r2 = function (x) { return Math.round(x * 100) / 100; }, lines = [], count = 0;
  vals.forEach(function (r, i) {
    if (!r[2]) return;
    var g; try { g = gradeAnswer_(JSON.parse(r[HEADERS.length - 1]), ANSWER_KEY); } catch (e) { lines.push('Row ' + (i + 2) + ' ' + r[2] + ': answer could not be read'); return; }
    var nw = g.cats.schemaCols.score, old = Number(r[ci]) || 0, d = r2(nw - old);
    if (!d) return;
    count++;
    var F = r2((Number(r[5]) || 0) + d), G = r2((Number(r[6]) || 0) + d);
    lines.push(['Row ' + (i + 2), r[2], r[1], r[3], 'cols ' + old + '>' + nw, 'schema ' + r[5] + '>' + F, 'total ' + r[6] + '>' + G].join(' | '));
    if (save) { sh.getRange(i + 2, ci + 1).setValue(nw); sh.getRange(i + 2, 6).setValue(F); sh.getRange(i + 2, 7).setValue(G); }
  });
  var msg = (save ? 'SAVED ' : 'PREVIEW (nothing saved) ') + count + ' rows change\n' + lines.join('\n');
  Logger.log(msg); return msg;
}

/* ---------- Penalties (lecturer-decided mark deductions) ----------
   Tab "Penalties": Matric No | Name | Section | Marks deducted | Reason | Total before | Total after
   Only Matric No, Marks deducted and Reason are used. The Submissions tab keeps the original marks;
   the penalty is taken off the Total everywhere (dashboard, Excel, leaderboard, student result, PDF cover). */
var SHEET_PENALTIES = 'Penalties';
function penaltyMap_() {
  if (penaltyMap_.cache) return penaltyMap_.cache;
  var sh = SpreadsheetApp.getActive().getSheetByName(SHEET_PENALTIES), map = {};
  if (sh && sh.getLastRow() > 1) sh.getRange(2, 1, sh.getLastRow() - 1, 5).getValues().forEach(function (r) {
    var m = normMatric_(r[0]), n = Math.abs(Number(r[3]) || 0); if (!m || !n) return;
    var p = map[m] || (map[m] = { marks: 0, reason: '' });
    p.marks = Math.round((p.marks + n) * 100) / 100;
    var why = String(r[4] || '').trim(); if (why) p.reason = p.reason ? p.reason + '; ' + why : why;
  });
  return (penaltyMap_.cache = map);
}
// Used by allRows_: the Total column (index 6) is shown after the penalty, and the row remembers it as .pen
function penRow_(r) {
  var p = penaltyMap_()[normMatric_(r[2])]; if (!p) return r;
  var c = r.slice(); c.pen = p; c[6] = Math.max(0, Math.round(((Number(r[6]) || 0) - p.marks) * 100) / 100); return c;
}
// Adds the penalty to a marks summary (from summary_) and lowers its total
function penSummary_(res, row) {
  var p = row && row.pen; if (!p) return res;
  res.penalty = { marks: p.marks, reason: p.reason };
  res.totalBefore = res.total;
  res.total = Math.max(0, Math.round((Number(res.total) - p.marks) * 100) / 100);
  return res;
}
