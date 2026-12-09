#!/usr/bin/env node
// Thợ Chữ · kiểm tra, gộp dữ liệu và dựng website vào dist/.
//   node scripts/build.mjs          → kiểm tra + xuất dist/
//   node scripts/build.mjs --check  → chỉ kiểm tra, không xuất file

import { readdirSync, readFileSync, writeFileSync, mkdirSync, rmSync, cpSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { validateEntry, entryWarnings, buildSearchIndex, collator, normalize } from '../site/shared.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const DATA_DIR = join(ROOT, 'data');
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

/** Vị trí mục để báo lỗi: "data/x.json, mục #3 (id "abc")". */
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

const entries = []; // { entry, file, index }
for (const file of files) {
  let text = readFileSync(join(DATA_DIR, file), 'utf8');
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
  if (!data.length) {
    warnings.push(`data/${file}: file rỗng, không có mục nào.`);
  }
  // 2. Kiểm tra từng mục theo schema
  data.forEach((entry, i) => {
    const errs = validateEntry(entry);
    if (errs.length) {
      for (const e of errs) errors.push(`${where(file, i, entry)}: trường ${bold(e.truong)}: ${e.loi}`);
      return;
    }
    entries.push({ entry, file, index: i });
  });
}

// 3. Trùng id
const byId = new Map();
for (const item of entries) {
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

// 5–7. Xuất dist/
if (!CHECK_ONLY) {
  rmSync(DIST_DIR, { recursive: true, force: true });
  cpSync(SITE_DIR, DIST_DIR, { recursive: true });
  mkdirSync(join(DIST_DIR, 'data'), { recursive: true });
  writeFileSync(join(DIST_DIR, 'data', 'words.json'), JSON.stringify(list));
  writeFileSync(join(DIST_DIR, 'data', 'search-index.json'), JSON.stringify(buildSearchIndex(list)));
  writeFileSync(join(DIST_DIR, '.nojekyll'), '');
}

// 8. Tóm tắt
console.log(green(bold(`\n✓ ${CHECK_ONLY ? 'Kiểm tra xong' : 'Build xong'}.`)));
console.log(`  Số file:       ${files.length}`);
console.log(`  Số mục:        ${list.length}`);
console.log(`  Đã duyệt:      ${approved}/${list.length}`);
console.log(`  Cảnh báo:      ${warnings.length}`);
if (!CHECK_ONLY) console.log(`  Đầu ra:        dist/`);
console.log('');
