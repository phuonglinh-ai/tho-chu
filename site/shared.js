// Thợ Chữ · phần dùng chung cho website (trình duyệt) và scripts/build.mjs (Node).
// Không phụ thuộc thư viện nào. Mọi thông báo lỗi bằng tiếng Việt.

/** Chuẩn hóa chuỗi tìm kiếm: chữ thường, bỏ dấu, đ → d, gộp khoảng trắng. */
export function normalize(str) {
  return String(str ?? '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/đ/g, 'd')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Khoảng cách Levenshtein đơn giản, dùng gợi ý mục gần giống. */
export function levenshtein(a, b) {
  if (a === b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    for (let j = 1; j <= b.length; j++) {
      cur[j] = Math.min(
        prev[j] + 1,
        cur[j - 1] + 1,
        prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)
      );
    }
    prev = cur;
  }
  return prev[b.length];
}

export const MUC_DO = {
  nhe: 'Nhẹ hơn',
  trung_tinh: 'Tương đương',
  manh: 'Mạnh hơn',
};

export const LOAI = { tu: 'từ', cum_tu: 'cụm từ' };

const SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const DATE = /^\d{4}-\d{2}-\d{2}$/;

function typeName(v) {
  if (v === null) return 'null';
  if (Array.isArray(v)) return 'mảng';
  return { string: 'chuỗi', number: 'số', boolean: 'true/false', object: 'đối tượng' }[typeof v] || typeof v;
}

/**
 * Kiểm tra một mục theo schema (schema/entry.schema.json).
 * Trả về mảng lỗi dạng { truong, loi }; mảng rỗng nghĩa là hợp lệ.
 */
export function validateEntry(entry) {
  const errors = [];
  const err = (truong, loi) => errors.push({ truong, loi });

  const isObj = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);

  const checkKeys = (obj, path, allowed) => {
    for (const k of Object.keys(obj)) {
      if (!allowed.includes(k)) {
        err(path ? `${path}.${k}` : k, `trường lạ, không có trong schema (các trường hợp lệ: ${allowed.join(', ')}). Kiểm tra lỗi gõ tên trường.`);
      }
    }
  };

  const str = (obj, key, path, required) => {
    const p = path ? `${path}.${key}` : key;
    if (!(key in obj)) {
      if (required) err(p, 'thiếu trường bắt buộc.');
      return false;
    }
    const v = obj[key];
    if (typeof v !== 'string') { err(p, `phải là chuỗi, đang là ${typeName(v)}.`); return false; }
    if (!v.trim()) { err(p, 'không được để trống.'); return false; }
    return true;
  };

  const arr = (obj, key, path, required, minItems = 0) => {
    const p = path ? `${path}.${key}` : key;
    if (!(key in obj)) {
      if (required) err(p, 'thiếu trường bắt buộc.');
      return null;
    }
    const v = obj[key];
    if (!Array.isArray(v)) { err(p, `phải là mảng, đang là ${typeName(v)}.`); return null; }
    if (v.length < minItems) { err(p, `phải có ít nhất ${minItems} phần tử.`); return null; }
    return v;
  };

  const strArray = (obj, key, path, { minItems = 0, pattern, patternMsg, unique } = {}) => {
    const list = arr(obj, key, path, false, minItems);
    if (!list) return;
    const p = path ? `${path}.${key}` : key;
    const seen = new Set();
    list.forEach((v, i) => {
      if (typeof v !== 'string') return err(`${p}[${i}]`, `phải là chuỗi, đang là ${typeName(v)}.`);
      if (!v.trim()) return err(`${p}[${i}]`, 'không được để trống.');
      if (pattern && !pattern.test(v)) err(`${p}[${i}]`, patternMsg);
      if (unique) {
        if (seen.has(v)) err(`${p}[${i}]`, `giá trị "${v}" bị lặp.`);
        seen.add(v);
      }
    });
  };

  if (!isObj(entry)) {
    err('(cả mục)', `mỗi mục phải là một đối tượng { ... }, đang là ${typeName(entry)}.`);
    return errors;
  }

  checkKeys(entry, '', ['id', 'tu', 'loai', 'tu_loai', 'linh_vuc', 'nghia', 'lien_quan', 'da_duyet', 'cap_nhat']);

  if (str(entry, 'id', '', true) && !SLUG.test(entry.id)) {
    err('id', `"${entry.id}" không hợp lệ: chỉ dùng chữ thường không dấu, số và dấu "-" (ví dụ "gay-kho-khan").`);
  }
  str(entry, 'tu', '', true);

  if (!('loai' in entry)) err('loai', 'thiếu trường bắt buộc.');
  else if (!['tu', 'cum_tu'].includes(entry.loai)) err('loai', `phải là "tu" hoặc "cum_tu", đang là ${JSON.stringify(entry.loai)}.`);

  if ('tu_loai' in entry) str(entry, 'tu_loai', '', false);
  strArray(entry, 'linh_vuc', '', { unique: true });

  const nghia = arr(entry, 'nghia', '', true, 1);
  if (nghia) {
    nghia.forEach((n, i) => {
      const np = `nghia[${i}]`;
      if (!isObj(n)) return err(np, `phải là đối tượng, đang là ${typeName(n)}.`);
      checkKeys(n, np, ['dinh_nghia', 'nhom', 'goi_y', 'luu_y', 'trai_nghia']);
      str(n, 'dinh_nghia', np, true);

      const nhom = arr(n, 'nhom', np, true, 1);
      if (nhom) {
        nhom.forEach((g, j) => {
          const gp = `${np}.nhom[${j}]`;
          if (!isObj(g)) return err(gp, `phải là đối tượng, đang là ${typeName(g)}.`);
          checkKeys(g, gp, ['ten', 'muc_do', 'muc']);
          str(g, 'ten', gp, true);
          if ('muc_do' in g && !(g.muc_do in MUC_DO)) {
            err(`${gp}.muc_do`, `phải là "nhe", "trung_tinh" hoặc "manh" (hoặc bỏ trường này), đang là ${JSON.stringify(g.muc_do)}.`);
          }
          const muc = arr(g, 'muc', gp, true, 1);
          if (muc) {
            muc.forEach((m, k) => {
              const mp = `${gp}.muc[${k}]`;
              if (!isObj(m)) return err(mp, `phải là đối tượng, đang là ${typeName(m)}.`);
              checkKeys(m, mp, ['tu', 'sac_thai', 'vi_du']);
              str(m, 'tu', mp, true);
              str(m, 'sac_thai', mp, true);
              if ('vi_du' in m) str(m, 'vi_du', mp, false);
            });
          }
        });
      }

      const goiY = arr(n, 'goi_y', np, false);
      if (goiY) {
        goiY.forEach((gy, j) => {
          const gp = `${np}.goi_y[${j}]`;
          if (!isObj(gy)) return err(gp, `phải là đối tượng, đang là ${typeName(gy)}.`);
          checkKeys(gy, gp, ['muc_dich', 'nen_dung']);
          str(gy, 'muc_dich', gp, true);
          if (!('nen_dung' in gy)) err(`${gp}.nen_dung`, 'thiếu trường bắt buộc.');
          else strArray(gy, 'nen_dung', gp, { minItems: 1 });
        });
      }

      strArray(n, 'luu_y', np);

      const trai = arr(n, 'trai_nghia', np, false);
      if (trai) {
        trai.forEach((t, j) => {
          const tp = `${np}.trai_nghia[${j}]`;
          if (!isObj(t)) return err(tp, `phải là đối tượng { "tu": ... }, đang là ${typeName(t)}.`);
          checkKeys(t, tp, ['tu', 'ghi_chu']);
          str(t, 'tu', tp, true);
          if ('ghi_chu' in t) str(t, 'ghi_chu', tp, false);
        });
      }
    });
  }

  strArray(entry, 'lien_quan', '', {
    pattern: SLUG,
    patternMsg: 'phải là id của một mục (chữ thường không dấu, nối bằng "-").',
    unique: true,
  });

  if (!('da_duyet' in entry)) err('da_duyet', 'thiếu trường bắt buộc (dữ liệu chưa rà soát thì ghi false).');
  else if (typeof entry.da_duyet !== 'boolean') err('da_duyet', `phải là true hoặc false (không có ngoặc kép), đang là ${JSON.stringify(entry.da_duyet)}.`);

  if ('cap_nhat' in entry && str(entry, 'cap_nhat', '', false)) {
    const ok = DATE.test(entry.cap_nhat) && !Number.isNaN(Date.parse(entry.cap_nhat + 'T00:00:00Z'));
    if (!ok) err('cap_nhat', `phải là ngày dạng YYYY-MM-DD (ví dụ "2026-12-09"), đang là "${entry.cap_nhat}".`);
  }

  return errors;
}

