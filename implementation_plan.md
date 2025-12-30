# Kế hoạch Implement Mapping Phân Loại Sản Phẩm

## 1. Mục tiêu
Tự động phân loại sản phẩm theo 2 bước:
1. **Mapping theo HS Code**: Dùng bảng mapping để tìm phân loại ban đầu.
2. **Review & sửa lại theo Mô tả**: Áp dụng logic nghiệp vụ, từ khóa/chủng loại để kiểm tra, điều chỉnh lại phân loại.

Output: Thêm cột "Phân loại" (sau cột HS Code) trong file dữ liệu mẫu `.xlsx`, mỗi dòng phân loại chuẩn xác.

---

## 2. Kiến trúc và chức năng các file chính

- **index.js**: Điểm vào chính, điều phối toàn bộ luồng xử lý file.
- **mapping_hscode.js/json**: Lưu constant mapping từ HS code ra tên phân loại.
- **mapping_by_description.js**: Logic mapping & kiểm tra lại bằng mô tả (theo rule chuẩn hóa).
- **mapping_by_description.md**: Tài liệu rule chi tiết (cho dev tra cứu phát triển & vận hành).

Thư mục và file đề xuất:
```
/extract_data/
  |- index.js
  |- mapping_hscode.js OR mapping_hscode.json
  |- mapping_by_description.js
  |- mapping_by_description.md
  |- implementation_plan.md  <-- (file này)
  |- package.json
```

---

## 3. Quy trình chi tiết
- Đọc dữ liệu file mẫu (`.xlsx`).
- Lấy HS code, tìm phân loại bằng constant object mapping.
- Áp dụng từng bước logic mô tả để sửa lại phân loại nếu cần.
- Ghi ra file mới, giữ định dạng, bổ sung đúng vị trí cột.

---

## 4. Mermaid Diagram: QUY TRÌNH PHÂN LOẠI TỰ ĐỘNG

```mermaid
flowchart TD
    A[Đọc file dữ liệu mẫu xlsx] --> B[Khởi tạo mapping HS Code]
    B --> C{Duyệt từng dòng dữ liệu}
    C --> D[Lấy HS Code]
    D --> E[Tìm phân loại qua mapping HS Code]
    E --> F[Lấy mô tả sản phẩm/dịch vụ description]
    F --> G[Áp logic mapping mô tả - kiểm tra, điều chỉnh lại phân loại]
    G --> H[Thêm giá trị cột 'Phân loại' ngay sau HS Code]
    H --> I[Tiếp tục dòng tiếp theo hoặc Kết thúc]
    I -->|Lặp lại đến hết| C
    I --> J[Export file kết quả xlsx với cột 'Phân loại']
```

---

## 5. Tiêu chí quality & kiểm soát
- Rule mô tả được ưu tiên HOÀN TOÀN nếu phát hiện mâu thuẫn với mapping HS Code.
- Nếu không khớp rule nào: ghi "Khác" cho cột phân loại để trace.
- Luôn log lại dòng bị thay đổi/ghi chú đặc biệt để kiểm soát dữ liệu.

---

## 6. Lưu ý mở rộng
- Có thể phát triển thêm rule mapping mô tả mới dễ dàng thông qua cập nhật file `mapping_by_description.md` và logic trong `mapping_by_description.js`.
- Module mapping HS Code tách rời giúp cập nhật datasets mới mà không ảnh hưởng đến pipeline tổng.

