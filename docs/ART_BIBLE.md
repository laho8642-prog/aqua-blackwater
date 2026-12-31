# ART BIBLE — 2.5D Blackwater Diorama

Tài liệu gốc khóa đồng bộ hình ảnh, bảng màu, shader và hiệu năng. Mọi ảnh AI vẽ mới hoặc thành phần UI đều phải đối chiếu file này trước khi đưa vào `assets/`.

## 1. Phong cách gốc (Style Lock)
- **Tên style:** **2.5D Stylized Blackwater Diorama**.
- **Cấu trúc hiển thị:**
  - **Bể nước (3D WebGL thật):** Cát nền, gỗ lũa, đá cuội, lá bàng khô, bèo mặt nước, sương mù tuyến tính, *Fake Caustics* cuộn UV, *God Rays* và bọt khí 3D. Camera trượt parallax ngang tối đa `±25°` (không xoay 360° ra sau).
  - **Cá & VFX (2D nét cao trong không gian 3D):** Tranh vẽ kỹ thuật số sắc nét cùng một phong cách nét viền mảnh tối màu + ánh sáng ấm áp đồng nhất. Chuyển động mềm mại nhờ **vertex shader uốn sóng hình sin** theo tốc độ bơi + *squash/flip* khi đổi hướng.
- **Cấm:** Không trộn model 3D bóng nhựa PBR cạnh tranh 2D, không dùng hiệu ứng neon sci-fi / tím xanh cyberpunk.

## 2. Quy tắc màu 60–30–10
Mục tiêu: **Figure-Ground Separation** — mắt người nhìn thấy cá trước tiên, nền dịu và có chiều sâu.

- **60% Nền nước trầm (Background & Fog):**
  - Đỉnh nước (Tank): `#2b3b2f` (xanh rêu trầm pha trà)
  - Giữa nước / sương mù (Tank): `#1d241b`
  - Đáy sâu / góc tối (Arena Boss): `#0f120e`
  - Nước pha tannine ấm nhấn nhẹ: `#4a351e`
- **30% Hardscape (Gỗ lũa, lá khô, cát, đá):**
  - Gỗ lũa / cành sậm: `#2f2116` và `#4a321f`
  - Lá bàng khô: `#6e4724`
  - Cát nền trung tính: `#7c684d`
  - Đá cuội xám ấm: `#3b3833`
- **10% Điểm nhấn (Vây cá, mắt, VFX, tài nguyên):**
  - Red Barito / Lửa / Báo động nguy hiểm: `#e8532a` / `#ff7b3b`
  - Yellow Sentarum / Xu / Vàng hổ phách: `#f2b938`
  - Nước / Khiên / Break Bar: `#3fb8af`
  - Xanh lá lành / Hồi phục: `#68c96b`

## 3. Hai Lighting Preset (Cùng style, khác không khí)
- **Preset `TANK` (Bể nuôi):** Ánh đèn ấm trên mặt nước (`#ffe2b0`, cường độ vừa), sương mù xa dịu, *God Rays* mảnh màu vàng ấm độ mờ `0.18`. Cảm giác thư giãn như ngắm bể thật ban đêm.
- **Preset `BATTLE` (Đấu Boss):** Hạ độ sáng môi trường còn `35%`, sương mù sát lại hơn, 1 luồng **spotlight** từ đỉnh rọi thẳng giữa hai đối thủ. Khi Boss vào **Pha 2**, tint đèn nền ngả đỏ đồng sậm (`#5c2015`).

## 4. Quy chuẩn Asset (Dành cho tạo ảnh trên điện thoại)
- **Mỗi loài cá thường cần đúng 2 file PNG nền trong suốt:**
  - `assets/fish/<species_id>_side.png` — `512×512`, nhìn ngang từ trái sang phải (mỏ hướng sang phải `+X`), thân thẳng không bị uốn cong quá mạnh để shader sin uốn đều.
  - `assets/fish/<species_id>_back.png` — `512×512`, góc 3/4 nhìn từ phía sau chếch sang phải (dùng cho góc nhìn sau vai Pokémon khi cá phe mình ra trận).
- **Mỗi Boss cần tối thiểu 1 file PNG nền trong suốt:**
  - `assets/boss/<boss_id>_front.png` — `1024×1024`, góc chính diện hoặc chếch 3/4 trước, chừa lề trong `8%` bốn cạnh để không cắt vây khi uốn shader.
- **Quy tắc đặt prompt vẽ AI đồng nhất:** Luôn khóa hậu tố *"hand-painted stylized natural history game illustration, clean thin dark ink outline, warm top-left rim lighting, neutral studio lighting, transparent background, centered full body, no water background, no text, no neon glow"*.

## 5. Ngôn ngữ UI / HUD Tokens
- **Khung panel:** Kính mờ nâu đen ấm `rgba(22, 18, 13, 0.72)` kèm `backdrop-filter: blur(8px)`.
- **Viền:** `1px solid rgba(212, 169, 94, 0.35)` (đồng cổ mờ).
- **Chữ chính:** `#f3ead8` (trắng ngà ấm) · **Chữ phụ:** `#b8aa92`.
- **Màu nhấn:** Vàng hổ phách `#f2b938` (xu/rarity/nút xác nhận) và đỏ cam `#e8532a` (HP/Nộ/cảnh báo).
- **Layout:** Thiết kế chuẩn `390×844` dọc, tôn trọng `env(safe-area-inset-top)` và `env(safe-area-inset-bottom)`. Mọi nút bấm chính gom gọn ở 1/3 dưới màn hình (`Thumb Zone`), 2/3 trên để thoáng cho bể cá.

## 6. Hard Performance Budget (Chuẩn POCO M7 Pro 5G)
- **FPS mục tiêu:** Khóa ổn định `60 FPS` (KHÔNG thả trôi 120Hz gây quá nhiệt / throttling).
- **Device Pixel Ratio (DPR):** Khóa tối đa `1.5`.
- **Draw Calls:** Dưới `25` trong `TANK` và dưới `30` trong `BATTLE`.
- **Texture VRAM:** Tổng dung lượng ảnh giải nén dưới `50 MB`.
- **Kỹ thuật cấm dùng:** Khúc xạ nước PBR thời gian thực (`MeshPhysicalMaterial transmission`), bóng đổ mềm đa đèn (`PCFSoftShadowMap` kích thước lớn), post-processing bloom dày.
- **Kỹ thuật bắt buộc:** Fake Caustics (cuộn UV trên cát/lũa), vertex shader uốn sóng sin cho cá, object pooling cho bọt nước và VFX hạt, `dispose()` texture khi đổi màn hình không dùng nữa.