/**
 * Cảnh báo trong phạm vi một mục (không làm thất bại build).
 * Chỉ gọi khi mục đã hợp lệ. Trả về mảng { truong, loi }.
 */
export function entryWarnings(entry) {
  const warnings = [];
  entry.nghia.forEach((n, i) => {
    const synonyms = new Map();
    n.nhom.forEach((g, j) => {
      g.muc.forEach((m, k) => {
        const p = `nghia[${i}].nhom[${j}].muc[${k}]`;
        if (m.sac_thai.trim().length < 10) {
          warnings.push({ truong: `${p}.sac_thai`, loi: `mô tả sắc thái của "${m.tu}" quá ngắn ("${m.sac_thai}"), nên ghi cụ thể hơn.` });
        }
        synonyms.set(normalize(m.tu), m.tu);
      });
    });
    (n.trai_nghia || []).forEach((t, j) => {
      if (synonyms.has(normalize(t.tu))) {
        warnings.push({ truong: `nghia[${i}].trai_nghia[${j}]`, loi: `"${t.tu}" vừa nằm trong nhóm đồng nghĩa vừa nằm trong trái nghĩa của cùng một nghĩa.` });
      }
    });
  });
  return warnings;
}

/** Tạo chỉ mục tìm kiếm từ danh sách mục đã hợp lệ (không gồm trai_nghia). */
export function buildSearchIndex(entries) {
  const index = [];
  const seen = new Set();
  for (const e of entries) {
    const k = normalize(e.tu);
    index.push({ k, id: e.id, t: 'chinh' });
    seen.add(`${k}|${e.id}`);
  }
  for (const e of entries) {
    e.nghia.forEach((n, i) => {
      n.nhom.forEach((g) => {
        g.muc.forEach((m) => {
          const k = normalize(m.tu);
          const key = `${k}|${e.id}`;
          if (seen.has(key)) return;
          seen.add(key);
          index.push({ k, id: e.id, t: 'trong', tu: m.tu, nhom: g.ten, nghia: i });
        });
      });
    });
  }
  return index;
}

