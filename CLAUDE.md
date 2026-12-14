# CLAUDE.md: Thợ Chữ, website tra cứu từ đồng nghĩa tiếng Việt

## 0. Tên dự án (đã chốt)

**Thợ Chữ.** Tên giữ đúng như vậy, không thêm bớt chữ (không "Thợ Cả Chữ", "Nghệ Nhân Chữ"...): tinh thần khiêm tốn, nhã nhặn của người thợ làm nghề chữ.

- Dùng tên này cho `<title>`, tiêu đề trang, README, `manifest.webmanifest` (PWA).
- Mô tả "tra cứu từ đồng nghĩa theo sắc thái" chỉ là dòng giải thích phụ, không thay cho tên.
- **Repo:** https://github.com/phuonglinh-ai/tho-chu.git (nhánh `main`). Địa chỉ GitHub Pages dự kiến: https://phuonglinh-ai.github.io/tho-chu/ (website phải chạy được dưới đường dẫn con `/tho-chu/`, nên mọi đường dẫn tài nguyên đều là đường dẫn tương đối).
- **Deploy chính: Vercel** (chốt 2026-12-09, xem mục 7b). Địa chỉ Vercel: **https://thochu.vercel.app** (dự án Vercel đã kết nối repo, deploy thành công ngày 2026-12-09). GitHub Pages (mục 7) vẫn giữ làm phương án dự phòng.

### Slogan (đã chốt): *Gọt giũa từng con chữ*

Cách bố trí trên giao diện:

- **Đầu trang (header):** tên "Thợ Chữ" bằng Playfair Display in nghiêng; slogan nằm ngay dưới tên, cỡ nhỏ, chữ Inter màu xám nhạt. Trên điện thoại, khi đang xem trang chi tiết thì ẩn slogan để dành chỗ cho nội dung; ở danh mục và trên màn rộng thì luôn hiện.
- **Màn chào (chưa chọn mục nào, cột phải trên màn rộng hoặc khi mới mở trang):** tên lớn, slogan in nghiêng cỡ vừa bên dưới, một đường kẻ mảnh ngăn cách, rồi một câu giới thiệu ngắn ("Tra từ đồng nghĩa, gần nghĩa tiếng Việt theo sắc thái…") và số mục đang có.
- **Tiêu đề tab:** trang chủ là `Thợ Chữ · Gọt giũa từng con chữ`; trang chi tiết là `<từ> · Thợ Chữ`.
- **Chân trang, meta description, `manifest.webmanifest`, README:** dùng slogan làm dòng mô tả ngắn.

## 1. Mục tiêu

Xây dựng một website tĩnh để tra cứu từ đồng nghĩa, gần nghĩa tiếng Việt, **phân nhóm theo sắc thái**, dùng được ở bất kỳ đâu (máy tính, điện thoại) mà không cần đến Claude.

Website là phiên bản "đóng gói sẵn" của một skill Claude đã có: với mỗi từ hoặc cụm từ, skill liệt kê các từ thay thế theo nhóm sắc thái, kèm gợi ý chọn từ theo mục đích và phần lưu ý. Website hiển thị lại đúng cấu trúc đó từ dữ liệu JSON soạn sẵn.

## 2. Ràng buộc bắt buộc

- **Deploy bằng GitHub Pages (miễn phí).** Website hoàn toàn tĩnh: không máy chủ, không cơ sở dữ liệu, không API ghi dữ liệu.
- **Bổ sung (2026-12-09): deploy chính bằng Vercel (gói Hobby, miễn phí, phi thương mại)**, kết nối thẳng với repo GitHub. Vercel tự chạy `npm run build` và phục vụ `dist/` sau mỗi commit lên `main`, nên không cần GitHub Actions. Mọi ràng buộc khác giữ nguyên: website tĩnh, chỉ đọc JSON, không dùng tính năng máy chủ của Vercel (Functions, Edge, KV...), để website vẫn deploy được bằng GitHub Pages bất cứ lúc nào.
- **Website chỉ đọc JSON.** Không có chức năng ghi dữ liệu từ giao diện web.
- **Cách bổ sung dữ liệu duy nhất:** chủ repo thêm hoặc sửa file JSON trong thư mục `data/` (qua GitHub web, kể cả trên điện thoại, hoặc qua git). Sau khi push, GitHub Actions tự kiểm tra, gộp dữ liệu và deploy lại.
- **Công nghệ đơn giản:** HTML, CSS, JavaScript thuần. Không dùng framework, không bundler. Script build chạy bằng Node.js, ưu tiên không có dependency (nếu cần kiểm tra schema thì chỉ dùng một thư viện nhẹ như `ajv`).
- **Giao diện tiếng Việt**, ưu tiên hiển thị tốt trên điện thoại (mobile-first).
- **Repo công khai.** GitHub Pages trên gói miễn phí chỉ chạy với repo public, nên mọi file trong repo (kể cả `data/`) đều công khai. Chỉ đưa vào dữ liệu tự soạn (qua skill rồi chủ repo rà soát). **Không chép nội dung từ sách, từ điển hay website khác**, kể cả từ ứng dụng cũ nangcapvontu (nội dung lấy từ sách đã xuất bản). **Ngoại lệ (chốt 2026-12-12):** 100 tình huống của tu-dien-tu-te do chủ repo tự soạn, được chuyển vào tab "Lời Tử tế" (mục 14).

## 3. Cấu trúc repo đề xuất

```
/
├── CLAUDE.md
├── README.md                  # Hướng dẫn thêm dữ liệu cho chủ repo (tiếng Việt)
├── data/                      # Dữ liệu nguồn, mỗi file là một mảng các mục
│   ├── thong-dung-01.json
│   ├── hanh-chinh-01.json
│   ├── ...
│   ├── chinh-ta/              # Phần Chính tả & dễ nhầm (mục 13.1), schema riêng
│   │   └── dot-01.json
│   ├── loi-tu-te/             # Phần Lời Tử tế (mục 14): chu-de.json + tinh-huong-*.json
│   │   ├── chu-de.json
│   │   └── tinh-huong-01.json
│   └── giau-dep/              # Phần Tiếng Việt giàu đẹp (mục 15), schema riêng
│       └── dot-01.json
├── schema/
│   ├── entry.schema.json      # JSON Schema cho một mục từ
│   ├── chinh-ta.schema.json   # JSON Schema cho một mục chính tả
│   ├── loi-tu-te.schema.json  # JSON Schema cho một tình huống Lời Tử tế
│   ├── loi-tu-te-chu-de.schema.json  # JSON Schema cho danh sách chủ đề
│   └── giau-dep.schema.json   # JSON Schema cho một mục Tiếng Việt giàu đẹp
├── scripts/
│   ├── build.mjs              # Kiểm tra + gộp dữ liệu + tạo chỉ mục tìm kiếm
│   └── duyet.mjs              # npm run duyet: đánh dấu da_duyet cho danh sách id
├── site/                      # Mã nguồn website
│   ├── index.html
│   ├── style.css
│   ├── app.js
│   └── fonts/                 # Playfair Display, Inter (woff2, latin + vietnamese) và giấy phép OFL
├── docs/
│   └── prompt-tao-du-lieu.md  # Prompt mẫu để nhờ Claude soạn file JSON mới đúng schema
└── .github/workflows/
    └── deploy.yml             # Build và deploy lên GitHub Pages
vercel.json                    # Cấu hình deploy Vercel (lệnh build, thư mục dist)
```

Thư mục output khi build: `dist/` (không commit, chỉ dùng trong Actions). `dist/` gồm toàn bộ nội dung `site/` cộng với `dist/data/words.json`, `dist/data/search-index.json`, `dist/data/chinh-ta.json`, `dist/data/loi-tu-te.json` (`{ chu_de, tinh_huong }`) và `dist/data/giau-dep.json`.

## 4. Định dạng dữ liệu (JSON)

Mỗi file trong `data/` là **một mảng** các mục. Tên file tùy ý, miễn có đuôi `.json`.

### 4.1. Cấu trúc một mục

