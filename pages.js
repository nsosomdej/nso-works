/* pages.js — หน้าแรก · ผลงานของฉัน · ลงทะเบียน/แก้ไข · หน้าผลงาน · รอพิจารณา · คลังผลงาน · เปรียบเทียบ revision */

/* ---------- หน้าแรก ---------- */
ROUTES.home = function (page) {
  api('home').then(function (d) {
    var u = S.boot.user, st = { draft: 0, pending: 0, ret: 0, reg: 0 };
    d.mine.forEach(function (w) { if (w.status === 'DRAFT') st.draft++; else if (/^PENDING/.test(w.status)) st.pending++; else if (/^RET/.test(w.status)) st.ret++; else if (w.status === 'REGISTERED') st.reg++; });
    var todo = d.myEntries.filter(function (e) { return /^(RECOMMENDED|PREPARING|RET_|APPROVED)/.test(e.status) || (e.status === 'SENT' && (!e.result || e.result === 'รอประกาศผล')); });
    var ret = d.mine.filter(function (w) { return /^RET_/.test(w.status); });
    var inb = d.inbox.works + d.inbox.entries + d.inbox.ack + d.inbox.unconfirmed;
    var h = pageHead('สวัสดี ' + esc(u.name.split(' ')[0]), esc(u.roleLabel) + ' · ' + esc(u.unitName) + ' · ปีงบประมาณ ' + d.fy, '<a class="btn pri" href="#/new"><i class="bi bi-plus-lg"></i> ลงทะเบียนผลงานใหม่</a>');
    if (d.needEmail) h += '<div class="note warn">ท่านยังไม่มีอีเมลในระบบ — <a href="#/me"><b>ตั้งอีเมล</b></a> เพื่อรับแจ้งผลการพิจารณาและคำแนะนำให้ส่งผลงาน (จำเป็นก่อนส่งผลงาน)</div>';
    h += '<div class="grid g4 mb">';
    d.unitKpi.forEach(function (k) {
      h += '<div class="stat brand"><i class="bi bi-bullseye sic"></i><div class="k">KPI หน่วยงาน · ' + esc(k.name) + '</div><div class="v">' + k.registered + ' <small style="font-size:.9rem;font-weight:500">ผลงานขึ้นทะเบียน</small></div><div class="d">' + (k.kpi ? (k.met ? 'ผ่านเกณฑ์ ≥ ' + S.boot.settings.KPI_MIN + ' เรื่อง/ปีงบ' : 'ยังไม่ผ่าน · ต้องมี ≥ ' + S.boot.settings.KPI_MIN + ' เรื่อง') : 'หน่วยนี้ไม่นับ KPI') + '</div><div class="kpibar"><i style="width:' + Math.min(100, k.registered / Math.max(1, S.boot.settings.KPI_MIN) * 100) + '%"></i></div></div>';
    });
    h += '<div class="stat"><i class="bi bi-folder2 sic"></i><div class="k">ผลงานของฉัน</div><div class="v">' + d.mine.length + '</div><div class="d">ขึ้นทะเบียน ' + st.reg + ' · รอพิจารณา ' + st.pending + ' · ร่าง ' + st.draft + '</div></div>';
    if (u.canReview) h += '<a class="stat" href="#/inbox" style="text-decoration:none;color:inherit"><i class="bi bi-inboxes sic"></i><div class="k">รอท่านพิจารณา</div><div class="v" style="color:' + (inb ? 'var(--bad)' : 'inherit') + '">' + inb + '</div><div class="d">ผลงาน ' + d.inbox.works + ' · ส่งประกวด ' + d.inbox.entries + (u.isComm ? ' · รับทราบ ' + d.inbox.ack + ' · ผลรอยืนยัน ' + d.inbox.unconfirmed : '') + '</div></a>';
    h += '</div><div class="grid g-side"><div>';
    if (ret.length || todo.length) {
      h += '<div class="card actbox"><h3>สิ่งที่ต้องทำ</h3><div class="list">';
      ret.forEach(function (w) { h += '<div class="item" onclick="go(\'work/' + w.id + '\')"><div class="grow"><div class="t">' + esc(w.title) + '</div><div class="m">' + stPill(w.status, w.statusName) + ' แก้ไขแล้วกดส่งอีกครั้ง</div></div></div>'; });
      todo.forEach(function (e) {
        var what = e.status === 'RECOMMENDED' ? 'คณะกรรมการแนะนำให้ส่ง — ตอบรับ/ไม่ส่ง' : e.status === 'PREPARING' ? 'เตรียมไฟล์และกดส่ง' + (e.internalDue ? ' ภายใน ' + thDate(e.internalDue) : '') : /^RET/.test(e.status) ? 'ถูกส่งคืน — แก้ไขแล้วส่งใหม่' : e.status === 'APPROVED' ? 'รับรองแล้ว — ส่งถึงผู้จัด แล้วกด "ส่งเวทีแล้ว"' : 'บันทึกผลเมื่อประกาศผล';
        h += '<div class="item" onclick="go(\'entry/' + e.id + '\')"><div class="grow"><div class="t">' + esc(e.eventName) + '</div><div class="m">' + esc(e.title) + '</div><div class="m">' + stPill(e.status, e.statusName) + ' ' + what + '</div></div></div>';
      });
      h += '</div></div>';
    }
    h += '<div class="card"><div class="sp"><h3>ผลงานล่าสุดของฉัน</h3><a href="#/works" class="small">ดูทั้งหมด</a></div>' + (d.mine.length ? '<div class="list">' + d.mine.slice(0, 6).map(workItem).join('') + '</div>' : emptyBox('journal-plus', 'ยังไม่มีผลงาน — เริ่มลงทะเบียนแนวคิดผลงานแรกของท่าน', '<a class="btn pri" href="#/new">ลงทะเบียนผลงาน</a>')) + '</div></div>';
    h += '<div><div class="card"><div class="sp"><h3>กิจกรรมที่เปิดรับ</h3><a href="#/events" class="small">ทั้งหมด</a></div>' + (d.openEvents.length ? '<div class="list">' + d.openEvents.map(function (e) {
      return '<div class="item" onclick="go(\'event/' + e.id + '\')"><div class="grow"><div class="t">' + esc(e.name) + '</div><div class="m"><span>' + esc(e.level || e.scope) + '</span>' + (e.internalDue ? '<span>ส่งภายในฝ่าย ' + thDate(e.internalDue) + '</span>' : '') + '</div></div></div>';
    }).join('') + '</div>' : emptyBox('calendar-event', 'ยังไม่มีกิจกรรมที่เปิดรับ')) + '</div>' +
      '<div class="card"><h3>ขั้นตอนของระบบ</h3><ol class="small" style="padding-left:18px;margin:0;line-height:1.9"><li>ลงทะเบียนผลงาน กรอก 12 หัวข้อ แนบไฟล์</li><li>หัวหน้าหอ → ผู้ตรวจการ → คณะกรรมการ รับรอง</li><li>ได้เลขทะเบียน เก็บเข้าคลังของฝ่าย</li><li>รับคำแนะนำให้ส่งประกวด ทางอีเมล</li><li>เตรียมไฟล์ตามเกณฑ์ ส่งผ่านสายรับรอง แล้วบันทึกผล</li></ol></div></div></div>';
    page.innerHTML = h;
  }).catch(function (e) { page.innerHTML = '<div class="note bad">' + esc(e.message) + '</div>'; });
};
function workItem(w) {
  return '<div class="item" onclick="go(\'work/' + w.id + '\')"><div class="grow"><div class="t">' + esc(w.title) + '</div><div class="m">' + regno(w) + '<span class="typechip">' + esc(w.typeName) + '</span>' + stPill(w.status, w.statusName) +
    '<span>' + esc(w.unitName) + '</span><span>' + ago(w.lastActionAt || w.updatedAt) + '</span>' + (w.ackPending ? '<span class="pill warn">รอกรรมการรับทราบ</span>' : '') + '</div></div></div>';
}

