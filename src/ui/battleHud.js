// @ts-check

/**
 * Giao diện HUD Đấu trường 390x844 (không che Boss & cá nhà).
 * Tầng: src/ui/ — Chỉ render từ snapshot & bắn callback command.
 */

function ensureBattleStyles() {
  if (document.getElementById('battle-hud-styles')) return;
  const style = document.createElement('style');
  style.id = 'battle-hud-styles';
  style.textContent = `
    .bh-root {
      position: absolute;
      inset: 0;
      z-index: 12;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      padding: 12px 12px max(12px, env(safe-area-inset-bottom));
      pointer-events: none;
      font-family: system-ui, -apple-system, sans-serif;
    }
    .bh-top {
      pointer-events: auto;
      display: flex;
      flex-direction: column;
      gap: 6px;
    }
    .bh-top-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
    }
    .bh-boss-card {
      background: rgba(16, 22, 16, 0.78);
      backdrop-filter: blur(8px);
      border: 1px solid rgba(242, 185, 56, 0.25);
      border-radius: 12px;
      padding: 8px 10px;
    }
    .bh-boss-card.is-p2 {
      border-color: rgba(232, 83, 42, 0.7);
      background: rgba(42, 17, 13, 0.82);
    }
    .bh-boss-head {
      display: flex;
      justify-content: space-between;
      align-items: center;
      font-size: 13px;
      font-weight: 700;
      color: #f4efe3;
      margin-bottom: 4px;
    }
    .bh-phase-pill {
      font-size: 10px;
      font-weight: 700;
      padding: 2px 6px;
      border-radius: 999px;
      background: rgba(63, 184, 175, 0.2);
      color: #7ee2db;
      letter-spacing: 0.4px;
    }
    .bh-phase-pill.is-p2 {
      background: rgba(232, 83, 42, 0.3);
      color: #ff9f7c;
    }
    .bh-bar {
      width: 100%;
      height: 8px;
      border-radius: 999px;
      background: rgba(255, 255, 255, 0.12);
      overflow: hidden;
    }
    .bh-bar.is-sm {
      height: 5px;
      margin-top: 4px;
    }
    .bh-fill {
      height: 100%;
      transition: width 0.2s ease-out;
    }
    .bh-fill-boss { background: linear-gradient(90deg, #b83222, #f26c3b); }
    .bh-fill-break { background: linear-gradient(90deg, #c9a441, #ffe08a); }
    .bh-fill-hp { background: linear-gradient(90deg, #2f9e66, #65d68f); }
    .bh-fill-fury { background: linear-gradient(90deg, #cf6c1d, #ffd166); }
    .bh-fill-atb { background: linear-gradient(90deg, #2c8f88, #78e4dc); }
    .bh-meta-row {
      display: flex;
      justify-content: space-between;
      font-size: 10px;
      color: #c8cbbd;
      margin-top: 4px;
    }
    .bh-telegraph {
      font-size: 11px;
      font-weight: 600;
      color: #ffd98a;
      background: rgba(20, 26, 20, 0.72);
      border-radius: 8px;
      padding: 4px 8px;
      align-self: flex-start;
    }
    .bh-telegraph.is-danger {
      color: #ff9d80;
      background: rgba(92, 32, 21, 0.85);
      border: 1px solid rgba(255, 130, 90, 0.55);
    }
    .bh-mini-btn {
      pointer-events: auto;
      background: rgba(18, 25, 18, 0.8);
      border: 1px solid rgba(255, 255, 255, 0.2);
      color: #ece6d8;
      font-size: 11px;
      font-weight: 700;
      padding: 6px 10px;
      border-radius: 999px;
      cursor: pointer;
    }
    .bh-mini-btn.is-on {
      background: linear-gradient(180deg, #f2b938, #c78618);
      color: #1c1910;
      border-color: #ffe28d;
    }
    .bh-float-layer {
      position: absolute;
      inset: 0;
      pointer-events: none;
      overflow: hidden;
    }
    .bh-float-text {
      position: absolute;
      left: 50%;
      font-weight: 800;
      font-size: 22px;
      text-shadow: 0 2px 6px rgba(0,0,0,0.85);
      transform: translate(-50%, 0);
      animation: bhFloatUp 0.9s ease-out forwards;
      white-space: nowrap;
    }
    @keyframes bhFloatUp {
      0% { opacity: 0; transform: translate(-50%, 10px) scale(0.85); }
      18% { opacity: 1; transform: translate(-50%, -4px) scale(1.1); }
      100% { opacity: 0; transform: translate(-50%, -48px) scale(0.95); }
    }
    .bh-bottom {
      pointer-events: auto;
      display: flex;
      flex-direction: column;
      gap: 7px;
    }
    .bh-player-card {
      background: rgba(16, 22, 16, 0.82);
      backdrop-filter: blur(8px);
      border: 1px solid rgba(255, 255, 255, 0.14);
      border-radius: 12px;
      padding: 8px 10px;
    }
    .bh-log {
      font-size: 11px;
      color: #dfd9c7;
      margin: 5px 0 0;
      min-height: 15px;
      line-height: 1.3;
    }
    .bh-sp-dots {
      letter-spacing: 2px;
      color: #f2b938;
      font-size: 12px;
    }
    .bh-skills {
      display: grid;
      grid-template-columns: 1fr 1fr 1fr;
      gap: 6px;
    }
    .bh-skill-btn {
      min-height: 54px;
      border-radius: 11px;
      border: 1px solid rgba(255, 255, 255, 0.18);
      background: rgba(24, 34, 24, 0.92);
      color: #f3eee2;
      padding: 6px;
      font-size: 11px;
      display: flex;
      flex-direction: column;
      justify-content: center;
      align-items: center;
      gap: 2px;
      cursor: pointer;
    }
    .bh-skill-btn strong { font-size: 11px; text-align: center; line-height: 1.15; }
    .bh-skill-btn span { font-size: 9px; color: #c7cbba; }
    .bh-skill-btn.is-skill {
      border-color: rgba(242, 185, 56, 0.55);
      background: rgba(54, 42, 18, 0.92);
    }
    .bh-skill-btn.is-ult {
      border-color: rgba(232, 83, 42, 0.85);
      background: linear-gradient(180deg, #b63d1e, #6e1e0e);
    }
    .bh-skill-btn:disabled {
      opacity: 0.42;
      cursor: default;
    }
    .bh-timing {
      background: rgba(14, 18, 14, 0.92);
      border: 1px solid #f2b938;
      border-radius: 12px;
      padding: 10px;
      text-align: center;
      cursor: pointer;
    }
    .bh-timing-title {
      font-size: 11px;
      font-weight: 700;
      color: #ffe18d;
      margin-bottom: 6px;
    }
    .bh-timing-track {
      position: relative;
      height: 14px;
      border-radius: 999px;
      background: rgba(255, 255, 255, 0.14);
      overflow: hidden;
    }
    .bh-timing-good {
      position: absolute;
      left: 60%;
      width: 26%;
      top: 0;
      bottom: 0;
      background: rgba(242, 185, 56, 0.45);
    }
    .bh-timing-perfect {
      position: absolute;
      left: 69%;
      width: 9%;
      top: 0;
      bottom: 0;
      background: rgba(111, 255, 165, 0.85);
    }
    .bh-timing-cursor {
      position: absolute;
      top: -2px;
      bottom: -2px;
      width: 6px;
      margin-left: -3px;
      background: #ffffff;
      border-radius: 3px;
      box-shadow: 0 0 8px #ffffff;
    }
    .bh-swap-row {
      display: flex;
      gap: 6px;
    }
    .bh-swap-btn {
      flex: 1;
      min-height: 36px;
      border-radius: 10px;
      border: 1px solid rgba(255, 255, 255, 0.18);
      background: rgba(20, 27, 20, 0.88);
      color: #dfd8c8;
      font-size: 11px;
      font-weight: 600;
      cursor: pointer;
    }
    .bh-swap-btn.is-active {
      border-color: #f2b938;
      color: #ffe28c;
    }
    .bh-swap-btn:disabled { opacity: 0.42; }
    .bh-modal {
      position: absolute;
      inset: 0;
      background: rgba(8, 12, 8, 0.72);
      backdrop-filter: blur(5px);
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 20px;
      pointer-events: auto;
      z-index: 20;
    }
    .bh-modal-box {
      width: 100%;
      max-width: 300px;
      background: #172017;
      border: 1px solid rgba(242, 185, 56, 0.55);
      border-radius: 16px;
      padding: 18px;
      text-align: center;
      color: #f4efe2;
    }
    .bh-modal-box h3 {
      margin: 0 0 6px;
      font-size: 20px;
    }
    .bh-modal-box p {
      margin: 0 0 14px;
      font-size: 13px;
      color: #cfd2c3;
    }
    .bh-modal-actions {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 8px;
    }
  `;
  document.head.appendChild(style);
}

