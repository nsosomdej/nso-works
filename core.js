/* core.js — สถานะ · เรียก API · เส้นทางหน้า · ส่วนประกอบหน้าจอ · เข้าระบบ */
var S = { token: null, boot: null, counts: {}, cache: {} };
var ROUTES = {};
var $ = function (s, r) { return (r || document).querySelector(s); };
var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
function esc(s) { return String(s === null || s === undefined ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
function nl(s) { return esc(s).replace(/\n/g, '<br>'); }
var TH_M = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'];
function thDate(s, withTime) {
  s = String(s || ''); var m = /^(\d{4})-(\d{2})-(\d{2})(?:[ T](\d{2}):(\d{2}))?/.exec(s);
  if (!m) return s;
  return Number(m[3]) + ' ' + TH_M[Number(m[2]) - 1] + ' ' + String(Number(m[1]) + 543).slice(withTime === 'short' ? 2 : 0) + (withTime && m[4] ? ' ' + m[4] + ':' + m[5] + ' น.' : '');
}
function ago(s) {
  if (!s) return ''; var t = new Date(String(s).replace(' ', 'T') + '+07:00').getTime(), d = (Date.now() - t) / 1000;
  if (d < 60) return 'เมื่อสักครู่'; if (d < 3600) return Math.floor(d / 60) + ' นาทีที่แล้ว'; if (d < 86400) return Math.floor(d / 3600) + ' ชม.ที่แล้ว';
  if (d < 86400 * 7) return Math.floor(d / 86400) + ' วันที่แล้ว'; return thDate(s);
}
function fsize(b) { b = Number(b) || 0; if (b < 1024) return b + ' B'; if (b < 1048576) return (b / 1024).toFixed(b < 10240 ? 1 : 0) + ' KB'; if (b < 1073741824) return (b / 1048576).toFixed(1) + ' MB'; return (b / 1073741824).toFixed(2) + ' GB'; }
function typeName(c) { var t = (S.boot.types || []).filter(function (x) { return x.code === c; })[0]; return t ? t.name : c; }
function unitName(id) { var u = (S.boot.units || []).filter(function (x) { return x.id === id; })[0]; return u ? u.name : (id || '-'); }
function lineName(id) { var l = (S.boot.lines || []).filter(function (x) { return x.id === id; })[0]; return l ? l.name : (id || '-'); }
var ST_CLS = { DRAFT: '', PENDING_HEAD: 'warn', PENDING_SUP: 'warn', PENDING_COMM: 'warn', RET_HEAD: 'bad', RET_SUP: 'bad', RET_COMM: 'bad', REGISTERED: 'ok', REJECTED: 'bad', WITHDRAWN: '',
  RECOMMENDED: 'info', DECLINED: '', PREPARING: 'brand', APPROVED: 'ok', SENT: 'ok', CANCELLED: '' };
function stPill(st, name) { return '<span class="pill ' + (ST_CLS[st] || '') + '">' + esc(name || (S.boot.wstatus[st] || S.boot.estatus[st] || st)) + '</span>'; }
function regno(w) { return (w.regNo ? '<span class="regno">' + esc(w.regNo) + '</span>' : '<span class="tiny muted">' + esc(w.id) + '</span>') + (w.demo || /^DEMO-/.test(w.id || '') ? ' <span class="demo-tag" title="ข้อมูลตัวอย่างสำหรับทดลองใช้ ไม่นับ KPI">ตัวอย่าง</span>' : ''); }
var ICONS = { home: 'grid-1x2', works: 'folder2', new: 'plus-circle', inbox: 'inboxes', library: 'collection', events: 'award', reports: 'bar-chart-line', admin: 'gear', me: 'person-circle', file: 'file-earmark', doc: 'file-earmark-text', pdf: 'file-earmark-pdf', img: 'image', image: 'image', video: 'camera-video', audio: 'music-note-beamed', link: 'link-45deg', other: 'file-earmark' };
function icon(n) { return '<i class="bi bi-' + (ICONS[n] || n || 'dot') + '"></i>'; }

/* ---------- API ---------- */
function api(action, payload, opt) {
  opt = opt || {};
  if (!CONFIG.API_URL || /ใส่รหัส|\/s\/\/exec/.test(CONFIG.API_URL)) return Promise.reject(new Error('ยังไม่ได้ใส่ลิงก์ API ใน config.js (ลิงก์ Web app ของ Apps Script ที่ลงท้าย /exec) กรุณาแจ้งผู้ดูแลระบบ'));
  return fetch(CONFIG.API_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ action: action, token: S.token, payload: payload || {} }) })
    .then(function (r) { if (!r.ok) throw new Error('เชื่อมต่อระบบไม่ได้ (' + r.status + ')'); return r.json(); })
    .catch(function (e) { if (e instanceof SyntaxError) throw new Error('ระบบตอบกลับผิดรูปแบบ กรุณาลองใหม่'); if (/Failed to fetch|NetworkError|Load failed/.test(e.message)) throw new Error('ติดต่อเซิร์ฟเวอร์ไม่ได้ กรุณาตรวจสอบอินเทอร์เน็ต หรือแจ้งผู้ดูแลระบบให้ตรวจลิงก์ API'); throw e; })
    .then(function (d) {
      if (d && d.auth === false) { logout(true); throw new Error(d.error); }
      if (!d || !d.ok) throw new Error((d && d.error) || 'เกิดข้อผิดพลาด');
      return d;
    });
}
/** เรียก API พร้อมปุ่มหมุน + แจ้งผิดพลาด */
function act(btn, action, payload, okMsg) {
  if (btn) { btn.disabled = true; btn.dataset.t = btn.innerHTML; btn.innerHTML = '<span class="spin sm"></span> ' + (btn.id === 'l-go' ? 'กำลังตรวจสอบ…' : 'กำลังบันทึก…'); }
  return api(action, payload).then(function (d) { if (okMsg) toast(okMsg, 'ok'); return d; })
    .catch(function (e) { toast(e.message, 'bad'); throw e; })
    .finally(function () { if (btn) { btn.disabled = false; btn.innerHTML = btn.dataset.t; } });
}