/* ---------- ผลงานของฉัน / ในความรับผิดชอบ ---------- */
ROUTES.works = function (page, args) {
  var u = S.boot.user, scope = args[0] === 'manage' ? 'manage' : 'mine', filt = args[1] || '';
  var f = { '': 'ทั้งหมด', DRAFT: 'ร่าง', PENDING: 'ระหว่างพิจารณา', RET: 'ส่งคืนแก้ไข', REGISTERED: 'ขึ้นทะเบียนแล้ว', WITHDRAWN: 'ถอนเรื่อง' };
  page.innerHTML = pageHead(scope === 'mine' ? 'ผลงานของฉัน' : 'ผลงานในความรับผิดชอบ', scope === 'mine' ? 'ผลงานที่ท่านเป็นเจ้าของหรือสมาชิกทีม' : 'ผลงานของหน่วยงาน/สายที่ท่านดูแล', '<a class="btn pri" href="#/new"><i class="bi bi-plus-lg"></i> ลงทะเบียนผลงาน</a>') +
    ((u.canReview || u.isViewer) ? '<div class="gap mb"><a class="btn sm ' + (scope === 'mine' ? 'pri' : '') + '" href="#/works">ของฉัน</a><a class="btn sm ' + (scope === 'manage' ? 'pri' : '') + '" href="#/works/manage">หน่วยงานที่ดูแล</a></div>' : '') +
    '<div class="tabs">' + Object.keys(f).map(function (k) { return '<button class="' + (k === filt ? 'on' : '') + '" data-f="' + k + '">' + f[k] + '</button>'; }).join('') + '</div><div id="wl">' + loading() + '</div>';
  $$('.tabs button', page).forEach(function (b) { b.onclick = function () { go('works/' + scope + '/' + b.dataset.f); }; });
  api('worksList', { scope: scope, status: filt }).then(function (d) {
    $('#wl').innerHTML = d.rows.length ? '<div class="card"><div class="list">' + d.rows.map(workItem).join('') + '</div></div>' : '<div class="card">' + emptyBox('folder2-open', 'ไม่มีผลงานในหมวดนี้') + '</div>';
  }).catch(function (e) { $('#wl').innerHTML = '<div class="note bad">' + esc(e.message) + '</div>'; });
};

