# GDD — Aqua Life: Blackwater Chronicles

Phiên bản tài liệu: `v0.1-greenlight`  
Nền tảng mục tiêu: Mobile Web dọc (`390×844`, GitHub Pages), kiểm thử chuẩn trên Xiaomi POCO M7 Pro 5G.

## 1. Tầm nhìn & Core Fantasy
Người chơi chăm sóc và gắn bó với các loài cá lóc cảnh và cá săn mồi trong bể **Blackwater** tự nhiên, sau đó đưa cá bước vào những trận **so kè / săn Boss chiến thuật** góc nhìn sau vai, sưu tầm cá hiếm qua **Blindbox** và trưng bày trong **Phòng trưng bày (Exhibition Gallery)**.

## 2. Core Loop
1. **Nuôi & Tương tác (TANK):** Chạm kính (cá kè / tò mò), cho ăn, nhận xu hàng ngày và tích lũy tăng trưởng vây/màu sắc.
2. **Chiến đấu (BATTLE):** Dùng cá vượt ải và hạ Boss nhiều pha để kiếm xu, nguyên liệu nâng cấp.
3. **Sưu tầm & Trưng bày (META — mở từ v0.2):** Mở Blindbox giá **45 xu** có bảo hiểm (pity), gộp bản trùng thành mảnh nâng sao, xếp cá vào Phòng trưng bày.

## 3. Hệ thống Chiến đấu (2D-lite: ATB + Timing Bonus)
- **Định dạng:** `1v1` và `1vBoss` (màn dọc 1 tay, góc chếch sau vai cho cá phe mình).
- **Nhịp lượt (ATB):** Mỗi đơn vị tích thanh hành động dựa trên chỉ số `spd`. Mọi logic sát thương và thứ tự lượt chạy thuần trong `src/domain/`, không phụ thuộc FPS.
- **3 nút hành động (nằm gọn 1/3 dưới màn hình — Thumb Zone):**
  1. **Đánh thường (Basic):** Sát thương cơ bản, hồi Nộ (`+25` Fury).
  2. **Kỹ năng (Skill):** Gây hiệu ứng (cháy, khiên, làm chậm...) và bào mòn **Break Bar (Giáp)** của Boss.
  3. **Tuyệt kỹ Nộ (Ultimate):** Kích hoạt khi đầy `100` Fury, chạy template camera zoom + VFX theo nguyên tố (`fire`, `water`, `volt`, `shadow`, `earth`).
- **Timing Ring (Tùy chọn):** Khi tung đòn hoặc đỡ đòn Boss, xuất hiện vòng sáng vàng. Chạm trúng nhận thưởng (`+15%` sát thương / `-20%` sát thương nhận). **Bỏ qua không bị phạt.**
- **Nút AUTO:** Bật/tắt tự đánh bất cứ lúc nào.
- **Boss 2 pha (`v0.1`):**
  - **Pha 1 (100% -> 50% HP):** Đòn đơn mục tiêu + Break Bar chuẩn. Phá vỡ Break Bar làm Boss choáng 1 lượt và nhận thêm sát thương.
  - **Pha 2 (dưới 50% HP):** Đổi hiệu ứng spotlight/aura, tăng sát thương, mở thêm đòn đánh nặng có báo trước (để người chơi canh Timing hoặc bật Khiên).

## 4. Ràng buộc thiết kế cố định (KHÔNG phá vỡ)
- **Bỏ nút bán cá (`#sellFish`):** Không bao giờ thêm chức năng xóa/bán cá của người chơi.
- **Giữ Phòng trưng bày (`#displayFish` / Exhibition Gallery):** Mở giao diện ở `v0.2`, slot dữ liệu có sẵn từ `v0.1`.
- **Blindbox 45 xu:** Giá mặc định `45` xu; trùng loài tự chuyển thành mảnh nâng sao (`shards`), có bộ đếm bảo hiểm (`pity`).
- **Cách ly cứng Sandbox:** `sandbox_save` hoàn toàn độc lập với `main_save`. Sandbox được phép mở sẵn cá/xu để test, tuyệt đối không thể ghi ngược sang save chính.
- **Không dùng sci-fi "Abyss Arena":** Mọi màn hình thống nhất chủ đề **Sông Rừng / Blackwater**.
- **Không tối ưu ngoại lệ cho cá sấu hỏa tiễn:** Dùng chung pipeline chuẩn cho mọi loài.

## 5. Danh sách loài cá
- **Cặp khởi đầu `v0.1` (bắt buộc):**
  - `red_barito` — **Red Barito** (*Channa marulioides* đỏ): Hệ `fire`, vai trò sát thương bộc phát / gây Cháy.
  - `yellow_sentarum` — **Yellow Sentarum** (*Channa marulioides* vàng): Hệ `earth`, vai trò cân bằng / tạo Khiên hộ thể.
- **Hàng đợi mở rộng `v0.3+` (chỉ thêm JSON + 2 ảnh PNG, không sửa logic):**
  - Nữ hoàng, Vây xanh, Pháo hoa đốm vàng, Bengal lửa, Bengal băng, Cá lóc Hoàng đế, Hải tượng long, Cá hồng vĩ, Cá trê, Cá chình điện, Cá cửu sừng Albino, Cá cửu sừng Hoàng đế, Cá rồng.

## 6. Lộ trình phiên bản (Scope Lock)
- **v0.1 (Vertical Slice — Hiện tại):** 1 bể 3D Blackwater (chạm kính, cho ăn) + 2 loài khởi đầu + 1 trận 1vBoss (2 pha, ATB + Timing bonus + AUTO) + Save Adapter tách cứng Sandbox + khóa cứng 60 FPS trên POCO M7 Pro 5G. *Chưa bật UI Blindbox/Gallery.*
- **v0.2 (Meta Loop):** Mở Blindbox 45 xu (pity + mảnh nâng sao), Phòng trưng bày (Exhibition Gallery), UI chuyển vào Sandbox rõ ràng, nhiệm vụ ngày nhận xu.
- **v0.3 (Mở rộng nội dung):** Nạp dàn cá săn mồi bằng JSON, thêm tính cách cá & phụ kiện (tách rõ phần thẩm mỹ / chỉ số), thêm Boss mới.
- **v0.4 (Online-First Plug-in):** Cắm Adapter cloud (Supabase/Firebase) vào `SaveRepository` — bật đăng nhập, lưu cloud và xác thực xu/gacha trên server mà không sửa tầng `/domain`, `/render`, `/ui`.
