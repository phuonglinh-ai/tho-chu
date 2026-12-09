// Thợ Chữ · website tra cứu (JavaScript thuần, chỉ đọc JSON).
import { normalize, levenshtein, MUC_DO, LOAI, collator, firstLetter, ALPHABET } from './shared.js';

const SITE = 'Thợ Chữ';
const SLOGAN = 'Gọt giũa từng con chữ';
const LS_NOI_DUNG = 'thochu.timNoiDung';
const LS_DUYET_BAT = 'thochu.duyet.bat';
const LS_DUYET_KQ = 'thochu.duyet.ketQua';

const $ = (sel) => document.querySelector(sel);
const els = {
  body: document.body,
  input: $('#o-tim'),
  clear: $('#nut-xoa'),
  inContent: $('#tim-noi-dung'),
  filters: $('#loc-linh-vuc'),
  alphabet: $('#bang-chu-cai'),
  meta: $('#trang-thai-ds'),
  list: $('#ds'),
  listPane: $('#danh-muc'),
  detail: $('#noi-dung'),
  random: $('#nut-ngau-nhien'),
  toast: $('#toast'),
  reviewPanel: $('#duyet-ds'),
  reviewLink: $('#nut-duyet'),
};

const state = {
  words: [],          // các mục, đã sắp theo thứ tự chữ cái
  byId: new Map(),
  mainKey: new Map(), // khóa chuẩn hóa của mục chính → id
  index: [],          // chỉ mục tìm kiếm
  fields: [],         // [lĩnh vực, số mục]
  query: '',          // chuỗi đang tìm
  field: '',          // lĩnh vực đang lọc ('' = tất cả)
  rendered: null,     // hash đã hiển thị gần nhất
  cameFromList: false,
  listScroll: 0,
};

/* ---------- Chế độ duyệt (chỉ lưu trong localStorage, không gửi đi đâu) ---------- */
const review = {
  on: false,
  results: {},   // id → { tt: 'on' | 'sua', ghi_chu?, luc }
  filter: '',    // '' | 'chua' | 'sua': lọc danh mục theo trạng thái duyệt
  editing: null, // id của mục đang mở ô ghi chú "Cần sửa"
  persistent: true,
};
const RV_LABEL = { chua: 'Chưa xem', on: 'Ổn', sua: 'Cần sửa', duyet: 'Đã duyệt' };

function loadReview() {
  try {
    review.on = localStorage.getItem(LS_DUYET_BAT) === '1';
    const saved = JSON.parse(localStorage.getItem(LS_DUYET_KQ) || '{}');
    review.results = saved && typeof saved === 'object' && !Array.isArray(saved) ? saved : {};
  } catch {
    review.persistent = false;
  }
  els.body.classList.toggle('review-on', review.on);
}
function saveReview() {
  try { localStorage.setItem(LS_DUYET_KQ, JSON.stringify(review.results)); }
  catch { review.persistent = false; }
}
function setReviewOn(on) {
  review.on = on;
  if (!on) { review.filter = ''; review.editing = null; }
  try { on ? localStorage.setItem(LS_DUYET_BAT, '1') : localStorage.removeItem(LS_DUYET_BAT); }
  catch { review.persistent = false; }
  els.body.classList.toggle('review-on', on);
}
/** Trạng thái duyệt: 'duyet' (đã có da_duyet: true trong dữ liệu), 'on', 'sua' hoặc 'chua'. */
function reviewStatus(w) {
  if (w.da_duyet) return 'duyet';
  const tt = review.results[w.id]?.tt;
  return tt === 'on' || tt === 'sua' ? tt : 'chua';
}
function reviewCounts() {
  const n = { chua: 0, on: 0, sua: 0, duyet: 0 };
  for (const w of state.words) n[reviewStatus(w)]++;
  return { ...n, total: state.words.length, seen: state.words.length - n.chua };
}
const matchesReview = (w) => !review.on || !review.filter || reviewStatus(w) === review.filter;
const rvBadge = (st) => `<span class="rv rv-${st}">${RV_LABEL[st]}</span>`;

/** Mục chưa xem kế tiếp sau mục đang xem (vòng lại từ đầu). */
function nextUnseen(w) {
  const n = state.words.length;
  const start = w ? w._i + 1 : 0;
  for (let k = 0; k < n; k++) {
    const x = state.words[(start + k) % n];
    if (x !== w && reviewStatus(x) === 'chua') return x;
  }
  return null;
}

/** Đoạn văn bản xuất kết quả, để dán cho Claude hoặc dùng với `npm run duyet`. */
function exportText() {
  const ok = [];
  const fix = [];
  for (const w of state.words) {
    const st = reviewStatus(w);
    if (st === 'on') ok.push(w.id);
    else if (st === 'sua') fix.push(`- ${w.id}: ${String(review.results[w.id].ghi_chu || '').replace(/\s*\n\s*/g, ' / ').trim()}`);
  }
  const lines = [];
  if (ok.length) lines.push(`Duyệt: ${ok.join(', ')}`);
  if (fix.length) lines.push('Cần sửa:', ...fix);
  return lines.join('\n');
}

function setResult(id, tt, ghi_chu) {
  if (tt) review.results[id] = { tt, ...(ghi_chu ? { ghi_chu } : {}), luc: new Date().toISOString() };
  else delete review.results[id];
  saveReview();
}