/* ---------- ลงทะเบียน / แก้ไข ---------- */
ROUTES.new = function (page) { workEditor(page, null); };
function fieldHtml(f, val, prefix) {
  var id = (prefix || 'f-') + f.k, req = f.req ? '<span class="req">*</span>' : '', max = Number(S.boot.settings.FIELD_MAX_CHARS) || 4000, h = '';
  if (f.t === 'select') h = '<select id="' + id + '">' + selectOpts(f.opts, val, '— เลือก —') + '</select>';
  else if (f.t === 'date') h = '<input type="date" id="' + id + '" value="' + esc(val || '') + '">';
  else if (f.t === 'multi') h = '<div class="checks" id="' + id + '">' + f.opts.map(function (o) { return '<label><input type="checkbox" value="' + esc(o) + '"' + ((val || []).indexOf(o) >= 0 ? ' checked' : '') + '> ' + esc(o) + '</label>'; }).join('') + '</div>';
  else if (f.t === 'line') h = '<input type="text" id="' + id + '" value="' + esc(val || '') + '" maxlength="300">';
  else h = '<textarea id="' + id + '" rows="' + (f.rows || 3) + '" maxlength="' + max + '" data-cnt="' + (f.words ? 'w' + f.words : 'c' + max) + '">' + esc(val || '') + '</textarea><div class="cnt"></div>';
  return '<div class="field" data-k="' + f.k + '"><label for="' + id + '">' + esc(f.l) + req + '</label>' + (f.h ? '<div class="hint">' + esc(f.h) + '</div>' : '') + h + '</div>';
}
function bindCounters(root) {
  $$('textarea[data-cnt]', root).forEach(function (t) {
    var c = t.nextElementSibling, spec = t.dataset.cnt, upd = function () {
      if (spec[0] === 'w') { var n = (t.value.trim().match(/\S+/g) || []).length, w = Number(spec.slice(1)); c.textContent = n + ' / ' + w + ' คำ'; c.classList.toggle('over', n > w); }
      else { var m = Number(spec.slice(1)); c.textContent = t.value.length > m * 0.7 ? t.value.length + ' / ' + m : ''; c.classList.toggle('over', t.value.length >= m); }
    };
    t.addEventListener('input', upd); upd();
  });
}
function readField(f, prefix) {
  var el = $('#' + (prefix || 'f-') + f.k);
  if (!el) return undefined;
  if (f.t === 'multi') return $$('input:checked', el).map(function (i) { return i.value; });
  return el.value.trim();
}
function workEditor(page, id) {
  var load = id ? api('workGet', { id: id }).then(function (d) { return d.work; }) : Promise.resolve(null);
  load.then(function (w) {
    var u = S.boot.user, isNew = !w;
    if (w && !w.perms.edit) { page.innerHTML = '<div class="note warn">ผลงานนี้แก้ไขไม่ได้ในสถานะ "' + esc(w.statusName) + '"</div><a class="btn" href="#/work/' + w.id + '">กลับ</a>'; return; }
    var st = { type: w ? w.type : '', data: w ? JSON.parse(JSON.stringify(w.data || {})) : {}, members: w ? w.members.slice() : [{ emp: u.emp, name: u.name, position: u.position, unit: u.unitName, role: 'หัวหน้าทีม' }], files: w ? w.files : [] };
    var D = st.data;
    if (isNew) {
      D.unitAddr = unitName(u.unitId) + ' ฝ่ายการพยาบาล โรงพยาบาลสมเด็จพระบรมราชเทวี ณ ศรีราชา';
      D.contactName = u.name; D.contactUnit = unitName(u.unitId); D.contactPhone = u.phone || ''; D.contactEmail = u.email || ''; D.corrEmail = u.email || '';
    }
    var canUnit = isNew && (u.isAdmin || !u.unitKpi);
    var h = pageHead(isNew ? 'ลงทะเบียนผลงานใหม่' : 'แก้ไขผลงาน', isNew ? 'กรอกให้ครบทุกหัวข้อตามแนวทางการส่งผลงาน (HA) ก่อนกดส่ง · บันทึกร่างไว้ก่อนได้' : esc(w.regNo || w.id) + ' · ' + stPill(w.status, w.statusName) + (w.status === 'REGISTERED' ? ' · การแก้ไขจะบันทึกเป็น revision ใหม่' : ''), '', isNew ? '<a href="#/works">ผลงานของฉัน</a> ›' : '<a href="#/work/' + w.id + '">' + esc(w.title) + '</a> ›');
    if (w && /^RET_/.test(w.status)) { var last = (w.reviews || []).filter(function (r) { return r.action === 'RETURN'; }).pop(); if (last) h += '<div class="note bad"><b>ข้อเสนอแนะจาก' + esc(last.stageName) + ' (' + esc(last.byName) + ')</b><div style="white-space:pre-wrap;margin-top:4px">' + esc(last.comment) + '</div></div>'; }
    h += '<div class="card"><h3>1. ประเภทผลงาน<span class="req" style="color:var(--red)">*</span></h3><div class="typegrid" id="e-type">' + S.boot.types.map(function (t) { return '<label><input type="radio" name="type" value="' + t.code + '"' + (st.type === t.code ? ' checked' : '') + '><b>' + esc(t.name) + '</b><small>' + esc(t.hint) + '</small></label>'; }).join('') + '</div>' +
      '<div class="grid g2 mt"><div class="field" style="grid-column:1/-1"><label for="e-title">ชื่อผลงาน<span class="req">*</span></label><div class="hint">ไม่เกิน ' + S.boot.settings.TITLE_WARN_CHARS + ' ตัวอักษรตามเกณฑ์ HA · ถ้ามีคำย่อให้อธิบายในหัวข้อ 1)</div><input id="e-title" type="text" maxlength="250" value="' + esc(w ? w.title : '') + '"><div class="cnt" id="e-tc"></div></div>' +
      (canUnit ? '<div class="field"><label>หน่วยงานเจ้าของผลงาน</label><select id="e-unit">' + selectOpts(S.boot.units.map(function (x) { return { v: x.id, l: x.name }; }), u.unitId) + '</select><div class="hint">ท่านไม่ได้สังกัดหอ/หน่วยงานที่นับ KPI จึงเลือกหน่วยงานได้ · การรับรองจะผ่านหัวหน้าของหน่วยงานที่เลือก</div></div>' : '<div class="field"><label>หน่วยงาน</label><input type="text" disabled value="' + esc(w ? w.unitName : u.unitName) + '"></div>') + '</div>' +
      '<div class="grid g3">' + S.boot.forms.COMMON.slice(0, 3).map(function (f) { return fieldHtml(f, D[f.k]); }).join('') + '</div>' + S.boot.forms.COMMON.slice(3).map(function (f) { return fieldHtml(f, D[f.k]); }).join('') + '</div>';
    h += '<div class="card" id="e-form"></div>';
    h += '<div class="card"><h3>11. รายชื่อผู้พัฒนา/สมาชิกทีม<span class="req" style="color:var(--red)">*</span></h3><p class="hint small muted">ลำดับแรกคือเจ้าของผลงานหลัก (ชื่อบนประกาศนียบัตร) · ค้นหาจากทะเบียนบุคลากร หรือเพิ่มบุคคลภายนอก</p><div id="e-mem"></div>' +
      '<div class="grid g2 mt"><div class="dd"><input type="search" id="e-ms" placeholder="ค้นหาด้วยชื่อหรือรหัสบุคลากร"><div class="menu hide"></div></div><button class="btn" id="e-ext" type="button">+ เพิ่มบุคคลภายนอก/ไม่อยู่ในทะเบียน</button></div></div>';
    h += '<div class="card"><h3>ไฟล์ ภาพ วิดีโอ และลิงก์</h3>' + (w ? '<div class="files mb" id="e-files"></div><div id="e-drop"></div>' : '<div class="note info">บันทึกร่างก่อน แล้วจึงแนบไฟล์ได้ (ระบบสร้างโฟลเดอร์เก็บไฟล์ของผลงานให้อัตโนมัติ)</div>') + '</div>';
    h += '<div class="card noprint" style="position:sticky;bottom:12px;z-index:5"><div class="sp"><span class="small muted" id="e-msg">' + (isNew ? 'ยังไม่ได้บันทึก' : 'แก้ไขล่าสุด ' + ago(w.updatedAt)) + '</span><div class="gap"><button class="btn" id="e-save">บันทึก' + (w && w.status === 'REGISTERED' ? '' : 'ร่าง') + '</button>' + (isNew || w.perms.submit ? '<button class="btn pri" id="e-sub">บันทึกและส่งพิจารณา <i class="bi bi-arrow-right"></i></button>' : '') + '</div></div></div>';
    page.innerHTML = h;
    var renderForm = function () {
      var t = S.boot.types.filter(function (x) { return x.code === st.type; })[0];
      var fe = $('#e-form');
      if (!t) { fe.innerHTML = '<div class="muted">เลือกประเภทผลงานเพื่อแสดงแบบฟอร์ม</div>'; return; }
      var fs = S.boot.forms[t.form];
      fe.innerHTML = '<h3>' + (t.form === 'RES' ? 'แบบฟอร์มผลงานวิจัย (HA National Forum)' : 'แบบฟอร์มส่งผลงาน 12 หัวข้อ (CQI · R2R · Innovation · KM)') + '</h3>' + fs.map(function (f) { return fieldHtml(f, D[f.k]); }).join('');
      bindCounters(fe);
    };
    var collect = function () {
      var t = S.boot.types.filter(function (x) { return x.code === st.type; })[0], all = S.boot.forms.COMMON.concat(t ? S.boot.forms[t.form] : []);
      all.forEach(function (f) { var v = readField(f); if (v !== undefined) D[f.k] = v; });
      return { id: w ? w.id : '', type: st.type, title: $('#e-title').value.trim(), unitId: $('#e-unit') ? $('#e-unit').value : '', data: D, members: st.members };
    };
    var renderMem = function () {
      $('#e-mem').innerHTML = st.members.map(function (m, i) {
        return '<div class="member"><div class="av">' + (i + 1) + '</div><div class="grow"><div class="b">' + esc(m.name) + (m.ext || !m.emp ? ' <span class="pill">ภายนอก</span>' : '') + '</div><div class="tiny muted">' + esc([m.position, m.unit].filter(Boolean).join(' · ')) + '</div></div>' +
          '<input type="text" value="' + esc(m.role || '') + '" data-role="' + i + '" style="max-width:150px" placeholder="บทบาท">' + (i ? '<button class="btn sm ghost" data-up="' + i + '" title="เลื่อนขึ้น"' + (i === 1 ? ' disabled' : '') + '><i class="bi bi-arrow-up"></i></button><button class="btn sm ghost" data-del="' + i + '"><i class="bi bi-x-lg"></i></button>' : '<span class="pill brand">เจ้าของ</span>') + '</div>';
      }).join('');
      $$('[data-role]').forEach(function (x) { x.oninput = function () { st.members[+x.dataset.role].role = x.value; }; });
      $$('[data-del]').forEach(function (x) { x.onclick = function () { st.members.splice(+x.dataset.del, 1); renderMem(); }; });
      $$('[data-up]').forEach(function (x) { x.onclick = function () { var i = +x.dataset.up; var t = st.members[i]; st.members[i] = st.members[i - 1]; st.members[i - 1] = t; renderMem(); }; });
    };
    var renderFiles = function () {
      if (!w) return;
      $('#e-files').innerHTML = st.files.length ? st.files.map(function (f) { return fileCard(f, { remove: true }); }).join('') : '<p class="muted small">ยังไม่มีไฟล์</p>';
      bindDownloads($('#e-files'));
      $$('[data-rm]', $('#e-files')).forEach(function (b) { b.onclick = function () { confirmBox('นำไฟล์ออก', 'ไฟล์ที่เคยอยู่ใน revision ก่อนหน้าจะยังเก็บไว้เป็นประวัติ · ไฟล์ใหม่ที่ยังไม่เคยส่งจะถูกลบเพื่อคืนพื้นที่', 'นำออก', 'bad').then(function (y) { if (y) act(b, 'removeFile', { id: b.dataset.rm, scope: 'work', scopeId: w.id }).then(function () { st.files = st.files.filter(function (f) { return f.id !== b.dataset.rm; }); renderFiles(); }).catch(function () { }); }); }; });
    };
    $$('#e-type input').forEach(function (r) { r.onchange = function () { collect(); st.type = r.value; renderForm(); }; });
    var tc = function () { var n = $('#e-title').value.length, lim = Number(S.boot.settings.TITLE_WARN_CHARS) || 70; $('#e-tc').textContent = n + ' / ' + lim + ' ตัวอักษร' + (n > lim ? ' (ยาวกว่าเกณฑ์ HA)' : ''); $('#e-tc').classList.toggle('over', n > lim); };
    $('#e-title').oninput = tc; tc();
    renderForm(); bindCounters(page); renderMem(); renderFiles();
    if (w) dropZone($('#e-drop'), { scope: 'work', scopeId: w.id }, function (fs) { fs.forEach(function (f) { if (!st.files.some(function (x) { return x.id === f.id; })) st.files.push(f); }); renderFiles(); });
    // ค้นหาสมาชิก
    var ms = $('#e-ms'), menu = $('.dd .menu', page), tmr;
    ms.oninput = function () {
      clearTimeout(tmr); var q = ms.value.trim(); if (q.length < 2) { menu.classList.add('hide'); return; }
      tmr = setTimeout(function () {
        api('peopleSearch', { q: q }).then(function (d) {
          menu.innerHTML = d.rows.length ? d.rows.map(function (p, i) { return '<div data-i="' + i + '"><b>' + esc(p.name) + '</b> <span class="tiny muted">' + esc(p.emp + ' · ' + p.position + ' · ' + p.unitName) + '</span></div>'; }).join('') : '<div class="muted">ไม่พบ</div>';
          menu.classList.remove('hide');
          $$('[data-i]', menu).forEach(function (x) { x.onclick = function () { var p = d.rows[+x.dataset.i]; if (st.members.some(function (m) { return m.emp === p.emp; })) return toast('มีในทีมแล้ว'); st.members.push({ emp: p.emp, name: p.name, position: p.position, unit: p.unitName, role: 'สมาชิก' }); renderMem(); ms.value = ''; menu.classList.add('hide'); }; });
        }).catch(function () { });
      }, 300);
    };
    $('#e-ext').onclick = function () {
      modal('เพิ่มบุคคลภายนอก', '<div class="field"><label>ชื่อ-นามสกุล</label><input id="x-n" type="text"></div><div class="field"><label>ตำแหน่ง</label><input id="x-p" type="text"></div><div class="field"><label>หน่วยงาน/องค์กร</label><input id="x-u" type="text"></div><div class="field"><label>บทบาทในทีม</label><input id="x-r" type="text" value="สมาชิก"></div>',
        [{ label: 'ยกเลิก', cls: 'ghost' }, { label: 'เพิ่ม', cls: 'pri', onClick: function (b, m) { var n = $('#x-n', m).value.trim(); if (!n) { toast('กรุณากรอกชื่อ', 'bad'); return false; } st.members.push({ emp: '', name: n, position: $('#x-p', m).value.trim(), unit: $('#x-u', m).value.trim(), role: $('#x-r', m).value.trim(), ext: true }); renderMem(); } }]);
    };
    var snap = JSON.stringify(collect());
    setDirty(function () { return JSON.stringify(collect()) !== snap; });
    var save = function (btn) {
      var p = collect();
      if (!p.type) { toast('กรุณาเลือกประเภทผลงาน', 'bad'); return Promise.reject(); }
      if (!p.title) { toast('กรุณากรอกชื่อผลงาน', 'bad'); $('#e-title').focus(); return Promise.reject(); }
      if (w && w.status === 'REGISTERED') return promptBox('บันทึกการแก้ไขผลงานที่ขึ้นทะเบียนแล้ว', 'สรุปสิ่งที่แก้ไข (เก็บไว้ใน revision)', { ph: 'เช่น ปรับชื่อเรื่องตามคำแนะนำ เพิ่มผลการดำเนินงานเดือน ม.ค.', ok: 'บันทึก revision ใหม่' })
        .then(function (note) { if (note === null) throw new Error('cancel'); p.note = note; return act(btn, 'workSave', p, 'บันทึกแล้ว'); });
      return act(btn, 'workSave', p, isNew ? 'บันทึกร่างแล้ว — แนบไฟล์ได้เลย' : 'บันทึกแล้ว');
    };
    $('#e-save').onclick = function () { save(this).then(function (d) { snap = JSON.stringify(collect()); setDirty(null); go('work/' + d.work.id + (isNew ? '/edit' : '')); }).catch(function () { }); };
    if ($('#e-sub')) $('#e-sub').onclick = function () {
      var btn = this;
      save(btn).then(function (d) {
        setDirty(null);
        return confirmBox('ส่งผลงานเข้าพิจารณา', '<p>ผลงานจะถูกส่งให้ <b>' + (d.work.chain || []).map(function (s) { return S.boot.stageNames[s]; }).join(' → ') + '</b> ตามลำดับ</p><p class="small muted">ระหว่างพิจารณาแก้ไขไม่ได้ (ถอนเรื่องได้) · ระบบเก็บฉบับนี้เป็น revision ' + (d.work.rev + 1) + '</p>', 'ส่งพิจารณา')
          .then(function (y) { if (!y) return go('work/' + d.work.id); return act(btn, 'workSubmit', { id: d.work.id }, 'ส่งผลงานแล้ว').then(function () { refreshCounts(); go('work/' + d.work.id); }).catch(function () { go('work/' + d.work.id + '/edit'); }); });
      }).catch(function () { });
    };
    document.onkeydown = function (e) { if ((e.ctrlKey || e.metaKey) && e.key === 's' && $('#e-save')) { e.preventDefault(); $('#e-save').click(); } };
  }).catch(function (e) { page.innerHTML = '<div class="note bad">' + esc(e.message) + '</div>'; });
}

