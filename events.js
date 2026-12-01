/* events.js — กิจกรรม/เวทีประกวด · สร้างและกำหนดไฟล์ที่ต้องส่ง · แนะนำผลงาน · การส่งเข้ากิจกรรม (entry) */
var REQ_PRESETS = [
  { label: 'บทคัดย่อ (Word) ตามแบบฟอร์ม HA', kind: 'doc', required: true, maxKB: 500, note: 'TH Sarabun New 16 · ไม่เกิน 4 หน้า A4' },
  { label: 'บทคัดย่อ (PDF)', kind: 'doc', required: true, maxKB: 500, note: '' },
  { label: 'บทคัดย่อผลงานวิจัย (Word/PDF)', kind: 'doc', required: true, maxKB: 700, note: 'ไม่เกิน 12 หน้า A4' },
  { label: 'โปสเตอร์', kind: 'any', required: false, maxKB: 0, note: 'PowerPoint/PDF/ภาพ' },
  { label: 'สไลด์นำเสนอ (Pitching)', kind: 'doc', required: false, maxKB: 0, note: '' },
  { label: 'คลิปวิดีโอนำเสนอ', kind: 'link', required: false, maxKB: 0, note: 'ลิงก์ YouTube/Google Drive' },
  { label: 'ภาพประกอบผลงาน/นวัตกรรม', kind: 'img', required: false, maxKB: 0, note: '' },
  { label: 'ลิงก์ระบบ/เว็บไซต์', kind: 'link', required: false, maxKB: 0, note: 'สำหรับผลงาน AI/เทคโนโลยีสารสนเทศ' }
];
ROUTES.events = function (page) {
  var u = S.boot.user, f = S.cache.evf || { fy: '', status: 'OPEN' };
  page.innerHTML = pageHead('กิจกรรม / เวทีประกวดและนำเสนอผลงาน', 'คณะกรรมการสร้างกิจกรรม แนบระเบียบ/เกณฑ์ แล้วแนะนำผลงานจากคลังให้เจ้าของส่ง', u.isComm ? '<a class="btn pri" href="#/event/new"><i class="bi bi-plus-lg"></i> สร้างกิจกรรม</a>' : '') +
    '<div class="gap mb"><select id="ev-st" style="max-width:180px">' + selectOpts([{ v: 'OPEN', l: 'เปิดรับ' }, { v: 'CLOSED', l: 'ปิดแล้ว' }, { v: '', l: 'ทั้งหมด' }], f.status) + '</select><select id="ev-fy" style="max-width:160px"><option value="">ทุกปีงบ</option>' + fyOpts(f.fy) + '</select></div><div id="ev-l">' + loading() + '</div>';
  var run = function () {
    f = { fy: $('#ev-fy').value, status: $('#ev-st').value }; S.cache.evf = f;
    api('eventsList', f).then(function (d) {
      $('#ev-l').innerHTML = d.rows.length ? '<div class="grid g2">' + d.rows.map(function (e) {
        var c = e.count;
        return '<div class="card" style="cursor:pointer" onclick="go(\'event/' + e.id + '\')"><div class="sp"><span class="tiny muted">' + esc(e.id) + '</span>' + (e.status === 'OPEN' ? '<span class="pill ok">เปิดรับ</span>' : '<span class="pill">ปิดแล้ว</span>') + '</div><h3 class="mt0" style="margin-top:4px">' + esc(e.name) + '</h3>' +
          '<div class="meta"><span>' + esc(e.scope) + (e.level ? ' · ' + esc(e.level) : '') + '</span>' + (e.organizer ? '<span>' + esc(e.organizer) + '</span>' : '') + '</div>' +
          '<div class="meta mt0">' + (e.internalDue ? '<span>ส่งภายในฝ่าย <b>' + thDate(e.internalDue) + '</b></span>' : '') + (e.externalDue ? '<span>ส่งผู้จัด ' + thDate(e.externalDue) + '</span>' : '') + (e.eventDate ? '<span>วันงาน ' + thDate(e.eventDate) + '</span>' : '') + '</div>' +
          '<div class="gap mt small"><span class="pill info">แนะนำ ' + c.recommended + '</span><span class="pill brand">กำลังดำเนินการ ' + c.inProgress + '</span><span class="pill ok">รับรอง ' + (c.approved + c.sent) + '</span>' + (c.awarded ? '<span class="pill ok">' + c.awarded + '</span>' : '') + '</div>' +
          (e.myEntries.length ? '<div class="note info mt small" style="margin-bottom:0">ผลงานของท่าน: ' + e.myEntries.map(function (m) { return esc(m.title) + ' (' + esc(m.statusName) + ')'; }).join(', ') + '</div>' : '') + '</div>';
      }).join('') + '</div>' : '<div class="card">' + emptyBox('calendar-event', 'ยังไม่มีกิจกรรม', u.isComm ? '<a class="btn pri" href="#/event/new">สร้างกิจกรรมแรก</a>' : '') + '</div>';
    }).catch(function (e) { $('#ev-l').innerHTML = '<div class="note bad">' + esc(e.message) + '</div>'; });
  };
  $('#ev-st').onchange = run; $('#ev-fy').onchange = run; run();
};
ROUTES.event = function (page, args) {
  if (args[0] === 'new') return eventEditor(page, null);
  if (args[1] === 'edit') return api('eventGet', { id: args[0] }).then(function (d) { eventEditor(page, d.event); }).catch(function (e) { page.innerHTML = '<div class="note bad">' + esc(e.message) + '</div>'; });
  api('eventGet', { id: args[0] }).then(function (d) {
    var e = d.event, u = S.boot.user, P = e.perms;
    var h = pageHead(esc(e.name), esc(e.id) + ' · ' + esc(e.scope) + (e.level ? ' · ' + esc(e.level) : '') + (e.organizer ? ' · ' + esc(e.organizer) : ''),
      (P.edit ? '<a class="btn" href="#/event/' + e.id + '/edit"><i class="bi bi-pencil"></i> แก้ไข</a>' : '') + (P.recommend ? '<button class="btn pri" id="ev-rec"><i class="bi bi-megaphone"></i> แนะนำผลงานจากคลัง</button>' : '') + (P.apply ? '<button class="btn" id="ev-apply">ส่งผลงานของฉัน</button>' : ''), '<a href="#/events">กิจกรรม</a> ›');
    h += '<div class="grid g-side"><div><div class="card"><div class="grid g3">' +
      [['เปิดรับ', thDate(e.openAt)], ['กำหนดส่งภายในฝ่าย', thDate(e.internalDue)], ['กำหนดส่งผู้จัด', thDate(e.externalDue)], ['วันจัดงาน', thDate(e.eventDate)], ['ประเภทที่รับ', e.types.length ? e.types.map(typeName).join(', ') : 'ทุกประเภท'], ['สถานะ', e.status === 'OPEN' ? 'เปิดรับ' : 'ปิดแล้ว']]
        .map(function (x) { return '<div class="section"><div class="lbl">' + x[0] + '</div><b>' + esc(x[1] || '-') + '</b></div>'; }).join('') + '</div>' +
      (e.link ? '<p><a href="' + esc(e.link) + '" target="_blank" rel="noopener"><i class="bi bi-box-arrow-up-right"></i> รายละเอียดจากผู้จัด</a></p>' : '') + (e.detail ? '<div class="section"><div class="lbl">รายละเอียด / ระเบียบ / เกณฑ์</div><div class="txt">' + esc(e.detail) + '</div></div>' : '') + '</div>' +
      '<div class="card"><h3>ไฟล์ที่ต้องส่ง</h3>' + (e.reqs.length ? '<div class="tbl-wrap"><table class="tbl"><thead><tr><th>รายการ</th><th>ชนิด</th><th>ขนาดไม่เกิน</th><th></th></tr></thead><tbody>' + e.reqs.map(function (r) { return '<tr><td><b>' + esc(r.label) + '</b>' + (r.note ? '<div class="tiny muted">' + esc(r.note) + '</div>' : '') + '</td><td>' + esc(S.boot.reqKinds[r.kind]) + '</td><td>' + (r.maxKB ? r.maxKB + ' KB' : '-') + '</td><td>' + (r.required ? '<span class="pill warn">จำเป็น</span>' : '<span class="pill">ไม่บังคับ</span>') + '</td></tr>'; }).join('') + '</tbody></table></div>' : '<p class="muted">ไม่ได้กำหนด</p>') + '</div>' +
      '<div class="card"><h3>ผลงานในกิจกรรมนี้ (' + e.entries.length + ')</h3>' + (e.entries.length ? '<div class="tbl-wrap"><table class="tbl cards"><thead><tr><th>ผลงาน</th><th>หน่วยงาน</th><th>สถานะ</th><th>ผล</th></tr></thead><tbody>' + e.entries.map(function (x) {
        return '<tr class="click" onclick="go(\'entry/' + x.id + '\')"><td data-l="ผลงาน">' + (x.regNo ? '<span class="regno">' + esc(x.regNo) + '</span> ' : '') + '<b>' + esc(x.title) + '</b><div class="tiny muted">' + esc(x.ownerName) + (x.recBy ? ' · แนะนำโดย ' + esc(x.recBy) : ' · สมัครเอง') + '</div></td><td data-l="หน่วยงาน" class="small">' + esc(x.unitName) + '</td><td data-l="สถานะ">' + stPill(x.status, x.statusName) + '</td><td data-l="ผล">' + (x.result ? esc(x.result) + (x.resultConfirmed ? ' <i class="bi bi-patch-check-fill"></i>' : ' <span class="tiny muted">(รอยืนยัน)</span>') : '-') + '</td></tr>';
      }).join('') + '</tbody></table></div>' : emptyBox('inbox', 'ยังไม่มีผลงาน')) + '</div></div>' +
      '<div><div class="card"><h3>ระเบียบ / เกณฑ์ / แบบฟอร์ม</h3><div class="files" id="ev-files" style="grid-template-columns:1fr">' + (e.files.length ? e.files.map(function (f) { return fileCard(f, { remove: P.edit }); }).join('') : '<p class="muted small">ยังไม่มีไฟล์</p>') + '</div>' + (P.edit ? '<div id="ev-drop" class="mt"></div>' : '') + '</div></div></div>';
    page.innerHTML = h;
    bindDownloads(page);
    if (P.edit) {
      dropZone($('#ev-drop'), { scope: 'event', scopeId: e.id }, function () { ROUTES.event(page, [e.id]); });
      $$('[data-rm]', $('#ev-files')).forEach(function (b) { b.onclick = function () { act(b, 'removeFile', { id: b.dataset.rm, scope: 'event', scopeId: e.id }).then(function () { ROUTES.event(page, [e.id]); }).catch(function () { }); }; });
    }
    if ($('#ev-rec')) $('#ev-rec').onclick = function () { pickWorks(e, function (ids) { recommendModal(ids, function () { ROUTES.event(page, [e.id]); }, e.id); }); };
    if ($('#ev-apply')) $('#ev-apply').onclick = function () {
      api('worksList', { scope: 'mine', status: 'REGISTERED' }).then(function (d) {
        var ok = d.rows.filter(function (w) { return w.ownerEmp === u.emp && (!e.types.length || e.types.indexOf(w.type) >= 0); });
        if (!ok.length) return toast('ท่านยังไม่มีผลงานที่ขึ้นทะเบียน (ประเภทที่กิจกรรมรับ)', 'bad');
        modal('ส่งผลงานของฉันเข้ากิจกรรม', '<div class="field"><label>ผลงาน</label><select id="ap-w">' + selectOpts(ok.map(function (w) { return { v: w.id, l: (w.regNo || w.id) + ' ' + w.title }; })) + '</select></div>',
          [{ label: 'ยกเลิก', cls: 'ghost' }, { label: 'เริ่มเตรียมผลงาน', cls: 'pri', onClick: function (b, m) { return act(b, 'entryApply', { eventId: e.id, workId: $('#ap-w', m).value }).then(function (r) { go('entry/' + r.entry.id); }); } }]);
      }).catch(function (er) { toast(er.message, 'bad'); });
    };
  }).catch(function (e) { page.innerHTML = '<div class="note bad">' + esc(e.message) + '</div>'; });
};
/** เลือกผลงานจากคลัง (หลายเรื่อง) */
function pickWorks(ev, cb) {
  api('worksList', { scope: 'library' }).then(function (d) {
    var rows = d.rows.filter(function (w) { return !ev.types.length || ev.types.indexOf(w.type) >= 0; }), inEv = {};
    ev.entries.forEach(function (x) { if (!/CANCELLED|DECLINED/.test(x.status)) inEv[x.workId] = 1; });
    var m = modal('เลือกผลงานจากคลัง', '<div class="gap mb"><input type="search" id="pk-q" class="grow" placeholder="กรองชื่อ/เลขทะเบียน/หน่วยงาน"><select id="pk-t" style="max-width:170px">' + selectOpts(S.boot.types.filter(function (t) { return !ev.types.length || ev.types.indexOf(t.code) >= 0; }).map(function (t) { return { v: t.code, l: t.name }; }), '', 'ทุกประเภท') + '</select></div><div id="pk-l" style="max-height:52vh;overflow:auto"></div>',
      [{ label: 'ยกเลิก', cls: 'ghost' }, { label: 'ถัดไป <i class="bi bi-arrow-right"></i>', cls: 'pri', onClick: function (b, mm) { var ids = $$('[data-pk]:checked', mm).map(function (x) { return x.dataset.pk; }); if (!ids.length) { toast('เลือกอย่างน้อย 1 เรื่อง', 'bad'); return false; } cb(ids); } }], { wide: true });
    var draw = function () {
      var q = $('#pk-q', m.el).value.toLowerCase(), t = $('#pk-t', m.el).value;
      $('#pk-l', m.el).innerHTML = rows.filter(function (w) { return (!t || w.type === t) && (!q || (w.title + w.regNo + w.unitName + w.ownerName).toLowerCase().indexOf(q) >= 0); }).map(function (w) {
        return '<label class="item" style="cursor:pointer"><input type="checkbox" data-pk="' + w.id + '"' + (inEv[w.id] ? ' disabled' : '') + '><div class="grow"><div class="t">' + esc(w.title) + '</div><div class="m">' + regno(w) + '<span class="typechip">' + esc(w.typeName) + '</span><span>' + esc(w.unitName) + '</span><span>' + esc(w.ownerName) + '</span>' + (inEv[w.id] ? '<span class="pill">อยู่ในกิจกรรมแล้ว</span>' : '') + '</div></div></label>';
      }).join('') || emptyBox('collection', 'ไม่มีผลงานตามเงื่อนไข');
    };
    $('#pk-q', m.el).oninput = draw; $('#pk-t', m.el).onchange = draw; draw();
  }).catch(function (e) { toast(e.message, 'bad'); });
}
function eventEditor(page, e) {
  var isNew = !e; e = e || { name: '', scope: 'ภายนอก', level: 'ระดับประเทศ', organizer: '', types: [], detail: '', openAt: S.boot.today, internalDue: '', externalDue: '', eventDate: '', link: '', reqs: [], status: 'OPEN' };
  var reqs = JSON.parse(JSON.stringify(e.reqs || []));
  page.innerHTML = pageHead(isNew ? 'สร้างกิจกรรม/เวที' : 'แก้ไขกิจกรรม', 'กำหนดรายละเอียด ระเบียบ และไฟล์ที่ผู้ส่งต้องเตรียม', '', '<a href="#/events">กิจกรรม</a> ›') +
    '<div class="card"><div class="field"><label>ชื่อกิจกรรม/เวที<span class="req">*</span></label><input id="g-name" type="text" value="' + esc(e.name) + '" placeholder="เช่น HA National Forum ครั้งที่ 30 / ประกวดนวัตกรรมฝ่ายการพยาบาล ปี 2570"></div>' +
    '<div class="grid g3"><div class="field"><label>ภายใน/ภายนอก</label><select id="g-scope">' + selectOpts(['ภายใน', 'ภายนอก'], e.scope) + '</select></div><div class="field"><label>ระดับ</label><select id="g-level">' + selectOpts(S.boot.levels, e.level) + '</select></div><div class="field"><label>ผู้จัด</label><input id="g-org" type="text" value="' + esc(e.organizer) + '"></div></div>' +
    '<div class="grid g4"><div class="field"><label>เปิดรับ</label><input id="g-open" type="date" value="' + esc(e.openAt) + '"></div><div class="field"><label>กำหนดส่งภายในฝ่าย</label><input id="g-idue" type="date" value="' + esc(e.internalDue) + '"><div class="hint">ระบบเตือนเจ้าของก่อนวันนี้</div></div><div class="field"><label>กำหนดส่งผู้จัด</label><input id="g-edue" type="date" value="' + esc(e.externalDue) + '"></div><div class="field"><label>วันจัดงาน</label><input id="g-date" type="date" value="' + esc(e.eventDate) + '"></div></div>' +
    '<div class="field"><label>ประเภทผลงานที่รับ (ไม่เลือก = ทุกประเภท)</label><div class="checks" id="g-types">' + S.boot.types.map(function (t) { return '<label><input type="checkbox" value="' + t.code + '"' + (e.types.indexOf(t.code) >= 0 ? ' checked' : '') + '> ' + esc(t.name) + '</label>'; }).join('') + '</div></div>' +
    '<div class="field"><label>ลิงก์รายละเอียดจากผู้จัด</label><input id="g-link" type="url" value="' + esc(e.link) + '" placeholder="https://"></div>' +
    '<div class="field"><label>รายละเอียด / ระเบียบ / เกณฑ์การให้คะแนน / ระยะเวลา</label><textarea id="g-detail" rows="6">' + esc(e.detail) + '</textarea><div class="hint">แนบไฟล์ระเบียบ/แบบฟอร์มได้หลังบันทึก</div></div>' +
    '<div class="field"><label>สถานะ</label><select id="g-status" style="max-width:200px">' + selectOpts([{ v: 'OPEN', l: 'เปิดรับ' }, { v: 'CLOSED', l: 'ปิดรับ' }], e.status) + '</select></div></div>' +
    '<div class="card"><div class="sp"><h3>ไฟล์ที่ผู้ส่งต้องเตรียม</h3><select id="g-preset" style="max-width:300px"><option value="">+ เพิ่มจากรายการสำเร็จรูป</option>' + REQ_PRESETS.map(function (p, i) { return '<option value="' + i + '">' + esc(p.label) + '</option>'; }).join('') + '</select></div><div id="g-reqs"></div><button class="btn sm mt" id="g-add">+ เพิ่มรายการเอง</button></div>' +
    '<div class="card"><div class="gap" style="justify-content:flex-end"><a class="btn ghost" href="#/events">ยกเลิก</a><button class="btn pri" id="g-save">บันทึกกิจกรรม</button></div></div>';
  var drawReqs = function () {
    $('#g-reqs').innerHTML = reqs.length ? reqs.map(function (r, i) {
      return '<div class="reqbox"><div class="grid g4"><div class="field" style="grid-column:span 2"><label>รายการ</label><input type="text" data-r="label" data-i="' + i + '" value="' + esc(r.label) + '"></div><div class="field"><label>ชนิดไฟล์</label><select data-r="kind" data-i="' + i + '">' + selectOpts(Object.keys(S.boot.reqKinds).map(function (k) { return { v: k, l: S.boot.reqKinds[k] }; }), r.kind) + '</select></div><div class="field"><label>ขนาดไม่เกิน (KB, 0 = ไม่จำกัด)</label><input type="number" min="0" data-r="maxKB" data-i="' + i + '" value="' + (r.maxKB || 0) + '"></div></div>' +
        '<div class="gap"><input type="text" class="grow" data-r="note" data-i="' + i + '" value="' + esc(r.note || '') + '" placeholder="หมายเหตุ เช่น รูปแบบตัวอักษร จำนวนหน้า"><label class="gap small"><input type="checkbox" data-r="required" data-i="' + i + '"' + (r.required ? ' checked' : '') + '> จำเป็น</label><button class="btn sm bad" data-del="' + i + '">ลบ</button></div></div>';
    }).join('') : '<p class="muted small">ยังไม่ได้กำหนด (ผู้ส่งจะแนบไฟล์อะไรก็ได้)</p>';
    $$('[data-r]', page).forEach(function (x) { x.oninput = x.onchange = function () { var r = reqs[+x.dataset.i]; r[x.dataset.r] = x.type === 'checkbox' ? x.checked : x.type === 'number' ? Number(x.value) : x.value; }; });
    $$('[data-del]', page).forEach(function (x) { x.onclick = function () { reqs.splice(+x.dataset.del, 1); drawReqs(); }; });
  };
  $('#g-preset').onchange = function () { if (this.value !== '') { reqs.push(JSON.parse(JSON.stringify(REQ_PRESETS[+this.value]))); this.value = ''; drawReqs(); } };
  $('#g-add').onclick = function () { reqs.push({ label: '', kind: 'any', required: false, maxKB: 0, note: '' }); drawReqs(); };
  drawReqs();
  $('#g-save').onclick = function () {
    var p = { id: e.id, name: $('#g-name').value.trim(), scope: $('#g-scope').value, level: $('#g-level').value, organizer: $('#g-org').value.trim(), openAt: $('#g-open').value, internalDue: $('#g-idue').value, externalDue: $('#g-edue').value, eventDate: $('#g-date').value,
      types: $$('#g-types input:checked').map(function (x) { return x.value; }), link: $('#g-link').value.trim(), detail: $('#g-detail').value.trim(), status: $('#g-status').value, reqs: reqs };
    act(this, 'eventSave', p, 'บันทึกกิจกรรมแล้ว').then(function (d) { go('event/' + d.event.id); }).catch(function () { });
  };
}