/* ---------- Chính tả & dễ nhầm (data/chinh-ta/*.json) ---------- */

/** Các loại mục chính tả. */
export const DANG = {
  nham_nghia: 'Dễ nhầm nghĩa',
  chinh_ta: 'Lỗi chính tả',
  han_viet: 'Hán Việt',
  hieu_sai: 'Hiểu sai nghĩa',
};

/** Các nhãn lỗi gợi ý (không bắt buộc dùng đúng danh sách này). */
export const NHAN_GOI_Y = ['hỏi/ngã', 's/x', 'ch/tr', 'd/gi/r', 'l/n', 'n/ng', 'c/t', 'i/y', 'vần', 'từ láy', 'Hán Việt', 'viết hoa'];

/** Khóa so khớp giữ nguyên dấu: chữ thường, NFC, gộp khoảng trắng. Dùng để nhận ra cách viết sai. */
export function exactKey(str) {
  return String(str ?? '').normalize('NFC').toLowerCase().replace(/\s+/g, ' ').trim();
}

/** id dành riêng cho đường dẫn #/ct/tim/..., không dùng làm id mục. */
const RESERVED_IDS = ['tim'];

/**
 * Kiểm tra một mục chính tả theo schema/chinh-ta.schema.json.
 * Trả về mảng lỗi dạng { truong, loi }; mảng rỗng nghĩa là hợp lệ.
 */
