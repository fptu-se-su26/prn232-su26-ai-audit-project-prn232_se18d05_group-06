# Changelog – FeetNova

Tất cả thay đổi đáng chú ý của project sẽ được ghi vào file này.

Định dạng theo [Keep a Changelog](https://keepachangelog.com/vi-VN/1.1.0/),
version theo [Semantic Versioning](https://semver.org/lang/vi/).

## [Unreleased]

### Added (UC011 – Stock Ledger Tracking)
- **Backend**:
  - `BACKEND/DTOs/StockLedgerDto.cs`: `StockLedgerDto`, `StockLedgerFilterDto`, `StockLedgerPagedResultDto`, `StockLedgerSummaryDto`, `StockLedgerRefDto`.
  - `BACKEND/Services/IStockLedgerService.cs` + `StockLedgerService.cs`: tra cứu ledger với filter (SKU, Bin, Warehouse, TxnType, RefType, DateFrom-To, CreatedBy) + phân trang + tổng hợp (IN/OUT/Net/ByTxnType) + lookup reference (OutboundOrder, InboundOrder, StockTransfer, StockWriteOff) + GetBySku.
  - `BACKEND/Controllers/StockLedgerController.cs`: REST API GET `/api/stockledger` (+ `/summary`, `/{id}`, `/reference`, `/by-sku/{skuid}`). `[Authorize(Roles = "ADMIN,WAREHOUSE,WF")]`.
  - `BACKEND/Program.cs`: đăng ký DI `IStockLedgerService → StockLedgerService`.
- **Backend – sửa**:
  - `BACKEND/Services/OutboundService.cs`: bổ sung ghi `StockLedger` (TxnType=OUTBOUND, RefType=OutboundOrder) sau khi trừ tồn. Cập nhật `RefId` sau SaveChanges đầu tiên.
- **Frontend**:
  - `FRONTEND/src/lib/stockLedgerApi.ts`: 5 API + `exportStockLedgerCsv` helper. `TXN_TYPE_LABELS`, `REF_TYPE_LABELS`, `TXN_TYPE_COLORS`.
  - `FRONTEND/src/features/admin/StockLedger.tsx`: trang timeline ledger với KPI (Tổng IN/OUT/Net/Count), filter (SKU/TxnType/DateRange), bảng timeline, modal chi tiết + reference, quick ranges (7d/30d), CSV export.
  - `FRONTEND/src/routes/index.tsx`: `STOCK_LEDGER`, `WAREHOUSE_STOCK_LEDGER` paths.
  - `FRONTEND/src/App.tsx`: routes cho Admin + W&F.
  - `FRONTEND/src/components/AdminSidebar.tsx` + `Sidebar.tsx`: menu "Stock Ledger".

### Notes
- ReconciliationService chỉ đọc file Excel để so sánh, **không cập nhật Inventory** → không cần ghi StockLedger.
- OutboundService giờ phát ra ledger entries cho MỖI bin trong việc trừ tồn FIFO.
- `dotnet build` + `npm run type-check` → 0 errors.

## [0.10.0] – UC010 Stock Write-off (đã có)
## [0.7.0] – UC007 Dead Stock / Expiry Tracking (đã có)
## [0.4.0] – UC004 Batch Outbound + Picking List (đã có)
## [0.2.0] – UC002 Inbound + OCR (đã có)
## [0.1.0] – Khởi tạo project
