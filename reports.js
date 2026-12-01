/* reports.js — รายงาน/KPI (ECharts) · ส่งออก Excel (SheetJS) · สร้าง Word ตามแบบฟอร์ม (docx) — ไลบรารีโหลดเมื่อใช้เท่านั้น */
var C_BRAND = ['#4a2370', '#7d4aa8', '#b48fd6', '#2f7d6b', '#e0a43a', '#c8202e', '#3a72b8', '#8a8398'];
ROUTES.reports = function (page) {
  var u = S.boot.user, fy = S.cache.rfy || S.boot.fy, canExport = u.isViewer || u.isAdmin || u.canReview;
  page.innerHTML = pageHead('รายงานผลงานวิชาการ & KPI หน่วยงาน', 'KPI: ทุกหน่วยงานในฝ่ายต้องมีผลงานขึ้นทะเบียนอย่างน้อย ' + S.boot.settings.KPI_MIN + ' เรื่องต่อปีงบประมาณ',
    '<select id="rp-fy" style="max-width:150px">' + fyOpts(fy) + '</select>' + (canExport ? '<button class="btn pri" id="rp-x"><i class="bi bi-file-earmark-spreadsheet"></i> Excel</button>' : '')) + '<div id="rp">' + loading() + '</div>';
  $('#rp-fy').onchange = function () { S.cache.rfy = Number(this.value); ROUTES.reports(page); };
  if ($('#rp-x')) $('#rp-x').onclick = function () { exportExcel(this, Number($('#rp-fy').value)); };
  Promise.all([api('dashboard', { fy: fy }), loadScript('echarts.min.js')]).then(function (r) {
    var d = r[0], mine = d.myUnits || [], reg = 0, pend = 0, ret = 0;
    d.units.forEach(function (x) { reg += x.registered; pend += x.pending; ret += x.returned; });
    var h = (d.demoIncluded ? '<div class="note info">กราฟและตารางนี้รวม <b>ข้อมูลตัวอย่าง ' + d.demoIncluded + ' ผลงาน</b> (หอผู้ป่วยตัวอย่าง ไม่นับ KPI) · ปิดได้ที่ ตั้งค่าระบบ › ข้อมูลตัวอย่าง · ไฟล์ Excel ไม่รวมข้อมูลตัวอย่าง</div>' : '') + '<div class="grid g4 mb"><div class="stat brand"><i class="bi bi-bullseye sic"></i><div class="k">หน่วยงานผ่าน KPI ปีงบ ' + d.fy + '</div><div class="v">' + d.kpi.met + ' / ' + d.kpi.units + '</div><div class="d">' + d.kpi.pct + '% ของหน่วยงานที่นับ KPI</div><div class="kpibar"><i style="width:' + d.kpi.pct + '%"></i></div></div>' +
      '<div class="stat"><i class="bi bi-patch-check sic"></i><div class="k">ขึ้นทะเบียนปีงบนี้</div><div class="v">' + reg + '</div><div class="d">รอพิจารณา ' + pend + ' · ส่งคืนแก้ไข ' + ret + '</div></div>' +
      '<div class="stat"><i class="bi bi-megaphone sic"></i><div class="k">ถูกแนะนำ / ส่งเข้ากิจกรรม</div><div class="v">' + d.funnel.recommended + ' / ' + d.funnel.accepted + '</div><div class="d">รับรองให้ส่ง ' + d.funnel.approved + ' · ส่งเวทีแล้ว ' + d.funnel.sent + '</div></div>' +
      '<div class="stat"><i class="bi bi-trophy sic"></i><div class="k">รางวัล / ผ่านเข้ารอบ / ได้นำเสนอ</div><div class="v">' + d.funnel.awarded + '</div><div class="d">เวลารอเฉลี่ย: หัวหน้า ' + (d.stageDays.HEAD ? d.stageDays.HEAD.avg : 0) + ' · ผู้ตรวจการ ' + (d.stageDays.SUP ? d.stageDays.SUP.avg : 0) + ' · กรรมการ ' + (d.stageDays.COMM ? d.stageDays.COMM.avg : 0) + ' วัน</div></div></div>' +
      '<div class="grid g2 mb"><div class="card"><h3>KPI รายสาย (หน่วยงานผ่าน/ทั้งหมด)</h3><div class="chart" id="ch-line"></div></div><div class="card"><h3>ผลงานขึ้นทะเบียนตามประเภท</h3><div class="chart" id="ch-type"></div></div>' +
      '<div class="card"><h3>ขึ้นทะเบียนรายเดือน (ต.ค.–ก.ย.)</h3><div class="chart" id="ch-month"></div></div><div class="card"><h3>เส้นทางสู่เวทีประกวด</h3><div class="chart" id="ch-fun"></div></div></div>' +
      '<div class="card"><div class="sp"><h3>รายหน่วยงาน</h3><label class="gap small"><input type="checkbox" id="rp-nm"> แสดงเฉพาะที่ยังไม่ผ่าน KPI</label></div><div class="tbl-wrap"><table class="tbl cards" id="rp-t"><thead><tr><th>หน่วยงาน</th><th>สาย</th><th class="num">ขึ้นทะเบียน</th><th>KPI</th><th class="num">รอพิจารณา</th><th class="num">ส่งคืน</th><th class="num">ร่าง</th><th class="num">ถูกแนะนำ</th><th class="num">ส่งเวที</th><th class="num">รางวัล</th><th class="num">สะสม</th></tr></thead><tbody>' +
      d.units.map(function (x) {
        return '<tr data-met="' + (x.kpi ? (x.kpiMet ? 1 : 0) : 2) + '"' + (mine.indexOf(x.unitId) >= 0 ? ' style="background:#fbf8fe"' : '') + '><td data-l="หน่วยงาน"><b>' + esc(x.name) + '</b>' + (mine.indexOf(x.unitId) >= 0 ? ' <span class="pill brand">ของท่าน</span>' : '') + '</td><td data-l="สาย" class="small">' + esc(x.lineName) + '</td><td data-l="ขึ้นทะเบียน" class="num b">' + x.registered + '</td><td data-l="KPI">' + (x.kpi ? (x.kpiMet ? '<span class="pill ok">ผ่าน</span>' : '<span class="pill bad">ยังไม่ผ่าน</span>') : '<span class="pill">ไม่นับ</span>') + '</td>' +
          '<td data-l="รอพิจารณา" class="num">' + x.pending + '</td><td data-l="ส่งคืน" class="num">' + x.returned + '</td><td data-l="ร่าง" class="num">' + x.draft + '</td><td data-l="ถูกแนะนำ" class="num">' + x.recommended + '</td><td data-l="ส่งเวที" class="num">' + x.sent + '</td><td data-l="รางวัล" class="num">' + x.awarded + '</td><td data-l="สะสม" class="num">' + x.registeredAll + '</td></tr>';
      }).join('') + '</tbody></table></div></div>';
    $('#rp').innerHTML = h;
    $('#rp-nm').onchange = function () { var on = this.checked; $$('#rp-t tbody tr').forEach(function (tr) { tr.classList.toggle('hide', on && tr.dataset.met !== '0'); }); };
    var base = { textStyle: { fontFamily: 'IBM Plex Sans Thai, Sarabun, sans-serif' }, color: C_BRAND, grid: { left: 40, right: 16, top: 30, bottom: 40, containLabel: true }, tooltip: { trigger: 'axis' } };
    var mk = function (id, opt) { var el = $('#' + id); if (!el || !window.echarts) return; var c = echarts.init(el, null, { renderer: 'svg' }); c.setOption(Object.assign({}, base, opt)); window.addEventListener('resize', function () { c.resize(); }); };
    mk('ch-line', { legend: { top: 0 }, xAxis: { type: 'value', minInterval: 1 }, yAxis: { type: 'category', data: d.byLine.map(function (l) { return l.name; }), axisLabel: { width: 110, overflow: 'truncate' } },
      series: [{ name: 'ผ่าน KPI', type: 'bar', stack: 'a', data: d.byLine.map(function (l) { return l.met; }), itemStyle: { color: '#2f7d6b' } }, { name: 'ยังไม่ผ่าน', type: 'bar', stack: 'a', data: d.byLine.map(function (l) { return l.units - l.met; }), itemStyle: { color: '#e3dceb' } }] });
    var types = Object.keys(d.byType);
    mk('ch-type', { tooltip: { trigger: 'item' }, legend: { bottom: 0, type: 'scroll' }, series: [{ type: 'pie', radius: ['45%', '70%'], center: ['50%', '45%'], label: { formatter: '{b}\n{c}' }, data: types.length ? types.map(function (t) { return { name: typeName(t), value: d.byType[t] }; }) : [{ name: 'ยังไม่มี', value: 0 }] }] });
    var months = [], y = d.fy - 544; for (var i = 0; i < 12; i++) { var m = (9 + i) % 12 + 1, yy = m >= 10 ? y : y + 1; months.push(yy + '-' + ('0' + m).slice(-2)); }
    mk('ch-month', { xAxis: { type: 'category', data: months.map(function (m) { return TH_M[Number(m.slice(5)) - 1]; }) }, yAxis: { type: 'value', minInterval: 1 }, series: [{ type: 'bar', data: months.map(function (m) { return d.byMonth[m] || 0; }), itemStyle: { borderRadius: [6, 6, 0, 0] } }] });
    mk('ch-fun', { xAxis: { type: 'category', data: ['ถูกแนะนำ', 'ส่งเข้ากิจกรรม', 'รับรองให้ส่ง', 'ส่งเวทีแล้ว', 'รางวัล/เข้ารอบ'] }, yAxis: { type: 'value', minInterval: 1 }, series: [{ type: 'bar', data: [d.funnel.recommended, d.funnel.accepted, d.funnel.approved, d.funnel.sent, d.funnel.awarded], itemStyle: { color: '#7d4aa8', borderRadius: [6, 6, 0, 0] }, label: { show: true, position: 'top' } }] });
  }).catch(function (e) { $('#rp').innerHTML = '<div class="note bad">' + esc(e.message) + '</div>'; });
};
function exportExcel(btn, fy) {
  Promise.all([act(btn, 'exportData', { fy: fy }), loadScript('xlsx.full.min.js')]).then(function (r) {
    var d = r[0], wb = XLSX.utils.book_new();
    var add = function (name, rows, widths) { var ws = XLSX.utils.json_to_sheet(rows.length ? rows : [{ 'ไม่มีข้อมูล': '' }]); if (widths) ws['!cols'] = widths.map(function (w) { return { wch: w }; }); XLSX.utils.book_append_sheet(wb, ws, name); };
    add('สรุป KPI รายหน่วยงาน', d.units, [38, 8, 22, 8, 12, 10, 10, 10, 6, 10, 10, 10, 10, 12]);
    add('ทะเบียนผลงาน', d.works, [14, 13, 9, 9, 16, 50, 34, 20, 24, 10, 40, 8, 16, 16, 11, 11, 30, 50, 8, 40, 8, 18, 18, 22, 40, 10]);
    add('การส่งประกวด', d.entries, [40, 16, 10, 14, 50, 34, 24, 16, 22, 18, 16, 18, 12, 22, 8, 30, 8]);
    add('ข้อมูลรายงาน', [{ 'รายงาน': 'ระบบคลังผลงานวิชาการ ฝ่ายการพยาบาล', 'ปีงบประมาณ': d.fy || 'ทุกปี', 'หน่วยงานผ่าน KPI': d.kpi.met + '/' + d.kpi.units + ' (' + d.kpi.pct + '%)', 'ส่งออกโดย': S.boot.user.name, 'วันที่': new Date().toLocaleString('th-TH') }], [36, 12, 22, 30, 24]);
    XLSX.writeFile(wb, 'NSO-Works_Registry_FY' + (d.fy || 'ALL') + '.xlsx');   // ชื่อไฟล์ภาษาอังกฤษ: บางเบราว์เซอร์ตัดชื่อไทยเป็น "download"
    toast('ดาวน์โหลด Excel แล้ว', 'ok');
  }).catch(function (e) { if (e && e.message) toast(e.message, 'bad'); });
}

