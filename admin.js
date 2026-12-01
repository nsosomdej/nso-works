/* admin.js — ตั้งค่าระบบ: ผังหน่วยงาน/สาย · ทะเบียนบุคลากร (นำเข้าไฟล์ HR) · สิทธิ์ · อีเมล · ค่าตั้งค่า · พื้นที่ไฟล์ · ระบบ */
var ADMIN_TABS = [['org', 'หน่วยงาน & สาย'], ['people', 'บุคลากร'], ['roles', 'สิทธิ์/คณะกรรมการ'], ['mail', 'อีเมล'], ['settings', 'ค่าตั้งค่า'], ['storage', 'พื้นที่ไฟล์'], ['demo', 'ข้อมูลตัวอย่าง'], ['system', 'ระบบ']];
ROUTES.admin = function (page, args) {
  if (!S.boot.user.isAdmin) { page.innerHTML = '<div class="note bad">เฉพาะผู้ดูแลระบบ</div>'; return; }
  var tab = args[0] || 'org';
  page.innerHTML = pageHead('ตั้งค่าระบบ', 'สำหรับผู้ดูแลระบบ') + '<div class="tabs">' + ADMIN_TABS.map(function (t) { return '<button class="' + (t[0] === tab ? 'on' : '') + '" data-t="' + t[0] + '">' + t[1] + '</button>'; }).join('') + '</div><div id="ad">' + loading() + '</div>';
  $$('.tabs button', page).forEach(function (b) { b.onclick = function () { go('admin/' + b.dataset.t); }; });
  ADMIN[tab]($('#ad'));
};
var ADMIN = {};
function empInput(id, val, ph) { return '<input type="text" inputmode="numeric" id="' + id + '" value="' + esc(val || '') + '" placeholder="' + esc(ph || 'รหัสบุคลากร') + '">'; }
ADMIN.org = function (el) {
  api('orgGet').then(function (d) {
    var o = d.org;
    el.innerHTML = '<div class="note info">ผังตั้งต้นสร้างจากทะเบียนบุคลากร 1 ธ.ค. 69: <b>36 หน่วยงานนับ KPI</b> (ตามหัวหน้าหอ 36 ตำแหน่ง) + 12 สายผู้ตรวจการ · <b>การจัดหน่วยงานเข้าสายเป็นข้อเสนอ กรุณาตรวจ</b> · หัวหน้า/ผู้ตรวจการจับคู่อัตโนมัติจากตำแหน่งบริหารเมื่อนำเข้าทะเบียน</div>' +
      '<div class="gap mb"><button class="btn" id="og-auto"><i class="bi bi-diagram-3"></i> จับคู่หัวหน้า/ผู้ตรวจการจากตำแหน่งบริหาร</button><button class="btn" id="og-addu">+ เพิ่มหน่วยงาน</button><button class="btn" id="og-addl">+ เพิ่มสาย</button></div>' +
      '<div class="card"><h3>สายผู้ตรวจการ (' + o.lines.length + ')</h3><div class="tbl-wrap"><table class="tbl cards"><thead><tr><th>รหัส</th><th>สาย</th><th>ผู้ตรวจการ</th><th>ผู้ทำแทน</th><th>หน่วยงานในสาย</th><th></th></tr></thead><tbody>' +
      o.lines.map(function (l) { var us = o.units.filter(function (u) { return u.lineId === l.lineId; }); return '<tr><td data-l="รหัส">' + esc(l.lineId) + '</td><td data-l="สาย"><b>' + esc(l.name) + '</b></td><td data-l="ผู้ตรวจการ">' + (l.supEmp ? esc(l.supName || l.supEmp) + ' <span class="tiny muted">' + esc(l.supEmp) + '</span>' : '<span class="pill bad">ยังไม่ตั้ง</span>') + '</td><td data-l="ผู้ทำแทน" class="small">' + esc(l.deputyName || l.deputyEmp || '-') + '</td><td data-l="หน่วยงาน" class="small">' + us.map(function (u) { return esc(u.unitId); }).join(', ') + '</td><td><button class="btn sm" data-el="' + l.lineId + '">แก้ไข</button></td></tr>'; }).join('') + '</tbody></table></div></div>' +
      '<div class="card"><h3>หน่วยงาน (' + o.units.length + ' · นับ KPI ' + o.units.filter(function (u) { return u.kpi; }).length + ')</h3><div class="tbl-wrap"><table class="tbl cards"><thead><tr><th>รหัส</th><th>หน่วยงาน</th><th>สาย</th><th>KPI</th><th>หัวหน้าหอ</th><th>ผู้ทำแทน</th><th class="num">บุคลากร</th><th></th></tr></thead><tbody>' +
      o.units.map(function (u) { return '<tr' + (u.active ? '' : ' style="opacity:.5"') + '><td data-l="รหัส">' + esc(u.unitId) + '</td><td data-l="หน่วยงาน"><b>' + esc(u.name) + '</b><div class="tiny muted">' + esc(u.aliases.join(' · ')) + '</div></td><td data-l="สาย" class="small">' + esc(lineName(u.lineId)) + '</td><td data-l="KPI">' + (u.kpi ? '<i class="bi bi-check-lg"></i>' : '-') + '</td><td data-l="หัวหน้า">' + (u.headEmp ? esc(u.headName || u.headEmp) : (u.kpi ? '<span class="pill bad">ยังไม่ตั้ง</span>' : '-')) + '</td><td data-l="ผู้ทำแทน" class="small">' + esc(u.deputyName || '-') + '</td><td data-l="บุคลากร" class="num">' + u.staff + '</td><td><button class="btn sm" data-eu="' + u.unitId + '">แก้ไข</button></td></tr>'; }).join('') + '</tbody></table></div></div>';
    var unitForm = function (u) {
      u = u || { unitId: '', name: '', lineId: '', kpi: true, headEmp: '', deputyEmp: '', aliases: [], headMatch: '', active: true };
      modal(u.unitId ? 'แก้ไขหน่วยงาน ' + u.unitId : 'เพิ่มหน่วยงาน', '<div class="grid g2"><div class="field"><label>รหัส (อังกฤษ/ตัวเลข)</label><input id="u-id" type="text" value="' + esc(u.unitId) + '"' + (u.unitId ? ' disabled' : '') + '></div><div class="field"><label>สาย</label><select id="u-ln">' + selectOpts(o.lines.map(function (l) { return { v: l.lineId, l: l.name }; }), u.lineId, '— ไม่มี —') + '</select></div></div>' +
        '<div class="field"><label>ชื่อหน่วยงาน</label><input id="u-n" type="text" value="' + esc(u.name) + '"></div><div class="grid g2"><div class="field"><label>หัวหน้าหอ (รหัสบุคลากร)</label>' + empInput('u-h', u.headEmp) + '</div><div class="field"><label>ผู้ทำแทน/รองหัวหน้า</label>' + empInput('u-d', u.deputyEmp) + '</div></div>' +
        '<div class="field"><label>ชื่อหอในทะเบียน HR (WardName) — บรรทัดละ 1 ชื่อ · ขึ้นต้นด้วย * = ขึ้นต้นด้วยคำนี้</label><textarea id="u-a" rows="3">' + esc(u.aliases.join('\n')) + '</textarea></div><div class="field"><label>คำค้นในตำแหน่งบริหารของหัวหน้า (จับคู่อัตโนมัติ)</label><input id="u-m" type="text" value="' + esc(u.headMatch) + '" placeholder="เช่น (22A)"></div>' +
        '<label class="gap"><input type="checkbox" id="u-k"' + (u.kpi ? ' checked' : '') + '> นับ KPI</label> <label class="gap"><input type="checkbox" id="u-ac"' + (u.active ? ' checked' : '') + '> ใช้งาน</label>',
        [{ label: 'ยกเลิก', cls: 'ghost' }, { label: 'บันทึก', cls: 'pri', onClick: function (b, m) { return act(b, 'unitSave', { unitId: $('#u-id', m).value, name: $('#u-n', m).value, lineId: $('#u-ln', m).value, headEmp: $('#u-h', m).value.trim(), deputyEmp: $('#u-d', m).value.trim(), aliases: $('#u-a', m).value.split('\n').map(function (x) { return x.trim(); }).filter(String), headMatch: $('#u-m', m).value.trim(), kpi: $('#u-k', m).checked, active: $('#u-ac', m).checked }, 'บันทึกแล้ว').then(function () { reboot(); ADMIN.org(el); }); } }]);
    };
    var lineForm = function (l) {
      l = l || { lineId: '', name: '', supEmp: '', deputyEmp: '', supMatch: '', active: true };
      modal(l.lineId ? 'แก้ไขสาย ' + l.lineId : 'เพิ่มสาย', '<div class="grid g2"><div class="field"><label>รหัส</label><input id="l-id" type="text" value="' + esc(l.lineId) + '"' + (l.lineId ? ' disabled' : '') + '></div><div class="field"><label>ชื่อสาย</label><input id="l-n" type="text" value="' + esc(l.name) + '"></div></div><div class="grid g2"><div class="field"><label>ผู้ตรวจการ (รหัส)</label>' + empInput('l-s', l.supEmp) + '</div><div class="field"><label>ผู้ทำแทน</label>' + empInput('l-d', l.deputyEmp) + '</div></div><div class="field"><label>คำค้นในตำแหน่งบริหาร</label><input id="l-m" type="text" value="' + esc(l.supMatch) + '"></div>',
        [{ label: 'ยกเลิก', cls: 'ghost' }, { label: 'บันทึก', cls: 'pri', onClick: function (b, m) { return act(b, 'lineSave', { lineId: $('#l-id', m).value, name: $('#l-n', m).value, supEmp: $('#l-s', m).value.trim(), deputyEmp: $('#l-d', m).value.trim(), supMatch: $('#l-m', m).value.trim() }, 'บันทึกแล้ว').then(function () { reboot(); ADMIN.org(el); }); } }]);
    };
    $$('[data-eu]', el).forEach(function (b) { b.onclick = function () { unitForm(o.units.filter(function (u) { return u.unitId === b.dataset.eu; })[0]); }; });
    $$('[data-el]', el).forEach(function (b) { b.onclick = function () { lineForm(o.lines.filter(function (l) { return l.lineId === b.dataset.el; })[0]); }; });
    $('#og-addu').onclick = function () { unitForm(null); }; $('#og-addl').onclick = function () { lineForm(null); };
    $('#og-auto').onclick = function () { var b = this; confirmBox('จับคู่อัตโนมัติ', '<label class="gap"><input type="checkbox" id="ov"> เขียนทับที่ตั้งไว้แล้ว</label>', 'จับคู่').then(function (y) { if (y) act(b, 'autoAssign', { overwrite: !!($('#ov') && $('#ov').checked) }).then(function (r) { toast('หัวหน้า ' + r.assign.headsAssigned + ' · ผู้ตรวจการ ' + r.assign.supsAssigned + ' · ยังไม่มีหัวหน้า ' + r.assign.unitsNoHead.length + ' หน่วย', 'ok', 7000); ADMIN.org(el); }).catch(function () { }); }); };
  }).catch(function (e) { el.innerHTML = '<div class="note bad">' + esc(e.message) + '</div>'; });
};
function reboot() { api('bootstrap').then(function (d) { S.boot = d; }).catch(function () { }); }

