// @ts-check

/**
 * Hợp đồng kiểu dữ liệu toàn dự án (Aqua Life: Blackwater Chronicles).
 * Tầng: src/data/ — KHÔNG import bất kỳ tầng nào khác.
 */

/** @typedef {'BOOT' | 'TANK' | 'BATTLE' | 'GALLERY' | 'SANDBOX'} AppScene */
/** @typedef {'fire' | 'water' | 'volt' | 'shadow' | 'earth'} ElementType */
/** @typedef {'common' | 'rare' | 'epic' | 'legendary'} RarityTier */
/** @typedef {'attacker' | 'balanced' | 'guardian' | 'speedster'} FishRole */
/** @typedef {'aggressive' | 'calm' | 'shy' | 'fierce'} FishPersonality */
/** @typedef {'basic' | 'skill' | 'ultimate'} SkillSlot */
/** @typedef {'main' | 'sandbox'} SaveSlot */

/**
 * Chỉ số gốc dùng cho nuôi & chiến đấu.
 * @typedef {Object} FishStats
 * @property {number} hp
 * @property {number} atk
 * @property {number} def
 * @property {number} spd
 * @property {number} critRate      - Giá trị 0..1 (vd: 0.12 = 12%)
 * @property {number} critDmg       - Hệ số sát thương chí mạng (vd: 1.5)
 */

/**
 * Khai báo loài cá tĩnh (Data-Driven — thêm loài mới chỉ thêm entry ở species.js).
 * @typedef {Object} FishSpecies
 * @property {string} id            - Mã duy nhất, vd: 'red_barito'
 * @property {string} name          - Tên hiển thị
 * @property {string} scientific    - Tên khoa học, vd: 'Channa marulioides'
 * @property {ElementType} element
 * @property {RarityTier} rarity
 * @property {FishRole} role
 * @property {FishStats} baseStats
 * @property {string[]} skillIds    - Đúng 3 ID: [basic, skill, ultimate]
 * @property {string} sideAsset     - Đường dẫn ảnh mặt ngang 512x512
 * @property {string} backAsset     - Đường dẫn ảnh 3/4 sau lưng 512x512
 * @property {string} accentHex     - Màu nhấn vây/VFX (theo bảng màu 10%)
 * @property {number} swimSpeed     - Tốc độ bơi chuẩn trong bể
 * @property {number} waveAmp       - Biên độ uốn thân vertex shader
 * @property {number} scale         - Tỉ lệ cơ thể trong bể
 */

/**
 * Định nghĩa chiêu thức chung (không viết logic riêng cho từng loài).
 * @typedef {Object} SkillDef
 * @property {string} id
 * @property {string} name
 * @property {SkillSlot} slot
 * @property {ElementType} element
 * @property {number} power         - Hệ số nhân theo ATK (vd: 1.0, 1.8, 3.2)
 * @property {number} breakDamage   - Lượng sát thương bào Break Bar Boss
 * @property {number} furyDelta     - Biến thiên Nộ (+25 với basic, -100 với ultimate)
 * @property {'none' | 'burn' | 'shield' | 'slow' | 'stun' | 'heal'} effect
 * @property {number} effectValue   - Cường độ hiệu ứng (giá trị hoặc %)
 * @property {number} effectTurns   - Số lượt duy trì
 * @property {string} vfxTemplateId - Khóa trỏ tới vfxTemplates.js
 */

/**
 * Một pha của Boss (Boss 2 pha ở v0.1).
 * @typedef {Object} BossPhaseDef
 * @property {number} phase         - 1, 2, ...
 * @property {number} hpThreshold   - Mốc kích hoạt (vd: 1.0 cho pha 1, 0.5 cho pha 2)
 * @property {number} atkMultiplier
 * @property {string} lightTintHex  - Màu đèn spotlight/sương mù khi vào pha
 * @property {string[]} skillPool   - Danh sách skillId Boss dùng ở pha này
 * @property {string} telegraphNote - Dòng báo ngắn trên UI khi gồng chiêu nặng
 */

