# Prompts Log – FeetNova

Ghi lại các prompt quan trọng đã gửi tới AI (Cursor, ChatGPT, Claude, Copilot, …).
Mỗi prompt phải đính kèm context để có thể reproduce.

## Quy ước

```
## [YYYY-MM-DD HH:mm] <Tool> – <Task title>
- Member: <MSSV>
- Use Case / Module: <UCxxx – Module>
- Prompt:
  <full prompt text>
- Response summary: <tóm tắt>
- Follow-up actions: <các câu hỏi tiếp theo>
```

---

## 2026-07-25

### Prompt 1 – Cursor / Claude Sonnet 5
- Member: DE180104 – Vũ Lê Duy
- Use Case: UC011 – Module M1 Stock Ledger
- Prompt:
  > "hãy phân tích hệ thống, phân tích usecase, để hiểu toàn bộ hệ thống phân tích luồng, phân tích nghiệp vụ của uc011 rồi sau đó lên plan để thực hiện chức năng của uc011"
- Response summary: Cursor explore 80+ files, xác định StockLedger table đã tồn tại, 3 services đang ghi ledger, OutboundService là gap. Đề xuất 10-step plan.
- Follow-up actions: User confirm scope = "full", workflow = "pause" → user review plan.

### Prompt 2 – Cursor / Claude Sonnet 5
- Member: DE180104 – Vũ Lê Duy
- Use Case: UC011 – Implementation
- Prompt:
  > "hãy code chức năng của usecase này theo plan chi tiết mà bạn vừa mới tạo ra đi"
- Response summary: Cursor tạo/sửa 8 files (4 BE + 4 FE), build compile sạch.
- Follow-up actions: User restart backend, test E2E.

### Prompt 3 – Cursor / Claude Sonnet 5
- Member: DE180104 – Vũ Lê Duy
- Use Case: UC011 – Giải thích
- Prompt:
  > "Outbound (OutboundService) — chưa ghi StockLedger → đây là gap lớn nhất cái này là gì"
- Response summary: Cursor giải thích StockLedger là sổ cái biến động tồn kho, vì sao Outbound là gap lớn nhất, ví dụ trace backwards.
- Follow-up actions: User chốt triển khai.
