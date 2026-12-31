# AI_RULES — Hiến pháp làm việc cho mọi phiên AI

BẮT BUỘC đọc file này kèm `docs/GDD.md`, `docs/ART_BIBLE.md` và `src/data/types.js` trước khi viết bất kỳ dòng code nào.

## 1. Quy tắc phạm vi (Anti-Spaghetti)
1. **1 phiên = 1 module = 1 nhánh Git.** Không tự ý sửa lan sang file nằm ngoài yêu cầu của prompt hiện tại.
2. **Giới hạn độ dài file:** Mỗi file JS/CSS nên nằm dưới `350` dòng. Nếu vượt `400` dòng, dừng lại đề xuất tách nhỏ.
3. **Không dùng sidecar patch:** Tuyệt đối không tạo các file vá đè như `v31-hud.js`, `patch-fix.js` hay monkey-patch biến global. Sửa trực tiếp đúng module chịu trách nhiệm.
4. **Không bật `sw.js` khi dev:** Cấm thêm Service Worker cache cứng trong giai đoạn phát triển. Quản lý cache bằng tham số `?v=` nếu cần.
5. **Zero-Build Native ES Modules:** Dùng chuẩn `import` / `export` của trình duyệt kèm `// @ts-check` và JSDoc (`@typedef`, `@param`, `@returns`). Không cài `npm`, `webpack`, `vite` hay bước build trừ khi người dùng yêu cầu rõ.

## 2. Chiều phụ thuộc 5 tầng (Bất khả xâm phạm)
- `src/data/` -> KHÔNG import từ tầng nào khác.
- `src/domain/` -> Chỉ được import `src/data/`. **CẤM** import `Three.js`, `document`, `window`, `localStorage`, `AudioContext`.
- `src/core/` -> Được import `src/data/` và `src/domain/`. Không thao tác trực tiếp CSS/DOM layout hay shader Three.js.
- `src/render/` -> Được import `src/data/` và helper từ `src/core/` (`assetCache`, `eventBus`). **CẤM** tự tính sát thương, lượt đi, gacha hay ghi save.
- `src/ui/` -> Được import `src/data/` (constants/types) và giao tiếp qua `eventBus` / `gameController`. **CẤM** chạm trực tiếp mesh Three.js hoặc ghi đè `localStorage`.
- `src/main.js` -> File duy nhất lắp ráp cả 5 tầng.

## 3. Ràng buộc chống hồi quy (Hard Constraints)
- Tuyệt đối không thêm nút/logic bán cá (`#sellFish`).
- Luôn giữ cách ly hoàn toàn giữa `main_save` và `sandbox_save` trong `SaveRepository`. Không hàm nào ở chế độ Sandbox được phép ghi vào khóa `main_save`.
- Mọi loài cá, chiêu thức và Boss mới chỉ được thêm qua dữ liệu JSON/JS trong `src/data/`, không viết `if (speciesId === '...')` rải rác trong `/domain` hoặc `/render`.
- Không tạo cutscene code cứng riêng từng ultimate; luôn dùng hệ thống `vfxTemplates.js`.
- Không thêm cơ chế real-time vuốt né 3 làn (2C đã bị loại bỏ). Combat luôn giữ lõi Turn-Based ATB + Timing Bonus tùy chọn + AUTO.
- Luôn giữ target `60 FPS`, `DPR <= 1.5` trên khung dọc `390×844`.

## 4. Hợp đồng giao tiếp đầu ra của AI
Trước khi xuất code trong mỗi phiên, AI phải liệt kê ngắn gọn:
1. File nào sẽ tạo mới hoặc chỉnh sửa (tối đa 1–3 file liên quan trực tiếp).
2. Xác nhận không vi phạm chiều phụ thuộc 5 tầng và các ràng buộc ở mục 3.
3. Cách người dùng kiểm thử nhanh trên Chrome điện thoại (`390×844`) sau khi dán file lên GitHub Pages.