/**
 * @param {HTMLElement} shell
 * @param {{
 *   onSkill: (slot: 'basic' | 'skill' | 'ultimate') => void,
 *   onSwap: (idx: number) => void,
 *   onToggleAuto: () => void,
 *   onExit: () => void,
 *   onRetry: () => void,
 *   onTimingTap: () => void,
 * }} handlers
 */
export function createBattleHud(shell, handlers) {
  ensureBattleStyles();

  const root = document.createElement('div');
  root.className = 'bh-root';

  // Floating numbers layer
  const floatLayer = document.createElement('div');
  floatLayer.className = 'bh-float-layer';

  // Top section (Boss status + controls)
  const top = document.createElement('div');
  top.className = 'bh-top';

  const topRow = document.createElement('div');
  topRow.className = 'bh-top-row';

  const exitBtn = document.createElement('button');
  exitBtn.className = 'bh-mini-btn';
  exitBtn.textContent = '← Bể cá';
  exitBtn.addEventListener('click', handlers.onExit);

  const autoBtn = document.createElement('button');
  autoBtn.className = 'bh-mini-btn';
  autoBtn.textContent = 'AUTO: TẮT';
  autoBtn.addEventListener('click', handlers.onToggleAuto);

  topRow.append(exitBtn, autoBtn);

  const bossCard = document.createElement('div');
  bossCard.className = 'bh-boss-card';

  const bossHead = document.createElement('div');
  bossHead.className = 'bh-boss-head';
  const bossTitle = document.createElement('span');
  const phasePill = document.createElement('span');
  phasePill.className = 'bh-phase-pill';
  bossHead.append(bossTitle, phasePill);

  const bossHpBar = document.createElement('div');
  bossHpBar.className = 'bh-bar';
  const bossHpFill = document.createElement('div');
  bossHpFill.className = 'bh-fill bh-fill-boss';
  bossHpBar.appendChild(bossHpFill);

  const bossBreakBar = document.createElement('div');
  bossBreakBar.className = 'bh-bar is-sm';
  const bossBreakFill = document.createElement('div');
  bossBreakFill.className = 'bh-fill bh-fill-break';
  bossBreakBar.appendChild(bossBreakFill);

  const bossMeta = document.createElement('div');
  bossMeta.className = 'bh-meta-row';
  const bossHpText = document.createElement('span');
  const bossStatusText = document.createElement('span');
  bossMeta.append(bossHpText, bossStatusText);

  bossCard.append(bossHead, bossHpBar, bossBreakBar, bossMeta);

  const telegraph = document.createElement('div');
  telegraph.className = 'bh-telegraph';

  top.append(topRow, bossCard, telegraph);

  // Bottom section (Timing Bar, Player Card, Skills, Swap)
  const bottom = document.createElement('div');
  bottom.className = 'bh-bottom';

  const timingBox = document.createElement('div');
  timingBox.className = 'bh-timing';
  timingBox.style.display = 'none';
  timingBox.innerHTML = `
    <div class="bh-timing-title">CHẠM ĐÚNG VÙNG XANH LÁ (1.25× ST)</div>
    <div class="bh-timing-track">
      <div class="bh-timing-good"></div>
      <div class="bh-timing-perfect"></div>
      <div class="bh-timing-cursor" style="left:0%"></div>
    </div>
  `;
  const timingCursor = /** @type {HTMLElement} */ (timingBox.querySelector('.bh-timing-cursor'));
  timingBox.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    handlers.onTimingTap();
  });

  const playerCard = document.createElement('div');
  playerCard.className = 'bh-player-card';

  const playerHead = document.createElement('div');
  playerHead.className = 'bh-boss-head';
  const playerTitle = document.createElement('span');
  const spText = document.createElement('span');
  spText.className = 'bh-sp-dots';
  playerHead.append(playerTitle, spText);

  const playerHpBar = document.createElement('div');
  playerHpBar.className = 'bh-bar';
  const playerHpFill = document.createElement('div');
  playerHpFill.className = 'bh-fill bh-fill-hp';
  playerHpBar.appendChild(playerHpFill);

  const playerFuryBar = document.createElement('div');
  playerFuryBar.className = 'bh-bar is-sm';
  const playerFuryFill = document.createElement('div');
  playerFuryFill.className = 'bh-fill bh-fill-fury';
  playerFuryBar.appendChild(playerFuryFill);

  const playerAtbBar = document.createElement('div');
  playerAtbBar.className = 'bh-bar is-sm';
  const playerAtbFill = document.createElement('div');
  playerAtbFill.className = 'bh-fill bh-fill-atb';
  playerAtbBar.appendChild(playerAtbFill);

  const playerMeta = document.createElement('div');
  playerMeta.className = 'bh-meta-row';
  const playerHpText = document.createElement('span');
  const playerFuryText = document.createElement('span');
  playerMeta.append(playerHpText, playerFuryText);

  const logLine = document.createElement('p');
  logLine.className = 'bh-log';

  playerCard.append(playerHead, playerHpBar, playerFuryBar, playerAtbBar, playerMeta, logLine);

  const skillRow = document.createElement('div');
  skillRow.className = 'bh-skills';

  const btnBasic = document.createElement('button');
  btnBasic.className = 'bh-skill-btn';
  const btnSkill = document.createElement('button');
  btnSkill.className = 'bh-skill-btn is-skill';
  const btnUlt = document.createElement('button');
  btnUlt.className = 'bh-skill-btn is-ult';

  btnBasic.addEventListener('click', () => handlers.onSkill('basic'));
  btnSkill.addEventListener('click', () => handlers.onSkill('skill'));
  btnUlt.addEventListener('click', () => handlers.onSkill('ultimate'));

  skillRow.append(btnBasic, btnSkill, btnUlt);

  const swapRow = document.createElement('div');
  swapRow.className = 'bh-swap-row';

  bottom.append(timingBox, playerCard, skillRow, swapRow);

  // Modal thắng/thua
  const modal = document.createElement('div');
  modal.className = 'bh-modal';
  modal.style.display = 'none';
  const modalBox = document.createElement('div');
  modalBox.className = 'bh-modal-box';
  const modalTitle = document.createElement('h3');
  const modalDesc = document.createElement('p');
  const modalActions = document.createElement('div');
  modalActions.className = 'bh-modal-actions';
  const retryBtn = document.createElement('button');
  retryBtn.className = 'btn';
  retryBtn.textContent = 'Đấu lại';
  retryBtn.addEventListener('click', handlers.onRetry);
  const backBtn = document.createElement('button');
  backBtn.className = 'btn btn-primary';
  backBtn.textContent = 'Về bể nuôi';
  backBtn.addEventListener('click', handlers.onExit);
  modalActions.append(retryBtn, backBtn);
  modalBox.append(modalTitle, modalDesc, modalActions);
  modal.appendChild(modalBox);

  root.append(floatLayer, top, bottom, modal);
  shell.appendChild(root);

  /**
   * Hiện số sát thương nổi lên.
   * @param {string} text
   * @param {'boss' | 'player' | 'banner'} zone
   * @param {string} [color='#ffe28c']
   */
  function spawnFloatText(text, zone, color = '#ffe28c') {
    const el = document.createElement('div');
    el.className = 'bh-float-text';
    el.textContent = text;
    el.style.color = color;
    el.style.top = zone === 'boss' ? '26%' : zone === 'player' ? '52%' : '38%';
    if (zone === 'banner') el.style.fontSize = '18px';
    floatLayer.appendChild(el);
    setTimeout(() => el.remove(), 920);
  }

  /**
   * @param {boolean} show
   * @param {number} progress01
   */
  function setTimingBar(show, progress01) {
    timingBox.style.display = show ? 'block' : 'none';
    if (show) {
      const pct = Math.max(0, Math.min(100, progress01 * 100));
      timingCursor.style.left = `${pct}%`;
    }
  }

  /**
   * @param {ReturnType<import('../domain/battleEngine.js').createBattleEngine>['getSnapshot'] extends () => infer T ? T : any} snap
   * @param {boolean} inputLocked
   * @param {boolean} isSandbox
   */
  function render(snap, inputLocked, isSandbox) {
    const isP2 = snap.boss.phase >= 2;
    bossCard.classList.toggle('is-p2', isP2);
    bossTitle.textContent = snap.boss.name;
    phasePill.textContent = isP2 ? 'PHA 2 · CUỒNG NỘ' : 'PHA 1';
    phasePill.classList.toggle('is-p2', isP2);

    bossHpFill.style.width = `${(snap.boss.hp / Math.max(1, snap.boss.maxHp)) * 100}%`;
    bossBreakFill.style.width = `${(snap.boss.breakGauge / Math.max(1, snap.boss.maxBreak)) * 100}%`;
    bossHpText.textContent = `HP ${snap.boss.hp}/${snap.boss.maxHp}`;

    const bossFlags = [];
    if (snap.boss.broken) bossFlags.push('VỠ GIÁP');
    else bossFlags.push(`Giáp ${snap.boss.breakGauge}/${snap.boss.maxBreak}`);
    if (snap.boss.burnTurns > 0) bossFlags.push(`Bỏng ${snap.boss.burnTurns}L`);
    if (snap.boss.stunTurns > 0) bossFlags.push('Choáng');
    bossStatusText.textContent = bossFlags.join(' · ');

    telegraph.textContent = snap.telegraphText;
    telegraph.classList.toggle(
      'is-danger',
      snap.telegraphText.includes('CẢNH BÁO') || snap.boss.broken
    );

    autoBtn.textContent = snap.auto ? 'AUTO: BẬT' : 'AUTO: TẮT';
    autoBtn.classList.toggle('is-on', snap.auto);

    const m = snap.activeMember;
    playerTitle.textContent = `${m.nickname} · Lv.${m.level}`;
    spText.textContent = `${'●'.repeat(snap.sp)}${'○'.repeat(snap.maxSp - snap.sp)} SP`;
    playerHpFill.style.width = `${(m.hp / Math.max(1, m.maxHp)) * 100}%`;
    playerFuryFill.style.width = `${Math.min(100, m.fury)}%`;
    playerAtbFill.style.width = `${Math.min(100, m.atb)}%`;

    const shieldNote = m.shield > 0 ? ` (+Khiên ${m.shield})` : '';
    const slowNote = m.slowTurns > 0 ? ` · Chậm ${m.slowTurns}L` : '';
    playerHpText.textContent = `HP ${m.hp}/${m.maxHp}${shieldNote}`;
    playerFuryText.textContent = `Nộ ${m.fury}% · ATB ${Math.round(m.atb)}%${slowNote}`;
    logLine.textContent = snap.lastLog;

    const canAct = snap.state === 'PLAYER_TURN' && !inputLocked;
    const basic = snap.activeSkills.find((s) => s.slot === 'basic');
    const skill = snap.activeSkills.find((s) => s.slot === 'skill');
    const ult = snap.activeSkills.find((s) => s.slot === 'ultimate');

    btnBasic.innerHTML = basic ? `<strong>${basic.name}</strong><span>+1 SP · +25 Nộ</span>` : '<strong>Đánh</strong>';
    btnBasic.disabled = !canAct;

    btnSkill.innerHTML = skill ? `<strong>${skill.name}</strong><span>1 SP · Giáp -${skill.breakDamage}</span>` : '<strong>Kỹ năng</strong>';
    btnSkill.disabled = !canAct || snap.sp < 1;

    btnUlt.innerHTML = ult ? `<strong>${ult.name}</strong><span>${m.fury >= 100 ? 'SẴN SÀNG!' : `${m.fury}/100 Nộ`}</span>` : '<strong>Tuyệt kỹ</strong>';
    btnUlt.disabled = !canAct || m.fury < 100;

    // Nút đổi cá
    swapRow.replaceChildren();
    for (const s of snap.squadSummary) {
      const b = document.createElement('button');
      b.className = 'bh-swap-btn';
      b.classList.toggle('is-active', s.isActive);
      b.textContent = `${s.nickname} (${s.hp}/${s.maxHp})`;
      b.disabled = !canAct || s.isActive || s.hp <= 0 || snap.swappedThisTurn;
      b.addEventListener('click', () => handlers.onSwap(s.index));
      swapRow.appendChild(b);
    }

    // Modal kết quả
    if (snap.state === 'WIN') {
      modal.style.display = 'flex';
      modalTitle.textContent = 'CHIẾN THẮNG!';
      modalTitle.style.color = '#ffe18d';
      modalDesc.textContent = isSandbox
        ? `Hạ gục ${snap.boss.name} trong ${snap.turnCount} lượt! (+${snap.rewardCoins} xu vào SANDBOX)`
        : `Hạ gục ${snap.boss.name} trong ${snap.turnCount} lượt! (+${snap.rewardCoins} xu vào Save chính)`;
    } else if (snap.state === 'LOSE') {
      modal.style.display = 'flex';
      modalTitle.textContent = 'THẤT BẠI';
      modalTitle.style.color = '#ff8e70';
      modalDesc.textContent = 'Hãy thử dùng Yellow Sentarum bật Vảy Vàng Hộ Thể hoặc phá giáp Boss đúng lúc!';
    } else {
      modal.style.display = 'none';
    }
  }

  function destroy() {
    root.remove();
  }

  return {
    render,
    setTimingBar,
    spawnFloatText,
    destroy,
  };
}