function renderReviewPanel() {
  els.reviewPanel.hidden = !review.on;
  els.reviewLink.hidden = !review.on;
  if (!review.on) return;
  const c = reviewCounts();
  const pct = c.total ? Math.round((c.seen / c.total) * 100) : 0;
  els.reviewLink.querySelector('span').textContent = `${c.seen}/${c.total}`;
  els.reviewLink.setAttribute('aria-label', `Chế độ duyệt: đã xem ${c.seen} trên ${c.total} mục. Mở màn xuất kết quả`);
  const chip = (f, label, n) =>
    `<button type="button" class="chip" data-review-filter="${f}" aria-pressed="${review.filter === f}">${label}${n === undefined ? '' : `<span class="count">${n}</span>`}</button>`;
  els.reviewPanel.innerHTML = `
    <div class="review-panel-head">
      <h2 class="eyebrow">Chế độ duyệt</h2>
      <a href="#/duyet">Xuất kết quả</a>
    </div>
    <p class="review-progress">Đã xem <b>${c.seen}</b>/${c.total}${c.sua ? ` · <span class="rv-inline">${c.sua} cần sửa</span>` : ''}</p>
    <div class="progress" role="progressbar" aria-label="Tiến độ duyệt" aria-valuemin="0" aria-valuemax="${c.total}" aria-valuenow="${c.seen}"><span style="width:${pct}%"></span></div>
    <div class="filters" role="group" aria-label="Lọc theo trạng thái duyệt">
      ${chip('', 'Tất cả')}${chip('chua', 'Chưa xem', c.chua)}${chip('sua', 'Cần sửa', c.sua)}
    </div>`;
}

function reviewBarHtml(w) {
  const st = reviewStatus(w);
  const r = review.results[w.id];
  const editing = review.editing === w.id || st === 'sua';
  const next = nextUnseen(w);
  let body;
  if (st === 'duyet') {
    body = `<p class="review-msg">Mục này đã có <code>da_duyet: true</code> trong dữ liệu, không cần xem lại.</p>`;
  } else {
    body = `<div class="review-actions" role="group" aria-label="Kết quả duyệt mục “${esc(w.tu)}”">
        <button type="button" class="rv-btn rv-btn-on" data-rv="on" aria-pressed="${st === 'on'}">${icon('check')} Ổn</button>
        <button type="button" class="rv-btn rv-btn-sua" data-rv="sua" aria-pressed="${st === 'sua' || review.editing === w.id}">Cần sửa</button>
      </div>
      <form class="review-note" data-rv-form ${editing ? '' : 'hidden'}>
        <label for="rv-ghi-chu">Cần sửa gì? <span class="hint">(bắt buộc)</span></label>
        <textarea id="rv-ghi-chu" rows="2" placeholder="Ví dụ: bỏ từ “mỹ lệ”; tách nghĩa 2" aria-describedby="rv-loi">${esc(r?.ghi_chu || '')}</textarea>
        <p class="rv-error" id="rv-loi" role="alert"></p>
        <div class="review-note-actions">
          <button type="submit" class="btn-solid">${st === 'sua' ? 'Lưu lại ghi chú' : 'Lưu “Cần sửa”'}</button>
          ${st !== 'sua' ? '<button type="button" class="link-btn" data-rv-cancel>Thôi</button>' : ''}
        </div>
      </form>`;
  }
  return `<section class="review-bar" id="danh-gia" aria-labelledby="danh-gia-nhan">
    <div class="review-bar-head"><h2 class="eyebrow" id="danh-gia-nhan">Duyệt mục này</h2>${rvBadge(st)}</div>
    ${body}
    <p class="review-foot">
      ${st === 'on' || st === 'sua' ? '<button type="button" class="link-btn" data-rv-clear>Xóa trạng thái</button>' : ''}
      ${next ? `<a href="${hrefEntry(next.id)}">Mục chưa xem tiếp theo: <i>${esc(next.tu)}</i> ${icon('next')}</a>` : '<span>Đã xem hết các mục.</span>'}
    </p>
    <p class="hint review-local">Kết quả chỉ lưu trên trình duyệt này, không gửi đi đâu. <a href="#/duyet">Xuất kết quả</a></p>
  </section>`;
}

/** Vẽ lại riêng thanh duyệt và danh mục sau khi đổi trạng thái. */
function refreshReview(w, { focus } = {}) {
  const bar = document.getElementById('danh-gia');
  if (bar) bar.outerHTML = reviewBarHtml(w);
  const tag = els.detail.querySelector('[data-rv-jump]');
  if (tag) tag.outerHTML = rvJumpTag(w);
  renderList(w.id);
  if (focus) document.querySelector(focus)?.focus();
}

const rvJumpTag = (w) => `<button type="button" class="rv rv-${reviewStatus(w)} rv-jump" data-rv-jump title="Tới thanh duyệt cuối trang">Duyệt: ${RV_LABEL[reviewStatus(w)]}</button>`;

