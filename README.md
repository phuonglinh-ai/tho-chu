# Thợ Chữ

*Gọt giũa từng con chữ.*

Website tra cứu từ đồng nghĩa, gần nghĩa tiếng Việt, **phân nhóm theo sắc thái**: nhẹ hơn, tương đương hay mạnh hơn, trang trọng hay khẩu ngữ. Với mỗi từ, website cho biết cách dùng từng từ thay thế, gợi ý nên chọn từ nào cho mục đích nào, những điều cần lưu ý và các từ trái nghĩa.

- Địa chỉ: **https://phuonglinh-ai.github.io/tho-chu/**
- Địa chỉ chính trên Vercel: **https://thochu.vercel.app** (xem mục 5b)
- Tìm được cả khi gõ có dấu lẫn không dấu ("khó khăn" hay "kho khan").
- Tra ngược: gõ "trở ngại" cũng ra mục "gây khó khăn", vì "gây trở ngại" nằm trong một nhóm đồng nghĩa của mục đó.
- Phần **Chính tả & dễ nhầm**: từ hay viết sai, từ Hán Việt dễ viết nhầm, cặp từ dễ dùng lẫn, từ hay bị hiểu sai nghĩa (xem mục 2c).
- Phần **Lời Tử tế**: 97 tình huống khó nói hằng ngày, mỗi tình huống một lời hồi đáp tử tế, xếp theo 25 chủ đề (xem mục 2d).
- Phần **Tiếng Việt giàu đẹp**: từ đa nghĩa, mỗi nghĩa kèm ví dụ, kết hợp cố định và thành ngữ (xem mục 2e).
- Website hoàn toàn tĩnh: chỉ đọc dữ liệu JSON trong thư mục `data/`, không có máy chủ, không lưu gì của người dùng.

---

## 1. Thêm dữ liệu từ GitHub web

Mỗi file trong `data/` là **một mảng** các mục từ, viết theo đúng định dạng mô tả ở mục 4 của [CLAUDE.md](CLAUDE.md). Cách nhanh nhất để có file đúng định dạng là dùng prompt mẫu trong [docs/prompt-tao-du-lieu.md](docs/prompt-tao-du-lieu.md).

### Trên máy tính

1. Mở repo trên GitHub, bấm vào thư mục **`data`**.
2. Bấm **Add file** (góc phải), rồi chọn:
   - **Upload files** nếu đã có sẵn file `.json` trên máy; kéo file vào trang. Hoặc:
   - **Create new file** để gõ (dán) nội dung trực tiếp. Đặt tên file có đuôi `.json`, ví dụ `thong-dung-05.json`.
3. Kéo xuống cuối trang, ghi một dòng mô tả ngắn (ví dụ "Thêm 25 từ thông dụng"), chọn **Commit directly to the `main` branch**, bấm **Commit changes**.
4. Mở tab **Actions** của repo để theo dõi. Dấu ✓ xanh là xong; khoảng **1–2 phút** sau website được cập nhật.

> **Nếu deploy bằng Vercel** (mục 5b): các bước 1–3 giữ nguyên. Ở bước 4, theo dõi trên trang **Deployments** của dự án trong Vercel (hoặc ứng dụng Vercel trên điện thoại). Trên GitHub, cạnh commit vừa tạo có dấu chấm vàng (đang build), ✓ xanh (xong) hoặc ✗ đỏ (lỗi); bấm vào dấu đó để mở trang Vercel tương ứng.

### Trên điện thoại

Ứng dụng GitHub trên điện thoại không tải file lên được, nên hãy dùng **trình duyệt** (Safari, Chrome):

1. Mở `github.com/phuonglinh-ai/tho-chu`, đăng nhập.
2. Nếu giao diện thiếu nút **Add file**, mở menu trình duyệt và chọn **Xem bản dành cho máy tính** (Request Desktop Site).
3. Làm tiếp như các bước 1–4 ở trên. Với **Create new file**, có thể dán nội dung JSON đã nhận từ Claude.

---

## 2. Sửa một mục có sẵn