ADMIN.people = function (el) {
  var q = { q: '', unitId: '' };
  el.innerHTML = '<div class="card"><h3>นำเข้าทะเบียนบุคลากรจากไฟล์ HR (HRMi)</h3><p class="small muted">รองรับ .xls (XML) / .xlsx / .csv จากระบบ HR · ไฟล์ถูกอ่านในเครื่องนี้ ส่งเข้าระบบเฉพาะ รหัส ชื่อ ตำแหน่ง ตำแหน่งบริหาร หน่วยงาน ฝ่าย ประเภทการจ้าง ระดับ — <b>ไม่ส่งเลขบัตรประชาชน เลขบัญชี หรือข้อมูลอื่น</b> · คัดเฉพาะ DivisionName ที่มีคำว่า "' + esc(S.boot.settings.NURSE_DIVISION) + '"</p>' +
    '<input type="file" id="pp-f" accept=".xls,.xlsx,.csv,.xml"><div id="pp-prev" class="mt"></div></div>' +
    '<div class="card"><div class="sp"><h3>บุคลากรในระบบ</h3><div class="gap"><button class="btn sm" id="pp-sync"><i class="bi bi-arrow-repeat"></i> ซิงก์ SmartAPI (ชื่อ ตำแหน่ง อีเมล)</button><button class="btn sm" id="pp-add">+ เพิ่มด้วยมือ</button></div></div><div id="pp-st" class="small muted"></div>' +
    '<div class="gap mt mb"><input type="search" id="pp-q" class="grow" placeholder="ค้นหารหัส/ชื่อ/หอ"><select id="pp-u" style="max-width:260px">' + selectOpts(S.boot.units.map(function (u) { return { v: u.id, l: u.name }; }), '', 'ทุกหน่วยงาน') + '</select><label class="gap small"><input type="checkbox" id="pp-ne"> ไม่มีอีเมล</label></div><div id="pp-l">' + loading() + '</div></div>';
  var load = function () {
    api('peopleAdminList', { q: $('#pp-q').value.trim(), unitId: $('#pp-u').value, noEmail: $('#pp-ne').checked }).then(function (d) {
      var s = d.stats;
      $('#pp-st').innerHTML = 'ทั้งหมด ' + s.total + ' · ใช้งาน ' + s.active + ' · <b style="color:var(--bad)">ไม่มีอีเมล ' + s.noEmail + '</b> · ไม่ระบุหน่วยงาน ' + s.noUnit + (s.lastSync ? '<br>ซิงก์ล่าสุด: ' + esc(s.lastSync) : '');
      $('#pp-l').innerHTML = '<p class="tiny muted">แสดง ' + d.rows.length + ' จาก ' + d.total + '</p><div class="tbl-wrap" style="max-height:60vh"><table class="tbl cards"><thead><tr><th>รหัส</th><th>ชื่อ</th><th>ตำแหน่ง</th><th>หน่วยงาน</th><th>อีเมล</th><th></th></tr></thead><tbody>' +
        d.rows.map(function (p) { return '<tr' + (p.active ? '' : ' style="opacity:.5"') + '><td data-l="รหัส">' + esc(p.emp) + '</td><td data-l="ชื่อ"><b>' + esc(p.name) + '</b>' + (p.active ? '' : ' <span class="pill">พ้นสภาพ</span>') + '</td><td data-l="ตำแหน่ง" class="small">' + esc(p.position) + (p.mgmtPos ? '<div class="tiny muted">' + esc(p.mgmtPos) + '</div>' : '') + '</td><td data-l="หน่วยงาน" class="small">' + esc(unitName(p.unitId)) + '<div class="tiny muted">' + esc(p.ward) + '</div></td><td data-l="อีเมล" class="small">' + (p.email ? esc(p.email) + ' <span class="tiny muted">(' + (p.emailSource === 'api' ? 'API' : 'ตั้งเอง') + ')</span>' : '<span class="pill bad">ไม่มี</span>') + '</td><td><button class="btn sm" data-ep="' + esc(p.emp) + '">แก้ไข</button></td></tr>'; }).join('') + '</tbody></table></div>';
      $$('[data-ep]', el).forEach(function (b) { b.onclick = function () { personForm(d.rows.filter(function (p) { return p.emp === b.dataset.ep; })[0]); }; });
    }).catch(function (e) { $('#pp-l').innerHTML = '<div class="note bad">' + esc(e.message) + '</div>'; });
  };
  var personForm = function (p) {
    p = p || { emp: '', name: '', position: '', unitId: 'NA', email: '', active: true };
    modal(p.emp ? 'แก้ไข ' + p.name : 'เพิ่มบุคลากร', '<div class="grid g2"><div class="field"><label>รหัสบุคลากร</label>' + empInput('p-e', p.emp) + '</div><div class="field"><label>ชื่อ-สกุล</label><input id="p-n" type="text" value="' + esc(p.name) + '"></div></div><div class="field"><label>ตำแหน่ง</label><input id="p-p" type="text" value="' + esc(p.position) + '"></div>' +
      '<div class="field"><label>หน่วยงาน</label><select id="p-u">' + selectOpts(S.boot.units.map(function (u) { return { v: u.id, l: u.name }; }), p.unitId) + '</select><div class="hint">แก้ด้วยมือแล้ว การนำเข้าไฟล์ครั้งต่อไปจะไม่เปลี่ยนหน่วยงานของคนนี้</div></div><div class="field"><label>อีเมล (ตั้งแทน · ไม่ต้องยืนยัน)</label><input id="p-m" type="email" value="' + esc(p.emailSource === 'api' ? '' : p.email) + '" placeholder="' + esc(p.emailSource === 'api' ? p.email + ' (จาก API)' : '') + '"></div><label class="gap"><input type="checkbox" id="p-a"' + (p.active ? ' checked' : '') + '> ยังปฏิบัติงาน</label>',
      [{ label: 'ยกเลิก', cls: 'ghost' }, { label: 'บันทึก', cls: 'pri', onClick: function (b, m) { var o = { emp: $('#p-e', m).value.trim(), name: $('#p-n', m).value.trim(), position: $('#p-p', m).value.trim(), unitId: $('#p-u', m).value, active: $('#p-a', m).checked }; var em = $('#p-m', m).value.trim(); if (em || p.emailSource === 'self') o.email = em; return act(b, 'personSave', o, 'บันทึกแล้ว').then(load); } }]);
  };
  $('#pp-q').oninput = function () { clearTimeout(this._t); this._t = setTimeout(load, 350); };
  $('#pp-u').onchange = load; $('#pp-ne').onchange = load;
  $('#pp-add').onclick = function () { personForm(null); };
  $('#pp-sync').onclick = function () { act(this, 'smartSync', {}).then(function (r) { toast('ซิงก์ ' + r.found + '/' + r.requested + ' คน · มีอีเมล ' + r.withEmail + ' · พ้นสภาพ ' + r.deactivated, 'ok', 8000); load(); }).catch(function () { }); };
  $('#pp-f').onchange = function () { var f = this.files[0]; if (f) parseRoster(f, $('#pp-prev'), load); };
  load();
};
function parseRoster(file, box, done) {
  box.innerHTML = loading();
  loadScript('xlsx.full.min.js').then(function () { return file.arrayBuffer(); }).then(function (buf) {
    var wb = XLSX.read(buf, { type: 'array', cellDates: true }), ws = wb.Sheets[wb.SheetNames[0]], raw = XLSX.utils.sheet_to_json(ws, { defval: '' });
    var pick = function (r, keys) { for (var i = 0; i < keys.length; i++) if (r[keys[i]] !== undefined && r[keys[i]] !== '') return String(r[keys[i]]).trim(); return ''; };
    var div = S.boot.settings.NURSE_DIVISION || 'ฝ่ายการพยาบาล';
    var rows = raw.map(function (r) {   // เลือกเฉพาะช่องที่จำเป็น (ไม่มี IdentityCard / BookNo / HnNo ฯลฯ)
      return { empCode: pick(r, ['EmpCode', 'รหัสพนักงาน', 'รหัสบุคลากร']), name: pick(r, ['FullName', 'ชื่อ-สกุล', 'ชื่อ']), position: pick(r, ['PositionName', 'ตำแหน่ง']), mgmtPos: pick(r, ['PosManageName', 'ตำแหน่งบริหาร']),
        ward: pick(r, ['WardName', 'หอ/หน่วยงาน', 'หน่วยงาน']), division: pick(r, ['DivisionName', 'ฝ่าย']), hireType: pick(r, ['HireName', 'ประเภทการจ้าง']), level: pick(r, ['LevelName', 'ระดับ']) };
    }).filter(function (r) { return /^\d{4,10}$/.test(r.empCode); });
    var nurse = rows.filter(function (r) { return !r.division || r.division.indexOf(div) >= 0; });
    var wards = {}; nurse.forEach(function (r) { wards[r.ward || '(ไม่ระบุ)'] = (wards[r.ward || '(ไม่ระบุ)'] || 0) + 1; });
    box.innerHTML = '<div class="note info">อ่านไฟล์ได้ ' + raw.length + ' แถว · <b>ฝ่ายการพยาบาล ' + nurse.length + ' คน</b> · ' + Object.keys(wards).length + ' หอ/หน่วยงาน · หัวหน้าหอ ' + nurse.filter(function (r) { return /^หัวหน้าหอผู้ป่วย/.test(r.mgmtPos); }).length + ' · ผู้ตรวจการ ' + nurse.filter(function (r) { return /^ผู้ตรวจการพยาบาล/.test(r.mgmtPos); }).length + '</div>' +
      '<details class="small mb"><summary>หอ/หน่วยงานในไฟล์</summary>' + Object.keys(wards).sort().map(function (w) { return esc(w) + ' (' + wards[w] + ')'; }).join(' · ') + '</details>' +
      '<label class="gap small"><input type="checkbox" id="rs-off" checked> คนที่ไม่มีในไฟล์นี้ (นำเข้าจาก HR ครั้งก่อน) ตั้งเป็นพ้นสภาพ</label><label class="gap small"><input type="checkbox" id="rs-ow"> จับคู่หัวหน้า/ผู้ตรวจการใหม่ทั้งหมด (เขียนทับ)</label><div class="gap mt"><button class="btn pri" id="rs-go">นำเข้า ' + nurse.length + ' คน</button></div><div class="upq" id="rs-p"></div>';
    $('#rs-go').onclick = function () {
      var b = this, batch = 'B' + Date.now(), chunks = [], n = 300;
      for (var i = 0; i < nurse.length; i += n) chunks.push(nurse.slice(i, i + n));
      b.disabled = true; var tot = { added: 0, updated: 0, skipped: 0 }, k = 0;
      var next = function () {
        if (k >= chunks.length) return;
        var last = k === chunks.length - 1;
        $('#rs-p').innerHTML = '<div class="u">กำลังนำเข้าชุด ' + (k + 1) + '/' + chunks.length + '</div><div class="bar"><i style="width:' + Math.round(k / chunks.length * 100) + '%"></i></div>';
        return api('rosterImport', { rows: chunks[k], batchId: batch, final: last, deactivateMissing: $('#rs-off').checked, overwriteHeads: $('#rs-ow').checked }).then(function (r) {
          tot.added += r.added; tot.updated += r.updated; tot.skipped += r.skipped; k++;
          if (last) {
            $('#rs-p').innerHTML = '<div class="note ok">นำเข้าเสร็จ · เพิ่มใหม่ ' + tot.added + ' · ปรับปรุง ' + tot.updated + ' · ข้าม ' + tot.skipped + (r.deactivated !== undefined ? ' · พ้นสภาพ ' + r.deactivated : '') + '<br>จับคู่หัวหน้า ' + r.assign.headsAssigned + ' · ผู้ตรวจการ ' + r.assign.supsAssigned + (r.assign.unitsNoHead.length ? '<br>หน่วยงาน KPI ที่ยังไม่มีหัวหน้า: ' + r.assign.unitsNoHead.join(', ') : '') + '<br>ขั้นต่อไป: กด "ซิงก์ SmartAPI" เพื่อดึงอีเมล</div>';
            reboot(); done();
          } else return next();
        });
      };
      next().catch(function (e) { b.disabled = false; toast(e.message, 'bad'); $('#rs-p').innerHTML = '<div class="note bad">' + esc(e.message) + ' (นำเข้าแล้ว ' + k + '/' + chunks.length + ' ชุด กดซ้ำได้)</div>'; });
    };
  }).catch(function (e) { box.innerHTML = '<div class="note bad">อ่านไฟล์ไม่สำเร็จ: ' + esc(e.message) + '</div>'; });
}

