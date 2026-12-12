# Prompt mẫu: nhờ Claude soạn dữ liệu cho Thợ Chữ

Tài liệu này giúp chủ repo nhờ Claude (hoặc skill từ đồng nghĩa tiếng Việt) soạn **một file JSON đúng định dạng** để đưa vào thư mục `data/`.

Phần **Chính tả & dễ nhầm** (thư mục `data/chinh-ta/`) có prompt riêng ở cuối tài liệu: xem mục "Prompt cho phần Chính tả & dễ nhầm".

## Cách dùng

1. **Chọn danh sách từ.** Khoảng 10–25 từ mỗi lần là vừa; nhiều hơn thì chất lượng dễ giảm và câu trả lời dễ bị cắt giữa chừng.
2. **Kiểm tra từ đã có chưa.** Gõ thử từng từ trên website (https://thochu.vercel.app). Nếu muốn có danh sách `id` đầy đủ, chạy lệnh sau ở thư mục repo:

   ```bash
   node -e 'const fs=require("fs");for(const d of ["data","data/chinh-ta"])if(fs.existsSync(d))for(const f of fs.readdirSync(d).filter(f=>f.endsWith(".json")))for(const e of JSON.parse(fs.readFileSync(d+"/"+f)))console.log(e.id)'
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

## Prompt cho phần Chính tả & dễ nhầm

Dùng cho thư mục `data/chinh-ta/` (schema ở `schema/chinh-ta.schema.json`). Cách dùng giống phần trên: liệt kê `id` đã có bằng lệnh ở bước 2, dán prompt, lưu kết quả thành file mới, ví dụ `data/chinh-ta/dot-02.json`, rồi chạy `npm run check`.

Có ba loại mục (`dang`):

- `nham_nghia`: cặp, nhóm từ dễ nhầm nghĩa hoặc cách dùng (tiếp nhận / tiếp thu). Cần ít nhất 2 từ trong `dung`, từ nào cũng có `giai_nghia`.
- `chinh_ta`: lỗi viết sai chính tả (khơi dậy, không viết "khơi dạy"). Bắt buộc có `sai`.
- `han_viet`: từ Hán Việt hay viết sai, đọc sai (bàng quan, không viết "bàng quang"). Bắt buộc có `sai`; nên có `yeu_to` giải nghĩa từng tiếng.
- `hieu_sai`: từ viết đúng nhưng hay bị hiểu sai vì đoán sai nghĩa một tiếng (vị tha: "tha" là người khác, không phải "tha thứ"). Mỗi từ trong `dung` có `giai_nghia`; ít nhất một từ có `yeu_to`, và tiếng hay bị hiểu nhầm có thêm `nham` (bị hiểu nhầm thành gì). Bắt buộc có `hieu_nham`. Không bắt buộc `sai`.

Từ láy không phải loại riêng: chỉ đưa từ láy hay viết sai hoặc hay nhầm, gắn nhãn `"từ láy"` trong `nhan`.

````text
---
Bạn là người biên soạn mục "Chính tả & dễ nhầm" cho website tiếng Việt "Thợ Chữ". Hãy soạn dữ liệu cho các trường hợp sau:

[DANH SÁCH: mỗi dòng một từ, một cặp từ, hoặc một cách viết sai hay gặp]

Các id đã có trong dữ liệu (không được tạo trùng; có thể dùng trong "lien_quan" để trỏ sang mục đồng nghĩa hoặc chính tả):
[DANH SÁCH ID ĐÃ CÓ]

YÊU CẦU ĐẦU RA
- Chỉ trả về MỘT mảng JSON hợp lệ. Không kèm lời giải thích, không bọc trong khối ``` , không có chú thích trong JSON.
- Dấu nháy kép thẳng ("); trong chuỗi cần nháy kép thì viết \" . Thụt lề 2 dấu cách.

CẤU TRÚC MỘT MỤC
{
  "id": "ct-...",                 // bắt đầu bằng "ct-", chữ thường không dấu, nối bằng "-"; không trùng id đã có
  "dang": "chinh_ta",             // "nham_nghia" | "chinh_ta" | "han_viet" | "hieu_sai"
  "tieu_de": "khơi dậy",          // chinh_ta, han_viet: cách viết đúng; nham_nghia: các từ nối bằng " / "
  "nhan": ["vần"],                // không bắt buộc; gợi ý: hỏi/ngã, s/x, ch/tr, d/gi/r, l/n, n/ng, c/t, i/y, vần, từ láy, Hán Việt, viết hoa
  "tom_tat": "Viết \"khơi dậy\", không viết \"khơi dạy\".",   // một câu nêu quy tắc
  "dung": [                       // cách viết, cách dùng đúng; nham_nghia cần ít nhất 2 từ, mỗi từ có giai_nghia
    {
      "tu": "khơi dậy",
      "giai_nghia": "...",        // nghĩa, cách dùng
      "vi_du": "...",             // không bắt buộc
      "han": "...",               // chữ Hán của cả từ, CHỈ ghi khi chắc chắn
      "yeu_to": [ { "chu": "...", "han": "...", "nghia": "...", "nham": "..." } ]   // Hán Việt: nghĩa từng tiếng; "han" chỉ ghi khi chắc chắn; "nham" chỉ dùng ở hieu_sai
    }
  ],
  "sai": [ { "tu": "khơi dạy", "ghi_chu": "..." } ],   // bắt buộc với chinh_ta, han_viet; ghi_chu: vì sao hay sai, hoặc nghĩa khác của cách viết này
  "hieu_nham": [ { "cach_hieu": "...", "ghi_chu": "..." } ],   // bắt buộc với hieu_sai: cách hiểu sai hay gặp, vì sao
  "giai_thich": ["..."],          // vì sao viết như vậy / cách phân biệt
  "meo_nho": "...",               // không bắt buộc
  "chuan": "...",                 // CHỈ ghi khi từ điển, quy định còn khác nhau; nêu cả hai cách, không tự chọn một cách là đúng duy nhất
  "lien_quan": ["..."],           // id có trong danh sách ở trên
  "da_duyet": false,
  "cap_nhat": "[NGÀY HÔM NAY, YYYY-MM-DD]"
}
(Các dòng // ở trên chỉ để giải thích, KHÔNG được có trong JSON trả về.)

QUY TẮC CHẤT LƯỢNG
- Chỉ đưa lỗi, cặp dễ nhầm có thật và phổ biến. Không bịa cách viết sai, không bịa từ.
- Nội dung tự soạn, không chép từ từ điển, sách hay website khác.
- Giải nghĩa Hán Việt và chữ Hán phải chính xác; không chắc thì bỏ trường "han", và không đưa giải thích nguồn gốc mình không chắc.
- Trường hợp các nguồn còn khác nhau (ví dụ "bảo đảm"/"đảm bảo", i/y) thì ghi rõ trong "chuan", không khẳng định một cách là sai.
- Mẹo nhớ có ngoại lệ thì nói rõ là có ngoại lệ.
- Tiếng Việt chuẩn, đúng chính tả, đúng dấu. Toàn bộ "da_duyet": false.

Trước khi trả lời, hãy tự rà lại: JSON hợp lệ, id không trùng, mục chinh_ta/han_viet đều có "sai", mục nham_nghia có ít nhất 2 từ trong "dung", mục hieu_sai có "hieu_nham" và "yeu_to". Sau đó chỉ trả về mảng JSON.
---
````

Lỗi hay gặp riêng của phần này:

| Hiện tượng | Cách xử lý |
|---|---|
| Thiếu trường `sai` | Mục `chinh_ta`, `han_viet` phải có cách viết sai. Nếu thực ra là hai từ dễ nhầm nghĩa thì đổi `dang` thành `nham_nghia`. |
| `dung` phải có ít nhất 2 phần tử | Mục `nham_nghia` cần đủ các từ để phân biệt, từ nào cũng có `giai_nghia`. |
| Một từ vừa ở `dung` vừa ở `sai` | Bỏ khỏi một trong hai chỗ. |
| `id` là `tim` | `tim` dành cho đường dẫn tìm kiếm của website; đặt id khác (nên bắt đầu bằng `ct-`). |

## Prompt cho phần Lời Tử tế

Dùng cho thư mục `data/loi-tu-te/` (schema ở `schema/loi-tu-te.schema.json`). Trước khi dán prompt:

1. Mở `data/loi-tu-te/chu-de.json`, chép danh sách `id` và tên chủ đề vào chỗ `[DANH SÁCH CHỦ ĐỀ]`. Cần chủ đề mới thì thêm vào file này trước (thứ tự trong mảng là thứ tự hiển thị).
2. Xem số `id` lớn nhất đang có (hiện là `ltt-100`), ghi số tiếp theo vào chỗ `[SỐ BẮT ĐẦU]`.
3. Lưu kết quả thành file mới, ví dụ `data/loi-tu-te/tinh-huong-05.json`, rồi chạy `npm run check`.

````text
---
Bạn là người biên soạn mục "Lời Tử tế" cho website tiếng Việt "Thợ Chữ": những tình huống giao tiếp khó nói hằng ngày, mỗi tình huống một lời hồi đáp tử tế, khéo léo, giữ được tình cảm và lòng tự trọng của cả hai bên. Hãy soạn dữ liệu cho các tình huống sau:

[DANH SÁCH TÌNH HUỐNG, mỗi dòng một tình huống, có thể ghi kèm chủ đề mong muốn]

Danh sách chủ đề (chỉ được dùng các id này cho "chu_de"):
[DANH SÁCH CHỦ ĐỀ: id = tên]

id bắt đầu từ ltt-[SỐ BẮT ĐẦU], tăng dần, ba chữ số (ltt-101, ltt-102, ...).

YÊU CẦU ĐẦU RA
- Chỉ trả về MỘT mảng JSON hợp lệ. Không kèm lời giải thích, không bọc trong khối ``` , không có chú thích trong JSON.
- Dấu nháy kép thẳng ("); trong chuỗi cần nháy kép thì viết \" . Thụt lề 2 dấu cách.

CẤU TRÚC MỘT MỤC
{
  "id": "ltt-101",
  "tinh_huong": "Sếp yêu cầu làm thêm tối thứ 7",   // ngắn gọn như một tiêu đề; lời người khác nói thì đặt trong nháy: Sếp nói: \"...\"
  "chu_de": "tu-choi-ranh-gioi",                    // id trong danh sách chủ đề
  "boi_canh": ["công sở"],                          // một hoặc vài nhãn: công sở, gia đình, tình yêu, bạn bè, người lạ, nơi công cộng, trên mạng, kinh doanh, người lớn tuổi
  "cam_xuc": "Muốn hét KHÔNG",                      // cảm xúc, phản ứng tự nhiên dễ nổi lên; ngắn, có thể dạng "Tức giận/Tủi thân"
  "muc_xoa_diu": 85,                                // số nguyên 0–100: lời đáp xoa dịu được tình huống đến mức nào
  "loi_dap": "Em có lịch cá nhân không dời được tối thứ 7. ...",
  "da_duyet": false,
  "cap_nhat": "[NGÀY HÔM NAY, YYYY-MM-DD]"
}
(Các dòng // ở trên chỉ để giải thích, KHÔNG được có trong JSON trả về.)

Riêng tình huống khen (chủ đề khen-khong-ninh): thay "cam_xuc" bằng
  "nguy_co": { "muc": 70, "ghi_chu": "nguy cơ lộ" }   // 0–100: nguy cơ lời khen bị xem là nịnh; ghi chú ngắn

QUY TẮC CHO LỜI ĐÁP
- Một đến ba câu, nói được thành lời ngay, tự nhiên như người thật nói; xưng hô hợp với quan hệ (em/anh chị, cháu/bác, tớ/cậu...).
- Tử tế nhưng không nhún nhường quá mức, không nịnh, không nói dối gây hại; từ chối thì vẫn rõ ràng.
- Chỗ người dùng phải tự điền viết trong ngoặc vuông, viết hoa chữ đầu: [Tên dự án], [Địa điểm].
- Lời dẫn hành động (không phải lời nói) viết trong ngoặc tròn: (Nhắn tin), (Cười nhẹ). Phần này không được chép khi người dùng bấm sao chép, nên đừng đặt lời nói vào ngoặc tròn.
- Nội dung tự soạn, không chép từ sách hay website khác. Tiếng Việt chuẩn, đúng chính tả, đúng dấu.
- Toàn bộ "da_duyet": false.

Trước khi trả lời, hãy tự rà lại: JSON hợp lệ, id không trùng và đúng thứ tự, "chu_de" có trong danh sách, "muc_xoa_diu" là số (không có dấu %), mỗi mục có "cam_xuc" hoặc "nguy_co". Sau đó chỉ trả về mảng JSON.
---
````

Lỗi hay gặp riêng của phần này:

| Hiện tượng | Cách xử lý |
|---|---|
| `chu_de`: không có chủ đề nào có id ... | Sửa cho đúng id trong `chu-de.json`, hoặc thêm chủ đề mới vào file đó. |
| `muc_xoa_diu` phải là số nguyên từ 0 đến 100 | Viết `85`, không viết `"85%"`. |
| Thiếu `cam_xuc` | Mỗi tình huống cần `cam_xuc`, hoặc `nguy_co` nếu là tình huống khen. |
| Số ngoặc vuông / ngoặc tròn không khớp | Kiểm tra chỗ cần điền `[...]` và lời dẫn `(...)` trong `loi_dap`. |
| Cảnh báo "chủ đề ... chưa có tình huống nào" | Chủ đề mới chưa có tình huống; không làm hỏng build, chủ đề chỉ chưa hiện trên website. |

## Prompt cho phần Tiếng Việt giàu đẹp

Dùng cho thư mục `data/giau-dep/` (schema ở `schema/giau-dep.schema.json`). Cách dùng giống phần trên: liệt kê `id` đã có, dán prompt, lưu kết quả thành file mới, ví dụ `data/giau-dep/dot-02.json`, rồi chạy `npm run check`. Hiện chỉ có dạng `da_nghia` (từ đa nghĩa).

````text
---
Bạn là người biên soạn mục "Tiếng Việt giàu đẹp" cho website tiếng Việt "Thợ Chữ". Hãy soạn mục từ đa nghĩa cho các từ sau:

[DANH SÁCH TỪ, mỗi dòng một từ]

Các id đã có trong dữ liệu (không được tạo trùng; có thể dùng trong "lien_quan"):
[DANH SÁCH ID ĐÃ CÓ]

YÊU CẦU ĐẦU RA
Chỉ trả về MỘT mảng JSON hợp lệ, không kèm lời giải thích, không bọc trong ``` . Mỗi phần tử có dạng:
{
  "id": "gd-chiu",                 // "gd-" + từ không dấu, nối bằng "-"
  "dang": "da_nghia",
  "tu": "chịu",
  "tu_loai": "động từ",
  "y_chung": "...",                // nét nghĩa chung nối các nghĩa; là cách nhìn gợi ý, không khẳng định từ nguyên
  "nghia": [                       // ít nhất 2 nghĩa lớn, xếp từ nghĩa gốc tới nghĩa chuyển
    {
      "ten": "Gánh lấy về mình",   // tên ngắn, 2–5 chữ
      "dinh_nghia": "...",
      "nhan": ["khẩu ngữ"],        // không bắt buộc: khẩu ngữ, Nam Bộ, nói tránh, chê, văn chương...
      "mau": "chịu + điều không hay", // không bắt buộc: mẫu kết hợp
      "vi_du": ["chịu đòn", "chịu thiệt"], // cụm ví dụ ngắn; bắt buộc nếu không có nghia_con
      "cau": ["..."],              // không bắt buộc: câu ví dụ đầy đủ
      "dong_nghia": ["gánh chịu"], // không bắt buộc: từ thay được trong đúng nghĩa này
      "phan_biet": "...",          // không bắt buộc: ranh giới với nghĩa bên cạnh
      "nghia_con": [               // không bắt buộc; nếu có thì ít nhất 2, mỗi nghĩa con có dinh_nghia và vi_du
        { "dinh_nghia": "...", "vi_du": ["..."] },
        { "dinh_nghia": "...", "vi_du": ["..."] }
      ]
    }
  ],
  "ket_hop": [ { "cum": "chịu khó", "giai_thich": "...", "nghia": 8 } ],   // "nghia": số thứ tự nghĩa lớn, không bắt buộc
  "thanh_ngu": [ { "cau": "Chịu thương chịu khó", "giai_thich": "..." } ],
  "luu_y": ["..."],
  "da_duyet": false,
  "cap_nhat": "[NGÀY HÔM NAY, YYYY-MM-DD]"
}
(Các dòng // ở trên chỉ để giải thích, KHÔNG được có trong JSON trả về.)

QUY TẮC CHẤT LƯỢNG
- Chỉ đưa nghĩa có thật, đang dùng. Không bịa nghĩa, không bịa thành ngữ. Nghĩa nào chỉ dùng ở một vùng hoặc trong khẩu ngữ thì ghi "nhan".
- Tách nghĩa lớn khi khác hẳn nhau; nét nghĩa gần nhau thì gộp thành nghia_con của một nghĩa lớn.
- Đồng âm khác nghĩa (ví dụ "chân" trong "chân lý") KHÔNG gộp vào mục; nếu dễ nhầm thì ghi một dòng trong "luu_y".
- Mỗi ví dụ chỉ minh họa một nghĩa. Hai nghĩa dễ lẫn thì ghi "phan_biet".
- Định nghĩa, ví dụ, lời giải thích thành ngữ đều tự soạn, không chép từ từ điển, sách hay website khác.
- Không thêm "doi_chieu": trường này để chủ repo ghi tên từ điển mình đã tự đối chiếu.
- Tiếng Việt chuẩn, đúng chính tả, đúng dấu. Toàn bộ "da_duyet": false.

Trước khi trả lời, hãy tự rà lại: JSON hợp lệ, id không trùng, mỗi mục có ít nhất 2 nghĩa lớn, nghĩa nào không có nghia_con thì có vi_du, "nghia" trong ket_hop/thanh_ngu không vượt quá số nghĩa lớn. Sau đó chỉ trả về mảng JSON.
---
````

Lỗi hay gặp riêng của phần này:

| Hiện tượng | Cách xử lý |
|---|---|
| `nghia` phải có ít nhất 2 phần tử | Từ chỉ có một nghĩa thì không thuộc dạng `da_nghia`. |
| `nghia_con` phải có ít nhất 2 phần tử | Chỉ có một nghĩa con thì gộp vào nghĩa lớn. |
| Thiếu `vi_du` | Nghĩa lớn không có `nghia_con` thì phải có ví dụ. |
| `ket_hop[...].nghia` vượt quá số nghĩa | Sửa số thứ tự nghĩa (tính từ 1), hoặc bỏ trường này. |
| Cảnh báo "ví dụ ... đã có ở nghĩa ..." | Một ví dụ đang minh họa hai nghĩa; giữ ở nghĩa đúng nhất. |