function renderReviewHub() {
  const c = reviewCounts();
  const text = exportText();
  const first = nextUnseen(null);
  const fixes = state.words.filter((w) => reviewStatus(w) === 'sua');
  const stale = Object.keys(review.results).filter((id) => !state.byId.has(id)).length;
  els.detail.innerHTML = `<article class="entry review-hub">
    <a class="back-link only-narrow" href="#/" data-back>${icon('back')} Danh mục</a>
    <header class="entry-head">
      <p class="eyebrow">Chế độ duyệt</p>
      <h1 class="entry-title" tabindex="-1">Duyệt dữ liệu</h1>
      <p class="review-msg">Kết quả duyệt <strong>chỉ nằm trên trình duyệt của thiết bị này</strong> (localStorage): không gửi đi đâu, không ghi vào repo. Duyệt xong, sao chép đoạn “Xuất kết quả” bên dưới để dán cho Claude hoặc dùng với lệnh <code>npm run duyet</code>.${review.persistent ? '' : ' <strong>Trình duyệt đang chặn lưu trữ (chế độ riêng tư?), kết quả sẽ mất khi đóng trang.</strong>'}</p>
    </header>

    <section class="block">
      <h2 class="eyebrow">Tiến độ</h2>
      <p class="review-big">Đã xem <b>${c.seen}</b>/${c.total}</p>
      <div class="progress" role="progressbar" aria-label="Tiến độ duyệt" aria-valuemin="0" aria-valuemax="${c.total}" aria-valuenow="${c.seen}"><span style="width:${c.total ? Math.round((c.seen / c.total) * 100) : 0}%"></span></div>
      <ul class="review-stats">
        <li>${rvBadge('on')} ${c.on}</li>
        <li>${rvBadge('sua')} ${c.sua}</li>
        <li>${rvBadge('chua')} ${c.chua}</li>
        <li>${rvBadge('duyet')} ${c.duyet} <span class="hint">(trong dữ liệu)</span></li>
      </ul>
      ${first ? `<p><a class="btn-solid" href="${hrefEntry(first.id)}">Mở mục chưa xem đầu tiên: <i>${esc(first.tu)}</i></a></p>` : '<p>Đã xem hết các mục.</p>'}
    </section>

    ${fixes.length ? `<section class="block">
      <h2 class="eyebrow">Các mục cần sửa</h2>
      <ul class="notes review-fixes">${fixes.map((w) => `<li><a href="${hrefEntry(w.id)}">${esc(w.tu)}</a>: ${esc(review.results[w.id].ghi_chu || '')}</li>`).join('')}</ul>
    </section>` : ''}

    <section class="block">
      <h2 class="eyebrow" id="xuat-nhan">Xuất kết quả</h2>
      ${text ? `<textarea class="export" readonly rows="${Math.min(14, text.split('\n').length + 1)}" aria-labelledby="xuat-nhan">${esc(text)}</textarea>
      <p><button type="button" class="btn-solid" data-copy="${esc(text)}">${icon('copy')} Sao chép kết quả</button></p>
      <ul class="notes hint">
        <li>Dán đoạn này cho Claude: Claude sửa các mục “Cần sửa” và đổi cờ <code>da_duyet</code> cho các mục “Duyệt”.</li>
        <li>Hoặc lưu vào một file (ví dụ <code>ket-qua.txt</code>) rồi chạy <code>npm run duyet -- --tep ket-qua.txt</code> để đổi <code>da_duyet</code> thành <code>true</code> cho các mục “Duyệt”.</li>
      </ul>` : '<p class="review-msg">Chưa có kết quả nào. Mở một mục, xem xong bấm “Ổn” hoặc “Cần sửa” ở cuối trang.</p>'}
      ${stale ? `<p class="hint">Có ${stale} kết quả của mục không còn trong dữ liệu (đã đổi id hoặc xóa), không đưa vào đoạn xuất.</p>` : ''}
    </section>

    <section class="block review-danger">
      <h2 class="eyebrow">Tắt hoặc làm lại</h2>
      <p>
        <button type="button" class="btn-ghost" data-rv-off>Tắt chế độ duyệt</button>
        <button type="button" class="btn-ghost" data-rv-reset ${Object.keys(review.results).length ? '' : 'disabled'}>Xóa toàn bộ kết quả trên thiết bị này</button>
      </p>
      <p class="hint">Tắt chế độ duyệt chỉ ẩn các công cụ duyệt; kết quả vẫn được giữ. Mở lại bằng liên kết <code>#/duyet</code>.</p>
    </section>
  </article>`;
}

/* ---------- Tiện ích ---------- */
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const icon = (name, cls = 'icon') => `<svg class="${cls}" aria-hidden="true"><use href="#i-${name}"/></svg>`;
const isWide = () => window.matchMedia('(min-width: 900px)').matches;
const hrefEntry = (id) => `#/tu/${encodeURIComponent(id)}`;
const hrefSearch = (q) => `#/tim/${encodeURIComponent(q)}`;

function debounce(fn, ms) {
  let t;
  return (...args) => { clearTimeout(t); t = setTimeout(() => fn(...args), ms); };
}

let toastTimer;
function toast(msg) {
  els.toast.textContent = msg;
  els.toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => els.toast.classList.remove('show'), 1600);
}

async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // Dự phòng cho trình duyệt cũ hoặc trang không chạy qua https
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.cssText = 'position:fixed;top:0;left:0;opacity:0';
    document.body.appendChild(ta);
    ta.select();
    let ok = false;
    try { ok = document.execCommand('copy'); } catch { ok = false; }
    ta.remove();
    return ok;
  }
}

/** Nút sao chép: chép đúng chữ, không kèm mô tả. */
const copyBtn = (text) =>
  `<button type="button" class="copy" data-copy="${esc(text)}" aria-label="Sao chép “${esc(text)}”" title="Sao chép">${icon('copy')}</button>`;

/** Từ thay thế: nếu cũng là một mục chính thì thành liên kết. */
function wordHtml(tu, currentId) {
  const id = state.mainKey.get(normalize(tu));
  if (id && id !== currentId) return `<a href="${hrefEntry(id)}">${esc(tu)}</a>`;
  return esc(tu);
}

/* ---------- Tải dữ liệu ---------- */
async function loadData() {
  const [words, index] = await Promise.all([
    fetch('data/words.json').then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); }),
    fetch('data/search-index.json').then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); }),
  ]);
  state.words = words;
  state.index = index;
  words.forEach((w, i) => {
    w._i = i;
    w._k = normalize(w.tu);
    state.byId.set(w.id, w);
    if (!state.mainKey.has(w._k)) state.mainKey.set(w._k, w.id);
  });
  const counts = new Map();
  for (const w of words) for (const lv of w.linh_vuc || []) counts.set(lv, (counts.get(lv) || 0) + 1);
  state.fields = [...counts].sort((a, b) => b[1] - a[1] || collator.compare(a[0], b[0]));
}