ADMIN.roles = function (el) {
  api('rolesList').then(function (d) {
    el.innerHTML = '<div class="note info"><b>คณะกรรมการวิชาการ</b> พิจารณาขั้นสุดท้าย ออกเลขทะเบียน สร้างกิจกรรม แนะนำผลงาน · <b>เลขานุการ</b> ทำได้เหมือนกรรมการ + ได้รับอีเมลแจ้งทุกเรื่อง · <b>ผู้ดูรายงาน</b> (ทีมคุณภาพ/ผู้บริหาร) เห็นคลังและรายงานทั้งหมด ส่งออก Excel ได้ · หัวหน้าหอ/ผู้ตรวจการกำหนดที่แท็บ "หน่วยงาน & สาย"</div>' +
      '<div class="card"><div class="grid g3"><div class="field"><label>รหัสบุคลากร</label>' + empInput('r-e', '') + '</div><div class="field"><label>บทบาท</label><select id="r-r">' + selectOpts(Object.keys(S.boot.roleNames).map(function (k) { return { v: k, l: S.boot.roleNames[k] }; }), 'COMMITTEE') + '</select></div><div class="field"><label>หมายเหตุ</label><input id="r-n" type="text" placeholder="เช่น ประธาน/กรรมการ"></div></div><button class="btn pri" id="r-add">เพิ่มสิทธิ์</button></div>' +
      '<div class="card"><div class="tbl-wrap"><table class="tbl cards"><thead><tr><th>รหัส</th><th>ชื่อ</th><th>บทบาท</th><th>หมายเหตุ</th><th></th></tr></thead><tbody>' + d.rows.map(function (r) { return '<tr><td data-l="รหัส">' + esc(r.emp) + '</td><td data-l="ชื่อ"><b>' + esc(r.name || '-') + '</b></td><td data-l="บทบาท">' + esc(r.roleName) + '</td><td data-l="หมายเหตุ" class="small">' + esc(r.note) + '</td><td><button class="btn sm bad" data-rm="' + esc(r.emp) + '|' + esc(r.role) + '">ถอด</button></td></tr>'; }).join('') + '</tbody></table></div></div>';
    $('#r-add').onclick = function () { act(this, 'roleSave', { emp: $('#r-e').value.trim(), role: $('#r-r').value, note: $('#r-n').value.trim() }, 'เพิ่มแล้ว').then(function () { ADMIN.roles(el); }).catch(function () { }); };
    $$('[data-rm]', el).forEach(function (b) { b.onclick = function () { var p = b.dataset.rm.split('|'); confirmBox('ถอดสิทธิ์', esc(p[0]) + ' · ' + esc(S.boot.roleNames[p[1]]), 'ถอด', 'bad').then(function (y) { if (y) act(b, 'roleSave', { emp: p[0], role: p[1], remove: true }, 'ถอดแล้ว').then(function () { ADMIN.roles(el); }).catch(function () { }); }); }; });
  }).catch(function (e) { el.innerHTML = '<div class="note bad">' + esc(e.message) + '</div>'; });
};

