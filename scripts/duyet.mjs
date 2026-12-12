#!/usr/bin/env node
// Thợ Chữ · đánh dấu đã duyệt (da_duyet: true) cho một danh sách mục.
//
//   npm run duyet -- kho-khan phuc-tap          → các id ghi thẳng trên dòng lệnh
//   npm run duyet -- --tep ket-qua.txt          → đọc dòng "Duyệt: ..." trong file
//   pbpaste | npm run duyet                     → đọc từ stdin (dán đoạn "Xuất kết quả")
//   thêm --thu                                  → chạy thử: chỉ in ra sẽ sửa gì
//   thêm --ngay 2026-12-10                      → ngày ghi vào cap_nhat (mặc định: hôm nay)
//
// Chỉ sửa đúng giá trị của "da_duyet" và "cap_nhat" trong file, giữ nguyên định dạng còn lại.
// Không dùng thư viện ngoài.

import { readdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { normalize, LTT_CHU_DE_FILE } from '../site/shared.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const DATA_DIR = join(ROOT, 'data');

const useColor = process.stdout.isTTY;
const c = (code, s) => (useColor ? `\x1b[${code}m${s}\x1b[0m` : s);
const red = (s) => c(31, s);
const yellow = (s) => c(33, s);
const green = (s) => c(32, s);
const bold = (s) => c(1, s);

function fail(msg) {
  console.error(red(`✗ ${msg}`));
  process.exit(1);
}

/* ---------- Đọc tham số ---------- */
const args = process.argv.slice(2);
let dryRun = false;
let file = null;
let date = null;
const loose = [];
for (let i = 0; i < args.length; i++) {
  const a = args[i];
  if (a === '--thu' || a === '--thu-nghiem' || a === '--dry-run') dryRun = true;
  else if (a === '--tep' || a === '--file') file = args[++i];
  else if (a === '--ngay') date = args[++i];
  else if (a === '-h' || a === '--help' || a === '--huong-dan') {
    console.log(readFileSync(fileURLToPath(import.meta.url), 'utf8').split('\n').slice(1, 10).map((l) => l.replace(/^\/\/ ?/, '')).join('\n'));
    process.exit(0);
  } else if (a.startsWith('--')) fail(`Không hiểu tham số "${a}". Dùng --thu, --tep <file>, --ngay YYYY-MM-DD.`);
  else loose.push(a);
}
if (file === undefined) fail('Thiếu tên file sau --tep.');
if (date === undefined) fail('Thiếu ngày sau --ngay.');

if (!date) {
  const d = new Date();
  date = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) fail(`Ngày "${date}" không đúng dạng YYYY-MM-DD.`);

/**
 * Lấy danh sách id từ văn bản. Nếu có dòng "Duyệt: ..." (đoạn xuất từ website)
 * thì chỉ lấy id trên các dòng đó và bỏ qua phần "Cần sửa"; nếu không, coi cả văn bản là danh sách id.
 */
function idsFromText(text) {
  const lines = text.split(/\r?\n/);
  const picked = [];
  let sawLabel = false;
  const fixes = [];
  let inFix = false;
  for (const line of lines) {
    const m = /^\s*([^:]+):(.*)$/.exec(line);
    const label = m ? normalize(m[1]) : '';
    if (m && label === 'duyet') { sawLabel = true; inFix = false; picked.push(m[2]); continue; }
    if (m && label === 'can sua') { inFix = true; continue; }
    if (inFix) {
      const f = /^\s*-\s*([a-z0-9-]+)\s*:/.exec(line);
      if (f) fixes.push(f[1]);
    }
  }
  const source = sawLabel ? picked.join(',') : text;
  return { ids: source.split(/[\s,;]+/).map((s) => s.trim()).filter(Boolean), fixes };
}

let input = '';
if (loose.length) input += loose.join(' ') + '\n';
if (file) {
  const p = existsSync(file) ? file : join(ROOT, file);
  if (!existsSync(p)) fail(`Không tìm thấy file "${file}".`);
  input += readFileSync(p, 'utf8') + '\n';
}
if (!loose.length && !file) {
  if (process.stdin.isTTY) {
    fail('Chưa có id nào. Ví dụ: npm run duyet -- kho-khan phuc-tap, hoặc npm run duyet -- --tep ket-qua.txt');
  }
  input = readFileSync(0, 'utf8');
}

const { ids: rawIds, fixes } = idsFromText(input);
const ids = [...new Set(rawIds)];
if (!ids.length) fail('Không đọc được id nào. Đoạn văn bản cần có dòng dạng "Duyệt: kho-khan, phuc-tap".');
const badIds = ids.filter((id) => !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(id));
if (badIds.length) fail(`Không phải id hợp lệ: ${badIds.map((x) => `"${x}"`).join(', ')}. id viết thường, không dấu, nối bằng "-".`);

/* ---------- Bộ đọc JSON có ghi vị trí ---------- */
/**
 * Đọc mảng ở cấp ngoài cùng và trả về, với mỗi phần tử là đối tượng, vị trí của các thuộc tính cấp một:
 * [{ start, end, props: { ten: { keyStart, valueStart, valueEnd, value } } }]
 */
function scanTopLevel(text) {
  let i = 0;
  const ws = () => { while (i < text.length && /\s/.test(text[i])) i++; };
  const expect = (ch) => {
    ws();
    if (text[i] !== ch) throw new Error(`cần "${ch}" ở vị trí ${i}`);
    i++;
  };
  const parseString = () => {
    const s = i;
    i++; // "
    while (i < text.length && text[i] !== '"') i += text[i] === '\\' ? 2 : 1;
    i++;
    return JSON.parse(text.slice(s, i));
  };
  const skipValue = () => {
    ws();
    const ch = text[i];
    if (ch === '"') return parseString();
    if (ch === '{' || ch === '[') {
      const close = ch === '{' ? '}' : ']';
      i++;
      ws();
      if (text[i] === close) { i++; return undefined; }
      for (;;) {
        if (ch === '{') { ws(); parseString(); expect(':'); }
        skipValue();
        ws();
        if (text[i] === ',') { i++; continue; }
        if (text[i] === close) { i++; return undefined; }
        throw new Error(`cấu trúc lạ ở vị trí ${i}`);
      }
    }
    const m = /^(true|false|null|-?\d+(\.\d+)?([eE][+-]?\d+)?)/.exec(text.slice(i, i + 40));
    if (!m) throw new Error(`giá trị lạ ở vị trí ${i}`);
    i += m[0].length;
    return JSON.parse(m[0]);
  };

  const out = [];
  expect('[');
  ws();
  if (text[i] === ']') return out;
  for (;;) {
    ws();
    if (text[i] === '{') {
      const item = { start: i, props: {} };
      i++;
      ws();
      if (text[i] !== '}') {
        for (;;) {
          ws();
          const keyStart = i;
          const key = parseString();
          expect(':');
          ws();
          const valueStart = i;
          const value = skipValue();
          item.props[key] = { keyStart, valueStart, valueEnd: i, value };
          ws();
          if (text[i] === ',') { i++; continue; }
          if (text[i] === '}') break;
          throw new Error(`cấu trúc lạ ở vị trí ${i}`);
        }
      }
      i++;
      item.end = i;
      out.push(item);
    } else {
      skipValue();
      out.push(null);
    }
    ws();
    if (text[i] === ',') { i++; continue; }
    if (text[i] === ']') break;
    throw new Error(`cấu trúc lạ ở vị trí ${i}`);
  }
  return out;
}

/* ---------- Tìm và sửa ---------- */
if (!existsSync(DATA_DIR)) fail('Không tìm thấy thư mục data/.');
const jsonIn = (dir) => (existsSync(dir) ? readdirSync(dir).filter((f) => f.toLowerCase().endsWith('.json')).sort() : []);
// Dữ liệu đồng nghĩa (data/*.json), chính tả (data/chinh-ta/*.json), Lời Tử tế (data/loi-tu-te/*.json,
// trừ file danh sách chủ đề) và Tiếng Việt giàu đẹp (data/giau-dep/*.json); đường dẫn tính từ data/.
const files = [
  ...jsonIn(DATA_DIR),
  ...jsonIn(join(DATA_DIR, 'chinh-ta')).map((f) => `chinh-ta/${f}`),
  ...jsonIn(join(DATA_DIR, 'loi-tu-te')).filter((f) => f !== LTT_CHU_DE_FILE).map((f) => `loi-tu-te/${f}`),
  ...jsonIn(join(DATA_DIR, 'giau-dep')).map((f) => `giau-dep/${f}`),
];
const wanted = new Set(ids);
const found = new Map();       // id → file
const already = [];
const changes = [];            // { file, id, tu, edits: [...] }
const fileEdits = new Map();   // file → [{ start, end, text }]

for (const f of files) {
  const path = join(DATA_DIR, f);
  const text = readFileSync(path, 'utf8');
  let items;
  try {
    JSON.parse(text.charCodeAt(0) === 0xfeff ? text.slice(1) : text);
    items = scanTopLevel(text.charCodeAt(0) === 0xfeff ? ' ' + text.slice(1) : text);
  } catch (e) {
    console.error(yellow(`⚠ Bỏ qua data/${f}: file không phải JSON hợp lệ (${e.message}). Chạy npm run check để xem lỗi.`));
    continue;
  }
  for (const it of items) {
    if (!it) continue;
    const id = it.props.id?.value;
    const label = it.props.tu?.value ?? it.props.tieu_de?.value ?? it.props.tinh_huong?.value;
    if (typeof id !== 'string' || !wanted.has(id)) continue;
    if (found.has(id)) {
      console.error(yellow(`⚠ id "${id}" có ở cả data/${found.get(id)} và data/${f}; chỉ sửa ở file đầu. Chạy npm run check để xem lỗi trùng id.`));
      continue;
    }
    found.set(id, f);
    const dd = it.props.da_duyet;
    if (dd?.value === true) { already.push(id); continue; }

    const edits = [];
    const notes = [];
    if (dd) {
      edits.push({ start: dd.valueStart, end: dd.valueEnd, text: 'true' });
      notes.push(`da_duyet: ${JSON.stringify(dd.value)} → true`);
    }
    const cn = it.props.cap_nhat;
    if (cn) {
      if (cn.value !== date) {
        edits.push({ start: cn.valueStart, end: cn.valueEnd, text: JSON.stringify(date) });
        notes.push(`cap_nhat: ${JSON.stringify(cn.value)} → "${date}"`);
      }
    }
    // Thiếu trường nào thì chèn ngay sau thuộc tính cuối cùng, cùng thụt lề với các thuộc tính khác.
    const missing = [];
    if (!dd) missing.push(`"da_duyet": true`);
    if (!cn) missing.push(`"cap_nhat": "${date}"`);
    if (missing.length) {
      const props = Object.values(it.props).sort((a, b) => a.valueEnd - b.valueEnd);
      const last = props[props.length - 1];
      const lineStart = text.lastIndexOf('\n', last.keyStart) + 1;
      const multiline = lineStart > it.start;
      const indent = multiline ? text.slice(lineStart, last.keyStart) : ' ';
      const eol = text[lineStart - 2] === '\r' ? '\r\n' : '\n';
      const sep = multiline ? `,${eol}${indent}` : ', ';
      edits.push({ start: last.valueEnd, end: last.valueEnd, text: sep + missing.join(sep) });
      notes.push(`thêm ${missing.join(', ')}`);
    }
    if (!fileEdits.has(f)) fileEdits.set(f, []);
    fileEdits.get(f).push(...edits);
    changes.push({ file: f, id, tu: label, notes });
  }
}

const notFound = ids.filter((id) => !found.has(id));

/* ---------- Báo cáo ---------- */
console.log(bold(`\nĐánh dấu đã duyệt: ${ids.length} id, ngày ${date}${dryRun ? ' (chạy thử, chưa sửa file nào)' : ''}`));
for (const ch of changes) {
  console.log(`  ${green('✓')} ${ch.id}${ch.tu ? ` (${ch.tu})` : ''}  data/${ch.file}: ${ch.notes.join('; ')}`);
}
if (already.length) console.log(`  · Đã duyệt sẵn, không đổi: ${already.join(', ')}`);
if (notFound.length) console.log(yellow(`  ⚠ Không tìm thấy: ${notFound.join(', ')}`));
if (fixes.length) console.log(`  · Mục "Cần sửa" (không đổi cờ, cần sửa nội dung trước): ${fixes.join(', ')}`);

if (!changes.length) {
  console.log('\nKhông có gì để sửa.\n');
  process.exit(notFound.length ? 1 : 0);
}
if (dryRun) {
  console.log(`\nSẽ sửa ${changes.length} mục trong ${fileEdits.size} file. Bỏ --thu để sửa thật.\n`);
  process.exit(0);
}

for (const [f, edits] of fileEdits) {
  const path = join(DATA_DIR, f);
  let text = readFileSync(path, 'utf8');
  const bom = text.charCodeAt(0) === 0xfeff ? 1 : 0;
  // Vị trí đã tính trên văn bản đã thay BOM bằng một khoảng trắng, nên độ dài không đổi.
  for (const e of edits.sort((a, b) => b.start - a.start)) {
    text = text.slice(0, e.start) + e.text + text.slice(e.end);
  }
  if (bom && text.charCodeAt(0) !== 0xfeff) fail(`Lỗi nội bộ khi sửa data/${f}.`);
  writeFileSync(path, text);
}
console.log(green(`\nĐã sửa ${changes.length} mục trong ${fileEdits.size} file. Chạy lại kiểm tra:`));

/* ---------- Kiểm tra lại ---------- */
const check = spawnSync(process.execPath, [join(ROOT, 'scripts', 'build.mjs'), '--check'], { stdio: 'inherit' });
process.exit(check.status ?? 1);
