# Prompt Log

## 1. Thông tin chung

| Thông tin | Nội dung |
|---|---|
| Môn học | Building Cross-Platform Back-End Application With .NET |
| Mã môn học | PRN232 |
| Lá»›p | SE18D05 |
| Học kỳ | 8 |
| Tên bài tập / Project | FleetNova - Hệ thống Quản trị Logistics Thông minh |
| Tên sinh viên / Nhóm | Nhóm 6 |
| MSSV / Danh sách MSSV | DE180071,DE180096,DE180088,DE180109,DE180104 |
| Giảng viên hướng dẫn | Lê Thiện Nhật Quang |
| Ngày bắt đầu | 17/05/2026 |
| Ngày cập nhật gần nhất | 09/06/2026 |

---

## 2. Mục đích của file Prompt Log

File này dùng để ghi lại các prompt quan trọng đã sử dụng trong quá trình thực hiện bài tập, lab, assignment hoặc project.

Sinh viên/nhóm cần ghi lại:
- Đã hỏi AI điều gì.
- Mục đích sử dụng prompt.
- Công cụ AI đã sử dụng.
- AI đã trả lời hoặc gợi ý gì.
- Kết quả đó có được áp dụng vào bài hay không.
- Sinh viên/nhóm đã kiểm tra, chỉnh sửa hoặc cải tiến gì sau khi nhận kết quả từ AI.

---

## 3. Công cụ AI đã sử dụng

Đánh dấu các công cụ AI đã sử dụng.

- [x] ChatGPT
- [x] Gemini
- [x] Claude
- [ ] GitHub Copilot
- [ ] Cursor
- [x] Antigravity
- [ ] Microsoft Copilot
- [ ] Perplexity
- [ ] Công cụ khác: ....................................

---

## 4. Bảng tổng hợp prompt đã sử dụng

| STT | Ngày | Công cụ AI | Mục đích | Prompt tóm tắt | Kết quả chính | Có sử dụng vào bài không? | Minh chứng |
|---:|---|---|---|---|---|---|---|
| 1 | 24/05/2026 | ChatGPT | Thiết kế layout | Căn chỉnh sidebar | Gợi ý dùng CSS flexbox | Có | DispatcherLayout |
| 2 | 25/05/2026 | Gemini | Định tuyến | Định tuyến router | Cấu trúc Route v6 | Có | App.tsx |
| 3 | 27/05/2026 | Antigravity | UI/UX | Hiệu ứng Glassmorphism | CSS backdrop-blur | Có | AuthPage, Profile |
| 4 | 29/05/2026 | ChatGPT | Implementation | Render danh sách động | Sử dụng .map() | Có | OrderHistory |
| 5 | 31/05/2026 | Antigravity | Animation | Animation xe tải | SVG & CSS Animation | Có | TrackingMap |
| 6 | 01/06/2026 | Gemini | UI/UX | Layout Grid & Chat | Grid & Flexbox layout | Có | VoucherCenter |
| 7 | 09/06/2026 | Antigravity | DB Design | Tham khảo thiết kế bảng Vận đơn | Cấu trúc bảng SQL & DTO cơ bản | Có | BACKEND/DTOs |
| 8 | 10/06/2026 | Antigravity | Coding | Code mẫu Axios POST kèm Token | Đoạn code Axios gọi API Login | Có | FRONTEND/api.ts |
| 9 | 15/06/2026 | Antigravity | Authentication | Tham khảo tích hợp Google Login & JWT | Cấu trúc endpoint & thư viện Google.Apis.Auth | Có | AuthController.cs |
| 10 | 21/06/2026 | Antigravity | Notification & UI | Tích hợp Email thông báo & Cải tiến UI Stock Alerts | Cấu trúc EmailService & Layout Grid responsive | Có | StockAlertService.cs, StockAlerts.tsx |
| 11 | 21/06/2026 | Antigravity | Full-Stack & UI Contrast | Triển khai UC018 (Chặn chỉnh sửa dữ liệu, đếm chuyến) và sửa tương phản UI | Logic SaveChanges chặn Edit/Delete, đếm cặp di chuyển và mã màu high-contrast | Có | SmartLogAiContext.cs, VehicleTrackingDashboard.tsx |
| 12 | 21/06/2026 | Antigravity | Full-Stack & Animation | Triển khai UC020 (Xác nhận Check-out & Điều khiển Cổng ra) | Thiết kế API giao dịch check-out, giải phóng Dock, ghi nhận logs và hoạt ảnh SVG Barrier Gate | Có | GateCheckoutDashboard.tsx, GateService.cs |
| 13 | 29/06/2026 | Antigravity (Claude Sonnet 4.6) | Security & Full-Stack | Triển khai UC021 - Quản lý Danh sách Đen Phương tiện & Tài xế | Guard clause blacklist nguyên tử, 403 Forbidden payload, toggle UI glassmorphism và Red Alarm Modal | Có | VehicleService.cs, DriverService.cs, GateController.cs, VehiclesTab.tsx, DispatchersTab.tsx, GateCheckoutDashboard.tsx |
| 14 | 29/06/2026 | Antigravity (Claude Sonnet 4.6) | UI Fix & CSS | Sửa lỗi UI Contrast tối Dispatcher Dashboard - kéo thả sang CSS variable mapping | Phân tích trùng key Tailwind, giải pháp CSS custom properties và `.dark` class override | Có | tailwind.config.js, index.css, DispatcherLayout.tsx |
| 15 | 01/07/2026 | Antigravity | Overstay Alert | Hoàn thiện Overstay Alert cho Dispatcher | API /api/fleet/overstay-alerts, service tính SLA, worker quét nền, schema và màn hình Overstay Alert | Có | OverstayAlertService.cs, DispatcherLayout.tsx |
| 16 | 01/07/2026 | Antigravity | UI/UX | Sửa lại toàn bộ UI/UX của Dispatcher | Cập nhật DispatcherLayout, Sidebar, Header, DashboardTab, KPISection, ActiveOrders, AIInsights, LiveEvents, MapLayer | Có | DispatcherLayout.tsx, Sidebar.tsx, DashboardTab.tsx |
| 17 | 01/07/2026 | Antigravity | SQL Optimization | Gộp hai file SQL smartlogAI.sql và setup-overstay-alert.sql | Gộp schema và seed Overstay Alert vào smartlogAI.sql, xóa setup-overstay-alert.sql | Có | smartlogAI.sql |
| 18 | 01/07/2026 | Antigravity | Email Error Handling | Bắt lỗi SMTP Authentication Required để tránh log đỏ | EmailService log warning và mô phỏng email thay vì throw exception | Có | EmailService.cs |
| 19 | 02/07/2026 | Antigravity | AI Forecasting | Hoan thien AI Financial Trend Forecasting cho Admin | API forecast tai chinh, model, service, seed, va dashboard Admin Finance | Có | FinancialForecastController.cs, Finance.tsx |
| 20 | 08/07/2026 | Antigravity | Lỗi LINQ Translation 500 | Khắc phục lỗi dịch Entity Framework LINQ sang SQL | Gợi ý sử dụng `.Replace().ToUpper()` thay cho C# string method | Có | GateService.cs |

---

