/* ===================== РЕНДЕР СІТКИ ===================== */
function isoScreenPos(x, y) {
  // ізометрична проекція: (x,y) сітки -> екранні координати центру тайлу
  const screenX = (x - y) * (TILE_W / 2);
  const screenY = (x + y) * (TILE_H / 2);
  return { screenX, screenY };
}

function renderGridStructure() {
  const wrap = document.getElementById("gridwrap");
  // загальні межі контейнера, щоб усі тайли мали коректний відступ (центр сітки = центр екрану)
  const totalW = (GRID_SIZE) * TILE_W;
  const totalH = (GRID_SIZE) * TILE_H;
  wrap.style.width = totalW + "px";
  wrap.style.height = totalH + "px";
  const border = document.getElementById("worldborder");
  if (border) {
    const borderW = totalW * 1.6, borderH = totalH * 1.6;
    border.style.width = borderW + "px";
    border.style.height = borderH + "px";
    border.style.backgroundImage = SPRITES["forest_tile"] ? `url(${SPRITES["forest_tile"]})` : "none";
    border.style.backgroundSize = "420px 420px";
    const water = document.getElementById("worldborder-water");
    if (water) {
      // Ставок більше не рахуємо формулою — гравець вручну зібрав всю композицію
      // в редакторі сцени (кнопка 🛠️), тож просто малюємо її один в один.
      water.style.width = "0px";
      water.style.height = "0px";
      water.style.left = "0px";
      water.style.top = "0px";
      water.style.bottom = "";
      water.style.backgroundImage = "none";

      const dockScene = document.getElementById("dock-scene");
      if (dockScene) dockScene.style.backgroundImage = "none"; // більше не використовується

      renderSceneDecor();

      const fogLayer = document.getElementById("fog-layer");
      if (fogLayer) {
        fogLayer.style.width = borderW + "px";
        fogLayer.style.height = borderH + "px";
        fogLayer.style.backgroundImage = SPRITES["fog_texture"] ? `url(${SPRITES["fog_texture"]})` : "none";
      }

      // Зберігаємо геометрію для дебаг-сітки
      DEBUG_GEOM.borderW = borderW;
      DEBUG_GEOM.borderH = borderH;
      if (debugGridOn) drawDebugGrid();
    }
  }
  wrap.innerHTML = "";
  cellElCache = [];
  cellRenderState = [];

  for (let y = 0; y < GRID_SIZE; y++) {
    const elRow = [];
    const stateRow = [];
    for (let x = 0; x < GRID_SIZE; x++) {
      const { screenX, screenY } = isoScreenPos(x, y);
      const cellEl = document.createElement("div");
      cellEl.className = "cell";
      cellEl.dataset.x = x;
      cellEl.dataset.y = y;
      cellEl.style.width = TILE_W + "px";
      cellEl.style.height = TILE_H + "px";
      cellEl.style.left = (totalW / 2 + screenX - TILE_W / 2) + "px";
      cellEl.style.top = (screenY) + "px";
      cellEl.style.zIndex = String(x + y);

      const hit = document.createElement("div");
      hit.className = "cell-hitarea";
      hit.dataset.gx = x; hit.dataset.gy = y;
      hit.addEventListener("click", () => {
        if (dragMoved) { dragMoved = false; return; }
        if (suppressNextClick) { suppressNextClick = false; return; }
        try {
          handleCellAction(x, y);
        } catch (e) {
          console.error("handleCellAction error:", e);
        }
      });
      hit.addEventListener("mouseenter", () => { updateBuildPreview(x, y); areaSelectMove(x, y); });
      hit.addEventListener("touchstart", () => { updateBuildPreview(x, y); areaSelectStart(x, y); }, { passive: true });
      hit.addEventListener("mousedown", () => { areaSelectStart(x, y); });
      cellEl.appendChild(hit);

      const content = document.createElement("div");
      content.className = "cell-content";
      cellEl.appendChild(content);

      wrap.appendChild(cellEl);
      elRow.push({ cellEl, content });
      // кеш останнього відрендереного стану - щоб пропускати непотрібні DOM-записи
      stateRow.push({ bg: null, html: null, progressPct: null, stageIdx: null });
    }
    cellElCache.push(elRow);
    cellRenderState.push(stateRow);
  }
  updateTransform();
}

let movingTimer = null;
// Малюємо лише клітинки в кадрі + запас (знизу більший, бо будівлі ростуть угору)
let cullDirty = true;
function cullCells(now) {
  const vp = document.getElementById("viewport");
  if (!cellElCache.length || !vp.clientWidth) return;
  cullDirty = false;
  const s = view.scale, totalW = GRID_SIZE * TILE_W, totalH = GRID_SIZE * TILE_H;
  const cx = totalW / 2 - view.x / s, cy = totalH / 2 - view.y / s;
  const halfW = vp.clientWidth / 2 / s, halfH = vp.clientHeight / 2 / s;
  const x0 = cx - halfW - TILE_W * 4, x1 = cx + halfW + TILE_W * 4;
  const y0 = cy - halfH - TILE_H * 4, y1 = cy + halfH + TILE_H * 7;
  for (let y = 0; y < GRID_SIZE; y++) {
    for (let x = 0; x < GRID_SIZE; x++) {
      const c = cellElCache[y][x];
      const left = totalW / 2 + (x - y) * TILE_W / 2, top = (x + y) * TILE_H / 2;
      const off = left < x0 || left > x1 || top < y0 || top > y1;
      if (off === !!c.off) continue;
      c.off = off;
      c.cellEl.style.display = off ? "none" : "";
      if (!off) renderCell(x, y, now);
    }
  }
}

function updateTransform() {
  cullDirty = true;
  const wrap = document.getElementById("gridwrap");
  const appEl = document.getElementById("app");
  appEl.classList.add("cam-moving");
  clearTimeout(movingTimer);
  movingTimer = setTimeout(() => appEl.classList.remove("cam-moving"), 200);
  wrap.style.transform = `translate(-50%,-50%) translate(${view.x}px, ${view.y}px) scale(${view.scale})`;
  const border = document.getElementById("worldborder");
  if (border) border.style.transform = `translate(-50%,-50%) translate(${view.x}px, ${view.y}px) scale(${view.scale})`;
}

function cellBgImage(x, y, cellType) {
  if (cellType === "tilled") {
    return TERRAIN[pickVariant(TILLED_VARIANTS, x, y)];
  }
  return TERRAIN[pickVariant(GRASS_VARIANTS, x, y)];
}