```json
{
  "id": "gay-kho-khan",
  "tu": "gây khó khăn",
  "loai": "cum_tu",
  "tu_loai": "cụm động từ",
  "linh_vuc": ["hành chính", "chính luận"],
  "nghia": [
    {
      "dinh_nghia": "Làm cho việc thực hiện trở nên vất vả, trở ngại đối với người khác.",
      "nhom": [
        {
          "ten": "Nhóm trung tính",
          "muc_do": "trung_tinh",
          "muc": [
            { "tu": "gây trở ngại", "sac_thai": "Gần tương đương, trang trọng hơn một chút." },
            { "tu": "gây vướng mắc", "sac_thai": "Nhấn vào việc bị tắc ở một khâu cụ thể." }
          ]
        },
        {
          "ten": "Nhóm giảm nhẹ, tế nhị",
          "muc_do": "nhe",
          "muc": [
            {
              "tu": "có thể gây lúng túng",
              "sac_thai": "Nhẹ, thận trọng; nhấn vào việc không biết phải làm thế nào.",
              "vi_du": "Cách làm này có thể gây khó khăn, lúng túng cho người dân trong quá trình thực hiện."
            }
          ]
        },
        {
          "ten": "Nhóm mạnh hơn, phê phán",
          "muc_do": "manh",
          "muc": [
            { "tu": "gây phiền hà", "sac_thai": "Tiêu cực, thường ngụ ý lỗi ở người thi hành." }
          ]
        }
      ],
      "goi_y": [
        { "muc_dich": "Góp ý nhẹ nhàng, mang tính xây dựng", "nen_dung": ["chưa thật sự thuận tiện", "có thể gây lúng túng"] },
        { "muc_dich": "Lập luận theo tiêu chí chính sách", "nen_dung": ["làm tăng chi phí tuân thủ"] }
      ],
      "luu_y": [
        "Không dùng \"nhũng nhiễu\" thay thế: từ này quy lỗi cho hành vi của cán bộ."
      ],
      "trai_nghia": [
        { "tu": "tạo thuận lợi" },
        { "tu": "tạo điều kiện", "ghi_chu": "Thường đi kèm \"cho\": tạo điều kiện cho người dân." }
      ]
    }
  ],
  "lien_quan": ["kho-khan", "phuc-tap"],
  "da_duyet": false,
  "cap_nhat": "2026-12-09"
}
```

### 4.2. Quy định trường

| Trường | Bắt buộc | Mô tả |
|---|---|---|
| `id` | có | Slug không dấu, chữ thường, nối bằng `-`. Duy nhất trong toàn bộ dữ liệu. |
| `tu` | có | Từ hoặc cụm từ gốc, viết đúng chính tả, có dấu. |
| `loai` | có | `"tu"` hoặc `"cum_tu"`. |
| `tu_loai` | không | Động từ, danh từ, tính từ, cụm động từ... |
| `linh_vuc` | không | Mảng nhãn, ví dụ: `"thông dụng"`, `"hành chính"`, `"chính luận"`, `"văn chương"`, `"học thuật"`, `"khẩu ngữ"`. |
| `nghia` | có | Mảng, **ít nhất 1 phần tử**. Từ đa nghĩa phải tách mỗi nghĩa thành một phần tử riêng. |
| `nghia[].dinh_nghia` | có | Một câu giải nghĩa ngắn. |
| `nghia[].nhom` | có | Mảng nhóm sắc thái. Tên nhóm linh hoạt theo từ, không áp khuôn cứng. Bỏ nhóm trống. |
| `nhom[].muc_do` | không | Mức độ của cả nhóm so với từ gốc: `"nhe"` (nhẹ hơn, giảm nhẹ, tế nhị), `"trung_tinh"` (tương đương), `"manh"` (mạnh hơn, nhấn mạnh, phê phán). Website hiển thị thành nhãn màu cạnh tên nhóm. Bỏ trống nếu nhóm không xếp được theo mức độ (ví dụ nhóm khẩu ngữ, nhóm văn chương). |
| `nhom[].muc[].tu` | có | Từ hoặc cụm từ thay thế. |
| `nhom[].muc[].sac_thai` | có | Mô tả sắc thái, mức độ, cách dùng. **Không được để trống hoặc ghi chung chung.** |
| `nhom[].muc[].vi_du` | không | Câu hoặc cụm ví dụ. |
| `nghia[].goi_y` | không | Gợi ý chọn từ theo mục đích. |
| `nghia[].luu_y` | không | Từ dễ nhầm, giới hạn khi thay thế, văn phong đặc thù. |
| `nghia[].trai_nghia` | không | Mảng từ trái nghĩa **của riêng nghĩa này**. Mỗi phần tử: `tu` (bắt buộc), `ghi_chu` (không bắt buộc, nêu giới hạn hoặc cách dùng). |
| `lien_quan` | không | Mảng `id` của các mục liên quan, để hiển thị liên kết chéo. |
| `da_duyet` | có | `true` nếu chủ repo đã rà soát; dữ liệu do AI soạn mặc định là `false`. |
| `cap_nhat` | không | Ngày cập nhật, dạng `YYYY-MM-DD`. |

Viết schema này thành `schema/entry.schema.json` (JSON Schema draft 2020-12).

## 5. Script build (`scripts/build.mjs`)

Chạy bằng `node scripts/build.mjs`. Các bước:

1. Đọc tất cả file `data/*.json`. Mỗi file phải là một mảng hợp lệ.
2. Kiểm tra từng mục theo schema. Báo lỗi rõ ràng, có **tên file, vị trí mục, `id`, trường bị lỗi**, bằng tiếng Việt.
3. Kiểm tra trùng `id` giữa các file. Trùng là lỗi, build thất bại, báo cả hai vị trí.
4. Cảnh báo (không làm thất bại build): `lien_quan` trỏ tới `id` không tồn tại; `sac_thai` quá ngắn (dưới khoảng 10 ký tự); một từ vừa nằm trong `nhom` vừa nằm trong `trai_nghia` của cùng một nghĩa.
5. Gộp toàn bộ thành `dist/data/words.json`.
6. Tạo `dist/data/search-index.json` gồm các khóa tìm kiếm đã chuẩn hóa:
   - khóa từ `tu` của mục (trỏ tới chính mục đó, loại "mục chính");
   - khóa từ mọi `nhom[].muc[].tu` (trỏ ngược về mục chứa nó, loại "xuất hiện trong").
   - Không đưa `trai_nghia` vào chỉ mục: gõ "thuận lợi" không được ra mục "gây khó khăn" như một kết quả đồng nghĩa.
7. Sao chép `site/` vào `dist/`.
8. In tóm tắt: số file, số mục, số mục đã duyệt, số cảnh báo.

Thêm `npm run build`, và `npm run check` (chỉ kiểm tra, không xuất file) để chủ repo có thể kiểm tra trên máy.

### Chuẩn hóa chuỗi tìm kiếm

Dùng chung một hàm cho cả build và website:
- chuyển chữ thường;
- `normalize('NFD')`, bỏ dấu thanh và dấu phụ;
- thay `đ` thành `d`;
- gộp khoảng trắng thừa, cắt hai đầu.

Ví dụ: `"Khó khăn"` thành `"kho khan"`; `"đơn giản"` thành `"don gian"`.

## 6. Website (`site/`)

### 6.1. Chức năng bắt buộc