/* ---------- หน้าผลงาน ---------- */
var ACT_NAMES = { SUBMIT: 'ส่งผลงาน', RESUBMIT: 'แก้ไขแล้วส่งใหม่', APPROVE: 'เห็นชอบ', RETURN: 'ส่งคืนแก้ไข', REGISTER: 'ขึ้นทะเบียน', REJECT: 'ไม่รับขึ้นทะเบียน', COMMENT: 'ความเห็น', WITHDRAW: 'ถอนเรื่อง', REOPEN: 'นำกลับมาแก้ไข', ACK: 'รับทราบการเปลี่ยนแปลง',
  RECOMMEND: 'แนะนำเข้ากิจกรรม', ACCEPT: 'ตอบรับคำแนะนำ', DECLINE: 'ไม่ส่ง', APPLY: 'สมัครเข้ากิจกรรม', SENT: 'ส่งเวทีแล้ว', RESULT: 'บันทึกผล', CONFIRM: 'ยืนยันผล', CANCEL: 'ยกเลิก', EDIT: 'แก้ไขหลังขึ้นทะเบียน' };
function timeline(rows) {
  if (!rows.length) return emptyBox('clock-history', 'ยังไม่มีประวัติ');
  return '<div class="tl">' + rows.map(function (r) {
    var cls = /APPROVE|REGISTER|ACCEPT|CONFIRM|SENT/.test(r.action) ? 'ok' : /RETURN|REJECT|DECLINE|CANCEL/.test(r.action) ? 'bad' : /COMMENT/.test(r.action) ? 'warn' : '';
    return '<div class="e ' + cls + '"><div class="h">' + esc(ACT_NAMES[r.action] || r.action) + (r.stageName && r.stage ? ' · ขั้น' + esc(r.stageName) : '') + '</div><div class="w">' + esc(r.byName) + ' (' + esc(r.byRole) + ') · ' + thDate(r.at, true) + '</div>' + (r.comment ? '<div class="c">' + esc(r.comment) + '</div>' : '') + '</div>';
  }).join('') + '</div>';
}
function workContent(w) {
  var t = S.boot.types.filter(function (x) { return x.code === w.type; })[0], fs = S.boot.forms.COMMON.concat(t ? S.boot.forms[t.form] : []), D = w.data || {};
  var sec = function (f) { var v = D[f.k]; if (f.t === 'multi') v = (v || []).join(', '); if (f.t === 'date') v = thDate(v); return v ? '<div class="section"><div class="lbl">' + esc(f.l) + '</div><div class="txt">' + esc(v) + '</div></div>' : ''; };
  var team = '<div class="section"><div class="lbl">11) รายชื่อผู้พัฒนา/สมาชิกทีม</div>' + (w.members || []).map(function (m, i) { return '<div>' + (i + 1) + '. ' + esc(m.name) + ' <span class="muted small">' + esc([m.position, m.unit, m.role].filter(Boolean).join(' · ')) + '</span></div>'; }).join('') + '</div>';
  var main = fs.filter(function (f) { return !/^contact/.test(f.k); }), contact = fs.filter(function (f) { return /^contact/.test(f.k); });
  return '<div class="grid g3">' + main.slice(0, 3).map(sec).join('') + '</div>' + main.slice(3).map(sec).join('') + team + contact.map(sec).join('');
}
ROUTES.work = function (page, args) {
  if (args[1] === 'edit') return workEditor(page, args[0]);
  if (args[1] === 'compare') return compareRevs(page, args[0], args[2], args[3]);
  api('workGet', { id: args[0] }).then(function (d) {
    var w = d.work, P = w.perms || {}, u = S.boot.user;
    var back = w.mine ? ['works', 'ผลงานของฉัน'] : P.act ? ['inbox', 'รอพิจารณา'] : w.view === 'full' && (u.canReview || u.isViewer) ? ['works/manage', 'ผลงานในความรับผิดชอบ'] : ['library', 'คลังผลงาน'];
    var h = pageHead('', '', '', '<a href="#/' + back[0] + '">' + back[1] + '</a> ›');
    h += '<div class="card"><div class="whead"><div class="gap">' + regno(w) + '<span class="typechip">' + esc(w.typeName) + '</span>' + stPill(w.status, w.statusName) + (w.progress ? '<span class="pill">' + esc(w.progress) + '</span>' : '') + (w.ackPending ? '<span class="pill warn">รอกรรมการรับทราบการเปลี่ยนแปลง</span>' : '') + '</div>' +
      '<div class="title">' + esc(w.title) + '</div><div class="meta"><span>หน่วยงาน <b>' + esc(w.unitName) + '</b></span><span>เจ้าของ <b>' + esc(w.ownerName) + '</b></span>' + (w.teamSize > 1 ? '<span>ทีม ' + w.teamSize + ' คน</span>' : '') +
      (w.registeredAt ? '<span>ขึ้นทะเบียน ' + thDate(w.registeredAt) + '</span>' : '') + (w.rev ? '<span>revision ' + w.rev + '</span>' : '') + '</div>' + (w.view === 'full' && w.chain ? stepper(w.chain, w.status) : '') + '</div>';
    var btns = [];
    if (P.edit) btns.push('<a class="btn" href="#/work/' + w.id + '/edit"><i class="bi bi-pencil"></i> แก้ไข</a>');
    if (P.submit) btns.push('<button class="btn pri" id="w-sub">ส่งพิจารณา <i class="bi bi-arrow-right"></i></button>');
    if (P.withdraw) btns.push('<button class="btn warn" id="w-wd">ถอนเรื่อง</button>');
    if (P.reopen) btns.push('<button class="btn" id="w-ro">นำกลับมาแก้ไข</button>');
    if (P.remove) btns.push('<button class="btn bad" id="w-del">ลบร่าง</button>');
    if (P.ack) btns.push('<button class="btn ok" id="w-ack"><i class="bi bi-check-lg"></i> รับทราบการเปลี่ยนชื่อ/ประเภท</button>');
    if (P.recommend) btns.push('<button class="btn pri" id="w-rec"><i class="bi bi-megaphone"></i> แนะนำเข้ากิจกรรม</button>');
    if (w.status === 'REGISTERED' && w.mine && S.boot.settings.ALLOW_SELF_APPLY !== 'FALSE') btns.push('<button class="btn" id="w-apply">ส่งเข้ากิจกรรม</button>');
    if (w.view === 'full') btns.push('<button class="btn ghost" id="w-doc"><i class="bi bi-file-earmark-word"></i> Word ตามแบบฟอร์ม</button>');
    if (btns.length) h += '<div class="gap mt">' + btns.join('') + '</div>';
    h += '</div>';
    if (P.act) {
      var comm = P.act === 'COMM';
      h += '<div class="card actbox"><h3>พิจารณาในฐานะ' + esc(S.boot.stageNames[P.act]) + '</h3><div class="field"><label for="w-cm">ความเห็น/ข้อเสนอแนะ</label><textarea id="w-cm" rows="3" placeholder="' + (comm ? 'ความเห็นของคณะกรรมการ (ถ้ามี)' : 'ความเห็นประกอบการเห็นชอบ หรือสิ่งที่ต้องแก้ไข') + '"></textarea></div><div class="gap">' +
        (comm ? '<button class="btn ok" data-a="register"><i class="bi bi-patch-check"></i> รับขึ้นทะเบียน · ออกเลข</button>' : '<button class="btn ok" data-a="approve"><i class="bi bi-check-lg"></i> เห็นชอบ ส่งต่อ' + esc(S.boot.stageNames[w.chain[w.chain.indexOf(P.act) + 1]] || '') + '</button>') +
        '<button class="btn bad" data-a="return"><i class="bi bi-arrow-counterclockwise"></i> ส่งคืนแก้ไข</button>' + (comm ? '<button class="btn ghost" data-a="reject">ไม่รับขึ้นทะเบียน</button>' : '') + '</div></div>';
    }
    if (w.view === 'public') {
      h += '<div class="card"><div class="note info">ท่านเห็นข้อมูลสรุปของผลงานในคลัง · ไฟล์และรายละเอียดเต็มเปิดให้ทีม หัวหน้าหอ ผู้ตรวจการ และคณะกรรมการ</div>' + workContent(w) + '</div>';
      page.innerHTML = h; return;
    }
    var tabs = [['c', 'เนื้อหา'], ['f', 'ไฟล์', w.files.length], ['r', 'การพิจารณา', w.reviews.length], ['v', 'Revision', w.revisions.length], ['e', 'กิจกรรม/ประกวด', w.entries.length]];
    h += '<div class="card"><div class="tabs">' + tabs.map(function (t, i) { return '<button data-t="' + t[0] + '" class="' + (i ? '' : 'on') + '">' + t[1] + (t[2] !== undefined ? '<span class="n">' + t[2] + '</span>' : '') + '</button>'; }).join('') + '</div>' +
      '<div data-p="c">' + workContent(w) + '</div>' +
      '<div data-p="f" class="hide">' + (w.files.length ? '<div class="files">' + w.files.map(function (f) { return fileCard(f); }).join('') + '</div>' : emptyBox('paperclip', 'ยังไม่มีไฟล์')) + (P.edit ? '<p class="mt"><a href="#/work/' + w.id + '/edit">+ เพิ่ม/นำออกไฟล์</a></p>' : '') + '</div>' +
      '<div data-p="r" class="hide">' + timeline(w.reviews) + (P.comment ? '<div class="field mt"><label>เพิ่มความเห็น</label><textarea id="w-c2" rows="2"></textarea></div><button class="btn sm" id="w-c2b">ส่งความเห็น</button>' : '') + '</div>' +
      '<div data-p="v" class="hide"><p class="small muted">ระบบเก็บทุก revision ไว้เพื่อการทบทวนคุณภาพ (QC) · เลือก 2 ฉบับเพื่อเปรียบเทียบ</p><div class="tbl-wrap"><table class="tbl cards"><thead><tr><th></th><th>rev</th><th>เหตุการณ์</th><th>ชื่อผลงาน ณ ขณะนั้น</th><th>หัวข้อที่เปลี่ยน</th><th>โดย</th><th>เมื่อ</th></tr></thead><tbody>' +
      w.revisions.map(function (r) { return '<tr><td><input type="checkbox" data-rv="' + r.rev + '"></td><td data-l="rev"><b>' + r.rev + '</b></td><td data-l="เหตุการณ์">' + esc(ACT_NAMES[r.action] || r.action) + '</td><td data-l="ชื่อ">' + esc(r.title) + '</td><td data-l="เปลี่ยน" class="small">' + esc(r.changed) + (r.note ? '<div class="tiny muted">' + esc(r.note) + '</div>' : '') + '</td><td data-l="โดย">' + esc(r.byName) + '</td><td data-l="เมื่อ" class="nowrap">' + thDate(r.at, true) + '</td></tr>'; }).join('') +
      '</tbody></table></div>' + (w.revisions.length > 1 ? '<button class="btn sm mt" id="w-cmp">เปรียบเทียบ 2 ฉบับที่เลือก</button>' : '') + '</div>' +
      '<div data-p="e" class="hide">' + (w.entries.length ? '<div class="list">' + w.entries.map(function (e) { return '<div class="item" onclick="go(\'entry/' + e.id + '\')"><div class="grow"><div class="t">' + esc(e.eventName) + '</div><div class="m">' + stPill(e.status, e.statusName) + (e.result ? '<span class="pill ' + (/รางวัล|ผ่าน|ได้นำเสนอ/.test(e.result) ? 'ok' : '') + '">' + esc(e.result) + '</span>' : '') + (e.recBy ? '<span>แนะนำโดย ' + esc(e.recBy) + '</span>' : '') + '</div></div></div>'; }).join('') + '</div>' : emptyBox('award', 'ยังไม่ได้ส่งเข้ากิจกรรมใด')) + '</div></div>';
    page.innerHTML = h;
    bindDownloads(page);
    $$('.tabs button', page).forEach(function (b) { b.onclick = function () { $$('.tabs button', page).forEach(function (x) { x.classList.toggle('on', x === b); }); $$('[data-p]', page).forEach(function (p) { p.classList.toggle('hide', p.dataset.p !== b.dataset.t); }); }; });
    var reload = function () { ROUTES.work(page, [w.id]); refreshCounts(); };
    $$('[data-a]', page).forEach(function (b) {
      b.onclick = function () {
        var a = b.dataset.a, cm = $('#w-cm').value.trim();
        if ((a === 'return' || a === 'reject') && !cm) { toast('กรุณาระบุเหตุผล/สิ่งที่ต้องแก้ไขในช่องความเห็น', 'bad'); $('#w-cm').focus(); return; }
        var msg = { approve: 'เห็นชอบและส่งต่อ', register: 'รับขึ้นทะเบียนและออกเลขทะเบียน', return: 'ส่งคืนให้เจ้าของแก้ไข', reject: 'ไม่รับขึ้นทะเบียน' }[a];
        confirmBox(msg, '<p>' + esc(w.title) + '</p>' + (cm ? '<div class="note info" style="white-space:pre-wrap">' + esc(cm) + '</div>' : ''), msg, a === 'return' || a === 'reject' ? 'bad' : 'ok')
          .then(function (y) { if (y) act(b, 'workAct', { id: w.id, action: a, comment: cm }, 'บันทึกการพิจารณาแล้ว').then(function (r) { if (a === 'register') toast('เลขทะเบียน ' + r.work.regNo, 'ok', 6000); reload(); }).catch(function () { }); });
      };
    });
    if ($('#w-sub')) $('#w-sub').onclick = function () { var b = this; confirmBox('ส่งผลงานเข้าพิจารณา', 'ผลงานจะส่งไปที่ <b>' + w.chain.map(function (s) { return S.boot.stageNames[s]; }).join(' → ') + '</b>', 'ส่งพิจารณา').then(function (y) { if (y) act(b, 'workSubmit', { id: w.id }, 'ส่งแล้ว').then(reload).catch(function () { }); }); };
    if ($('#w-wd')) $('#w-wd').onclick = function () { var b = this; promptBox('ถอนเรื่อง', 'เหตุผล (ไม่บังคับ)', { ok: 'ถอนเรื่อง', cls: 'warn' }).then(function (c) { if (c !== null) act(b, 'workWithdraw', { id: w.id, comment: c }, 'ถอนเรื่องแล้ว — แก้ไขแล้วส่งใหม่ได้').then(reload).catch(function () { }); }); };
    if ($('#w-ro')) $('#w-ro').onclick = function () { act(this, 'workReopen', { id: w.id }).then(function () { go('work/' + w.id + '/edit'); }).catch(function () { }); };
    if ($('#w-del')) $('#w-del').onclick = function () { var b = this; confirmBox('ลบร่างผลงาน', 'ลบร่างนี้และไฟล์ที่แนบไว้ (ไฟล์ลงถังขยะ 30 วัน)', 'ลบ', 'bad').then(function (y) { if (y) act(b, 'workDelete', { id: w.id }, 'ลบแล้ว').then(function () { go('works'); }).catch(function () { }); }); };
    if ($('#w-ack')) $('#w-ack').onclick = function () { act(this, 'workAct', { id: w.id, action: 'ack' }, 'รับทราบแล้ว').then(reload).catch(function () { }); };
    if ($('#w-c2b')) $('#w-c2b').onclick = function () { var c = $('#w-c2').value.trim(); if (!c) return toast('กรุณาพิมพ์ความเห็น', 'bad'); act(this, 'workAct', { id: w.id, action: 'comment', comment: c }, 'ส่งความเห็นแล้ว').then(reload).catch(function () { }); };
    if ($('#w-rec')) $('#w-rec').onclick = function () { recommendModal([w.id]); };
    if ($('#w-apply')) $('#w-apply').onclick = function () { applyModal(w); };
    if ($('#w-doc')) $('#w-doc').onclick = function () { docMenu(w); };
    if ($('#w-cmp')) $('#w-cmp').onclick = function () { var s = $$('[data-rv]:checked', page).map(function (x) { return x.dataset.rv; }); if (s.length !== 2) return toast('เลือก 2 ฉบับ', 'bad'); s.sort(function (a, b) { return a - b; }); go('work/' + w.id + '/compare/' + s[0] + '/' + s[1]); };
  }).catch(function (e) { page.innerHTML = '<div class="note bad">' + esc(e.message) + '</div><a class="btn" href="#/home">กลับหน้าแรก</a>'; });
};
function compareRevs(page, id, a, b) {
  Promise.all([api('revisionGet', { id: id, rev: a }), api('revisionGet', { id: id, rev: b })]).then(function (r) {
    var A = r[0].rev, B = r[1].rev, t = S.boot.types.filter(function (x) { return x.code === B.type; })[0], fs = S.boot.forms.COMMON.concat(t ? S.boot.forms[t.form] : []);
    var rows = [['ชื่อผลงาน', A.title, B.title], ['ประเภท', typeName(A.type), typeName(B.type)]];
    fs.forEach(function (f) { var x = A.data[f.k], y = B.data[f.k]; if (f.t === 'multi') { x = (x || []).join(', '); y = (y || []).join(', '); } rows.push([f.l, x || '', y || '']); });
    rows.push(['ทีม', A.members.map(function (m) { return m.name + ' (' + m.role + ')'; }).join('\n'), B.members.map(function (m) { return m.name + ' (' + m.role + ')'; }).join('\n')]);
    rows.push(['ไฟล์', A.files.map(function (f) { return f.name; }).join('\n'), B.files.map(function (f) { return f.name; }).join('\n')]);
    var nChg = rows.filter(function (x) { return x[1] !== x[2]; }).length;
    page.innerHTML = pageHead('เปรียบเทียบ revision ' + a + ' กับ ' + b, nChg + ' หัวข้อที่แตกต่าง (ไฮไลต์สีเหลือง)', '<label class="gap small"><input type="checkbox" id="cmp-only" checked> แสดงเฉพาะที่เปลี่ยน</label><button class="btn" onclick="window.print()">พิมพ์</button>', '<a href="#/work/' + id + '">กลับหน้าผลงาน</a> ›') +
      '<div class="tbl-wrap"><table class="tbl diff"><thead><tr><th style="width:18%">หัวข้อ</th><th>rev ' + a + ' · ' + esc(ACT_NAMES[A.action] || A.action) + ' · ' + thDate(A.at, true) + '</th><th>rev ' + b + ' · ' + esc(ACT_NAMES[B.action] || B.action) + ' · ' + thDate(B.at, true) + '</th></tr></thead><tbody>' +
      rows.map(function (x) { var chg = x[1] !== x[2]; return '<tr class="' + (chg ? '' : 'same') + '"><td class="b small">' + esc(x[0]) + '</td><td class="' + (chg ? 'chg old' : '') + '" style="white-space:pre-wrap">' + esc(x[1]) + '</td><td class="' + (chg ? 'chg new' : '') + '" style="white-space:pre-wrap">' + esc(x[2]) + '</td></tr>'; }).join('') + '</tbody></table></div>';
    var tog = function () { $$('tr.same', page).forEach(function (tr) { tr.classList.toggle('hide', $('#cmp-only').checked); }); };
    $('#cmp-only').onchange = tog; tog();
  }).catch(function (e) { page.innerHTML = '<div class="note bad">' + esc(e.message) + '</div>'; });
}