export function validateChinhTa(entry) {
  const errors = [];
  const err = (truong, loi) => errors.push({ truong, loi });
  const isObj = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
  const checkKeys = (obj, path, allowed) => {
    for (const k of Object.keys(obj)) {
      if (!allowed.includes(k)) err(path ? `${path}.${k}` : k, `trường lạ, không có trong schema (các trường hợp lệ: ${allowed.join(', ')}). Kiểm tra lỗi gõ tên trường.`);
    }
  };
  const str = (obj, key, path, required) => {
    const p = path ? `${path}.${key}` : key;
    if (!(key in obj)) { if (required) err(p, 'thiếu trường bắt buộc.'); return false; }
    const v = obj[key];
    if (typeof v !== 'string') { err(p, `phải là chuỗi, đang là ${typeName(v)}.`); return false; }
    if (!v.trim()) { err(p, 'không được để trống.'); return false; }
    return true;
  };
  const arr = (obj, key, path, required, minItems = 0, why = '') => {
    const p = path ? `${path}.${key}` : key;
    if (!(key in obj)) { if (required) err(p, `thiếu trường bắt buộc${why}.`); return null; }
    const v = obj[key];
    if (!Array.isArray(v)) { err(p, `phải là mảng, đang là ${typeName(v)}.`); return null; }
    if (v.length < minItems) { err(p, `phải có ít nhất ${minItems} phần tử${why}.`); return null; }
    return v;
  };
  const strArray = (obj, key, path, { pattern, patternMsg } = {}) => {
    const list = arr(obj, key, path, false);
    if (!list) return;
    const p = path ? `${path}.${key}` : key;
    const seen = new Set();
    list.forEach((v, i) => {
      if (typeof v !== 'string') return err(`${p}[${i}]`, `phải là chuỗi, đang là ${typeName(v)}.`);
      if (!v.trim()) return err(`${p}[${i}]`, 'không được để trống.');
      if (pattern && !pattern.test(v)) err(`${p}[${i}]`, patternMsg);
      if (seen.has(v)) err(`${p}[${i}]`, `giá trị "${v}" bị lặp.`);
      seen.add(v);
    });
  };

  if (!isObj(entry)) {
    err('(cả mục)', `mỗi mục phải là một đối tượng { ... }, đang là ${typeName(entry)}.`);
    return errors;
  }

  checkKeys(entry, '', ['id', 'dang', 'tieu_de', 'nhan', 'tom_tat', 'dung', 'sai', 'hieu_nham', 'giai_thich', 'meo_nho', 'chuan', 'lien_quan', 'da_duyet', 'cap_nhat']);

  if (str(entry, 'id', '', true)) {
    if (!SLUG.test(entry.id)) err('id', `"${entry.id}" không hợp lệ: chỉ dùng chữ thường không dấu, số và dấu "-" (ví dụ "khoi-day").`);
    else if (RESERVED_IDS.includes(entry.id)) err('id', `"${entry.id}" là từ dành riêng cho đường dẫn của website, hãy đặt id khác (ví dụ "${entry.id}-1").`);
  }

  const dangOk = 'dang' in entry && entry.dang in DANG;
  if (!('dang' in entry)) err('dang', 'thiếu trường bắt buộc.');
  else if (!dangOk) err('dang', `phải là ${Object.keys(DANG).map((k) => `"${k}"`).join(', ')}, đang là ${JSON.stringify(entry.dang)}.`);

  str(entry, 'tieu_de', '', true);
  strArray(entry, 'nhan', '');
  str(entry, 'tom_tat', '', true);

  const nham = entry.dang === 'nham_nghia';
  const hieu = entry.dang === 'hieu_sai';
  const canNghia = nham || hieu;
  const dung = arr(entry, 'dung', '', true, nham ? 2 : 1, nham ? ' (mục dễ nhầm cần ít nhất 2 từ để phân biệt)' : '');
  if (dung) {
    dung.forEach((d, i) => {
      const p = `dung[${i}]`;
      if (!isObj(d)) return err(p, `phải là đối tượng { "tu": ... }, đang là ${typeName(d)}.`);
      checkKeys(d, p, ['tu', 'giai_nghia', 'vi_du', 'han', 'yeu_to']);
      str(d, 'tu', p, true);
      if (canNghia && !('giai_nghia' in d)) err(`${p}.giai_nghia`, `thiếu trường bắt buộc (${nham ? 'mục dễ nhầm phải giải nghĩa từng từ' : 'mục hiểu sai nghĩa phải ghi nghĩa đúng'}).`);
      else if ('giai_nghia' in d) str(d, 'giai_nghia', p, false);
      if ('vi_du' in d) str(d, 'vi_du', p, false);
      if ('han' in d) str(d, 'han', p, false);
      const yt = arr(d, 'yeu_to', p, false, 1);
      if (yt) {
        yt.forEach((y, j) => {
          const yp = `${p}.yeu_to[${j}]`;
          if (!isObj(y)) return err(yp, `phải là đối tượng { "chu": ..., "nghia": ... }, đang là ${typeName(y)}.`);
          checkKeys(y, yp, ['chu', 'han', 'nghia', 'nham']);
          str(y, 'chu', yp, true);
          if ('han' in y) str(y, 'han', yp, false);
          str(y, 'nghia', yp, true);
          if ('nham' in y) str(y, 'nham', yp, false);
        });
      }
    });
    if (hieu && !dung.some((d) => isObj(d) && Array.isArray(d.yeu_to) && d.yeu_to.length)) {
      err('dung', 'mục hiểu sai nghĩa phải có "yeu_to" giải nghĩa từng tiếng ở ít nhất một từ.');
    }
  }

  const canSai = dangOk && !nham && !hieu;
  const sai = arr(entry, 'sai', '', canSai, 1, canSai ? ' (mục lỗi chính tả, Hán Việt phải ghi cách viết sai hay gặp)' : '');
  if (sai) {
    sai.forEach((s, i) => {
      const p = `sai[${i}]`;
      if (!isObj(s)) return err(p, `phải là đối tượng { "tu": ... }, đang là ${typeName(s)}.`);
      checkKeys(s, p, ['tu', 'ghi_chu']);
      str(s, 'tu', p, true);
      if ('ghi_chu' in s) str(s, 'ghi_chu', p, false);
    });
  }

  const hn = arr(entry, 'hieu_nham', '', hieu, 1, hieu ? ' (mục hiểu sai nghĩa phải ghi cách hiểu sai hay gặp)' : '');
  if (hn) {
    hn.forEach((h, i) => {
      const p = `hieu_nham[${i}]`;
      if (!isObj(h)) return err(p, `phải là đối tượng { "cach_hieu": ... }, đang là ${typeName(h)}.`);
      checkKeys(h, p, ['cach_hieu', 'ghi_chu']);
      str(h, 'cach_hieu', p, true);
      if ('ghi_chu' in h) str(h, 'ghi_chu', p, false);
    });
  }

  strArray(entry, 'giai_thich', '');
  if ('meo_nho' in entry) str(entry, 'meo_nho', '', false);
  if ('chuan' in entry) str(entry, 'chuan', '', false);

  strArray(entry, 'lien_quan', '', {
    pattern: SLUG,
    patternMsg: 'phải là id của một mục (chữ thường không dấu, nối bằng "-").',
  });

  if (!('da_duyet' in entry)) err('da_duyet', 'thiếu trường bắt buộc (dữ liệu chưa rà soát thì ghi false).');
  else if (typeof entry.da_duyet !== 'boolean') err('da_duyet', `phải là true hoặc false (không có ngoặc kép), đang là ${JSON.stringify(entry.da_duyet)}.`);

  if ('cap_nhat' in entry && str(entry, 'cap_nhat', '', false)) {
    const ok = DATE.test(entry.cap_nhat) && !Number.isNaN(Date.parse(entry.cap_nhat + 'T00:00:00Z'));
    if (!ok) err('cap_nhat', `phải là ngày dạng YYYY-MM-DD (ví dụ "2026-12-09"), đang là "${entry.cap_nhat}".`);
  }
  return errors;
}

/** Kiểm tra chéo trong một mục chính tả đã hợp lệ. Trả về { loi: [...], canh_bao: [...] }. */
export function chinhTaIssues(entry) {
  const loi = [];
  const canh_bao = [];
  const right = new Map(entry.dung.map((d) => [exactKey(d.tu), d.tu]));
  (entry.sai || []).forEach((s, i) => {
    if (right.has(exactKey(s.tu))) loi.push({ truong: `sai[${i}]`, loi: `"${s.tu}" vừa nằm trong "dung" vừa nằm trong "sai".` });
  });
  entry.dung.forEach((d, i) => {
    if (d.giai_nghia && d.giai_nghia.trim().length < 10) canh_bao.push({ truong: `dung[${i}].giai_nghia`, loi: `giải nghĩa của "${d.tu}" quá ngắn, nên ghi cụ thể hơn.` });
  });
  if (entry.tom_tat.trim().length < 10) canh_bao.push({ truong: 'tom_tat', loi: 'tóm tắt quá ngắn, nên ghi rõ quy tắc (ví dụ: Viết "khơi dậy", không viết "khơi dạy").' });
  if (entry.dang === 'han_viet' && !entry.dung.some((d) => d.yeu_to?.length)) {
    canh_bao.push({ truong: 'dung', loi: 'mục Hán Việt nên có "yeu_to" giải nghĩa từng tiếng.' });
  }
  if (entry.dang === 'hieu_sai' && !entry.dung.some((d) => d.yeu_to?.some((y) => y.nham))) {
    canh_bao.push({ truong: 'dung', loi: 'mục hiểu sai nghĩa nên ghi "nham" ở tiếng hay bị hiểu nhầm (trong "yeu_to").' });
  }
  return { loi, canh_bao };
}