| 21 | 08/07/2026 | Antigravity | Lỗi LINQ Translation 500 | So sánh biển số xe trong Entity Framework | Gợi ý dùng `.Replace().ToUpper()` trong truy vấn thay vì gọi hàm C# tự viết | Có | GateService.cs |
| 22 | 09/07/2026 | ChatGPT/Codex | Full-stack nghiệp vụ xe | Chặn xe hết hạn đăng kiểm khi booking/check-in, cảnh báo bảo trì | Gợi ý vị trí kiểm tra trong BookingService, GateService và VehiclesTab | Có, sau khi sinh viên tự chỉnh sửa và kiểm thử | BookingService.cs, GateService.cs, VehiclesTab.tsx |
| 23 | 09/07/2026 | ChatGPT/Codex | UI/UX & Layout Debug | Sửa bố cục danh sách phương tiện bị lấp, không kéo xuống được | Gợi ý kiểm tra `overflow`, `flex`, `min-height` và vùng scroll của tab | Có, sinh viên tự kiểm tra UI thực tế và chọn cách sửa | VehiclesTab.tsx, index.css |
| 24 | 10/07/2026 | Antigravity | Front-end & Map Integration | Tích hợp và đồng bộ Bản đồ theo dõi đơn hàng (Order Tracking Map) | Gợi ý thuật toán nội suy toạ độ và cách custom SVG Marker trên Goong Map | Có, nhóm tự thiết kế thuật toán và mapping với timeline thực tế | OrderTracking.tsx |

| 25 | 25/07/2026 | Antigravity | Full-Stack & GPS Simulation | Triển khai UC022 - Phân công Tài xế & Mô phỏng GPS | Gợi ý thiết kế API gán driver/car, VehicleEvent simulation (checkpoint timeline), và GPS Stepper panel | Có | BookingService.cs, BookingsController.cs, AssignDispatcherTab.tsx, OrdersTab.tsx |

## 5. Prompt chi tiết

## Prompt #01

- Date: 2026-05-24
- AI Tool: ChatGPT
- Author: Vũ Lê Duy (DE180104)
- Purpose: Thiết kế layout sidebar điều hướng cho trang điều phối

### Prompt
Làm thế nào để tạo sidebar cố định bên trái và phần nội dung cuộn bên phải bằng Tailwind CSS trong React?

### Expected Output
- Cấu trúc các class Tailwind CSS cần sử dụng cho thẻ container, sidebar và main content.
- Đoạn mã mẫu JSX tối giản của layout.

### Evaluation
Mẫu gợi ý của AI rõ ràng và dễ hiểu. Nhóm đã tối ưu thêm bằng cách đổi nền xám của AI thành nền navy tối và thêm bo góc glassmorphic cho phù hợp với FleetNova.

---

## Prompt #02

- Date: 2026-05-25
- AI Tool: Gemini
- Author: Vũ Lê Duy (DE180104)
- Purpose: Cấu hình Router định tuyến chính của ứng dụng

### Prompt
Cách sử dụng React Router v6 để chuyển trang giữa /dispatcher và /driver trong ứng dụng React Vite?

### Expected Output
- Hướng dẫn cài đặt react-router-dom.
- Mã nguồn mẫu sử dụng BrowserRouter, Routes và Route của phiên bản v6.

### Evaluation
Gợi ý ban đầu của Gemini bị lỗi thiếu các import cần thiết và sử dụng nhầm một số thuộc tính v5. Sau khi tự đối chiếu với tài liệu chính thống của Router v6, nhóm đã sửa lại cú pháp `element` thay cho `component` thành công.

---

## Prompt #03

- Date: 2026-05-27
- AI Tool: Antigravity
- Author: Trần Văn Tùng (DE180109)
- Purpose: Thiết kế hiệu ứng kính mờ (Glassmorphism) cho giao diện hiện đại

### Prompt
Làm thế nào để tạo hiệu ứng Glassmorphism cho một thẻ Card trong Tailwind CSS? Tôi muốn nó có độ mờ hậu cảnh và viền mỏng semi-transparent.

### Expected Output
- Các class Tailwind như `bg-white/10`, `backdrop-blur-md`, `border-white/20`.
- Ví dụ code JSX áp dụng các class này.

### Evaluation
Antigravity gợi ý rất chính xác. Nhóm đã áp dụng và tùy chỉnh thêm độ bóng (`shadow`) để các thẻ Card trông nổi bật hơn trên nền tối của ứng dụng.

---

## Prompt #04

- Date: 2026-05-29
- AI Tool: ChatGPT
- Author: Trần Văn Tùng (DE180109)
- Purpose: Hiển thị danh sách đơn hàng từ mảng dữ liệu

### Prompt
Trong React, làm thế nào để render một danh sách các đối tượng từ mảng `orders` thành các thẻ Card, kèm theo logic hiển thị màu sắc khác nhau cho từng trạng thái (Status)?

### Expected Output
- Sử dụng hàm `.map()`.
- Logic render có điều kiện (conditional rendering) cho class CSS dựa trên thuộc tính status.

### Evaluation
Gợi ý của ChatGPT giúp xử lý nhanh phần hiển thị. Nhóm đã tự viết thêm các hàm helper để chuyển đổi mã trạng thái sang tiếng Việt tương ứng.

---

## Prompt #05

- Date: 2026-05-31
- AI Tool: Antigravity
- Author: Trần Văn Tùng (DE180109)
- Purpose: Tạo hiệu ứng xe tải di chuyển trên bản đồ theo dõi đơn hàng

### Prompt
Viết mã CSS để tạo animation cho một icon SVG di chuyển dọc theo một đường kẻ (path) giả định trong trang web theo dõi đơn hàng.

### Expected Output
- Keyframes animation định nghĩa chuyển động từ điểm A đến điểm B.
- Cách áp dụng animation vào thẻ SVG.

### Evaluation
Antigravity cung cấp đoạn mã CSS animation rất mượt. Nhóm đã thay thế path giả định bằng tọa độ thực tế trên bản đồ mockup để tăng tính chân thực.

---

## Prompt #06

- Date: 2026-06-01
- AI Tool: Gemini
- Author: Trần Văn Tùng (DE180109)
- Purpose: Thiết kế layout lưới cho Voucher Center

### Prompt
Gợi ý layout tối ưu cho trang hiển thị danh sách Voucher sao cho hiển thị tốt trên cả mobile và desktop bằng Tailwind CSS Grid.

### Expected Output
- Sử dụng `grid-cols-1`, `md:grid-cols-2`, `lg:grid-cols-3`.
- Các class căn chỉnh khoảng cách (`gap`) và padding.

### Evaluation
Gemini gợi ý layout chuẩn responsive. Nhóm đã thêm các hiệu ứng nhấn (`active:scale-95`) khi người dùng click vào voucher để nhận mã.

---

## Prompt #07

- Date: 2026-06-09
- AI Tool: Antigravity
- Author: Lê Quốc Hùng (DE180096)
- Purpose: Quét cấu trúc UI, thiết kế cấu trúc Backend Web API .NET 8, và tích hợp API Axios Frontend kèm CSS window.print cho UC004

### Prompt
1. Quét cấu trúc UI: "Làm cách nào để tìm các tệp UI liên quan đến chức năng Outbound Order và Picking List trong cấu trúc mã nguồn React hiện tại?"
2. Backend API: "Hãy thiết kế và viết toàn bộ các lớp DTO, Entity model Entity Framework Core, Service xử lý logic (xác thực trạng thái đơn hàng, phân bổ tồn kho tối ưu từ WarehouseStocks theo thứ tự Aisle/Shelf/Row, ký mã HMACSHA256 bảo mật và sinh mã QR Base64 bằng QRCoder) và Controller API (POST /api/outbound/create) cho UC004."
3. Frontend Integration: "Hãy giúp tôi viết code tích hợp API qua Axios trong React, định nghĩa các interfaces thích hợp, xử lý state loading/outboundResult, bóc tách ID số đơn hàng bằng RegEx và cấu hình CSS @media print để chỉ in đúng khu vực tem nhãn vận đơn và phiếu lấy hàng khi gọi lệnh window.print()."

### Expected Output
- Backend: Cấu trúc code C# hoàn chỉnh, các class DTOs, Entities, DbContext mapping, logic Service phân bổ tồn kho và thuật toán ký mã QR bảo mật HMACSHA256, CORS policy được cấu hình.
- Frontend: State variables, handle function gửi request Axios và update status, layout html hiển thị QR Base64 & table picking list, và code CSS in ấn @media print.