/* ---------- รอพิจารณา ---------- */
ROUTES.inbox = function (page, args) {
  api('inbox').then(function (d) {
    S.counts = { works: d.works.length, entries: d.entries.length, ack: d.ack.length, unconfirmed: d.unconfirmed.length };
    var u = S.boot.user, tab = args[0] || 'w';
    var tabs = [['w', 'ผลงานรอพิจารณา', d.works.length], ['e', 'ส่งประกวดรอพิจารณา', d.entries.length]];
    if (u.isComm) tabs.push(['a', 'รอรับทราบการเปลี่ยนแปลง', d.ack.length], ['r', 'ผลประกวดรอยืนยัน', d.unconfirmed.length]);
    var h = pageHead('รายการรอพิจารณา', 'รายการที่อยู่ในขั้นของท่าน · ' + esc(u.roleLabel), '<a class="btn" href="#/works/manage">ผลงานทั้งหมดในความรับผิดชอบ</a>') +
      '<div class="tabs">' + tabs.map(function (t) { return '<button class="' + (t[0] === tab ? 'on' : '') + '" data-t="' + t[0] + '">' + t[1] + '<span class="n">' + t[2] + '</span></button>'; }).join('') + '</div><div class="card">';
    var list = { w: d.works, a: d.ack }[tab];
    if (tab === 'w' || tab === 'a') h += list.length ? '<div class="list">' + list.map(function (w) { return workItem(w).replace('<div class="m">', '<div class="m"><span>' + esc(w.ownerName) + '</span>'); }).join('') + '</div>' : emptyBox('check2-circle', 'ไม่มีรายการค้าง');
    else { var es = tab === 'e' ? d.entries : d.unconfirmed; h += es.length ? '<div class="list">' + es.map(function (e) { return '<div class="item" onclick="go(\'entry/' + e.id + '\')"><div class="grow"><div class="t">' + esc(e.title) + '</div><div class="m">' + esc(e.eventName) + ' ' + stPill(e.status, e.statusName) + '<span>' + esc(e.unitName) + '</span><span>' + esc(e.ownerName) + '</span>' + (e.result ? '<span class="pill ok">' + esc(e.result) + '</span>' : '') + '</div></div></div>'; }).join('') + '</div>' : emptyBox('check2-circle', 'ไม่มีรายการค้าง'); }
    page.innerHTML = h + '</div>';
    $$('.tabs button', page).forEach(function (b) { b.onclick = function () { go('inbox/' + b.dataset.t); }; });
    layout('inbox');
  }).catch(function (e) { page.innerHTML = '<div class="note bad">' + esc(e.message) + '</div>'; });
};