1. Vào thư mục `data/`, mở file chứa mục cần sửa. (Chưa biết mục nằm file nào thì gõ `id` của mục vào ô tìm kiếm của repo, phím tắt `t` hoặc `/`.)
2. Bấm biểu tượng **bút chì** (Edit this file).
3. Sửa nội dung, rồi **Commit changes** như trên.

### Đánh dấu đã duyệt

Dữ liệu do AI soạn có `"da_duyet": false`, và website hiện nhãn **Chưa duyệt** ở các mục này. Sau khi đọc lại và thấy mục ổn:

```json
"da_duyet": true,
"cap_nhat": "2026-12-09"
```

Đổi `false` thành `true` (không có dấu ngoặc kép), cập nhật ngày nếu muốn, rồi commit.

Duyệt nhiều mục một lúc thì dùng chế độ duyệt (mục 2b) và lệnh `npm run duyet`, khỏi phải sửa tay từng mục.

---

## 2b. Duyệt dữ liệu ngay trên website (chế độ duyệt)

Dùng được cả trên điện thoại. Người xem bình thường không thấy gì khác.

### Bật và dùng

1. Mở **https://thochu.vercel.app/#/duyet** (hoặc thêm `#/duyet` vào sau địa chỉ GitHub Pages). Chế độ duyệt được bật và **giữ trên trình duyệt đó** cho tới khi bấm **Tắt chế độ duyệt**.
2. Ở danh mục có khung **Chế độ duyệt**: số mục đã xem (ví dụ "Đã xem 32/50"), nút lọc **Chưa xem** / **Cần sửa**, và cạnh mỗi mục một nhãn nhỏ: *Chưa xem*, *Ổn*, *Cần sửa* hoặc *Đã duyệt* (mục đã có `"da_duyet": true` trong dữ liệu, không cần xem lại).
3. Mở một mục, đọc hết, cuối trang có khung **Duyệt mục này**:
   - **Ổn**: mục dùng được.
   - **Cần sửa**: ghi ngắn cần sửa gì (bắt buộc), ví dụ `bỏ từ "mỹ lệ"`, rồi bấm **Lưu "Cần sửa"**.
   - Đổi ý thì bấm nút kia, hoặc **Xóa trạng thái**. Liên kết **Mục chưa xem tiếp theo** đưa sang mục kế tiếp.
4. Bấm nút tiến độ ở góc trên (ví dụ ✓ 32/50) hoặc **Xuất kết quả** để mở màn tổng hợp.

> Kết quả duyệt **chỉ nằm trên trình duyệt của thiết bị đang dùng** (localStorage): không gửi đi đâu, không ghi vào repo. Duyệt trên điện thoại thì xuất kết quả trên điện thoại. Xóa dữ liệu duyệt web hoặc dùng tab ẩn danh sẽ mất kết quả.

### Xuất kết quả

Màn **Xuất kết quả** (`#/duyet`) tạo một đoạn văn bản, bấm **Sao chép kết quả**:

```
Duyệt: quan-trong, phat-trien, kho-khan
Cần sửa:
- dep: bỏ từ "mỹ lệ"
- the-hien: bỏ nghĩa 3
```

Sau đó chọn một trong hai cách:

- **Dán cho Claude.** Claude sửa các mục "Cần sửa" theo ghi chú và đổi `da_duyet` thành `true` cho các mục "Duyệt".
- **Tự chạy lệnh trên máy** (chỉ đổi cờ cho các mục "Duyệt"; các mục "Cần sửa" vẫn phải sửa nội dung):

  ```bash
  npm run duyet -- --tep ket-qua.txt --thu
  ```

  (`ket-qua.txt` là file chứa đoạn vừa sao chép; `--thu` là chạy thử, chỉ in ra sẽ sửa gì.) Thấy đúng thì bỏ `--thu`:

  ```bash
  npm run duyet -- --tep ket-qua.txt
  ```

  Rồi commit và push như thường lệ.

### Lệnh `npm run duyet`