/* ---------- Word ตามแบบฟอร์ม (สร้างในเครื่อง) ---------- */
function buildDocx(w, form) {
  return loadScript('docx.iife.js').then(function () {
    var D = docx, F = 'TH Sarabun New', D0 = w.data || {}, pages = [];
    var run = function (t, o) { o = o || {}; return new D.TextRun({ text: String(t || ''), font: F, size: (o.size || 16) * 2, bold: !!o.bold, italics: !!o.i }); };
    var para = function (t, o) { o = o || {}; var lines = String(t || '').split('\n'); return new D.Paragraph({ alignment: o.center ? D.AlignmentType.CENTER : D.AlignmentType.LEFT, spacing: { line: o.line || 276, after: o.after === undefined ? 60 : o.after }, indent: o.indent ? { left: o.indent } : undefined, children: lines.reduce(function (a, l, i) { if (i) a.push(new D.TextRun({ break: 1, font: F })); a.push(run(l, o)); return a; }, []) }); };
    var head = function (t) { return para(t, { bold: true, size: 16, after: 40 }); };
    var team = (w.members || []).map(function (m, i) { return (i + 1) + '. ' + m.name + (m.position ? '  ตำแหน่ง ' + m.position : '') + (m.role ? ' (' + m.role + ')' : ''); }).join('\n');
    var name = '', margins;
    if (form === 'HA') {
      margins = { top: 1440, bottom: 1440, left: 1440, right: 1440 };
      pages.push(para(w.title, { bold: true, size: 18, center: true }));
      if (D0.titleNote) pages.push(para(D0.titleNote, { center: true, size: 14 }));
      [['2) ชื่อหน่วยงาน/องค์กร และที่อยู่', D0.unitAddr], ['3) คำสำคัญ', D0.keywords], ['4) สรุปผลงานโดยย่อ', D0.summary], ['5) บริบท ปัญหาและสาเหตุโดยย่อ', D0.context], ['6) เป้าหมาย/วัตถุประสงค์', D0.goals], ['7) ตัววัดความสำเร็จที่สำคัญ', D0.kpis],
        ['8) กิจกรรมการพัฒนา', D0.activities], ['9) ผลการดำเนินงานหรือการประเมินผลการเปลี่ยนแปลง', D0.performance], ['10) บทเรียน', D0.lessons], ['11) รายชื่อผู้พัฒนา/สมาชิกทีม', team],
        ['12) ข้อมูลการติดต่อประสานงาน', 'ชื่อ-สกุล ผู้ประสานการติดต่อ ' + (D0.contactName || '') + '  หน่วยงาน/ฝ่าย ' + (D0.contactUnit || '') + '\nหมายเลขโทรศัพท์ ' + (D0.contactPhone || '') + '  E-mail ' + (D0.contactEmail || '')]]
        .forEach(function (x) { pages.push(head(x[0])); pages.push(para(x[1], { indent: 360, after: 120 })); });
      name = 'HA-Abstract_' + (w.regNo || w.id) + '.docx';
    } else if (form === 'RES') {
      margins = { top: 1800, bottom: 1440, left: 1800, right: 1440 };
      pages.push(para(w.title, { bold: true, size: 18, center: true }), para(D0.titleEn, { bold: true, size: 18, center: true }));
      pages.push(para((w.members || []).map(function (m) { return m.name; }).join(', '), { bold: true, size: 14, center: true }), para(D0.authorsEn, { bold: true, size: 14, center: true }));
      pages.push(para(D0.affilTh, { bold: true, size: 14, center: true }), para(D0.affilEn, { bold: true, size: 14, center: true }), para('E-mail: ' + (D0.corrEmail || ''), { size: 14, center: true, after: 200 }));
      pages.push(para('บทคัดย่อ', { bold: true, center: true }), para(D0.abstractTh, { line: 240 }), para('คำสำคัญ: ' + (D0.keywordsTh || ''), { after: 200 }));
      pages.push(para('Abstract', { bold: true, center: true }), para(D0.abstractEn, { line: 240 }), para('Keywords: ' + (D0.keywordsEn || ''), { after: 200 }));
      [['บทนำ (Introduction)', D0.intro], ['วิธีดำเนินการวิจัย (Methods)', D0.methods], ['ผลการวิจัย (Results)', D0.results], ['สรุปและอภิปรายผลการวิจัย (Conclusion and Discussion)', D0.discussion], ['กิตติกรรมประกาศ (Acknowledgement)', D0.ack], ['เอกสารอ้างอิง (References)', D0.refs]]
        .forEach(function (x) { if (!x[1]) return; pages.push(para(x[0], { bold: true, size: 18 }), para(x[1], { line: 240, after: 160 })); });
      name = 'HA-Research_' + (w.regNo || w.id) + '.docx';
    } else {
      margins = { top: 1134, bottom: 1134, left: 1134, right: 1134 };
      return api('worksList', { scope: 'library', unitId: w.unitId }).then(function (lib) {
        var past = lib.rows.filter(function (x) { return x.id !== w.id; }).slice(0, 3).map(function (x, i) { return (i + 1) + '.  ' + x.title + (x.regNo ? ' (' + x.regNo + ')' : ''); });
        var fy = w.regFy || w.fy, qt = { CQI: 'CQI', R2R: 'R2R', INN: 'นวัตกรรม' }[w.type] || 'อื่น ๆ (' + w.typeName + ')';
        var rows = [['แบบลงทะเบียนกิจกรรมพัฒนาคุณภาพ (PDCA) ปีงบประมาณ ' + fy, null], ['ชื่อหน่วยงาน', w.unitName + '     ฝ่าย การพยาบาล'], ['พันธกิจของหน่วยงาน', D0.mission || ''], ['กิจกรรมพัฒนาคุณภาพ 3 ปี ย้อนหลัง', past.join('\n') || '-'],
          ['ชื่อเรื่องกิจกรรมพัฒนาคุณภาพ', w.title + (w.regNo ? '  (เลขทะเบียน ' + w.regNo + ')' : '')], ['ประเภทกิจกรรมพัฒนาคุณภาพ', qt + (D0.focus && D0.focus.length ? '   ประเด็น: ' + D0.focus.join(', ') : '')], ['ปัญหา/โอกาสในการพัฒนา', D0.context || D0.intro || ''],
          ['ดัชนีชี้วัด', D0.kpis || ''], ['ระยะเวลาการดำเนินการ', 'เริ่มต้น ' + thDate(w.periodStart || D0.periodStart) + '   สิ้นสุด ' + thDate(w.periodEnd || D0.periodEnd)]];
        var kids = [para(rows[0][0], { bold: true, size: 18, center: true, after: 200 })];
        rows.slice(1).forEach(function (x) { kids.push(new D.Paragraph({ spacing: { after: 100 }, children: [run(x[0] + '  ', { bold: true }), run(x[1])] })); });
        kids.push(para('Team :', { bold: true }));
        var cell = function (t, b) { return new D.TableCell({ children: [para(t, { bold: b, after: 0 })], margins: { top: 40, bottom: 40, left: 80, right: 80 } }); };
        kids.push(new D.Table({ width: { size: 100, type: D.WidthType.PERCENTAGE }, rows: [new D.TableRow({ children: [cell('ลำดับ', 1), cell('ชื่อ-สกุล สมาชิก', 1), cell('ตำแหน่งงาน', 1), cell('ตำแหน่งในทีม', 1)] })].concat((w.members || []).map(function (m, i) { return new D.TableRow({ children: [cell(String(i + 1)), cell(m.name), cell(m.position || ''), cell(i ? (m.role === 'สมาชิก' ? '' : m.role || '') : 'หัวหน้าทีม')] }); })) }));
        kids.push(para('', { after: 400 }), para('...............................................', { center: true, after: 0 }), para('หัวหน้าหน่วยงาน', { center: true, after: 0 }), para('............../.............../...............', { center: true }));
        return save(kids, 'FM-QMR-027_' + (w.regNo || w.id) + '.docx', margins);
      });
    }
    return save(pages, name, margins);
    function save(children, fname, mg) {
      var doc = new D.Document({ styles: { default: { document: { run: { font: F, size: 32 } } } }, sections: [{ properties: { page: { size: { width: 11906, height: 16838 }, margin: mg } }, children: children }] });
      return D.Packer.toBlob(doc).then(function (b) { download(fname, b); toast('ดาวน์โหลด ' + fname, 'ok'); });
    }
  });
}
