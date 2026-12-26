/* ===================== КЕРУВАННЯ МИШКОЮ: ДРАГ + ЗУМ ===================== */
function setupMouseControls() {
  const viewport = document.getElementById("viewport");
  let dragging = false;
  let startX = 0, startY = 0, startViewX = 0, startViewY = 0;

  viewport.addEventListener("mousedown", (e) => {
    if (cameraFrozen) return;
    dragging = true;
    dragMoved = false;
    startX = e.clientX; startY = e.clientY;
    startViewX = view.x; startViewY = view.y;
    viewport.classList.add("dragging");
  });

  window.addEventListener("mousemove", (e) => {
    if (!dragging) return;
    const dx = e.clientX - startX;
    const dy = e.clientY - startY;
    if (Math.abs(dx) > 5 || Math.abs(dy) > 5) dragMoved = true;
    view.x = startViewX + dx;
    view.y = startViewY + dy;
    clampView();
    updateTransform();
  });

  window.addEventListener("mouseup", () => {
    dragging = false;
    viewport.classList.remove("dragging");
  });

  viewport.addEventListener("wheel", (e) => {
    if (cameraFrozen) return;
    e.preventDefault();
    let newScale = view.scale - e.deltaY * 0.0012;
    newScale = Math.max(0.1, Math.min(2, newScale));
    view.scale = newScale;
    clampView();
    updateTransform();
  }, { passive: false });
}

/* ===================== TOUCH-КЕРУВАННЯ (ТЕЛЕФОН): СВАЙП + PINCH-ZOOM ===================== */
function setupTouchControls() {
  const viewport = document.getElementById("viewport");
  let mode = null; // "pan" | "pinch"
  let startViewX = 0, startViewY = 0;
  let startTouchX = 0, startTouchY = 0;
  let startDist = 0, startScale = 1;
  let touchMoved = false;

  function touchDist(touches) {
    const dx = touches[0].clientX - touches[1].clientX;
    const dy = touches[0].clientY - touches[1].clientY;
    return Math.sqrt(dx * dx + dy * dy);
  }
  function touchMid(touches) {
    return {
      x: (touches[0].clientX + touches[1].clientX) / 2,
      y: (touches[0].clientY + touches[1].clientY) / 2,
    };
  }

  viewport.addEventListener("touchstart", (e) => {
    if (cameraFrozen) return;
    touchMoved = false;
    if (e.touches.length === 1) {
      mode = "pan";
      startTouchX = e.touches[0].clientX;
      startTouchY = e.touches[0].clientY;
      startViewX = view.x; startViewY = view.y;
    } else if (e.touches.length === 2) {
      mode = "pinch";
      startDist = touchDist(e.touches);
      startScale = view.scale;
    }
  }, { passive: true });

  viewport.addEventListener("touchmove", (e) => {
    if (cameraFrozen) return;
    if (mode === "pan" && e.touches.length === 1) {
      const dx = e.touches[0].clientX - startTouchX;
      const dy = e.touches[0].clientY - startTouchY;
      if (Math.abs(dx) > 8 || Math.abs(dy) > 8) touchMoved = true;
      if (touchMoved) e.preventDefault();
      view.x = startViewX + dx;
      view.y = startViewY + dy;
      clampView();
      updateTransform();
    } else if (mode === "pinch" && e.touches.length === 2) {
      e.preventDefault();
      touchMoved = true;
      const newDist = touchDist(e.touches);
      const ratio = newDist / startDist;
      view.scale = Math.max(0.1, Math.min(2, startScale * ratio));
      clampView();
      updateTransform();
    }
  }, { passive: false });

  viewport.addEventListener("touchend", (e) => {
    if (e.touches.length === 0) {
      mode = null;
      // якщо це був тап (без помітного руху), пропускаємо подальшу обробку -
      // клік на .cell-hitarea вже спрацював природно через синтетичний click від браузера
      dragMoved = touchMoved;
    } else if (e.touches.length === 1) {
      // повернулись з pinch до одного пальця - почати pan з нової позиції
      mode = "pan";
      startTouchX = e.touches[0].clientX;
      startTouchY = e.touches[0].clientY;
      startViewX = view.x; startViewY = view.y;
    }
  }, { passive: true });

  // Перехоплюємо тап РАНІШЕ за обробники тайлів, коли активний режим прапорців
  viewport.addEventListener("click", (e) => {
    if (debugGridOn && flagMode) {
      e.preventDefault();
      e.stopPropagation();
      handleFlagTap(e.clientX, e.clientY);
    }
  }, true);
}