- Nhận `id` theo ba cách: ghi thẳng (`npm run duyet -- kho-khan phuc-tap`), đọc từ file (`--tep ket-qua.txt`), hoặc dán vào stdin (`pbpaste | npm run duyet` trên macOS). Với đoạn xuất từ website, lệnh chỉ lấy các `id` trên dòng **Duyệt:** và bỏ qua phần **Cần sửa**.
- Đổi `"da_duyet"` thành `true` và `"cap_nhat"` thành ngày hôm nay (đổi ngày bằng `--ngay 2026-12-10`) cho đúng các mục đó trong `data/*.json` và `data/chinh-ta/*.json`. Chỉ sửa đúng hai giá trị này, **giữ nguyên định dạng file**.
- Báo các `id` không tìm thấy và các mục đã duyệt sẵn, rồi tự chạy lại `npm run check`.

---

## 2c. Phần "Chính tả & dễ nhầm"

Đầu trang có hai mục ngang nhau: **Đồng nghĩa** và **Chính tả & dễ nhầm** (địa chỉ `#/ct`). Phần thứ hai gồm ba loại:

- **Dễ nhầm nghĩa** (`nham_nghia`): cặp, nhóm từ hay dùng lẫn, ví dụ "tiếp nhận / tiếp thu".
- **Lỗi chính tả** (`chinh_ta`): cách viết sai hay gặp, ví dụ "khơi dậy" (không viết "khơi dạy").
- **Hán Việt** (`han_viet`): từ Hán Việt hay viết sai, có giải nghĩa từng tiếng, ví dụ "bàng quan" (không viết "bàng quang").
- **Hiểu sai nghĩa** (`hieu_sai`): từ viết đúng nhưng hay bị hiểu sai vì đoán sai nghĩa một tiếng, ví dụ "vị tha" ("tha" là người khác, không phải "tha thứ"). Mỗi mục ghi nghĩa đúng, nghĩa từng tiếng (tiếng hay bị hiểu nhầm có trường `nham`, website tô nổi) và các cách hiểu sai hay gặp (`hieu_nham`). Dữ liệu đợt đầu ở `data/chinh-ta/hieu-sai-01.json`.

Từ láy không thành loại riêng: từ láy nào hay viết sai hay dễ nhầm thì gắn nhãn "từ láy".

- **Dữ liệu** nằm ở `data/chinh-ta/*.json` (mỗi file là một mảng các mục), định dạng mô tả trong `schema/chinh-ta.schema.json`. Thêm, sửa file trong thư mục này y như với `data/` (mục 1, mục 2). `id` không được trùng với bất kỳ mục nào, kể cả mục đồng nghĩa; nên bắt đầu bằng `ct-`.
- **Soạn dữ liệu:** dùng prompt riêng ở cuối [docs/prompt-tao-du-lieu.md](docs/prompt-tao-du-lieu.md).
- **Tìm kiếm:** gõ đúng một cách viết sai có dấu (ví dụ "sơ xuất") thì website nhắc cách viết đúng, ở cả hai mục. Kết quả tìm ở mục này có thêm nhóm nhỏ dẫn sang mục kia.
- **Liên kết chéo:** trang đồng nghĩa có khối "Dễ nhầm, dễ viết sai" khi một mục chính tả trỏ tới nó qua `lien_quan`, hoặc có cùng cách viết đúng.
- **Duyệt:** chế độ duyệt và lệnh `npm run duyet` dùng chung cho cả hai phần.

## 2d. Phần "Lời Tử tế"

Mục thứ ba ở đầu trang (địa chỉ `#/ltt`), chuyển từ website cũ "Từ điển của sự Tử tế" (nội dung chủ repo tự soạn). Mỗi tình huống có: cảm xúc dễ nổi lên ("Cảm xúc xáo động"), mức độ xoa dịu, và một lời hồi đáp tử tế có nút sao chép.