/* ---------- Tìm kiếm ---------- */
/**
 * Thứ tự: 0 khớp đúng mục chính, 1 mục chính bắt đầu bằng chuỗi tìm,
 * 2 mục chính chứa chuỗi tìm, 3 từ cần tìm "xuất hiện trong" một mục.
 */
function search(raw, { inContent }) {
  const q = normalize(raw);
  if (!q) return [];
  const found = new Map();
  for (const w of state.words) {
    const k = w._k;
    let tier = -1;
    if (k === q) tier = 0;
    else if (k.startsWith(q)) tier = 1;
    else if (k.includes(q)) tier = 2;
    if (tier >= 0) found.set(w.id, { w, tier, sub: 0 });
  }
  if (inContent) {
    for (const it of state.index) {
      if (it.t !== 'trong' || found.has(it.id) && found.get(it.id).tier < 3) continue;
      const k = it.k;
      let sub = -1;
      if (k === q) sub = 0;
      else if (k.startsWith(q)) sub = 1;
      else if (k.includes(q)) sub = 2;
      if (sub < 0) continue;
      const prev = found.get(it.id);
      if (!prev || sub < prev.sub) {
        const w = state.byId.get(it.id);
        if (w) found.set(it.id, { w, tier: 3, sub, hit: it });
      }
    }
  }
  return [...found.values()].sort((a, b) => a.tier - b.tier || a.sub - b.sub || collator.compare(a.w.tu, b.w.tu));
}

/** Gợi ý mục gần giống khi không tìm thấy (khoảng cách chuỗi). */
function suggestions(raw) {
  const q = normalize(raw);
  if (!q) return [];
  const limit = Math.max(2, Math.ceil(q.length * 0.4));
  const best = new Map();
  const consider = (key, id) => {
    // so với cả chuỗi và với phần đầu cùng độ dài, để "kho kha" vẫn gần "kho khan"
    const d = Math.min(levenshtein(q, key), key.length > q.length ? levenshtein(q, key.slice(0, q.length)) + 1 : Infinity);
    if (d <= limit && (!best.has(id) || d < best.get(id))) best.set(id, d);
  };
  for (const w of state.words) consider(w._k, w.id);
  for (const it of state.index) if (it.t === 'trong') consider(it.k, it.id);
  return [...best].sort((a, b) => a[1] - b[1]).slice(0, 5).map(([id]) => state.byId.get(id)).filter(Boolean);
}

const matchesField = (w) => !state.field || (w.linh_vuc || []).includes(state.field);

/* ---------- Danh mục / kết quả ---------- */
function renderFilters(pool) {
  const counts = new Map();
  for (const w of pool) for (const lv of w.linh_vuc || []) counts.set(lv, (counts.get(lv) || 0) + 1);
  const chips = [`<button type="button" class="chip" data-field="" aria-pressed="${!state.field}">Tất cả<span class="count">${pool.length}</span></button>`];
  for (const [lv] of state.fields) {
    const n = counts.get(lv) || 0;
    if (!n && state.field !== lv) continue;
    chips.push(`<button type="button" class="chip" data-field="${esc(lv)}" aria-pressed="${state.field === lv}">${esc(lv)}<span class="count">${n}</span></button>`);
  }
  els.filters.innerHTML = chips.join('');
}

function renderAlphabet(pool) {
  const have = new Set(pool.map((w) => firstLetter(w.tu)));
  els.alphabet.innerHTML = ALPHABET.map((L) =>
    `<button type="button" data-letter="${L}" ${have.has(L) ? '' : 'disabled'} aria-label="Chữ ${L}">${L}</button>`
  ).join('');
}

function entryLink(w, extra = '', currentId) {
  const pos = w.tu_loai ? `<span class="pos">${esc(w.tu_loai)}</span>` : '';
  const cur = w.id === currentId ? ' aria-current="page"' : '';
  const badge = review.on ? rvBadge(reviewStatus(w)) : '';
  return `<li><a class="entry-link" href="${hrefEntry(w.id)}"${cur}>${badge}<span class="w">${esc(w.tu)}</span>${pos}${extra}</a></li>`;
}