function renderCell(x, y, now) {
  const cell = state.grid[y][x];
  const cached = cellElCache[y] && cellElCache[y][x];
  if (!cached) return;
  const { cellEl, content } = cached;
  const rstate = cellRenderState[y][x];

  if (cell.building && !cell.building.isOrigin) {
    if (rstate.html !== "") {
      content.style.width = "0px";
      content.style.height = "0px";
      content.style.bottom = ""; content.style.transform = "translateX(-50%)";
      content.innerHTML = "";
      rstate.html = "";
      rstate.progressPct = null;
    }
    // фон під не-origin частиною multi-cell будівлі - звичайна текстура землі
    const bg = cellBgImage(x, y, cell.type);
    if (bg !== rstate.bg) {
      cellEl.style.backgroundImage = `url(${bg})`;
      cellEl.style.backgroundSize = "";
      rstate.bg = bg;
    }
    return;
  }

  let inner = "";
  let progress = null;

  if (cell.plant) {
    if (cellEl.style.zIndex !== String(x + y)) cellEl.style.zIndex = String(x + y);
    const crop = CROPS[cell.plant.cropId];
    const elapsed = now - cell.plant.plantedAt;
    const pct = Math.min(1, elapsed / growDuration(crop.growMs));
    const ready = pct >= 1;
    const stageCount = crop.stages.length;
    const stageIdx = ready ? stageCount - 1 : Math.min(stageCount - 2, Math.floor(pct * (stageCount - 1)));
    const spriteName = crop.stages[stageIdx];

    if (crop.wholeTile) {
      // "цільний тайл" - спрайт рослини вже включає свою землю, тож він ПОВНІСТЮ
      // замінює фон клітинки (як зміна слайду), а не малюється окремим шаром над травою
      const sprite = SPRITES[spriteName];
      if (sprite && rstate.bg !== sprite) {
        cellEl.style.backgroundImage = `url(${sprite})`;
        cellEl.style.backgroundSize = crop.bgSize || "";
        rstate.bg = sprite;
      }
      // окремий content-шар тут не потрібен - прибираємо, якщо лишився з попереднього стану
      if (rstate.html !== "") {
        content.style.width = "0px";
        content.style.height = "0px";
        content.innerHTML = "";
        rstate.html = "";
      }
      rstate.stageIdx = stageIdx;
      rstate.plantKey = cell.plant.cropId + cell.plant.plantedAt;
      // прогрес-бар лишається в content, поверх цільного тайла
      if (!ready) {
        progress = pct;
        const pctInt = Math.round(progress * 100);
        if (!rstate.fillEl || !rstate.fillEl.isConnected) {
          let bar = content.querySelector(".progress-bar");
          if (!bar) {
            bar = document.createElement("div");
            bar.className = "progress-bar";
            bar.innerHTML = `<div class="progress-fill"></div>`;
            content.appendChild(bar);
            content.style.width = "1px";
            content.style.height = "1px";
          }
          rstate.fillEl = bar.querySelector(".progress-fill");
          rstate.lastPct = null;
        }
        if (rstate.lastPct !== pctInt) {
          rstate.fillEl.style.width = pctInt + "%";
          rstate.lastPct = pctInt;
        }
      } else if (rstate.fillEl) {
        const bar = content.querySelector(".progress-bar");
        if (bar) bar.remove();
        rstate.fillEl = null;
        rstate.lastPct = null;
      }
      return;
    }

    // --- старий підхід (рослина окремим шаром над фоном клітинки) - для культур без wholeTile ---
    const bg = cellBgImage(x, y, cell.type);
    if (bg !== rstate.bg) {
      cellEl.style.backgroundImage = `url(${bg})`;
      cellEl.style.backgroundSize = "";
      rstate.bg = bg;
    }
    if (rstate.stageIdx !== stageIdx || rstate.plantKey !== cell.plant.cropId + cell.plant.plantedAt) {
      inner = spriteImg(spriteName, ready ? "grown-bounce" : "");
      content.innerHTML = inner;
      content.style.width = (TILE_W * 0.62) + "px";
      content.style.height = (TILE_W * 0.62) + "px";
      content.style.zIndex = "2";
      rstate.stageIdx = stageIdx;
      rstate.plantKey = cell.plant.cropId + cell.plant.plantedAt;
      rstate.html = "plant";
      rstate.fillEl = null; // innerHTML щойно перебудовано - старе посилання на прогрес-бар більше не валідне
      rstate.lastPct = null;
    }
    if (!ready) {
      progress = pct;
      const pctInt = Math.round(progress * 100);
      if (!rstate.fillEl || !rstate.fillEl.isConnected) {
        let bar = content.querySelector(".progress-bar");
        if (!bar) {
          bar = document.createElement("div");
          bar.className = "progress-bar";
          bar.innerHTML = `<div class="progress-fill"></div>`;
          content.appendChild(bar);
        }
        rstate.fillEl = bar.querySelector(".progress-fill");
        rstate.lastPct = null;
      }
      if (rstate.lastPct !== pctInt) {
        rstate.fillEl.style.width = pctInt + "%";
        rstate.lastPct = pctInt;
      }
    } else if (rstate.fillEl) {
      const bar = content.querySelector(".progress-bar");
      if (bar) bar.remove();
      rstate.fillEl = null;
      rstate.lastPct = null;
    }
  } else if (cell.building && cell.building.isOrigin) {
    // фон під будівлею - звичайна текстура землі (трава), сама будівля рендериться поверх
    const bg = cellBgImage(x, y, cell.type);
    if (bg !== rstate.bg) {
      cellEl.style.backgroundImage = `url(${bg})`;
      cellEl.style.backgroundSize = "";
      rstate.bg = bg;
    }
    const bdef0 = BUILDINGS[cell.building.buildingId];
    let stageSprite = null;
    if (cell.building.constructing && bdef0.constructingStages) {
      const total = cell.building.readyAt - cell.building.startedAt;
      const elapsed = now - cell.building.startedAt;
      const pctNow = Math.max(0, Math.min(0.999, elapsed / total));
      const stageIdx = Math.floor(pctNow * bdef0.constructingStages.length);
      stageSprite = bdef0.constructingStages[Math.min(stageIdx, bdef0.constructingStages.length - 1)];
    }
    const variantIdx = bdef0.spriteVariants ? ((cell.building.variant != null ? cell.building.variant : (x * 7 + y * 13)) % bdef0.spriteVariants.length) : null;
    const prodReady = (bdef0.production && !cell.building.constructing && cell.building.jobs && cell.building.jobs.some(j => now >= j.readyAt)) ? 1 : 0;
    const artKeyExtra = bdef0.art ? (((bdef0.art.kind === "bakery" || bdef0.art.kind === "works") && bakeryIsWorking(cell.building, now)) ? ":work" : "") + (bdef0.levels ? ":L" + (cell.building.level || 1) : "") : "";
    const buildKey = cell.building.buildingId + (cell.building.constructing ? ":constructing:" + (stageSprite || "") : "") + (variantIdx != null ? ":v" + variantIdx : "") + (prodReady ? ":rdy" : "") + artKeyExtra;
    if (rstate.html !== buildKey) {
      const bdef = bdef0;
      const size = bdef.size || { w: 1, h: 1 };
      let artBox = null;
      if (bdef.art) {
        const _a = buildArt(bdef, cell, stageSprite, now); inner = _a.html; artBox = _a.box;
      } else if (stageSprite && SPRITES[stageSprite]) {
        inner = spriteImg(stageSprite, "building-sprite-img");
      } else if (cell.building.constructing && bdef.constructingSprite && SPRITES[bdef.constructingSprite]) {
        inner = `<div style="opacity:0.55; filter:grayscale(0.4); width:100%; height:100%;">${spriteImg(bdef.constructingSprite, "building-sprite-img")}</div>`;
      } else if (bdef.spriteVariants && variantIdx != null && SPRITES[bdef.spriteVariants[variantIdx]]) {
        inner = spriteImg(bdef.spriteVariants[variantIdx], "building-sprite-img flower-sprite");
      } else if (bdef.sprite && SPRITES[bdef.sprite]) {
        inner = spriteImg(bdef.sprite, "building-sprite-img");
      } else {
        inner = `<div class="emoji-building" style="font-size:${24 * Math.max(size.w, size.h) + (size.w > 1 ? 14 : 0)}px">${bdef.icon}</div>`;
      }
      if (prodReady && !bdef.art) inner += '<div class="prod-ready">✅</div>';
      if (cell.building.constructing) {
        inner += `
          <div class="construction-bar" style="position:absolute; top:-22px; left:50%; transform:translateX(-50%);
            width:70%; min-width:90px; display:flex; align-items:center; z-index:2;">
            <img src="${SPRITES['hammer_medal']}" style="width:22px; height:22px; flex-shrink:0; z-index:2; image-rendering:pixelated;">
            <div style="position:relative; flex:1; height:14px; margin-left:-6px; background-image:url(${SPRITES['build_track']});
              background-size:100% 100%; background-repeat:no-repeat;">
              <div class="construction-fill" style="position:absolute; left:10%; top:22%; bottom:22%; width:0%;
                background:linear-gradient(#8ee85a,#4fa62a); border-radius:3px;"></div>
            </div>
          </div>`;
      }
      let blockW = TILE_W + (size.w - 1) * (TILE_W / 2) + (size.h - 1) * (TILE_W / 2);
      let blockH = blockW * 0.78;
      if (artBox) { blockW = artBox.w; blockH = artBox.h; }
      // "origin" клітинка будівлі - це найдальший (задній) кутик її "плями" на сітці,
      // а не геометричний центр. Для 1x1 стандартний bottom:36% (з CSS) дає гарну "посадку" на землю,
      // але для будівель більших за 1x1 його треба зсунути вниз пропорційно розміру,
      // інакше будівля "спливає" вгору і сидить не по центру своєї ділянки.
      const groundInset = TILE_H * 0.36;
      const frontShift = ((size.w - 1) + (size.h - 1)) * (TILE_H / 2);
      const spriteOffX = bdef.spriteOffsetX || 0;
      const spriteOffY = bdef.spriteOffsetY || 0;
      content.style.bottom = (groundInset - frontShift + spriteOffY) + "px";
      content.style.transform = spriteOffX ? `translateX(calc(-50% + ${spriteOffX}px))` : "translateX(-50%)";
      content.innerHTML = inner;
      content.style.width = blockW + "px";
      content.style.height = blockH + "px";
      content.style.zIndex = "5";
      // ВАЖЛИВО: content лежить ВСЕРЕДИНІ cellEl, тож його власний z-index діє лише
      // відносно братів у тій самій клітинці, а не відносно СУСІДНІХ клітинок.
      // Будівля 2x2+ візуально виступає за межі однієї клітинки (дах вищий за тайл),
      // тож якщо сусідня клітинка (наприклад по діагоналі) має вищий z-index (x+y),
      // її трава/земля намальується ПОВЕРХ даху. Тому піднімаємо z-index самої cellEl
      // до "переднього" кутика площі будівлі + великий запас - так вона гарантовано
      // вище будь-якої звичайної клітинки трави/ріллі навколо, з якого боку не стирчав би дах.
      const frontX = x + size.w - 1, frontY = y + size.h - 1;
      cellEl.style.zIndex = String(1000 + frontX + frontY);
      rstate.html = buildKey;
      rstate.stageIdx = null;
      rstate.buildPct = null;
    }
    if (cell.building.constructing) {
      const fill = content.querySelector(".construction-fill");
      if (fill) {
        const total = cell.building.readyAt - cell.building.startedAt;
        const elapsed = now - cell.building.startedAt;
        const pct = Math.max(0, Math.min(100, Math.round((elapsed / total) * 100)));
        if (rstate.buildPct !== pct) {
          fill.style.width = pct + "%";
          rstate.buildPct = pct;
        }
      }
    }
  } else {
    // порожня клітинка (нічого не посаджено, немає будівлі) - повертаємо звичайну текстуру землі/трави.
    // Це критично після збору wholeTile-рослини: інакше фон лишиться "застряг" на спрайті врожаю.
    if (cellEl.style.zIndex !== String(x + y)) cellEl.style.zIndex = String(x + y);
    const bg = cellBgImage(x, y, cell.type);
    if (bg !== rstate.bg) {
      cellEl.style.backgroundImage = `url(${bg})`;
      cellEl.style.backgroundSize = "";
      rstate.bg = bg;
    }
    if (cell.nature && NATURE[cell.nature]) {
      const nd = NATURE[cell.nature];
      const nKey = "nat:" + cell.nature;
      if (rstate.html !== nKey) {
        content.style.width = nd.w + "px";
        content.style.height = nd.h + "px";
        content.style.bottom = NATURE_BOTTOM + "px";
        content.style.transform = "translateX(-50%)";
        content.style.zIndex = "3";
        content.innerHTML = `<img src="${SPRITES['nat_' + cell.nature]}" draggable="false" style="width:100%;height:100%;object-fit:fill;display:block">`;
        rstate.html = nKey;
        rstate.stageIdx = null;
      }
      return;
    }
    if (rstate.html !== "") {
      content.style.width = "0px";
      content.style.height = "0px";
      content.style.bottom = ""; content.style.transform = "translateX(-50%)";
      content.innerHTML = "";
      rstate.html = "";
      rstate.stageIdx = null;
      const bar = content.querySelector(".progress-bar");
      if (bar) bar.remove();
    }
  }
}