ADMIN.mail = function (el) {
  Promise.all([api('mailLog'), api('sendersList')]).then(function (r) {
    var L = r[0], s = S.boot.settings, nk = Object.keys(s).filter(function (k) { return /^N_/.test(k); });
    var names = {}; nk.forEach(function (k) { names[k] = k; });
    el.innerHTML = '<div class="grid g3 mb"><div class="stat"><div class="k">อีเมลในคิว</div><div class="v">' + L.queued + '</div><div class="d">ส่งอัตโนมัติทุก 10 นาที</div></div><div class="stat"><div class="k">โควตาบัญชีหลักวันนี้</div><div class="v">' + (L.quota === null ? '-' : L.quota) + '</div><div class="d">เกินแล้วใช้บัญชีสำรอง</div></div><div class="stat"><div class="k">บัญชีผู้ส่งสำรอง</div><div class="v">' + r[1].rows.length + '</div><div class="d"><button class="btn sm" id="m-flush">ส่งคิวตอนนี้</button></div></div></div>' +
      '<div class="card"><h3>บันทึกการส่งล่าสุด</h3><div class="tbl-wrap" style="max-height:50vh"><table class="tbl cards"><thead><tr><th>เวลา</th><th>ประเภท</th><th>ถึง</th><th>เรื่อง</th><th>สถานะ</th></tr></thead><tbody>' +
      L.rows.map(function (m) { return '<tr><td data-l="เวลา" class="nowrap small">' + thDate(m.at, true) + '</td><td data-l="ประเภท" class="tiny">' + esc(m.type) + '</td><td data-l="ถึง" class="small">' + esc(m.to || m.emp) + '</td><td data-l="เรื่อง" class="small">' + esc(m.subject) + '</td><td data-l="สถานะ">' + (m.status === 'SENT' ? '<span class="pill ok">ส่งแล้ว</span>' : m.status === 'QUEUED' ? '<span class="pill warn">รอส่ง</span>' : '<span class="pill bad">' + esc(m.status === 'NO_EMAIL' ? 'ไม่มีอีเมล' : 'ไม่สำเร็จ') + '</span>') + (m.error ? '<div class="tiny muted">' + esc(m.error) + '</div>' : '') + '</td></tr>'; }).join('') + '</tbody></table></div></div>' +
      '<div class="card"><h3>บัญชีผู้ส่งสำรอง (Relay)</h3><p class="small muted">ใช้เมื่อโควตาอีเมลบัญชีหลักเต็ม · ติดตั้ง Relay.gs ในบัญชี Gmail สำรอง แล้วนำ URL /exec + รหัสลับมาใส่</p>' +
      r[1].rows.map(function (x) { return '<div class="sp item"><div><b>' + esc(x.order + '. ' + x.name) + '</b> <span class="tiny muted">' + esc(x.url.slice(0, 60)) + '…</span> ' + (x.active ? '<span class="pill ok">ใช้งาน</span>' : '<span class="pill">ปิด</span>') + '</div><button class="btn sm" data-t="' + x.order + '">ทดสอบ</button></div>'; }).join('') +
      '<div class="grid g4 mt"><div class="field"><label>ลำดับ</label><input id="s-o" type="number" value="' + (r[1].rows.length + 1) + '"></div><div class="field"><label>ชื่อบัญชี</label><input id="s-n" type="text"></div><div class="field" style="grid-column:span 2"><label>URL (/exec)</label><input id="s-u" type="url"></div></div><div class="grid g2"><div class="field"><label>รหัสลับ (RELAY_SECRET)</label><input id="s-s" type="password"></div></div><button class="btn" id="s-add">บันทึกบัญชีผู้ส่ง</button></div>';
    $('#m-flush').onclick = function () { act(this, 'mailFlush', {}).then(function (x) { toast('ส่ง ' + x.result.sent + ' ฉบับ', 'ok'); ADMIN.mail(el); }).catch(function () { }); };
    $('#s-add').onclick = function () { act(this, 'senderSave', { order: $('#s-o').value, name: $('#s-n').value, url: $('#s-u').value.trim(), secret: $('#s-s').value }, 'บันทึกแล้ว').then(function () { ADMIN.mail(el); }).catch(function () { }); };
    $$('[data-t]', el).forEach(function (b) { b.onclick = function () { act(b, 'senderTest', { order: b.dataset.t }).then(function (x) { toast(x.message, 'ok'); }).catch(function () { }); }; });
  }).catch(function (e) { el.innerHTML = '<div class="note bad">' + esc(e.message) + '</div>'; });
};