/** Bộ so sánh theo thứ tự chữ cái tiếng Việt. */
export const collator = new Intl.Collator('vi', { sensitivity: 'base' });

/** Chữ cái đầu theo bảng chữ cái tiếng Việt (giữ Ă Â Đ Ê Ô Ơ Ư, bỏ dấu thanh). */
export function firstLetter(word) {
  const ch = String(word).trim().charAt(0);
  if (!ch) return '#';
  if (ch === 'đ' || ch === 'Đ') return 'Đ';
  const parts = ch.normalize('NFD');
  const base = parts[0];
  // giữ dấu mũ (̂), dấu trăng (̆), dấu móc (̛)
  const keep = [...parts.slice(1)].filter((c) => c === '̂' || c === '̆' || c === '̛').join('');
  const letter = (base + keep).normalize('NFC').toUpperCase();
  return /\p{L}/u.test(letter) ? letter : '#';
}

export const ALPHABET = ['A', 'Ă', 'Â', 'B', 'C', 'D', 'Đ', 'E', 'Ê', 'G', 'H', 'I', 'K', 'L', 'M', 'N', 'O', 'Ô', 'Ơ', 'P', 'Q', 'R', 'S', 'T', 'U', 'Ư', 'V', 'X', 'Y'];

/* ---------- Lời Tử tế (data/loi-tu-te/*.json) ---------- */

/** File danh sách chủ đề trong data/loi-tu-te/; các file .json còn lại là tình huống. */
export const LTT_CHU_DE_FILE = 'chu-de.json';

/** id dành riêng cho đường dẫn #/ltt/tim/... và #/ltt/chu-de/..., không dùng làm id mục. */
const LTT_RESERVED_IDS = ['tim', 'chu-de'];

/** Tách lời đáp thành các phần: chữ thường, chỗ cần điền [ ... ] và lời dẫn hành động ( ... ). */
export function loiDapParts(text) {
  const parts = [];
  const re = /\[[^\]]+\]|\([^)]+\)/g;
  let last = 0;
  let m;
  while ((m = re.exec(text))) {
    if (m.index > last) parts.push({ t: 'text', s: text.slice(last, m.index) });
    parts.push({ t: m[0][0] === '[' ? 'slot' : 'cue', s: m[0] });
    last = m.index + m[0].length;
  }
  if (last < text.length) parts.push({ t: 'text', s: text.slice(last) });
  return parts;
}

/** Chữ để sao chép: bỏ lời dẫn hành động trong ngoặc tròn, giữ chỗ cần điền [ ... ]. */
export function loiDapCopy(text) {
  return loiDapParts(text).filter((p) => p.t !== 'cue').map((p) => p.s).join('').replace(/\s+/g, ' ').trim();
}

/**
 * Kiểm tra danh sách chủ đề (data/loi-tu-te/chu-de.json): một mảng { id, ten, mo_ta? }, thứ tự trong mảng là thứ tự hiển thị.
 * Trả về mảng lỗi dạng { truong, loi }.
 */
export function validateChuDe(list) {
  const errors = [];
  const err = (truong, loi) => errors.push({ truong, loi });
  if (!Array.isArray(list)) {
    err('(cả file)', `phải là một mảng [ ... ] các chủ đề, đang là ${typeName(list)}.`);
    return errors;
  }
  if (!list.length) err('(cả file)', 'chưa có chủ đề nào.');
  const seen = new Map();
  list.forEach((c, i) => {
    const p = `[${i}]`;
    if (c === null || typeof c !== 'object' || Array.isArray(c)) return err(p, `mỗi chủ đề phải là đối tượng { "id": ..., "ten": ... }, đang là ${typeName(c)}.`);
    for (const k of Object.keys(c)) {
      if (!['id', 'ten', 'mo_ta'].includes(k)) err(`${p}.${k}`, 'trường lạ, không có trong schema (các trường hợp lệ: id, ten, mo_ta). Kiểm tra lỗi gõ tên trường.');
    }
    if (typeof c.id !== 'string' || !SLUG.test(c.id)) err(`${p}.id`, `${'id' in c ? `"${c.id}" không hợp lệ` : 'thiếu trường bắt buộc'}: chỉ dùng chữ thường không dấu, số và dấu "-" (ví dụ "tiep-nhan-chi-trich").`);
    else if (seen.has(c.id)) err(`${p}.id`, `trùng id với chủ đề [${seen.get(c.id)}].`);
    else seen.set(c.id, i);
    if (typeof c.ten !== 'string' || !c.ten.trim()) err(`${p}.ten`, 'thiếu tên chủ đề (chuỗi, không để trống).');
    if ('mo_ta' in c && (typeof c.mo_ta !== 'string' || !c.mo_ta.trim())) err(`${p}.mo_ta`, 'phải là chuỗi, không để trống (hoặc bỏ trường này).');
  });
  return errors;
}