function renderAllCells(now) {
  // "повільний" шар: трава/ґрунт/рослини/будівлі змінюються рідко (ріст займає хвилини) -
  // оновлюємо їх максимум 2 рази на секунду, а не 60 разів, це основне джерело лагів
  if (now - lastSlowRenderAt >= SLOW_RENDER_INTERVAL_MS) {
    lastSlowRenderAt = now;
    for (let y = 0; y < GRID_SIZE; y++) {
      for (let x = 0; x < GRID_SIZE; x++) if (!(cellElCache[y] && cellElCache[y][x] && cellElCache[y][x].off)) renderCell(x, y, now);
    }
    rebuildAnimalCellsCache();
  }
  // "швидкий" шар: тільки курка отримує плавну анімацію щокадру
  renderAnimals(now);
}

// форсований рендер усієї сітки - використовується одразу після дії гравця (клік, покупка),
// щоб результат було видно миттєво, не чекаючи наступного "повільного" тіку
function forceRenderAllCells(now) {
  lastSlowRenderAt = now;
  rebuildAnimalCellsCache();
  for (let y = 0; y < GRID_SIZE; y++) {
    for (let x = 0; x < GRID_SIZE; x++) renderCell(x, y, now);
  }
  renderAnimals(now);
}

const CHICKEN_WALK_FRAMES = ["chicken_walk_0","chicken_walk_1","chicken_walk_2","chicken_walk_3","chicken_walk_4","chicken_walk_5","chicken_walk_6","chicken_walk_7"];
const PIG_BABY_WALK_FRAMES   = ["pig_baby_walk_0","pig_baby_walk_1","pig_baby_walk_2","pig_baby_walk_3","pig_baby_walk_4","pig_baby_walk_5","pig_baby_walk_6"];
const PIG_MEDIUM_WALK_FRAMES = Array.from({ length: 8 }, (_, i) => "pig_medium_walk_" + i);
const PIG_WALK_FRAMES = Array.from({ length: 14 }, (_, i) => "pig_walk_" + i);
// тривалість стадій росту свині: поросятко -> підліток -> доросла (в мс, з урахуванням прискорення гри окремо не рахуємо - росте в реальному часі)
const PIG_GROWTH_STAGES = [
  { frames: PIG_BABY_WALK_FRAMES,   durationMs: 15*60*1000, sizeFactor: 0.62 },
  { frames: PIG_MEDIUM_WALK_FRAMES, durationMs: 15*60*1000, sizeFactor: 0.82 },
  { frames: PIG_WALK_FRAMES,        durationMs: null,      sizeFactor: 1.0  }, // фінальна стадія - доросла, далі не росте, готова здати м'ясо
];
const ANIMAL_WALK_CONFIG = {
  chicken: { frames: CHICKEN_WALK_FRAMES, yardOffsetX: -1,  yardOffsetY: 100 },
  pig:     { frames: PIG_WALK_FRAMES,     yardOffsetX: -4,  yardOffsetY: 98, radiusXFactor: 0.12, radiusYFactor: 0.09, cycleMs: 4267, frameMs: 120, facesRight: true, growth: PIG_GROWTH_STAGES },
};

