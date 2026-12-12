#!/usr/bin/env node
// Thợ Chữ · kiểm tra, gộp dữ liệu và dựng website vào dist/.
//   node scripts/build.mjs          → kiểm tra + xuất dist/
//   node scripts/build.mjs --check  → chỉ kiểm tra, không xuất file

import { readdirSync, readFileSync, writeFileSync, mkdirSync, rmSync, cpSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { validateEntry, entryWarnings, buildSearchIndex, collator, normalize, validateChinhTa, chinhTaIssues,
  validateChuDe, validateLoiTuTe, loiTuTeWarnings, LTT_CHU_DE_FILE, validateGiauDep, giauDepWarnings } from '../site/shared.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const DATA_DIR = join(ROOT, 'data');
const CT_SUB = 'chinh-ta';
const CT_DIR = join(DATA_DIR, CT_SUB);
const LTT_SUB = 'loi-tu-te';
const LTT_DIR = join(DATA_DIR, LTT_SUB);
const GD_SUB = 'giau-dep';
const GD_DIR = join(DATA_DIR, GD_SUB);
const SITE_DIR = join(ROOT, 'site');
const DIST_DIR = join(ROOT, 'dist');
const CHECK_ONLY = process.argv.includes('--check');

const useColor = process.stdout.isTTY || process.env.GITHUB_ACTIONS === 'true';
const c = (code, s) => (useColor ? `\x1b[${code}m${s}\x1b[0m` : s);
const red = (s) => c(31, s);
const yellow = (s) => c(33, s);
const green = (s) => c(32, s);
const bold = (s) => c(1, s);

const errors = [];
const warnings = [];

/** Vị trí mục để báo lỗi: "data/x.json, mục #3 (id "abc")". file là đường dẫn trong data/, ví dụ "chinh-ta/a.json". */
function where(file, i, entry) {
  const id = entry && typeof entry === 'object' && typeof entry.id === 'string' ? ` (id "${entry.id}")` : '';
  return `data/${file}, mục #${i + 1}${id}`;
}

/** Đổi vị trí ký tự thành dòng:cột để báo lỗi cú pháp JSON. */
function lineCol(text, pos) {
  const before = text.slice(0, pos);
  const line = before.split('\n').length;
  const col = pos - before.lastIndexOf('\n');
  return { line, col };
}

function parseJsonError(text, e) {
  const m = /position (\d+)/.exec(e.message);
  if (m) {
    const { line, col } = lineCol(text, Number(m[1]));
    return `lỗi cú pháp JSON ở dòng ${line}, cột ${col}. Thường do thiếu/thừa dấu phẩy, thiếu ngoặc, hoặc dùng ngoặc kép cong “ ” thay cho " ". (Chi tiết: ${e.message})`;
  }
  if (/Unexpected end/.test(e.message)) {
    return `file kết thúc đột ngột: thiếu dấu đóng ] hoặc }. (Chi tiết: ${e.message})`;
  }
  return `lỗi cú pháp JSON. (Chi tiết: ${e.message})`;
}

// 1. Đọc dữ liệu
if (!existsSync(DATA_DIR)) {
  console.error(red('✗ Không tìm thấy thư mục data/.'));
  process.exit(1);
}
const files = readdirSync(DATA_DIR).filter((f) => f.toLowerCase().endsWith('.json')).sort();
if (!files.length) {
  console.error(red('✗ Thư mục data/ chưa có file .json nào.'));
  process.exit(1);
}

/** Đọc mọi file .json trong một thư mục, kiểm tra từng mục bằng validate; trả về các mục hợp lệ. */
function readDir(dir, prefix, validate, skip = []) {
  const out = []; // { entry, file, index }
  const names = existsSync(dir) ? readdirSync(dir).filter((f) => f.toLowerCase().endsWith('.json') && !skip.includes(f)).sort() : [];
  for (const name of names) {
    const file = prefix + name;
    let text = readFileSync(join(dir, name), 'utf8');
    if (text.charCodeAt(0) === 0xfeff) text = text.slice(1); // bỏ BOM
    let data;
    try {
      data = JSON.parse(text);
    } catch (e) {
      errors.push(`data/${file}: ${parseJsonError(text, e)}`);
      continue;
    }
    if (!Array.isArray(data)) {
      errors.push(`data/${file}: file phải là một mảng [ ... ] chứa các mục, nhưng đang là ${data === null ? 'null' : typeof data}. Nếu chỉ có một mục, hãy bọc nó trong [ ].`);
      continue;
    }
    if (!data.length) warnings.push(`data/${file}: file rỗng, không có mục nào.`);
    // 2. Kiểm tra từng mục theo schema
    data.forEach((entry, i) => {
      const errs = validate(entry);
      if (errs.length) {
        for (const e of errs) errors.push(`${where(file, i, entry)}: trường ${bold(e.truong)}: ${e.loi}`);
        return;
      }
      out.push({ entry, file, index: i });
    });
  }
  return { out, count: names.length };
}

const dn = readDir(DATA_DIR, '', validateEntry);
const ct = readDir(CT_DIR, `${CT_SUB}/`, validateChinhTa);
const entries = dn.out;
const ctEntries = ct.out;

// Lời Tử tế: danh sách chủ đề trước, rồi các file tình huống
let chuDe = [];
const chuDePath = join(LTT_DIR, LTT_CHU_DE_FILE);
const hasLtt = existsSync(LTT_DIR);
if (hasLtt) {
  if (!existsSync(chuDePath)) {
    errors.push(`data/${LTT_SUB}/${LTT_CHU_DE_FILE}: thiếu file danh sách chủ đề (mảng các { "id": ..., "ten": ... }).`);
  } else {
    let text = readFileSync(chuDePath, 'utf8');
    if (text.charCodeAt(0) === 0xfeff) text = text.slice(1);
    try {
      const data = JSON.parse(text);
      const errs = validateChuDe(data);
      for (const e of errs) errors.push(`data/${LTT_SUB}/${LTT_CHU_DE_FILE}: chủ đề ${bold(e.truong)}: ${e.loi}`);
      if (!errs.length) chuDe = data;
    } catch (e) {
      errors.push(`data/${LTT_SUB}/${LTT_CHU_DE_FILE}: ${parseJsonError(text, e)}`);
    }
  }
}
const chuDeIds = new Set(chuDe.map((c) => c.id));
const ltt = readDir(LTT_DIR, `${LTT_SUB}/`, (e) => validateLoiTuTe(e, chuDeIds), [LTT_CHU_DE_FILE]);
const lttEntries = ltt.out;
const gd = readDir(GD_DIR, `${GD_SUB}/`, validateGiauDep);
const gdEntries = gd.out;

// 3. Trùng id
const byId = new Map();
for (const item of [...entries, ...ctEntries, ...lttEntries, ...gdEntries]) {
  const prev = byId.get(item.entry.id);
  if (prev) {
    errors.push(`Trùng id "${item.entry.id}": ${where(prev.file, prev.index, prev.entry)} và ${where(item.file, item.index, item.entry)}. Mỗi mục phải có id riêng.`);
  } else {
    byId.set(item.entry.id, item);
  }
}

// 4. Cảnh báo
const byTu = new Map();
for (const item of entries) {
  const { entry, file, index } = item;
  for (const w of entryWarnings(entry)) warnings.push(`${where(file, index, entry)}: trường ${w.truong}: ${w.loi}`);
  (entry.lien_quan || []).forEach((id, j) => {
    if (!byId.has(id)) warnings.push(`${where(file, index, entry)}: trường lien_quan[${j}]: không có mục nào có id "${id}".`);
    if (id === entry.id) warnings.push(`${where(file, index, entry)}: trường lien_quan[${j}]: mục tự trỏ tới chính nó.`);
  });
  const k = normalize(entry.tu);
  if (byTu.has(k) && byTu.get(k).entry.tu === entry.tu) {
    const p = byTu.get(k);
    if (p.entry.id === entry.id) continue; // đã báo lỗi trùng id
    warnings.push(`${where(file, index, entry)}: từ "${entry.tu}" đã có ở ${where(p.file, p.index, p.entry)}. Nếu là hai nghĩa của cùng một từ, nên gộp vào một mục.`);
  } else {
    byTu.set(k, item);
  }
}

for (const item of ctEntries) {
  const { entry, file, index } = item;
  const { loi, canh_bao } = chinhTaIssues(entry);
  for (const e of loi) errors.push(`${where(file, index, entry)}: trường ${bold(e.truong)}: ${e.loi}`);
  for (const w of canh_bao) warnings.push(`${where(file, index, entry)}: trường ${w.truong}: ${w.loi}`);
  (entry.lien_quan || []).forEach((id, j) => {
    if (!byId.has(id)) warnings.push(`${where(file, index, entry)}: trường lien_quan[${j}]: không có mục nào có id "${id}".`);
    if (id === entry.id) warnings.push(`${where(file, index, entry)}: trường lien_quan[${j}]: mục tự trỏ tới chính nó.`);
  });
}

const lttUsed = new Set();
for (const item of lttEntries) {
  const { entry, file, index } = item;
  lttUsed.add(entry.chu_de);
  for (const w of loiTuTeWarnings(entry)) warnings.push(`${where(file, index, entry)}: trường ${w.truong}: ${w.loi}`);
  (entry.lien_quan || []).forEach((id, j) => {
    if (!byId.has(id)) warnings.push(`${where(file, index, entry)}: trường lien_quan[${j}]: không có mục nào có id "${id}".`);
    if (id === entry.id) warnings.push(`${where(file, index, entry)}: trường lien_quan[${j}]: mục tự trỏ tới chính nó.`);
  });
}
const gdByTu = new Map();
for (const item of gdEntries) {
  const { entry, file, index } = item;
  for (const w of giauDepWarnings(entry)) warnings.push(`${where(file, index, entry)}: trường ${w.truong}: ${w.loi}`);
  (entry.lien_quan || []).forEach((id, j) => {
    if (!byId.has(id)) warnings.push(`${where(file, index, entry)}: trường lien_quan[${j}]: không có mục nào có id "${id}".`);
    if (id === entry.id) warnings.push(`${where(file, index, entry)}: trường lien_quan[${j}]: mục tự trỏ tới chính nó.`);
  });
  const k = `${entry.dang}|${entry.tu}`;
  if (gdByTu.has(k) && gdByTu.get(k).entry.id !== entry.id) {
    const p = gdByTu.get(k);
    warnings.push(`${where(file, index, entry)}: từ "${entry.tu}" đã có ở ${where(p.file, p.index, p.entry)}. Nên gộp vào một mục.`);
  } else gdByTu.set(k, item);
}
for (const c of chuDe) {
  if (!lttUsed.has(c.id)) warnings.push(`data/${LTT_SUB}/${LTT_CHU_DE_FILE}: chủ đề "${c.ten}" (id "${c.id}") chưa có tình huống nào.`);
}

// Báo cáo
if (warnings.length) {
  console.log(yellow(bold(`\n⚠ ${warnings.length} cảnh báo (không làm thất bại build):`)));
  for (const w of warnings) console.log(yellow('  ⚠ ') + w);
}
if (errors.length) {
  console.error(red(bold(`\n✗ ${errors.length} lỗi, build thất bại:`)));
  for (const e of errors) console.error(red('  ✗ ') + e);
  console.error(red('\nSửa các lỗi trên rồi chạy lại. Website đang chạy không bị thay đổi.\n'));
  process.exit(1);
}

const list = entries.map((x) => x.entry).sort((a, b) => collator.compare(a.tu, b.tu) || a.id.localeCompare(b.id));
const approved = list.filter((e) => e.da_duyet).length;
const ctList = ctEntries.map((x) => x.entry).sort((a, b) => collator.compare(a.tieu_de, b.tieu_de) || a.id.localeCompare(b.id));
const ctApproved = ctList.filter((e) => e.da_duyet).length;
// Tình huống xếp theo thứ tự chủ đề, trong cùng chủ đề theo id
const topicOrder = new Map(chuDe.map((c, i) => [c.id, i]));
const lttList = lttEntries.map((x) => x.entry)
  .sort((a, b) => topicOrder.get(a.chu_de) - topicOrder.get(b.chu_de) || a.id.localeCompare(b.id, 'en', { numeric: true }));
const lttApproved = lttList.filter((e) => e.da_duyet).length;
const gdList = gdEntries.map((x) => x.entry).sort((a, b) => collator.compare(a.tu, b.tu) || a.id.localeCompare(b.id));
const gdApproved = gdList.filter((e) => e.da_duyet).length;

// 5–7. Xuất dist/
if (!CHECK_ONLY) {
  rmSync(DIST_DIR, { recursive: true, force: true });
  cpSync(SITE_DIR, DIST_DIR, { recursive: true });
  mkdirSync(join(DIST_DIR, 'data'), { recursive: true });
  writeFileSync(join(DIST_DIR, 'data', 'words.json'), JSON.stringify(list));
  writeFileSync(join(DIST_DIR, 'data', 'search-index.json'), JSON.stringify(buildSearchIndex(list)));
  writeFileSync(join(DIST_DIR, 'data', 'chinh-ta.json'), JSON.stringify(ctList));
  writeFileSync(join(DIST_DIR, 'data', 'loi-tu-te.json'), JSON.stringify({ chu_de: chuDe, tinh_huong: lttList }));
  writeFileSync(join(DIST_DIR, 'data', 'giau-dep.json'), JSON.stringify(gdList));
  writeFileSync(join(DIST_DIR, '.nojekyll'), '');
}

// 8. Tóm tắt
console.log(green(bold(`\n✓ ${CHECK_ONLY ? 'Kiểm tra xong' : 'Build xong'}.`)));
console.log(`  Đồng nghĩa:    ${list.length} mục trong ${dn.count} file, đã duyệt ${approved}/${list.length}`);
console.log(`  Chính tả:      ${ctList.length} mục trong ${ct.count} file, đã duyệt ${ctApproved}/${ctList.length}`);
console.log(`  Lời Tử tế:     ${lttList.length} tình huống, ${chuDe.length} chủ đề, trong ${ltt.count} file, đã duyệt ${lttApproved}/${lttList.length}`);
console.log(`  Giàu đẹp:      ${gdList.length} mục trong ${gd.count} file, đã duyệt ${gdApproved}/${gdList.length}`);
console.log(`  Cảnh báo:      ${warnings.length}`);
if (!CHECK_ONLY) console.log(`  Đầu ra:        dist/`);
console.log('');