- **Ô tìm kiếm** ở đầu trang, gõ đến đâu gợi ý đến đó (debounce khoảng 150 ms).
- **Tìm có dấu và không dấu** đều được.
- **Thứ tự kết quả:** khớp đúng mục chính, rồi mục chính bắt đầu bằng chuỗi tìm, rồi mục chính chứa chuỗi tìm, rồi các mục mà từ cần tìm "xuất hiện trong" (tra ngược: gõ "trở ngại" vẫn ra mục "gây khó khăn", có ghi chú nhỏ "xuất hiện trong nhóm ...").
- **Trang chi tiết một mục**, hiển thị đúng cấu trúc của skill:
  - tiêu đề: Từ đồng nghĩa với "<từ>", kèm từ loại và nhãn lĩnh vực;
  - với từ đa nghĩa: mỗi nghĩa một khối (hoặc tab), có dòng định nghĩa;
  - mỗi nhóm là một bảng hai cột: **Từ** (in đậm) và **Sắc thái / Cách dùng**, ví dụ in nghiêng bên dưới nếu có; nếu nhóm có `muc_do` thì hiện nhãn màu nhỏ cạnh tên nhóm ("Nhẹ hơn", "Tương đương", "Mạnh hơn"), màu không phải là cách duy nhất để phân biệt (luôn kèm chữ);
  - bảng "Gợi ý chọn từ theo mục đích";
  - danh sách "Lưu ý";
  - khối "Trái nghĩa" (nếu có), tách biệt rõ với các nhóm đồng nghĩa, có nút sao chép như từ thay thế;
  - liên kết tới các mục liên quan;
  - nhãn "Chưa duyệt" kín đáo nếu `da_duyet` là `false`.
- **Nút sao chép** cạnh mỗi từ thay thế (chép đúng chữ, không kèm mô tả). Hiện thông báo ngắn "Đã sao chép".
- **Bấm vào một từ thay thế** mà từ đó cũng là mục chính thì mở mục đó.
- **URL có thể chia sẻ, đánh dấu**: dùng hash, ví dụ `#/tu/gay-kho-khan` và `#/tim/kho khan`. Nút Back của trình duyệt hoạt động đúng.
- **Lọc theo lĩnh vực** (thông dụng, hành chính, chính luận...) ở trang kết quả.
- **Trạng thái rỗng:** khi không tìm thấy, hiện thông báo thân thiện kèm vài gợi ý mục gần giống (theo khoảng cách chuỗi đơn giản).

### 6.2. Chức năng phụ (làm sau khi phần bắt buộc chạy ổn)

- **Xem trước file JSON trên máy:** chọn một file `.json` từ máy, website kiểm tra theo schema và hiển thị thử như trang chi tiết. **Chỉ xem trên trình duyệt, không lưu, không gửi đi đâu.** Mục đích: kiểm tra file trước khi đưa lên repo.
- **Dùng offline (PWA):** service worker lưu `words.json` và giao diện để tra cứu khi mất mạng.
- **Chế độ tối** theo cài đặt hệ thống.

### 6.3. Yêu cầu giao diện

- Mobile-first, chữ dễ đọc (thân bài 16px trở lên), bảng cuộn ngang được trên màn hình hẹp.
- Font hỗ trợ tiếng Việt đầy đủ: dùng font đặt trong repo theo mục 6.4, có font hệ thống dự phòng.
- Không dùng tài nguyên từ CDN bắt buộc; website phải chạy được chỉ với file trong repo.
- Khả năng truy cập: điều hướng được bằng bàn phím, ô tìm kiếm có nhãn, độ tương phản đủ.

### 6.4. Hướng giao diện (đã chốt)

Kết hợp hai ứng dụng cũ của chủ repo: **chức năng của nangcapvontu, giao diện của tu-dien-tu-te**. Chỉ học cách làm, không chép nội dung (xem mục 2).

