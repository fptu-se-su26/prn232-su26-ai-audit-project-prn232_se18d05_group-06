# Reflection – FeetNova

Reflection sau mỗi Use Case / Sprint quan trọng.
Format: **What worked – What didn't – What to improve next**.

---

## UC011 – Stock Ledger Tracking (2026-07-25)

### Dòng AI chính
- **Cursor (Claude Sonnet 5)** cho code review + implement.
- Không dùng ChatGPT / Copilot trong phiên này.

### What worked
- Explore codebase tự động (`Grep`, `Glob`) giúp xác định nhanh:
  - Ai đã ghi `StockLedger` (3 services: Inbound/Transfer/WriteOff).
  - Ai chưa ghi (Outbound → gap lớn nhất).
  - Reconciliation KHÔNG cần ghi (vì không cập nhật Inventory).
- Plan 10 bước chi tiết giúp code có thứ tự, mỗi bước build check riêng.
- `dotnet build` + `npm run type-check` chạy song song → confirm 0 errors cuối cùng.
- PowerShell syntax gotcha: `&&` không hoạt động → phải dùng `;` (lesson learned).

### What didn't
- Lần build đầu fail do `BACKEND.exe` đang bị lock bởi process cũ (PID 12860) → phải `Stop-Process` trước khi rebuild.
- Compile warnings nullable (CS8618) tiền tồn tại → không fix vì nằm ngoài scope UC011.

### What to improve next
- **Thiếu migration check**: chưa verify `Sku` JOIN pattern trong EF (cần test với DB thật).
- **Stocktake order**: chưa rõ service Stocktake đã ghi ledger chưa → cần kiểm bổ sung sau.
- **E2E test**: cần restart backend + smoke test API `/api/stockledger` với curl/Postman + frontend reload.
- **UI polish**: chưa test responsive trên mobile, có thể modal bị tràn.
- **Pagination**: hiện page-size cố định 50 → có thể thêm config UI.

### Kết luận
UC011 cơ bản đã hoàn thành 10/10 bước theo plan. Cần test thực tế với backend đang chạy để confirm không có vấn đề runtime (đặc biệt API query join nhiều bảng).