// повертає {frames, sizeFactor} відповідно до віку тварини (якщо в неї є стадії росту),
// інакше - базові кадри цього типу тварини без масштабування
function getAnimalStage(walkCfg, animalSlot, now) {
  if (!walkCfg.growth) return { frames: walkCfg.frames, sizeFactor: 1.0 };
  const idx = Math.min(animalSlot.stageIdx || 0, walkCfg.growth.length - 1);
  const stage = walkCfg.growth[idx];
  return { frames: stage.frames, sizeFactor: stage.sizeFactor != null ? stage.sizeFactor : 1.0 };
}

// Просуває ріст/голод тварини щокадру. Для свині (growthGated) стадія росту
// не рухається, поки тварина голодна; після годівлі йде відлік до наступної стадії.
function updateAnimalHunger(animal, now) {
  const adef = ANIMALS[animal.type];
  const walkCfg = ANIMAL_WALK_CONFIG[animal.type];
  if (!adef || !adef.growthGated || !walkCfg || !walkCfg.growth) return;
  const stages = walkCfg.growth;
  const idx = animal.stageIdx || 0;
  if (idx >= stages.length - 1) return; // вже доросла
  if (animal.hungry || animal.cycleStart == null) return; // чекає на годівлю
  let dur = growDuration(stages[idx].durationMs);
  if (animal.speedBoost) dur /= 2;
  if (now - animal.cycleStart >= dur) {
    animal.stageIdx = idx + 1;
    animal.cycleStart = null;
    animal.speedBoost = false;
    if (animal.stageIdx < stages.length - 1) animal.hungry = true;
  }
}
let chickenElCache = {}; // key "x,y" -> DOM-елемент курки, щоб не пересоздавати щокадру
let hungerElCache = {}; // key "x,y" -> DOM-елемент бульбашки голоду
let animalMoveCache = {}; // key -> стан блукання (поточна/цільова точка), не персиститься в збереженні

let animalCellsCache = [];
function rebuildAnimalCellsCache() {
  animalCellsCache = [];
  for (let y = 0; y < GRID_SIZE; y++) {
    for (let x = 0; x < GRID_SIZE; x++) {
      const cell = state.grid[y][x];
      if (cell.building && cell.building.isOrigin && cell.animalSlots && cell.animalSlots.length) {
        const bdef = BUILDINGS[cell.building.buildingId];
        animalCellsCache.push({ x, y, size: bdef.size || { w:1, h:1 }, cell });
      }
    }
  }
}

function renderAnimals(now) {
  const wrap = document.getElementById("gridwrap");
  let layer = document.getElementById("animal-layer");
  if (!layer) {
    layer = document.createElement("div");
    layer.id = "animal-layer";
    layer.style.position = "absolute";
    layer.style.left = "0"; layer.style.top = "0";
    layer.style.pointerEvents = "none";
    layer.style.zIndex = "1500";
    wrap.appendChild(layer);
  }

  const seenKeys = new Set();
  const seenYards = new Set();
  for (const entry of animalCellsCache) {
    const { x, y, size, cell } = entry;
    if (!cell.animalSlots || !cell.animalSlots.length) continue;
    cell.animalSlots.forEach((animal, idx) => {
      if (!ANIMAL_WALK_CONFIG[animal.type]) return;
      const key = `${x},${y},${idx}`;
      seenKeys.add(key);
      renderWalkingChicken(layer, key, x, y, size, animal, idx, now);
    });
    const anyHungry = cell.animalSlots.some(a => a.hungry);
    const yardKey = `${x},${y}`;
    seenYards.add(yardKey);
    renderYardHunger(layer, yardKey, x, y, cell.animalSlots[0].type, anyHungry);
  }
  // прибираємо елементи курок, чиї будівлі/тварини вже не існують (продано/знесено)
  for (const key of Object.keys(chickenElCache)) {
    if (!seenKeys.has(key)) {
      chickenElCache[key].remove();
      delete chickenElCache[key];
      delete animalMoveCache[key];
    }
  }
  for (const key of Object.keys(hungerElCache)) {
    if (!seenYards.has(key)) {
      hungerElCache[key].remove();
      delete hungerElCache[key];
    }
  }
}

function renderYardHunger(layer, yardKey, originX, originY, animalType, hungry) {
  const walkCfg = ANIMAL_WALK_CONFIG[animalType];
  if (!walkCfg) return;
  const { screenX, screenY } = isoScreenPos(originX, originY);
  const totalW = GRID_SIZE * TILE_W;
  let hEl = hungerElCache[yardKey];
  if (!hEl) {
    hEl = document.createElement("div");
    hEl.style.position = "absolute";
    hEl.style.pointerEvents = "none";
    hEl.style.zIndex = "60";
    hEl.innerHTML = `<img style="width:100%;height:100%;object-fit:contain;image-rendering:pixelated;" draggable="false">`;
    layer.appendChild(hEl);
    hungerElCache[yardKey] = hEl;
  }
  if (hungry) {
    const hungerSprite = SPRITES[animalType === "pig" ? "hunger_pig_hungry" : "hunger_chicken_hungry"];
    const h_size = TILE_W * 0.68;
    hEl.style.width = h_size + "px";
    hEl.style.height = h_size + "px";
    hEl.style.left = (totalW / 2 + screenX + walkCfg.yardOffsetX - h_size / 2) + "px";
    hEl.style.top = (screenY + walkCfg.yardOffsetY - h_size * 1.15) + "px";
    hEl.style.display = "block";
    const img = hEl.querySelector("img");
    if (img && img.src !== hungerSprite) img.src = hungerSprite;
  } else {
    hEl.style.display = "none";
  }
}