/* ===================== ДЕНЬ / НІЧ ===================== */
let _wasNight = null;
// цикл 20 хв: 13 день, 1 вечір, 5 ніч, 1 ранок
function nightState(now) {
  const m = (now / 60000) % 20;
  if (m < 13) return { dark: 0, warm: 0 };
  if (m < 14) return { dark: m - 13, warm: Math.sin((m - 13) * Math.PI) };
  if (m < 19) return { dark: 1, warm: 0 };
  return { dark: 20 - m, warm: Math.sin((m - 19) * Math.PI) };
}
let _nightAt = 0, _nightEl = null, _lightsEl = null, _lightsSig = "";
function updateDayNight(now) {
  const view_ = document.getElementById("viewport"), wrap = document.getElementById("gridwrap");
  if (!view_ || !wrap) return;
  if (!_nightEl) {
    _nightEl = document.createElement("div"); _nightEl.id = "night-shade";
    _lightsEl = document.createElement("div"); _lightsEl.id = "night-lights";
    view_.append(_nightEl, _lightsEl);
  }
  // світло рухається разом з картою
  if (_lightsEl.style.transform !== wrap.style.transform) _lightsEl.style.transform = wrap.style.transform;
  if (now - _nightAt < 500) return;
  _nightAt = now;
  const st = nightState(Date.now());
  _nightEl.style.background = st.warm > st.dark * 0.8 ? `rgba(200,90,30,${(st.warm * 0.25).toFixed(2)})` : `rgba(8,14,90,${(st.dark * 0.6).toFixed(2)})`;
  _lightsEl.style.opacity = st.dark.toFixed(2);
  _lightsEl.style.display = st.dark > 0 ? "" : "none";
  if (st.dark <= 0) return;
  _lightsEl.style.width = wrap.style.width; _lightsEl.style.height = wrap.style.height;
  _lightsEl.style.marginLeft = getComputedStyle(wrap).marginLeft; _lightsEl.style.marginTop = getComputedStyle(wrap).marginTop;
  const totalW = parseFloat(wrap.style.width) || wrap.offsetWidth;
  let html = "";
  state.grid.forEach((row, y) => row.forEach((cell, x) => {
    const b = cell.building, def = b && BUILDINGS[b.buildingId];
    if (!def || b.constructing || !(def.production || def.capacityBonus)) return;
    const size = def.size || { w: 1, h: 1 }, cx = x + (size.w - 1) / 2, cy = y + (size.h - 1) / 2;
    const r = TILE_W * size.w * 0.55;
    html += `<i style="left:${totalW / 2 + (cx - cy) * TILE_W / 2 - r}px;top:${(cx + cy) * TILE_H / 2 - r}px;width:${2 * r}px;height:${2 * r}px"></i>`;
  }));
  if (html !== _lightsSig) { _lightsSig = html; _lightsEl.innerHTML = html; }
}