/**
 * Kiểm tra một tình huống theo schema/loi-tu-te.schema.json.
 * chuDeIds: tập id chủ đề hợp lệ (bỏ qua nếu không truyền, ví dụ khi xem trước một file lẻ).
 * Trả về mảng lỗi dạng { truong, loi }.
 */
export function validateLoiTuTe(entry, chuDeIds) {
  const errors = [];
  const err = (truong, loi) => errors.push({ truong, loi });
  const isObj = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
  const str = (obj, key, required) => {
    if (!(key in obj)) { if (required) err(key, 'thiếu trường bắt buộc.'); return false; }
    const v = obj[key];
    if (typeof v !== 'string') { err(key, `phải là chuỗi, đang là ${typeName(v)}.`); return false; }
    if (!v.trim()) { err(key, 'không được để trống.'); return false; }
    return true;
  };
  const strArray = (key, pattern, patternMsg) => {
    if (!(key in entry)) return;
    const list = entry[key];
    if (!Array.isArray(list)) return err(key, `phải là mảng, đang là ${typeName(list)}.`);
    const seen = new Set();
    list.forEach((v, i) => {
      if (typeof v !== 'string') return err(`${key}[${i}]`, `phải là chuỗi, đang là ${typeName(v)}.`);
      if (!v.trim()) return err(`${key}[${i}]`, 'không được để trống.');
      if (pattern && !pattern.test(v)) err(`${key}[${i}]`, patternMsg);
      if (seen.has(v)) err(`${key}[${i}]`, `giá trị "${v}" bị lặp.`);
      seen.add(v);
    });
  };
  const score = (obj, key, path) => {
    const v = obj[key];
    if (typeof v !== 'number' || !Number.isInteger(v) || v < 0 || v > 100) {
      err(path, `phải là số nguyên từ 0 đến 100 (không có dấu % hay ngoặc kép), đang là ${JSON.stringify(v)}.`);
    }
  };

  if (!isObj(entry)) {
    err('(cả mục)', `mỗi tình huống phải là một đối tượng { ... }, đang là ${typeName(entry)}.`);
    return errors;
  }
  const allowed = ['id', 'tinh_huong', 'chu_de', 'boi_canh', 'cam_xuc', 'nguy_co', 'muc_xoa_diu', 'loi_dap', 'lien_quan', 'da_duyet', 'cap_nhat'];
  for (const k of Object.keys(entry)) {
    if (!allowed.includes(k)) err(k, `trường lạ, không có trong schema (các trường hợp lệ: ${allowed.join(', ')}). Kiểm tra lỗi gõ tên trường.`);
  }

  if (str(entry, 'id', true)) {
    if (!SLUG.test(entry.id)) err('id', `"${entry.id}" không hợp lệ: chỉ dùng chữ thường không dấu, số và dấu "-" (ví dụ "ltt-101").`);
    else if (LTT_RESERVED_IDS.includes(entry.id)) err('id', `"${entry.id}" là từ dành riêng cho đường dẫn của website, hãy đặt id khác.`);
  }
  str(entry, 'tinh_huong', true);
  if (str(entry, 'chu_de', true) && chuDeIds && !chuDeIds.has(entry.chu_de)) {
    err('chu_de', `không có chủ đề nào có id "${entry.chu_de}" trong data/loi-tu-te/${LTT_CHU_DE_FILE}.`);
  }
  strArray('boi_canh');

  if ('cam_xuc' in entry) str(entry, 'cam_xuc', false);
  if ('nguy_co' in entry) {
    const n = entry.nguy_co;
    if (!isObj(n)) err('nguy_co', `phải là đối tượng { "muc": 70, "ghi_chu": "..." }, đang là ${typeName(n)}.`);
    else {
      for (const k of Object.keys(n)) if (!['muc', 'ghi_chu'].includes(k)) err(`nguy_co.${k}`, 'trường lạ (các trường hợp lệ: muc, ghi_chu).');
      if (!('muc' in n)) err('nguy_co.muc', 'thiếu trường bắt buộc.');
      else score(n, 'muc', 'nguy_co.muc');
      if ('ghi_chu' in n && (typeof n.ghi_chu !== 'string' || !n.ghi_chu.trim())) err('nguy_co.ghi_chu', 'phải là chuỗi, không để trống (hoặc bỏ trường này).');
    }
  }
  if (!('cam_xuc' in entry) && !('nguy_co' in entry)) err('cam_xuc', 'thiếu trường bắt buộc (cần "cam_xuc", hoặc "nguy_co" với tình huống khen).');

  if (!('muc_xoa_diu' in entry)) err('muc_xoa_diu', 'thiếu trường bắt buộc.');
  else score(entry, 'muc_xoa_diu', 'muc_xoa_diu');

  if (str(entry, 'loi_dap', true)) {
    const open = (entry.loi_dap.match(/\[/g) || []).length;
    const close = (entry.loi_dap.match(/\]/g) || []).length;
    if (open !== close) err('loi_dap', 'số ngoặc vuông [ ] không khớp: chỗ cần điền phải viết dạng [Tên dự án].');
    const po = (entry.loi_dap.match(/\(/g) || []).length;
    const pc = (entry.loi_dap.match(/\)/g) || []).length;
    if (po !== pc) err('loi_dap', 'số ngoặc tròn ( ) không khớp: lời dẫn hành động phải viết dạng (Nhắn tin).');
  }

  strArray('lien_quan', SLUG, 'phải là id của một mục (chữ thường không dấu, nối bằng "-").');

  if (!('da_duyet' in entry)) err('da_duyet', 'thiếu trường bắt buộc (dữ liệu chưa rà soát thì ghi false).');
  else if (typeof entry.da_duyet !== 'boolean') err('da_duyet', `phải là true hoặc false (không có ngoặc kép), đang là ${JSON.stringify(entry.da_duyet)}.`);

  if ('cap_nhat' in entry && str(entry, 'cap_nhat', false)) {
    const ok = DATE.test(entry.cap_nhat) && !Number.isNaN(Date.parse(entry.cap_nhat + 'T00:00:00Z'));
    if (!ok) err('cap_nhat', `phải là ngày dạng YYYY-MM-DD (ví dụ "2026-12-09"), đang là "${entry.cap_nhat}".`);
  }
  return errors;
}