var SET_GROUPS = [
  ['ทั่วไป', ['APP_NAME', 'APP_URL', 'NURSE_DIVISION', 'ALLOW_NON_ROSTER', 'SETUP_LOGIN', 'SESSION_HOURS']],
  ['การลงทะเบียนและพิจารณา', ['KPI_MIN', 'RESUBMIT_FROM_HEAD', 'REQUIRE_ALL_TOPICS', 'REQUIRE_EMAIL', 'ALLOW_SELF_APPLY', 'TITLE_WARN_CHARS', 'FIELD_MAX_CHARS']],
  ['ไฟล์', ['MAX_DOC_MB', 'MAX_IMG_MB', 'MAX_AUDIO_MB', 'MAX_VIDEO_MB', 'MAX_FILES_PER_WORK', 'IMG_MAX_PX', 'SMALL_UPLOAD_MB', 'FILE_ACCESS']],
  ['อีเมลแจ้งเตือน', ['N_WORK_SUBMIT', 'N_WORK_RETURN', 'N_WORK_PASS', 'N_WORK_REGISTER', 'N_RECOMMEND', 'N_RECOMMEND_CC_HEAD', 'N_ENTRY_SUBMIT', 'N_ENTRY_RETURN', 'N_ENTRY_APPROVED', 'N_RESULT', 'N_ACK', 'N_REMIND_PENDING', 'N_REMIND_DEADLINE', 'PENDING_REMIND_DAYS', 'DEADLINE_REMIND_DAYS', 'NOTIFY_HOUR', 'SYNC_HOUR', 'MAIL_DAILY_LIMIT', 'MAIL_FOOTER']]
];
ADMIN.settings = function (el) {
  api('bootstrap').then(function (d) {
    S.boot = d;
    var notes = {}; (d.settingsNotes || []).forEach(function (x) { notes[x[0]] = x[1]; });
    var s = d.settings;
    el.innerHTML = SET_GROUPS.map(function (g) {
      return '<div class="card"><h3>' + g[0] + '</h3><div class="grid g2">' + g[1].map(function (k) {
        var v = s[k], isBool = /^(TRUE|FALSE)$/i.test(String(v));
        return '<div class="field"><label>' + esc(SETTING_LABELS[k] || k) + ' <span class="tiny muted">' + k + '</span></label>' + (isBool ? '<select data-k="' + k + '">' + selectOpts([{ v: 'TRUE', l: 'เปิด' }, { v: 'FALSE', l: 'ปิด' }], String(v).toUpperCase()) + '</select>' : k === 'FILE_ACCESS' ? '<select data-k="' + k + '">' + selectOpts([{ v: 'link', l: 'link — เปิดด้วยลิงก์ (เร็ว)' }, { v: 'private', l: 'private — ดาวน์โหลดผ่านระบบเท่านั้น' }], v) + '</select>' : '<input type="text" data-k="' + k + '" value="' + esc(v) + '">') + '</div>';
      }).join('') + '</div></div>';
    }).join('') + '<div class="card"><button class="btn pri" id="st-save">บันทึกค่าตั้งค่า</button></div>';
    $('#st-save').onclick = function () { var p = {}; $$('[data-k]', el).forEach(function (x) { p[x.dataset.k] = x.value; }); act(this, 'settingsSave', p, 'บันทึกแล้ว').then(function () { reboot(); }).catch(function () { }); };
  }).catch(function (e) { el.innerHTML = '<div class="note bad">' + esc(e.message) + '</div>'; });
};
var SETTING_LABELS = { APP_NAME: 'ชื่อระบบ', APP_URL: 'ที่อยู่หน้าเว็บ (ใช้ในอีเมล)', NURSE_DIVISION: 'คำค้นชื่อฝ่าย', ALLOW_NON_ROSTER: 'ให้คนนอกทะเบียนเข้าใช้', SETUP_LOGIN: 'เข้าด้วยรหัสติดตั้ง', SESSION_HOURS: 'อายุการเข้าระบบ (ชม.)',
  KPI_MIN: 'KPI ขั้นต่ำ (เรื่อง/หน่วย/ปีงบ)', RESUBMIT_FROM_HEAD: 'ส่งใหม่เริ่มที่หัวหน้าหอ', REQUIRE_ALL_TOPICS: 'ต้องกรอกครบก่อนส่ง', REQUIRE_EMAIL: 'ต้องมีอีเมลก่อนส่ง/พิจารณา', ALLOW_SELF_APPLY: 'สมัครเข้ากิจกรรมเองได้', TITLE_WARN_CHARS: 'เตือนชื่อผลงานยาวเกิน (ตัวอักษร)', FIELD_MAX_CHARS: 'ความยาวสูงสุดต่อหัวข้อ',
  MAX_DOC_MB: 'เอกสารสูงสุด (MB)', MAX_IMG_MB: 'ภาพสูงสุด (MB)', MAX_AUDIO_MB: 'เสียงสูงสุด (MB)', MAX_VIDEO_MB: 'วิดีโอสูงสุด (MB)', MAX_FILES_PER_WORK: 'ไฟล์สูงสุดต่อผลงาน', IMG_MAX_PX: 'ย่อภาพด้านยาว (px)', SMALL_UPLOAD_MB: 'ทางสำรองสูงสุด (MB)', FILE_ACCESS: 'การเข้าถึงไฟล์',
  N_WORK_SUBMIT: 'แจ้งผู้พิจารณาเมื่อมีผลงานส่งมา', N_WORK_RETURN: 'แจ้งเจ้าของเมื่อถูกส่งคืน', N_WORK_PASS: 'แจ้งเจ้าของเมื่อผ่านแต่ละขั้น', N_WORK_REGISTER: 'แจ้งเมื่อได้เลขทะเบียน', N_RECOMMEND: 'อีเมลแนะนำส่งผลงาน', N_RECOMMEND_CC_HEAD: 'สำเนาคำแนะนำถึงหัวหน้าหอ', N_ENTRY_SUBMIT: 'แจ้งผู้พิจารณาการส่งประกวด', N_ENTRY_RETURN: 'แจ้งเมื่อการส่งประกวดถูกคืน', N_ENTRY_APPROVED: 'แจ้งเมื่อรับรองให้ส่ง', N_RESULT: 'แจ้งกรรมการเมื่อบันทึกผล', N_ACK: 'แจ้งกรรมการเมื่อเปลี่ยนชื่อ/ประเภท', N_REMIND_PENDING: 'เตือนค้างพิจารณา', N_REMIND_DEADLINE: 'เตือนใกล้กำหนดส่ง',
  PENDING_REMIND_DAYS: 'เตือนเมื่อค้างเกิน (วัน)', DEADLINE_REMIND_DAYS: 'เตือนก่อนกำหนด (วัน)', NOTIFY_HOUR: 'เวลาส่งอีเมลเตือน (ชั่วโมง)', SYNC_HOUR: 'เวลาซิงก์บุคลากร (ชั่วโมง)', MAIL_DAILY_LIMIT: 'อีเมลบัญชีหลักต่อวัน', MAIL_FOOTER: 'ข้อความท้ายอีเมล' };