function renderList(currentId) {
  const q = state.query.trim();
  els.alphabet.hidden = !!q;
  $('#loi-chao').hidden = !!q;
  renderReviewPanel();

  if (!state.words.length) {
    els.meta.textContent = 'Chưa có mục nào.';
    els.list.innerHTML = '';
    return;
  }

  if (!q) {
    // Danh mục đầy đủ, nhóm theo chữ cái
    const base = state.words.filter(matchesReview);
    renderFilters(base);
    const pool = base.filter(matchesField);
    renderAlphabet(pool);
    const rvNote = review.on && review.filter ? ` · đang lọc “${RV_LABEL[review.filter]}”` : '';
    els.meta.textContent = (state.field
      ? `${pool.length} mục thuộc lĩnh vực “${state.field}”`
      : `${pool.length} mục, xếp theo bảng chữ cái`) + rvNote;
    if (!pool.length && review.on && review.filter) {
      els.list.innerHTML = `<div class="empty"><p>Không còn mục nào “${RV_LABEL[review.filter]}”${state.field ? ` trong lĩnh vực “${esc(state.field)}”` : ''}.</p>
        <p><button type="button" class="link-btn" data-review-filter="">Xem tất cả</button></p></div>`;
      return;
    }
    const groups = new Map();
    for (const w of pool) {
      const L = firstLetter(w.tu);
      if (!groups.has(L)) groups.set(L, []);
      groups.get(L).push(w);
    }
    els.list.innerHTML = [...groups].map(([L, ws]) =>
      `<h2 class="letter-head" id="chu-${encodeURIComponent(L)}">${esc(L)}</h2><ol>${ws.map((w) => entryLink(w, '', currentId)).join('')}</ol>`
    ).join('');
    return;
  }

  // Kết quả tìm kiếm
  const all = search(q, { inContent: els.inContent.checked }).filter((r) => matchesReview(r.w));
  renderFilters(all.map((r) => r.w));
  const results = all.filter((r) => matchesField(r.w));

  if (!results.length) {
    const hidden = all.length;
    const sug = suggestions(q).filter(matchesField);
    els.meta.textContent = 'Không tìm thấy kết quả.';
    els.list.innerHTML = `<div class="empty">
      <p>Chưa có mục nào khớp với “<strong>${esc(q)}</strong>”${state.field ? ` trong lĩnh vực “${esc(state.field)}”` : ''}.</p>
      ${hidden ? `<p>Có ${hidden} kết quả ở lĩnh vực khác. <button type="button" class="link-btn" data-field="">Bỏ lọc lĩnh vực</button></p>` : ''}
      ${!els.inContent.checked ? `<p>Thử bật <button type="button" class="link-btn" data-enable-content>Tìm cả trong nội dung</button> để tìm trong các nhóm đồng nghĩa.</p>` : ''}
      ${sug.length ? `<p>Có thể bạn muốn tìm:</p><ul>${sug.map((w) => `<li><a href="${hrefEntry(w.id)}">${esc(w.tu)}</a></li>`).join('')}</ul>` : '<p>Thử gõ ngắn hơn, hoặc kiểm tra lại chính tả.</p>'}
    </div>`;
    return;
  }

  els.meta.textContent = `${results.length} kết quả cho “${q}”`;
  const main = results.filter((r) => r.tier < 3);
  const inside = results.filter((r) => r.tier === 3);
  let html = '';
  if (main.length) html += `<ol>${main.map((r) => entryLink(r.w, '', currentId)).join('')}</ol>`;
  if (inside.length) {
    html += `<h2 class="eyebrow tier-head">Xuất hiện trong mục khác</h2><ol>${inside.map((r) =>
      entryLink(r.w, `<span class="note">“<b>${esc(r.hit.tu)}</b>” xuất hiện trong nhóm “${esc(r.hit.nhom)}”</span>`, currentId)
    ).join('')}</ol>`;
  }
  els.list.innerHTML = html;
}

/* ---------- Màn chào ---------- */
function renderWelcome() {
  const total = state.words.length;
  const approved = state.words.filter((w) => w.da_duyet).length;
  const samples = ['khó khăn', 'trở ngại', 'phức tạp'].filter((s) => search(s, { inContent: true }).length);
  els.detail.innerHTML = `<section class="welcome only-wide" aria-labelledby="chao">
    <h1 class="welcome-name" id="chao">${SITE}</h1>
    <p class="welcome-slogan">${SLOGAN}</p>
    <hr class="welcome-rule">
    <p class="welcome-intro">Tra từ đồng nghĩa, gần nghĩa tiếng Việt theo sắc thái: nhẹ hơn, tương đương hay mạnh hơn, trang trọng hay khẩu ngữ. Mỗi từ kèm cách dùng, gợi ý chọn từ theo mục đích và những điều cần lưu ý.</p>
    <p class="welcome-stats">${total} mục · ${approved} mục đã duyệt</p>
    ${samples.length ? `<p class="welcome-try">Thử tra: ${samples.map((s) => `<a href="${hrefSearch(s)}">${esc(s)}</a>`).join(' · ')}</p>` : ''}
  </section>`;
}

/* ---------- Trang chi tiết ---------- */
function renderGroup(g, entryId) {
  const level = g.muc_do ? `<span class="level level-${g.muc_do}">${MUC_DO[g.muc_do]}</span>` : '';
  const rows = g.muc.map((m) => `<tr role="row">
      <th scope="row" role="rowheader"><div class="word"><span class="word-text">${wordHtml(m.tu, entryId)}</span>${copyBtn(m.tu)}</div></th>
      <td role="cell">${esc(m.sac_thai)}${m.vi_du ? `<span class="example">${esc(m.vi_du)}</span>` : ''}</td>
    </tr>`).join('');
  return `<section class="group">
    <div class="group-head"><h3 class="eyebrow">${esc(g.ten)}</h3>${level}</div>
    <div class="table-wrap"><table class="shades" role="table">
      <thead role="rowgroup"><tr role="row"><th scope="col" role="columnheader" class="col-word">Từ</th><th scope="col" role="columnheader">Sắc thái / Cách dùng</th></tr></thead>
      <tbody role="rowgroup">${rows}</tbody>
    </table></div>
  </section>`;
}