/* ===================== GAME LOOP ===================== */
let _lastAchCheck = 0;
let _lastProximityCheck = 0;
let _lastBeeAmbient = 0;
function checkAmbientProximity(now) {
  const vp = document.getElementById("viewport");
  if (!vp) return;
  const vpRect = vp.getBoundingClientRect();
  function overlaps(r) {
    return r.right > vpRect.left && r.left < vpRect.right && r.bottom > vpRect.top && r.top < vpRect.bottom;
  }
  // річка на екрані?
  let riverVisible = false;
  document.querySelectorAll('.decor-piece').forEach(el => {
    if (riverVisible) return;
    if ((el.dataset.spriteKey || "").indexOf("river") !== -1 && overlaps(el.getBoundingClientRect())) riverVisible = true;
  });
  setRiverAmbient(riverVisible);

  // тварини близько й камера наближена (зум) - періодичний звук
  if (view.scale >= 1.5) {
    let chickenClose = false, pigClose = false;
    document.querySelectorAll('.chicken-anim').forEach(el => {
      if (chickenClose && pigClose) return;
      if (!overlaps(el.getBoundingClientRect())) return;
      if (el.dataset.animalType === "chicken") chickenClose = true;
      if (el.dataset.animalType === "pig") pigClose = true;
    });
    if (chickenClose) sfx('sfx_chicken', 0.45);
    if (pigClose) sfx('sfx_pig', 0.45);
  }

  // бджоли: коли камера наближена до пасіки - зрідка (5% на перевірку) сам лунає дзижчання
  if (view.scale >= 1.5 && now - _lastBeeAmbient > 8000 && Math.random() < 0.05) {
    let beeVisible = false;
    for (let by = 0; by < GRID_SIZE && !beeVisible; by++) {
      for (let bx = 0; bx < GRID_SIZE; bx++) {
        const bc = state.grid[by][bx];
        if (bc.building && bc.building.isOrigin && bc.building.buildingId === "apiary" && !bc.building.constructing) {
          const be = cellElCache[by] && cellElCache[by][bx] && cellElCache[by][bx].cellEl;
          if (be && overlaps(be.getBoundingClientRect())) { beeVisible = true; break; }
        }
      }
    }
    if (beeVisible) { _lastBeeAmbient = now; playBee(0.5, 8000); }
  }
}

let _lastBuildCheck = 0;
function checkBuildingCompletion(now) {
  if (!state.grid) return;
  let anyDone = false;
  for (let y = 0; y < state.grid.length; y++) {
    for (let x = 0; x < state.grid[y].length; x++) {
      const c = state.grid[y][x];
      if (c.building && c.building.isOrigin && c.building.constructing && now >= c.building.readyAt) {
        const def = BUILDINGS[c.building.buildingId];
        // прибираємо позначку "будується" з усіх клітинок цієї будівлі
        const size = def.size || { w: 1, h: 1 };
        for (let dy = 0; dy < size.h; dy++) {
          for (let dx = 0; dx < size.w; dx++) {
            const gx = c.building.originX + dx, gy = c.building.originY + dy;
            if (gy < 0 || gy >= GRID_SIZE || gx < 0 || gx >= GRID_SIZE) continue;
            if (state.grid[gy][gx].building) state.grid[gy][gx].building.constructing = false;
          }
        }
        showToast(`Будівництво завершено: ${def.name} ✅`);
        sfx('sfx_buy', 0.8);
        anyDone = true;
      }
    }
  }
  if (anyDone) { forceRenderAllCells(now); updateTopBar(); renderWarehouse(); saveState(); }
}

function tick() {
  try {
    const now = Date.now();
    renderAllCells(now);
    updateDayNight(now);
    if (now - _lastAchCheck > 2000) { _lastAchCheck = now; checkNewAchievements(); }
    if (now - _lastProximityCheck > 1500) { _lastProximityCheck = now; checkAmbientProximity(now); }
    if (now - _lastBuildCheck > 3000) { _lastBuildCheck = now; checkBuildingCompletion(now); }
    if (now - _lastNatureTick > 20000) { _lastNatureTick = now; natureGrowTick(now); }
  } catch (e) {
    // навіть якщо рендер одного кадру впав через неочікувані дані,
    // гра має продовжувати працювати далі, а не зависати назавжди
    console.error("tick() error (продовжуємо):", e);
  }
  requestAnimationFrame(tick);
}