- **Chủ đề thay cho Chương.** Danh sách chủ đề nằm riêng trong `data/loi-tu-te/chu-de.json` (mảng các `{ "id", "ten", "mo_ta" }`); **thứ tự trong mảng là thứ tự hiển thị** (Chủ đề 1, 2, ...). Mỗi tình huống chỉ ghi `"chu_de": "<id chủ đề>"`. Muốn đổi tên, đổi thứ tự hay thêm chủ đề: chỉ sửa file này. Muốn chuyển một tình huống sang chủ đề khác: sửa `chu_de` của tình huống đó.
- **Bối cảnh** (`boi_canh`): nhãn phụ, gắn được nhiều nhãn (công sở, gia đình, tình yêu, bạn bè, người lạ, nơi công cộng, trên mạng, kinh doanh, người lớn tuổi). Website dùng để lọc trong danh mục.
- **Tình huống** nằm ở `data/loi-tu-te/tinh-huong-*.json` (mỗi file là một mảng), định dạng trong `schema/loi-tu-te.schema.json`. `id` theo quy ước `ltt-` và số ba chữ số (`ltt-101`); số này là "Tình huống 101" trên website.
- **Trong lời đáp:** chỗ người dùng tự điền viết trong ngoặc vuông `[Tên dự án]` (website tô nổi, vẫn chép kèm khi sao chép); lời dẫn hành động viết trong ngoặc tròn `(Nhắn tin)` (website in nghiêng, **không** chép khi sao chép).
- **Tình huống khen** (chủ đề "Khen không Nịnh") dùng `nguy_co` (`{ "muc": 70, "ghi_chu": "nguy cơ lộ" }`, hiển thị "Nguy cơ thành nịnh 70/100") thay cho `cam_xuc`.
- **Danh mục** chia theo chủ đề, mỗi chủ đề gập/mở được; ô "Chuyển tới chủ đề" thay cho bảng chữ cái. Mỗi chủ đề có trang riêng (`#/ltt/chu-de/<id>`) liệt kê mọi tình huống kèm lời đáp. Màn chào có mục lục 25 chủ đề.
- **Tìm kiếm:** tìm theo tình huống; bật "Tìm cả trong nội dung" thì tìm cả trong lời đáp, cảm xúc và tên chủ đề.
- **Soạn thêm:** dùng prompt riêng ở cuối [docs/prompt-tao-du-lieu.md](docs/prompt-tao-du-lieu.md). Chế độ duyệt và `npm run duyet` dùng chung.

## 2e. Phần "Tiếng Việt giàu đẹp"

Mục thứ tư ở đầu trang (địa chỉ `#/gd`). Đợt đầu chỉ có **từ đa nghĩa** (`"dang": "da_nghia"`); trường `dang` để ngỏ cho các dạng khác sau này (từ láy đẹp, từ cổ, thành ngữ...).

- **Dữ liệu** nằm ở `data/giau-dep/*.json` (mỗi file là một mảng), định dạng trong `schema/giau-dep.schema.json`. `id` nên bắt đầu bằng `gd-` (ví dụ `gd-chiu`), không được là `tim`.
- **Một mục** gồm: từ (`tu`), từ loại, nét nghĩa chung (`y_chung`, cách nhìn gợi ý, không phải từ nguyên), các **nghĩa lớn** (`nghia`, ít nhất 2), kết hợp cố định (`ket_hop`), thành ngữ (`thanh_ngu`), lưu ý (`luu_y`), tên từ điển đã đối chiếu (`doi_chieu`, chỉ ghi tên, không chép nội dung).
- **Mỗi nghĩa lớn** có tên ngắn (`ten`), định nghĩa, nhãn (khẩu ngữ, Nam Bộ, nói tránh...), mẫu kết hợp (`mau`), ví dụ ngắn (`vi_du`), câu ví dụ (`cau`), từ thay được (`dong_nghia`), ranh giới với nghĩa bên cạnh (`phan_biet`). Nghĩa nào cần chia nhỏ thì dùng `nghia_con` (ít nhất 2 nghĩa con, mỗi nghĩa con có ví dụ riêng).
- **Đồng âm khác nghĩa** (ví dụ "chân" trong "chân lý") không gộp vào mục; nếu dễ nhầm thì ghi một dòng trong `luu_y`.
- **Tìm kiếm:** gõ từ gốc ("chịu"), hoặc một cách nói nằm trong ví dụ, kết hợp, thành ngữ ("mua chịu", "ăn ảnh") đều ra mục; bật "Tìm cả trong nội dung" thì tìm thêm trong câu ví dụ và định nghĩa.
- **Liên kết chéo:** nếu tab Đồng nghĩa có mục cùng từ, hai trang tự dẫn sang nhau.
- **Duyệt:** chế độ duyệt và `npm run duyet` dùng chung.

