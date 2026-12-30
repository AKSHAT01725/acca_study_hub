/* ACCA Study Hub - PDF viewer on PDF.js: HTTP Range loading, lazy page rendering, bounded memory. */
import * as pdfjsLib from '../vendor/pdfjs/pdf.min.mjs';

var BASE = new URL('../vendor/pdfjs/', import.meta.url).href;
pdfjsLib.GlobalWorkerOptions.workerSrc = BASE + 'pdf.worker.min.mjs';

var params = new URLSearchParams(location.search);
var uid = (params.get('doc') || '').toLowerCase();
var DOC = null;
var $ = function (id) { return document.getElementById(id); };
var scroller = $('scroller'), pagesEl = $('pages');

var state = { task: null, pdf: null, n: 0, scale: 1, fit: 'width', sizes: [], els: [], rendered: new Map(), tasks: new Map(), queue: [], busy: 0, cur: 1, hasText: null, token: 0, matches: [], mi: -1, searchId: 0, t0: 0 };
var MAX_KEEP = 7;           // rendered pages kept on each side of the visible page
var CONCURRENCY = 2;
var MAX_PIXELS = 16e6;      // canvas pixel budget per page

function show(id, on) { $(id).classList.toggle('hide', !on); }
function setStatus(a, b, pct) { $('st1').textContent = a; $('st2').textContent = b || ''; $('pb').style.width = (pct || 0) + '%'; }
function fail(title, msg) { show('status', false); $('eh').textContent = title; $('em').textContent = msg; show('errbox', true); }
function fileUrl() { return new URL('../../' + DOC.file, import.meta.url).href; }
function mb(n) { return (n / 1048576).toFixed(n > 10485760 ? 0 : 1) + ' MB'; }

if (!/^[a-z0-9-]+$/.test(uid)) { fail('Document not found', 'The link is incomplete. Please go back to the library and choose a PDF.'); throw new Error('bad id'); }
$('back').addEventListener('click', function (e) { if (history.length > 1 && document.referrer) { e.preventDefault(); history.back(); } });