/* ===================== ІНІЦІАЛІЗАЦІЯ ===================== */
function startGame() {
  const menuMusic = document.getElementById("menu-music");
  if (menuMusic) { menuMusic.pause(); menuMusic.currentTime = 0; }
  document.getElementById("welcome").style.display = "none";
  document.getElementById("app").style.display = "block";
  loadState();
  setTimeout(maybeShowChangelog, 1500);
  document.getElementById("coins-medal-img").src = SPRITES['coin_medal'] || "";
  document.getElementById("crystals-medal-img").src = SPRITES['crystal_medal'] || "";
  document.getElementById("coins-plate").style.backgroundImage = `url(${SPRITES['coin_bar']})`;
  document.getElementById("crystals-plate").style.backgroundImage = `url(${SPRITES['crystal_bar']})`;
  startGameMusic();
  startAmbientForest();
  // на вузьких екранах (телефон) стартуємо з меншим зумом, щоб бачити більше карти одразу
  if (window.innerWidth < 600) {
    view.scale = Math.max(0.5, window.innerWidth / 700);
  }
  renderGridStructure();
  renderToolbar();
  updateTopBar();
  setupMouseControls();
  setupTouchControls();
  document.getElementById("shop-close").addEventListener("click", closeShop);
  document.getElementById("warehouse-close").addEventListener("click", closeWarehouse);
  document.getElementById("warehouse-overlay").addEventListener("click", (e) => {
    if (e.target.id === "warehouse-overlay") closeWarehouse();
  });
  document.getElementById("shop-overlay").addEventListener("click", (e) => {
    if (e.target.id === "shop-overlay") closeShop();
  });
  ["trader-npc", "trader-stall", "trader-hitarea"].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.addEventListener("click", () => {
      if (traderState === "present") openTraderShop();
    });
  });
  document.addEventListener("mousemove", seedWheelPointerMove);
  document.addEventListener("touchmove", seedWheelPointerMove, { passive: false });
  document.addEventListener("mouseup", seedWheelPointerUp);
  document.addEventListener("touchend", seedWheelPointerUp);
  initTraderShopUI();
  requestAnimationFrame(tick);
}

document.getElementById("start-btn").addEventListener("click", startGame);

(function() {
  const menuMusic = document.getElementById("menu-music");
  if (!menuMusic) return;
  const tryPlay = () => menuMusic.play().catch(() => {});
  tryPlay();
  const unlock = () => {
    if (menuMusic.paused && document.getElementById("welcome").style.display !== "none") {
      tryPlay();
    }
    document.removeEventListener("click", unlock);
    document.removeEventListener("keydown", unlock);
  };
  document.addEventListener("click", unlock);
  document.addEventListener("keydown", unlock);
})();

/* ===== Лічильник FPS на боковій панелі ===== */
(function () {
  const app = document.getElementById("app");
  if (!app) return;
  const box = document.createElement("div");
  box.id = "fps-box";
  let frames = 0, since = performance.now();
  function count(t) {
    frames++;
    const tag = document.getElementById("shop-version-tag");
    if (tag && box.parentNode !== tag) tag.appendChild(box); // панель могла перемалюватись
    if (t - since >= 1000) {
      box.textContent = "FPS " + Math.round(frames * 1000 / (t - since));
      frames = 0; since = t;
    }
    requestAnimationFrame(count);
  }
  requestAnimationFrame(count);
})();

/* ===== Гучність музики головного меню слухається повзунка "Музика" ===== */
(function () {
  const music = document.getElementById("menu-music");
  if (!music) return;
  function apply() {
    const muted = !!window.gameMusicMuted;
    const v = window.gameMusicVolume == null ? 0.5 : window.gameMusicVolume;
    music.volume = Math.max(0, Math.min(1, v));
    music.muted = muted || v <= 0; // на iPhone гучність не змінюється, але вимкнення працює
  }
  apply();
  const slider = document.getElementById("music-volume-slider");
  const mute = document.getElementById("music-mute-btn");
  if (slider) slider.addEventListener("input", apply);
  if (mute) mute.addEventListener("click", apply);
})();

/* ===== Чіт-код: 5 швидких тапів по номеру версії = +50 000 монет ===== */
(function () {
  let taps = [];
  document.addEventListener("pointerdown", (e) => {
    const tag = document.getElementById("shop-version-tag");
    if (!tag || !state) return;
    const r = tag.getBoundingClientRect(), pad = 8;
    if (e.clientX < r.left - pad || e.clientX > r.right + pad || e.clientY < r.top - pad || e.clientY > r.bottom + pad) return;
    const now = Date.now();
    taps = taps.filter(t => now - t < 2500);
    taps.push(now);
    if (taps.length < 5) return;
    taps = [];
    state.coins += 50000; // не рахується в "зароблено за всю гру", щоб не закривати квести
    updateTopBar(); renderToolbar(); saveState();
    showToast("Чіт-код: +50 000 🪙");
  }, true);
})();