function renderWalkingChicken(layer, key, originX, originY, size, animalSlot, slotIdx, now) {
  const walkCfg = ANIMAL_WALK_CONFIG[animalSlot.type];
  if (!walkCfg) return;
  // координати беремо від клітинки ORIGIN (не центру блоку!), бо саме відносно origin
  // прив'язаний content-шар будівлі (.cell-content: left:50%, bottom:36% від клітинки origin)
  const { screenX, screenY } = isoScreenPos(originX, originY);
  const totalW = GRID_SIZE * TILE_W;

  // просте "блукання": кожна тварина сама обирає випадкову точку в межах двору,
  // йде туди, іноді зупиняється - замість руху по завченій еліптичній орбіті
  const radiusX = TILE_W * (walkCfg.radiusXFactor != null ? walkCfg.radiusXFactor : 0.085) * 2.2;
  const radiusY = TILE_H * (walkCfg.radiusYFactor != null ? walkCfg.radiusYFactor : 0.075) * 2.2;
  let moveSt = animalMoveCache[key];
  if (!moveSt) {
    const ang0 = Math.random() * Math.PI * 2;
    moveSt = { x: 0, y: 0, tx: Math.cos(ang0) * radiusX * 0.5, ty: Math.sin(ang0) * radiusY * 0.5,
               nextPickAt: 0, idleUntil: 0, facingRight: true };
    animalMoveCache[key] = moveSt;
  }
  if (now >= moveSt.nextPickAt) {
    if (Math.random() < 0.3) {
      moveSt.idleUntil = now + 500 + Math.random() * 1700;
    } else {
      const ang = Math.random() * Math.PI * 2;
      const r = 0.25 + Math.random() * 0.75;
      moveSt.tx = Math.cos(ang) * radiusX * r;
      moveSt.ty = Math.sin(ang) * radiusY * r;
    }
    moveSt.nextPickAt = now + 2200 + Math.random() * 3200;
  }
  if (now >= moveSt.idleUntil) {
    const dx = moveSt.tx - moveSt.x, dy = moveSt.ty - moveSt.y;
    const dist = Math.hypot(dx, dy);
    if (dist > 0.6) {
      // швидкість рахуємо від часу, а не від кількості кадрів
      const k = Math.min(100, now - (moveSt.last || now)) / 33;
      const step = Math.min(dist, (0.9 + dist * 0.03) * k);
      moveSt.x += (dx / dist) * step;
      moveSt.y += (dy / dist) * step;
      if (Math.abs(dx) > 0.3) moveSt.facingRight = dx < 0;
    }
  }
  moveSt.last = now;
  const wx = moveSt.x, wy = moveSt.y;
  const facingRight = moveSt.facingRight;

  // центр двору для спрайту будівлі (для курника вирахувано аналізом зображення coop_2x2_user;
  // для інших тварин - типове значення, підлаштовується коли додається власна графіка загону)
  const yardCenterOffsetX = walkCfg.yardOffsetX;
  const yardCenterOffsetY = walkCfg.yardOffsetY;

  updateAnimalHunger(animalSlot, now);
  const stage = getAnimalStage(walkCfg, animalSlot, now);
  const frames = stage.frames;
  const resting = now < moveSt.idleUntil || Math.hypot(moveSt.tx - moveSt.x, moveSt.ty - moveSt.y) <= 0.6;
  const frameIdx = resting ? 0 : Math.floor(now / (walkCfg.frameMs || 160)) % frames.length;
  const frameName = frames[frameIdx];
  const sprite = SPRITES[frameName];

  let el = chickenElCache[key];
  if (!el) {
    el = document.createElement("div");
    el.style.position = "absolute";
    el.className = "chicken-anim";
    el.dataset.animalType = animalSlot.type;
    el.dataset.frame = "";
    layer.appendChild(el);
    chickenElCache[key] = el;
  }

  const home = cellElCache[originY] && cellElCache[originY][originX];
  el.style.display = home && home.off ? "none" : "";
  if (home && home.off) return;

  const size_px = TILE_W * 0.28 * stage.sizeFactor;
  // невеликий зсув центру для кожного слота, щоб тварини стартово не стояли точно одна на одній
  const slotCenterOffsetX = (slotIdx - 1) * TILE_W * 0.10;
  if (el._size !== size_px) {
    el._size = size_px;
    el.style.width = size_px + "px";
    el.style.height = size_px + "px";
    el.style.left = "0"; el.style.top = "0";
    el.style.zIndex = "50";
  }
  const px = totalW / 2 + screenX + yardCenterOffsetX + wx + slotCenterOffsetX - size_px / 2;
  const py = screenY + yardCenterOffsetY + wy - size_px / 2;
  const tf = `translate3d(${px.toFixed(1)}px,${py.toFixed(1)}px,0) scaleX(${facingRight !== !!walkCfg.facesRight ? 1 : -1})`;
  if (el._tf !== tf) { el._tf = tf; el.style.transform = tf; }
  // всі кадри ходьби вже вставлені в елемент - перемикаємо лише видимість, тому тварина не блимає
  const setKey = frames[0] + ":" + frames.length;
  if (el._set !== setKey) {
    el._set = setKey;
    el._cur = -1;
    el.innerHTML = frames.map(f => `<img src="${SPRITES[f]}" style="position:absolute;inset:0;width:100%;height:100%;object-fit:contain;image-rendering:pixelated;opacity:0" draggable="false">`).join("");
  }
  if (el._cur !== frameIdx && sprite) {
    const next = el.children[frameIdx];
    if (next.complete) {
      if (el._cur >= 0) el.children[el._cur].style.opacity = "0";
      else for (const im of el.children) im.style.opacity = "0";
      next.style.opacity = "1";
      el._cur = frameIdx;
    }
  }
}

/* ===================== ДІЇ НА КЛІТИНЦІ ===================== */
let dragMoved = false;

let lastBuildPreviewCells = [];

function clearBuildPreview() {
  for (const { x, y } of lastBuildPreviewCells) {
    const cached = cellElCache[y] && cellElCache[y][x];
    if (cached) cached.cellEl.classList.remove("build-ok", "build-bad");
  }
  lastBuildPreviewCells = [];
}