/* ---------- UI ---------- */
function toast(msg, cls, ms) {
  var t = document.createElement('div'); t.className = 'toast ' + (cls || ''); t.textContent = msg;
  $('#toast-root').appendChild(t); setTimeout(function () { t.remove(); }, ms || (cls === 'bad' ? 6500 : 3200));
}
function modal(title, body, buttons, opt) {
  opt = opt || {};
  var root = $('#modal-root'), m = document.createElement('div');
  m.className = 'mask';
  m.innerHTML = '<div class="modal ' + (opt.wide ? 'wide' : '') + '" role="dialog" aria-modal="true"><div class="mh"><h2 class="mt0" style="margin:0">' + esc(title) + '</h2><button class="x" aria-label="ปิด">×</button></div><div class="mb"></div>' + (buttons && buttons.length ? '<div class="mf"></div>' : '') + '</div>';
  var mb = $('.mb', m); if (typeof body === 'string') mb.innerHTML = body; else mb.appendChild(body);
  var close = function () { m.remove(); document.removeEventListener('keydown', esck); if (opt.onClose) opt.onClose(); };
  var esck = function (e) { if (e.key === 'Escape') close(); };
  document.addEventListener('keydown', esck);
  $('.x', m).onclick = close;
  m.addEventListener('mousedown', function (e) { if (e.target === m && !opt.sticky) close(); });
  (buttons || []).forEach(function (b) {
    var el = document.createElement('button'); el.className = 'btn ' + (b.cls || ''); el.innerHTML = b.label;
    el.onclick = function () { if (!b.onClick) return close(); var r = b.onClick(el, m); if (r && r.then) r.then(function (v) { if (v !== false) close(); }).catch(function () { }); else if (r !== false) close(); };
    $('.mf', m).appendChild(el);
  });
  root.appendChild(m);
  var f = $('input,textarea,select', mb); if (f && !opt.noFocus) setTimeout(function () { f.focus(); }, 60);
  return { el: m, close: close, body: mb };
}
function confirmBox(title, html, okLabel, cls) {
  return new Promise(function (res) {
    modal(title, html, [{ label: 'ยกเลิก', cls: 'ghost', onClick: function () { res(false); } }, { label: okLabel || 'ยืนยัน', cls: cls || 'pri', onClick: function () { res(true); } }], { onClose: function () { res(false); } });
  });
}
/** กล่องพิมพ์ข้อความ (เหตุผล/ความเห็น) */
function promptBox(title, label, opt) {
  opt = opt || {};
  return new Promise(function (res) {
    var body = '<div class="field"><label>' + esc(label) + (opt.required ? '<span class="req">*</span>' : '') + '</label><textarea id="pb-t" rows="' + (opt.rows || 4) + '" placeholder="' + esc(opt.ph || '') + '"></textarea>' + (opt.hint ? '<div class="hint">' + esc(opt.hint) + '</div>' : '') + '</div>';
    modal(title, body, [{ label: 'ยกเลิก', cls: 'ghost', onClick: function () { res(null); } }, { label: opt.ok || 'ตกลง', cls: opt.cls || 'pri', onClick: function (b, m) { var v = $('#pb-t', m).value.trim(); if (opt.required && !v) { toast('กรุณาพิมพ์' + label, 'bad'); return false; } res(v); } }], { onClose: function () { res(null); } });
  });
}
function loading() { return '<div class="loading"><div class="spin"></div></div>'; }
function emptyBox(ic, text, extra) { return '<div class="empty"><div class="i"><i class="bi bi-' + (ic || 'inbox') + '"></i></div><p>' + text + '</p>' + (extra || '') + '</div>'; }
function stepper(chain, status, doneLabel) {
  var all = ['SUBMIT'].concat(chain).concat(['DONE']), names = { SUBMIT: 'ส่ง', HEAD: 'หัวหน้าหอ', SUP: 'ผู้ตรวจการ', COMM: 'กรรมการ', DONE: 'ขึ้นทะเบียน' };
  var m = /^(PENDING|RET)_(\w+)$/.exec(status || ''), curIdx = status === 'REGISTERED' || status === 'APPROVED' || status === 'SENT' ? all.length - 1 : m ? all.indexOf(m[2]) : 0;
  if (doneLabel) names.DONE = doneLabel;
  return '<div class="stepper">' + all.map(function (s, i) {
    var cls = i < curIdx || (i === curIdx && /REGISTERED|APPROVED|SENT/.test(status)) ? 'done' : i === curIdx ? (m && m[1] === 'RET' ? 'ret' : 'cur') : '';
    if (/DRAFT|PREPARING|RECOMMENDED|WITHDRAWN/.test(status)) cls = i === 0 ? 'cur' : '';
    return (i ? '<div class="bar ' + (i <= curIdx && cls !== '' ? 'done' : '') + '"></div>' : '') + '<div class="step ' + cls + '"><span class="dot">' + (cls === 'done' ? '<i class="bi bi-check-lg"></i>' : cls === 'ret' ? '<i class="bi bi-arrow-counterclockwise"></i>' : i + 1) + '</span>' + names[s] + '</div>';
  }).join('') + '</div>';
}
function selectOpts(list, val, empty) {
  return (empty !== undefined ? '<option value="">' + esc(empty) + '</option>' : '') + list.map(function (o) { var v = typeof o === 'object' ? o.v : o, l = typeof o === 'object' ? o.l : o; return '<option value="' + esc(v) + '"' + (String(v) === String(val) ? ' selected' : '') + '>' + esc(l) + '</option>'; }).join('');
}
function fyOpts(val) { var f = S.boot.fy, a = []; for (var y = f + 1; y >= f - 4; y--) a.push({ v: y, l: 'ปีงบ ' + y }); return selectOpts(a, val); }
function loadScript(src) {
  return new Promise(function (res, rej) {
    if ($('script[data-src="' + src + '"]')) return res();
    var s = document.createElement('script'); s.src = src + '?v=' + CONFIG.BUILD; s.dataset.src = src; s.onload = res; s.onerror = function () { rej(new Error('โหลด ' + src + ' ไม่สำเร็จ')); };
    document.head.appendChild(s);
  });
}
function download(name, blob) {
  var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click();
  setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
}