/** Cảnh báo cho một tình huống đã hợp lệ. */
export function loiTuTeWarnings(entry) {
  const out = [];
  if (!loiDapCopy(entry.loi_dap)) out.push({ truong: 'loi_dap', loi: 'lời đáp chỉ có lời dẫn trong ngoặc tròn, không có câu nói nào để sao chép.' });
  return out;
}

/* ---------- Tiếng Việt giàu đẹp (data/giau-dep/*.json) ---------- */

/** Các dạng mục của phần Tiếng Việt giàu đẹp (để ngỏ, sau này thêm dạng mới ở đây). */
export const DANG_GD = {
  da_nghia: 'Từ đa nghĩa',
};

/** id dành riêng cho đường dẫn #/gd/tim/..., không dùng làm id mục. */
const GD_RESERVED_IDS = ['tim'];

/**
 * Kiểm tra một mục Tiếng Việt giàu đẹp theo schema/giau-dep.schema.json.
 * Trả về mảng lỗi dạng { truong, loi }; mảng rỗng nghĩa là hợp lệ.
 */
export function validateGiauDep(entry) {
  const errors = [];
  const err = (truong, loi) => errors.push({ truong, loi });
  const isObj = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
  const join = (path, key) => (path ? `${path}.${key}` : key);
  const checkKeys = (obj, path, allowed) => {
    for (const k of Object.keys(obj)) {
      if (!allowed.includes(k)) err(join(path, k), `trường lạ, không có trong schema (các trường hợp lệ: ${allowed.join(', ')}). Kiểm tra lỗi gõ tên trường.`);
    }
  };
  const str = (obj, key, path, required) => {
    const p = join(path, key);
    if (!(key in obj)) { if (required) err(p, 'thiếu trường bắt buộc.'); return false; }
    const v = obj[key];
    if (typeof v !== 'string') { err(p, `phải là chuỗi, đang là ${typeName(v)}.`); return false; }
    if (!v.trim()) { err(p, 'không được để trống.'); return false; }
    return true;
  };
  const arr = (obj, key, path, required, minItems = 0, why = '') => {
    const p = join(path, key);
    if (!(key in obj)) { if (required) err(p, `thiếu trường bắt buộc${why}.`); return null; }
    const v = obj[key];
    if (!Array.isArray(v)) { err(p, `phải là mảng, đang là ${typeName(v)}.`); return null; }
    if (v.length < minItems) { err(p, `phải có ít nhất ${minItems} phần tử${why}.`); return null; }
    return v;
  };
  const strArray = (obj, key, path, { required = false, minItems = 0, pattern, patternMsg } = {}) => {
    const list = arr(obj, key, path, required, minItems);
    if (!list) return;
    const p = join(path, key);
    const seen = new Set();
    list.forEach((v, i) => {
      if (typeof v !== 'string') return err(`${p}[${i}]`, `phải là chuỗi, đang là ${typeName(v)}.`);
      if (!v.trim()) return err(`${p}[${i}]`, 'không được để trống.');
      if (pattern && !pattern.test(v)) err(`${p}[${i}]`, patternMsg);
      if (seen.has(v)) err(`${p}[${i}]`, `giá trị "${v}" bị lặp.`);
      seen.add(v);
    });
  };
  /** Một nghĩa (lớn hoặc con): định nghĩa, nhãn, mẫu kết hợp, ví dụ, câu ví dụ. */
  const sense = (n, p, big) => {
    if (!isObj(n)) return err(p, `phải là đối tượng, đang là ${typeName(n)}.`);
    checkKeys(n, p, big
      ? ['ten', 'dinh_nghia', 'tu_loai', 'nhan', 'mau', 'vi_du', 'cau', 'dong_nghia', 'phan_biet', 'nghia_con']
      : ['dinh_nghia', 'nhan', 'mau', 'vi_du', 'cau', 'dong_nghia']);
    if (big) str(n, 'ten', p, true);
    str(n, 'dinh_nghia', p, true);
    if (big && 'tu_loai' in n) str(n, 'tu_loai', p, false);
    strArray(n, 'nhan', p);
    if ('mau' in n) str(n, 'mau', p, false);
    const con = big ? arr(n, 'nghia_con', p, false, 2, ' (đã tách nghĩa con thì cần ít nhất 2; chỉ có một thì gộp vào nghĩa lớn)') : null;
    // Nghĩa lớn có nghĩa con thì ví dụ nằm ở nghĩa con; còn lại phải có ví dụ
    strArray(n, 'vi_du', p, { required: !con, minItems: con ? 0 : 1 });
    strArray(n, 'cau', p);
    strArray(n, 'dong_nghia', p);
    if (big && 'phan_biet' in n) str(n, 'phan_biet', p, false);
    if (con) con.forEach((c, j) => sense(c, `${p}.nghia_con[${j}]`, false));
  };
  /** Kết hợp cố định, thành ngữ: { <khoa>, giai_thich, nghia? }. */
  const phrases = (key, khoa, max) => {
    const list = arr(entry, key, '', false, 1);
    if (!list) return;
    list.forEach((x, i) => {
      const p = `${key}[${i}]`;
      if (!isObj(x)) return err(p, `phải là đối tượng { "${khoa}": ..., "giai_thich": ... }, đang là ${typeName(x)}.`);
      checkKeys(x, p, [khoa, 'giai_thich', 'nghia']);
      str(x, khoa, p, true);
      str(x, 'giai_thich', p, true);
      if ('nghia' in x && (!Number.isInteger(x.nghia) || x.nghia < 1 || (max && x.nghia > max))) {
        err(`${p}.nghia`, `phải là số thứ tự của một nghĩa lớn (1${max ? `–${max}` : ' trở lên'}, không có ngoặc kép), đang là ${JSON.stringify(x.nghia)}.`);
      }
    });
  };

  if (!isObj(entry)) {
    err('(cả mục)', `mỗi mục phải là một đối tượng { ... }, đang là ${typeName(entry)}.`);
    return errors;
  }
  checkKeys(entry, '', ['id', 'dang', 'tu', 'tu_loai', 'y_chung', 'nghia', 'ket_hop', 'thanh_ngu', 'luu_y', 'doi_chieu', 'lien_quan', 'da_duyet', 'cap_nhat']);

  if (str(entry, 'id', '', true)) {
    if (!SLUG.test(entry.id)) err('id', `"${entry.id}" không hợp lệ: chỉ dùng chữ thường không dấu, số và dấu "-" (ví dụ "gd-chiu").`);
    else if (GD_RESERVED_IDS.includes(entry.id)) err('id', `"${entry.id}" là từ dành riêng cho đường dẫn của website, hãy đặt id khác.`);
  }
  if (!('dang' in entry)) err('dang', 'thiếu trường bắt buộc.');
  else if (!(entry.dang in DANG_GD)) err('dang', `phải là ${Object.keys(DANG_GD).map((k) => `"${k}"`).join(', ')}, đang là ${JSON.stringify(entry.dang)}.`);

  str(entry, 'tu', '', true);
  if ('tu_loai' in entry) str(entry, 'tu_loai', '', false);
  if ('y_chung' in entry) str(entry, 'y_chung', '', false);

  const daNghia = entry.dang === 'da_nghia';
  const nghia = arr(entry, 'nghia', '', true, daNghia ? 2 : 1, daNghia ? ' (từ đa nghĩa cần ít nhất 2 nghĩa lớn)' : '');
  if (nghia) nghia.forEach((n, i) => sense(n, `nghia[${i}]`, true));
  const max = nghia ? nghia.length : 0;
  phrases('ket_hop', 'cum', max);
  phrases('thanh_ngu', 'cau', max);

  strArray(entry, 'luu_y', '');
  strArray(entry, 'doi_chieu', '');
  strArray(entry, 'lien_quan', '', {
    pattern: SLUG,
    patternMsg: 'phải là id của một mục (chữ thường không dấu, nối bằng "-").',
  });

  if (!('da_duyet' in entry)) err('da_duyet', 'thiếu trường bắt buộc (dữ liệu chưa rà soát thì ghi false).');
  else if (typeof entry.da_duyet !== 'boolean') err('da_duyet', `phải là true hoặc false (không có ngoặc kép), đang là ${JSON.stringify(entry.da_duyet)}.`);

  if ('cap_nhat' in entry && str(entry, 'cap_nhat', '', false)) {
    const ok = DATE.test(entry.cap_nhat) && !Number.isNaN(Date.parse(entry.cap_nhat + 'T00:00:00Z'));
    if (!ok) err('cap_nhat', `phải là ngày dạng YYYY-MM-DD (ví dụ "2026-12-09"), đang là "${entry.cap_nhat}".`);
  }
  return errors;
}

/** Cảnh báo cho một mục Tiếng Việt giàu đẹp đã hợp lệ. */
export function giauDepWarnings(entry) {
  const out = [];
  const seen = new Map();
  entry.nghia.forEach((n, i) => {
    if (n.dinh_nghia.trim().length < 10) out.push({ truong: `nghia[${i}].dinh_nghia`, loi: 'định nghĩa quá ngắn, nên ghi cụ thể hơn.' });
    const ex = [...(n.vi_du || []), ...(n.nghia_con || []).flatMap((c) => c.vi_du || [])];
    for (const v of ex) {
      const k = exactKey(v); // giữ dấu: "đánh đòn" khác "đánh đồn"
      if (seen.has(k) && seen.get(k) !== i) out.push({ truong: `nghia[${i}].vi_du`, loi: `ví dụ "${v}" đã có ở nghĩa ${seen.get(k) + 1}; một ví dụ chỉ nên minh họa một nghĩa.` });
      else seen.set(k, i);
    }
  });
  return out;
}
