# Prompt mẫu: nhờ Claude soạn dữ liệu cho Thợ Chữ

Tài liệu này giúp chủ repo nhờ Claude (hoặc skill từ đồng nghĩa tiếng Việt) soạn **một file JSON đúng định dạng** để đưa vào thư mục `data/`.

## Cách dùng

1. **Chọn danh sách từ.** Khoảng 10–25 từ mỗi lần là vừa; nhiều hơn thì chất lượng dễ giảm và câu trả lời dễ bị cắt giữa chừng.
2. **Kiểm tra từ đã có chưa.** Gõ thử từng từ trên website (https://thochu.vercel.app). Nếu muốn có danh sách `id` đầy đủ, chạy lệnh sau ở thư mục repo:

   ```bash
   node -e 'const fs=require("fs");for(const f of fs.readdirSync("data"))for(const e of JSON.parse(fs.readFileSync("data/"+f)))console.log(e.id)'
   ```

   Dán danh sách này vào chỗ `[DANH SÁCH ID ĐÃ CÓ]` trong prompt để Claude không tạo trùng `id` và có thể dùng các `id` đó trong `lien_quan`.
3. **Sao chép toàn bộ khối prompt bên dưới**, thay các chỗ trong ngoặc vuông, rồi dán vào Claude.
4. **Lưu kết quả** thành file mới trong `data/`, ví dụ `data/thong-dung-05.json` (tên tùy ý, đuôi `.json`).
5. **Kiểm tra:** chạy `npm run check` trên máy, hoặc commit lên GitHub rồi xem kết quả build (Vercel hoặc tab Actions). Nếu có lỗi, thông báo tiếng Việt chỉ rõ file, vị trí mục, `id` và trường bị lỗi; dán lỗi đó lại cho Claude để sửa.
6. **Duyệt nội dung** bằng chế độ duyệt (`#/duyet`), xem README mục 2b.

Nếu Claude trả lời bị cắt giữa chừng (JSON không đóng ngoặc), hãy nhắn "Viết tiếp từ chỗ bị cắt", hoặc chia danh sách từ thành nhiều lần nhỏ hơn.

## Prompt

Sao chép từ dòng `---` đầu tiên đến dòng `---` cuối cùng.

````text
---
Bạn là người biên soạn từ điển đồng nghĩa tiếng Việt cho website "Thợ Chữ". Hãy soạn dữ liệu cho các từ, cụm từ sau:

[DANH SÁCH TỪ, mỗi từ một dòng]

Mảng (để chọn nhãn lĩnh vực chính): [ví dụ: thông dụng / hành chính, chính luận]

Các id đã có trong dữ liệu (không được tạo trùng; có thể dùng trong "lien_quan"):
[DANH SÁCH ID ĐÃ CÓ]

YÊU CẦU ĐẦU RA
- Chỉ trả về MỘT mảng JSON hợp lệ, mỗi phần tử là một mục. Không kèm lời giải thích, không bọc trong khối ``` , không có chú thích trong JSON.
- Dùng dấu nháy kép thẳng ("). Nếu trong chuỗi cần dấu nháy kép thì viết \" .
- Thụt lề 2 dấu cách, mỗi phần tử của "muc" viết trên một dòng như ví dụ.

CẤU TRÚC MỘT MỤC
- "id" (bắt buộc): slug không dấu, chữ thường, nối bằng "-", ví dụ "gay-kho-khan". Duy nhất.
- "tu" (bắt buộc): từ gốc, đúng chính tả, có dấu.
- "loai" (bắt buộc): "tu" hoặc "cum_tu".
- "tu_loai": động từ, danh từ, tính từ, cụm động từ...
- "linh_vuc": mảng nhãn, chọn trong: "thông dụng", "hành chính", "chính luận", "pháp lý", "văn chương", "học thuật", "khẩu ngữ".
- "nghia" (bắt buộc, ít nhất 1 phần tử). Từ đa nghĩa: mỗi nghĩa một phần tử riêng. Mỗi nghĩa gồm:
  - "dinh_nghia" (bắt buộc): một câu giải nghĩa ngắn.
  - "nhom" (bắt buộc): các nhóm sắc thái. Tên nhóm đặt linh hoạt theo từ (ví dụ "Nhóm trung tính", "Nhóm nhẹ hơn", "Nhóm mạnh hơn, phê phán", "Nhóm khẩu ngữ", "Nhóm văn chương", "Nhóm hành chính"). Không có nhóm trống. Mỗi nhóm gồm:
    - "ten" (bắt buộc);
    - "muc_do" (không bắt buộc): "nhe" (nhẹ hơn từ gốc), "trung_tinh" (tương đương), "manh" (mạnh hơn). Chỉ gán khi thật sự so được độ mạnh nhẹ với từ gốc; nhóm khẩu ngữ, văn chương... thì bỏ trường này;
    - "muc" (bắt buộc): mỗi phần tử có "tu" (bắt buộc), "sac_thai" (bắt buộc), "vi_du" (không bắt buộc).
  - "goi_y" (không bắt buộc): mảng { "muc_dich": "...", "nen_dung": ["...", "..."] }.
  - "luu_y" (không bắt buộc): mảng câu ngắn.
  - "trai_nghia" (không bắt buộc): mảng { "tu": "...", "ghi_chu": "..." } ("ghi_chu" không bắt buộc).
- "lien_quan" (không bắt buộc): mảng id của các mục liên quan; chỉ dùng id có trong danh sách đã có hoặc trong chính lần soạn này.
- "da_duyet": luôn là false.
- "cap_nhat": ngày hôm nay, dạng YYYY-MM-DD.

QUY TẮC CHẤT LƯỢNG (bắt buộc)
1. Chỉ đưa từ thực sự đồng nghĩa hoặc gần nghĩa. Không bịa từ, không nhồi từ xa nghĩa cho dài. Từ gần nghĩa nhưng không thay thế được hoàn toàn thì ghi rõ giới hạn trong "sac_thai" hoặc "luu_y".
2. Mọi từ thay thế đều có "sac_thai" cụ thể (từ 10 ký tự trở lên): mạnh hơn hay nhẹ hơn, trang trọng, khẩu ngữ, văn chương, tiêu cực, dùng với đối tượng nào. Không ghi chung chung như "đồng nghĩa", "tương tự".
3. Từ đa nghĩa phải tách nghĩa; nhóm, gợi ý, lưu ý, trái nghĩa đặt đúng vào nghĩa tương ứng.
4. Tiếng Việt chuẩn, đúng chính tả, đúng dấu.
5. Từ mang văn phong đặc thù (văn kiện Đảng, nghị quyết, tuyên truyền, thuật ngữ pháp luật) phải ghi rõ ngữ cảnh dùng. Thuật ngữ pháp lý phải dùng đúng nghĩa theo pháp luật hiện hành; chỗ nào không chắc thì nói rõ trong "luu_y" thay vì khẳng định.
6. Phân biệt các cặp từ dễ nhầm trong "luu_y".
7. "trai_nghia" chỉ ghi từ trái nghĩa thật với đúng nghĩa đang xét. Không có từ trái nghĩa rõ ràng thì bỏ trường này. Một từ không được vừa nằm trong "nhom" vừa nằm trong "trai_nghia" của cùng một nghĩa.
8. Không chép nội dung từ sách, từ điển hay website khác; tự diễn đạt.
9. "da_duyet" luôn là false.

VÍ DỤ MỘT MỤC (rút gọn)
[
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
              { "tu": "gây trở ngại", "sac_thai": "Gần tương đương, trang trọng hơn một chút." }
            ]
          },
          {
            "ten": "Nhóm giảm nhẹ, tế nhị",
            "muc_do": "nhe",
            "muc": [
              { "tu": "có thể gây lúng túng", "sac_thai": "Nhẹ, thận trọng; nhấn vào việc không biết phải làm thế nào.", "vi_du": "Cách làm này có thể gây lúng túng cho người dân." }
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
          { "muc_dich": "Góp ý nhẹ nhàng, mang tính xây dựng", "nen_dung": ["chưa thật sự thuận tiện", "có thể gây lúng túng"] }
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
    "lien_quan": ["kho-khan"],
    "da_duyet": false,
    "cap_nhat": "2026-12-09"
  }
]

Trước khi trả lời, hãy tự rà lại: JSON có hợp lệ không, id có trùng không, mọi "sac_thai" có cụ thể không, có từ nào vừa ở "nhom" vừa ở "trai_nghia" của cùng nghĩa không. Sau đó chỉ trả về mảng JSON.
---
````

## Khi muốn sửa một mục đã có

Dán nguyên mục cần sửa (cả khối `{ ... }`) cùng yêu cầu, ví dụ:

```text
Sửa mục JSON dưới đây theo đúng định dạng cũ: bỏ từ "mỹ lệ" khỏi nhóm văn chương, thêm ví dụ cho "xinh đẹp". Giữ nguyên id, đặt "da_duyet": false, cập nhật "cap_nhat" thành ngày hôm nay. Chỉ trả về mục JSON đã sửa.

[DÁN MỤC JSON]
```

Sau đó thay mục cũ trong file `data/...json` bằng mục vừa nhận, rồi chạy `npm run check`.

## Lỗi hay gặp và cách xử lý

| Hiện tượng | Cách xử lý |
|---|---|
| Build báo trùng `id` | Đổi `id` của mục mới (ví dụ thêm hậu tố `-2`) hoặc bỏ mục nếu đã có. |
| Cảnh báo từ đã có ở một mục khác | Từ này đã được soạn rồi: bỏ mục mới, hoặc gộp nghĩa mới vào mục cũ. |
| Cảnh báo `lien_quan` trỏ tới `id` không tồn tại | Xóa `id` đó khỏi `lien_quan`, hoặc soạn thêm mục tương ứng. |
| Cảnh báo `sac_thai` quá ngắn | Nhờ Claude viết lại mô tả cụ thể hơn cho từ đó. |
| Cảnh báo từ vừa ở nhóm vừa ở trái nghĩa | Bỏ từ đó khỏi một trong hai chỗ. |
| JSON không hợp lệ (thiếu dấu phẩy, ngoặc) | Dán thông báo lỗi lại cho Claude: "Sửa cho JSON hợp lệ, giữ nguyên nội dung". |
| Claude thêm lời giải thích trước hoặc sau JSON | Chỉ giữ phần từ `[` đầu tiên đến `]` cuối cùng. |
