(function(){
  const settingsOverlay = document.getElementById('settings-overlay');
  const achievementsOverlay = document.getElementById('achievements-overlay');
  const settingsBtn = document.getElementById('settings-btn');
  const achievementsBtn = document.getElementById('achievements-btn');
  const settingsClose = document.getElementById('settings-close');
  const achievementsClose = document.getElementById('achievements-close');
  const menuMain = document.getElementById('menu-main');
  const exitBtn = document.getElementById('exit-btn');
  const langBtn = document.getElementById('lang-btn');
  const langPanel = document.getElementById('lang-panel');
  const langCurrent = document.getElementById('lang-current');

  function openOverlay(overlay) {
    menuMain.classList.add('hidden-away');
    overlay.classList.add('open');
  }
  function closeOverlay(overlay) {
    overlay.classList.remove('open');
    menuMain.classList.remove('hidden-away');
  }

  settingsBtn.addEventListener('click', () => openOverlay(settingsOverlay));
  achievementsBtn.addEventListener('click', () => { if (window.renderAchievementsPanel) window.renderAchievementsPanel(); openOverlay(achievementsOverlay); });
  settingsClose.addEventListener('click', () => closeOverlay(settingsOverlay));
  achievementsClose.addEventListener('click', () => closeOverlay(achievementsOverlay));
  settingsOverlay.addEventListener('click', (e) => { if (e.target === settingsOverlay) closeOverlay(settingsOverlay); });
  achievementsOverlay.addEventListener('click', (e) => { if (e.target === achievementsOverlay) closeOverlay(achievementsOverlay); });

  // повзунки гучності: музика окремо, звук окремо (спільні з внутрішньоігровими налаштуваннями)
  function wireVolumeControl(sliderId, muteBtnId, storageKey, applyFn) {
    const slider = document.getElementById(sliderId);
    const valueEl = document.getElementById(sliderId.replace('-slider', '-value')) || null;
    const muteBtn = document.getElementById(muteBtnId);
    if (!slider || !muteBtn) return;
    let savedVal = 50, savedMuted = false;
    try {
      const rawVal = localStorage.getItem(storageKey);
      if (rawVal !== null) savedVal = parseInt(rawVal, 10);
      savedMuted = localStorage.getItem(storageKey + '_muted') === '1';
    } catch (e) {}
    if (isNaN(savedVal)) savedVal = 50;
    slider.value = savedVal;
    slider.disabled = savedMuted;
    if (valueEl) valueEl.textContent = savedVal + '%';
    muteBtn.classList.toggle('muted', savedMuted);
    applyFn(savedMuted ? 0 : savedVal / 100, savedMuted);
    slider.addEventListener('input', () => {
      const val = parseInt(slider.value, 10);
      if (valueEl) valueEl.textContent = val + '%';
      try { localStorage.setItem(storageKey, String(val)); } catch (e) {}
      applyFn(muteBtn.classList.contains('muted') ? 0 : val / 100, muteBtn.classList.contains('muted'));
      if (typeof refreshLoopVolumes === "function") refreshLoopVolumes();
    });
    muteBtn.addEventListener('click', () => {
      const nowMuted = !muteBtn.classList.contains('muted');
      muteBtn.classList.toggle('muted', nowMuted);
      slider.disabled = nowMuted;
      try { localStorage.setItem(storageKey + '_muted', nowMuted ? '1' : '0'); } catch (e) {}
      applyFn(nowMuted ? 0 : parseInt(slider.value, 10) / 100, nowMuted);
      if (typeof refreshLoopVolumes === "function") refreshLoopVolumes();
    });
  }
  wireVolumeControl('music-volume-slider', 'music-mute-btn', 'td_music_vol', (v, muted) => {
    window.gameMusicVolume = v;
    window.gameMusicMuted = muted;
  });
  wireVolumeControl('sfx-volume-slider', 'sfx-mute-btn', 'td_sfx_vol', (v, muted) => {
    window.gameSfxVolume = v;
    window.gameSfxMuted = muted;
  });

  exitBtn.addEventListener('click', () => {
    if (typeof sfx === "function") sfx('sfx_exit', 1);
    if (window.close) window.close();
    exitBtn.querySelector('.picon').textContent = '👋';
  });

  // піксельний "натиснуто" ефект + звук кліку для всіх кнопок меню
  document.querySelectorAll('.pixel-btn:not(#exit-btn), .lang-option, #lang-btn').forEach(btn => {
    btn.addEventListener('pointerdown', () => btn.classList.add('pressed'));
    btn.addEventListener('pointerup', () => btn.classList.remove('pressed'));
    btn.addEventListener('pointerleave', () => btn.classList.remove('pressed'));
    btn.addEventListener('click', () => { if (typeof sfx === "function") sfx('sfx_menu_click', 0.8); });
  });

  // перемикач мови
  langBtn.addEventListener('click', () => langPanel.classList.toggle('open'));
  document.addEventListener('click', (e) => {
    if (!langBtn.contains(e.target) && !langPanel.contains(e.target)) {
      langPanel.classList.remove('open');
    }
  });
  document.querySelectorAll('.lang-option').forEach(opt => {
    opt.addEventListener('click', () => {
      if (opt.hasAttribute('disabled')) return;
      document.querySelectorAll('.lang-option').forEach(o => o.classList.remove('active'));
      opt.classList.add('active');
      langCurrent.textContent = opt.dataset.lang;
      langPanel.classList.remove('open');
      applyMenuLang(opt.dataset.lang);
    });
  });

  const MENU_I18N = {
    УКР: {
      start: "Почати гру", achievements: "Досягнення", settings: "Налаштування", exit: "Вийти з гри",
      lang: "Мова", noAch: "Поки що досягнень немає", sound: "Звук", volume: "Гучність",
      graphics: "Графіка", controls: "Керування", soon: "незабаром",
    },
    ENG: {
      start: "Start Game", achievements: "Achievements", settings: "Settings", exit: "Exit Game",
      lang: "Language", noAch: "No achievements yet", sound: "Sound", volume: "Volume",
      graphics: "Graphics", controls: "Controls", soon: "soon",
    },
  };
  function applyMenuLang(lang) {
    const dict = MENU_I18N[lang] || MENU_I18N['УКР'];
    document.getElementById('start-btn').querySelector('.mtext').textContent = dict.start;
    document.getElementById('achievements-btn').querySelector('.mtext').textContent = dict.achievements;
    document.getElementById('settings-btn').querySelector('.mtext').textContent = dict.settings;
    document.getElementById('exit-btn').querySelector('.mtext').textContent = dict.exit;
    document.querySelectorAll('.mtext[data-key]').forEach(el => {
      const key = el.dataset.key;
      if (dict[key]) el.textContent = dict[key];
    });
    const langLabel = document.getElementById('lang-btn').querySelector('.mtext');
    if (langLabel) langLabel.textContent = dict.lang;
  }
})();