function cellActionPreviewState(cell, tool) {
  // повертає true (зелена/можна), false (червона/не можна) для одної клітинки в прев'ю області
  if (tool === "hoe") return cell.type === "grass" && !cell.building && !cell.nature;
  if (tool.startsWith("seed:")) return cell.type === "tilled" && !cell.plant;
  if (tool === "harvest") {
    if (!cell.plant) return false;
    const crop = CROPS[cell.plant.cropId];
    return Date.now() >= cell.plant.plantedAt + growDuration(crop.growMs);
  }
  return true;
}

function isAreaTool(tool) {
  return tool === "hoe" || (tool && tool.startsWith("seed:")) || tool === "harvest";
}

function previewRect(x0, y0, x1, y1) {
  clearBuildPreview();
  const minX = Math.max(0, Math.min(x0, x1)), maxX = Math.min(GRID_SIZE - 1, Math.max(x0, x1));
  const minY = Math.max(0, Math.min(y0, y1)), maxY = Math.min(GRID_SIZE - 1, Math.max(y0, y1));
  for (let gy = minY; gy <= maxY; gy++) {
    for (let gx = minX; gx <= maxX; gx++) {
      const cached = cellElCache[gy] && cellElCache[gy][gx];
      if (cached) {
        const ok = cellActionPreviewState(state.grid[gy][gx], selectedTool);
        cached.cellEl.classList.add(ok ? "build-ok" : "build-bad");
        lastBuildPreviewCells.push({ x: gx, y: gy });
      }
    }
  }
}

function updateBuildPreview(x, y) {
  clearBuildPreview();
  if (!selectedTool) return;
  if (selectedTool.startsWith("build:")) {
    const buildId = selectedTool.split(":")[1];
    const building = BUILDINGS[buildId];
    if (!building) return;
    const size = building.size || { w: 1, h: 1 };
    const origin = buildOriginFromClick(x, y, size);
    const ok = canPlaceBuilding(state.grid, origin.x, origin.y, buildId);
    for (let dy = 0; dy < size.h; dy++) {
      for (let dx = 0; dx < size.w; dx++) {
        const gx = origin.x + dx, gy = origin.y + dy;
        if (gy < 0 || gy >= GRID_SIZE || gx < 0 || gx >= GRID_SIZE) continue;
        const cached = cellElCache[gy] && cellElCache[gy][gx];
        if (cached) {
          cached.cellEl.classList.add(ok ? "build-ok" : "build-bad");
          lastBuildPreviewCells.push({ x: gx, y: gy });
        }
      }
    }
    return;
  }
  if (!isAreaTool(selectedTool)) return;
  // звичайне наведення (без затиснутого виділення) - підсвічуємо лише одну клітинку під пальцем
  previewRect(x, y, x, y);
}

/* ---- Довільне виділення області: затиснув на клітинці й тягнеш ---- */
let areaSelect = { active: false, pending: false, timer: null, anchor: null, current: null };

function areaSelectStart(x, y) {
  if (!isAreaTool(selectedTool)) return;
  areaSelect.pending = true;
  areaSelect.anchor = { x, y };
  areaSelect.current = { x, y };
  if (areaSelect.timer) clearTimeout(areaSelect.timer);
  areaSelect.timer = setTimeout(() => {
    if (!areaSelect.pending) return;
    areaSelect.active = true;
    cameraFrozen = true; // тимчасово блокуємо рух карти, поки виділяємо
    if (navigator.vibrate) navigator.vibrate(15);
    previewRect(areaSelect.anchor.x, areaSelect.anchor.y, areaSelect.current.x, areaSelect.current.y);
  }, 320);
}

function areaSelectMove(x, y) {
  if (!areaSelect.pending) return;
  areaSelect.current = { x, y };
  if (areaSelect.active) {
    previewRect(areaSelect.anchor.x, areaSelect.anchor.y, areaSelect.current.x, areaSelect.current.y);
  }
}

function areaSelectEnd() {
  if (areaSelect.timer) { clearTimeout(areaSelect.timer); areaSelect.timer = null; }
  const wasActive = areaSelect.active;
  if (wasActive) {
    applyAreaAction(areaSelect.anchor.x, areaSelect.anchor.y, areaSelect.current.x, areaSelect.current.y);
    clearBuildPreview();
    cameraFrozen = false;
    suppressNextClick = true;
  }
  areaSelect.pending = false;
  areaSelect.active = false;
  areaSelect.anchor = null;
  areaSelect.current = null;
  return wasActive; // якщо true - виділення відпрацювало, звичайний клік по клітинці треба проігнорувати
}

let suppressNextClick = false;

function areaSelectFindCellFromPoint(clientX, clientY) {
  const el = document.elementFromPoint(clientX, clientY);
  if (!el) return null;
  const hit = el.closest(".cell-hitarea");
  if (!hit || hit.dataset.gx == null) return null;
  return { x: parseInt(hit.dataset.gx, 10), y: parseInt(hit.dataset.gy, 10) };
}

document.addEventListener("touchmove", (e) => {
  if (!areaSelect.pending) return;
  const t = e.touches && e.touches[0];
  if (!t) return;
  const cell = areaSelectFindCellFromPoint(t.clientX, t.clientY);
  if (cell) {
    if (areaSelect.active && e.cancelable) e.preventDefault(); // не даємо сторінці/карті скролитись під час активного виділення
    areaSelectMove(cell.x, cell.y);
  }
}, { passive: false });

document.addEventListener("touchend", () => { areaSelectEnd(); });
document.addEventListener("touchcancel", () => { areaSelectEnd(); });
document.addEventListener("mouseup", () => { areaSelectEnd(); });