### Evaluation
Antigravity đã sinh ra giải pháp toàn diện và cực kỳ chi tiết từ Database, Service, Controller cho đến cách thiết lập CORS ở backend và cách tích hợp Axios, Regex tách ID số đơn hàng, và cấu hình print CSS ở frontend. Toàn bộ mã nguồn biên dịch thành công 100% không có cảnh báo/lỗi và đáp ứng hoàn hảo yêu cầu nghiệp vụ của UC004.

---

## Prompt #08

- Date: 2026-06-10
- AI Tool: Antigravity
- Author: Lập Quốc Hùng (DE180096)
- Purpose: Quét cấu trúc UI, thiết kế cấu trúc Backend Web API .NET 9, và tích hợp API Axios Frontend cho UC015

### Prompt
1. UI Discovery: Scanning FRONTEND for vehicle components and pending statuses.
2. UI Specs Integration: Customizing VehiclesTab.tsx with locked input fields and expiration timers based on insuranceExpiry.
3. Database & API Architecture: Analyzing SmartLogAIDb.sql schema to enforce strict NOT NULL constraints via default backend dummy mappings and spinning up a BackgroundService.

### Expected Output
- Backend: Cấu trúc code C# hoàn chỉnh, các class DTOs, Entities, DbContext mapping cho Vehicle, và logic Service xử lý bypass dữ liệu. Thêm Hosted BackgroundService để tự động xóa các xe pending quá hạn.
- Frontend: Cập nhật VehiclesTab.tsx tích hợp bộ lọc xe Chờ duyệt, thanh hiển thị thời gian tự hủy đếm ngược, khóa cứng ô nhập biển số xe khi nhấn phê duyệt để gọi API Axios đến local backend.

### Evaluation
Antigravity đã sinh ra giải pháp toàn diện và cực kỳ chi tiết từ việc thiết kế DB, Service, Controller, Worker cho đến tích hợp Axios và xử lý UI khóa ô biển số xe. Mã nguồn cả 2 phía FE/BE biên dịch thành công 100% không có cảnh báo/lỗi và giải quyết triệt để yêu cầu nghiệp vụ của UC015.

---

## Prompt #09

- Date: 2026-06-15
- AI Tool: Antigravity
- Author: Vũ Lê Duy (DE180104)
- Purpose: Tham khảo phương thức tích hợp Google Login và xác thực JWT trong .NET

### Prompt
Làm cách nào để tiếp nhận Token của Google từ Frontend React và giải mã, xác thực nó ở Backend .NET bằng thư viện `Google.Apis.Auth`, sau đó sinh ra một chuỗi JWT của riêng hệ thống để phản hồi về Frontend?

### Expected Output
- Tên các thư viện NuGet cần cài đặt.
- Đoạn code mẫu sử dụng `GoogleJsonWebSignature.ValidateAsync()` để kiểm tra Token.
- Cấu trúc cơ bản của hàm tạo JWT.

### Evaluation
Antigravity cung cấp đoạn code mẫu và tài liệu tham khảo chính xác. Nhóm đã sử dụng để làm cơ sở thiết kế `GoogleLoginRequest`, tự viết API `[HttpPost("google")]` trong `AuthController.cs`, tự code logic khởi tạo user (nếu email chưa tồn tại) và cấu hình lại các claims để phân quyền (Role) đúng với yêu cầu của đề tài.

---

## Prompt #10

- Date: 2026-06-21
- AI Tool: Antigravity
- Author: Trần Văn Tùng (DE180109)
- Purpose: Triển khai gửi Email thật và tái cấu trúc giao diện Dashboard cảnh báo

### Prompt
1. "Hãy viết EmailService sử dụng SmtpClient để gửi email HTML từ Gmail. Làm sao để tích hợp nó vào luồng quét tồn kho có cơ chế Debounce 12h?"
2. "Sửa lại file StockAlerts.tsx: tăng padding, mở rộng bảng cảnh báo chiếm 75% chiều ngang, thêm bộ lọc tìm kiếm theo SKU và loại cảnh báo."

### Expected Output
- Backend: Code C# EmailService, đăng ký DI và logic kiểm tra `NextAllowedAt` trong StockAlertService.
- Frontend: Code React/Tailwind cập nhật grid layout, thêm `filterText` state và `filteredAlerts` logic.

### Evaluation
Antigravity gợi ý cấu trúc SMTP rất chuẩn. Nhóm đã tự bổ sung thêm bước cấu hình App Password cho Gmail và viết lại template HTML sinh động hơn. Phần UI được AI hỗ trợ căn chỉnh Grid 4 cột rất mượt mà.

---

## Prompt #11

- Date: 2026-06-21
- AI Tool: Antigravity
- Author: Lê Quốc Hùng (DE180096)
- Purpose: Triển khai UC018 (Track Vehicle Entry/Exit) và tối ưu độ tương phản văn bản UI

### Prompt
1. "Hãy giúp tôi thiết kế thực thể VehicleEvent, viết logic ghi đè SaveChanges/SaveChangesAsync trong SmartLogAiContext.cs để ném lỗi InvalidOperationException ngăn chặn bất cứ hành động UPDATE hoặc DELETE nào trên bảng VehicleEvents để bảo vệ vết di chuyển bất biến."
2. "Thiết kế thuật toán trong TrackingService để đếm chuyến xe completedTripCount: Một chuyến xe bắt đầu bằng 'CheckIn' và kết thúc bằng 'CheckOut' liên tiếp."
3. "Sửa lỗi tương phản văn bản trong VehicleTrackingDashboard.tsx: các chữ dùng class text-on-surface-variant bị quá tối trên nền giao diện điều phối tối màu. Hãy đổi chúng sang các class màu sáng có độ tương phản cao."

