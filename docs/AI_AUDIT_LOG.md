# AI Audit Log – FeetNova (Group 06)

> Ghi lại toàn bộ phiên sử dụng AI tooling (Cursor, ChatGPT, Claude, Copilot, …)
> theo quy định của môn PRN232 – SE18D05 – SU26.

## Định dạng mỗi entry

```
## [YYYY-MM-DD HH:mm] <Tool> – <Task title>
- Member: <MSSV – Họ tên>
- Context: <Module / Use Case / File>
- Prompt summary: <1-2 câu tóm tắt yêu cầu gửi AI>
- AI output summary: <1-2 câu tóm tắt kết quả AI trả>
- Verified by: <Cách verify / test>
- Status: ACCEPTED / MODIFIED / REJECTED
```

---

## 2026-07-25 – UC011 Stock Ledger Tracking (khởi tạo)

### Entry 1 – Phân tích hệ thống + xác định gap StockLedger
- Member: DE180104 – Vũ Lê Duy
- Context: Module M1 (Inventory) / UC011
- Prompt summary: "Hãy phân tích hệ thống, phân tích usecase, để hiểu toàn bộ hệ thống phân tích luồng, phân tích nghiệp vụ của uc011 rồi sau đó lên plan để thực hiện chức năng của uc011"
- AI output summary: Cursor đã explore codebase, xác định: StockLedger table đã tồn tại, đang được ghi ở 3 service (Inbound/Transfer/WriteOff) nhưng **OutboundService chưa ghi** – đây là gap lớn nhất. Đề xuất 10-step plan: (1) bổ sung Outbound ledger, (2) check Reconciliation, (3-5) tạo DTOs/Service/Controller, (6-7) FE API + page, (8) route+sidebar, (9) test, (10) docs.
- Verified by: Đọc lại các file `InboundReceivingService.cs`, `StockTransferService.cs`, `StockWriteOffService.cs`, `OutboundService.cs` → confirm Outbound chưa có `_context.StockLedgers.Add(...)`.
- Status: ACCEPTED

### Entry 2 – Implement UC011 (10 steps)
- Member: DE180104 – Vũ Lê Duy
- Context: Module M1 / UC011 / Backend C# + Frontend React
- Prompt summary: "hãy code chức năng của usecase này theo plan chi tiết mà bạn vừa mới tạo ra đi"
- AI output summary: Cursor đã tạo/sửa 8 files:
  - **Backend**: `OutboundService.cs` (thêm `_context.StockLedgers.Add` cho OUTBOUND), `DTOs/StockLedgerDto.cs` (3 DTOs), `Services/IStockLedgerService.cs` + `StockLedgerService.cs`, `Controllers/StockLedgerController.cs`, `Program.cs` (DI register).
  - **Frontend**: `lib/stockLedgerApi.ts` (5 API + CSV export), `features/admin/StockLedger.tsx` (KPI + Filter + Timeline + Modal), `App.tsx` + `routes/index.tsx` (route), `AdminSidebar.tsx` + `Sidebar.tsx` (menu).
- Verified by: `dotnet build` → **0 errors**. `npm run type-check` → **0 errors**.
- Status: ACCEPTED

---

## Quy ước sử dụng AI

- Tất cả prompt quan trọng phải được lưu trong `PROMPTS.md`.
- Reflection sau mỗi UC trong `REFLECTION.md`.
- Thay đổi code do AI → cập nhật `CHANGELOG.md`.