ADMIN.storage = function (el) {
  api('storageInfo').then(function (d) {
    var pct = d.driveLimit ? Math.round(d.driveUsed / d.driveLimit * 1000) / 10 : 0;
    el.innerHTML = '<div class="grid g3 mb"><div class="stat brand"><i class="bi bi-hdd-stack sic"></i><div class="k">พื้นที่ Google Drive ของบัญชีระบบ</div><div class="v">' + fsize(d.driveUsed) + '</div><div class="d">จาก ' + fsize(d.driveLimit) + ' (' + pct + '%)</div><div class="kpibar"><i style="width:' + pct + '%"></i></div></div><div class="stat"><div class="k">ไฟล์ผลงานในระบบ</div><div class="v">' + fsize(d.total) + '</div><div class="d">' + Object.keys(d.byKind).map(function (k) { return k + ' ' + fsize(d.byKind[k]); }).join(' · ') + '</div></div><div class="stat"><div class="k">ลบแล้ว (ถังขยะ 30 วัน)</div><div class="v">' + fsize(d.trashed) + '</div><div class="d">Drive ลบถาวรอัตโนมัติ</div></div></div>' +
      (d.rootUrl ? '<p><a class="btn" href="' + esc(d.rootUrl) + '" target="_blank" rel="noopener"><i class="bi bi-folder2-open"></i> เปิดโฟลเดอร์คลังผลงานใน Drive (บัญชีระบบ)</a></p>' : '') +
      '<div class="card"><h3>ไฟล์ใหญ่สุด 20 อันดับ</h3><div class="tbl-wrap"><table class="tbl"><thead><tr><th>ไฟล์</th><th>ชนิด</th><th>ของ</th><th class="num">ขนาด</th></tr></thead><tbody>' + d.top.map(function (f) { return '<tr><td>' + (f.url ? '<a href="' + esc(f.url) + '" target="_blank">' + esc(f.name) + '</a>' : esc(f.name)) + '</td><td>' + esc(f.kind) + '</td><td class="small">' + esc(f.scopeId) + '</td><td class="num">' + fsize(f.size) + '</td></tr>'; }).join('') + '</tbody></table></div><p class="tiny muted mt">ประหยัดพื้นที่: ไฟล์ซ้ำไม่เก็บซ้ำ · revision ไม่คัดลอกไฟล์ · ภาพย่ออัตโนมัติ · วิดีโอใหญ่ให้วางลิงก์</p></div>';
  }).catch(function (e) { el.innerHTML = '<div class="note bad">' + esc(e.message) + '</div>'; });
};
ADMIN.system = function (el) {
  el.innerHTML = '<div class="grid g2"><div class="card"><h3>ทดสอบการเชื่อมต่อ</h3><div class="gap"><button class="btn" id="y-hrc">ทดสอบ HR Connect</button><button class="btn" id="y-api">ทดสอบ SmartAPI</button></div><div class="field mt"><label>รหัสที่ใช้ทดสอบ SmartAPI</label>' + empInput('y-emp', S.boot.user.emp) + '</div></div>' +
    '<div class="card"><h3>ตัวตั้งเวลา / งานประจำวัน</h3><div class="gap"><button class="btn" id="y-trg">ติดตั้ง/รีเซ็ตตัวตั้งเวลา</button><button class="btn" id="y-day">รันอีเมลเตือนประจำวันตอนนี้</button></div><p class="tiny muted mt">ซิงก์บุคลากรทุกคืน · เตือนค้างพิจารณา/ใกล้กำหนดทุกเช้า · ส่งคิวอีเมลทุก 10 นาที</p></div>' +
    '<div class="card"><h3>ข้อมูลระบบ</h3><p class="small">รุ่น ' + esc(S.boot.app.version) + ' · หลังบ้าน ' + esc(S.boot.app.build) + ' · หน้าเว็บ ' + esc(CONFIG.BUILD) + '</p><button class="btn" id="y-sheet">เปิด Google Sheet / โฟลเดอร์</button><div id="y-links" class="mt small"></div></div>' +
    '<div class="card"><h3>บันทึกการใช้งาน (200 รายการล่าสุด)</h3><button class="btn sm" id="y-aud">แสดง</button><div id="y-al" class="mt"></div></div></div>';
  $('#y-hrc').onclick = function () { act(this, 'testHrc').then(function (r) { toast(r.message, 'ok', 6000); }).catch(function () { }); };
  $('#y-api').onclick = function () { act(this, 'testSmartApi', { emp: $('#y-emp').value.trim() }).then(function (r) { toast(r.message, 'ok', 8000); }).catch(function () { }); };
  $('#y-trg').onclick = function () { act(this, 'installTriggers').then(function (r) { toast(r.message, 'ok', 8000); }).catch(function () { }); };
  $('#y-day').onclick = function () { act(this, 'runDaily').then(function (r) { toast('เตือนค้าง ' + r.result.pending + ' คน · ใกล้กำหนด ' + r.result.deadline + ' รายการ', 'ok'); }).catch(function () { }); };
  $('#y-sheet').onclick = function () { act(this, 'sheetUrl').then(function (r) { $('#y-links').innerHTML = '<a href="' + esc(r.url) + '" target="_blank"><i class="bi bi-table"></i> Google Sheet ฐานข้อมูล</a><br><a href="' + esc(r.folder) + '" target="_blank"><i class="bi bi-folder2-open"></i> โฟลเดอร์คลังผลงาน</a>'; }).catch(function () { }); };
  $('#y-aud').onclick = function () { act(this, 'auditLog').then(function (r) { $('#y-al').innerHTML = '<div class="tbl-wrap" style="max-height:50vh"><table class="tbl"><tbody>' + r.rows.map(function (a) { return '<tr><td class="nowrap tiny">' + thDate(a.at, true) + '</td><td class="tiny">' + esc(a.emp) + '</td><td class="tiny">' + esc(a.action) + '</td><td class="tiny">' + esc(a.target) + '</td><td class="tiny">' + esc(String(a.detail).slice(0, 120)) + '</td></tr>'; }).join('') + '</tbody></table></div>'; }).catch(function () { }); };
};