### Expected Output
- Backend: Mã nguồn EF Core chặn chỉnh sửa dữ liệu, thuật toán đếm chuyến xe và API controller.
- Frontend: Dashboard Vehicle Tracking hoạt động thực tế với các class text-slate-300, text-slate-400 và text-[#d4e4fa] thay thế cho các class màu chữ tối.

### Evaluation
Antigravity sinh ra giải pháp chặn chỉnh sửa dữ liệu cực kỳ triệt để ở mức DbContext. Giao diện được AI đề xuất đổi sang các lớp màu xám sáng và xanh dương nhạt giúp giao diện cực kỳ rõ nét, cải thiện độ tương phản tuyệt đối và nâng cao tính chuyên nghiệp của hệ thống.

---

## Prompt #12

- Date: 2026-06-21
- AI Tool: Antigravity
- Author: Lê Quốc Hùng (DE180096)
- Purpose: Triển khai UC020 (Confirm Check-out & Exit Gate Control) và hoàn hoạt SVG Barrier Gate
 
### Prompt
1. "Hãy thiết kế một GateService chạy trong IDbContextTransaction để đảm bảo check-out xe gồm: chuyển trạng thái SlotBooking sang 'COMPLETED', ghi nhận CheckOutAt, đổi trạng thái Dock liên kết về 'AVAILABLE', thêm một dòng GateLogs kiểu 'CHECKOUT', và thêm một dòng VehicleEvents kiểu 'CheckOut'."
2. "Thiết kế một dashboard cổng ra GateCheckoutDashboard.tsx bằng React + Tailwind CSS cho nhân viên bảo vệ, có live-camera giả lập, ô tìm kiếm biển số/booking code, và đặc biệt là một cổng chắn barrier động bằng SVG có thể xoay thanh chắn lên 90 độ khi API trả về lệnh 'OPEN_EXIT'."

### Expected Output
- Backend: Cấu trúc code C# GateService sử dụng giao dịch nguyên tử, DTOs và API GateController.
- Frontend: GateCheckoutDashboard.tsx hoàn chỉnh chứa camera feed giả lập, bảng thông tin xe, và hoạt họa SVG Barrier điều khiển bằng React state.

### Evaluation
Antigravity cung cấp giải pháp toàn diện và cực kỳ chi tiết, giúp backend hoạt động chính xác 100% không làm thay đổi cấu trúc bảng hiện có. Hoạt họa SVG Barrier Gate hoạt động mượt mà và trực quan, nâng cao tính chuyên nghiệp của hệ thống.

---

## Prompt #13

- Date: 2026-06-29
- AI Tool: Antigravity (Claude Sonnet 4.6)
- Author: Lê Quốc Hùng (DE180096)
- Purpose: Triển khai UC021 - Quản lý Danh sách Đen Phương tiện & Tài xế (Blacklist Management)

### Prompt
1. "Hãy phân tích các ràng buộc: UC021 chỉ dùng trường `IsBlacklisted` và `BlacklistReason` sẵn có trong Vehicles và Drivers models, không tạo migration, không thay đổi schema. Hãy viết `ToggleBlacklistAsync` trong VehicleService.cs và DriverService.cs với business validation: bắt buộc nhập lý do khi blacklist, tự động xóa lý do khi unblacklist."
2. "Tích hợp kiểm tra blacklist vào `GateService.ProcessCheckInAsync` như guard clause đầu hàm trước mọi thay đổi trạng thái booking/dock/log. GateController trả về HTTP 403 Forbidden kèm payload BlacklistAlertDto (alertType, alarmLevel, blockedEntity, licensePlate, driverName, reason)."
3. "Thiết kế toggle switch 'Kiểm soát Danh sách Đen' glassmorphism cho VehiclesTab.tsx và DispatchersTab.tsx. Xử lý prompt nhập lý do, chỉ gửi API khi lý do không rỗng và không có hành động nào khi người dùng cancel prompt."
4. "Trong GateCheckoutDashboard.tsx bắt lỗi 403 Forbidden, parse payload accessDenied, hiển thị Red Critical Security Alert Modal: nền đỏ nhấp nháy, hiển thị entity bị chặn, lý do từ chối, mức độ nghiêm trọng 'CRITICAL'. Barrier không được mở khi có blacklist denial."

### Expected Output
- Backend: `ToggleBlacklistAsync` trong VehicleService.cs & DriverService.cs, guard clause trong GateService, HTTP 403 cấu trúc DTO chính xác.
- Frontend: Toggle UI, prompt logic, 403 handler và Red Alarm Modal trong GateCheckoutDashboard.tsx.

### Evaluation
Antigravity đã thiết kế giải pháp toàn diện, nghiêm ngặt tuân thủ zero-migration policy. Guard clause blacklist được đặt chính xác trước mọi thao tác nghiệp vụ, đảm bảo khi rejection xảy ra thì: không có log thành công, không mở barrier, không chiếm dock. Nhóm tự kiểm tra 3 kịch bản end-to-end và xác nhận tất cả pass.

---

## Prompt #14

- Date: 2026-06-29
- AI Tool: Antigravity (Claude Sonnet 4.6)
- Author: Lê Quốc Hùng (DE180096)
- Purpose: Sửa lỗi UI Contrast tối toàn diện trong Dispatcher Dashboard

### Prompt
"Giao diện tab Vehicles và Dispatchers đang tối quá, nhiều thức tính và nút blacklist khó nhìn. Hãy phân tích nguyên nhân gốc rễ của vấn đề tương phản này trong cấu hình Tailwind và CSS hiện tại, rồi đề xuất giải pháp để các class `on-surface`, `on-surface-variant`, `surface-variant`, v.v. được ánh xạ đúng sang màu sáng khi đang trên nền tối của Dispatcher Dashboard."

### Expected Output
- Phân tích: Nguyên nhân trùng key trong `tailwind.config.js`.
- Giải pháp: CSS custom properties + `.dark` class override trong `index.css` + thêm class context vào `DispatcherLayout.tsx`.

### Evaluation
Antigravity chẩn đoán chính xác nguyên nhân gốc rễ: `tailwind.config.js` khai báo cùng một key `on-surface` nhiều lần khiến giá trị cuối ghi đè giá trị trước (light theme thắng dark theme). Giải pháp CSS variable mapping rất sạch và không ảnh hưởng các trang khác. Build thành công 100% sau khi áp dụng.

---

## Prompt #15 

- Date: 2026-07-01
- AI Tool: Antigravity
- Author: Trần Văn Tùng (DE180109)
- Purpose: Hoàn thiện Overstay Alert cho Dispatcher

### Bối cảnh
```text
Dự án SmartLog AI cần hoàn thiện chức năng Cảnh báo xe lưu bãi quá hạn cho role Dispatcher. Backend dùng ASP.NET Core, Entity Framework Core và SQL Server. Frontend dùng React/TypeScript.
```

### Prompt đã dùng
```text
Hãy hoàn thành chức năng Cảnh báo xe lưu bãi quá hạn (Overstay Alert). Tự động tính toán thời gian xe đỗ tại khu vực Dock, kích hoạt cảnh báo trực quan trên màn hình điều phối nếu xe vượt quá thời gian quy định của SLA. Có thể thêm dữ liệu vào database để nó hiển thị lên UI. Lưu ý UI hiển thị Overstay Alert.
```

### Kết quả đã áp dụng
```text
Tạo API /api/fleet/overstay-alerts, service tính SLA, worker quét nền, schema VehicleDockSessions/OverstayAlerts và màn hình Overstay Alert trong Dispatcher.
```

### Điều chỉnh của nhóm
```text
Nhóm kiểm tra dữ liệu trả về từ API bằng HTTP request, tự quyết định nhãn UI là Overstay Alert và loại bỏ mã use case khỏi giao diện.
```

---

## Prompt #16

- Date: 2026-07-01
- AI Tool: Antigravity
- Author: Trần Văn Tùng (DE180109)
- Purpose: Cải thiện UI/UX Dispatcher

### Bối cảnh
```text
Dispatcher là màn hình điều phối logistics, cần phù hợp mô tả SmartLog AI và các use case đội xe, dock, cảnh báo SLA.
```

### Prompt đã dùng
```text
Hãy sửa lại toàn bộ UI/UX của Dispatcher cho đẹp hơn. Chỉ sửa UI/UX sao cho phù hợp với mô tả dự án và use case.
```

### Kết quả đã áp dụng
```text
Cập nhật DispatcherLayout, Sidebar, Header, DashboardTab, KPISection, ActiveOrders, AIInsights, LiveEvents, MapLayer và CSS dispatcher-shell.
```

### Điều chỉnh của nhóm
```text
Nhóm giữ nguyên routing và cấu trúc tab chính, chỉ đổi giao diện, nhãn hiển thị và cách tổ chức thông tin.
```

---

## Prompt #17

- Date: 2026-07-01
- AI Tool: Antigravity
- Author: Trần Văn Tùng (DE180109)
- Purpose: Gá»™p SQL Overstay Alert

### Bối cảnh
```text
Dự án đang có smartlogAI.sql là file SQL chính và setup-overstay-alert.sql là file vá riêng cho chức năng Overstay Alert.
```

### Prompt đã dùng
```text
Hai file SQL này hãy tối ưu thành một file.
```

### Kết quả đã áp dụng
```text
Gộp schema và seed Overstay Alert vào smartlogAI.sql, xóa setup-overstay-alert.sql để tránh duy trì hai nguồn dữ liệu.
```

### Điều chỉnh của nhóm
```text
Không chạy lại smartlogAI.sql sau khi gộp vì file chính có lệnh DROP DATABASE; chỉ rà nội dung và giữ logic seed an toàn hơn bằng cách lấy Vehicle/Dock/Booking hiện có.
```

---

## Prompt #18

- Date: 2026-07-01
- AI Tool: Antigravity
- Author: Trần Văn Tùng (DE180109)
- Purpose: Xử lý log SMTP khi test backend

### Bối cảnh
```text
Khi backend chạy, StockAlertWorker gửi email tồn kho và Gmail trả lỗi Authentication Required, làm console xuất hiện lỗi đỏ trong lúc test Overstay Alert.
```

### Prompt đã dùng
```text
Log backend báo SMTP Authentication Required trong khi Overstay Alert vẫn query được. Hãy xử lý để lỗi email không làm nhiễu console khi test Dispatcher/Overstay.
```

### Kết quả đã áp dụng
```text
EmailService bắt riêng SmtpException do authentication, log warning và mô phỏng email thay vì throw exception.
```

### Điều chỉnh của nhóm
```text
Chỉ xử lý lỗi xác thực SMTP; các lỗi gửi email khác vẫn throw để nhóm có thể phát hiện sự cố thật.
```

---

## Prompt #19

- Date: 2026-07-02
- AI Tool: Antigravity
- Author: Trần Văn Tùng (DE180109)
- Purpose: Hoan thien AI Financial Trend Forecasting cho Admin

### Boi cảnh
```text
Du an SmartLog AI da co module Admin Finance nhung man hinh con la mock UI cu, chua co API forecast tai chinh, chua co schema luu forecast va log retrain model.
```

### Prompt da dung
```text
Hay lam Du bao tai chinh (AI Trend) doi voi role Admin. Co the sua UI/UX cua man hinh du bao tai chinh lai cho dep hon va xin hon. Su dung FRONTEND, BACKEND va cac skills da hoc de lam tot hon.
```

### Ket qua da ap dung
```text
Them backend API /api/finance/forecast, /generate, /retrain, /history; them DTO, model FinancialForecast, AiModelTrainingLog, service tinh forecast 3 thang; bo sung schema/seed vao smartlogAI.sql; lam lai man hinh Admin Finance thanh dashboard AI Trend co KPI, chart, cash flow, bang forecast, insight, training logs va export CSV.
```

### Dieu chinh cua nhom
```text
Nhom giu route /admin/finance, khong hien thi ma UC042 tren UI, dung fallback data khi API/database chua san sang va kiem tra lai bang dotnet build. Phan type-check frontend con loi cu InventoryAudit.types nen khong tinh la loi cua.
```

### Expected Output
- Backend: API forecast tai chinh, service xu ly du lieu lich su toi thieu 6 thang, generate forecast 3 thang, retrain log va history.
- Database: Bang `FinancialForecasts`, `AiModelTrainingLogs` va seed mau trong `smartlogAI.sql`.
- Frontend: Dashboard Admin Finance hien dai, de doc, co chart revenue/cost, cash flow forecast, bang du bao 3 thang, risk badge, confidence va AI insights.

### Evaluation
Antigravity ho tro chia nho use case thanh cac lop backend, database va UI ro rang. Nhom tu dieu chinh theo cau truc hien co cua du an, bo cac phan khong can thiet, uu tien giao dien nghiep vu gon va tranh dua ma use case len man hinh nguoi dung.

---

## Prompt #20 

- Date: 2026-07-08
- AI Tool: Antigravity
- Author: Trần Văn Tùng (DE180109)
- Purpose: Hoàn thiện Stock Alerts, gửi email thật và cải thiện UI/UX trang cảnh báo tồn kho.

### Prompt Content
```text
Hoàn thiện chức năng Cảnh báo tồn kho và gửi Email. Khi SKU chạm mức tối thiểu, hệ thống gửi cảnh báo trên dashboard và email cho nhân viên phụ trách. Email mặc định là tungtvde180109@fpt.edu.vn. Sau đó cải thiện thêm để gửi về email của người đang đăng nhập, nếu không có thì mới gửi về email mặc định. Đồng thời sửa UI trang Stock Alerts cho rõ ràng, đẹp hơn và sửa lỗi font tiếng Việt.
```

### AI Assistance
- Phân tích lỗi SMTP `5.7.0 Authentication Required` và xác định Gmail cần App Password.
- Gợi ý sửa `EmailSettings` đúng key mà backend đang đọc: `SmtpHost`, `SmtpPort`, `SmtpUser`, `SmtpPass`, `SenderEmail`, `SenderName`, `EnableSsl`.
- Gợi ý thêm dữ liệu test SKU tồn kho thấp để kích hoạt cảnh báo.
- Gợi ý tách luồng worker nền và quét thủ công: worker dùng debounce, nút Quét ngay dùng `force=true` để test gửi lại email.
- Gợi ý lấy email người dùng hiện tại từ JWT claim `ClaimTypes.Email` và fallback về email mặc định.
- Gợi ý cải thiện UI Stock Alerts với màu tương phản cao, bảng dễ đọc, mobile cards và trạng thái email gần nhất.

### Human Adjustment
Nhóm kiểm tra bằng log backend, test SMTP thật, thay App Password do Gmail cấp và tự quyết định chỉ cho phép quét thủ công gửi lại email để test, còn worker nền vẫn tránh spam bằng debounce. UI được chỉnh để không hiển thị mã use case, không dùng chữ bị lỗi font và phù hợp màn hình vận hành kho.

### Expected Output
- Backend gửi email cảnh báo tồn kho thật qua Gmail SMTP.
- Nếu người dùng đăng nhập có email, email cảnh báo gửi về email đó.
- Nếu request không có email đăng nhập, hệ thống gửi về `tungtvde180109@fpt.edu.vn`.
- Trang Stock Alerts hiển thị danh sách cảnh báo rõ, có nút Quét ngay, thông báo kết quả gửi email và email gần nhất.

### Evaluation
Kết quả được kiểm chứng bằng SMTP test, API `/api/stockalerts/scan?force=true`, backend build và frontend build. AI hỗ trợ tốt ở phần debug, định hướng luồng xử lý và cải thiện UI; nhóm vẫn kiểm soát quyết định nghiệp vụ để tránh gửi email trùng không cần thiết.

---

## Prompt #21

- Date: 2026-07-08
- AI Tool: Antigravity
- Author: Vũ Lê Duy (DE180104)
- Purpose: Khắc phục lỗi 500 Internal Server Error do LINQ Query không dịch được sang SQL
- Prompt: "Làm sao để so sánh biển số xe trong Entity Framework LINQ mà bỏ qua dấu gạch ngang và dấu chấm mà không bị lỗi translation 500?"
- Expected Output: Một đoạn mã C# sử dụng EF.Functions hoặc các hàm tương đương được EF hỗ trợ.
- Evaluation: AI đã gợi ý chuẩn xác việc áp dụng trực tiếp `.Replace("-", "")` và `.ToUpper()` vào truy vấn `FirstOrDefaultAsync`.

---

## Prompt #22

- Date: 2026-07-09
- AI Tool: ChatGPT/Codex
- Author: Vũ Lê Duy (DE180104)
- Purpose: Tham khảo cách triển khai nghiệp vụ quản lý thông tin xe cho Dispatcher

### Prompt
Xe hết hạn đăng kiểm thì không cho đặt lịch và không cho AI Camera check-in; xe sắp đến hạn bảo trì thì cảnh báo Dispatcher.

### Expected Output
- Gợi ý vị trí cần kiểm tra trong backend khi tạo booking và khi check-in bằng AI Camera.
- Gợi ý cách hiển thị cảnh báo trên màn hình quản lý phương tiện.
- Không yêu cầu AI làm thay toàn bộ, chỉ dùng để tham khảo hướng xử lý và debug.

### Evaluation
AI hỗ trợ chỉ ra các luồng liên quan như `BookingService`, `GateService` và `VehiclesTab`. Sinh viên tự đọc code hiện có, tự quyết định rule nghiệp vụ, chỉnh sửa thủ công, chạy `dotnet build`, `npm run build` và kiểm thử bằng localhost. Kết quả AI không được dùng nguyên văn mà được kiểm tra, rút gọn và điều chỉnh theo cấu trúc dự án.

---

| STT | Ngày | Công cụ AI | Mục đích | Prompt tóm tắt | Kết quả chính | Có sử dụng vào bài không? | Minh chứng |
|---:|---|---|---|---|---|---|---|

## Prompt #23

- Date: 2026-07-09
- AI Tool: ChatGPT/Codex
- Author: Vũ Lê Duy (DE180104)
- Purpose: Tham khảo cách sửa lỗi bố cục danh sách phương tiện bị lấp và không cuộn xuống được

### Prompt
Danh sách phương tiện tôi không thể kéo xuống để xem thông tin, nó bị lấp rồi. Hãy sửa bố cục UI phù hợp hơn.

### Expected Output
- Gợi ý kiểm tra container cha, `overflow-hidden`, `overflow-y-auto`, `flex-1`, `min-height`.
- Gợi ý chỉnh lại bố cục để phần danh sách phương tiện có thể cuộn dọc và không bị KPI/filter che mất.

### Evaluation
AI hỗ trợ phân tích nguyên nhân layout. Sinh viên đối chiếu với ảnh chụp giao diện thực tế, tự chọn giải pháp cho `VehiclesTab` cuộn dọc trong vùng dashboard, giữ bảng có chiều cao tối thiểu và kiểm tra lại trên trình duyệt. Kết quả cuối cùng được kiểm thử bằng `npm run build` và reload trang Dispatcher.

---

## Prompt #24

- Date: 2026-07-09
- AI Tool: Antigravity
- Author: Tran Van Tung (DE180109)
- Purpose: Cai tien UI/UX trang Finance Reports.

### Prompt Summary
Tach Finance Reports thanh cac tab Overview, Revenue, Expenses, Profit, Reconciliation, Forecast, Exports. Dua action dung pham vi, tao Overview mac dinh va lam gon bang doi soat bang modal Manual Match.

### Result
Da cap nhat Finance.tsx thanh workspace tab, them Exports tab, chuyen Generate/Retrain vao Forecast va doi Manual Match tu input trong bang sang modal.

---

## Prompt #25

- Date: 2026-07-10
- AI Tool: ChatGPT/Codex
- Author: Vu Le Duy (DE180104)
- Purpose: Tham khao sua luong dang nhap va dieu huong theo vai tro nguoi dung

### Prompt
Khi dang nhap thanh cong, toi muon he thong dua vao role de hien thi dung man hinh cua role do. Ngoai ra o dang nhap dang bao loi vi bat buoc email co dau @ khi nhap username.

### Expected Output
- Xac dinh file frontend chiu trach nhiem xu ly login.
- Goi y cach doc `role` tu response API va dieu huong den dashboard tuong ung.
- Sua input login de chap nhan username binh thuong.

### Evaluation
AI ho tro chi ra cac vi tri can kiem tra nhu `AuthPage.tsx`, router va `RoleGuard`. Sinh vien tu quyet dinh mapping role sang route, tu chinh code va chay `npm run build` de xac nhan khong loi TypeScript.

---

## Prompt #26

- Date: 2026-07-10
- AI Tool: ChatGPT/Codex
- Author: Vu Le Duy (DE180104)
- Purpose: Tham khao cau hinh appsettings, Azure Vision va backend local

### Prompt
Kiem tra appsettings da luu Azure Vision chua, chay du an frontend/backend va sua loi backend local neu bi loi certificate SQL Server.

### Expected Output
- Kiem tra co section `AzureVision` trong `appsettings.json` hay khong.
- Khong hien thi lai secret/key day du trong tai lieu.
- Goi y them `TrustServerCertificate=True` cho moi truong local neu SQL Server dung certificate tu ky.

### Evaluation
AI chi ho tro huong kiem tra va canh bao bao mat. Sinh vien tu xem file cau hinh hien tai, tu chay backend/frontend va tu xac nhan endpoint localhost hoat dong.

---

## Prompt #27

- Date: 2026-07-10
- AI Tool: ChatGPT/Codex
- Author: Tran Van Tung (DE180109)
- Purpose: Tham khao cai thien UI/UX mo hinh 2D Warehouse Layout

### Prompt
Mo hinh 2D trong trang Admin Warehouses dang xau va khong hien thi ro rang. Hay lam lai mo hinh 2D sao cho dep hon, co cau truc ro rang, giu duoc logic layout backend/frontend hien co.

### Expected Output
- Phan tich vi tri render 2D layout trong frontend.
- Cai thien giao dien SVG cho zone, bin, dock, aisle, gate.
- Cai thien auto-generate layout va seed SQL neu can.
- Kiem tra frontend/backend build khong loi.

### Evaluation
AI ho tro goi y cau truc floor plan va cach giu drag/drop trong SVG responsive. Sinh vien tu chinh code, chay `npx tsc --noEmit` va `dotnet build` de xac nhan ket qua.

---

## Prompt #28

- Date: 2026-07-10
- AI Tool: ChatGPT/Codex
- Author: Tran Van Tung (DE180109)
- Purpose: Tham khao hoan thien UC026 Flow Optimization cho Dispatcher

### Prompt
Lam chuc nang toi uu luong xuat nhap, giam un tac. Ket noi voi du lieu dat lich xe, QR check-in, dock va database. Sua UI Flow Optimization sang tieng Viet dung font va bo cuc lai cac nut hanh dong cho dep hon.

### Expected Output
- Seed du lieu mau phu hop cho queue dieu phoi.
- UI lay du lieu tu API/database, khong hien ma UC ky thuat.
- Dich nhan trang thai, do uu tien, loai hang sang tieng Viet.
- Bo cuc lai action card trong bang uu tien xe.
- Kiem tra TypeScript frontend.

### Evaluation
AI ho tro goi y vi tri file va cach map label. Sinh vien tu chinh code, kiem tra UI va chay `npm run type-check` de xac nhan khong loi.
---

## Prompt #29

- Date: 2026-07-10
- AI Tool: ChatGPT/Codex
- Author: Vu Le Duy (DE180104)
- Purpose: Tham khao sua luong dang nhap va dieu huong theo vai tro nguoi dung

### Prompt
Khi dang nhap thanh cong, toi muon he thong dua vao role de hien thi dung man hinh cua role do. Ngoai ra o dang nhap dang bao loi vi bat buoc email co dau @ khi nhap username.

### Expected Output
- Xac dinh file frontend chiu trach nhiem xu ly login.
- Goi y cach doc `role` tu response API va dieu huong den dashboard tuong ung.
- Sua input login de chap nhan username binh thuong.

### Evaluation
AI ho tro chi ra cac vi tri can kiem tra nhu `AuthPage.tsx`, router va `RoleGuard`. Sinh vien tu quyet dinh mapping role sang route, tu chinh code va chay `npm run build` de xac nhan khong loi TypeScript.

---

## Prompt #30

- Date: 2026-07-10
- AI Tool: ChatGPT/Codex
- Author: Vu Le Duy (DE180104)
- Purpose: Tham khao cau hinh appsettings, Azure Vision va backend local

### Prompt
Kiem tra appsettings da luu Azure Vision chua, chay du an frontend/backend va sua loi backend local neu bi loi certificate SQL Server.

### Expected Output
- Kiem tra co section `AzureVision` trong `appsettings.json` hay khong.
- Khong hien thi lai secret/key day du trong tai lieu.
- Goi y them `TrustServerCertificate=True` cho moi truong local neu SQL Server dung certificate tu ky.

### Evaluation
AI chi ho tro huong kiem tra va canh bao bao mat. Sinh vien tu xem file cau hinh hien tai, tu chay backend/frontend va tu xac nhan endpoint localhost hoat dong.

---

## Prompt #31

- Date: 2026-07-10
- AI Tool: ChatGPT/Codex/Antigravity
- Author: Vu Le Duy (DE180104)
- Purpose: Tham khảo tích hợp Bản đồ theo dõi đơn hàng (Order Tracking Map) với thư viện Goong Map

### Prompt
Làm sao để nhúng Goong Map vào React, gọi API Direction để lấy đường đi và tự custom icon xe tải chạy trên đường đó theo đúng phần trăm tiến độ của đơn hàng?

### Expected Output
- Cách gọi API `rsapi.goong.io/Direction` và vẽ lộ trình.
- Thuật toán tìm tọa độ trên đường dưa theo phần trăm (Interpolation).
- Cách tạo Marker bằng HTML/CSS/SVG tùy chỉnh.

### Evaluation
AI đưa ra hướng dẫn sử dụng thư viện `goongjs` và thuật toán nội suy điểm. Nhóm quyết định không copy toàn bộ logic mà tự viết hàm `getRoutePoint`, tự thiết kế SVG Marker hình xe tải theo phong cách Glassmorphism và tự mapping % tiến độ từ dữ liệu đơn hàng vào lộ trình trên bản đồ thực, thay thế hoàn toàn giao diện SVG giả trước đó.

## Prompt #32

- Date: 2026-07-12
- AI Tool: ChatGPT/Codex
- Author: Tran Van Tung (DE180109)
- Purpose: Hoan thien tao hoa don PDF tu dong va gui email cho customer sau thanh toan

### Prompt
Khi customer thanh toan thanh cong thi he thong tao Invoice PAID, generate bill PDF va gui bill PDF ve email customer. Neu chua thanh toan thi gui invoice PENDING. Can sua nut xem/tai PDF, gui lai email, them nut thanh toan lai va them thong tin QR, ten tai khoan, so tai khoan vao PDF/email.

### Expected Output
- Backend cap nhat luong PayOS, invoice, payment va email.
- Frontend Payment History co toast bao thanh cong/that bai cho cac nut.
- PDF/email co thong tin chuyen khoan va VietQR.
- Customer chi xem duoc hoa don cua minh.

### Evaluation
AI ho tro tim vi tri file va goi y luong xu ly, nhung sinh vien tu doc code that, tu quyet dinh endpoint `/customer/invoices/{invoiceId}/pdf`, tu kiem tra quyen customer va tu build/type-check de xac nhan ket qua.

---

## Prompt #33

- Date: 2026-07-12
- AI Tool: Antigravity
- Author: Tran Van Tung (DE180109)
- Purpose: Hoan thien My Orders va UC036 Feedback thanh mot luong Customer lien thong.

### Original Prompt Summary
```text
My Orders la man hinh Customer dung de xem don logistics, trang thai xu ly, hoa don PDF, tai PDF va danh gia chat luong dich vu sau khi don hoan thanh. Can doi title thanh Don hang cua toi, them KPI, filter, bang don hang, nut hoa don va nut danh gia theo business rules UC036.
```

### Result
```text
AI ho tro xac dinh cac field can bo sung trong DTO/API va goi y bo cuc UI. Ket qua duoc chinh sua lai theo code hien co cua project, dung endpoint invoice PDF va feedback da co.
```
---

## Prompt #34
- Date: 2026-07-12
- AI Tool: Antigravity
- Author: Tran Van Tung (DE180109)
- Purpose: Tich hop AI Chatbot ho tro Customer bang FAQ va Gemini, dong thoi tao chatbox noi.

### Original Prompt Summary
```text
Can lam AI Chatbot ho tro khach hang, uu tien FAQ trong database, neu FAQ khong du thi goi Gemini API, fallback an toan khi Gemini loi. Chatbot can hien thi nhu bong chat o goc duoi phai, bam vao mo khung chat cho user hoi nhanh.
```

### Result
```text
AI ho tro xac dinh backend API, service FAQ/Gemini fallback va UI chatbox noi. Ket qua duoc chinh sua theo code hien co, them kiem tra quyen customer khi hoi ma don va sua UI de bot bot choi mau.
```

---

## Prompt #35
- Date: 2026-07-20
- AI Tool: Antigravity
- Author: Lê Quốc Hùng (DE180096)
- Purpose: Triển khai UC054 - Quản lý Danh mục dùng chung (Shared Master Data Management) & Tối ưu hóa UI/UX Tiếng Việt

### Prompt Content
```text
Triển khai UC054 Shared Master Data Management bằng cách tập trung quản lý danh mục vào bảng MasterCategory sẵn có.
1. Backend: Viết Admin MasterDataController chỉ dùng MasterCategory, các route /api/master-data (types, list, create, update, status toggle). Khóa read-only cho ORDER_STATUS và VEHICLE_STATUS.
2. Frontend: Viết MasterDataManagement.tsx UI 7 tabs, lọc trạng thái, tìm kiếm, modal tạo/sửa. Tối ưu hóa UI Tiếng Việt, gỡ badge dev UC054, thêm banner hướng dẫn nguồn dữ liệu.
3. Ràng buộc an toàn: Không tạo migration, không đổi DB schema, không can thiệp workflow Order/Dispatcher/Payment/Auth, không hard delete.
```

### AI Output Summary
Antigravity gợi ý kiến trúc API Controller an toàn, guard clauses khóa read-only ở backend, DTOs chuẩn hóa, và giao diện React tabbed UI chuyên nghiệp với banner giải thích nguồn dữ liệu và giao diện Tiếng Việt hoàn toàn.

### Evaluation
Sinh viên tự kiểm tra toàn bộ các ràng buộc an toàn, không tạo migration hay đổi DB schema. Tự chạy kiểm thử `dotnet build`, `npm run type-check` và `npm run build` thành công 100% (0 error).


---
## 6. Prompt quan trọng nhất

Chọn một prompt có ảnh hưởng lớn nhất đến bài tập/project.

### 6.1. Prompt được chọn

```text
Làm thế nào để tạo sidebar cố định bên trái và phần nội dung cuộn bên phải bằng Tailwind CSS trong React?
```

### 6.2. Vì sao prompt này quan trọng?

```text
Prompt này giúp định hình và giải quyết nhanh cấu trúc khung giao diện cơ bản của toàn bộ trang web điều phối, giúp giao diện không bị lỗi hiển thị khi cuộn trang.
```

### 6.3. Kết quả prompt này mang lại

```text
Bộ khung giao diện hiển thị ổn định, giúp dễ dàng bố trí các thông tin khác vào phần main content.
```

### 6.4. Sinh viên/nhóm đã kiểm tra kết quả như thế nào?

```text
Nhóm chạy thử chương trình trên trình duyệt Chrome và thực hiện thay đổi kích thước cửa sổ để kiểm tra tính linh hoạt của layout.
```

### 6.5. Sinh viên/nhóm đã cải tiến gì từ kết quả AI?

```text
Đổi màu sắc của sidebar và main content sang tông xanh navy tối thay vì màu xám thông thường để tạo cảm giác hiện đại hơn.
```

---

## 7. Prompt chưa hiệu quả

Ghi lại ít nhất một prompt chưa tạo ra kết quả tốt hoặc chưa phù hợp.

### 7.1. Prompt chưa hiệu quả

```text
Viết cho tôi giao diện của hệ thống FleetNova.
```

### 7.2. Vì sao prompt này chưa hiệu quả?

```text
Prompt quá ngắn và quá chung chung, không cung cấp thông tin về công nghệ đang dùng (React, Vite, Tailwind) khiến AI trả về các gợi ý lý thuyết mơ hồ không thể áp dụng vào dự án.
```

### 7.3. Cách cải thiện prompt

```text
Cần hỏi cụ thể từng thành phần giao diện nhỏ, chỉ rõ công nghệ React và Tailwind CSS.
```

### 7.4. Prompt sau khi cải tiến

```text
Làm thế nào để tạo một thanh Sidebar điều hướng bằng Tailwind CSS trong dự án React?
```

### 7.5. Kết quả sau khi cải tiến prompt

```text
AI trả về mã nguồn mẫu chi tiết kèm giải thích cụ thể cho từng class CSS Tailwind, có thể copy và tùy chỉnh ngay.
```

---

## 8. Bài học về cách viết prompt

### 8.1. Khi viết prompt, em/nhóm cần cung cấp thông tin gì để AI trả lời tốt hơn?

```text
Cần cung cấp rõ ràng công nghệ đang sử dụng (như React, Tailwind CSS), mô tả cụ thể thành phần muốn viết và hành vi mong muốn hiển thị.
```

### 8.2. Em/nhóm đã học được gì về cách đặt câu hỏi cho AI?

```text
Không nên hỏi AI làm hộ toàn bộ dự án mà nên chia nhỏ từng việc như chia layout, viết menu định tuyến để hỏi từng bước một.
```

### 8.3. Lần sau em/nhóm sẽ cải thiện prompt như thế nào?

```text
Đặt câu hỏi rõ ràng hơn, kèm theo ví dụ cụ thể về cấu trúc file hiện tại để AI hiểu bối cảnh tốt nhất.
```

---

## 9. Phân loại prompt đã sử dụng

Đánh dấu số lượng prompt theo từng nhóm.

| Loại prompt | Số lượng | Ví dụ prompt tiêu biểu |
|---|---:|---|
| Prompt phân tích yêu cầu | 0 |  |
| Prompt giải thích kiến thức | 0 |  |
| Prompt thiết kế giải pháp | 1 | "Hãy thiết kế một GateService chạy trong IDbContextTransaction..." |
| Prompt thiết kế database | 1 | "Hãy thiết kế bảng VehicleEvents..." |
| Prompt sinh code mẫu | 2 | "Cách sử dụng React Router v6..." |
| Prompt debug lá»—i | 0 |  |
| Prompt viết test case | 0 |  |
| Prompt review code | 0 |  |
| Prompt tối ưu code | 0 |  |
| Prompt viết báo cáo | 0 |  |
| Prompt chuẩn bị thuyết trình | 0 |  |
| Prompt khác | 2 | "Làm thế nào để tạo sidebar...", "Sửa lỗi tương phản văn bản..." |

---

## 10. Checklist chất lượng prompt

Sinh viên/nhóm tự kiểm tra chất lượng prompt đã dùng.

| Tiêu chí | Đã đạt? | Ghi chú |
|---|:---:|---|
| Prompt có mục tiêu rõ ràng | [x] |  |
| Prompt có đủ bối cảnh | [x] |  |
| Prompt có nêu công nghệ/ngôn ngữ sử dụng | [x] |  |
| Prompt có nêu yêu cầu đầu ra | [x] |  |
| Prompt không yêu cầu AI làm toàn bộ bài một cách máy móc | [x] |  |
| Prompt có yêu cầu AI giải thích hoặc phân tích | [x] |  |
| Kết quả AI được kiểm tra lại | [x] |  |
| Kết quả AI được chỉnh sửa trước khi sử dụng | [x] |  |
| Prompt quan trọng được ghi lại đầy đủ | [x] |  |
| Prompt sai/chưa hiệu quả được rút kinh nghiệm | [x] |  |

---

## Prompt #36
- Date: 2026-07-22
- AI Tool: Cursor (Claude Sonnet 4.5)
- Author: Hoàng Hải Quân (DE180071)
- Purpose: Triển khai UC007 - Warehouse Management Modules + giải quyết 14 merge conflicts + commit/push workflow

### Prompt Content
```text
Tôi vừa merge main vào feature/DE180071-uc007-warehouse-modules và bị 14 merge conflicts.
Bạn giúp tôi:
1. Resolve từng conflict giữ Incoming/MaintenanceSchedule và Current branch - giữ cả hai khi có thể.
2. Trong BACKEND/Migrations/SmartLogAiContextModelSnapshot.cs: giữ navigation MaintenanceSchedule vì entity này đã có trong Models.
3. Trong FRONTEND/src/features/warehouse/WarehouseTransfer.tsx: giữ cả WarehouseHeader (đã import) và types (đã khai báo inline).
4. Sau đó hướng dẫn tôi commit + push lên origin.

Lưu ý: KHÔNG được xóa nội dung docs của nhóm, chỉ append thêm.
```

### Expected Output
- 14 file không còn conflict markers.
- `git status` cho thấy working tree clean.
- Commit message theo format `DE180071 - Implement UC007 warehouse modules (...)`.
- Push lên `origin/feature/DE180071-uc007-warehouse-modules` thành công.

### Evaluation
- AI đã resolve conflict bằng chiến lược keep-both cho hầu hết file.
- Sinh viên tự verify bằng `git diff --check` để chắc chắn không còn conflict markers.
- Sinh viên tự cấu hình git identity, tự commit, tự push.
- Sinh viên tự review nội dung docs trước khi commit (đã phát hiện AI ghi đè file docs → restore lại từ git).

## Prompt #37
- Date: 2026-07-25
- AI Tool: Antigravity
- Author: Lê Quốc Hùng (DE180096)
- Purpose: Triển khai UC022 - Phân công Tài xế & Mô phỏng Đồng bộ GPS (Driver Assignment & GPS Synchronization Simulation)

### Prompt Content
```text
Triển khai UC022 Driver Assignment & GPS Synchronization Simulation:
1. Backend: Cung cấp API gán DriverId & VehicleId cho Booking hiện có (BookingService/GateService và BookingsController). Đảm bảo kiểm tra các điều kiện gán xe/tài xế không nằm trong danh sách đen (blacklist). Cung cấp API mô phỏng GPS bằng cách ghi nhận các sự kiện VehicleEvent (Check-In, Loading, Unloading, Check-Out) thông qua TrackingService để tạo vết hành trình bất biến mà không làm thay đổi trạng thái Booking.Status gốc.
2. Frontend: Kết nối AssignDispatcherTab.tsx với API để hiển thị danh sách tài xế/xe từ dữ liệu thực tế và gửi request thực hiện gán tài xế. Trong OrdersTab.tsx, thêm sidebar chi tiết đơn hàng tích hợp GPS simulation panel tuần tự 4 chặng: Vào cổng, Lên hàng, Xuống hàng, Ra cổng để Dispatcher nhấn thủ công và làm mới timeline ngay tại chỗ.
```

### Expected Output
- Backend: Endpoint PUT gán tài xế/xe vào booking, POST mô phỏng GPS. LogEvent của TrackingService tích hợp an toàn.
- Frontend: Cập nhật AssignDispatcherTab hiển thị driver/car thực tế và OrdersTab tích hợp bộ chỉ báo GPS stepper.

### Evaluation
- Antigravity đã đề xuất các lớp C# sạch, DTO DispatcherOrderDto mở rộng cùng timeline logic, và UI components React đầy đủ. 
- Học viên tự xây dựng hoàn chỉnh logic gán driver/car và cấu trúc checkpoint dựa trên vết VehicleEvents để không làm hỏng workflow ổn định của các UC khác. Chạy build cả FE và BE đều thành công 100%.

---

## 11. Cam kết sử dụng prompt minh bạch

Sinh viên/nhóm cam kết rằng:

- Các prompt quan trọng đã được ghi lại trung thực.
- Không che giấu việc sử dụng AI trong các phần quan trọng của bài.
- Không nộp nguyên văn kết quả AI nếu chưa kiểm tra và chỉnh sửa.
- Có khả năng giải thích các phần đã sử dụng từ AI.
- Chịu trách nhiệm với sản phẩm cuối cùng.

| Đại diện sinh viên/nhóm | Ngày xác nhận |
|---|---|
| Nhóm trưởng | 02/06/2026 |
