/* upload.js — อัปโหลดไฟล์: ย่อภาพ → SHA-256 (กันไฟล์ซ้ำ) → ส่งตรงเข้า Google Drive แบบแบ่งท่อน (มีแถบ %) → ทางสำรองผ่านหลังบ้าน */
var CHUNK = 8 * 1024 * 1024;   // ต้องเป็นทวีคูณ 256 KB
function kindOfFile(f) {
  var t = (f.type || '').toLowerCase(), n = (f.name || '').toLowerCase();
  if (/^video\//.test(t) || /\.(mp4|mov|m4v|avi|wmv|webm|mkv)$/.test(n)) return 'video';
  if (/^image\//.test(t) || /\.(jpe?g|png|gif|webp|heic)$/.test(n)) return 'img';
  if (/^audio\//.test(t) || /\.(mp3|m4a|wav|aac|ogg)$/.test(n)) return 'audio';
  return 'doc';
}
function maxMb(kind) { var s = S.boot.settings; return Number({ video: s.MAX_VIDEO_MB, img: s.MAX_IMG_MB, audio: s.MAX_AUDIO_MB }[kind] || s.MAX_DOC_MB) || 20; }
function sha256(file) {
  if (!window.crypto || !crypto.subtle || file.size > 300 * 1048576) return Promise.resolve('');
  return file.arrayBuffer().then(function (b) { return crypto.subtle.digest('SHA-256', b); })
    .then(function (h) { return Array.prototype.map.call(new Uint8Array(h), function (x) { return ('0' + x.toString(16)).slice(-2); }).join(''); }).catch(function () { return ''; });
}
/** ย่อภาพให้ด้านยาวไม่เกิน IMG_MAX_PX (JPEG 85%) — ภาพมือถือ 5–8 MB เหลือราว 0.4–0.8 MB */
function shrinkImage(file) {
  var max = Number(S.boot.settings.IMG_MAX_PX) || 2000;
  if (!/^image\/(jpeg|png|webp)$/.test(file.type) || file.size < 400 * 1024) return Promise.resolve(file);
  return new Promise(function (res) {
    var img = new Image(), url = URL.createObjectURL(file);
    img.onload = function () {
      var w = img.naturalWidth, h = img.naturalHeight, r = Math.min(1, max / Math.max(w, h));
      if (r === 1 && file.size < 1.5 * 1048576) { URL.revokeObjectURL(url); return res(file); }
      var cv = document.createElement('canvas'); cv.width = Math.round(w * r); cv.height = Math.round(h * r);
      var cx = cv.getContext('2d'); cx.fillStyle = '#fff'; cx.fillRect(0, 0, cv.width, cv.height); cx.drawImage(img, 0, 0, cv.width, cv.height);
      cv.toBlob(function (b) { URL.revokeObjectURL(url); if (!b || b.size >= file.size) return res(file); res(new File([b], file.name.replace(/\.(png|webp|jpeg)$/i, '.jpg'), { type: 'image/jpeg' })); }, 'image/jpeg', 0.85);
    };
    img.onerror = function () { URL.revokeObjectURL(url); res(file); };
    img.src = url;
  });
}
function putChunk(url, blob, start, total, onProg) {
  return new Promise(function (res, rej) {
    var x = new XMLHttpRequest();
    x.open('PUT', url, true);
    x.setRequestHeader('Content-Range', 'bytes ' + start + '-' + (start + blob.size - 1) + '/' + total);
    x.upload.onprogress = function (e) { if (e.lengthComputable) onProg(start + e.loaded); };
    x.onload = function () {
      if (x.status === 308) return res(null);
      if (x.status >= 200 && x.status < 300) { try { return res(JSON.parse(x.responseText)); } catch (e) { return res({}); } }
      rej(new Error('Drive ตอบกลับ ' + x.status));
    };
    x.onerror = function () { rej(new Error('CORS/NETWORK')); };
    x.send(blob);
  });
}
function resumable(url, file, onProg) {
  var total = file.size, start = 0;
  function next() {
    var end = Math.min(start + CHUNK, total), part = file.slice(start, end);
    return putChunk(url, part, start, total, onProg).then(function (r) { start = end; if (r && r.id) return r; if (start >= total) throw new Error('อัปโหลดไม่ครบ'); return next(); });
  }
  if (!total) return putChunk(url, file, 0, 0, onProg);
  return next();
}
function toB64(file) { return new Promise(function (res, rej) { var r = new FileReader(); r.onload = function () { res(String(r.result).split(',')[1]); }; r.onerror = rej; r.readAsDataURL(file); }); }
/**
 * อัปโหลดหลายไฟล์ตามลำดับ · target = {scope, scopeId, reqId} · box = กล่องแสดงความคืบหน้า
 * คืน Promise<[file…]> ที่สำเร็จ
 */
function uploadFiles(list, target, box) {
  var files = Array.prototype.slice.call(list), done = [];
  var seq = Promise.resolve();
  files.forEach(function (f0) {
    seq = seq.then(function () {
      var row = document.createElement('div'); row.className = 'u';
      row.innerHTML = '<div class="sp"><span>' + esc(f0.name) + '</span><span class="pct tiny muted">เตรียมไฟล์…</span></div><div class="bar"><i style="width:0"></i></div>';
      if (box) box.appendChild(row);
      var pct = function (t, p) { $('.pct', row).textContent = t; if (p !== undefined) $('i', row).style.width = Math.round(p * 100) + '%'; };
      var kind = kindOfFile(f0), file;
      return shrinkImage(f0).then(function (f) {
        file = f;
        if (file.size > maxMb(kind) * 1048576) throw new Error(file.name + ': ใหญ่ ' + fsize(file.size) + ' เกิน ' + maxMb(kind) + ' MB' + (kind === 'video' ? ' — อัปโหลดขึ้น YouTube (ไม่เป็นสาธารณะ) หรือ Google Drive แล้วใช้ "วางลิงก์" แทน' : ''));
        if (/\.(exe|bat|cmd|js|vbs|ps1|sh|msi|apk|scr)$/i.test(file.name)) throw new Error('ไม่รับไฟล์ชนิดนี้');
        pct('ตรวจไฟล์ซ้ำ…', 0.02);
        return sha256(file);
      }).then(function (sha) {
        var meta = { scope: target.scope, scopeId: target.scopeId, reqId: target.reqId || '', name: file.name, mime: file.type || 'application/octet-stream', size: file.size, sha: sha, origin: location.origin };
        return api('uploadInit', meta).then(function (r) {
          if (r.dup) { pct('มีไฟล์นี้อยู่แล้ว ใช้ไฟล์เดิม (ไม่เปลืองพื้นที่)', 1); return r.file; }
          return resumable(r.url, file, function (n) { pct(fsize(n) + ' / ' + fsize(file.size), n / Math.max(1, file.size)); })
            .then(function (d) { pct('ตรวจรับไฟล์…', 1); return api('uploadDone', { uploadId: r.uploadId, driveId: d.id }).then(function (x) { return x.file; }); })
            .catch(function (e) {
              var lim = (Number(S.boot.settings.SMALL_UPLOAD_MB) || 20) * 1048576;
              if (file.size > lim) throw new Error(file.name + ': อัปโหลดตรงไม่สำเร็จ (' + e.message + ') และไฟล์ใหญ่เกินทางสำรอง — กรุณาวางลิงก์แทน');
              pct('ส่งผ่านทางสำรอง…', 0.5);
              return toB64(file).then(function (b64) { meta.b64 = b64; return api('uploadSmall', meta); }).then(function (x) { return x.file; });
            });
        });
      }).then(function (f) { pct('เสร็จ', 1); row.style.color = 'var(--ok)'; done.push(f); setTimeout(function () { row.remove(); }, 2500); })
        .catch(function (e) { pct('ไม่สำเร็จ', 0); row.style.color = 'var(--bad)'; $('.pct', row).textContent = e.message; toast(e.message, 'bad'); });
    });
  });
  return seq.then(function () { return done; });
}
/** กล่องลากวาง + ปุ่มเลือกไฟล์ + วางลิงก์ · onAdded(files) เรียกหลังอัปโหลดเสร็จ */
function dropZone(el, target, onAdded, opt) {
  opt = opt || {};
  el.innerHTML = '<div class="drop"><i class="bi bi-cloud-arrow-up drop-ic"></i><b>ลากไฟล์มาวาง</b> หรือ <b>แตะเพื่อเลือกไฟล์</b><div class="tiny mt0">เอกสาร ≤ ' + maxMb('doc') + ' MB · ภาพ (ย่ออัตโนมัติ) · เสียง ≤ ' + maxMb('audio') + ' MB · วิดีโอ ≤ ' + maxMb('video') + ' MB</div>' +
    '<input type="file" multiple class="hide" ' + (opt.accept ? 'accept="' + opt.accept + '"' : '') + '></div><div class="gap mt"><button class="btn sm" type="button" data-link><i class="bi bi-link-45deg"></i> วางลิงก์ (YouTube / Google Drive / เว็บระบบ / Canva)</button></div><div class="upq"></div>';
  var d = $('.drop', el), inp = $('input', el), q = $('.upq', el);
  var run = function (files) { if (!files.length) return; uploadFiles(files, target, q).then(function (ok) { if (ok.length) onAdded(ok); }); };
  d.onclick = function () { inp.click(); };
  inp.onchange = function () { run(inp.files); inp.value = ''; };
  d.ondragover = function (e) { e.preventDefault(); d.classList.add('over'); };
  d.ondragleave = function () { d.classList.remove('over'); };
  d.ondrop = function (e) { e.preventDefault(); d.classList.remove('over'); run(e.dataTransfer.files); };
  $('[data-link]', el).onclick = function () {
    modal('วางลิงก์', '<div class="field"><label>ลิงก์ (https://…)</label><input id="lk-u" type="url" placeholder="https://youtu.be/…"></div><div class="field"><label>ชื่อที่แสดง (ไม่บังคับ)</label><input id="lk-n" type="text" placeholder="เช่น คลิปนำเสนอ 5 นาที"></div><p class="tiny muted">วิดีโอขนาดใหญ่แนะนำอัปโหลด YouTube แบบ "ไม่เป็นสาธารณะ" แล้ววางลิงก์ — ประหยัดพื้นที่และเปิดดูได้ลื่นทุกอุปกรณ์</p>',
      [{ label: 'ยกเลิก', cls: 'ghost' }, { label: 'เพิ่มลิงก์', cls: 'pri', onClick: function (b, m) {
        return act(b, 'addLink', { scope: target.scope, scopeId: target.scopeId, reqId: target.reqId || '', url: $('#lk-u', m).value.trim(), name: $('#lk-n', m).value.trim() }).then(function (r) { onAdded([r.file]); });
      } }]);
  };
}
/** การ์ดไฟล์ */
function fileCard(f, opt) {
  opt = opt || {};
  var ic = f.thumb ? '<img src="' + esc(f.thumb) + '" alt="" loading="lazy" onerror="this.outerHTML=\'<i class=&quot;bi bi-image&quot;></i>\'">' : icon(f.kind);
  var href = f.kind === 'link' ? f.url : (f.url || '');
  return '<div class="file" data-fid="' + esc(f.id) + '"><div class="fi">' + ic + '</div><div class="grow"><div class="fn" title="' + esc(f.name) + '">' + (href ? '<a href="' + esc(href) + '" target="_blank" rel="noopener">' + esc(f.name) + '</a>' : esc(f.name)) + '</div>' +
    '<div class="fm">' + esc(f.kindName || f.kind) + (f.size ? ' · ' + fsize(f.size) : '') + (f.rev ? ' · rev ' + f.rev : ' · ใหม่') + '</div></div>' +
    (f.kind !== 'link' && !f.url ? '<button class="btn sm ghost" data-dl="' + esc(f.id) + '" title="ดาวน์โหลด"><i class="bi bi-download"></i></button>' : (f.dl ? '<a class="btn sm ghost" href="' + esc(f.dl) + '" title="ดาวน์โหลด"><i class="bi bi-download"></i></a>' : '')) +
    (opt.remove ? '<button class="btn sm ghost" data-rm="' + esc(f.id) + '" title="นำออก"><i class="bi bi-x-lg"></i></button>' : '') + '</div>';
}
/** ผูกปุ่มดาวน์โหลดผ่านระบบ (โหมด private) */
function bindDownloads(root) {
  $$('[data-dl]', root).forEach(function (b) {
    b.onclick = function () { act(b, 'fileGet', { id: b.dataset.dl }).then(function (r) { var bin = atob(r.b64), arr = new Uint8Array(bin.length); for (var i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i); download(r.name, new Blob([arr], { type: r.mime })); }).catch(function () { }); };
  });
}