---

## 3. Khi build thất bại

Nếu file mới có lỗi, bước build trong tab **Actions** có dấu ✗ đỏ, và **website đang chạy được giữ nguyên**, không bị hỏng.

Để xem lỗi: tab **Actions**, bấm lần chạy bị đỏ, bấm **Kiểm tra và build**, mở bước **Kiểm tra dữ liệu và build**. Mỗi lỗi ghi rõ file, số thứ tự mục, `id` và trường bị lỗi, ví dụ:

```
✗ data/thong-dung-05.json, mục #3 (id "vui-mung"): trường nghia[0].nhom[1].muc[0].sac_thai: không được để trống.
✗ data/thong-dung-05.json: lỗi cú pháp JSON ở dòng 41, cột 7. Thường do thiếu/thừa dấu phẩy, thiếu ngoặc...
✗ Trùng id "kho-khan": data/mau.json, mục #2 (...) và data/thong-dung-05.json, mục #7 (...).
```

- `mục #3` là mục thứ ba trong mảng của file đó (đếm từ 1).
- `nghia[0].nhom[1].muc[0]` nghĩa là: nghĩa thứ 1, nhóm thứ 2, từ thứ 1 (trong đường dẫn trường, máy đếm từ 0).

Sửa file theo thông báo rồi commit lại; Actions tự chạy lần nữa.

### Xem lỗi trên Vercel

Khi dùng Vercel, dữ liệu lỗi cũng làm build dừng lại và **website đang chạy được giữ nguyên**: bản deploy lỗi có trạng thái **Error** và không được đưa lên Production.

Để xem lỗi: vào dự án trên Vercel, tab **Deployments**, bấm bản có trạng thái **Error**, mở phần **Build Logs**. Các dòng lỗi giống hệt ví dụ ở trên (cùng định dạng, cùng tiếng Việt). Cũng có thể bấm dấu ✗ đỏ cạnh commit trên GitHub, chọn **Details** để tới thẳng trang này.

Dòng bắt đầu bằng **⚠** chỉ là **cảnh báo** (ví dụ mô tả sắc thái quá ngắn, `lien_quan` trỏ tới mục chưa có), không làm hỏng build, nhưng nên xem lại.

---

## 4. Chạy thử trên máy

Cần Node.js 20 trở lên.

```bash
npm run check
```

Lệnh trên chỉ kiểm tra dữ liệu, không tạo file. Để dựng website:

```bash
npm run build
```

Website được tạo trong thư mục `dist/`. Mở thử bằng một máy chủ tĩnh:

```bash
npx serve dist
```

hoặc:

```bash
python3 -m http.server -d dist
```

rồi mở địa chỉ mà lệnh in ra (không mở trực tiếp file `index.html`, vì trình duyệt chặn đọc JSON từ file).

---

## 5. Bật GitHub Pages (làm một lần)

1. Vào **Settings** của repo, chọn **Pages** ở cột trái.
2. Ở mục **Build and deployment**, phần **Source**, chọn **GitHub Actions**.
3. Vào tab **Actions**, chọn workflow **Build và deploy**, bấm **Run workflow** (hoặc chỉ cần push một commit lên `main`).

Repo phải để **Public** thì GitHub Pages mới chạy với gói miễn phí. Vì vậy mọi dữ liệu trong `data/` đều công khai: chỉ đưa vào nội dung tự soạn, không chép từ sách, từ điển hay website khác.

---

## 5b. Deploy bằng Vercel (cách deploy chính)

Vercel tự lấy code từ GitHub, chạy lệnh build và đưa website lên sau mỗi commit lên `main`, giống những gì GitHub Actions làm ở mục 5. Cấu hình build đã ghi sẵn trong file `vercel.json`, nên không cần chỉnh gì trên giao diện Vercel.

