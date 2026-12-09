# Thợ Chữ

*Gọt giũa từng con chữ.*

Website tra cứu từ đồng nghĩa, gần nghĩa tiếng Việt, **phân nhóm theo sắc thái**: nhẹ hơn, tương đương hay mạnh hơn, trang trọng hay khẩu ngữ. Với mỗi từ, website cho biết cách dùng từng từ thay thế, gợi ý nên chọn từ nào cho mục đích nào, những điều cần lưu ý và các từ trái nghĩa.

- Địa chỉ: **https://phuonglinh-ai.github.io/tho-chu/**
- Tìm được cả khi gõ có dấu lẫn không dấu ("khó khăn" hay "kho khan").
- Tra ngược: gõ "trở ngại" cũng ra mục "gây khó khăn", vì "gây trở ngại" nằm trong một nhóm đồng nghĩa của mục đó.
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

## 6. Cấu trúc repo

```
data/          Dữ liệu nguồn (mỗi file là một mảng các mục)
schema/        JSON Schema của một mục (tài liệu, gợi ý khi soạn trong VS Code)
scripts/       build.mjs: kiểm tra, gộp dữ liệu, tạo chỉ mục tìm kiếm
site/          Mã nguồn website (HTML, CSS, JavaScript thuần, font)
docs/          Prompt mẫu để nhờ Claude soạn dữ liệu
.github/       Workflow build và deploy
```

Font Playfair Display và Inter dùng theo giấy phép SIL Open Font License (xem `site/fonts/OFL-*.txt`).