function renderSense(n, i, total, entryId) {
  const label = total > 1 ? `Nghĩa ${i + 1} / ${total}` : 'Nghĩa';
  let html = `<section class="sense" id="nghia-${i + 1}" aria-labelledby="nghia-${i + 1}-nhan">
    <h2 class="eyebrow" id="nghia-${i + 1}-nhan">${label}</h2>
    <p class="sense-def">${esc(n.dinh_nghia)}</p>
    ${n.nhom.map((g) => renderGroup(g, entryId)).join('')}`;

  if (n.goi_y?.length) {
    html += `<section class="block">
      <h3 class="eyebrow">Gợi ý chọn từ theo mục đích</h3>
      <div class="table-wrap"><table class="shades shades-purpose" role="table">
        <thead role="rowgroup"><tr role="row"><th scope="col" role="columnheader" class="col-word">Mục đích</th><th scope="col" role="columnheader">Nên dùng</th></tr></thead>
        <tbody role="rowgroup">${n.goi_y.map((gy) => `<tr role="row"><th scope="row" role="rowheader">${esc(gy.muc_dich)}</th><td role="cell"><div class="pills">${gy.nen_dung.map((t) =>
          `<span class="pill">${wordHtml(t, entryId)}${copyBtn(t)}</span>`).join('')}</div></td></tr>`).join('')}</tbody>
      </table></div>
    </section>`;
  }
  if (n.luu_y?.length) {
    html += `<section class="block"><h3 class="eyebrow">Lưu ý</h3><ul class="notes">${n.luu_y.map((l) => `<li>${esc(l)}</li>`).join('')}</ul></section>`;
  }
  if (n.trai_nghia?.length) {
    html += `<section class="antonyms" aria-label="Trái nghĩa${total > 1 ? ` của nghĩa ${i + 1}` : ''}">
      <h3 class="eyebrow">Trái nghĩa</h3>
      <ul>${n.trai_nghia.map((t) => `<li><span class="word-text">${wordHtml(t.tu, entryId)}</span>${copyBtn(t.tu)}${t.ghi_chu ? `<span class="gc">${esc(t.ghi_chu)}</span>` : ''}</li>`).join('')}</ul>
    </section>`;
  }
  return html + '</section>';
}

function backHref() {
  return state.query.trim() ? hrefSearch(state.query.trim()) : '#/';
}

function renderEntry(w) {
  const total = w.nghia.length;
  const tags = [
    w.tu_loai ? `<span class="tag">${esc(w.tu_loai)}</span>` : `<span class="tag">${LOAI[w.loai]}</span>`,
    ...(w.linh_vuc || []).map((lv) => `<span class="tag">${esc(lv)}</span>`),
    w.da_duyet ? '' : `<span class="tag tag-pending" title="Mục này do AI soạn, chủ repo chưa rà soát">Chưa duyệt</span>`,
    review.on ? rvJumpTag(w) : '',
  ].join('');
  const senseNav = total > 1
    ? `<div class="sense-nav" role="group" aria-label="Chuyển tới nghĩa">${w.nghia.map((n, i) =>
        `<button type="button" class="chip" data-sense="${i + 1}">Nghĩa ${i + 1}</button>`).join('')}</div>`
    : '';
  const related = (w.lien_quan || []).map((id) => state.byId.get(id)).filter(Boolean);
  const prev = state.words[w._i - 1];
  const next = state.words[w._i + 1];

  els.detail.innerHTML = `<article class="entry">
    <a class="back-link only-narrow" href="${backHref()}" data-back>${icon('back')} Danh mục</a>
    <header class="entry-head">
      <p class="eyebrow">Từ đồng nghĩa · ${total > 1 ? `${total} nghĩa` : '1 nghĩa'}</p>
      <h1 class="entry-title" tabindex="-1">Từ đồng nghĩa với <em>“${esc(w.tu)}”</em> ${copyBtn(w.tu)}</h1>
      <div class="tags">${tags}</div>
      ${senseNav}
    </header>
    ${w.nghia.map((n, i) => renderSense(n, i, total, w.id)).join('')}
    ${related.length ? `<section class="related"><h2 class="eyebrow">Mục liên quan</h2><ul>${related.map((r) => `<li><a href="${hrefEntry(r.id)}">${esc(r.tu)}</a></li>`).join('')}</ul></section>` : ''}
    ${review.on ? reviewBarHtml(w) : ''}
    <nav class="pager" aria-label="Mục trước và mục sau">
      ${prev ? `<a class="prev" href="${hrefEntry(prev.id)}" rel="prev"><span class="eyebrow">${icon('prev')} Mục trước</span><span class="w">${esc(prev.tu)}</span></a>` : ''}
      ${next ? `<a class="next" href="${hrefEntry(next.id)}" rel="next"><span class="eyebrow">Mục sau ${icon('next')}</span><span class="w">${esc(next.tu)}</span></a>` : ''}
    </nav>
    <p class="entry-foot">
      ${w.cap_nhat ? `<span>Cập nhật ${esc(w.cap_nhat.split('-').reverse().join('/'))}</span>` : ''}
      <button type="button" class="link-btn" data-share>${icon('link')} Sao chép liên kết</button>
    </p>
  </article>`;
}

function renderNotFound(id) {
  els.detail.innerHTML = `<div class="notice">
    <a class="back-link only-narrow" href="${backHref()}" data-back>${icon('back')} Danh mục</a>
    <h1>Không có mục này</h1>
    <p>Không tìm thấy mục có mã “${esc(id)}”. Có thể mục đã được đổi tên hoặc xóa.</p>
    <p><a href="#/">Về danh mục</a></p>
  </div>`;
}