- **nangcapvontu** (https://nangcapvontu.vercel.app), lấy phần chức năng:
  - trên điện thoại, danh sách và chi tiết là hai màn riêng, có nút "← Danh mục" để quay lại; trên màn rộng thì hai cột;
  - URL theo hash, dùng `history.pushState` để nút Back hoạt động;
  - bảng chữ cái A, Ă, Â… Y để nhảy nhanh trong danh mục;
  - nút "Ngẫu nhiên", nút "Mục trước / Mục sau" ở cuối trang chi tiết;
  - tùy chọn "Tìm cả trong nội dung" (tương ứng tra ngược "xuất hiện trong").
- **tu-dien-tu-te** (https://tu-dien-tu-te.vercel.app), lấy phần giao diện:
  - cảm giác như trang sách: nền sáng màu be, chữ xám đậm, nhiều khoảng trống, ít màu;
  - tiêu đề dùng chữ có chân (Playfair Display, có thể in nghiêng); thân bài và bảng sắc thái dùng chữ không chân (Inter) để dễ đọc trên màn nhỏ;
  - nhãn mục nhỏ viết hoa giãn chữ (kiểu "CHƯƠNG 1 · TÌNH HUỐNG 01") cho tên nhóm, tên nghĩa.
- **Không lặp lại các điểm yếu của hai ứng dụng cũ:** tìm kiếm phải bỏ dấu (tu-dien-tu-te không làm được); URL phải đổi theo mục đang xem; không tải font hay biểu tượng từ CDN.
- **Font đặt trong repo:** tải file `woff2` của Playfair Display và Inter (giấy phép SIL OFL, có bộ ký tự tiếng Việt), chỉ giữ bộ latin và vietnamese, đặt ở `site/fonts/` kèm file giấy phép. Khai báo `@font-face` với `font-display: swap` và font hệ thống dự phòng.
- **Biểu tượng:** SVG viết thẳng trong HTML (sao chép, quay lại, ngẫu nhiên...), không dùng thư viện biểu tượng.
- **Chế độ tối** (mục 6.2) giữ tinh thần trầm: nền xám than ấm, không dùng đen tuyền.

### 6.5. Chế độ duyệt dữ liệu (bổ sung 2026-12-09, làm trước khi soạn tiếp dữ liệu)

Mục đích: chủ repo duyệt nhiều mục ngay trên website (kể cả trên điện thoại), không phải ghi ra giấy hay tự sửa JSON.

- **Bật bằng link riêng:** chỉ hoạt động khi mở `#/duyet` (hoặc tham số tương đương); bật một lần thì giữ trong `localStorage` của trình duyệt đó cho tới khi tắt. Người dùng bình thường không thấy gì khác.
- **Trên trang chi tiết** (khi đang bật): thanh duyệt kín đáo với hai nút **"Ổn"** và **"Cần sửa"**, kèm ô ghi chú ngắn (bắt buộc khi chọn "Cần sửa"). Có thể đổi lựa chọn hoặc xóa trạng thái.
- **Trong danh mục:** nhãn nhỏ cạnh mỗi mục (chưa xem / ổn / cần sửa), bộ lọc "Chưa xem", "Cần sửa", và bộ đếm tiến độ (ví dụ "Đã xem 32/50"). Mục đã có `da_duyet: true` trong dữ liệu hiển thị là đã duyệt, không cần xem lại.
- **Lưu trữ:** chỉ trong `localStorage` của trình duyệt, theo `id` mục; **không gửi đi đâu, không ghi vào repo**, đúng nguyên tắc "website chỉ đọc JSON". Ghi rõ trên giao diện rằng kết quả chỉ nằm trên thiết bị này.
- **Xuất kết quả:** màn "Xuất kết quả" tạo một đoạn văn bản dễ đọc, có nút sao chép, dạng:
  ```
  Duyệt: quan-trong, phat-trien, ...
  Cần sửa:
  - dep: bỏ từ "mỹ lệ"
  - the-hien: bỏ nghĩa 3
  ```
  Chủ repo dán đoạn này cho Claude (Claude sửa nội dung và đổi cờ), hoặc dùng lệnh dưới đây.
- **Lệnh `npm run duyet`** (script Node, không dependency, ví dụ `scripts/duyet.mjs`): nhận danh sách `id` (tham số dòng lệnh hoặc đọc đoạn "Duyệt: ..." từ file hay stdin), đổi `da_duyet` thành `true` và cập nhật `cap_nhat` cho đúng các mục đó trong `data/*.json`, **giữ nguyên định dạng file** (sửa đúng dòng, không định dạng lại cả file), báo `id` nào không tìm thấy, chạy lại kiểm tra sau khi sửa. Có chế độ chạy thử (`--thu`) chỉ in ra sẽ sửa gì.
- Ghi hướng dẫn dùng chế độ duyệt và lệnh `npm run duyet` vào README.
- Kiểm tra trên điện thoại: thanh duyệt không che nội dung, nút đủ lớn để bấm.

## 7. Deploy (`.github/workflows/deploy.yml`)

- Kích hoạt khi push lên nhánh `main` và khi chạy thủ công (`workflow_dispatch`).
- Các bước: checkout, cài Node LTS, `npm ci` (nếu có dependency), `npm run build`, upload `dist/` bằng `actions/upload-pages-artifact`, deploy bằng `actions/deploy-pages`.
- Nếu build thất bại vì dữ liệu lỗi thì **không deploy**, giữ nguyên bản đang chạy. Lỗi phải đọc được trong tab Actions.
- Ghi trong README cách bật GitHub Pages với nguồn là "GitHub Actions".

## 7b. Deploy bằng Vercel (bổ sung 2026-12-09, là cách deploy chính)

- Chủ repo import repo `phuonglinh-ai/tho-chu` trên Vercel (Add New → Project → Import). Vercel tự build lại khi có commit lên `main`; nhánh khác và pull request được bản xem trước (Preview) với link riêng.
- Cấu hình đặt trong `vercel.json` ở gốc repo, không phụ thuộc cài đặt trên giao diện Vercel: `framework: null` (Other), `buildCommand: "npm run build"`, `outputDirectory: "dist"`. Không có dependency nên bước cài đặt của Vercel chỉ chạy `npm install` rỗng.
- Node.js lấy theo `engines.node` trong `package.json` (>= 20).
- Dữ liệu lỗi: `npm run build` thoát với mã lỗi, Vercel đánh dấu bản deploy là **Error** và **không đưa lên Production**; bản đang chạy giữ nguyên. Lỗi tiếng Việt đọc trong trang Deployments của Vercel (Build Logs); commit trên GitHub cũng hiện dấu ✗ dẫn tới log.
- Website chạy ở gốc tên miền trên Vercel và dưới `/tho-chu/` trên GitHub Pages; vì mọi đường dẫn là tương đối nên cùng một bản build chạy được ở cả hai nơi. Giữ nguyên quy tắc này khi sửa giao diện.
- Workflow GitHub Actions (mục 7) giữ nguyên trong repo. Khi dùng Vercel, chủ repo chọn một trong hai: để GitHub Pages chạy song song làm bản dự phòng, hoặc tắt Pages và tắt workflow bằng nút **Disable workflow** trong tab Actions (không cần xóa file).
- README có phần hướng dẫn Vercel, đặt cạnh phần GitHub Pages cũ (giữ nguyên phần cũ).

## 8. Bộ dữ liệu khởi đầu

Soạn khoảng **200 mục** ban đầu, chia file theo mảng:

- `thong-dung-*.json`: từ thông dụng, hay gặp trong viết lách (ví dụ: quan trọng, khó khăn, phát triển, hiệu quả, ghi nhớ, vui mừng, nhanh chóng, cố gắng, thể hiện, ảnh hưởng...).
- `hanh-chinh-*.json`: từ và cụm từ văn phong hành chính, chính luận, góp ý chính sách (ví dụ: gây khó khăn cho người dân, triển khai, tăng cường, bảo đảm, quán triệt, tháo gỡ vướng mắc, chưa phù hợp, kịp thời, đồng bộ, thực chất...).

Mỗi file khoảng 25 mục. Soạn từng đợt, chạy `npm run check` sau mỗi đợt.

### Quy tắc chất lượng dữ liệu (bắt buộc)

- Chỉ đưa từ thực sự đồng nghĩa hoặc gần nghĩa. **Không bịa từ**, không nhồi từ xa nghĩa cho dài. Từ gần nghĩa nhưng không thay thế được hoàn toàn thì ghi rõ giới hạn trong `sac_thai` hoặc `luu_y`.
- Mọi từ thay thế đều có `sac_thai` cụ thể (mạnh hơn, nhẹ hơn, trang trọng, khẩu ngữ, văn chương, tiêu cực...).
- Từ đa nghĩa phải tách nghĩa.
- Tiếng Việt chuẩn, đúng chính tả, đúng dấu.
- Từ mang văn phong đặc thù (văn kiện Đảng, nghị quyết, tuyên truyền) phải ghi chú rõ ngữ cảnh dùng.
- Phân biệt cặp từ dễ nhầm trong `luu_y`.
- `trai_nghia` chỉ ghi từ trái nghĩa thật với **đúng nghĩa đang xét**; từ đa nghĩa thì mỗi nghĩa có danh sách trái nghĩa riêng. Không có từ trái nghĩa rõ ràng thì bỏ trường này.
- `muc_do` chỉ gán khi so sánh được độ mạnh nhẹ với từ gốc; không gán bừa.
- Toàn bộ dữ liệu do AI soạn đặt `da_duyet: false`.

## 9. Tài liệu cho chủ repo

### `README.md` (tiếng Việt), gồm:
- Website dùng để làm gì, địa chỉ GitHub Pages.
- **Cách thêm dữ liệu từ GitHub web** (từng bước, kể cả trên điện thoại): vào thư mục `data/`, Add file, Upload files hoặc Create new file, commit; xem kết quả ở tab Actions; khoảng 1–2 phút sau trang được cập nhật.
- Cách sửa một mục có sẵn, cách đánh dấu `da_duyet: true`.
- Cách chạy thử trên máy: `npm run build` rồi `npx serve dist` (hoặc `python3 -m http.server -d dist`).
- Cách đọc lỗi khi build thất bại.
- (Bổ sung) Cách kết nối repo với Vercel, địa chỉ Vercel, cách xem kết quả và lỗi build trên Vercel; cách giữ hoặc tắt GitHub Pages song song.

### `docs/prompt-tao-du-lieu.md`
Một prompt mẫu để chủ repo dán vào Claude (hoặc dùng cùng skill từ đồng nghĩa hiện có) nhằm nhận về **một mảng JSON đúng schema ở mục 4**, cho một danh sách từ bất kỳ. Prompt phải nhắc đủ các quy tắc chất lượng ở mục 8 và yêu cầu chỉ trả về JSON hợp lệ, không kèm lời giải thích.

## 10. Thứ tự thực hiện

1. Tạo cấu trúc repo, `package.json`, `schema/entry.schema.json`.
2. Viết `scripts/build.mjs`, kèm 2–3 mục mẫu (trong đó có mục "gây khó khăn" ở trên) để kiểm tra.
3. Dựng website với các chức năng bắt buộc ở mục 6.1; kiểm tra trên màn hình điện thoại.
4. Viết workflow deploy và README.
5. Soạn bộ dữ liệu khởi đầu theo mục 8, từng đợt, chạy kiểm tra sau mỗi đợt.
6. Viết `docs/prompt-tao-du-lieu.md`.
7. Làm các chức năng phụ ở mục 6.2.
8. (Bổ sung) Làm chế độ duyệt ở mục 6.5 **trước khi** soạn tiếp dữ liệu đợt 2 (6 file còn lại).

### Quyết định đã chốt khi duyệt kế hoạch (2026-12-09)

- **Chưa bắt đầu làm cho tới khi chủ repo cung cấp link repo git.** Sau khi có link: dùng repo đó làm remote, làm việc trên nhánh `main`.
- **Kiểm tra schema tự viết, không dùng `ajv`:** bộ kiểm tra đặt trong `site/shared.js` (cùng hàm `normalize()`), dùng chung cho `scripts/build.mjs` và tính năng xem trước JSON trên trình duyệt; thông báo lỗi tiếng Việt. `schema/entry.schema.json` vẫn viết để làm tài liệu và hỗ trợ trình soạn thảo.
- **Font:** tải woff2 Playfair Display và Inter từ Google Fonts (SIL OFL), chỉ giữ bộ latin và vietnamese, kèm file giấy phép trong `site/fonts/`.
- **Dữ liệu khởi đầu:** 8 file (`thong-dung-01..04`, `hanh-chinh-01..04`), mỗi file khoảng 25 mục. **Dừng lại cho chủ repo duyệt** sau khi xong `thong-dung-01` và `hanh-chinh-01`, rồi mới soạn tiếp.
- Commit trên máy sau mỗi giai đoạn.
- **Deploy chuyển sang Vercel** (chốt sau khi GitHub Pages đã chạy được): thêm `vercel.json` và hướng dẫn Vercel; tài liệu và workflow GitHub Pages giữ nguyên làm phương án dự phòng.

## 11. Tiêu chí hoàn thành

- `npm run build` chạy sạch, không lỗi, với toàn bộ dữ liệu khởi đầu.
- Thêm một file JSON hợp lệ mới vào `data/` qua GitHub web thì sau khi Actions chạy xong, các mục mới tra cứu được trên website.
- Thêm một file JSON lỗi thì build thất bại với thông báo tiếng Việt chỉ đúng chỗ lỗi, và website đang chạy không bị ảnh hưởng.
- (Bổ sung) Hai tiêu chí trên cũng đúng với Vercel: commit lên `main` thì Vercel tự build và cập nhật website; dữ liệu lỗi thì bản deploy báo Error, Production giữ nguyên.
- Tìm "kho khan", "khó khăn", "trở ngại" đều ra mục liên quan đúng thứ tự ưu tiên.
- Trang hiển thị tốt trên điện thoại, nút sao chép và liên kết chia sẻ hoạt động.

## 12. Tiến độ (cập nhật 2026-12-09, để hội thoại sau làm tiếp)

**Đã xong (đã push lên `main`, đang chạy trên https://thochu.vercel.app):**
- Giai đoạn 1–4 của mục 10: schema, `site/shared.js` (chuẩn hóa, bộ kiểm tra tiếng Việt, chỉ mục), `scripts/build.mjs`, website (mục 6.1, 6.4), font trong repo, workflow GitHub Pages, `vercel.json`, README.
- Bảng sắc thái trên màn hẹp (< 600px) xếp hai tầng (từ trên, mô tả dưới), giữ ngữ nghĩa bằng `role`.
- Dữ liệu đợt 1: `data/thong-dung-01.json` (25 mục) và `data/hanh-chinh-01.json` (25 mục), `npm run check` 0 lỗi, 0 cảnh báo (nay đã duyệt hết, `da_duyet: true`). File mẫu `data/mau.json` đã bỏ (3 mục mẫu đã chuyển vào hai file trên).
- Chế độ duyệt (mục 6.5), làm xong trên máy: mở `#/duyet` để bật (lưu `localStorage` khóa `thochu.duyet.bat`, kết quả ở `thochu.duyet.ketQua`); màn `#/duyet` vừa là tiến độ vừa là "Xuất kết quả"; thanh duyệt nằm cuối trang chi tiết (không cố định, không che nội dung); khung duyệt và bộ lọc ở danh mục; nút tiến độ ở thanh đầu trang. Lệnh `npm run duyet` (`scripts/duyet.mjs`): nhận id từ tham số, `--tep`, hoặc stdin; chỉ lấy dòng "Duyệt:"; `--thu` chạy thử; `--ngay`; sửa đúng giá trị `da_duyet`/`cap_nhat` (giữ BOM, CRLF, thụt lề), rồi chạy `npm run check`. README có mục 2b.

**Kết quả duyệt (2026-12-09):** chủ repo đã duyệt 75 mục (`thong-dung-01`, `hanh-chinh-01`, `thong-dung-02`), tất cả "Ổn", không có mục cần sửa; đã đổi `da_duyet: true` bằng `npm run duyet`. Sau đó (2026-12-09) chủ repo duyệt nốt 125 mục còn lại (`hanh-chinh-02`, `thong-dung-03..04`, `hanh-chinh-03..04`), tất cả "Ổn"; đã đổi `da_duyet: true` bằng `npm run duyet`. **Toàn bộ 200 mục đã duyệt.**

**Kết quả duyệt phần Chính tả & dễ nhầm, đợt 1 (2026-12-09):** chủ repo đã duyệt xong cả 9 mục của `data/chinh-ta/dot-01.json`, không có góp ý sửa; đã đổi `da_duyet: true` bằng `npm run duyet`. Các điểm Claude từng lưu ý cần soát (chữ Hán và nghĩa từng tiếng của bàng quan, xán lạn, sơ suất, yếu điểm; giải thích "lãng" là yếu tố Hán Việt; ghi chú `chuan` của "yếu điểm") được giữ nguyên. Cấu trúc mục, văn phong `tom_tat`, `giai_thich`, `meo_nho` của đợt này dùng làm mẫu cho các đợt sau. `npm run check`: 209 mục, đã duyệt 209/209, 0 cảnh báo.

**Việc tiếp theo, theo thứ tự:**
1. ~~Làm chế độ duyệt (mục 6.5) và lệnh `npm run duyet`; cập nhật README.~~ (xong)
2. ~~Chủ repo duyệt đợt 1.~~ (xong: không có góp ý sửa; các điểm Claude từng chưa chắc như "mỹ lệ", "làm màu", "bảo đảm"/"đảm bảo" được giữ nguyên. Văn phong, độ dài `sac_thai`, cách đặt tên nhóm của đợt 1 coi như đã được chấp nhận, dùng làm mẫu cho các file sau.)
3. ~~Soạn 6 file còn lại (`thong-dung-02..04`, `hanh-chinh-02..04`), không trùng `id` với các mục đã có, chạy `npm run check` sau mỗi file.~~ (xong, đã duyệt hết)
   - **Đã xong `thong-dung-02`** (25 mục, soạn trong lúc chờ duyệt đợt 1, theo yêu cầu của chủ repo): giải thích, tìm hiểu, suy nghĩ, hiểu, sợ, tức giận, ngạc nhiên, hạnh phúc, mệt mỏi, chậm, thông minh, cẩn thận, tốt, xấu, lớn, nhỏ, ít, bao gồm, nhấn mạnh, đạt được, tăng, giảm, tiếp tục, cơ hội, vấn đề. `npm run check` 0 lỗi, 0 cảnh báo. Đã được chủ repo duyệt (`da_duyet: true`).
   - **Đã xong `hanh-chinh-02`** (25 mục): kiểm tra, giám sát, đánh giá, tổng kết, báo cáo, đề nghị, yêu cầu, quy định, quản lý, cải cách, đổi mới, hoàn thiện, tuyên truyền, vận động, ưu tiên, trọng tâm, minh bạch, trách nhiệm, vi phạm, lãng phí, phản ánh, tiếp thu, thống nhất, quyết liệt, bức xúc. `npm run check` 0 lỗi, 0 cảnh báo (tổng 100 mục). Đã được chủ repo duyệt (`da_duyet: true`).
   - **Đã xong `thong-dung-03`** (25 mục): bình tĩnh, chăm chỉ, dũng cảm, kiên nhẫn, khiêm tốn, trung thực, tự tin, lười biếng, ích kỷ, nghèo, giàu, mới, cũ, đúng, sai, khen, chê, yêu, ghét, quên, chọn, nhìn, biết, muốn, làm.
   - **Đã xong `thong-dung-04`** (25 mục): ý kiến, mục tiêu, kết quả, nguyên nhân, kinh nghiệm, kiến thức, khả năng, thành công, thất bại, nguy hiểm, an toàn, chính xác, đầy đủ, nổi tiếng, kỳ lạ, bình thường, thường xuyên, đột ngột, chuẩn bị, so sánh, tránh, đồng ý, từ chối, cảm ơn, xin lỗi.
   - **Đã xong `hanh-chinh-03`** (25 mục): tham mưu, phê duyệt, phân công, phân cấp, ủy quyền, điều chỉnh, sửa đổi, bổ sung, bãi bỏ, tạm dừng, đình chỉ, kỷ luật, khen thưởng, xử phạt, thu hồi, tiếp nhận, giải quyết, khiếu nại, tố cáo, thẩm quyền, thủ tục, hồ sơ, văn bản, chủ trương, chính sách. Thêm nhãn lĩnh vực mới `"pháp lý"` cho các mục thuật ngữ luật.
   - **Đã xong `hanh-chinh-04`** (25 mục): bền vững, toàn diện, khả thi, hợp lý, thiết thực, nghiêm túc, chặt chẽ, linh hoạt, sáng tạo, tích cực, hiệu lực, công khai, dân chủ, đoàn kết, phát huy, khơi dậy, tập trung, cụ thể hóa, thể chế hóa, lồng ghép, huy động, nguồn lực, tồn tại, yếu kém, tiêu cực.
   - Đủ 8 file, 200 mục; `npm run check` 0 lỗi, 0 cảnh báo. Toàn bộ dữ liệu khởi đầu (mục 8) đã soạn xong.
4. ~~Viết `docs/prompt-tao-du-lieu.md`.~~ (xong: prompt mẫu, lệnh liệt kê id đã có, cách sửa một mục, bảng lỗi hay gặp; ví dụ trong prompt đã thử qua bộ kiểm tra.)
5. **Mục 13.1 (làm trước 6.2, theo quyết định 2026-12-09): phần khung và đợt 1 đã xong, đã push lên `main` (commit `d40d561`).**
   - Schema `schema/chinh-ta.schema.json`; `validateChinhTa()`, `chinhTaIssues()`, `exactKey()`, `DANG` trong `site/shared.js`; `build.mjs` đọc thêm `data/chinh-ta/`, kiểm tra trùng `id` trên cả hai phần, xuất `dist/data/chinh-ta.json`; `duyet.mjs` sửa được cả file trong `data/chinh-ta/`.
   - Giao diện: hai thẻ "Đồng nghĩa" / "Chính tả & dễ nhầm" ở đầu trang (cấu hình `SEC` trong `app.js`, thêm mục mới bằng một phần tử); danh mục, bộ lọc theo loại và nhãn, bảng chữ cái, trang chi tiết (Viết đúng / Viết sai, bảng phân biệt cho `nham_nghia`, giải nghĩa từng tiếng Hán Việt, mẹo nhớ, chuẩn chính tả); lời nhắc khi gõ đúng một cách viết sai; nhóm kết quả "Trong mục ..." dẫn chéo; khối "Dễ nhầm, dễ viết sai" ở trang đồng nghĩa; chế độ duyệt dùng chung.
   - Dữ liệu đợt 1 `data/chinh-ta/dot-01.json` (9 mục): nham_nghia (tiếp nhận / tiếp thu, yếu điểm / điểm yếu, đề bạt / đề đạt), chinh_ta (khơi dậy, lãng phí, chỉn chu), han_viet (bàng quan, xán lạn, sơ suất).
   - ~~Chủ repo duyệt đợt 1 phần Chính tả & dễ nhầm.~~ (xong: 9/9 "Ổn", đã đổi `da_duyet: true`.)
   - **Đợt 2 (2026-12-12): đã soạn `data/chinh-ta/dot-02.json`, 40 mục; chủ repo đã duyệt cả 40 mục, không góp ý sửa, đã đổi `da_duyet: true` bằng `npm run duyet` (2026-12-12).** Đầu vào: danh sách chủ repo dán (không tin cách giải thích cũ, soát lại từng mục) và danh sách cặp từ trên loigiaihay (chỉ lấy tên cặp từ, lời giải thích tự viết). 8 nham_nghia, 17 chinh_ta, 15 han_viet. Chỗ khác dữ liệu đầu vào: "hằng ngày / hàng ngày" ghi là cả hai đều dùng được (mục nham_nghia, có `chuan`); "trí mạng / chí mạng" không phải hai từ khác nghĩa (mục `ct-tri-mang`, có `chuan`); "chấp bút" đúng theo 執筆 (trang tham khảo ghi "chắp bút"). Không soạn "yên trí / yên chí", "ngang tàng / ngang tàn", và không thêm "sáng lạng" vào mục `ct-xan-lan` (chủ repo quyết định bỏ qua, 2026-12-12). Các mục đã có ở đợt 1 (bàng quan, xán lạn, sơ suất, chỉn chu, yếu điểm) không soạn lại. `npm run check`: 0 cảnh báo.
   - **Hiểu sai nghĩa, đợt 1 (2026-12-12): `data/chinh-ta/hieu-sai-01.json`, 17 mục; chủ repo đã duyệt cả 17 mục cùng mục `ct-yeu-diem-diem-yeu` vừa chuyển loại (18 mục, không góp ý sửa), đã đổi `da_duyet: true` bằng `npm run duyet` (2026-12-12).** Chủ repo chọn: vị tha, cứu cánh, bất cập, hy hữu, khánh kiệt, hậu sinh (soạn thành "hậu sinh khả úy"), độc thân (kèm phân biệt "đơn thân"), tự tại. Claude bổ sung: tiệm cận, bao biện, vô tư, cố hữu, thủy chung, đồng cam cộng khổ, bách niên giai lão, từ mẫu, tiên quyết. Các nghĩa đã lan rộng (cứu cánh "cứu giúp", bao biện "biện bạch", bất cập "những chỗ chưa đáp ứng", vô tư "hồn nhiên") ghi trong `chuan`, không kết luận cứng.
   - **Hiểu sai nghĩa, đợt 2 (2026-12-12): `data/chinh-ta/hieu-sai-02.json`, 15 mục do Claude chọn; chủ repo đã duyệt cả 15 mục, không góp ý sửa, đã đổi `da_duyet: true` bằng `npm run duyet` (2026-12-12):** cẩu thả, quá độ (hai từ đồng âm 過渡/過度), kiệt tác / kiệt xuất, đáo hạn, nhân tình thế thái, tam sao thất bản, đa đoan, thiên kiến, thiên đô, tràng giang đại hải (có `sai` "tràn giang đại hải"), tối hậu thư, vô tiền khoáng hậu, bất tỉnh nhân sự, tứ cố vô thân, hiếu kỳ. Các điểm Claude từng lưu ý (chữ Hán 無前曠後 ghi trong `chuan`; không ghi chữ Hán cả từ cho "đáo hạn" và "tối hậu thư") được giữ nguyên.
   - **Hiểu sai nghĩa, đợt 3 (2026-12-12): `data/chinh-ta/hieu-sai-03.json`, 57 mục do Claude chọn; chủ repo đã duyệt cả 57 mục, không góp ý sửa (đặc biệt thích phần giải nghĩa "tứ đại giai không"), đã đổi `da_duyet: true` bằng `npm run duyet` (2026-12-14).** Chủ repo yêu cầu mỗi đợt soạn nhiều mục (ít nhất 50) để đỡ duyệt lắt nhắt. Gồm: lâm sàng, cố nhân, mạo muội, hồng nhan bạc mệnh, thương hải tang điền, tang thương, tâm phúc, phế phủ, thâm căn cố đế, khúc chiết, tiên phong / xung phong, tri kỷ, khắc kỷ, thích khách, tùy nghi, đạo mạo, vong niên, ái ngại, hệ lụy, thiên cổ, tạ thế, yếu nhân, lệnh ái, thị phi, cầu thị (kèm "thực sự cầu thị"), tao nhân mặc khách, sinh linh đồ thán, hữu xạ tự nhiên hương, an cư lạc nghiệp, khổ tận cam lai, cử án tề mi, thâm sơn cùng cốc, tiền trảm hậu tấu, cao lương mỹ vị, tứ đại giai không, danh lam thắng cảnh, đoạn trường (kèm can trường), sương phụ, sở trường, tái ông thất mã, bất trắc, tử tuất, nghiệp dư, khuyến mại / khuyến mãi, lũng đoạn, phiến diện, thiên tư (hai từ đồng âm), băng hà (hai từ đồng âm), phò mã, vu quy, yểu điệu, hồng phúc, khả ố, bất đắc dĩ, triệt để, quân tử / tiểu nhân, phản phúc (kèm phúc đáp). Các điểm Claude từng lưu ý được giữ nguyên: chữ Hán 桑滄 (thứ tự "tang thương"), 崩遐 ("băng hà" nghĩa vua mất); không ghi chữ Hán cả từ cho ái ngại, hệ lụy, tử tuất, phúc đáp; các nghĩa đã lan rộng (cố nhân, ái ngại, hệ lụy, nghiệp dư, yểu điệu, an cư lập nghiệp, khuyến mãi) ghi trong `chuan`, không kết luận cứng.
   - README mục 2c và prompt riêng trong `docs/prompt-tao-du-lieu.md`.
6. Chức năng phụ mục 6.2 (dời ra sau 13.1): xem trước file JSON trên máy, PWA offline, chế độ tối.
7. **Mục 14 (tab "Lời Tử tế"), xong 2026-12-12:** chuyển 100 tình huống từ tu-dien-tu-te, 25 chủ đề, gắn bối cảnh, `da_duyet: true` theo yêu cầu chủ repo (chủ repo báo sai sót thì sửa sau). Đã sửa 2 lỗi gõ: `ltt-094` "người gia" → "người già", `ltt-090` "Chúngua" → "Chúng ta". `npm run check`: 309 mục, 0 cảnh báo. Sau đó chủ repo báo lời đáp `ltt-031` ("làm 'cái loa' cho cái giường") là AI soạn nhầm; Claude thay bằng câu mới ("hết pin thật rồi, chỉ muốn về 'sạc' trên giường"). Cùng ngày Claude soát lại cả 100 tình huống, chủ repo duyệt toàn bộ đề xuất: sửa 27 tình huống (bỏ lời đáp khuyên nói dối ở 8, 59, 66, 74; sửa ý ở 4, 13, 18, 24, 34, 35, 52, 72; sửa câu chữ, xưng hô ở 3, 5, 12, 21, 22, 23, 25, 32, 40, 64, 92; đổi trường cảm xúc đang ghi mục đích ở 11–15; ghi chú nguy cơ ở 16), **bỏ 3 tình huống 50, 97, 98** (số còn lại giữ nguyên, không đánh lại). Mọi tình huống đã sửa (kể cả 31) đặt `da_duyet: true`. Còn 97 tình huống, `npm run check` 0 cảnh báo; đã push lên `main`.

8. **Mục 15 (tab "Tiếng Việt giàu đẹp"), làm 2026-12-12:** khung tab xong (schema, `validateGiauDep()`/`giauDepWarnings()`/`DANG_GD` trong `site/shared.js`, build xuất `dist/data/giau-dep.json`, `duyet.mjs` đọc `data/giau-dep/`, giao diện `#/gd`, README mục 2e, prompt riêng trong `docs/prompt-tao-du-lieu.md`). Đợt 1 `data/giau-dep/dot-01.json`: 8 từ đa nghĩa do chủ repo chọn (ăn, đánh, chạy, bắt, đi, chịu, nặng, ngọt), `da_duyet: false`, **chưa đối chiếu từ điển** (không có `doi_chieu`). Chủ repo đã duyệt cả 8 mục (2026-12-12): xem trên điện thoại ổn, nghĩa ổn, không góp ý sửa (kể cả các điểm Claude từng lưu ý soát kỹ: "chịu" nghĩa "ưng, thích", "ăn" nghĩa quy đổi, "đánh xe vào sân", "rét ngọt", lời giải thích "Chạy như cờ lông công", "Bắt chạch đằng đuôi", "Bắt khoan bắt nhặt"); đã đổi `da_duyet: true` bằng `npm run duyet`. Cấu trúc mục và văn phong đợt này dùng làm mẫu cho các đợt sau. `npm run check`: 8/8 đã duyệt, 0 cảnh báo.

**Ghi chú làm việc:**
- Chạy thử trên máy: `npm run build`, rồi mở `dist/` qua máy chủ tĩnh (file `.claude/launch.json` cấu hình `python3 -m http.server 8765 -d dist`; thư mục `.claude/` không commit).
- Commit trên máy sau mỗi giai đoạn; chỉ push khi chủ repo đồng ý. Push lên `main` thì Vercel (và GitHub Pages) tự deploy.

## 13. Việc cần bổ sung về sau (ghi 2026-12-09; 13.1 đã làm phần khung và đợt 1, xem mục 12)

### 13.1. Danh mục từ hay nhầm lẫn, từ láy, từ Hán Việt hay đọc sai, viết sai

Chủ repo muốn bổ sung một mảng nội dung mới, ngoài từ đồng nghĩa, gồm (danh sách mở, có thể thêm):

- các cặp, nhóm **từ hay nhầm lẫn** về nghĩa hoặc cách dùng;
- **từ láy**;
- **từ Hán Việt hay đọc sai, viết sai**;
- các lỗi **viết sai** chính tả thường gặp khác.

Cách làm (bắt buộc): **chưa tự quyết thiết kế.** Khi bắt đầu mục này, Claude **gợi ý thêm và hỏi chủ repo** để nắm rõ yêu cầu trước khi soạn hay sửa mã. Các điểm nên hỏi hoặc đề xuất phương án:

- Phạm vi: những loại nào làm trước; có thêm loại khác không (ví dụ: dấu hỏi/ngã, s/x, ch/tr, d/gi/r, từ địa phương...).
- Hình thức dữ liệu: dùng chung file `data/*.json` với schema mới (thêm trường loại mục) hay tách thư mục riêng; mỗi mục cần những trường gì (cách viết đúng, cách viết sai hay gặp, giải thích, ví dụ, nguồn gốc Hán Việt, mức độ phổ biến của lỗi...).
- Giao diện: một mục riêng trên website, bộ lọc trong danh mục, hay liên kết chéo từ trang chi tiết từ đồng nghĩa (các `luu_y` dạng "dễ nhầm" đã có có thể dẫn sang).
- Tìm kiếm: gõ cách viết sai có ra cách viết đúng không.
- Chuẩn chính tả dùng làm căn cứ, và cách ghi khi các từ điển hoặc quy định còn khác nhau (ví dụ "bảo đảm"/"đảm bảo", i/y).
- Số lượng mục ban đầu và điểm dừng để duyệt.

Ràng buộc ở mục 2 vẫn giữ: nội dung tự soạn, không chép từ sách, từ điển hay website khác; dữ liệu AI soạn để `da_duyet: false`.

#### Quyết định đã chốt (2026-12-09)

- **Làm 13.1 ngay**, trước các chức năng phụ ở mục 6.2 (6.2 dời ra sau).
- **Phạm vi đợt đầu: 3 loại** (`dang`): `nham_nghia` (cặp/nhóm từ dễ nhầm nghĩa, cách dùng), `chinh_ta` (lỗi viết sai chính tả), `han_viet` (từ Hán Việt hay viết sai, đọc sai). Mỗi loại chỉ vài mục làm minh họa; chủ repo sẽ cung cấp thêm từ đầu vào sau.
- **Từ láy không thành loại riêng.** Chỉ đưa từ láy nào hay nhầm hoặc hay viết sai, gắn nhãn `"từ láy"` trong trường `nhan` của mục `chinh_ta` hoặc `nham_nghia`. Bỏ qua từ láy không thuộc hai trường hợp này.
- **Dữ liệu tách riêng:** thư mục `data/chinh-ta/*.json` (mỗi file là một mảng), schema riêng `schema/chinh-ta.schema.json`, bộ kiểm tra `validateChinhTa()` trong `site/shared.js`. `id` duy nhất trên **cả hai** loại dữ liệu; `lien_quan` trỏ được sang mục của phần kia. Build xuất thêm `dist/data/chinh-ta.json`.
- **Giao diện:** hai mục ngang nhau ở đầu trang ("Đồng nghĩa", "Chính tả & dễ nhầm"); cấu trúc mã để sau này thêm mục khác dễ dàng. Đường dẫn: `#/ct` (danh mục), `#/ct/tim/<chuỗi>` (tìm), `#/ct/<id>` (chi tiết; vì vậy `id` không được là `tim`).
- **Tìm kiếm:** gõ đúng một cách viết sai (có dấu) thì hiện lời nhắc cách viết đúng, ở cả hai mục. Kết quả tìm ở mục này có thêm nhóm nhỏ dẫn sang mục kia. Trang đồng nghĩa có khối "Dễ nhầm, dễ viết sai" dẫn sang các mục chính tả liên quan.
- **Căn cứ chính tả:** chỗ nào các nguồn còn khác nhau thì ghi trong trường `chuan`, không tự chọn một cách là đúng duy nhất.

#### Bổ sung loại "Hiểu sai nghĩa" (chốt 2026-12-12)

- Loại thứ tư `hieu_sai` ("Hiểu sai nghĩa") trong cùng mục Chính tả & dễ nhầm, không mở tab riêng: từ viết đúng nhưng hay bị hiểu sai vì đoán sai nghĩa một tiếng (ví dụ "vị tha": "tha" 他 là người khác, không phải "tha thứ").
- Trường riêng: `hieu_nham` (bắt buộc, mảng `{ cach_hieu, ghi_chu }`); `yeu_to[].nham` ghi tiếng đó hay bị hiểu nhầm thành gì (website tô nổi tiếng này). Mỗi từ trong `dung` phải có `giai_nghia`, ít nhất một từ có `yeu_to`; `sai` không bắt buộc. Trang chi tiết: "Nghĩa đúng", "Hay hiểu sai", "Vì sao hay hiểu sai".
- Đã chuyển `ct-yeu-diem-diem-yeu` sang loại này (giữ `id`, đặt lại `da_duyet: false` để chủ repo xem lại). Các mục khác như bàng quan, súc tích, độc giả giữ nguyên loại vì lỗi chính của chúng là viết sai.

## 14. Tab "Lời Tử tế" (chốt 2026-12-12)

Chuyển toàn bộ dữ liệu của tu-dien-tu-te (https://tu-dien-tu-te.vercel.app, 100 tình huống, 25 chương) thành mục lớn thứ ba của Thợ Chữ. Sau khi soát lại, bỏ 3 tình huống (50, 97, 98), còn 97. Chủ repo xác nhận nội dung này do mình tự soạn (xem ngoại lệ ở mục 2).

**Quyết định đã chốt:**
- Tên tab: **"Lời Tử tế"**; đường dẫn `#/ltt` (danh mục), `#/ltt/tim/<chuỗi>`, `#/ltt/chu-de/<id>` (trang chủ đề), `#/ltt/<id>` (chi tiết). `id` không được là `tim` hay `chu-de`.
- **Giữ nguyên 25 chương**, gọi là "chủ đề", bỏ chữ "Chương N:"; tên giữ đúng như bản gốc. Danh sách nằm riêng trong `data/loi-tu-te/chu-de.json`, thứ tự mảng là thứ tự hiển thị; tình huống trỏ tới bằng `chu_de`.
- **Nhãn bối cảnh** (`boi_canh`, nhiều nhãn, dùng để lọc): công sở, gia đình, tình yêu, bạn bè, người lạ, nơi công cộng, trên mạng, kinh doanh, người lớn tuổi. Do Claude gắn; tình huống 99–100 (chủ đề "Lời cuối") không gắn.
- Trường: `id` (`ltt-001`…, số giữ đúng số tình huống cũ), `tinh_huong`, `chu_de`, `boi_canh`, `cam_xuc`, `nguy_co` (`{ muc, ghi_chu }`, riêng chủ đề "Khen không Nịnh": điểm số từng nằm lẫn trong trường cảm xúc), `muc_xoa_diu` (số 0–100), `loi_dap`, `lien_quan`, `da_duyet`, `cap_nhat`.
- Lời đáp: `[...]` là chỗ cần điền (tô nổi, vẫn chép); `(...)` là lời dẫn hành động (in nghiêng, không chép khi bấm sao chép).
- **`da_duyet: true`** cho mọi tình huống ngay khi chuyển (theo yêu cầu chủ repo; có sai sót thì chủ repo báo để sửa).
- Bộ kiểm tra `validateChuDe()`, `validateLoiTuTe()` trong `site/shared.js`; build kiểm tra `chu_de` tồn tại, cảnh báo chủ đề chưa có tình huống; `duyet.mjs` đọc cả `data/loi-tu-te/` (trừ `chu-de.json`).
- Giao diện: danh mục chia theo chủ đề (khối gập/mở `<details>`), ô "Chuyển tới chủ đề" thay bảng chữ cái, lọc theo bối cảnh; trang chi tiết có nhãn "Chủ đề N · … ❧ Tình huống NN", khối cảm xúc / nguy cơ / mức xoa dịu, khối lời đáp và nút "Sao chép lời nhắn", danh sách "Cùng chủ đề"; trang chủ đề liệt kê tình huống kèm lời đáp; màn chào có mục lục. Tìm theo tình huống; "Tìm cả trong nội dung" tìm thêm trong lời đáp, cảm xúc, tên chủ đề.
- Website cũ tu-dien-tu-te giữ nguyên, không động tới.

## 15. Tab "Tiếng Việt giàu đẹp" (chốt 2026-12-12)

Lớp dữ liệu mới về từ đa nghĩa, mục lớn thứ tư của Thợ Chữ. Khác tab Đồng nghĩa: ở đây **nghĩa là nội dung chính** (định nghĩa, mẫu kết hợp, ví dụ, ranh giới giữa các nghĩa, thành ngữ), không phải chỗ treo từ thay thế.

**Quyết định đã chốt (chủ repo trả lời qua poll, 2026-12-12):**
- **Phương án tab riêng**, dữ liệu ở `data/giau-dep/*.json`, schema `schema/giau-dep.schema.json`, bộ kiểm tra `validateGiauDep()` trong `site/shared.js`. Đường dẫn `#/gd`, `#/gd/tim/<chuỗi>`, `#/gd/<id>`; `id` dạng `gd-<từ không dấu>`, không được là `tim`.
- **Phạm vi để ngỏ:** có trường `dang`; đợt đầu chỉ `da_nghia`. Sau này có thể thêm dạng khác (từ láy đẹp, từ cổ, thành ngữ...) bằng một phần tử trong `DANG_GD`.
- **Chia nghĩa:** nghĩa lớn (`nghia[]`, có `ten` ngắn) và nghĩa con (`nghia_con[]`, nếu có thì ít nhất 2). Số nghĩa lớn không cố định, **tối thiểu 2** (hai nghĩa đã là đa nghĩa).
- **Đối chiếu:** trường `doi_chieu` chỉ ghi tên từ điển, tài liệu đã đối chiếu, không chép nội dung. Claude không tự điền trường này; chủ repo ghi khi đã tự soát.
- **Đồng âm khác nghĩa** (ví dụ "chân" trong "chân lý") không gộp vào mục; dễ nhầm thì ghi một dòng trong `luu_y` (Claude đề xuất, chủ repo chưa phản đối).
- **`y_chung`** (nét nghĩa chung) là cách nhìn gợi ý, không khẳng định từ nguyên.
- **Đợt 1:** 8 từ do chủ repo chọn: ăn, đánh, chạy, bắt, đi, chịu, nặng, ngọt. Bản nháp 8 nghĩa của "chịu" do chủ repo đưa đã được soát lại: sửa "thích ướng" (nghĩa chống đỡ được, mở rộng sang vật liệu), tách "chịu ơn" khỏi nghĩa mua chịu (đưa vào `ket_hop`), tách rõ "bằng lòng làm" với "bỏ công sức", thêm nghĩa "nhận phần trách nhiệm, chi phí" (nghĩa con của "gánh lấy") và nghĩa khẩu ngữ Nam Bộ "ưng, thích".
- Ràng buộc ở mục 2 giữ nguyên: nội dung tự soạn, dữ liệu AI soạn để `da_duyet: false`.

**Giao diện:** danh mục theo bảng chữ cái, lọc theo từ loại; trang chi tiết có khung "Nét nghĩa chung", danh sách "Các nghĩa" bấm để nhảy tới, mỗi nghĩa một khối (nhãn "NGHĨA N · TÊN", nhãn phụ, định nghĩa, mẫu, ví dụ dạng thẻ, câu ví dụ, "Thay được bằng" có nút sao chép, "Phân biệt"), rồi "Kết hợp cố định", "Thành ngữ, tục ngữ", "Lưu ý". Trang đồng nghĩa và trang giàu đẹp cùng từ tự dẫn sang nhau. **Tìm kiếm:** từ gốc; cụm trong ví dụ, kết hợp, thành ngữ luôn tìm (khớp trọn tiếng, không khớp giữa chừng); câu ví dụ, định nghĩa khi bật "Tìm cả trong nội dung".