/* ---------- การส่งผลงานเข้ากิจกรรม ---------- */
ROUTES.entry = function (page, args) {
  api('entryGet', { id: args[0] }).then(function (d) {
    var x = d.entry, ev = x.event, P = x.perms, files = x.fileMap.slice();
    var h = pageHead(esc(x.title), esc(ev.name) + ' · ' + esc(x.id), '', '<a href="#/event/' + ev.id + '">' + esc(ev.name) + '</a> ›');
    h += '<div class="card"><div class="gap">' + (x.regNo ? '<a class="regno" href="#/work/' + x.workId + '">' + esc(x.regNo) + '</a>' : '') + stPill(x.status, x.statusName) + (x.result ? '<span class="pill ' + (/รางวัล|ผ่าน|ได้นำเสนอ/.test(x.result) ? 'ok' : '') + '">ผล: ' + esc(x.result) + (x.resultConfirmed ? ' <i class="bi bi-patch-check-fill"></i>' : ' (รอยืนยัน)') + '</span>' : '') + '</div>' +
      '<div class="meta mt0" style="margin-top:6px"><span>หน่วยงาน <b>' + esc(x.unitName) + '</b></span><span>เจ้าของ <b>' + esc(x.ownerName) + '</b></span>' + (ev.internalDue ? '<span>ส่งภายในฝ่าย <b>' + thDate(ev.internalDue) + '</b></span>' : '') + (ev.externalDue ? '<span>ส่งผู้จัด ' + thDate(ev.externalDue) + '</span>' : '') + '</div>' +
      (/^(PENDING|RET|APPROVED|SENT)/.test(x.status) ? stepper(x.chain, x.status, 'รับรองให้ส่ง') : '') + (x.recNote ? '<div class="note info mt"><b>ข้อความจากคณะกรรมการ (' + esc(x.recBy) + ')</b><div style="white-space:pre-wrap">' + esc(x.recNote) + '</div></div>' : '') + '</div>';
    if (P.respond) h += '<div class="card actbox"><h3>คณะกรรมการแนะนำให้ส่งผลงานนี้</h3><p>อ่านระเบียบ/เกณฑ์ด้านล่าง แล้วตอบรับเพื่อเตรียมไฟล์ หรือแจ้งว่าไม่ส่ง</p><div class="gap"><button class="btn ok" id="en-acc"><i class="bi bi-check-lg"></i> ตอบรับ เตรียมผลงาน</button><button class="btn bad" id="en-dec">ไม่ส่ง</button></div></div>';
    if (P.act) h += '<div class="card actbox"><h3>พิจารณาในฐานะ' + esc(S.boot.stageNames[P.act]) + '</h3><div class="field"><label>ความเห็น</label><textarea id="en-cm" rows="3"></textarea></div><div class="gap"><button class="btn ok" data-a="approve"><i class="bi bi-check-lg"></i> ' + (P.act === 'COMM' ? 'รับรองให้ส่งผลงาน' : 'เห็นชอบ ส่งต่อ') + '</button><button class="btn bad" data-a="return"><i class="bi bi-arrow-counterclockwise"></i> ส่งคืนแก้ไข</button></div></div>';
    // รายการไฟล์ตามเกณฑ์
    h += '<div class="card"><h3>ไฟล์ตามเกณฑ์ของกิจกรรม</h3>' + (P.edit ? '<p class="small muted">เลือกไฟล์จากผลงาน (ไม่คัดลอก ไม่เปลืองพื้นที่) หรืออัปโหลดฉบับเฉพาะเวทีนี้</p>' : '') + '<div id="en-reqs"></div>' +
      (P.edit ? '<div class="field mt"><label>หมายเหตุถึงผู้พิจารณา</label><textarea id="en-note" rows="2">' + esc(x.note) + '</textarea></div><div class="gap"><button class="btn" id="en-save">บันทึก</button>' + (P.submit ? '<button class="btn pri" id="en-sub">ส่งพิจารณา <i class="bi bi-arrow-right"></i></button>' : '') + '</div>' : '') + '</div>';
    if (P.sent || P.result || P.confirm || P.withdraw || P.cancel) {
      h += '<div class="card"><h3>การดำเนินการ</h3><div class="gap">' + (P.sent ? '<button class="btn ok" id="en-sent"><i class="bi bi-send-check"></i> ส่งเวทีแล้ว</button>' : '') + (P.result ? '<button class="btn pri" id="en-res"><i class="bi bi-trophy"></i> บันทึกผลการประกวด</button>' : '') + (P.confirm ? '<button class="btn ok" id="en-conf"><i class="bi bi-check-lg"></i> ยืนยันผล</button>' : '') +
        (P.withdraw ? '<button class="btn warn" id="en-wd">ถอนเพื่อแก้ไข</button>' : '') + (P.cancel ? '<button class="btn ghost" id="en-can">ยกเลิกการส่ง</button>' : '') + '</div>' + (x.result ? '<div class="section mt"><div class="lbl">ผล</div><b>' + esc(x.result) + '</b>' + (x.score ? ' · คะแนน ' + esc(x.score) : '') + (x.resultNote ? '<div class="txt">' + esc(x.resultNote) + '</div>' : '') + '<div class="tiny muted">บันทึกโดย ' + esc(x.resultBy) + ' ' + thDate(x.resultAt, true) + '</div></div>' : '') + '</div>';
    }
    h += '<div class="grid g2"><div class="card"><h3>รายละเอียดกิจกรรม</h3>' + (ev.detail ? '<div class="txt small" style="white-space:pre-wrap">' + esc(ev.detail) + '</div>' : '') + (ev.link ? '<p><a href="' + esc(ev.link) + '" target="_blank" rel="noopener"><i class="bi bi-box-arrow-up-right"></i> รายละเอียดจากผู้จัด</a></p>' : '') + '<div class="files mt" style="grid-template-columns:1fr">' + ev.files.map(function (f) { return fileCard(f); }).join('') + '</div></div>' +
      '<div class="card"><h3>ประวัติ</h3>' + timeline(x.reviews) + '<div class="field mt"><label>เพิ่มความเห็น</label><textarea id="en-c2" rows="2"></textarea></div><button class="btn sm" id="en-c2b">ส่งความเห็น</button></div></div>';
    page.innerHTML = h;
    bindDownloads(page);
    var reload = function () { ROUTES.entry(page, [x.id]); refreshCounts(); };
    var drawReqs = function () {
      var reqs = ev.reqs.length ? ev.reqs : [{ id: '', label: 'ไฟล์ผลงาน', kind: 'any', required: false }];
      $('#en-reqs').innerHTML = reqs.map(function (r) {
        var mine = files.filter(function (m) { return m.reqId === r.id; }), chk = (x.reqCheck || []).filter(function (c) { return c.id === r.id; })[0];
        var ok = (!r.required || mine.length) && !(chk && chk.problems.length);
        return '<div class="reqbox ' + (ok ? 'ok' : 'miss') + '"><div class="sp"><div><b>' + (ok ? '<i class="bi bi-check-circle-fill ok"></i> ' : '<i class="bi bi-circle"></i> ') + esc(r.label) + '</b> ' + (r.required ? '<span class="pill warn">จำเป็น</span>' : '') + '<div class="tiny muted">' + esc(S.boot.reqKinds[r.kind] || '') + (r.maxKB ? ' · ไม่เกิน ' + r.maxKB + ' KB' : '') + (r.note ? ' · ' + esc(r.note) : '') + '</div></div>' +
          (P.edit ? '<div class="gap"><select data-pick="' + r.id + '" style="max-width:260px"><option value="">+ เลือกจากไฟล์ผลงาน</option>' + x.workFiles.map(function (f) { return '<option value="' + f.id + '">' + esc(f.name) + (f.size ? ' (' + fsize(f.size) + ')' : '') + '</option>'; }).join('') + '</select><button class="btn sm" data-upl="' + r.id + '"><i class="bi bi-upload"></i> อัปโหลด/ลิงก์</button></div>' : '') + '</div>' +
          (chk && chk.problems.length ? '<div class="note bad small mt" style="margin-bottom:0">' + chk.problems.map(esc).join('<br>') + '</div>' : '') +
          '<div class="files mt">' + mine.map(function (m) { return fileCard(m.file, { remove: P.edit }).replace('data-rm="', 'data-req="' + esc(r.id) + '" data-rm="'); }).join('') + '</div><div class="upz hide" data-z="' + r.id + '"></div></div>';
      }).join('');
      bindDownloads($('#en-reqs'));
      $$('[data-pick]', page).forEach(function (s) { s.onchange = function () { var f = x.workFiles.filter(function (w) { return w.id === s.value; })[0]; if (f && !files.some(function (m) { return m.file.id === f.id && m.reqId === s.dataset.pick; })) files.push({ reqId: s.dataset.pick, file: f }); s.value = ''; drawReqs(); }; });
      $$('[data-upl]', page).forEach(function (b) { b.onclick = function () { var z = $('[data-z="' + b.dataset.upl + '"]', page); z.classList.toggle('hide'); if (!z.dataset.on) { z.dataset.on = 1; dropZone(z, { scope: 'entry', scopeId: x.id, reqId: b.dataset.upl }, function (fs) { fs.forEach(function (f) { files.push({ reqId: b.dataset.upl, file: f }); }); saveMap().then(reload); }); } }; });
      $$('#en-reqs [data-rm]').forEach(function (b) { b.onclick = function () { var rid = b.dataset.req; files = files.filter(function (m) { return !(m.file.id === b.dataset.rm && m.reqId === rid); }); drawReqs(); }; });
    };
    var saveMap = function (btn) { return act(btn, 'entrySave', { id: x.id, note: $('#en-note') ? $('#en-note').value : '', files: files.map(function (m) { return { fileId: m.file.id, reqId: m.reqId }; }) }); };
    drawReqs();
    if ($('#en-acc')) $('#en-acc').onclick = function () { act(this, 'entryRespond', { id: x.id, accept: true }, 'ตอบรับแล้ว — เตรียมไฟล์ได้เลย').then(reload).catch(function () { }); };
    if ($('#en-dec')) $('#en-dec').onclick = function () { var b = this; promptBox('ไม่ส่งผลงานเข้ากิจกรรมนี้', 'เหตุผล', { required: true, ok: 'ยืนยัน', cls: 'bad' }).then(function (r) { if (r) act(b, 'entryRespond', { id: x.id, accept: false, reason: r }, 'บันทึกแล้ว').then(reload).catch(function () { }); }); };
    if ($('#en-save')) $('#en-save').onclick = function () { saveMap(this).then(function () { toast('บันทึกแล้ว', 'ok'); reload(); }).catch(function () { }); };
    if ($('#en-sub')) $('#en-sub').onclick = function () { var b = this; saveMap(b).then(function () { return confirmBox('ส่งพิจารณา', 'ส่งไปที่ <b>' + x.chain.map(function (s) { return S.boot.stageNames[s]; }).join(' → ') + '</b>', 'ส่ง'); }).then(function (y) { if (y) return act(b, 'entrySubmit', { id: x.id }, 'ส่งแล้ว').then(reload); else reload(); }).catch(function () { }); };
    $$('[data-a]', page).forEach(function (b) { b.onclick = function () { var cm = $('#en-cm').value.trim(); if (b.dataset.a === 'return' && !cm) return toast('กรุณาระบุสิ่งที่ต้องแก้ไข', 'bad'); act(b, 'entryAct', { id: x.id, action: b.dataset.a, comment: cm }, 'บันทึกแล้ว').then(reload).catch(function () { }); }; });
    if ($('#en-sent')) $('#en-sent').onclick = function () { var b = this; modal('ส่งเวทีแล้ว', '<div class="field"><label>วันที่ส่ง</label><input type="date" id="sd" value="' + S.boot.today + '"></div><div class="field"><label>หมายเหตุ</label><input type="text" id="sn" placeholder="เช่น ส่งทางระบบของผู้จัด เลขที่รับ …"></div>', [{ label: 'ยกเลิก', cls: 'ghost' }, { label: 'บันทึก', cls: 'ok', onClick: function (bb, m) { return act(bb, 'entrySent', { id: x.id, date: $('#sd', m).value, note: $('#sn', m).value }, 'บันทึกแล้ว').then(reload); } }]); };
    if ($('#en-res')) $('#en-res').onclick = function () { modal('บันทึกผลการประกวด/นำเสนอ', '<div class="field"><label>ผล</label><select id="rr">' + selectOpts(S.boot.results, x.result) + '</select></div><div class="field"><label>คะแนน (ถ้ามี)</label><input type="text" id="rs" value="' + esc(x.score) + '"></div><div class="field"><label>หมายเหตุ</label><textarea id="rn" rows="2">' + esc(x.resultNote) + '</textarea></div><p class="small muted">แนบหลักฐาน (ประกาศ/เกียรติบัตร) ได้ที่รายการไฟล์ด้านบน</p>', [{ label: 'ยกเลิก', cls: 'ghost' }, { label: 'บันทึกผล', cls: 'pri', onClick: function (bb, m) { return act(bb, 'entryResult', { id: x.id, result: $('#rr', m).value, score: $('#rs', m).value, note: $('#rn', m).value }, 'บันทึกผลแล้ว').then(reload); } }]); };
    if ($('#en-conf')) $('#en-conf').onclick = function () { act(this, 'entryConfirm', { id: x.id }, 'ยืนยันผลแล้ว').then(reload).catch(function () { }); };
    if ($('#en-wd')) $('#en-wd').onclick = function () { act(this, 'entryWithdraw', { id: x.id }, 'ถอนแล้ว').then(reload).catch(function () { }); };
    if ($('#en-can')) $('#en-can').onclick = function () { var b = this; promptBox('ยกเลิกการส่งผลงานเข้ากิจกรรม', 'เหตุผล', { ok: 'ยกเลิกการส่ง', cls: 'bad' }).then(function (r) { if (r !== null) act(b, 'entryCancel', { id: x.id, reason: r }, 'ยกเลิกแล้ว').then(function () { go('event/' + ev.id); }).catch(function () { }); }); };
    $('#en-c2b').onclick = function () { var c = $('#en-c2').value.trim(); if (!c) return toast('กรุณาพิมพ์ความเห็น', 'bad'); act(this, 'entryAct', { id: x.id, action: 'comment', comment: c }, 'ส่งแล้ว').then(reload).catch(function () { }); };
  }).catch(function (e) { page.innerHTML = '<div class="note bad">' + esc(e.message) + '</div>'; });
};