/* ---------- เส้นทาง ---------- */
function go(h) { if (location.hash === '#/' + h) route(); else location.hash = '#/' + h; }
var _dirty = null;
function setDirty(fn) { _dirty = fn; }
window.addEventListener('beforeunload', function (e) { if (_dirty && _dirty()) { e.preventDefault(); e.returnValue = ''; } });
window.addEventListener('hashchange', function () { route(); });
function route() {
  if (!S.token) return renderLogin();
  if (_dirty && _dirty() && !confirm('มีข้อมูลที่ยังไม่บันทึก ต้องการออกจากหน้านี้หรือไม่?')) { history.back(); return; }
  _dirty = null;
  var h = (location.hash || '#/home').replace(/^#\/?/, ''), parts = h.split('/'), name = parts[0] || 'home';
  var fn = ROUTES[name] || ROUTES.home;
  layout(name);
  var old = $('#page'), page = old.cloneNode(false);   // หน้าใหม่ทุกครั้ง: ผลลัพธ์ที่มาช้าของหน้าเดิมจะไม่เขียนทับ
  old.parentNode.replaceChild(page, old);
  page.innerHTML = loading();
  window.scrollTo(0, 0);
  try { fn(page, parts.slice(1)); } catch (e) { page.innerHTML = '<div class="note bad">' + esc(e.message) + '</div>'; console.error(e); }
}
function navItems() {
  var u = S.boot.user, c = S.counts || {}, inboxN = (c.works || 0) + (c.entries || 0) + (c.ack || 0) + (c.unconfirmed || 0);
  var a = [['home', 'หน้าแรก', 'home'], ['works', 'ผลงานของฉัน', 'works'], ['new', 'ลงทะเบียนผลงาน', 'new']];
  if (u.canReview) a.push(['inbox', 'รอพิจารณา', 'inbox', inboxN]);
  a.push(['library', 'คลังผลงาน', 'library'], ['events', 'กิจกรรม/ประกวด', 'events'], ['reports', 'รายงาน & KPI', 'reports']);
  if (u.isAdmin) a.push(['admin', 'ตั้งค่าระบบ', 'admin']);
  a.push(['me', 'ข้อมูลของฉัน', 'me']);
  return a;
}
var ROUTE_PARENT = { work: 'works', event: 'events', entry: 'events', compare: 'works' };
function initials(n) { n = String(n || '').replace(/^(นาย|นางสาว|นาง|น\.ส\.|ดร\.|พว\.|ภก\.|ภญ\.)\s*/, '').trim(); return n ? n.charAt(0) : '?'; }
function layout(cur) {
  var app = $('#app');
  if (!$('.shell', app)) {
    app.innerHTML = '<div class="shell"><aside class="side"></aside><div class="mainwrap"><header class="topbar"></header><main class="main" id="page"></main></div></div><nav class="bottomnav"></nav>';
  }
  var u = S.boot.user, items = navItems(), on = ROUTE_PARENT[cur] || cur, curItem = items.filter(function (i) { return i[0] === on; })[0];
  $('.side', app).innerHTML = '<div class="side-brand"><div class="side-logo"><img src="logo-hospital.png" alt=""></div><div class="side-txt"><b>คลังผลงานวิชาการ</b><small>ฝ่ายการพยาบาล</small></div></div><nav class="side-nav">' +
    items.map(function (i) { return (i[0] === 'library' ? '<div class="side-sec">คลังและกิจกรรม</div>' : i[0] === 'admin' ? '<div class="side-sec">ผู้ดูแลระบบ</div>' : i[0] === 'me' && !u.isAdmin ? '<div class="side-sec">บัญชี</div>' : '') +
      '<a href="#/' + i[0] + '" class="nav-i' + (on === i[0] ? ' active' : '') + '">' + icon(i[2]) + '<span>' + i[1] + '</span>' + (i[3] ? '<em class="badge">' + i[3] + '</em>' : '') + '</a>'; }).join('') +
    '</nav><div class="side-user"><div class="avatar">' + esc(initials(u.name)) + '</div><div class="grow"><div class="n">' + esc(u.name) + '</div><div class="r">' + esc(u.roleLabel) + '</div></div><button class="btn-side" onclick="logout()" title="ออกจากระบบ" aria-label="ออกจากระบบ"><i class="bi bi-box-arrow-right"></i></button></div>';
  $('.topbar', app).innerHTML = '<img class="tb-logo" src="logo-hospital.png" alt=""><div class="tb-title"><small>คลังผลงานวิชาการ ฝ่ายการพยาบาล</small><b>' + (curItem ? curItem[1] : '') + '</b></div>' +
    '<div class="tb-right"><span class="tb-fy">ปีงบประมาณ ' + esc(S.boot.fy || '') + '</span><a class="tb-user" href="#/me"><span class="avatar sm">' + esc(initials(u.name)) + '</span><span class="tb-un"><b>' + esc(u.name) + '</b><small>' + esc(u.unitName || '') + '</small></span></a></div>';
  var mob = items.filter(function (i) { return /^(home|works|new|inbox|library|events|reports)$/.test(i[0]); }).slice(0, 5);
  $('.bottomnav').innerHTML = mob.map(function (i) { return '<a href="#/' + i[0] + '" class="' + (on === i[0] ? 'on' : '') + '">' + icon(i[2]) + '<span>' + i[1].replace('ลงทะเบียนผลงาน', 'ลงทะเบียน').replace('ผลงานของฉัน', 'ของฉัน').replace('กิจกรรม/ประกวด', 'กิจกรรม').replace('รายงาน & KPI', 'รายงาน').replace('คลังผลงาน', 'คลัง') + '</span>' + (i[3] ? '<em class="badge">' + i[3] + '</em>' : '') + '</a>'; }).join('');
}
function refreshCounts() {
  if (!S.boot.user.canReview) return;
  api('inbox').then(function (d) { S.counts = { works: d.works.length, entries: d.entries.length, ack: d.ack.length, unconfirmed: d.unconfirmed.length }; var cur = (location.hash.replace(/^#\/?/, '').split('/')[0]) || 'home'; layout(cur); }).catch(function () { });
}
function pageHead(title, sub, actions, crumb) {
  return '<div class="pagehead"><div>' + (crumb ? '<div class="crumb">' + crumb + '</div>' : '') + '<h1>' + title + '</h1>' + (sub ? '<div class="sub">' + sub + '</div>' : '') + '</div>' + (actions ? '<div class="gap">' + actions + '</div>' : '') + '</div>';
}

/* ---------- เข้าระบบ ---------- */
function renderLogin(msg) {
  var ret = location.origin + location.pathname;
  var url = CONFIG.HRC_WEB + '#/sso?app=' + encodeURIComponent(CONFIG.HRC_APP_ID) + '&ret=' + encodeURIComponent(ret);
  var d = new Date(), fy = d.getFullYear() + 543 + (d.getMonth() >= 9 ? 1 : 0);
  var feats = [['journal-richtext', 'ลงทะเบียนผลงาน แนบไฟล์ ภาพ วิดีโอ หรือลิงก์'], ['diagram-3', 'รับรองตามสายงาน หัวหน้าหอ ผู้ตรวจการ คณะกรรมการ'], ['patch-check', 'ออกเลขทะเบียนและเก็บเข้าคลังของฝ่าย'], ['megaphone', 'แนะนำผลงานเข้าประกวดและนำเสนอทางอีเมล']];
  $('#app').innerHTML = '<div class="lgn"><div class="lg-bg"><i class="b1"></i><i class="b2"></i><i class="b3"></i></div><div class="lg-grid"></div><div class="lg-wrap"><div class="lg-card">' +
    '<section class="lg-art" aria-hidden="true"><div class="lg-aurora"></div><div class="lg-ring"></div>' +
    '<div class="lg-brand"><div class="lg-logo"><img src="logo-hospital.png" alt=""></div><div><b>ฝ่ายการพยาบาล</b><span>โรงพยาบาลสมเด็จพระบรมราชเทวี ณ ศรีราชา</span></div></div>' +
    '<div class="lg-hero"><div class="lg-kicker"><span class="dot"></span>NSO-Works · ปีงบประมาณ ' + fy + '</div><h1>ระบบคลังผลงานวิชาการ<br><em>ฝ่ายการพยาบาล</em></h1>' +
    '<ul class="lg-feats">' + feats.map(function (f, i) { return '<li style="--i:' + i + '"><i class="bi bi-' + f[0] + '"></i><span>' + f[1] + '</span></li>'; }).join('') + '</ul></div>' +
    '<div class="lg-foot">เวอร์ชัน ' + esc(CONFIG.BUILD) + '</div></section>' +
    '<section class="lg-form"><div class="lg-mlogo"><div class="lg-logo"><img src="logo-hospital.png" alt=""></div><div><b>คลังผลงานวิชาการ</b><small>ฝ่ายการพยาบาล · รพ.สมเด็จฯ</small></div></div>' +
    '<h2 class="lg-title">เข้าสู่ระบบ</h2><p class="lg-sub">ใช้รหัสบุคลากรและรหัสผ่านเดียวกับ SOMDEJ HR Connect</p>' +
    (msg ? '<div class="note bad">' + esc(msg) + '</div>' : '') +
    '<form id="lf" autocomplete="on"><div class="fl"><i class="bi bi-person fl-ic"></i><input class="fl-in" id="l-emp" type="text" inputmode="numeric" autocomplete="username" placeholder=" "><label for="l-emp">รหัสบุคลากร</label></div>' +
    '<div class="fl"><i class="bi bi-lock fl-ic"></i><input class="fl-in" id="l-pw" type="password" autocomplete="current-password" placeholder=" "><label for="l-pw" id="l-pwl">รหัสผ่าน HR Connect</label><button type="button" class="fl-eye" id="l-eye" aria-label="แสดงรหัสผ่าน"><i class="bi bi-eye"></i></button></div>' +
    '<div class="lg-row"><label class="lg-switch"><input type="checkbox" id="l-setup"><span class="sw"></span>ผู้ดูแลระบบ: ใช้รหัสติดตั้ง</label><a href="' + esc(CONFIG.HRC_WEB) + '" target="_blank" rel="noopener">ลืมรหัสผ่าน?</a></div>' +
    '<button class="lg-btn" id="l-go" type="submit">เข้าสู่ระบบ <i class="bi bi-arrow-right"></i></button></form>' +
    '<div class="or">หรือ</div><a class="hrc-btn" href="' + esc(url) + '"><img src="logo-hospital.png" alt="">เข้าผ่านหน้า SOMDEJ HR Connect</a>' +
    '<p class="lg-hint">บุคลากรฝ่ายการพยาบาลทุกคนเข้าใช้ได้ · ผู้ดูแลระบบจากหน่วยงานอื่นต้องได้รับสิทธิ์ก่อน</p></section></div></div></div>';
  $('#l-setup').onchange = function () { $('#l-pwl').textContent = this.checked ? 'รหัสติดตั้ง (SETUP_PASS)' : 'รหัสผ่าน HR Connect'; };
  $('#l-eye').onclick = function () { var p = $('#l-pw'), show = p.type === 'password'; p.type = show ? 'text' : 'password'; this.classList.toggle('on', show); this.innerHTML = '<i class="bi bi-eye' + (show ? '-slash' : '') + '"></i>'; };
  $('#lf').onsubmit = function (e) {
    e.preventDefault();
    var emp = $('#l-emp').value.trim(), pw = $('#l-pw').value;
    if (!emp || !pw) { $('.lg-card').classList.remove('shake'); void $('.lg-card').offsetWidth; $('.lg-card').classList.add('shake'); return toast('กรุณากรอกรหัสบุคลากรและรหัสผ่าน', 'bad'); }
    act($('#l-go'), $('#l-setup').checked ? 'loginSetup' : 'loginHrc', { empCode: emp, password: pw }).then(loggedIn).catch(function () { });
  };
}
function loggedIn(d) {
  S.token = d.token; S.boot = d.boot;
  try { localStorage.setItem('nso_token', d.token); } catch (e) { }
  refreshCounts();
  if (!location.hash || location.hash === '#/' || location.hash === '#/login') location.hash = '#/home'; else route();
}
function logout(expired) {
  if (S.token && !expired) api('ping').catch(function () { });
  S.token = null; S.boot = null; S.cache = {};
  try { localStorage.removeItem('nso_token'); } catch (e) { }
  renderLogin(expired ? 'หมดเวลาการใช้งาน กรุณาเข้าสู่ระบบใหม่' : '');
}
function checkVersion() {
  fetch('version.json?t=' + Date.now()).then(function (r) { return r.json(); }).then(function (v) {
    if (v.build && v.build !== CONFIG.BUILD && !$('.verbar')) { var b = document.createElement('div'); b.className = 'verbar'; b.innerHTML = 'มีระบบรุ่นใหม่ (' + esc(v.build) + ')<button onclick="location.reload(true)">โหลดใหม่</button>'; document.body.appendChild(b); }
  }).catch(function () { });
}
function start() {
  var m = location.search.match(/[?&]hrc_ticket=([a-f0-9]+)/i);
  if (m) {
    history.replaceState(null, '', location.pathname + location.search.replace(/([?&])hrc_ticket=[^&]*&?/, '$1').replace(/[?&]$/, '') + location.hash);
    return api('loginHrcTicket', { ticket: m[1] }).then(loggedIn).catch(function (e) { renderLogin(e.message); });
  }
  try { S.token = localStorage.getItem('nso_token'); } catch (e) { }
  if (!S.token) return renderLogin();
  api('bootstrap').then(function (d) { S.boot = d; refreshCounts(); route(); }).catch(function (e) { if (S.token) { $('#app').innerHTML = '<div class="boot"><p>' + esc(e.message) + '</p><button class="btn pri" onclick="location.reload()">ลองใหม่</button><button class="linkbtn" onclick="logout()">เข้าสู่ระบบใหม่</button></div>'; } });
  checkVersion(); setInterval(checkVersion, 15 * 60000);
}
document.addEventListener('DOMContentLoaded', start);

/* ---------- ข้อมูลของฉัน ---------- */
ROUTES.me = function (page) {
  api('bootstrap').then(function (d) {
    S.boot = d; var u = d.user, muted = (u.prefs && u.prefs.mute) || [];
    page.innerHTML = pageHead('ข้อมูลของฉัน', esc(u.roleLabel)) +
      '<div class="grid g2"><div class="card"><h3>ข้อมูลบุคลากร</h3><div class="section"><div class="lbl">ชื่อ</div>' + esc(u.name) + '</div><div class="section"><div class="lbl">รหัสบุคลากร</div>' + esc(u.emp) + '</div>' +
      '<div class="section"><div class="lbl">ตำแหน่ง</div>' + esc(u.position || '-') + '</div><div class="section"><div class="lbl">หน่วยงาน</div>' + esc(u.unitName) + '</div>' +
      (u.headUnits.length ? '<div class="section"><div class="lbl">หัวหน้าหอของ</div>' + u.headUnits.map(unitName).map(esc).join(', ') + '</div>' : '') +
      (u.supLines.length ? '<div class="section"><div class="lbl">ผู้ตรวจการสาย</div>' + u.supLines.map(lineName).map(esc).join(', ') + '</div>' : '') +
      '<p class="tiny muted">ข้อมูลมาจากทะเบียนบุคลากร/SmartAPI · ถ้าไม่ถูกต้องแจ้งผู้ดูแลระบบ</p></div>' +
      '<div class="card"><h3>อีเมลรับแจ้งเตือน</h3>' +
      (u.email ? '<div class="note ok">ระบบส่งแจ้งเตือนถึง <b>' + esc(u.email) + '</b> ' + (u.emailSource === 'api' ? '(จากระบบบุคลากร)' : '(ท่านตั้งเอง)') + '</div>' : '<div class="note warn"><b>ยังไม่มีอีเมล</b> — กรุณาตั้งอีเมลเพื่อรับแจ้งผลการพิจารณา และคำแนะนำให้ส่งผลงานประกวด (ต้องมีก่อนส่งผลงาน)</div>') +
      '<div class="field"><label>อีเมลของฉัน</label><div class="gap"><input id="me-em" type="email" class="grow" placeholder="name@example.com" value="' + esc(u.emailSelf || '') + '"><button class="btn" id="me-send">ส่งรหัสยืนยัน</button></div></div>' +
      '<div class="field hide" id="me-vb"><label>รหัสยืนยัน 6 หลัก (ดูในอีเมล)</label><div class="gap"><input id="me-code" type="text" inputmode="numeric" maxlength="6" class="grow"><button class="btn pri" id="me-ver">ยืนยัน</button></div></div>' +
      '<div class="gap">' + (u.email ? '<button class="btn sm" id="me-test">ส่งอีเมลทดสอบ</button>' : '') + (u.emailSelf ? '<button class="btn sm bad" id="me-rm">ลบอีเมลที่ตั้งเอง</button>' : '') + '</div>' +
      '<div class="formsec mt"><h3>การแจ้งเตือน</h3><label class="gap small"><input type="checkbox" id="me-mute-p" ' + (muted.indexOf('REMIND_PENDING') >= 0 ? '' : 'checked') + '> รับอีเมลเตือนรายการค้างพิจารณา</label><label class="gap small"><input type="checkbox" id="me-mute-d" ' + (muted.indexOf('REMIND_DEADLINE') >= 0 ? '' : 'checked') + '> รับอีเมลเตือนใกล้กำหนดส่งกิจกรรม</label></div>' +
      '<div class="formsec mt"><button class="btn bad sm" id="me-out">ออกจากระบบทุกอุปกรณ์</button> <button class="btn sm" onclick="logout()">ออกจากระบบ</button></div></div></div>' +
      '<p class="tiny muted mt">รุ่น ' + esc(d.app.version) + ' · build ' + esc(d.app.build) + ' (หน้าเว็บ ' + esc(CONFIG.BUILD) + ')</p>';
    $('#me-send').onclick = function () { var em = $('#me-em').value.trim(); act(this, 'profileEmail', { email: em }).then(function (r) { toast(r.message, 'ok'); $('#me-vb').classList.remove('hide'); $('#me-code').focus(); }).catch(function () { }); };
    $('#me-ver').onclick = function () { act(this, 'profileVerify', { code: $('#me-code').value.trim() }, 'ยืนยันอีเมลแล้ว').then(function () { ROUTES.me(page); }).catch(function () { }); };
    if ($('#me-test')) $('#me-test').onclick = function () { act(this, 'testMyEmail').then(function (r) { toast(r.message, 'ok'); }).catch(function () { }); };
    if ($('#me-rm')) $('#me-rm').onclick = function () { act(this, 'emailRemove', {}, 'ลบแล้ว').then(function () { ROUTES.me(page); }).catch(function () { }); };
    var savePrefs = function () { var mute = []; if (!$('#me-mute-p').checked) mute.push('REMIND_PENDING'); if (!$('#me-mute-d').checked) mute.push('REMIND_DEADLINE'); act(null, 'prefsSave', { mute: mute }, 'บันทึกแล้ว').catch(function () { }); };
    $('#me-mute-p').onchange = savePrefs; $('#me-mute-d').onchange = savePrefs;
    $('#me-out').onclick = function () { confirmBox('ออกจากระบบทุกอุปกรณ์', 'ทุกเครื่องที่เข้าระบบไว้จะต้องเข้าสู่ระบบใหม่', 'ออกทุกอุปกรณ์', 'bad').then(function (y) { if (y) api('logoutAll').then(function () { logout(); }); }); };
  }).catch(function (e) { page.innerHTML = '<div class="note bad">' + esc(e.message) + '</div>'; });
};