/* ---------- opening ---------- */
async function open() {
  var my = ++state.token;
  show('errbox', false); show('status', true); setStatus('Opening PDF…', '', 0);
  teardown();
  state.t0 = performance.now();
  try {
    var lib = await fetch(new URL('../data/library.json', import.meta.url).href, { cache: 'no-cache' }).then(function (r) { if (!r.ok) { throw Object.assign(new Error('Library not found'), { http: r.status }); } return r.json(); });
    var info = lib.documents.filter(function (d) { return d.id === uid; })[0];
    if (!info) { try { info = JSON.parse(localStorage.getItem('ash_vdoc_' + uid) || 'null'); } catch (e) { info = null; } if (info && (String(info.file).indexOf('..') > -1 || !/^pdfs\/[^?#\\]+\.pdf$/i.test(info.file || ''))) { info = null; } }
    if (!info) { throw Object.assign(new Error('Not found'), { http: 404 }); }
    DOC = info;
    $('dl').href = fileUrl(); $('edl').href = fileUrl(); $('dl').setAttribute('download', info.file.split('/').pop()); $('edl').setAttribute('download', info.file.split('/').pop());
    $('vt').textContent = info.title; document.title = 'ACCA Study Hub';
    $('vs').textContent = [(lib.subjects || {})[info.subject] || info.subject.toUpperCase(), info.group].filter(Boolean).join(' · ') + (info.size ? ' · ' + mb(info.size) : '');
    var task = pdfjsLib.getDocument({
      url: fileUrl(),
      rangeChunkSize: 262144,          // 256 KB range requests
      disableAutoFetch: true,          // never pull the rest of the file in the background
      disableStream: true,             // fetch with discrete Range requests only; never stream the whole file
      cMapUrl: BASE + 'cmaps/', cMapPacked: true, standardFontDataUrl: BASE + 'standard_fonts/',
      isEvalSupported: false
    });
    task.onProgress = function (p) { if (my === state.token && p.total) { setStatus('Opening PDF…', mb(p.loaded) + ' of ' + mb(p.total) + ' fetched', Math.min(100, p.loaded / p.total * 100)); } };
    state.task = task;
    var pdf = await task.promise;
    if (my !== state.token) { task.destroy(); return; }
    state.pdf = pdf; state.n = pdf.numPages;
    $('pc').textContent = '/ ' + state.n; $('pn').max = state.n;
    var p1 = await pdf.getPage(1);
    var v1 = p1.getViewport({ scale: 1 });
    state.sizes = new Array(state.n + 1); state.sizes[1] = { w: v1.width, h: v1.height };
    buildPlaceholders(v1.width, v1.height);
    state.fit = 'width'; applyFit(false);
    var last = +(localStorage.getItem('ash_pg_' + uid) || 1);
    if (last > 1 && last <= state.n) { goTo(last, true); }
    show('status', false);
    console.info('[viewer] first page ready in ' + Math.round(performance.now() - state.t0) + ' ms (' + state.n + ' pages)');
    kick();
    detectText(p1);
  } catch (e) {
    if (my !== state.token) { return; }
    var name = e && e.name, http = e && (e.http || e.status);
    if (name === 'MissingPDFException' || http === 404) { fail('This PDF is unavailable', 'The file could not be found on the server. Please tell the administrator.'); }
    else if (name === 'InvalidPDFException') { fail('This PDF looks damaged', 'The file is corrupted or incomplete. Please tell the administrator so it can be replaced.'); }
    else if (http === 403 || name === 'UnexpectedResponseException' && e.status === 403) { fail('This document is restricted', 'You do not have permission to open this file.'); }
    else { fail('This PDF could not be opened', (e && e.message ? e.message : 'Network problem') + '. Check your connection and try again.'); }
  }
}

function teardown() {
  state.tasks.forEach(function (t) { try { t.cancel(); } catch (e) { /* ignore */ } });
  state.tasks.clear(); state.rendered.clear(); state.queue = []; state.busy = 0;
  pagesEl.innerHTML = ''; state.els = [];
  if (state.task) { try { state.task.destroy(); } catch (e) { /* ignore */ } state.task = null; }
  state.pdf = null;
}

/* ---------- layout ---------- */
function buildPlaceholders(w, h) {
  var frag = document.createDocumentFragment();
  for (var i = 1; i <= state.n; i++) {
    var d = document.createElement('div'); d.className = 'pg'; d.dataset.n = i;
    d.innerHTML = '<div class="ph">Page ' + i + '</div>';
    frag.appendChild(d); state.els[i] = d;
  }
  pagesEl.appendChild(frag);
  io.disconnect(); for (var k = 1; k <= state.n; k++) { io.observe(state.els[k]); }
}
function dims(n) { var s = state.sizes[n] || state.sizes[1]; return { w: s.w * state.scale, h: s.h * state.scale }; }
function layoutAll() {
  for (var i = 1; i <= state.n; i++) { sizeEl(i); }
}
function sizeEl(i) {
  var d = dims(i), el = state.els[i];
  el.style.width = Math.floor(d.w) + 'px'; el.style.height = Math.floor(d.h) + 'px';
  el.style.setProperty('--scale-factor', state.scale); el.style.setProperty('--user-unit', 1);
  el.style.setProperty('--total-scale-factor', state.scale);
}
function applyFit(keepPos) {
  var s = state.sizes[1]; if (!s) { return; }
  var availW = scroller.clientWidth - 24, availH = scroller.clientHeight - 24;
  if (state.fit === 'width') { state.scale = Math.max(0.2, availW / s.w); }
  else if (state.fit === 'page') { state.scale = Math.max(0.2, Math.min(availW / s.w, availH / s.h)); }
  setScale(state.scale, keepPos);
}
function setScale(sc, keepPos) {
  sc = Math.min(5, Math.max(0.2, sc));
  var anchor = state.cur, off = 0;
  if (keepPos && state.els[anchor]) { off = (scroller.scrollTop - state.els[anchor].offsetTop) / Math.max(1, state.els[anchor].offsetHeight); }
  state.scale = sc; $('zl').textContent = Math.round(sc * 100) + '%';
  state.tasks.forEach(function (t) { try { t.cancel(); } catch (e) { /* ignore */ } });
  state.tasks.clear(); state.queue = []; state.busy = 0;
  layoutAll();
  state.rendered.forEach(function (v, n) { clearPage(n); }); state.rendered.clear();
  if (keepPos && state.els[anchor]) { scroller.scrollTop = state.els[anchor].offsetTop + off * state.els[anchor].offsetHeight; }
  kick();
}

/* ---------- lazy rendering ---------- */
var visible = new Set();
var io = new IntersectionObserver(function (entries) {
  entries.forEach(function (e) { var n = +e.target.dataset.n; if (e.isIntersecting) { visible.add(n); } else { visible.delete(n); } });
  kick();
}, { root: scroller, rootMargin: '120% 0px' });

function kick() {
  if (!state.pdf) { return; }
  updateCurrent();
  var want = Array.from(visible).sort(function (a, b) { return Math.abs(a - state.cur) - Math.abs(b - state.cur); });
  want.forEach(function (n) { if (!state.rendered.has(n) && state.queue.indexOf(n) < 0 && !state.tasks.has(n)) { state.queue.push(n); } });
  state.queue.sort(function (a, b) { return Math.abs(a - state.cur) - Math.abs(b - state.cur); });
  // release far pages to keep memory flat on very large PDFs
  state.rendered.forEach(function (v, n) { if (Math.abs(n - state.cur) > MAX_KEEP && !visible.has(n)) { clearPage(n); state.rendered.delete(n); } });
  pump();
}
function pump() {
  while (state.busy < CONCURRENCY && state.queue.length) { renderPage(state.queue.shift()); }
}
function clearPage(n) {
  var el = state.els[n]; if (!el) { return; }
  var t = state.tasks.get(n); if (t) { try { t.cancel(); } catch (e) { /* ignore */ } state.tasks.delete(n); }
  el.querySelectorAll('canvas,.textLayer').forEach(function (c) { if (c.tagName === 'CANVAS') { c.width = 0; c.height = 0; } c.remove(); });
  var ph = el.querySelector('.ph'); if (ph) { ph.style.display = ''; }
}
async function renderPage(n) {
  var token = state.token, scale = state.scale;
  state.busy++;
  try {
    var page = await state.pdf.getPage(n);
    if (token !== state.token || scale !== state.scale) { return; }
    var vp1 = page.getViewport({ scale: 1 });
    if (!state.sizes[n] || Math.abs(state.sizes[n].w - vp1.width) > 1 || Math.abs(state.sizes[n].h - vp1.height) > 1) { state.sizes[n] = { w: vp1.width, h: vp1.height }; sizeEl(n); }
    var vp = page.getViewport({ scale: scale });
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var ratio = Math.min(dpr, Math.sqrt(MAX_PIXELS / (vp.width * vp.height)));
    var canvas = document.createElement('canvas');
    canvas.width = Math.floor(vp.width * ratio); canvas.height = Math.floor(vp.height * ratio);
    var ctx = canvas.getContext('2d', { alpha: false });
    var task = page.render({ canvasContext: ctx, viewport: vp, transform: ratio !== 1 ? [ratio, 0, 0, ratio, 0, 0] : null, background: '#ffffff' });
    state.tasks.set(n, task);
    await task.promise;
    state.tasks.delete(n);
    if (token !== state.token || scale !== state.scale) { return; }
    if (Math.abs(n - state.cur) > MAX_KEEP && !visible.has(n)) { canvas.width = 0; canvas.height = 0; return; }   // user already scrolled away
    var el = state.els[n]; var ph = el.querySelector('.ph'); if (ph) { ph.style.display = 'none'; }
    el.querySelectorAll('canvas').forEach(function (c) { c.remove(); });
    el.appendChild(canvas); state.rendered.set(n, true);
    if (state.hasText !== false) { addTextLayer(page, el, vp, n); }
  } catch (e) {
    state.tasks.delete(n);
    if (!(e && e.name === 'RenderingCancelledException')) { console.warn('[viewer] page ' + n + ' failed', e); var p = state.els[n] && state.els[n].querySelector('.ph'); if (p) { p.textContent = 'Page ' + n + ' could not be drawn'; } }
  } finally {
    state.busy = Math.max(0, state.busy - 1); kick();
  }
}
async function addTextLayer(page, el, vp, n) {
  try {
    var div = document.createElement('div'); div.className = 'textLayer';
    el.appendChild(div);
    var tl = new pdfjsLib.TextLayer({ textContentSource: page.streamTextContent(), container: div, viewport: vp });
    await tl.render();
    if (state.query) { highlightIn(div, state.query, n); }
  } catch (e) { /* text layer is optional */ }
}
async function detectText(p1) {
  try {
    var tc = await p1.getTextContent();
    var chars = tc.items.reduce(function (a, i) { return a + (i.str || '').length; }, 0);
    if (chars < 5 && state.n > 2) { var p2 = await state.pdf.getPage(Math.min(3, state.n)); var t2 = await p2.getTextContent(); chars = t2.items.reduce(function (a, i) { return a + (i.str || '').length; }, 0); }
    state.hasText = chars >= 5;
    if (!state.hasText) { $('sb').title = 'This PDF is a scan: text search is unavailable'; }
  } catch (e) { state.hasText = true; }
}

/* ---------- navigation ---------- */
function updateCurrent() {
  var top = scroller.scrollTop + scroller.clientHeight * 0.3, best = state.cur, bd = 1e12;
  var arr = Array.from(visible);
  for (var i = 0; i < arr.length; i++) { var el = state.els[arr[i]]; var d = Math.abs(el.offsetTop + el.offsetHeight / 2 - top); if (d < bd) { bd = d; best = arr[i]; } }
  if (best !== state.cur) { state.cur = best; $('pn').value = best; try { localStorage.setItem('ash_pg_' + uid, best); } catch (e) { /* storage unavailable */ } }
}
function goTo(n, instant) {
  n = Math.max(1, Math.min(state.n, n | 0)); if (!state.els[n]) { return; }
  state.cur = n; $('pn').value = n;
  scroller.scrollTo({ top: state.els[n].offsetTop - 8, behavior: instant ? 'auto' : 'smooth' });
}
var st; scroller.addEventListener('scroll', function () { if (st) { return; } st = setTimeout(function () { st = null; kick(); }, 80); }, { passive: true });
$('prev').onclick = function () { goTo(state.cur - 1); };
$('next').onclick = function () { goTo(state.cur + 1); };
$('pn').onchange = function () { goTo(+this.value || 1); };
$('zi').onclick = function () { state.fit = null; setScale(state.scale * 1.2, true); };
$('zo').onclick = function () { state.fit = null; setScale(state.scale / 1.2, true); };
$('fw').onclick = function () { state.fit = 'width'; applyFit(true); };
$('fp').onclick = function () { state.fit = 'page'; applyFit(true); };
$('fs').onclick = function () { if (document.fullscreenElement) { document.exitFullscreen(); } else { document.documentElement.requestFullscreen && document.documentElement.requestFullscreen(); } };
$('retry').onclick = function () { open(); };
var rz; window.addEventListener('resize', function () { clearTimeout(rz); rz = setTimeout(function () { if (state.fit && state.pdf) { applyFit(true); } }, 200); });
scroller.addEventListener('wheel', function (e) { if (e.ctrlKey) { e.preventDefault(); state.fit = null; setScale(state.scale * (e.deltaY < 0 ? 1.1 : 1 / 1.1), true); } }, { passive: false });

/* ---------- print ---------- */
$('pr').onclick = async function () {
  setStatus('Preparing to print…', 'Downloading the PDF once', 5); show('status', true);
  try {
    var r = await fetch(fileUrl());
    if (!r.ok) { throw new Error('HTTP ' + r.status); }
    var blob = await r.blob(); var url = URL.createObjectURL(blob);
    var f = document.createElement('iframe'); f.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0'; f.src = url;
    f.onload = function () { show('status', false); try { f.contentWindow.focus(); f.contentWindow.print(); } catch (e) { window.open(url, '_blank'); } setTimeout(function () { f.remove(); URL.revokeObjectURL(url); }, 120000); };
    document.body.appendChild(f);
  } catch (e) { show('status', false); alert('Could not prepare the PDF for printing. Use Download instead.'); }
};

/* ---------- search ---------- */
function esc(s) { return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }
function highlightIn(layer, q, n) {
  var re = new RegExp(esc(q), 'i');
  layer.querySelectorAll('span').forEach(function (s) { if (re.test(s.textContent)) { s.classList.add('hl'); if (state.matches[state.mi] === n) { s.classList.add('cur'); } } });
}
function rehighlight() {
  state.els.forEach(function (el, n) { if (!el) { return; } var l = el.querySelector('.textLayer'); if (l) { l.querySelectorAll('.hl').forEach(function (s) { s.classList.remove('hl', 'cur'); }); if (state.query) { highlightIn(l, state.query, n); } } });
}
async function runSearch() {
  var q = $('sq').value.trim(); if (!q || !state.pdf) { return; }
  if (state.hasText === false) { $('sst').textContent = 'This PDF is a scan, so text search is not available.'; return; }
  var id = ++state.searchId; state.query = q; state.matches = []; state.mi = -1; var re = new RegExp(esc(q), 'i');
  $('sst').textContent = 'Searching…';
  for (var n = 1; n <= state.n; n++) {
    if (id !== state.searchId) { return; }
    try {
      var page = await state.pdf.getPage(n); var tc = await page.getTextContent();
      var txt = tc.items.map(function (i) { return i.str; }).join(' ');
      if (re.test(txt)) { state.matches.push(n); if (state.matches.length === 1) { state.mi = 0; goTo(n); rehighlight(); } }
    } catch (e) { /* skip unreadable page */ }
    if (n % 5 === 0) { $('sst').textContent = 'Searching… page ' + n + ' of ' + state.n + ' · ' + state.matches.length + ' found'; await new Promise(function (r) { setTimeout(r, 0); }); }
  }
  $('sst').textContent = state.matches.length ? state.matches.length + ' page' + (state.matches.length > 1 ? 's' : '') + ' with matches' : 'No matches found';
}
function stepMatch(d) {
  if (!state.matches.length) { return; }
  state.mi = (state.mi + d + state.matches.length) % state.matches.length; goTo(state.matches[state.mi]); rehighlight();
}
$('sb').onclick = function () { show('sbar', true); $('sq').focus(); $('sq').select(); };
$('sx').onclick = function () { show('sbar', false); state.searchId++; state.query = ''; rehighlight(); $('sst').textContent = ''; };
$('sgo').onclick = runSearch; $('sq').onkeydown = function (e) { if (e.key === 'Enter') { e.preventDefault(); runSearch(); } };
$('snext').onclick = function () { stepMatch(1); }; $('sprev').onclick = function () { stepMatch(-1); };

/* ---------- keyboard ---------- */
document.addEventListener('keydown', function (e) {
  var tag = (e.target.tagName || '').toLowerCase();
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'f') { e.preventDefault(); $('sb').click(); return; }
  if (tag === 'input') { return; }
  switch (e.key) {
    case 'ArrowRight': case 'PageDown': if (e.key === 'PageDown') { break; } goTo(state.cur + 1); e.preventDefault(); break;
    case 'ArrowLeft': case 'PageUp': if (e.key === 'PageUp') { break; } goTo(state.cur - 1); e.preventDefault(); break;
    case 'Home': goTo(1); e.preventDefault(); break;
    case 'End': goTo(state.n); e.preventDefault(); break;
    case '+': case '=': $('zi').click(); break;
    case '-': $('zo').click(); break;
    case '0': $('fw').click(); break;
    case 'f': case 'F': $('fs').click(); break;
    default: break;
  }
});

open();