### Kết nối lần đầu (làm một lần)

1. Đăng nhập https://vercel.com bằng tài khoản GitHub.
2. Bấm **Add New… → Project**.
3. Ở danh sách repo, tìm **tho-chu**, bấm **Import**. (Không thấy repo thì bấm **Adjust GitHub App Permissions** để cấp quyền cho Vercel đọc repo này.)
4. Ở màn cấu hình:
   - **Project Name:** `tho-chu` (tên này quyết định địa chỉ, ví dụ `tho-chu.vercel.app`).
   - **Framework Preset:** để **Other**.
   - **Root Directory:** để nguyên `./`.
   - **Build and Output Settings:** không cần sửa; `vercel.json` đã quy định lệnh build là `npm run build` và thư mục kết quả là `dist`.
5. Bấm **Deploy**. Khoảng 1 phút sau, Vercel hiện ảnh chụp website và địa chỉ. Ghi địa chỉ đó vào đầu README này. (Đã làm: https://thochu.vercel.app)

### Sau đó

- **Thêm hoặc sửa dữ liệu:** làm như mục 1 và 2, không có gì khác. Mỗi commit lên `main` là Vercel tự build và cập nhật website.
- **Bản xem trước:** commit lên một nhánh khác `main` (hoặc mở pull request) thì Vercel tạo một link xem thử riêng, không ảnh hưởng website chính. Tiện khi muốn xem một đợt dữ liệu mới trước khi đưa vào `main`.
- **Quay lại bản cũ:** trên trang Deployments, chọn một bản Ready trước đó, bấm **⋯ → Promote to Production** (hoặc **Instant Rollback**).
- **Gói miễn phí (Hobby)** đủ dùng cho Thợ Chữ, với điều kiện website dùng cho mục đích phi thương mại.

### GitHub Pages chạy song song thì sao?

Workflow GitHub Actions và GitHub Pages (mục 5) vẫn còn nguyên trong repo. Chọn một trong hai:

- **Giữ cả hai (không phải làm gì):** mỗi commit cập nhật cả hai địa chỉ. GitHub Pages thành bản dự phòng nếu Vercel gặp sự cố.
- **Chỉ dùng Vercel:**
  1. **Settings → Pages**, phần Source chọn **None** (hoặc bấm **Unpublish site**) để gỡ website trên GitHub Pages.
  2. Tab **Actions**, chọn workflow **Build và deploy**, bấm **⋯ → Disable workflow**. Workflow tạm ngưng, không báo lỗi đỏ mỗi lần commit; file vẫn giữ trong repo, muốn dùng lại thì bấm **Enable workflow**.

Cùng một bản build chạy được ở cả hai nơi (website dùng đường dẫn tương đối), nên chuyển qua lại lúc nào cũng được.

---

## 6. Cấu trúc repo

```
data/          Dữ liệu nguồn (mỗi file là một mảng các mục)
data/chinh-ta/ Dữ liệu phần Chính tả & dễ nhầm
data/loi-tu-te/ Dữ liệu phần Lời Tử tế: chu-de.json (danh sách chủ đề) và tinh-huong-*.json
data/giau-dep/ Dữ liệu phần Tiếng Việt giàu đẹp
schema/        JSON Schema: entry (đồng nghĩa), chinh-ta, loi-tu-te, loi-tu-te-chu-de, giau-dep (tài liệu, gợi ý khi soạn trong VS Code)
scripts/       build.mjs: kiểm tra, gộp dữ liệu, tạo chỉ mục tìm kiếm; duyet.mjs: đánh dấu đã duyệt
site/          Mã nguồn website (HTML, CSS, JavaScript thuần, font)
docs/          Prompt mẫu để nhờ Claude soạn dữ liệu
.github/       Workflow build và deploy
vercel.json    Cấu hình deploy trên Vercel
```

Font Playfair Display và Inter dùng theo giấy phép SIL Open Font License (xem `site/fonts/OFL-*.txt`).