function applyAreaAction(x0, y0, x1, y1) {
  const now = Date.now();
  const minX = Math.max(0, Math.min(x0, x1)), maxX = Math.min(GRID_SIZE - 1, Math.max(x0, x1));
  const minY = Math.max(0, Math.min(y0, y1)), maxY = Math.min(GRID_SIZE - 1, Math.max(y0, y1));
  let msg = null;

  if (selectedTool === "hoe") {
    let tilled = 0;
    for (let gy = minY; gy <= maxY; gy++) {
      for (let gx = minX; gx <= maxX; gx++) {
        const cell = state.grid[gy][gx];
        if (cell.type === "grass" && !cell.building && !cell.nature) { cell.type = "tilled"; tilled++; }
      }
    }
    msg = tilled > 0 ? `Зорано клітинок: ${tilled} 🟫` : "Тут нема чого орати";
  } else if (selectedTool.startsWith("seed:")) {
    const cropId = selectedTool.split(":")[1];
    const crop = CROPS[cropId];
    let planted = 0, noSeeds = false;
    for (let gy = minY; gy <= maxY; gy++) {
      for (let gx = minX; gx <= maxX; gx++) {
        const cell = state.grid[gy][gx];
        if (cell.type !== "tilled" || cell.plant) continue;
        if ((state.seeds[cropId] || 0) <= 0) { noSeeds = true; continue; }
        cell.plant = { cropId, plantedAt: now };
        state.seeds[cropId] -= 1;
        planted++;
      }
    }
    if (planted > 0) {
      msg = `Посаджено ${crop.name}: ${planted} шт ${crop.icon}` + (noSeeds ? " (насіння закінчилось)" : "");
    } else if (noSeeds) {
      msg = "Немає насіння — купи в магазині 🛒"; sfx("sfx_out_of_resource");
    } else {
      msg = "Немає готової землі для посадки тут";
    }
  } else if (selectedTool === "harvest") {
    let totalXp = 0;
    const gains = {};
    let cap = getWarehouseCapacity();
    let used = getWarehouseUsed();
    let full = false;
    for (let gy = minY; gy <= maxY; gy++) {
      for (let gx = minX; gx <= maxX; gx++) {
        const cell = state.grid[gy][gx];
        if (!cell.plant) continue;
        const crop = CROPS[cell.plant.cropId];
        const grownAt = cell.plant.plantedAt + growDuration(crop.growMs);
        if (now < grownAt) continue;
        if (used >= cap) { full = true; continue; }
        state.inventory[cell.plant.cropId] = (state.inventory[cell.plant.cropId] || 0) + 1;
        used++;
        state.xp += crop.xp;
        totalXp += crop.xp;
        state.stats.cropsHarvested += 1;
        state.stats.harvestByCrop = state.stats.harvestByCrop || {};
        state.stats.harvestByCrop[cell.plant.cropId] = (state.stats.harvestByCrop[cell.plant.cropId] || 0) + 1;
        gains[cell.plant.cropId] = (gains[cell.plant.cropId] || 0) + 1;
        cell.plant = null;
        cell.type = "grass";
      }
    }
    const gainIds = Object.keys(gains);
    if (gainIds.length > 0) {
      msg = "Зібрано: " + gainIds.map(id => `${CROPS[id].name} x${gains[id]}`).join(", ") + ` — +${totalXp}xp, на складі`;
      if (full) msg += ". Склад переповнений — частину не зібрано!";
    } else if (full) {
      msg = "Склад переповнений — спершу продай щось 📦";
    } else {
      msg = "Тут нічого готового збирати";
    }
  }

  if (msg) showToast(msg);
  forceRenderAllCells(now);
  updateTopBar();
  renderToolbar();
  checkLevelUp();
  saveState();
}

