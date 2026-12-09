// Thợ Chữ · website tra cứu (JavaScript thuần, chỉ đọc JSON).
import { normalize, levenshtein, MUC_DO, LOAI, collator, firstLetter, ALPHABET } from './shared.js';

const SITE = 'Thợ Chữ';
const SLOGAN = 'Gọt giũa từng con chữ';
const LS_NOI_DUNG = 'thochu.timNoiDung';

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
  return `<li><a class="entry-link" href="${hrefEntry(w.id)}"${cur}><span class="w">${esc(w.tu)}</span>${pos}${extra}</a></li>`;
}

function renderList(currentId) {
  const q = state.query.trim();
  els.alphabet.hidden = !!q;
  $('#loi-chao').hidden = !!q;

  if (!state.words.length) {
    els.meta.textContent = 'Chưa có mục nào.';
    els.list.innerHTML = '';
    return;
  }

  if (!q) {
    // Danh mục đầy đủ, nhóm theo chữ cái
    renderFilters(state.words);
    const pool = state.words.filter(matchesField);
    renderAlphabet(pool);
    els.meta.textContent = state.field
      ? `${pool.length} mục thuộc lĩnh vực “${state.field}”`
      : `${pool.length} mục, xếp theo bảng chữ cái`;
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
  const all = search(q, { inContent: els.inContent.checked });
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

  if (route.name === 'tu') {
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