/* ---------- คลังผลงาน ---------- */
ROUTES.library = function (page) {
  var u = S.boot.user, q = S.cache.libq || { fy: '', type: '', unitId: '', lineId: '', q: '' }, sel = {};
  page.innerHTML = pageHead('คลังผลงานวิชาการ', 'ผลงานที่ขึ้นทะเบียนแล้วของฝ่ายการพยาบาล' + (u.isComm ? ' · เลือกหลายเรื่องเพื่อแนะนำเข้ากิจกรรมได้' : ''), '') +
    '<div class="card mb"><div class="grid g4"><div class="field"><label>ปีงบ (ทะเบียน)</label><select id="lb-fy"><option value="">ทุกปี</option>' + fyOpts(q.fy) + '</select></div><div class="field"><label>ประเภท</label><select id="lb-ty">' + selectOpts(S.boot.types.map(function (t) { return { v: t.code, l: t.name }; }), q.type, 'ทุกประเภท') + '</select></div>' +
    '<div class="field"><label>สาย</label><select id="lb-ln">' + selectOpts(S.boot.lines.map(function (l) { return { v: l.id, l: l.name }; }), q.lineId, 'ทุกสาย') + '</select></div><div class="field"><label>หน่วยงาน</label><select id="lb-un">' + selectOpts(S.boot.units.map(function (x) { return { v: x.id, l: x.name }; }), q.unitId, 'ทุกหน่วยงาน') + '</select></div></div>' +
    '<div class="gap"><input id="lb-q" type="search" class="grow" placeholder="ค้นหาชื่อผลงาน เลขทะเบียน คำสำคัญ เจ้าของ" value="' + esc(q.q) + '"><button class="btn pri" id="lb-go">ค้นหา</button></div></div>' +
    (u.isComm ? '<div class="card mb hide" id="lb-bar" style="position:sticky;top:8px;z-index:6"><div class="sp"><b id="lb-n"></b><div class="gap"><button class="btn ghost sm" id="lb-clr">ล้าง</button><button class="btn pri" id="lb-rec"><i class="bi bi-megaphone"></i> แนะนำเข้ากิจกรรม</button></div></div></div>' : '') + '<div id="lb-res">' + loading() + '</div>';
  var run = function () {
    q = { fy: $('#lb-fy').value, type: $('#lb-ty').value, unitId: $('#lb-un').value, lineId: $('#lb-ln').value, q: $('#lb-q').value.trim() }; S.cache.libq = q;
    $('#lb-res').innerHTML = loading();
    api('worksList', Object.assign({ scope: 'library' }, q)).then(function (d) {
      if (!d.rows.length) { $('#lb-res').innerHTML = '<div class="card">' + emptyBox('collection', 'ไม่พบผลงานตามเงื่อนไข') + '</div>'; return; }
      $('#lb-res').innerHTML = '<p class="small muted">พบ ' + d.rows.length + ' เรื่อง</p><div class="tbl-wrap"><table class="tbl cards"><thead><tr>' + (u.isComm ? '<th><input type="checkbox" id="lb-all"></th>' : '') + '<th>เลขทะเบียน</th><th>ชื่อผลงาน</th><th>ประเภท</th><th>หน่วยงาน</th><th>เจ้าของ</th><th>ขึ้นทะเบียน</th></tr></thead><tbody>' +
        d.rows.map(function (w) { return '<tr class="click" data-id="' + w.id + '">' + (u.isComm ? '<td><input type="checkbox" data-s="' + w.id + '"' + (sel[w.id] ? ' checked' : '') + '></td>' : '') + '<td data-l="เลข">' + regno(w) + '</td><td data-l="ชื่อ"><b>' + esc(w.title) + '</b>' + (w.summary ? '<div class="tiny muted">' + esc(w.summary.slice(0, 140)) + '</div>' : '') + '</td><td data-l="ประเภท"><span class="typechip">' + esc(w.typeName) + '</span></td><td data-l="หน่วยงาน" class="small">' + esc(w.unitName) + '</td><td data-l="เจ้าของ" class="small">' + esc(w.ownerName) + '</td><td data-l="วันที่" class="small nowrap">' + thDate(w.registeredAt) + '</td></tr>'; }).join('') + '</tbody></table></div>';
      $$('tr.click', page).forEach(function (tr) { tr.onclick = function (e) { if (e.target.tagName === 'INPUT') return; go('work/' + tr.dataset.id); }; });
      var upd = function () { var n = Object.keys(sel).filter(function (k) { return sel[k]; }).length; if ($('#lb-bar')) { $('#lb-bar').classList.toggle('hide', !n); $('#lb-n').textContent = 'เลือก ' + n + ' เรื่อง'; } };
      $$('[data-s]', page).forEach(function (c) { c.onchange = function () { sel[c.dataset.s] = c.checked; upd(); }; });
      if ($('#lb-all')) $('#lb-all').onchange = function () { var on = this.checked; $$('[data-s]', page).forEach(function (c) { c.checked = on; sel[c.dataset.s] = on; }); upd(); };
      upd();
    }).catch(function (e) { $('#lb-res').innerHTML = '<div class="note bad">' + esc(e.message) + '</div>'; });
  };
  $('#lb-go').onclick = run; $('#lb-q').onkeydown = function (e) { if (e.key === 'Enter') run(); };
  ['#lb-fy', '#lb-ty', '#lb-un', '#lb-ln'].forEach(function (s) { $(s).onchange = run; });
  if ($('#lb-rec')) { $('#lb-rec').onclick = function () { recommendModal(Object.keys(sel).filter(function (k) { return sel[k]; }), function () { sel = {}; run(); }); }; $('#lb-clr').onclick = function () { sel = {}; run(); }; }
  run();
};
/** แนะนำผลงาน (หลายเรื่อง) เข้ากิจกรรม → ส่งอีเมลถึงเจ้าของ */
function recommendModal(workIds, done, eventId) {
  api('eventsList', { status: 'OPEN' }).then(function (d) {
    if (!d.rows.length) return confirmBox('ยังไม่มีกิจกรรมที่เปิดรับ', 'สร้างกิจกรรมก่อน แล้วจึงแนะนำผลงาน', 'สร้างกิจกรรม').then(function (y) { if (y) go('event/new'); });
    modal('แนะนำผลงาน ' + workIds.length + ' เรื่อง เข้ากิจกรรม', '<div class="field"><label>กิจกรรม/เวที</label><select id="rc-ev">' + selectOpts(d.rows.map(function (e) { return { v: e.id, l: e.name + (e.internalDue ? ' (ส่งภายในฝ่าย ' + thDate(e.internalDue) + ')' : '') }; }), eventId || '') + '</select></div>' +
      '<div class="field"><label>ข้อความถึงเจ้าของผลงาน</label><textarea id="rc-n" rows="4" placeholder="เช่น ผลงานของท่านเหมาะกับหมวดนวัตกรรมของเวทีนี้ ขอสนับสนุนให้ส่ง…"></textarea></div><p class="small muted">ระบบส่งอีเมลถึงเจ้าของและทีม พร้อมระเบียบ เกณฑ์ กำหนดการ และไฟล์แนบของกิจกรรม (สำเนาถึงหัวหน้าหอตามการตั้งค่า)</p>',
      [{ label: 'ยกเลิก', cls: 'ghost' }, { label: 'แนะนำและส่งอีเมล', cls: 'pri', onClick: function (b, m) {
        return act(b, 'recommend', { eventId: $('#rc-ev', m).value, workIds: workIds, note: $('#rc-n', m).value.trim() }).then(function (r) {
          toast('แนะนำแล้ว ' + r.created + ' เรื่อง', 'ok');
          if (r.skipped.length) modal('บางเรื่องไม่ได้แนะนำ', '<ul>' + r.skipped.map(function (s) { return '<li>' + esc(s.id) + ': ' + esc(s.why) + '</li>'; }).join('') + '</ul>', [{ label: 'ปิด' }]);
          if (done) done();
        });
      } }]);
  }).catch(function (e) { toast(e.message, 'bad'); });
}
function applyModal(w) {
  api('eventsList', { status: 'OPEN' }).then(function (d) {
    var ok = d.rows.filter(function (e) { return !e.types.length || e.types.indexOf(w.type) >= 0; });
    if (!ok.length) return toast('ยังไม่มีกิจกรรมที่เปิดรับผลงานประเภทนี้');
    modal('ส่งผลงานเข้ากิจกรรม', '<div class="field"><label>เลือกกิจกรรม</label><select id="ap-ev">' + selectOpts(ok.map(function (e) { return { v: e.id, l: e.name }; })) + '</select></div><p class="small muted">หลังเลือก ท่านจะเตรียมไฟล์ตามเกณฑ์ของกิจกรรม แล้วส่งผ่านหัวหน้าหอ ผู้ตรวจการ และคณะกรรมการ</p>',
      [{ label: 'ยกเลิก', cls: 'ghost' }, { label: 'เริ่มเตรียมผลงาน', cls: 'pri', onClick: function (b, m) { return act(b, 'entryApply', { eventId: $('#ap-ev', m).value, workId: w.id }).then(function (r) { go('entry/' + r.entry.id); }); } }]);
  }).catch(function (e) { toast(e.message, 'bad'); });
}
function docMenu(w) {
  var t = S.boot.types.filter(function (x) { return x.code === w.type; })[0];
  modal('ดาวน์โหลด Word ตามแบบฟอร์ม', '<div class="list">' +
    (t.form === 'RES' ? '<div class="item" data-d="RES"><div class="grow"><div class="t"><i class="bi bi-file-earmark-word"></i> แบบฟอร์มส่งผลงานวิจัย (HA National Forum)</div><div class="m">10 หัวข้อ · TH Sarabun New 16 · ขอบตามเกณฑ์</div></div></div>' : '<div class="item" data-d="HA"><div class="grow"><div class="t"><i class="bi bi-file-earmark-word"></i> แบบฟอร์มส่งผลงาน 12 หัวข้อ (CQI/R2R/Innovation/KM)</div><div class="m">บทคัดย่อตามแนวทาง HA · TH Sarabun New 16 · ขอบ 1 นิ้ว</div></div></div>') +
    '<div class="item" data-d="QMR"><div class="grow"><div class="t"><i class="bi bi-file-earmark-word"></i> แบบลงทะเบียนกิจกรรมพัฒนาคุณภาพ (PDCA) FM-QMR-027</div><div class="m">ข้อมูลหน่วยงาน ปัญหา ดัชนีชี้วัด ทีม ระยะเวลา · ผลงาน 3 ปีย้อนหลังจากคลัง</div></div></div></div><p class="tiny muted">ไฟล์สร้างในเครื่องของท่าน (ไม่ใช้พื้นที่ระบบ) · เปิดแก้ใน Word แล้ว Save as PDF ได้</p>', [{ label: 'ปิด' }]);
  $$('[data-d]').forEach(function (x) { x.onclick = function () { buildDocx(w, x.dataset.d).catch(function (e) { toast(e.message, 'bad'); }); }; });
}
