// @ts-check

/**
 * Giao diện HUD màn Nuôi & Tương tác (TANK) theo ART_BIBLE.md.
 * Tầng: src/ui/ — Chỉ bắn Command qua Controller, không tính Save.
 */

export function createTankHud(container, bus, commands) {
  const hud = document.createElement('div');
  hud.className = 'stage-area';
  hud.style.zIndex = '10';
  hud.style.pointerEvents = 'none'; // Không che canvas 3D

  // Thanh thông tin trên
  const topBar = document.createElement('div');
  topBar.className = 'top-bar';
  topBar.style.pointerEvents = 'auto';

  const slotBadge = document.createElement('span');
  slotBadge.className = 'slot-badge';

  const coinDisplay = document.createElement('span');
  coinDisplay.className = 'roster-meta';
  coinDisplay.style.color = 'var(--accent-amber)';
  coinDisplay.style.fontWeight = 'bold';

  topBar.append(slotBadge, coinDisplay);

  // Thẻ thông tin cá
  const fishCard = document.createElement('div');
  fishCard.className = 'glass-card';
  fishCard.style.pointerEvents = 'auto';
  fishCard.style.marginTop = 'auto'; // Đẩy xuống gần Thumb Zone

  const fishHeader = document.createElement('div');
  fishHeader.style.display = 'flex';
  fishHeader.style.justifyContent = 'space-between';
  fishHeader.style.alignItems = 'center';

  const fishName = document.createElement('h2');
  fishName.style.margin = '0';
  fishName.style.fontSize = '18px';

  const fishMeta = document.createElement('span');
  fishMeta.className = 'roster-meta';

  fishHeader.append(fishName, fishMeta);

  const statusLine = document.createElement('p');
  statusLine.className = 'status-log';
  statusLine.style.marginTop = '8px';

  fishCard.append(fishHeader, statusLine);

  // Khu vực Thumb Zone 1/3 dưới
  const thumbZone = document.createElement('div');
  thumbZone.className = 'thumb-zone';
  thumbZone.style.pointerEvents = 'auto';

  const actionRow = document.createElement('div');
  actionRow.style.display = 'grid';
  actionRow.style.gridTemplateColumns = '1fr 1fr';
  actionRow.style.gap = '8px';

  const feedBtn = document.createElement('button');
  feedBtn.className = 'btn btn-primary';
  feedBtn.textContent = 'Cho ăn (Thả mồi)';

  const tapGlassBtn = document.createElement('button');
  tapGlassBtn.className = 'btn';
  tapGlassBtn.textContent = 'Chạm kính kè mang';

  actionRow.append(feedBtn, tapGlassBtn);

  const switchFishBtn = document.createElement('button');
  switchFishBtn.className = 'btn';
  switchFishBtn.textContent = 'Đổi cá (Red ↔ Yellow)';

  const battleBtn = document.createElement('button');
  battleBtn.className = 'btn';
  battleBtn.style.background = 'linear-gradient(180deg, #e8532a 0%, #a82e10 100%)';
  battleBtn.style.borderColor = 'rgba(255, 123, 59, 0.4)';
  battleBtn.style.color = '#fff';
  battleBtn.style.fontWeight = 'bold';
  battleBtn.textContent = 'Chiến đấu vượt ải (v0.1)';

  const switchModeBtn = document.createElement('button');
  switchModeBtn.className = 'btn';
  switchModeBtn.style.fontSize = '11px';
  switchModeBtn.style.minHeight = '32px';

  thumbZone.append(actionRow, switchFishBtn, battleBtn, switchModeBtn);
  hud.append(topBar, fishCard, thumbZone);

  // Đăng ký sự kiện
  feedBtn.addEventListener('click', () => commands.feed());
  tapGlassBtn.addEventListener('click', () => commands.tapGlass());
  switchFishBtn.addEventListener('click', () => commands.switchFish());
  battleBtn.addEventListener('click', () => commands.goToBattle());
  switchModeBtn.addEventListener('click', () => commands.toggleSandbox());

  function render(save, activeFish, isSandbox) {
    slotBadge.textContent = isSandbox ? 'SANDBOX · CÁCH LY' : 'HỒ NUÔI (MAIN)';
    slotBadge.classList.toggle('is-sandbox', isSandbox);

    coinDisplay.textContent = `🪙 ${save.coins} xu`;

    if (activeFish) {
      fishName.textContent = activeFish.nickname;
      fishMeta.textContent = `Lv.${activeFish.level} · ${activeFish.stars}★ · ${activeFish.personality === 'fierce' ? 'Hung dữ' : 'Điềm tĩnh'}`;
    }

    switchModeBtn.textContent = isSandbox ? 'Quay về Save chính (Main)' : 'Vào Sandbox thử nghiệm';
  }

  function updateLog(msg) {
    statusLine.textContent = msg;
  }

  return {
    dom: hud,
    render,
    updateLog,
  };
}