/* ---------- ข้อมูลตัวอย่าง (Demo) ---------- */
ADMIN.demo = function (el) {
  api('demoStatus').then(function (d) { demoRender(el, d); }).catch(function (e) { el.innerHTML = '<div class="note bad">' + esc(e.message) + '</div>'; });
};
function demoRender(el, d) {
  var n = d.counts || {};
  var list = [['INN', 'นวัตกรรม', 'ขึ้นทะเบียนแล้ว · ได้รางวัลในกิจกรรมตัวอย่าง'], ['IT', 'AI / เทคโนโลยีสารสนเทศ', 'ขึ้นทะเบียนแล้ว · ได้รับคำแนะนำให้ส่งประกวด'], ['RES', 'วิจัย', 'ขึ้นทะเบียนแล้ว · กำลังเตรียมไฟล์ส่งประกวด'],
    ['CQI', 'CQI', 'รอกรรมการ — ลองกด "รับขึ้นทะเบียน"'], ['CNPG', 'CNPG', 'รอผู้ตรวจการ — ลองเห็นชอบ'], ['R2R', 'R2R', 'รอหัวหน้าหอ — ลองเห็นชอบหรือส่งคืน'], ['KM', 'KM', 'ถูกส่งคืนแก้ไข พร้อมความเห็น'], ['STY', 'Storytelling', 'ร่างของท่าน — ลองแก้ไข แนบไฟล์ และส่ง']];
  el.innerHTML = '<div class="grid g-side"><div>' +
    '<div class="card"><div class="sp"><h3>ข้อมูลตัวอย่างสำหรับดูและทดลองใช้</h3>' + (d.loaded ? '<span class="pill ok">โหลดแล้ว</span>' : '<span class="pill">ยังไม่มีข้อมูลตัวอย่าง</span>') + '</div>' +
    '<p class="small muted">ผลงานตัวอย่าง 8 เรื่อง ครบทุกประเภท อยู่ในสถานะต่าง ๆ พร้อมกิจกรรมประกวดตัวอย่าง 1 รายการ ให้ทุกคนลองเปิดดู และให้ผู้ดูแลลองพิจารณาได้ครบทุกขั้น</p>' +
    (d.loaded ? '<div class="grid g4 mb"><div class="stat"><div class="k">ผลงานตัวอย่าง</div><div class="v">' + n.works + '</div></div><div class="stat"><div class="k">กิจกรรม / การส่งประกวด</div><div class="v">' + n.events + ' / ' + n.entries + '</div></div><div class="stat"><div class="k">บุคลากรตัวอย่าง</div><div class="v">' + n.people + '</div></div></div>' +
      '<p class="small">โหลดเมื่อ ' + esc(d.loadedAt || '-') + ' · ผู้พิจารณาของหน่วยตัวอย่าง: <b>' + esc(d.approverName || d.approver || '-') + '</b></p>' : '') +
    '<div class="tbl-wrap"><table class="tbl"><thead><tr><th>ประเภท</th><th>สถานะในข้อมูลตัวอย่าง</th></tr></thead><tbody>' + list.map(function (x) { return '<tr><td class="nowrap"><span class="typechip">' + x[0] + '</span> ' + esc(x[1]) + '</td><td class="small">' + esc(x[2]) + '</td></tr>'; }).join('') + '</tbody></table></div>' +
    '<div class="gap mt">' + (d.loaded
      ? '<a class="btn" href="#/library">เปิดคลังผลงาน</a><a class="btn" href="#/inbox">เปิดรายการรอพิจารณา</a><span class="grow"></span><button class="btn" id="dm-reset"><i class="bi bi-arrow-counterclockwise"></i> รีเซ็ตกลับค่าเริ่มต้น</button><button class="btn bad" id="dm-clear"><i class="bi bi-trash3"></i> ล้างข้อมูลตัวอย่าง</button>'
      : '<button class="btn pri" id="dm-load"><i class="bi bi-database-add"></i> โหลดข้อมูลตัวอย่าง</button>') + '</div></div></div>' +
    '<div><div class="card"><h3>การแสดงผล</h3>' +
    '<label class="swrow"><input type="checkbox" id="dm-show"' + (d.show ? ' checked' : '') + '><span><b>ให้บุคลากรทุกคนเห็น</b><small>ปิด = เห็นเฉพาะผู้ดูแล คณะกรรมการ และผู้ดูรายงาน</small></span></label>' +
    '<label class="swrow"><input type="checkbox" id="dm-rep"' + (d.inReports ? ' checked' : '') + '><span><b>นับรวมในกราฟหน้ารายงาน</b><small>ไม่รวมใน KPI หน่วยงานและไฟล์ Excel เสมอ</small></span></label></div>' +
    '<div class="card"><h3>แยกจากข้อมูลจริงอย่างไร</h3><ul class="small" style="margin:0;padding-left:18px;line-height:1.85">' +
    '<li>อยู่ใน "หอผู้ป่วยตัวอย่าง (Demo)" ซึ่งไม่นับ KPI</li><li>รหัสและเลขทะเบียนขึ้นต้นด้วย DEMO- ไม่ใช้เลขลำดับจริง</li><li>ไม่ส่งอีเมลถึงใครเลย</li><li>ไม่อยู่ในไฟล์ส่งออก Excel</li>' +
    '<li>ไฟล์ที่ทดลองอัปโหลดเก็บแยกในโฟลเดอร์ 09_ข้อมูลตัวอย่าง_Demo</li><li>กด "ล้างข้อมูลตัวอย่าง" แล้วทุกอย่างหายหมด ข้อมูลจริงไม่ถูกแตะ</li></ul></div></div></div>';
  var after = function (r, msg) { toast(msg, 'ok'); S.cache = {}; refreshCounts(); demoRender(el, r.status); };
  if ($('#dm-load')) $('#dm-load').onclick = function () { act(this, 'demoLoad', {}).then(function (r) { after(r, 'โหลดข้อมูลตัวอย่างแล้ว 8 ผลงาน'); }).catch(function () { }); };
  if ($('#dm-reset')) $('#dm-reset').onclick = function () { var b = this; confirmBox('รีเซ็ตข้อมูลตัวอย่าง', '<p>ข้อมูลตัวอย่างทั้งหมดจะกลับเป็นค่าเริ่มต้น สิ่งที่ทดลองทำไว้ (พิจารณา แก้ไข อัปโหลด) จะหายไป</p><p class="small muted">ข้อมูลจริงไม่ได้รับผลกระทบ</p>', 'รีเซ็ต').then(function (y) { if (y) act(b, 'demoLoad', { reset: true }).then(function (r) { after(r, 'รีเซ็ตข้อมูลตัวอย่างแล้ว'); }).catch(function () { }); }); };
  if ($('#dm-clear')) $('#dm-clear').onclick = function () { var b = this; confirmBox('ล้างข้อมูลตัวอย่าง', '<p>ลบผลงานตัวอย่าง กิจกรรมตัวอย่าง บุคลากรและหน่วยงานตัวอย่างทั้งหมด รวมถึงไฟล์ที่ทดลองอัปโหลด (ย้ายลงถังขยะของ Google Drive)</p><p class="small muted">ข้อมูลจริงไม่ได้รับผลกระทบ</p>', 'ล้างข้อมูลตัวอย่าง', 'bad').then(function (y) { if (y) act(b, 'demoClear', {}).then(function (r) { after(r, 'ล้างข้อมูลตัวอย่างแล้ว'); }).catch(function () { }); }); };
  ['dm-show', 'dm-rep'].forEach(function (id) {
    $('#' + id).onchange = function () {
      var o = {}; o[id === 'dm-show' ? 'DEMO_SHOW' : 'DEMO_IN_REPORTS'] = this.checked;
      api('settingsSave', o).then(function (r) { S.boot.settings = r.settings; S.cache = {}; toast('บันทึกแล้ว', 'ok'); }).catch(function (e) { toast(e.message, 'bad'); });
    };
  });
}