/**
 * Khai báo Boss tĩnh.
 * @typedef {Object} BossDef
 * @property {string} id
 * @property {string} name
 * @property {ElementType} element
 * @property {FishStats} baseStats
 * @property {number} maxBreak      - Tổng điểm giáp Break Bar
 * @property {string} frontAsset    - Đường dẫn ảnh Boss 1024x1024
 * @property {number} scale
 * @property {BossPhaseDef[]} phases
 * @property {number} rewardCoins
 */

/**
 * Template camera & particle cho VFX (tái sử dụng cho mọi loài).
 * @typedef {Object} VfxTemplate
 * @property {string} id
 * @property {ElementType} element
 * @property {string} colorHex
 * @property {number} particleCount
 * @property {number} hitStopMs     - Khựng hình va chạm (60..110ms)
 * @property {number} shakePower    - Biên độ rung camera
 * @property {boolean} zoomIn       - Bật zoom ngắn cho tuyệt kỹ Nộ
 */

/**
 * Cá thể người chơi đang sở hữu (lưu trong SaveState).
 * @typedef {Object} OwnedFish
 * @property {string} uid           - Mã cá thể duy nhất
 * @property {string} speciesId
 * @property {string} nickname
 * @property {number} level
 * @property {number} exp
 * @property {number} stars         - Bậc sao (tăng nhờ mảnh trùng ở v0.2)
 * @property {number} hunger        - 0..100
 * @property {number} bond          - Độ gắn kết 0..100 (nuôi càng chăm vây càng đẹp)
 * @property {FishPersonality} personality
 * @property {string|null} accessoryId
 * @property {boolean} inGallery    - Cờ trưng bày tại Exhibition Gallery (v0.2)
 */

/**
 * Một đơn vị trong trận chiến (tạo bởi battleEngine.js ở tầng domain).
 * @typedef {Object} BattleUnit
 * @property {string} id
 * @property {string} name
 * @property {boolean} isPlayer
 * @property {ElementType} element
 * @property {number} hp
 * @property {number} maxHp
 * @property {number} shield
 * @property {number} fury          - 0..100
 * @property {number} atb           - 0..100 (đủ 100 là tới lượt)
 * @property {number} breakGauge    - Giáp còn lại (với Boss)
 * @property {number} maxBreakGauge
 * @property {number} brokenTurns   - Số lượt còn bị choáng do vỡ giáp
 * @property {number} phase         - Pha hiện tại của Boss
 * @property {FishStats} stats
 * @property {string[]} skillIds
 * @property {Array<{type: string, value: number, turns: number}>} statuses
 */

/**
 * Cấu trúc dữ liệu lưu trữ (tương thích Offline-First Adapter & nâng cấp Cloud ở v0.4).
 * @typedef {Object} SaveData
 * @property {number} schemaVersion
 * @property {SaveSlot} slot        - 'main' hoặc 'sandbox' (tách cứng tuyệt đối)
 * @property {number} coins
 * @property {number} blindboxPity  - Đếm lượt mở Blindbox 45 xu chưa trúng hiếm
 * @property {Record<string, number>} shards - Mảnh nâng sao theo speciesId
 * @property {OwnedFish[]} roster   - Không hỗ trợ xóa/bán cá (ràng buộc #sellFish)
 * @property {string|null} activeTankFishUid
 * @property {string|null} activeBattleFishUid
 * @property {number} clearedStage
 * @property {string} updatedAtIso
 */

/**
 * Tập lệnh/sự kiện chính qua EventBus.
 * @typedef {Object} GameSettings
 * @property {boolean} soundEnabled
 * @property {boolean} autoBattle
 * @property {boolean} showPerfOverlay
 * @property {number} targetFps     - Mặc định 60
 * @property {number} maxDpr        - Mặc định 1.5
 */

export {};
