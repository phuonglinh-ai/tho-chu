// Thợ Chữ · website tra cứu (JavaScript thuần, chỉ đọc JSON).
import { normalize, levenshtein, MUC_DO, LOAI, DANG, exactKey, collator, firstLetter, ALPHABET, loiDapParts, loiDapCopy, DANG_GD } from './shared.js';

const SITE = 'Thợ Chữ';
const SLOGAN = 'Gọt giũa từng con chữ';
const LS_NOI_DUNG = 'thochu.timNoiDung';
const LS_DUYET_BAT = 'thochu.duyet.bat';
const LS_DUYET_KQ = 'thochu.duyet.ketQua';

const $ = (sel) => document.querySelector(sel);
const els = {
  body: document.body,
  sections: $('#cac-muc'),
  intro: $('#loi-chao'),
  searchLabel: $('#nhan-tim'),
  searchHint: $('#goi-y-tim'),
  input: $('#o-tim'),
  clear: $('#nut-xoa'),
  contentToggle: $('#khung-noi-dung'),
  inContent: $('#tim-noi-dung'),
  contentHint: $('#goi-y-noi-dung'),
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

/* ---------- Các mục lớn của website (thêm mục mới: thêm một phần tử ở đây) ---------- */
const SEC = {
  dn: {
    key: 'dn',
    label: 'Đồng nghĩa',
    home: '#/',
    entryPrefix: '#/tu/',
    searchPrefix: '#/tim/',
    intro: 'Tra từ đồng nghĩa, gần nghĩa tiếng Việt theo sắc thái: nhẹ hơn, tương đương hay mạnh hơn, trang trọng hay khẩu ngữ.',
    searchLabel: 'Tìm từ hoặc cụm từ',
    placeholder: 'khó khăn, kho khan…',
    hint: 'Gõ có dấu hay không dấu đều được.',
    contentToggle: true,
    contentHint: '(từ nằm trong các nhóm đồng nghĩa)',
    contentWhere: 'trong các nhóm đồng nghĩa',
    insideLabel: 'Xuất hiện trong mục khác',
    filterLabel: 'Lọc theo lĩnh vực',
    facetName: 'lĩnh vực',
    tries: ['khó khăn', 'trở ngại', 'phức tạp'],
    items: [], fields: [], field: '',
  },
  ct: {
    key: 'ct',
    label: 'Chính tả & dễ nhầm',
    home: '#/ct',
    entryPrefix: '#/ct/',
    searchPrefix: '#/ct/tim/',
    intro: 'Từ hay viết sai chính tả, từ Hán Việt dễ viết nhầm, những cặp từ dễ dùng lẫn và những từ hay bị hiểu sai nghĩa: cách viết, cách hiểu đúng, vì sao, mẹo nhớ.',
    searchLabel: 'Tìm từ, kể cả cách viết sai',
    placeholder: 'khơi dạy, bàng quang…',
    hint: 'Gõ cả cách viết sai cũng tìm được; có dấu hay không dấu đều được.',
    contentToggle: false,
    filterLabel: 'Lọc theo loại lỗi',
    facetName: 'loại',
    tries: ['khơi dạy', 'bàng quang', 'vị tha'],
    items: [], fields: [], field: '',
  },
  ltt: {
    key: 'ltt',
    label: 'Lời Tử tế',
    home: '#/ltt',
    entryPrefix: '#/ltt/',
    searchPrefix: '#/ltt/tim/',
    topicPrefix: '#/ltt/chu-de/',
    intro: 'Những tình huống khó nói hằng ngày, mỗi tình huống một lời hồi đáp tử tế để tham khảo, xếp theo chủ đề.',
    searchLabel: 'Tìm tình huống',
    placeholder: 'từ chối, xin lỗi, sếp…',
    hint: 'Gõ có dấu hay không dấu đều được.',
    contentToggle: true,
    contentHint: '(trong lời đáp, cảm xúc và tên chủ đề)',
    contentWhere: 'trong lời đáp, cảm xúc và tên chủ đề',
    insideLabel: 'Khớp trong lời đáp, cảm xúc hoặc chủ đề',
    filterLabel: 'Lọc theo bối cảnh',
    facetName: 'bối cảnh',
    tries: ['từ chối', 'xin lỗi', 'khen'],
    items: [], fields: [], field: '',
  },
  gd: {
    key: 'gd',
    label: 'Tiếng Việt giàu đẹp',
    home: '#/gd',
    entryPrefix: '#/gd/',
    searchPrefix: '#/gd/tim/',
    intro: 'Một từ, nhiều nghĩa: những từ tiếng Việt quen thuộc mà nghĩa trải rộng, kèm ví dụ, kết hợp cố định và thành ngữ.',
    searchLabel: 'Tìm từ hoặc một cách nói',
    placeholder: 'chịu, mua chịu, ăn ảnh…',
    hint: 'Gõ cả một cách nói (mua chịu, ăn ảnh) cũng tìm được; có dấu hay không dấu đều được.',
    contentToggle: true,
    contentHint: '(cả trong câu ví dụ và định nghĩa)',
    contentWhere: 'trong câu ví dụ và định nghĩa',
    insideLabel: 'Có trong ví dụ, kết hợp, thành ngữ',
    filterLabel: 'Lọc theo từ loại',
    facetName: 'từ loại',
    tries: ['chịu', 'mua chịu', 'ăn ảnh'],
    items: [], fields: [], field: '',
  },
};
const SEC_ORDER = ['dn', 'ct', 'ltt', 'gd'];

const state = {
  sec: 'dn',          // mục lớn đang xem
  byId: new Map(),    // id → mục (cả hai phần; id duy nhất trên toàn bộ dữ liệu)
  mainKey: new Map(), // khóa chuẩn hóa của mục đồng nghĩa → id
  index: [],          // chỉ mục tìm kiếm của phần đồng nghĩa
  ctByDn: new Map(),  // id mục đồng nghĩa → các mục chính tả liên quan
  wrong: new Map(),   // khóa giữ dấu của cách viết sai → [{ w, s }]
  rightExact: new Set(), // khóa giữ dấu của mọi cách viết đúng
  topics: [],         // chủ đề Lời Tử tế, theo thứ tự hiển thị
  topicById: new Map(),
  openTopics: new Set(), // chủ đề đang mở trong danh mục Lời Tử tế
  gdByKey: new Map(), // khóa chuẩn hóa của từ → mục Tiếng Việt giàu đẹp
  query: '',          // chuỗi đang tìm
  rendered: null,     // hash đã hiển thị gần nhất
  cameFromList: false,
  listScroll: 0,
};
const cur = () => SEC[state.sec];
const allItems = () => SEC_ORDER.flatMap((k) => SEC[k].items);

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
function reviewCounts(items) {
  const n = { chua: 0, on: 0, sua: 0, duyet: 0 };
  for (const w of items) n[reviewStatus(w)]++;
  return { ...n, total: items.length, seen: items.length - n.chua };
}
const matchesReview = (w) => !review.on || !review.filter || reviewStatus(w) === review.filter;
const rvBadge = (st) => `<span class="rv rv-${st}">${RV_LABEL[st]}</span>`;

/** Mục chưa xem kế tiếp sau mục đang xem (vòng lại từ đầu), trong cùng danh sách. */
function nextUnseen(w, items = SEC[w ? w._sec : state.sec].items) {
  const n = items.length;
  const start = w && items.includes(w) ? items.indexOf(w) + 1 : 0;
  for (let k = 0; k < n; k++) {
    const x = items[(start + k) % n];
    if (x !== w && reviewStatus(x) === 'chua') return x;
  }
  return null;
}

/** Đoạn văn bản xuất kết quả, để dán cho Claude hoặc dùng với `npm run duyet`. */
function exportText() {
  const ok = [];
  const fix = [];
  for (const w of allItems()) {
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
  const all = reviewCounts(allItems());
  els.reviewLink.querySelector('span').textContent = `${all.seen}/${all.total}`;
  els.reviewLink.setAttribute('aria-label', `Chế độ duyệt: đã xem ${all.seen} trên ${all.total} mục. Mở màn xuất kết quả`);
  const c = reviewCounts(cur().items);
  const pct = c.total ? Math.round((c.seen / c.total) * 100) : 0;
  const chip = (f, label, n) =>
    `<button type="button" class="chip" data-review-filter="${f}" aria-pressed="${review.filter === f}">${label}${n === undefined ? '' : `<span class="count">${n}</span>`}</button>`;
  els.reviewPanel.innerHTML = `
    <div class="review-panel-head">
      <h2 class="eyebrow">Chế độ duyệt · ${esc(cur().label)}</h2>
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
    body = `<div class="review-actions" role="group" aria-label="Kết quả duyệt mục “${esc(w._title)}”">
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
      ${next ? `<a href="${hrefItem(next)}">Mục chưa xem tiếp theo: <i>${esc(next._title)}</i> ${icon('next')}</a>` : '<span>Đã xem hết các mục.</span>'}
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
  const items = allItems();
  const c = reviewCounts(items);
  const text = exportText();
  const first = nextUnseen(null, cur().items) || nextUnseen(null, items);
  const fixes = items.filter((w) => reviewStatus(w) === 'sua');
  const stale = Object.keys(review.results).filter((id) => !state.byId.has(id)).length;
  const perSec = SEC_ORDER.map((k) => {
    const s = reviewCounts(SEC[k].items);
    return `<li><a href="${SEC[k].home}">${esc(SEC[k].label)}</a>: đã xem ${s.seen}/${s.total}${s.sua ? `, ${s.sua} cần sửa` : ''}</li>`;
  }).join('');
  els.detail.innerHTML = `<article class="entry review-hub">
    <a class="back-link only-narrow" href="${cur().home}" data-back>${icon('back')} Danh mục</a>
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
      <ul class="notes review-per-sec">${perSec}</ul>
      ${first ? `<p><a class="btn-solid" href="${hrefItem(first)}">Mở mục chưa xem: <i>${esc(first._title)}</i></a></p>` : '<p>Đã xem hết các mục.</p>'}
    </section>

    ${fixes.length ? `<section class="block">
      <h2 class="eyebrow">Các mục cần sửa</h2>
      <ul class="notes review-fixes">${fixes.map((w) => `<li><a href="${hrefItem(w)}">${esc(w._title)}</a>: ${esc(review.results[w.id].ghi_chu || '')}</li>`).join('')}</ul>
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
const hrefItem = (w) => SEC[w._sec].entryPrefix + encodeURIComponent(w.id);
const hrefSearchIn = (sec, q) => SEC[sec].searchPrefix + encodeURIComponent(q);
const hrefTopic = (t) => SEC.ltt.topicPrefix + encodeURIComponent(t.id);
const pad2 = (n) => String(n).padStart(2, '0');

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

/** Từ thay thế: nếu cũng là một mục đồng nghĩa thì thành liên kết. */
function wordHtml(tu, currentId) {
  const id = state.mainKey.get(normalize(tu));
  if (id && id !== currentId) return `<a href="${hrefItem(state.byId.get(id))}">${esc(tu)}</a>`;
  return esc(tu);
}

/* ---------- Tải dữ liệu ---------- */
const getJson = (url) => fetch(url).then((r) => { if (!r.ok) throw new Error(`${url}: ${r.status}`); return r.json(); });

function addFacets(s, items) {
  const counts = new Map();
  for (const w of items) for (const f of w._facets) counts.set(f, (counts.get(f) || 0) + 1);
  s.fields = [...counts].sort((a, b) => b[1] - a[1] || collator.compare(a[0], b[0]));
}

async function loadData() {
  const [words, index, ct, ltt, gd] = await Promise.all([
    getJson('data/words.json'),
    getJson('data/search-index.json'),
    // Bản build cũ chưa có phần chính tả thì coi như rỗng
    getJson('data/chinh-ta.json').catch(() => []),
    getJson('data/loi-tu-te.json').catch(() => ({ chu_de: [], tinh_huong: [] })),
    getJson('data/giau-dep.json').catch(() => []),
  ]);
  state.index = index;

  words.forEach((w, i) => {
    Object.assign(w, { _sec: 'dn', _i: i, _title: w.tu, _k: normalize(w.tu), _facets: w.linh_vuc || [] });
    state.byId.set(w.id, w);
    state.rightExact.add(exactKey(w.tu));
    if (!state.mainKey.has(w._k)) state.mainKey.set(w._k, w.id);
  });
  SEC.dn.items = words;
  addFacets(SEC.dn, words);

  ct.forEach((w, i) => {
    Object.assign(w, {
      _sec: 'ct', _i: i, _title: w.tieu_de, _k: normalize(w.tieu_de),
      _keys: [...new Set([w.tieu_de, ...w.dung.map((d) => d.tu)].map(normalize))],
      _sai: (w.sai || []).map((s) => ({ s, k: normalize(s.tu) })),
      _facets: [...new Set([DANG[w.dang], ...(w.nhan || [])])],
    });
    state.byId.set(w.id, w);
    for (const d of w.dung) state.rightExact.add(exactKey(d.tu));
    for (const s of w.sai || []) {
      const k = exactKey(s.tu);
      if (!state.wrong.has(k)) state.wrong.set(k, []);
      state.wrong.get(k).push({ w, s });
    }
  });
  SEC.ct.items = ct;
  addFacets(SEC.ct, ct);

  // Lời Tử tế: chủ đề theo thứ tự trong file, tình huống đã xếp sẵn theo chủ đề khi build
  state.topics = ltt.chu_de.map((t, i) => ({ ...t, _n: i + 1, _k: normalize(t.ten), items: [] }));
  for (const t of state.topics) state.topicById.set(t.id, t);
  const lttItems = ltt.tinh_huong.filter((w) => state.topicById.has(w.chu_de));
  lttItems.forEach((w, i) => {
    const topic = state.topicById.get(w.chu_de);
    const num = /^ltt-(\d+)$/.exec(w.id);
    Object.assign(w, {
      _sec: 'ltt', _i: i, _title: w.tinh_huong, _k: normalize(w.tinh_huong),
      _topic: topic, _num: num ? Number(num[1]) : i + 1,
      _facets: w.boi_canh || [],
      _kCamXuc: alignedKey(w.cam_xuc || w.nguy_co?.ghi_chu || ''),
      _kLoiDap: alignedKey(w.loi_dap),
    });
    topic.items.push(w);
    state.byId.set(w.id, w);
  });
  SEC.ltt.items = lttItems;
  addFacets(SEC.ltt, lttItems);

  // Tiếng Việt giàu đẹp: gom mọi ví dụ, kết hợp, thành ngữ để tìm
  gd.forEach((w, i) => {
    const content = [];
    // ngan: cụm ngắn (luôn tìm); dai: câu, định nghĩa (chỉ khi bật "Tìm cả trong nội dung")
    const add = (text, n, kind, ngan) => content.push({ text, n, kind, ngan, k: alignedKey(text) });
    w.nghia.forEach((n, j) => {
      for (const x of n.vi_du || []) add(x, j + 1, 'vi_du', true);
      for (const c of n.nghia_con || []) for (const x of c.vi_du || []) add(x, j + 1, 'vi_du', true);
      add(n.dinh_nghia, j + 1, 'dinh_nghia', false);
      for (const c of n.nghia_con || []) add(c.dinh_nghia, j + 1, 'dinh_nghia', false);
      for (const x of n.cau || []) add(x, j + 1, 'cau', false);
      for (const c of n.nghia_con || []) for (const x of c.cau || []) add(x, j + 1, 'cau', false);
    });
    for (const x of w.ket_hop || []) add(x.cum, x.nghia || null, 'ket_hop', true);
    for (const x of w.thanh_ngu || []) add(x.cau, x.nghia || null, 'thanh_ngu', true);
    Object.assign(w, {
      _sec: 'gd', _i: i, _title: w.tu, _k: normalize(w.tu), _content: content,
      _facets: w.tu_loai ? [w.tu_loai] : [],
    });
    state.byId.set(w.id, w);
    if (!state.gdByKey.has(w._k)) state.gdByKey.set(w._k, w);
  });
  SEC.gd.items = gd;
  addFacets(SEC.gd, gd);

  // Liên kết chéo: mục đồng nghĩa → mục chính tả (theo lien_quan, hoặc cùng một cách viết đúng)
  for (const w of ct) {
    const targets = new Set((w.lien_quan || []).filter((id) => state.byId.get(id)?._sec === 'dn'));
    for (const d of w.dung) {
      const id = state.mainKey.get(normalize(d.tu));
      if (id && exactKey(state.byId.get(id).tu) === exactKey(d.tu)) targets.add(id);
    }
    for (const id of targets) {
      if (!state.ctByDn.has(id)) state.ctByDn.set(id, []);
      state.ctByDn.get(id).push(w);
    }
  }
}

/* ---------- Tìm kiếm ---------- */
const tierOf = (k, q) => (k === q ? 0 : k.startsWith(q) ? 1 : k.includes(q) ? 2 : -1);

/**
 * Phần đồng nghĩa. Thứ tự: 0 khớp đúng mục chính, 1 mục chính bắt đầu bằng chuỗi tìm,
 * 2 mục chính chứa chuỗi tìm, 3 từ cần tìm "xuất hiện trong" một mục.
 */
function searchDn(raw, { inContent }) {
  const q = normalize(raw);
  if (!q) return [];
  const found = new Map();
  for (const w of SEC.dn.items) {
    const tier = tierOf(w._k, q);
    if (tier >= 0) found.set(w.id, { w, tier, sub: 0 });
  }
  if (inContent) {
    for (const it of state.index) {
      if (it.t !== 'trong' || found.has(it.id) && found.get(it.id).tier < 3) continue;
      const sub = tierOf(it.k, q);
      if (sub < 0) continue;
      const prev = found.get(it.id);
      if (!prev || sub < prev.sub) {
        const w = state.byId.get(it.id);
        if (w) found.set(it.id, {
          w, tier: 3, sub,
          note: `“<b>${esc(it.tu)}</b>” xuất hiện trong nhóm “${esc(it.nhom)}”`,
        });
      }
    }
  }
  return [...found.values()].sort((a, b) => a.tier - b.tier || a.sub - b.sub || collator.compare(a.w.tu, b.w.tu));
}

/** Phần chính tả: so với tiêu đề, các cách viết đúng và cả các cách viết sai. */
function searchCt(raw) {
  const q = normalize(raw);
  if (!q) return [];
  const qx = exactKey(raw);
  const out = [];
  for (const w of SEC.ct.items) {
    let best = { tier: 9 };
    for (const k of w._keys) {
      const t = tierOf(k, q);
      if (t >= 0 && t < best.tier) best = { tier: t };
    }
    for (const { s, k } of w._sai) {
      let t = tierOf(k, q);
      if (exactKey(s.tu) === qx) t = 0; // gõ đúng cách viết sai: đưa lên đầu
      if (t >= 0 && (t < best.tier || (t === best.tier && exactKey(s.tu) === qx))) {
        best = { tier: t, note: `“<b>${esc(s.tu)}</b>” là cách viết sai hay gặp` };
      }
    }
    if (best.tier < 9) out.push({ w, tier: best.tier, sub: 0, note: best.note });
  }
  return out.sort((a, b) => a.tier - b.tier || collator.compare(a.w._title, b.w._title));
}

/**
 * Khóa bỏ dấu giữ nguyên độ dài (mỗi ký tự gốc thành đúng một ký tự), để tìm vị trí khớp trong câu dài
 * và cắt đoạn trích đúng chỗ trong chuỗi gốc.
 */
function alignedKey(text) {
  return [...String(text).normalize('NFC')].map((c) => {
    const n = c.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd');
    return /\s/.test(c) ? ' ' : n.length === 1 ? n : c.toLowerCase();
  }).join('');
}

/** Đoạn trích quanh chỗ khớp, chữ khớp in đậm. */
function snippet(text, key, q, at = key.indexOf(q)) {
  const chars = [...String(text).normalize('NFC')];
  if (at < 0) return esc(text);
  const from = Math.max(0, at - 28);
  const to = Math.min(chars.length, at + q.length + 36);
  return `${from > 0 ? '…' : ''}${esc(chars.slice(from, at).join(''))}<b>${esc(chars.slice(at, at + q.length).join(''))}</b>${esc(chars.slice(at + q.length, to).join(''))}${to < chars.length ? '…' : ''}`;
}

/**
 * Phần Lời Tử tế. Thứ tự: 0–2 khớp tình huống (đúng, bắt đầu bằng, chứa),
 * 3 khớp trong nội dung (tên chủ đề, cảm xúc, lời đáp). Cùng bậc thì giữ thứ tự chủ đề.
 */
function searchLtt(raw, { inContent }) {
  const q = normalize(raw);
  if (!q) return [];
  const out = [];
  for (const w of SEC.ltt.items) {
    const tier = tierOf(w._k, q);
    if (tier >= 0) { out.push({ w, tier, sub: 0, note: `Chủ đề “${esc(w._topic.ten)}”` }); continue; }
    if (!inContent) continue;
    if (w._topic._k.includes(q)) out.push({ w, tier: 3, sub: 0, note: `Thuộc chủ đề “<b>${esc(w._topic.ten)}</b>”` });
    else if (w._kCamXuc.includes(q)) out.push({ w, tier: 3, sub: 1, note: `${w.cam_xuc ? 'Cảm xúc' : 'Nguy cơ'}: ${snippet(w.cam_xuc || w.nguy_co.ghi_chu, w._kCamXuc, q)}` });
    else if (w._kLoiDap.includes(q)) out.push({ w, tier: 3, sub: 2, note: `Lời đáp: ${snippet(w.loi_dap, w._kLoiDap, q)}` });
  }
  return out.sort((a, b) => a.tier - b.tier || a.sub - b.sub || a.w._i - b.w._i);
}

/** Vị trí khớp trọn chữ (không khớp giữa chừng một tiếng, ví dụ "an anh" không khớp "giận anh"); -1 nếu không có. */
function wordIndexOf(key, q) {
  for (let at = key.indexOf(q); at >= 0; at = key.indexOf(q, at + 1)) {
    const before = at === 0 || !/\p{L}|\d/u.test(key[at - 1]);
    const end = at + q.length;
    const after = end === key.length || !/\p{L}|\d/u.test(key[end]);
    if (before && after) return at;
  }
  return -1;
}

const GD_KIND = { vi_du: 'Ví dụ', ket_hop: 'Kết hợp', thanh_ngu: 'Thành ngữ', cau: 'Câu', dinh_nghia: 'Định nghĩa' };
const GD_KIND_ORDER = ['vi_du', 'ket_hop', 'thanh_ngu', 'dinh_nghia', 'cau'];

/**
 * Phần Tiếng Việt giàu đẹp. Thứ tự: 0–2 khớp từ gốc (đúng, bắt đầu bằng, chứa),
 * 3 khớp trong ví dụ, kết hợp, thành ngữ (luôn tìm) hoặc câu, định nghĩa (khi bật tìm trong nội dung).
 */
function searchGd(raw, { inContent }) {
  const q = normalize(raw);
  if (!q) return [];
  const out = [];
  for (const w of SEC.gd.items) {
    const tier = tierOf(w._k, q);
    if (tier >= 0) { out.push({ w, tier, sub: 0, note: `${w.nghia.length} nghĩa` }); continue; }
    let best = null;
    for (const c of w._content) {
      if (!c.ngan && !inContent) continue;
      const at = wordIndexOf(c.k, q);
      if (at < 0) continue;
      // cụm khớp trọn vẹn được ưu tiên, rồi theo loại nội dung
      const exact = c.ngan && c.k.trim() === q ? 0 : 1;
      const sub = exact * 10 + GD_KIND_ORDER.indexOf(c.kind);
      if (!best || sub < best.sub) best = { c, sub, at };
    }
    if (best) {
      const { c } = best;
      out.push({ w, tier: 3, sub: best.sub, note: `${GD_KIND[c.kind]}${c.n ? ` · nghĩa ${c.n}` : ''}: ${snippet(c.text, c.k, q, best.at)}` });
    }
  }
  return out.sort((a, b) => a.tier - b.tier || a.sub - b.sub || collator.compare(a.w.tu, b.w.tu));
}

const searchIn = (sec, raw, opts = {}) => (sec === 'ct' ? searchCt(raw) : sec === 'ltt' ? searchLtt(raw, opts) : sec === 'gd' ? searchGd(raw, opts) : searchDn(raw, opts));

/** Gõ đúng một cách viết sai (có dấu) mà không trùng cách viết đúng nào: trả về các mục cần nhắc. */
function wrongHits(raw) {
  const qx = exactKey(raw);
  if (!qx || state.rightExact.has(qx)) return [];
  return state.wrong.get(qx) || [];
}

function wrongNoteHtml(raw) {
  const hits = wrongHits(raw);
  if (!hits.length) return '';
  return hits.map(({ w, s }) => `<div class="wrong-note" role="note">
      <p><span class="mark mark-bad">${icon('close')} Sai</span> “<s>${esc(s.tu)}</s>” hay bị viết nhầm cho <strong>“${esc(w.dung[0].tu)}”</strong>.</p>
      ${s.ghi_chu ? `<p class="hint">${esc(s.ghi_chu)}</p>` : ''}
      <p><a href="${hrefItem(w)}">Xem cách viết đúng và vì sao ${icon('next')}</a></p>
    </div>`).join('');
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
  if (state.sec === 'ltt') {
    for (const w of SEC.ltt.items) consider(w._k, w.id);
  } else if (state.sec === 'gd') {
    for (const w of SEC.gd.items) {
      consider(w._k, w.id);
      for (const c of w._content) if (c.ngan) consider(normalize(c.text), w.id);
    }
  } else if (state.sec === 'ct') {
    for (const w of SEC.ct.items) {
      for (const k of w._keys) consider(k, w.id);
      for (const { k } of w._sai) consider(k, w.id);
    }
  } else {
    for (const w of SEC.dn.items) consider(w._k, w.id);
    for (const it of state.index) if (it.t === 'trong') consider(it.k, it.id);
  }
  return [...best].sort((a, b) => a[1] - b[1]).slice(0, 5).map(([id]) => state.byId.get(id)).filter(Boolean);
}

const matchesField = (w) => !cur().field || w._facets.includes(cur().field);

/* ---------- Thanh chọn mục lớn ---------- */
function renderSections() {
  els.sections.innerHTML = SEC_ORDER.map((k) =>
    `<a href="${SEC[k].home}" data-sec="${k}">${esc(SEC[k].label)}</a>`).join('');
}

function applySection() {
  const s = cur();
  els.body.dataset.sec = s.key;
  for (const a of els.sections.querySelectorAll('a')) {
    if (a.dataset.sec === s.key) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  }
  // Màn hẹp: dải thẻ cuộn ngang được; đưa thẻ đang chọn vào tầm nhìn
  const on = els.sections.querySelector('[aria-current]');
  const box = els.sections;
  if (on && box.scrollWidth > box.clientWidth) {
    const left = on.offsetLeft - box.offsetLeft;
    if (left < box.scrollLeft) box.scrollLeft = left;
    else if (left + on.offsetWidth > box.scrollLeft + box.clientWidth) box.scrollLeft = left + on.offsetWidth - box.clientWidth;
  }
  els.intro.textContent = s.intro;
  els.searchLabel.textContent = s.searchLabel;
  els.input.placeholder = s.placeholder;
  els.searchHint.textContent = s.hint;
  els.contentToggle.hidden = !s.contentToggle;
  if (s.contentHint) els.contentHint.textContent = s.contentHint;
  els.filters.setAttribute('aria-label', s.filterLabel);
}

/* ---------- Danh mục / kết quả ---------- */
function renderFilters(pool) {
  const s = cur();
  const counts = new Map();
  for (const w of pool) for (const f of w._facets) counts.set(f, (counts.get(f) || 0) + 1);
  const chips = [`<button type="button" class="chip" data-field="" aria-pressed="${!s.field}">Tất cả<span class="count">${pool.length}</span></button>`];
  for (const [f] of s.fields) {
    const n = counts.get(f) || 0;
    if (!n && s.field !== f) continue;
    chips.push(`<button type="button" class="chip" data-field="${esc(f)}" aria-pressed="${s.field === f}">${esc(f)}<span class="count">${n}</span></button>`);
  }
  els.filters.innerHTML = chips.join('');
}

function renderAlphabet(pool) {
  const have = new Set(pool.map((w) => firstLetter(w._title)));
  els.alphabet.innerHTML = ALPHABET.map((L) =>
    `<button type="button" data-letter="${L}" ${have.has(L) ? '' : 'disabled'} aria-label="Chữ ${L}">${L}</button>`
  ).join('');
}

function entryLink(w, extra = '', currentId) {
  const posText = w._sec === 'ct' ? DANG[w.dang] : w._sec === 'ltt' ? '' : w._sec === 'gd' ? `${w.nghia.length} nghĩa` : w.tu_loai;
  const pos = posText ? `<span class="pos">${esc(posText)}</span>` : '';
  const cur = w.id === currentId ? ' aria-current="page"' : '';
  const badge = review.on ? rvBadge(reviewStatus(w)) : '';
  const num = w._sec === 'ltt' ? `<span class="num" aria-hidden="true">${pad2(w._num)}</span>` : '';
  return `<li><a class="entry-link${num ? ' entry-link-num' : ''}" href="${hrefItem(w)}"${cur}>${badge}${num}<span class="w">${esc(w._title)}</span>${pos}${extra}</a></li>`;
}
const noteSpan = (html) => (html ? `<span class="note">${html}</span>` : '');

/** Nhóm nhỏ "Trong mục khác": kết quả của chuỗi tìm ở các mục lớn còn lại. */
function crossHtml(q, currentId) {
  return SEC_ORDER.filter((k) => k !== state.sec).map((k) => {
    const hits = searchIn(k, q, { inContent: false }).filter((r) => r.tier < 3).slice(0, 5);
    if (!hits.length) return '';
    return `<h2 class="eyebrow tier-head">Trong mục “${esc(SEC[k].label)}”</h2><ol class="cross">${hits.map((r) =>
      entryLink(r.w, noteSpan(r.note), currentId)).join('')}</ol>`;
  }).join('');
}

function renderList(currentId) {
  const s = cur();
  const q = state.query.trim();
  els.alphabet.hidden = !!q;
  els.intro.hidden = !!q;
  renderReviewPanel();

  if (!s.items.length) {
    els.meta.textContent = 'Chưa có mục nào.';
    els.filters.innerHTML = '';
    els.alphabet.innerHTML = '';
    els.list.innerHTML = q ? wrongNoteHtml(q) + crossHtml(q, currentId) : '';
    return;
  }

  if (!q) {
    // Danh mục đầy đủ, nhóm theo chữ cái
    const base = s.items.filter(matchesReview);
    renderFilters(base);
    const pool = base.filter(matchesField);
    if (s.key === 'ltt') { renderTopicList(base, pool, currentId); return; }
    renderAlphabet(pool);
    const rvNote = review.on && review.filter ? ` · đang lọc “${RV_LABEL[review.filter]}”` : '';
    els.meta.textContent = (s.field
      ? `${pool.length} mục thuộc ${s.facetName} “${s.field}”`
      : `${pool.length} mục, xếp theo bảng chữ cái`) + rvNote;
    if (!pool.length && review.on && review.filter) {
      els.list.innerHTML = `<div class="empty"><p>Không còn mục nào “${RV_LABEL[review.filter]}”${s.field ? ` trong ${s.facetName} “${esc(s.field)}”` : ''}.</p>
        <p><button type="button" class="link-btn" data-review-filter="">Xem tất cả</button></p></div>`;
      return;
    }
    const groups = new Map();
    for (const w of pool) {
      const L = firstLetter(w._title);
      if (!groups.has(L)) groups.set(L, []);
      groups.get(L).push(w);
    }
    els.list.innerHTML = [...groups].map(([L, ws]) =>
      `<h2 class="letter-head" id="chu-${encodeURIComponent(L)}">${esc(L)}</h2><ol>${ws.map((w) => entryLink(w, '', currentId)).join('')}</ol>`
    ).join('');
    return;
  }

  // Kết quả tìm kiếm
  const wrong = wrongNoteHtml(q);
  const cross = crossHtml(q, currentId);
  const all = searchIn(s.key, q, { inContent: els.inContent.checked }).filter((r) => matchesReview(r.w));
  renderFilters(all.map((r) => r.w));
  const results = all.filter((r) => matchesField(r.w));

  if (!results.length) {
    const hidden = all.length;
    // Đã có lời nhắc cách viết đúng thì không cần gợi ý gần giống
    const sug = wrong ? [] : suggestions(q).filter(matchesField);
    els.meta.textContent = 'Không tìm thấy kết quả.';
    els.list.innerHTML = `${wrong}<div class="empty">
      <p>Chưa có mục nào khớp với “<strong>${esc(q)}</strong>”${s.field ? ` trong ${s.facetName} “${esc(s.field)}”` : ''}.</p>
      ${hidden ? `<p>Có ${hidden} kết quả ở ${s.facetName} khác. <button type="button" class="link-btn" data-field="">Bỏ lọc</button></p>` : ''}
      ${s.contentToggle && !els.inContent.checked ? `<p>Thử bật <button type="button" class="link-btn" data-enable-content>Tìm cả trong nội dung</button> để tìm ${esc(s.contentWhere)}.</p>` : ''}
      ${sug.length ? `<p>Có thể bạn muốn tìm:</p><ul>${sug.map((w) => `<li><a href="${hrefItem(w)}">${esc(w._title)}</a></li>`).join('')}</ul>` : (cross || wrong ? '' : '<p>Thử gõ ngắn hơn, hoặc kiểm tra lại chính tả.</p>')}
    </div>${cross}`;
    return;
  }

  els.meta.textContent = `${results.length} kết quả cho “${q}”`;
  const main = results.filter((r) => r.tier < 3);
  const inside = results.filter((r) => r.tier === 3);
  let html = wrong;
  if (main.length) html += `<ol>${main.map((r) => entryLink(r.w, noteSpan(r.note), currentId)).join('')}</ol>`;
  if (inside.length) {
    html += `<h2 class="eyebrow tier-head">${esc(s.insideLabel || 'Xuất hiện trong mục khác')}</h2><ol>${inside.map((r) =>
      entryLink(r.w, noteSpan(r.note), currentId)).join('')}</ol>`;
  }
  els.list.innerHTML = html + cross;
}

/* ---------- Danh mục Lời Tử tế: nhóm theo chủ đề, gập/mở được ---------- */
function renderTopicList(base, pool, currentId) {
  const s = cur();
  const filtering = !!s.field || (review.on && !!review.filter);
  const groups = state.topics.map((t) => ({ t, ws: pool.filter((w) => w._topic === t) })).filter((g) => g.ws.length);
  const rvNote = review.on && review.filter ? ` · đang lọc “${RV_LABEL[review.filter]}”` : '';
  els.meta.textContent = (s.field
    ? `${pool.length} tình huống có bối cảnh “${s.field}”, trong ${groups.length} chủ đề`
    : `${pool.length} tình huống trong ${groups.length} chủ đề`) + rvNote;

  // Thanh nhảy tới chủ đề (thay cho bảng chữ cái)
  els.alphabet.innerHTML = groups.length ? `<label class="topic-jump">
      <span class="eyebrow">Chuyển tới chủ đề</span>
      <select data-topic-jump>
        <option value="">Chọn chủ đề…</option>
        ${groups.map(({ t, ws }) => `<option value="${esc(t.id)}">${t._n}. ${esc(t.ten)} (${ws.length})</option>`).join('')}
      </select>
    </label>
    <span class="topic-all">
      <button type="button" class="link-btn" data-topics-all="open">Mở hết</button>
      <button type="button" class="link-btn" data-topics-all="close">Thu gọn hết</button>
    </span>` : '';

  if (!pool.length) {
    els.list.innerHTML = `<div class="empty"><p>Không còn tình huống nào${review.on && review.filter ? ` “${RV_LABEL[review.filter]}”` : ''}${s.field ? ` có bối cảnh “${esc(s.field)}”` : ''}.</p>
      <p><button type="button" class="link-btn" data-field="">Xem tất cả</button></p></div>`;
    return;
  }
  els.list.innerHTML = groups.map(({ t, ws }) => {
    const open = filtering || state.openTopics.has(t.id);
    return `<details class="topic" id="cd-${esc(t.id)}" data-topic="${esc(t.id)}"${open ? ' open' : ''}>
      <summary><span class="topic-num">${pad2(t._n)}</span><span class="topic-name">${esc(t.ten)}</span><span class="topic-count" aria-label="${ws.length} tình huống">${ws.length}</span></summary>
      <ol>${ws.map((w) => entryLink(w, '', currentId)).join('')}</ol>
      <p class="topic-more"><a href="${hrefTopic(t)}">Xem cả chủ đề ${icon('next')}</a></p>
    </details>`;
  }).join('');
}

/** Mở một chủ đề trong danh mục và cuộn tới đó. */
function jumpToTopic(id) {
  state.openTopics.add(id);
  const go = () => {
    const d = document.getElementById(`cd-${id}`);
    if (!d) return;
    d.open = true;
    d.scrollIntoView({ block: 'start', behavior: 'smooth' });
    d.querySelector('summary')?.focus({ preventScroll: true });
  };
  if (els.body.classList.contains('view-detail') && !isWide()) { location.hash = SEC.ltt.home; requestAnimationFrame(go); }
  else go();
}

/* ---------- Màn chào ---------- */
function renderWelcome() {
  const s = cur();
  const total = s.items.length;
  const approved = s.items.filter((w) => w.da_duyet).length;
  const samples = s.tries.filter((t) => searchIn(s.key, t, { inContent: true }).length);
  const intro = s.key === 'gd'
    ? 'Một từ quen thuộc có thể mang nhiều nghĩa: “chịu” là gánh lấy, là chống đỡ được, là mua nợ, là phục, là bó tay, là bằng lòng. Mỗi mục xếp các nghĩa từ gốc tới chuyển, kèm ví dụ, kết hợp cố định và thành ngữ.'
    : s.key === 'ltt'
    ? 'Những tình huống khó nói hằng ngày: bị chê, phải từ chối, lỡ nói sai, cần an ủi. Mỗi tình huống có cảm xúc dễ nổi lên, mức độ xoa dịu và một lời hồi đáp tử tế để tham khảo, xếp theo chủ đề.'
    : s.key === 'ct'
    ? 'Những từ hay viết sai chính tả, từ Hán Việt dễ viết nhầm, các cặp từ dễ dùng lẫn và những từ hay bị hiểu sai vì đoán nghĩa từng tiếng (vị tha không phải “tha thứ”). Mỗi mục cho biết cách viết, cách hiểu đúng, vì sao, và một mẹo nhỏ để nhớ.'
    : 'Tra từ đồng nghĩa, gần nghĩa tiếng Việt theo sắc thái: nhẹ hơn, tương đương hay mạnh hơn, trang trọng hay khẩu ngữ. Mỗi từ kèm cách dùng, gợi ý chọn từ theo mục đích và những điều cần lưu ý.';
  els.detail.innerHTML = `<section class="welcome only-wide" aria-labelledby="chao">
    <h1 class="welcome-name" id="chao">${SITE}</h1>
    <p class="welcome-slogan">${SLOGAN}</p>
    <hr class="welcome-rule">
    ${s.key === 'dn' ? '' : `<p class="eyebrow welcome-sec">${esc(s.label)}</p>`}
    <p class="welcome-intro">${intro}</p>
    <p class="welcome-stats">${s.key === 'ltt' ? `${total} tình huống · ${state.topics.length} chủ đề` : `${total} mục · ${approved} mục đã duyệt`}</p>
    ${samples.length ? `<p class="welcome-try">Thử tra: ${samples.map((t) => `<a href="${hrefSearchIn(s.key, t)}">${esc(t)}</a>`).join(' · ')}</p>` : ''}
    ${s.key === 'ltt' && state.topics.length ? `<nav class="welcome-toc" aria-labelledby="muc-luc"><h2 class="eyebrow" id="muc-luc">Mục lục</h2><ol>${state.topics.map((t) =>
      `<li><a href="${hrefTopic(t)}"><span class="topic-num">${pad2(t._n)}</span>${esc(t.ten)}</a></li>`).join('')}</ol></nav>` : ''}
  </section>`;
}

/* ---------- Trang chi tiết: đồng nghĩa ---------- */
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
  const q = state.query.trim();
  return q ? hrefSearchIn(state.sec, q) : cur().home;
}

const relatedHtml = (w) => {
  const related = (w.lien_quan || []).map((id) => state.byId.get(id)).filter(Boolean);
  if (!related.length) return '';
  return `<section class="related"><h2 class="eyebrow">Mục liên quan</h2><ul>${related.map((r) =>
    `<li><a href="${hrefItem(r)}">${esc(r._title)}</a>${r._sec !== w._sec ? ` <span class="related-sec">${esc(SEC[r._sec].label)}</span>` : ''}</li>`).join('')}</ul></section>`;
};

function pagerHtml(w) {
  const items = SEC[w._sec].items;
  const prev = items[w._i - 1];
  const next = items[w._i + 1];
  return `<nav class="pager" aria-label="Mục trước và mục sau">
      ${prev ? `<a class="prev" href="${hrefItem(prev)}" rel="prev"><span class="eyebrow">${icon('prev')} Mục trước</span><span class="w">${esc(prev._title)}</span></a>` : ''}
      ${next ? `<a class="next" href="${hrefItem(next)}" rel="next"><span class="eyebrow">Mục sau ${icon('next')}</span><span class="w">${esc(next._title)}</span></a>` : ''}
    </nav>
    <p class="entry-foot">
      ${w.cap_nhat ? `<span>Cập nhật ${esc(w.cap_nhat.split('-').reverse().join('/'))}</span>` : ''}
      <button type="button" class="link-btn" data-share>${icon('link')} Sao chép liên kết</button>
    </p>`;
}

const pendingTag = (w) => (w.da_duyet ? '' : `<span class="tag tag-pending" title="Mục này do AI soạn, chủ repo chưa rà soát">Chưa duyệt</span>`);

function renderEntry(w) {
  const total = w.nghia.length;
  const tags = [
    w.tu_loai ? `<span class="tag">${esc(w.tu_loai)}</span>` : `<span class="tag">${LOAI[w.loai]}</span>`,
    ...(w.linh_vuc || []).map((lv) => `<span class="tag">${esc(lv)}</span>`),
    pendingTag(w),
    review.on ? rvJumpTag(w) : '',
  ].join('');
  const senseNav = total > 1
    ? `<div class="sense-nav" role="group" aria-label="Chuyển tới nghĩa">${w.nghia.map((n, i) =>
        `<button type="button" class="chip" data-sense="${i + 1}">Nghĩa ${i + 1}</button>`).join('')}</div>`
    : '';
  const ctItems = state.ctByDn.get(w.id) || [];

  els.detail.innerHTML = `<article class="entry">
    <a class="back-link only-narrow" href="${backHref()}" data-back>${icon('back')} Danh mục</a>
    <header class="entry-head">
      <p class="eyebrow">Từ đồng nghĩa · ${total > 1 ? `${total} nghĩa` : '1 nghĩa'}</p>
      <h1 class="entry-title" tabindex="-1">Từ đồng nghĩa với <em>“${esc(w.tu)}”</em> ${copyBtn(w.tu)}</h1>
      <div class="tags">${tags}</div>
      ${senseNav}
    </header>
    ${w.nghia.map((n, i) => renderSense(n, i, total, w.id)).join('')}
    ${ctItems.length ? `<section class="ct-links" aria-labelledby="de-nham-nhan">
      <h2 class="eyebrow" id="de-nham-nhan">Dễ nhầm, dễ viết sai</h2>
      <ul>${ctItems.map((c) => `<li><a href="${hrefItem(c)}">${esc(c._title)}</a><span class="gc">${esc(c.tom_tat)}</span></li>`).join('')}</ul>
    </section>` : ''}
    ${gdLinkHtml(w.tu)}
    ${relatedHtml(w)}
    ${review.on ? reviewBarHtml(w) : ''}
    ${pagerHtml(w)}
  </article>`;
}

/** Khối dẫn sang mục Tiếng Việt giàu đẹp cùng từ (nếu có). */
function gdLinkHtml(tu) {
  const g = state.gdByKey.get(normalize(tu));
  if (!g || exactKey(g.tu) !== exactKey(tu)) return '';
  return `<section class="ct-links" aria-labelledby="gd-link-nhan">
    <h2 class="eyebrow" id="gd-link-nhan">Tiếng Việt giàu đẹp</h2>
    <ul><li><a href="${hrefItem(g)}">Các nghĩa của “${esc(g.tu)}”</a><span class="gc">${g.nghia.length} nghĩa: ${g.nghia.map((n) => esc(n.ten.toLowerCase())).join(', ')}.</span></li></ul>
  </section>`;
}

/* ---------- Trang chi tiết: Tiếng Việt giàu đẹp ---------- */
const gdTags = (list) => (list?.length ? `<span class="gd-tags">${list.map((t) => `<span class="tag">${esc(t)}</span>`).join('')}</span>` : '');

function gdExamplesHtml(x, entryId) {
  let html = '';
  if (x.mau) html += `<p class="gd-mau"><span class="gd-label">Mẫu</span> ${esc(x.mau)}</p>`;
  if (x.vi_du?.length) html += `<ul class="gd-ex" aria-label="Ví dụ">${x.vi_du.map((v) => `<li>${esc(v)}</li>`).join('')}</ul>`;
  if (x.cau?.length) html += x.cau.map((c) => `<p class="example">${esc(c)}</p>`).join('');
  if (x.dong_nghia?.length) {
    html += `<p class="gd-syn"><span class="gd-label">Thay được bằng</span> <span class="pills">${x.dong_nghia.map((t) =>
      `<span class="pill">${wordHtml(t, entryId)}${copyBtn(t)}</span>`).join('')}</span></p>`;
  }
  return html;
}

function gdSenseHtml(n, i, w) {
  const num = i + 1;
  const tags = [n.tu_loai && n.tu_loai !== w.tu_loai ? n.tu_loai : null, ...(n.nhan || [])].filter(Boolean);
  return `<section class="sense gd-sense" id="nghia-${num}" aria-labelledby="nghia-${num}-nhan">
    <h2 class="eyebrow" id="nghia-${num}-nhan"><span class="gd-num">Nghĩa ${num}</span> · ${esc(n.ten)}</h2>
    ${gdTags(tags)}
    <p class="sense-def">${esc(n.dinh_nghia)}</p>
    ${gdExamplesHtml(n, w.id)}
    ${n.nghia_con?.length ? `<ol class="gd-sub">${n.nghia_con.map((c) => `<li>
      <p class="gd-sub-def">${esc(c.dinh_nghia)} ${gdTags(c.nhan)}</p>
      ${gdExamplesHtml(c, w.id)}
    </li>`).join('')}</ol>` : ''}
    ${n.phan_biet ? `<p class="gd-note"><span class="gd-label">Phân biệt</span> ${esc(n.phan_biet)}</p>` : ''}
  </section>`;
}

function gdPhrasesHtml(list, key, title, id) {
  if (!list?.length) return '';
  return `<section class="block gd-phrases-block" aria-labelledby="${id}">
    <h2 class="eyebrow" id="${id}">${title}</h2>
    <dl class="gd-phrases">${list.map((x) => `<div>
      <dt>${esc(x[key])}${copyBtn(x[key])}</dt>
      <dd>${esc(x.giai_thich)}${x.nghia ? ` <button type="button" class="link-btn gd-to" data-sense="${x.nghia}">nghĩa ${x.nghia}</button>` : ''}</dd>
    </div>`).join('')}</dl>
  </section>`;
}

function renderGd(w) {
  const total = w.nghia.length;
  const tags = [
    w.tu_loai ? `<span class="tag">${esc(w.tu_loai)}</span>` : '',
    `<span class="tag">${total} nghĩa</span>`,
    pendingTag(w),
    review.on ? rvJumpTag(w) : '',
  ].join('');
  const dnId = state.mainKey.get(w._k);
  const dn = dnId && exactKey(state.byId.get(dnId).tu) === exactKey(w.tu) ? state.byId.get(dnId) : null;

  els.detail.innerHTML = `<article class="entry entry-gd">
    <a class="back-link only-narrow" href="${backHref()}" data-back>${icon('back')} Danh mục</a>
    <header class="entry-head">
      <p class="eyebrow">Tiếng Việt giàu đẹp · ${esc(DANG_GD[w.dang])}</p>
      <h1 class="entry-title" tabindex="-1"><em>“${esc(w.tu)}”</em> ${copyBtn(w.tu)}</h1>
      <div class="tags">${tags}</div>
    </header>
    ${w.y_chung ? `<aside class="tip" aria-label="Nét nghĩa chung"><h2 class="eyebrow">Nét nghĩa chung</h2><p>${esc(w.y_chung)}</p></aside>` : ''}
    <nav class="gd-map" aria-labelledby="ban-do-nhan">
      <h2 class="eyebrow" id="ban-do-nhan">Các nghĩa</h2>
      <ol>${w.nghia.map((n, i) => `<li><button type="button" class="link-btn" data-sense="${i + 1}">${esc(n.ten)}</button></li>`).join('')}</ol>
    </nav>
    ${w.nghia.map((n, i) => gdSenseHtml(n, i, w)).join('')}
    ${gdPhrasesHtml(w.ket_hop, 'cum', 'Kết hợp cố định', 'ket-hop-nhan')}
    ${gdPhrasesHtml(w.thanh_ngu, 'cau', 'Thành ngữ, tục ngữ', 'thanh-ngu-nhan')}
    ${w.luu_y?.length ? `<section class="block"><h2 class="eyebrow">Lưu ý</h2><ul class="notes">${w.luu_y.map((l) => `<li>${esc(l)}</li>`).join('')}</ul></section>` : ''}
    ${dn ? `<section class="ct-links"><h2 class="eyebrow">Từ đồng nghĩa</h2><ul><li><a href="${hrefItem(dn)}">Từ đồng nghĩa với “${esc(dn.tu)}”</a></li></ul></section>` : ''}
    ${w.doi_chieu?.length ? `<p class="hint gd-doi-chieu">Đã đối chiếu: ${w.doi_chieu.map(esc).join('; ')}.</p>` : ''}
    ${relatedHtml(w)}
    ${review.on ? reviewBarHtml(w) : ''}
    ${pagerHtml(w)}
  </article>`;
}

/* ---------- Trang chi tiết: chính tả & dễ nhầm ---------- */
const hanSpan = (han) => (han ? ` <span class="han" lang="zh-Hant">${esc(han)}</span>` : '');

function yeuToHtml(list) {
  if (!list?.length) return '';
  return `<dl class="yeu-to" aria-label="Nghĩa từng tiếng Hán Việt">${list.map((y) =>
    `<div${y.nham ? ' class="yt-nham"' : ''}><dt>${esc(y.chu)}${hanSpan(y.han)}</dt><dd>${esc(y.nghia)}</dd>${y.nham ? `<dd class="yt-nham-note"><span class="mark mark-bad">Hay hiểu nhầm</span> ${esc(y.nham)}</dd>` : ''}</div>`).join('')}</dl>`;
}

function rightFormHtml(d) {
  return `<li>
    <div class="form-word"><span class="mark mark-ok">${icon('check')} Đúng</span><strong class="word-text">${esc(d.tu)}</strong>${hanSpan(d.han)}${copyBtn(d.tu)}</div>
    ${d.giai_nghia ? `<p class="form-def">${esc(d.giai_nghia)}</p>` : ''}
    ${d.vi_du ? `<p class="example">${esc(d.vi_du)}</p>` : ''}
    ${yeuToHtml(d.yeu_to)}
  </li>`;
}

function wrongFormHtml(s) {
  return `<li>
    <div class="form-word"><span class="mark mark-bad">${icon('close')} Sai</span><s class="word-wrong">${esc(s.tu)}</s></div>
    ${s.ghi_chu ? `<p class="form-def">${esc(s.ghi_chu)}</p>` : ''}
  </li>`;
}

function misreadHtml(h) {
  return `<li>
    <div class="form-word"><span class="mark mark-bad">${icon('close')} Hiểu sai</span><span class="word-misread">${esc(h.cach_hieu)}</span></div>
    ${h.ghi_chu ? `<p class="form-def">${esc(h.ghi_chu)}</p>` : ''}
  </li>`;
}

function renderCt(w) {
  const nham = w.dang === 'nham_nghia';
  const hieu = w.dang === 'hieu_sai';
  const tags = [
    `<span class="tag">${esc(DANG[w.dang])}</span>`,
    ...(w.nhan || []).filter((n) => n !== DANG[w.dang]).map((n) => `<span class="tag">${esc(n)}</span>`),
    pendingTag(w),
    review.on ? rvJumpTag(w) : '',
  ].join('');

  let body;
  if (nham) {
    const rows = w.dung.map((d) => `<tr role="row">
        <th scope="row" role="rowheader"><div class="word"><span class="word-text">${wordHtml(d.tu)}${hanSpan(d.han)}</span>${copyBtn(d.tu)}</div></th>
        <td role="cell">${esc(d.giai_nghia)}${d.vi_du ? `<span class="example">${esc(d.vi_du)}</span>` : ''}${yeuToHtml(d.yeu_to)}</td>
      </tr>`).join('');
    body = `<section class="group">
      <div class="group-head"><h2 class="eyebrow">Phân biệt</h2></div>
      <div class="table-wrap"><table class="shades" role="table">
        <thead role="rowgroup"><tr role="row"><th scope="col" role="columnheader" class="col-word">Từ</th><th scope="col" role="columnheader">Nghĩa / Cách dùng</th></tr></thead>
        <tbody role="rowgroup">${rows}</tbody>
      </table></div>
    </section>
    ${w.sai?.length ? `<section class="forms forms-wrong"><h2 class="eyebrow">Dùng sai hay gặp</h2><ul>${w.sai.map(wrongFormHtml).join('')}</ul></section>` : ''}`;
  } else if (hieu) {
    body = `<section class="forms forms-right forms-meaning"><h2 class="eyebrow">Nghĩa đúng</h2><ul>${w.dung.map(rightFormHtml).join('')}</ul></section>
    <section class="forms forms-wrong"><h2 class="eyebrow">Hay hiểu sai</h2><ul>${w.hieu_nham.map(misreadHtml).join('')}</ul></section>
    ${w.sai?.length ? `<section class="forms forms-wrong"><h2 class="eyebrow">Viết sai hay gặp</h2><ul>${w.sai.map(wrongFormHtml).join('')}</ul></section>` : ''}`;
  } else {
    body = `<div class="forms-grid">
      <section class="forms forms-right"><h2 class="eyebrow">Viết đúng</h2><ul>${w.dung.map(rightFormHtml).join('')}</ul></section>
      <section class="forms forms-wrong"><h2 class="eyebrow">Viết sai hay gặp</h2><ul>${(w.sai || []).map(wrongFormHtml).join('')}</ul></section>
    </div>`;
  }

  els.detail.innerHTML = `<article class="entry entry-ct">
    <a class="back-link only-narrow" href="${backHref()}" data-back>${icon('back')} Danh mục</a>
    <header class="entry-head">
      <p class="eyebrow">Chính tả &amp; dễ nhầm · ${esc(DANG[w.dang])}</p>
      <h1 class="entry-title" tabindex="-1"><em>${esc(w.tieu_de)}</em></h1>
      <div class="tags">${tags}</div>
    </header>
    <p class="sense-def ct-rule">${esc(w.tom_tat)}</p>
    ${body}
    ${w.giai_thich?.length ? `<section class="block"><h2 class="eyebrow">${nham ? 'Cách phân biệt' : hieu ? 'Vì sao hay hiểu sai' : 'Vì sao'}</h2><ul class="notes">${w.giai_thich.map((g) => `<li>${esc(g)}</li>`).join('')}</ul></section>` : ''}
    ${w.meo_nho ? `<aside class="tip" aria-label="Mẹo nhớ"><h2 class="eyebrow">Mẹo nhớ</h2><p>${esc(w.meo_nho)}</p></aside>` : ''}
    ${w.chuan ? `<section class="block"><h2 class="eyebrow">Về chuẩn chính tả</h2><p class="chuan">${esc(w.chuan)}</p></section>` : ''}
    ${relatedHtml(w)}
    ${review.on ? reviewBarHtml(w) : ''}
    ${pagerHtml(w)}
  </article>`;
}

/* ---------- Trang chi tiết: Lời Tử tế ---------- */
const meterHtml = (v) => `<span class="meter" aria-hidden="true"><span style="width:${Math.max(0, Math.min(100, v))}%"></span></span>`;

function loiDapHtml(text) {
  return loiDapParts(text).map((p) => p.t === 'slot'
    ? `<mark class="slot">${esc(p.s)}</mark>`
    : p.t === 'cue' ? `<span class="cue">${esc(p.s)}</span>` : esc(p.s)).join('');
}

function renderLtt(w) {
  const t = w._topic;
  const parts = loiDapParts(w.loi_dap);
  const hasSlot = parts.some((p) => p.t === 'slot');
  const hasCue = parts.some((p) => p.t === 'cue');
  const copyTextValue = loiDapCopy(w.loi_dap);
  const tags = [
    ...(w.boi_canh || []).map((b) => `<span class="tag">${esc(b)}</span>`),
    pendingTag(w),
    review.on ? rvJumpTag(w) : '',
  ].join('');
  const same = t.items.filter((x) => x !== w);
  const meta = [
    w.cam_xuc ? `<div><dt>Cảm xúc xáo động</dt><dd class="meta-strong">${esc(w.cam_xuc)}</dd></div>` : '',
    w.nguy_co ? `<div><dt>Nguy cơ thành nịnh</dt><dd><span class="meta-strong">${w.nguy_co.muc}/100</span>${w.nguy_co.ghi_chu ? ` <span class="meta-note">(${esc(w.nguy_co.ghi_chu)})</span>` : ''}${meterHtml(w.nguy_co.muc)}</dd></div>` : '',
    `<div><dt>Mức độ xoa dịu</dt><dd><span class="meta-strong">${w.muc_xoa_diu}%</span>${meterHtml(w.muc_xoa_diu)}</dd></div>`,
  ].join('');

  els.detail.innerHTML = `<article class="entry entry-ltt">
    <a class="back-link only-narrow" href="${backHref()}" data-back>${icon('back')} Danh mục</a>
    <header class="entry-head">
      <p class="eyebrow"><a class="eyebrow-link" href="${hrefTopic(t)}">Chủ đề ${t._n} · ${esc(t.ten)}</a> <span class="nowrap"><span aria-hidden="true">❧</span> Tình huống ${pad2(w._num)}</span></p>
      <h1 class="entry-title" tabindex="-1"><em>${esc(w.tinh_huong)}</em></h1>
      ${tags ? `<div class="tags">${tags}</div>` : ''}
    </header>
    <dl class="ltt-meta">${meta}</dl>
    <section class="reply" aria-labelledby="loi-dap-nhan">
      <h2 class="eyebrow" id="loi-dap-nhan">Lời hồi đáp tử tế</h2>
      <p class="reply-text">${loiDapHtml(w.loi_dap)}</p>
      ${hasSlot || hasCue ? `<ul class="reply-hints hint">
        ${hasSlot ? '<li>Thay phần trong <mark class="slot">[ngoặc vuông]</mark> cho hợp với hoàn cảnh của bạn.</li>' : ''}
        ${hasCue ? '<li>Phần <span class="cue">(in nghiêng trong ngoặc tròn)</span> là lời dẫn, không được chép.</li>' : ''}
      </ul>` : ''}
      <p class="reply-actions"><button type="button" class="btn-solid" data-copy="${esc(copyTextValue)}">${icon('copy')} Sao chép lời nhắn</button></p>
    </section>
    ${same.length ? `<section class="related ltt-same"><h2 class="eyebrow">Cùng chủ đề “${esc(t.ten)}”</h2><ul>${same.map((x) =>
      `<li><a href="${hrefItem(x)}">${esc(x._title)}</a></li>`).join('')}</ul></section>` : ''}
    ${relatedHtml(w)}
    ${review.on ? reviewBarHtml(w) : ''}
    ${pagerHtml(w)}
  </article>`;
}

function renderTopic(t) {
  const prev = state.topics[t._n - 2];
  const next = state.topics[t._n];
  els.detail.innerHTML = `<article class="entry entry-topic">
    <a class="back-link only-narrow" href="${SEC.ltt.home}" data-back>${icon('back')} Danh mục</a>
    <header class="entry-head">
      <p class="eyebrow">Lời Tử tế · Chủ đề ${t._n} / ${state.topics.length}</p>
      <h1 class="entry-title" tabindex="-1"><em>${esc(t.ten)}</em></h1>
      ${t.mo_ta ? `<p class="sense-def">${esc(t.mo_ta)}</p>` : ''}
      <p class="hint">${t.items.length} tình huống</p>
    </header>
    <ol class="topic-cards">${t.items.map((w) => `<li>
      <a href="${hrefItem(w)}"><span class="eyebrow">Tình huống ${pad2(w._num)}</span><span class="w">${esc(w.tinh_huong)}</span></a>
      <p class="topic-card-reply">${loiDapHtml(w.loi_dap)}</p>
    </li>`).join('')}</ol>
    <nav class="pager" aria-label="Chủ đề trước và chủ đề sau">
      ${prev ? `<a class="prev" href="${hrefTopic(prev)}" rel="prev"><span class="eyebrow">${icon('prev')} Chủ đề trước</span><span class="w">${esc(prev.ten)}</span></a>` : ''}
      ${next ? `<a class="next" href="${hrefTopic(next)}" rel="next"><span class="eyebrow">Chủ đề sau ${icon('next')}</span><span class="w">${esc(next.ten)}</span></a>` : ''}
    </nav>
    <p class="entry-foot"><button type="button" class="link-btn" data-share>${icon('link')} Sao chép liên kết</button></p>
  </article>`;
}

function renderNotFound(id) {
  els.detail.innerHTML = `<div class="notice">
    <a class="back-link only-narrow" href="${backHref()}" data-back>${icon('back')} Danh mục</a>
    <h1>Không có mục này</h1>
    <p>Không tìm thấy mục có mã “${esc(id)}”. Có thể mục đã được đổi tên hoặc xóa.</p>
    <p><a href="${cur().home}">Về danh mục</a></p>
  </div>`;
}

/* ---------- Định tuyến theo hash ---------- */
function parseRoute() {
  const h = location.hash.replace(/^#/, '');
  let m = /^\/tu\/(.+)$/.exec(h);
  if (m) return { name: 'tu', sec: 'dn', id: safeDecode(m[1]) };
  m = /^\/tim\/(.*)$/.exec(h);
  if (m) return { name: 'tim', sec: 'dn', q: safeDecode(m[1]) };
  if (/^\/ct\/?$/.test(h)) return { name: 'home', sec: 'ct' };
  m = /^\/ct\/tim\/(.*)$/.exec(h);
  if (m) return { name: 'tim', sec: 'ct', q: safeDecode(m[1]) };
  m = /^\/ct\/(.+)$/.exec(h);
  if (m) return { name: 'tu', sec: 'ct', id: safeDecode(m[1]) };
  if (/^\/ltt\/?$/.test(h)) return { name: 'home', sec: 'ltt' };
  m = /^\/ltt\/tim\/(.*)$/.exec(h);
  if (m) return { name: 'tim', sec: 'ltt', q: safeDecode(m[1]) };
  m = /^\/ltt\/chu-de\/(.+)$/.exec(h);
  if (m) return { name: 'chu-de', sec: 'ltt', topic: safeDecode(m[1]) };
  m = /^\/ltt\/(.+)$/.exec(h);
  if (m) return { name: 'tu', sec: 'ltt', id: safeDecode(m[1]) };
  if (/^\/gd\/?$/.test(h)) return { name: 'home', sec: 'gd' };
  m = /^\/gd\/tim\/(.*)$/.exec(h);
  if (m) return { name: 'tim', sec: 'gd', q: safeDecode(m[1]) };
  m = /^\/gd\/(.+)$/.exec(h);
  if (m) return { name: 'tu', sec: 'gd', id: safeDecode(m[1]) };
  if (/^\/duyet\/?$/.test(h)) return { name: 'duyet', sec: state.sec };
  return { name: 'home', sec: 'dn' };
}
function safeDecode(s) { try { return decodeURIComponent(s); } catch { return s; } }

function setView(v) {
  els.body.classList.toggle('view-detail', v === 'detail');
  els.body.classList.toggle('view-list', v !== 'detail');
}

function render({ fromTyping = false } = {}) {
  const route = parseRoute();
  const wasDetail = els.body.classList.contains('view-detail');
  const w = route.name === 'tu' ? state.byId.get(route.id) : null;

  // Mục lớn: theo đường dẫn; trang chi tiết thì theo mục đang mở
  state.sec = w ? w._sec : route.sec;
  applySection();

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
  } else if (route.name === 'chu-de') {
    const t = state.topicById.get(route.topic);
    if (!wasDetail) state.listScroll = window.scrollY;
    setView('detail');
    if (t) state.openTopics.add(t.id);
    renderList();
    if (t) {
      renderTopic(t);
      document.title = `${t.ten} · ${SITE}`;
    } else {
      renderNotFound(route.topic);
      document.title = `Không có mục này · ${SITE}`;
    }
    if (!fromTyping) {
      if (!isWide()) window.scrollTo(0, 0);
      els.detail.querySelector('.entry-title')?.focus({ preventScroll: true });
      if (t) document.getElementById(`cd-${t.id}`)?.scrollIntoView({ block: 'nearest' });
    }
  } else if (route.name === 'tu') {
    if (!wasDetail) state.listScroll = window.scrollY;
    setView('detail');
    if (w?._topic) state.openTopics.add(w._topic.id);
    renderList(w?.id);
    if (w) {
      if (w._sec === 'ct') renderCt(w);
      else if (w._sec === 'ltt') renderLtt(w);
      else if (w._sec === 'gd') renderGd(w);
      else renderEntry(w);
      document.title = `${w._title} · ${SITE}`;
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
    const q = state.query.trim();
    document.title = route.name === 'tim' && q
      ? `Tìm “${q}” · ${SITE}`
      : state.sec === 'dn' ? `${SITE} · ${SLOGAN}` : `${cur().label} · ${SITE}`;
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
    location.hash = cur().home;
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
    const target = q ? hrefSearchIn(state.sec, q) : cur().home;
    if (target === location.hash || (!q && !location.hash && state.sec === 'dn')) { render({ fromTyping: true }); return; }
    const route = parseRoute();
    // Đang ở trang tìm thì thay URL (không tạo thêm lịch sử); ở chỗ khác thì thêm một bước để Back quay lại được
    if (route.name === 'tim') history.replaceState(null, '', target);
    else history.pushState(null, '', target);
    render({ fromTyping: true });
  }, 150);
  els.input.addEventListener('input', () => { els.clear.hidden = !els.input.value; onType(); });

  els.input.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown' || e.key === 'Enter') {
      const first = els.list.querySelector('a.entry-link, .empty a, .wrong-note a');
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

  // Lọc (cả nút trong thông báo trống), bảng chữ cái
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
      const s = cur();
      const f = chip.dataset.field;
      s.field = s.field === f ? '' : f;
      renderList(parseRoute().id);
      return;
    }
    if (e.target.closest('[data-enable-content]')) {
      els.inContent.checked = true;
      els.inContent.dispatchEvent(new Event('change'));
      return;
    }
    const all = e.target.closest('[data-topics-all]');
    if (all) {
      const open = all.dataset.topicsAll === 'open';
      for (const d of els.list.querySelectorAll('details.topic')) {
        d.open = open;
        open ? state.openTopics.add(d.dataset.topic) : state.openTopics.delete(d.dataset.topic);
      }
      return;
    }
    const letter = e.target.closest('[data-letter]');
    if (letter && !letter.disabled) {
      const go = () => {
        const head = document.getElementById(`chu-${encodeURIComponent(letter.dataset.letter)}`);
        head?.scrollIntoView({ block: 'start', behavior: 'smooth' });
      };
      if (parseRoute().name === 'tu' && !isWide()) { location.hash = cur().home; requestAnimationFrame(go); }
      else go();
    }
  });

  // Lời Tử tế: ghi nhớ chủ đề đang mở/đóng; chọn chủ đề để nhảy tới
  els.listPane.addEventListener('toggle', (e) => {
    const d = e.target;
    if (!(d instanceof HTMLDetailsElement) || !d.dataset.topic) return;
    d.open ? state.openTopics.add(d.dataset.topic) : state.openTopics.delete(d.dataset.topic);
  }, true);
  els.listPane.addEventListener('change', (e) => {
    const sel = e.target.closest('[data-topic-jump]');
    if (!sel || !sel.value) return;
    const id = sel.value;
    sel.value = '';
    jumpToTopic(id);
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
    const link = e.target.closest('a[href^="#/tu/"], a[href^="#/ct/"], a[href^="#/ltt/"], a[href^="#/gd/"]');
    if (link) state.cameFromList = !!link.closest('#danh-muc');
    // Chuyển mục lớn: bắt đầu lại từ danh mục của mục đó
    if (e.target.closest('#cac-muc a')) state.cameFromList = false;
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
    const items = cur().items;
    if (!items.length) return;
    const curId = parseRoute().id;
    let w;
    do { w = items[Math.floor(Math.random() * items.length)]; } while (items.length > 1 && w.id === curId);
    state.cameFromList = false;
    location.hash = hrefItem(w);
  });
}

/* ---------- Khởi động ---------- */
async function start() {
  loadReview();
  renderSections();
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