/* ---------- Định tuyến theo hash ---------- */
function parseRoute() {
  const h = location.hash.replace(/^#/, '');
  let m = /^\/tu\/(.+)$/.exec(h);
  if (m) return { name: 'tu', id: safeDecode(m[1]) };
  m = /^\/tim\/(.*)$/.exec(h);
  if (m) return { name: 'tim', q: safeDecode(m[1]) };
  if (/^\/duyet\/?$/.test(h)) return { name: 'duyet' };
  return { name: 'home' };
}
function safeDecode(s) { try { return decodeURIComponent(s); } catch { return s; } }

function setView(v) {
  els.body.classList.toggle('view-detail', v === 'detail');
  els.body.classList.toggle('view-list', v !== 'detail');
}

function render({ fromTyping = false } = {}) {
  const route = parseRoute();
  const wasDetail = els.body.classList.contains('view-detail');

  if (route.name === 'tim') state.query = route.q;
  else if (route.name === 'home') state.query = '';
  if (!fromTyping && els.input.value !== state.query) els.input.value = state.query;
  els.clear.hidden = !els.input.value;

  if (route.id !== review.editing) review.editing = null;

  if (route.name === 'duyet') {
    if (!review.on) { setReviewOn(true); toast('Đã bật chế độ duyệt'); }
    if (!wasDetail) state.listScroll = window.scrollY;
    setView('detail');
    renderList();
    renderReviewHub();
    document.title = `Duyệt dữ liệu · ${SITE}`;
    if (!fromTyping) {
      window.scrollTo(0, 0);
      els.detail.querySelector('.entry-title')?.focus({ preventScroll: true });
    }
  } else if (route.name === 'tu') {
    const w = state.byId.get(route.id);
    if (!wasDetail) state.listScroll = window.scrollY;
    setView('detail');
    renderList(w?.id);
    if (w) {
      renderEntry(w);
      document.title = `${w.tu} · ${SITE}`;
    } else {
      renderNotFound(route.id);
      document.title = `Không có mục này · ${SITE}`;
    }
    if (!fromTyping) {
      if (!isWide()) window.scrollTo(0, 0);
      else els.detail.scrollIntoView?.({ block: 'start' });
      els.detail.querySelector('.entry-title')?.focus({ preventScroll: true });
      // giữ mục đang xem trong tầm nhìn ở cột danh mục
      els.list.querySelector('[aria-current="page"]')?.scrollIntoView({ block: 'nearest' });
    }
  } else {
    setView('list');
    renderList();
    renderWelcome();
    document.title = route.name === 'tim' && state.query.trim()
      ? `Tìm “${state.query.trim()}” · ${SITE}`
      : `${SITE} · ${SLOGAN}`;
    if (wasDetail && !isWide()) requestAnimationFrame(() => window.scrollTo(0, state.listScroll));
  }
  state.rendered = location.hash;
}

function onLocationChange() {
  if (location.hash === state.rendered) return;
  render();
}

/** Các nút của chế độ duyệt. Trả về true nếu đã xử lý cú bấm. */
function handleReviewClick(e) {
  const t = e.target;
  if (t.closest('[data-rv-off]')) {
    setReviewOn(false);
    toast('Đã tắt chế độ duyệt');
    location.hash = '#/';
    return true;
  }
  if (t.closest('[data-rv-reset]')) {
    if (!confirm('Xóa toàn bộ kết quả duyệt đang lưu trên trình duyệt này? Không khôi phục lại được.')) return true;
    review.results = {};
    saveReview();
    renderList();
    renderReviewHub();
    toast('Đã xóa kết quả duyệt');
    return true;
  }
  if (t.closest('[data-rv-jump]')) {
    document.getElementById('danh-gia')?.scrollIntoView({ block: 'center', behavior: 'smooth' });
    return true;
  }
  const w = state.byId.get(parseRoute().id);
  if (!w) return false;
  const btn = t.closest('[data-rv]');
  if (btn) {
    if (btn.dataset.rv === 'on') {
      setResult(w.id, 'on');
      review.editing = null;
      refreshReview(w, { focus: '#danh-gia [data-rv="on"]' });
      toast('Đã ghi: Ổn');
    } else {
      review.editing = w.id;
      refreshReview(w, { focus: '#rv-ghi-chu' });
    }
    return true;
  }
  if (t.closest('[data-rv-cancel]')) {
    review.editing = null;
    refreshReview(w, { focus: '#danh-gia [data-rv="sua"]' });
    return true;
  }
  if (t.closest('[data-rv-clear]')) {
    setResult(w.id, null);
    review.editing = null;
    refreshReview(w, { focus: '#danh-gia [data-rv="on"]' });
    toast('Đã xóa trạng thái');
    return true;
  }
  return false;
}

/* ---------- Sự kiện ---------- */
function bindEvents() {
  window.addEventListener('hashchange', onLocationChange);
  window.addEventListener('popstate', onLocationChange);

  // Gõ đến đâu gợi ý đến đó
  const onType = debounce(() => {
    const q = els.input.value.trim();
    const target = q ? hrefSearch(q) : '#/';
    if (target === location.hash || (!q && !location.hash)) { render({ fromTyping: true }); return; }
    const route = parseRoute();
    // Đang ở trang tìm thì thay URL (không tạo thêm lịch sử); ở chỗ khác thì thêm một bước để Back quay lại được
    if (route.name === 'tim') history.replaceState(null, '', target);
    else history.pushState(null, '', target);
    render({ fromTyping: true });
  }, 150);
  els.input.addEventListener('input', () => { els.clear.hidden = !els.input.value; onType(); });

  els.input.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown' || e.key === 'Enter') {
      const first = els.list.querySelector('a.entry-link, .empty a');
      if (!first) return;
      e.preventDefault();
      if (e.key === 'Enter') first.click();
      else first.focus();
    } else if (e.key === 'Escape' && els.input.value) {
      e.preventDefault();
      els.input.value = '';
      onType();
    }
  });
  $('#form-tim').addEventListener('submit', (e) => e.preventDefault());

  // Di chuyển trong danh sách bằng phím mũi tên
  els.list.addEventListener('keydown', (e) => {
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
    const links = [...els.list.querySelectorAll('a.entry-link')];
    const i = links.indexOf(document.activeElement);
    if (i < 0) return;
    e.preventDefault();
    if (e.key === 'ArrowUp' && i === 0) els.input.focus();
    else links[Math.max(0, Math.min(links.length - 1, i + (e.key === 'ArrowDown' ? 1 : -1)))].focus();
  });

  els.clear.addEventListener('click', () => {
    els.input.value = '';
    els.clear.hidden = true;
    els.input.focus();
    onType();
  });

  try {
    const saved = localStorage.getItem(LS_NOI_DUNG);
    if (saved !== null) els.inContent.checked = saved === '1';
  } catch { /* chế độ riêng tư */ }
  els.inContent.addEventListener('change', () => {
    try { localStorage.setItem(LS_NOI_DUNG, els.inContent.checked ? '1' : '0'); } catch { /* bỏ qua */ }
    renderList(parseRoute().id);
  });

  // Lọc lĩnh vực (cả nút trong thông báo trống)
  els.listPane.addEventListener('click', (e) => {
    const rvChip = e.target.closest('[data-review-filter]');
    if (rvChip) {
      const f = rvChip.dataset.reviewFilter;
      review.filter = review.filter === f ? '' : f;
      renderList(parseRoute().id);
      return;
    }
    const chip = e.target.closest('[data-field]');
    if (chip) {
      const f = chip.dataset.field;
      state.field = state.field === f ? '' : f;
      renderList(parseRoute().id);
      return;
    }
    if (e.target.closest('[data-enable-content]')) {
      els.inContent.checked = true;
      els.inContent.dispatchEvent(new Event('change'));
      return;
    }
    const letter = e.target.closest('[data-letter]');
    if (letter && !letter.disabled) {
      const go = () => {
        const head = document.getElementById(`chu-${encodeURIComponent(letter.dataset.letter)}`);
        head?.scrollIntoView({ block: 'start', behavior: 'smooth' });
      };
      if (parseRoute().name === 'tu' && !isWide()) { location.hash = '#/'; requestAnimationFrame(go); }
      else go();
    }
  });

  // Nút sao chép, quay lại, chia sẻ, chuyển nghĩa
  document.addEventListener('click', async (e) => {
    const copy = e.target.closest('[data-copy]');
    if (copy) {
      e.preventDefault();
      const ok = await copyText(copy.dataset.copy);
      toast(ok ? 'Đã sao chép' : 'Không sao chép được');
      if (ok) {
        copy.classList.add('done');
        copy.querySelector('use')?.setAttribute('href', '#i-check');
        setTimeout(() => { copy.classList.remove('done'); copy.querySelector('use')?.setAttribute('href', '#i-copy'); }, 1400);
      }
      return;
    }
    const share = e.target.closest('[data-share]');
    if (share) {
      const ok = await copyText(location.href);
      toast(ok ? 'Đã sao chép liên kết' : 'Không sao chép được');
      return;
    }
    const back = e.target.closest('[data-back]');
    if (back && state.cameFromList) {
      e.preventDefault();
      history.back();
      return;
    }
    if (handleReviewClick(e)) return;
    const sense = e.target.closest('[data-sense]');
    if (sense) {
      document.getElementById(`nghia-${sense.dataset.sense}`)?.scrollIntoView({ block: 'start', behavior: 'smooth' });
      return;
    }
    const skip = e.target.closest('[data-skip]');
    if (skip) {
      e.preventDefault();
      const target = els.body.classList.contains('view-detail') || isWide() ? els.detail : els.list;
      target.setAttribute('tabindex', '-1');
      target.focus();
      return;
    }
    // Ghi nhận việc mở mục từ danh mục, để nút "← Danh mục" dùng Back của trình duyệt
    const link = e.target.closest('a[href^="#/tu/"]');
    if (link) state.cameFromList = !!link.closest('#danh-muc');
  });

  // Lưu ghi chú "Cần sửa" (bắt buộc có nội dung)
  document.addEventListener('submit', (e) => {
    const form = e.target.closest('[data-rv-form]');
    if (!form) return;
    e.preventDefault();
    const w = state.byId.get(parseRoute().id);
    if (!w) return;
    const ta = form.querySelector('textarea');
    const note = ta.value.trim();
    if (!note) {
      form.querySelector('.rv-error').textContent = 'Hãy ghi ngắn cần sửa gì, ví dụ: bỏ từ “mỹ lệ”.';
      ta.setAttribute('aria-invalid', 'true');
      ta.focus();
      return;
    }
    setResult(w.id, 'sua', note);
    review.editing = null;
    refreshReview(w);
    toast('Đã ghi: Cần sửa');
  });

  els.random.addEventListener('click', () => {
    if (!state.words.length) return;
    const cur = parseRoute().id;
    let w;
    do { w = state.words[Math.floor(Math.random() * state.words.length)]; } while (state.words.length > 1 && w.id === cur);
    state.cameFromList = false;
    location.hash = hrefEntry(w.id);
  });
}

/* ---------- Khởi động ---------- */
async function start() {
  loadReview();
  bindEvents();
  els.meta.textContent = 'Đang tải dữ liệu…';
  try {
    await loadData();
  } catch (err) {
    els.meta.textContent = '';
    setView('detail');
    els.detail.innerHTML = `<div class="notice">
      <h1>Chưa tải được dữ liệu</h1>
      <p>Không đọc được <code>data/words.json</code>. Nếu bạn đang chạy thử trên máy, hãy chạy <code>npm run build</code> rồi mở thư mục <code>dist/</code> qua một máy chủ tĩnh (ví dụ <code>npx serve dist</code>).</p>
    </div>`;
    console.error(err);
    return;
  }
  render();
}

start();