function handleCellAction(x, y) {
  const now = Date.now();
  let cell = state.grid[y][x];
  let msg = null;
  if (editorActive) { editorTap(x, y); return; }
  closePlotMenu();
  if (selectedTool === "move") { moveTap(x, y); return; }
  { const c0 = state.grid[y][x];
    if ((!selectedTool || selectedTool === "hoe" || selectedTool === "harvest") && c0.type === "tilled" && !c0.plant && !c0.building) { openPlotMenu(x, y); return; } }

  // якщо клітинка - частина multi-cell будівлі, але не origin, перенаправляємо дію на origin
  if (cell.building && !cell.building.isOrigin) {
    x = cell.building.originX;
    y = cell.building.originY;
    cell = state.grid[y][x];
  }

  // інструмент «тварини» на будівлі переробки: швидко забирає готову продукцію
  if (cell.building && selectedTool === "collect" && BUILDINGS[cell.building.buildingId].production) { prodCollect(x, y); return; }

  // міні-меню будівлі (як у Clash of Clans): тап по будівлі, якщо активний інструмент не «тварини»/«знести»/«будувати»
  if (cell.building && selectedTool !== "collect" && selectedTool !== "feed" && selectedTool !== "demolish"
      && !(selectedTool && selectedTool.startsWith("build:"))) {
    const _bd = BUILDINGS[cell.building.buildingId];
    // будівлі переробки одразу відкривають вікно виробництва (1 тап), решта - нижню панель
    if (_bd.production && !cell.building.constructing) openProduction(x, y); else openBuildingMenu(x, y);
    return;
  }
  closeBuildingMenu();

  if (cell.nature && !cell.building) { natureTap(x, y); return; }

  if (!selectedTool) {
    msg = "Спочатку обери інструмент внизу 👇";
  } else if (selectedTool === "hoe") {
    if (cell.type === "grass" && !cell.building) {
      cell.type = "tilled";
      msg = "Зорано 🟫";
    } else {
      msg = "Тут уже зорано";
    }
  } else if (selectedTool.startsWith("seed:")) {
    const cropId = selectedTool.split(":")[1];
    const crop = CROPS[cropId];
    if (cell.type !== "tilled") {
      msg = "Спочатку зорай землю 🪝";
    } else if (cell.plant) {
      msg = "Тут уже щось росте";
    } else if ((state.seeds[cropId] || 0) <= 0) {
      msg = "Немає насіння — купи в магазині 🛒"; sfx("sfx_out_of_resource");
    } else {
      cell.plant = { cropId, plantedAt: now };
      state.seeds[cropId] -= 1;
      msg = `Посаджено ${crop.name} ${crop.icon}`;
    }
  } else if (selectedTool === "harvest") {
    if (cell.plant) {
      const crop = CROPS[cell.plant.cropId];
      const grownAt = cell.plant.plantedAt + growDuration(crop.growMs);
      if (now >= grownAt) {
        if (getWarehouseUsed() >= getWarehouseCapacity()) {
          msg = "Склад переповнений — спершу продай щось 📦";
        } else {
          state.inventory[cell.plant.cropId] = (state.inventory[cell.plant.cropId] || 0) + 1;
          state.xp += crop.xp;
          state.stats.cropsHarvested += 1;
          state.stats.harvestByCrop = state.stats.harvestByCrop || {};
          state.stats.harvestByCrop[cell.plant.cropId] = (state.stats.harvestByCrop[cell.plant.cropId] || 0) + 1;
          cell.plant = null;
          cell.type = "grass";
          msg = `Зібрано ${crop.name}! +${crop.xp}xp — на складі`;
        }
      } else {
        const left = Math.ceil((grownAt - now) / 1000);
        msg = `Ще росте: ${left}с`;
      }
    } else {
      msg = "Тут нічого збирати";
    }
  } else if (selectedTool.startsWith("build:")) {
    const buildId = selectedTool.split(":")[1];
    const building = BUILDINGS[buildId];
    const size = building.size || { w: 1, h: 1 };
    const origin = buildOriginFromClick(x, y, size);
    const tier = getBuildingTier(building);
    if (building.maxCount != null && countBuildingsOfType(buildId) >= building.maxCount) {
      msg = `Ліміт досягнуто: максимум ${building.maxCount} (${building.name}) на фермі`;
    } else if (getLevel() < tier.unlockLevel) {
      msg = `Відкриється на рівні ${tier.unlockLevel}`;
    } else if (!canPlaceBuilding(state.grid, origin.x, origin.y, buildId)) {
      msg = "Тут не вистачає вільного місця — обери порожню ділянку трави";
    } else if (!hasMats(building.materials)) {
      msg = "Потрібні матеріали: " + matText(building.materials);
    } else if (state.coins < tier.cost) {
      msg = "Не вистачає монет 🪙";
    } else {
      placeBuilding(state.grid, origin.x, origin.y, buildId);
      state.grid[origin.y][origin.x].building.paidCost = tier.cost;
      state.coins -= tier.cost;
      takeMats(building.materials);
      state.xp += building.xp;
      if (building.buildMs) {
        const mins = Math.round(growDuration(building.buildMs) / 60000);
        msg = `Будівництво розпочато: ${building.name} 🚧 (~${mins} хв)`;
        playConstructionStartSound();
      } else {
        msg = `Збудовано: ${building.name} ${building.icon}`;
        sfx('sfx_buy');
      }
    }
  } else if (selectedTool === "demolish") {
    if (cell.building) {
      const originX = cell.building.originX, originY = cell.building.originY;
      const originCell = state.grid[originY][originX];
      const bdef = BUILDINGS[originCell.building.buildingId];
      const paidCost = originCell.building.paidCost != null ? originCell.building.paidCost : bdef.cost;
      const refund = Math.round((paidCost || 0) * 0.25);
      const size = bdef.size || { w: 1, h: 1 };
      // прибираємо будівлю з усіх клітинок, які вона займала
      for (let dy = 0; dy < size.h; dy++) {
        for (let dx = 0; dx < size.w; dx++) {
          const gx = originX + dx, gy = originY + dy;
          if (gy >= 0 && gy < GRID_SIZE && gx >= 0 && gx < GRID_SIZE) {
            state.grid[gy][gx].building = null;
            state.grid[gy][gx].animalSlots = [];
          }
        }
      }
      state.coins += refund;
      msg = `Знесено: ${bdef.name}. Компенсація: +${refund}🪙`;
    } else {
      msg = "Тут немає будівлі для знесення";
    }
  } else if (selectedTool === "collect") {
    if (cell.animalSlots && cell.animalSlots.length) {
      let totalXp = 0;
      let minSecondsLeft = Infinity;
      const gains = {};
      const toRemove = [];
      const animalTypesHere = new Set(cell.animalSlots.map(a => a.type));
      if (animalTypesHere.has("chicken")) sfx('sfx_chicken', 0.7);
      if (animalTypesHere.has("pig")) sfx('sfx_pig', 0.7);
      const { fedCount, missingFeed } = feedAnimalsInCell(cell, now);
      let warehouseFull = false;
      let cap = getWarehouseCapacity();
      let used = getWarehouseUsed();
      for (const animal of cell.animalSlots) {
        const adef = ANIMALS[animal.type];
        if (animal.hungry) continue;
        let ready = false;
        if (adef.needsFlowers) {
          const dynMs = beeProduceMs(x, y);
          if (dynMs == null) {
            // немає квітів поруч - мед не накопичується, час просто не йде
          } else if (animal.cycleStart != null) {
            const readyAt = animal.cycleStart + growDuration(dynMs);
            ready = now >= readyAt;
            if (!ready) minSecondsLeft = Math.min(minSecondsLeft, Math.ceil((readyAt - now) / 1000));
          }
        } else if (adef.growthGated) {
          const walkCfg = ANIMAL_WALK_CONFIG[animal.type];
          ready = (animal.stageIdx || 0) >= walkCfg.growth.length - 1;
        } else if (animal.cycleStart != null) {
          let dur = growDuration(adef.produceMs);
          if (animal.speedBoost) dur /= 2;
          const readyAt = animal.cycleStart + dur;
          ready = now >= readyAt;
          if (!ready) minSecondsLeft = Math.min(minSecondsLeft, Math.ceil((readyAt - now) / 1000));
        }
        if (ready) {
          let itemId, qty;
          if (adef.rareItem && Math.random() < (adef.rareChance || 0)) {
            itemId = adef.rareItem;
            qty = 1;
          } else {
            itemId = adef.produceItem;
            qty = (adef.produceMin != null && adef.produceMax != null)
              ? (adef.produceMin + Math.floor(Math.random() * (adef.produceMax - adef.produceMin + 1)))
              : 1;
          }
          if (used + qty > cap) { warehouseFull = true; continue; }
          state.inventory[itemId] = (state.inventory[itemId] || 0) + qty;
          used += qty;
          state.stats.produceCollected += qty;
          state.stats.made = state.stats.made || {};
          state.stats.made[itemId] = (state.stats.made[itemId] || 0) + qty;
          totalXp += 1;
          gains[itemId] = (gains[itemId] || 0) + qty;
          if (adef.oneTimeHarvest) {
            toRemove.push(animal);
          } else if (adef.noFeed) {
            animal.cycleStart = now;
          } else {
            animal.hungry = true;
            animal.cycleStart = null;
            animal.speedBoost = false;
          }
        }
      }
      if (toRemove.length) {
        cell.animalSlots = cell.animalSlots.filter(a => !toRemove.includes(a));
      }
      const gainIds = Object.keys(gains);
      const parts = [];
      if (gainIds.length > 0) {
        state.xp += totalXp;
        parts.push("Зібрано: " + gainIds.map(id => {
          const def = PRODUCE[id];
          const qty = gains[id];
          return qty === 1 ? `${def.name} ${def.icon}` : `${def.name} ${def.icon} x${qty}`;
        }).join(", "));
      }
      if (fedCount > 0) parts.push(`Погодовано: ${fedCount} 🌾`);
      if (missingFeed.size > 0) { parts.push(`Потрібен корм: ${[...missingFeed].join(", ")} — купи в магазині 🛒`); sfx("sfx_out_of_resource"); }
      if (warehouseFull) parts.push("Склад переповнений — спершу продай щось 📦");
      if (parts.length === 0) {
        msg = minSecondsLeft < Infinity ? `Ще не готово: ${minSecondsLeft}с` : "Поки що нічого збирати";
      } else {
        msg = parts.join(". ");
      }
    } else if (cell.building && BUILDINGS[cell.building.buildingId].animalType) {
      msg = "Купи тварину для цієї будівлі в магазині 🛒";
    } else {
      msg = "Тут немає тварин";
    }
  } else if (selectedTool === "feed") {
    if (cell.animalSlots && cell.animalSlots.length) {
      const animalTypesHere2 = new Set(cell.animalSlots.map(a => a.type));
      if (animalTypesHere2.has("chicken")) sfx('sfx_chicken', 0.7);
      if (animalTypesHere2.has("pig")) sfx('sfx_pig', 0.7);
      const { fedCount, missingFeed } = feedAnimalsInCell(cell, now);
      if (fedCount > 0) {
        msg = `Погодовано: ${fedCount} 🌾`;
      } else if (missingFeed.size > 0) {
        msg = `Потрібен корм: ${[...missingFeed].join(", ")} — купи в магазині 🛒`; sfx("sfx_out_of_resource");
      } else {
        msg = "Ситі — годувати поки не треба";
      }
    } else if (cell.building && BUILDINGS[cell.building.buildingId].animalType) {
      msg = "Купи тварину для цієї будівлі в магазині 🛒";
    } else {
      msg = "Тут немає тварин";
    }
  }

  if (msg) showToast(msg);
  forceRenderAllCells(now);
  updateTopBar();
  renderToolbar();
  checkLevelUp();
  saveState();
}
