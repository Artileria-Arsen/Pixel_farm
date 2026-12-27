/* ===================== ТОП-БАР ===================== */
function updateTopBar() {
  const level = getLevel();
  document.getElementById("coins-val").textContent = state.coins;
  document.getElementById("crystals-val").textContent = state.crystals || 0;
  document.getElementById("levellabel").textContent = `Рівень ${level}`;
  const curXp = xpForLevel(level);
  const nextXp = xpForLevel(level + 1);
  const pct = Math.max(0, Math.min(1, (state.xp - curXp) / (nextXp - curXp)));
  document.getElementById("xpbar-fill").style.width = (pct * 100) + "%";
}

function checkLevelUp() {
  const level = getLevel();
  if (level > state.lastLevelSeen) {
    const msg = LEVEL_REWARDS[level] || `Рівень ${level}!`;
    showLevelUp(level, msg);
    sfx('sfx_levelup', 1);
    state.lastLevelSeen = level;
    renderToolbar();
    saveState();
  }
}

/* ===================== ТУЛБАР ===================== */
function selectTool(tool) {
  selectedTool = (selectedTool === tool) ? null : tool;
  clearBuildPreview();
  renderToolbar();
}

(function initToolbarToggle(){
  const toggleBtn = document.getElementById("toolbar-toggle");
  const toolbarEl = document.getElementById("toolbar");
  const viewportEl = document.getElementById("viewport");
  if (!toggleBtn || !toolbarEl || !viewportEl) return;
  let collapsed = false;
  toggleBtn.addEventListener("click", () => {
    collapsed = !collapsed;
    toolbarEl.classList.toggle("collapsed", collapsed);
    viewportEl.classList.toggle("toolbar-collapsed", collapsed);
    toggleBtn.classList.toggle("collapsed", collapsed);
    toggleBtn.textContent = collapsed ? "›" : "‹";
  });
})();

function attachSeedBagHold(btn, mode) {
  const startPress = () => {
    seedBagPress.started = true;
    seedBagPress.active = false;
    seedBagPress.mode = mode || "seed";
    if (seedBagPress.timer) clearTimeout(seedBagPress.timer);
    seedBagPress.timer = setTimeout(() => {
      seedBagPress.active = true;
      openSeedWheel(seedBagPress.mode);
    }, 350);
  };
  btn.addEventListener("mousedown", startPress);
  btn.addEventListener("touchstart", startPress, { passive: true });
}

const seedBagPress = { timer: null, active: false, started: false, mode: "seed" };
let seedWheelMode = "seed";
let seedWheelItemEls = [];
let seedWheelHoveredEl = null;
let seedWheelCenter = { x: 0, y: 0 };
let SEEDWHEEL_RADIUS = 110;
const SEEDWHEEL_DEADZONE = 46;

const SEEDWHEEL_ICON_MAP = {
  wheat: "seedwheel_wheat", carrot: "seedwheel_carrot", potato: "seedwheel_potato",
  cabbage: "seedwheel_cabbage", pumpkin: "seedwheel_pumpkin", corn: "seedwheel_corn",
  sunflower: "seedwheel_sunflower", cotton: "nx_cotton", watermelon: "seedwheel_watermelon",
};
const SEEDWHEEL_FUTURE_ITEMS = [
];

function openSeedWheel(mode) {
  seedWheelMode = mode || "seed";
  const overlay = document.getElementById("seedwheel-overlay");
  const itemsWrap = document.getElementById("seedwheel-items");
  itemsWrap.innerHTML = "";
  seedWheelHoveredEl = null;

  const vw = window.innerWidth, vh = window.innerHeight;
  const outerD = Math.min(vw, vh) * 0.72;
  SEEDWHEEL_RADIUS = outerD * 0.335;
  const hubD = outerD * 0.34;

  seedWheelCenter = { x: vw / 2, y: vh * 0.46 };
  itemsWrap.style.left = seedWheelCenter.x + "px";
  itemsWrap.style.top = seedWheelCenter.y + "px";

  const ring = document.createElement("div");
  ring.id = "seedwheel-ring";
  ring.style.width = outerD + "px";
  ring.style.height = outerD + "px";
  ring.style.left = -outerD / 2 + "px";
  ring.style.top = -outerD / 2 + "px";
  ring.style.backgroundImage = `url(${SPRITES['seedwheel_bg']})`;
  ring.style.backgroundSize = "cover";
  itemsWrap.appendChild(ring);

  const hub = document.createElement("div");
  hub.id = "seedwheel-hub";
  hub.style.width = hubD + "px";
  hub.style.height = hubD + "px";
  hub.style.marginLeft = -hubD / 2 + "px";
  hub.style.marginTop = -hubD / 2 + "px";
  hub.innerHTML = `<img src="${SPRITES[seedWheelMode === 'feed' ? 'hunger_feed_pig' : 'seedbag_icon']}" alt="мішок">`;
  itemsWrap.appendChild(hub);

  if (seedWheelMode === "feed") {
    const feedList = Object.values(FEEDS); // включно з pig_feed_2x (traderOnly - лише купівля обмежена, а не використання)
    const TOTAL_SLOTS = 9; // стільки секторів намальовано на фоні колеса
    seedWheelItemEls = [];
    for (let i = 0; i < TOTAL_SLOTS; i++) {
      const angle = (i / TOTAL_SLOTS) * Math.PI * 2 - Math.PI / 2;
      const tx = Math.cos(angle) * SEEDWHEEL_RADIUS;
      const ty = Math.sin(angle) * SEEDWHEEL_RADIUS;
      const el = document.createElement("div");
      el.style.setProperty("--tx", tx.toFixed(1) + "px");
      el.style.setProperty("--ty", ty.toFixed(1) + "px");
      const feed = feedList[i];
      if (feed) {
        el.className = "seedwheel-item";
        el.dataset.id = feed.id;
        const count = state.feed[feed.id] || 0;
        el.innerHTML = `
          <img src="${SPRITES[feed.icon] || ''}" alt="${feed.name}">
          <div class="seedwheel-label">${feed.name} · ${count}</div>
        `;
      } else {
        el.className = "seedwheel-item locked";
        el.dataset.future = "1";
        el.innerHTML = `
          <img class="seedwheel-lock" src="${SPRITES['seedbag_lock']}" alt="недоступно">
          <div class="seedwheel-label">недоступно</div>
        `;
      }
      itemsWrap.appendChild(el);
      seedWheelItemEls.push(el);
    }
    overlay.classList.add("show");
    return;
  }

  const level = getLevel();
  const crops = Object.values(CROPS);
  const combined = [...crops, ...SEEDWHEEL_FUTURE_ITEMS];
  const n = combined.length;

  seedWheelItemEls = combined.map((crop, i) => {
    const angle = (i / n) * Math.PI * 2 - Math.PI / 2;
    const tx = Math.cos(angle) * SEEDWHEEL_RADIUS;
    const ty = Math.sin(angle) * SEEDWHEEL_RADIUS;
    const isFuture = !CROPS[crop.id];
    const locked = isFuture || crop.unlockLevel > level;
    const el = document.createElement("div");
    el.className = "seedwheel-item" + (locked ? " locked" : "");
    if (isFuture) el.dataset.future = "1";
    el.style.setProperty("--tx", tx.toFixed(1) + "px");
    el.style.setProperty("--ty", ty.toFixed(1) + "px");
    el.dataset.id = crop.id;
    const iconSrc = isFuture ? (SPRITES[crop.icon] || "") : (SPRITES[SEEDWHEEL_ICON_MAP[crop.id]] || SPRITES[crop.itemSprite] || "");
    const count = state.seeds[crop.id] || 0;
    const labelText = isFuture ? `${crop.name} · у майбутніх оновленнях` : `${crop.name}${locked ? "" : " · " + count}`;
    el.innerHTML = `
      <img src="${iconSrc}" alt="${crop.name}">
      ${locked ? `<img class="seedwheel-lock" src="${SPRITES['seedbag_lock']}" alt="заблоковано">` : ""}
      <div class="seedwheel-label">${labelText}</div>
    `;
    itemsWrap.appendChild(el);
    return el;
  });

  overlay.classList.add("show");
}

function closeSeedWheel() {
  document.getElementById("seedwheel-overlay").style.pointerEvents = "";
  document.getElementById("seedwheel-overlay").classList.remove("show");
  seedWheelItemEls.forEach(el => el.classList.remove("hover"));
  seedWheelHoveredEl = null;
}

function seedWheelPointFromEvent(e) {
  if (e.touches && e.touches.length) return { x: e.touches[0].clientX, y: e.touches[0].clientY };
  if (e.changedTouches && e.changedTouches.length) return { x: e.changedTouches[0].clientX, y: e.changedTouches[0].clientY };
  return { x: e.clientX, y: e.clientY };
}

function updateSeedWheelHover(p) {
  const dx = p.x - seedWheelCenter.x, dy = p.y - seedWheelCenter.y;
  const dist = Math.hypot(dx, dy);
  seedWheelItemEls.forEach(el => el.classList.remove("hover"));
  if (dist < SEEDWHEEL_DEADZONE || seedWheelItemEls.length === 0) { seedWheelHoveredEl = null; return; }
  let ang = Math.atan2(dy, dx) + Math.PI / 2;
  if (ang < 0) ang += Math.PI * 2;
  const step = (Math.PI * 2) / seedWheelItemEls.length;
  const index = Math.round(ang / step) % seedWheelItemEls.length;
  seedWheelHoveredEl = seedWheelItemEls[index];
  seedWheelHoveredEl.classList.add("hover");
}

function finalizeSeedWheelSelection() {
  if (!seedWheelHoveredEl) return;
  if (seedWheelMode === "feed") {
    if (seedWheelHoveredEl.dataset.future === "1" || !seedWheelHoveredEl.dataset.id) { showToast("🔒 Недоступно"); return; }
    state.activeFeedId = seedWheelHoveredEl.dataset.id;
    saveState();
    renderToolbar();
    return;
  }
  if (seedWheelHoveredEl.dataset.future === "1") { showToast("🔒 З'явиться у майбутніх оновленнях"); return; }
  if (seedWheelHoveredEl.classList.contains("locked")) { showToast("Ще не розблоковано 🔒"); return; }
  const cropId = seedWheelHoveredEl.dataset.id;
  state.activeSeedId = cropId;
  selectedTool = `seed:${cropId}`;
  saveState();
  renderToolbar();
}

function seedWheelPointerMove(e) {
  if (!seedBagPress.active) return;
  if (e.cancelable) e.preventDefault();
  updateSeedWheelHover(seedWheelPointFromEvent(e));
}
function seedWheelPointerUp(e) {
  if (seedBagPress.timer) { clearTimeout(seedBagPress.timer); seedBagPress.timer = null; }
  if (seedBagPress.active) {
    finalizeSeedWheelSelection();
    closeSeedWheel();
    seedBagPress.active = false;
    seedBagPress.started = false;
  } else if (seedBagPress.started) {
    seedBagPress.started = false;
    if (seedBagPress.mode === "feed") {
      selectTool("feed");
    } else {
      const activeCrop = CROPS[state.activeSeedId] || CROPS.wheat;
      selectTool(`seed:${activeCrop.id}`);
    }
  }
}

function renderToolbar() {
  const level = getLevel();
  const bar = document.getElementById("toolbar");
  bar.innerHTML = "";
  moveSync();

  function addBtn({ id, iconHtml, label, small }, parent) {
    const btn = document.createElement("button");
    btn.className = "tool-btn" + (selectedTool === id ? " active" : "");
    btn.innerHTML = `<div class="ticon">${iconHtml}</div><div class="tlabel">${label}</div>`;
    btn.addEventListener("click", () => selectTool(id));
    (parent || bar).appendChild(btn);
    return btn;
  }

  // кнопка, що не обирає інструмент на карті, а відкриває магазин одразу на потрібній вкладці
  function addModalBtn({ iconHtml, label, tab }, parent) {
    const btn = document.createElement("button");
    btn.className = "tool-btn";
    btn.innerHTML = `<div class="ticon">${iconHtml}</div><div class="tlabel">${label}</div>`;
    btn.addEventListener("click", () => { openShop(); setShopTab(tab); });
    (parent || bar).appendChild(btn);
    return btn;
  }

  const toolScrollGroup = document.createElement("div");
  toolScrollGroup.id = "tool-scroll-group";
  bar.appendChild(toolScrollGroup);

  addBtn({ id: "hoe", iconHtml: spriteImg("icon_till"), label: "Зорати" }, toolScrollGroup);
  addBtn({ id: "harvest", iconHtml: spriteImg("icon_collect"), label: "Зібрати" }, toolScrollGroup);
  addBtn({ id: "collect", iconHtml: `<img src="${SPRITES['icon_hand_collect'] || ''}" style="object-fit:contain;image-rendering:pixelated;vertical-align:middle;">`, label: "Тварини" }, toolScrollGroup);
  addModalBtn({ iconHtml: spriteImg("icon_quests"), label: "Завдання", tab: "quests" }, toolScrollGroup);
  addModalBtn({ iconHtml: spriteImg("icon_stats"), label: "Статистика", tab: "stats" }, toolScrollGroup);
  addModalBtn({ iconHtml: spriteImg("icon_settings_menu"), label: "Налашт.", tab: "settings" }, toolScrollGroup);

  const sep1 = document.createElement("div");
  sep1.className = "tool-sep";
  bar.appendChild(sep1);

  {
    const activeCrop = CROPS[state.activeSeedId] || CROPS.wheat;
    const icon = SPRITES[activeCrop.itemSprite] ? `<img src="${SPRITES[activeCrop.itemSprite]}">` : activeCrop.icon;
    const count = state.seeds[activeCrop.id] || 0;
    const bagBtn = document.createElement("button");
    bagBtn.id = "seedbag-btn";
    bagBtn.className = "tool-btn" + (selectedTool === `seed:${activeCrop.id}` ? " active" : "");
    bagBtn.innerHTML = `<div class="ticon">${icon}</div><div class="tlabel">${count}</div>`;
    bar.appendChild(bagBtn);
    attachSeedBagHold(bagBtn, "seed");
  }

  {
    const activeFeed = FEEDS[state.activeFeedId] || FEEDS.chicken_feed;
    const fIcon = SPRITES[activeFeed.icon] ? `<img src="${SPRITES[activeFeed.icon]}">` : "🌾";
    const fCount = state.feed[activeFeed.id] || 0;
    const feedBtn = document.createElement("button");
    feedBtn.id = "feedbag-btn";
    feedBtn.className = "tool-btn" + (selectedTool === "feed" ? " active" : "");
    feedBtn.innerHTML = `<div class="ticon">${fIcon}</div><div class="tlabel">${fCount}</div>`;
    bar.appendChild(feedBtn);
    attachSeedBagHold(feedBtn, "feed");
  }

  {
    const totalItems = Object.values(state.inventory).reduce((s, c) => s + c, 0);
    const whBtn = document.createElement("button");
    whBtn.id = "warehouse-btn";
    whBtn.className = "tool-btn";
    whBtn.innerHTML = `<div class="ticon">${SPRITES['warehouse_icon'] ? `<img src="${SPRITES['warehouse_icon']}">` : "📦"}</div><div class="tlabel">${totalItems}</div>`;
    whBtn.onclick = () => { openWarehouse(); };
    bar.appendChild(whBtn);
  }

  const sep2 = document.createElement("div");
  sep2.className = "tool-sep";
  bar.appendChild(sep2);

  const shopBtn = addBtn({ id: "__shop__", iconHtml: spriteImg("icon_shop"), label: "Магазин" });
  const shopVersionTag = document.createElement("div");
  shopVersionTag.id = "shop-version-tag";
  shopVersionTag.textContent = GAME_VERSION;
  shopBtn.appendChild(shopVersionTag);
  shopBtn.classList.remove("active");
  shopBtn.classList.add("highlight");
  shopBtn.onclick = () => { shopTab = "seeds"; openShop(); };
}

/* ===================== МАГАЗИН ===================== */
let shopTab = "seeds";

function openShop() {
  document.getElementById("shop-overlay").classList.add("show");
  renderShop();
}
function closeShop() {
  document.getElementById("shop-overlay").classList.remove("show");
  if (prodState) { closeProduction(); if (shopTab === "production") shopTab = "seeds"; }
}

function setShopTab(tab) { shopTab = tab; renderShop(); }

// ---------- Міні-меню будівлі (тап по будівлі, як у Clash of Clans) ----------
const BM_ANIMAL_ICON = { chicken: "chicken_walk_0", pig: "pig_walk_0", bee: "bee_icon" }; // прозорі спрайти без рамки
let bmenuState = null;      // { x, y, confirmUntil }
let bmenuEl = null;
let bmenuRaf = 0;
let bmenuLastRefresh = 0;

function fmtClock(ms) {
  const s = Math.max(0, Math.ceil(ms / 1000));
  const d = Math.floor(s / 86400), h = Math.floor((s % 86400) / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
  if (d) return `${d}д ${h}г`;
  if (h) return `${h}г ${m}хв`;
  if (m) return `${m}хв ${sec}с`;
  return `${sec}с`;
}

function bmenuRefund(originCell) {
  const bdef = BUILDINGS[originCell.building.buildingId];
  const paid = originCell.building.paidCost != null ? originCell.building.paidCost : bdef.cost;
  return Math.round((paid || 0) * 0.25);
}

// Рахує стан будівлі: скільки тварин, голодні, час до наступної події
function bmenuStatus(ox, oy, now) {
  const cell = state.grid[oy][ox];
  const b = cell.building;
  const bdef = BUILDINGS[b.buildingId];
  const st = { bdef, constructing: false, ms: null, animals: 0, slots: bdef.slots || 0, hungry: 0, ready: 0, minMs: Infinity, noFlowers: false, hungryType: null };
  if (b.constructing) { st.constructing = true; st.ms = b.readyAt - now; return st; }
  if (bdef.production) {
    const jobs = b.jobs || [];
    st.prodSlots = bdef.production.slots; st.prodActive = jobs.length; st.prodReady = 0; st.prodMin = Infinity;
    for (const j of jobs) { const ms = j.readyAt - now; if (ms <= 0) st.prodReady++; else st.prodMin = Math.min(st.prodMin, ms); }
    return st;
  }
  if (!bdef.animalType) return st;
  const list = cell.animalSlots || [];
  st.animals = list.length;
  for (const an of list) {
    const adef = ANIMALS[an.type];
    if (an.hungry) { st.hungry++; if (!st.hungryType) st.hungryType = an.type; continue; }
    let readyAt = null, isFinal = true;
    if (adef.needsFlowers) {
      const dyn = beeProduceMs(ox, oy);
      if (dyn == null) { st.noFlowers = true; continue; }
      if (an.cycleStart != null) readyAt = an.cycleStart + growDuration(dyn);
    } else if (adef.growthGated) {
      const cfg = ANIMAL_WALK_CONFIG[an.type];
      const idx = an.stageIdx || 0;
      if (cfg && cfg.growth) {
        if (idx >= cfg.growth.length - 1) { st.ready++; continue; }
        isFinal = false;
        if (an.cycleStart != null) {
          let dur = growDuration(cfg.growth[idx].durationMs);
          if (an.speedBoost) dur /= 2;
          readyAt = an.cycleStart + dur;
        }
      }
    } else if (an.cycleStart != null) {
      let dur = growDuration(adef.produceMs);
      if (an.speedBoost) dur /= 2;
      readyAt = an.cycleStart + dur;
    }
    if (readyAt != null) {
      const ms = readyAt - now;
      if (ms <= 0) { if (isFinal) st.ready++; } else st.minMs = Math.min(st.minMs, ms);
    }
  }
  return st;
}

function bmenuSegHtml(iconHtml, text) {
  return `<span class="bm-in">${iconHtml}<span class="bm-t">${text}</span></span>`;
}

function bmenuEnsureEl() {
  if (bmenuEl) return bmenuEl;
  bmenuEl = document.createElement("div");
  bmenuEl.id = "bmenu";
  document.body.appendChild(bmenuEl);
  // тап по центру панелі будівлі переробки відкриває вікно виробництва
  bmenuEl.addEventListener("click", (e) => {
    if (bmenuState && bmenuEl.classList.contains("bm-prod") && e.target.closest(".bm-seg")) openProduction(bmenuState.x, bmenuState.y);
  });
  return bmenuEl;
}

function bmenuBuildDom(big) {
  const el = bmenuEnsureEl();
  el.innerHTML = big
    ? `<div class="bm-panel bm-big">
         <button class="bm-x" type="button" aria-label="Зруйнувати"></button>
         <div class="bm-seg bm-seg-a"></div><div class="bm-seg bm-seg-b"></div>
         <button class="bm-i" type="button" aria-label="Інформація"></button>
       </div>`
    : `<div class="bm-panel bm-small">
         <button class="bm-x" type="button" aria-label="Зруйнувати"></button>
         <div class="bm-seg bm-seg-c"></div>
         <button class="bm-i" type="button" aria-label="Інформація"></button>
       </div>`;
  el.dataset.kind = big ? "big" : "small";
  el.querySelector(".bm-x").onclick = bmenuOnX;
  el.querySelector(".bm-i").onclick = bmenuOnInfo;
  el.style.display = "block";
  bmenuSize();
}

function bmenuFit(seg) {
  const inner = seg.firstElementChild;
  if (!inner) return;
  let fs = 10;
  inner.style.fontSize = fs + "px";
  while (inner.scrollWidth > seg.clientWidth + 1 && fs > 6) { fs -= 0.5; inner.style.fontSize = fs + "px"; }
}

function bmenuRefresh(force) {
  if (!bmenuState) return;
  const { x, y } = bmenuState;
  const cell = state.grid && state.grid[y] && state.grid[y][x];
  if (!cell || !cell.building || !cell.building.isOrigin) { closeBuildingMenu(); return; }
  const now = Date.now();
  const st = bmenuStatus(x, y, now);
  const big = (!!st.bdef.animalType || !!st.bdef.production) && !st.constructing;
  const el = bmenuEnsureEl();
  if (el.dataset.kind !== (big ? "big" : "small") || !el.firstElementChild) bmenuBuildDom(big);
  const clock = `<i class="bm-clock"></i>`;
  const confirming = bmenuState.confirmUntil > now;
  el.querySelector(".bm-x").classList.toggle("bm-confirm", confirming);
  el.classList.toggle("bm-prod", !!(big && st.bdef.production));
  el.classList.toggle("bm-ready", !!(big && st.bdef.production && st.prodReady > 0));

  let a = "", b = "";
  if (confirming) {
    const refund = bmenuRefund(cell);
    a = bmenuSegHtml("", "Знести?");
    b = bmenuSegHtml("", `+${refund}${shopCoinImg()}`);
  } else if (big && st.bdef.production) {
    a = bmenuSegHtml(`<span class="bm-emo">${st.bdef.icon}</span>`, `${st.prodActive}/${st.prodSlots}`);
    if (st.prodReady > 0) b = bmenuSegHtml(clock, "Готово!");
    else if (st.prodMin !== Infinity) b = bmenuSegHtml(clock, fmtClock(st.prodMin));
    else b = bmenuSegHtml("", "Запусти!");
  } else if (big) {
    const an = ANIMALS[st.bdef.animalType];
    a = bmenuSegHtml(shopIconHtml(BM_ANIMAL_ICON[st.bdef.animalType] || an.spriteIcon || an.icon), `${st.animals}/${st.slots}`);
    if (st.hungry > 0) {
      const feed = FEEDS[st.hungryType === "chicken" ? "chicken_feed" : "pig_feed"];
      b = bmenuSegHtml(feed ? shopIconHtml(feed.icon) : "", `Корм ×${st.hungry}`);
    } else if (st.ready > 0) b = bmenuSegHtml(clock, "Готово!");
    else if (st.minMs !== Infinity) b = bmenuSegHtml(clock, fmtClock(st.minMs));
    else if (st.noFlowers) b = bmenuSegHtml(clock, "Без квітів");
    else if (st.animals === 0) b = bmenuSegHtml("", "Порожньо");
    else b = bmenuSegHtml(clock, "—");
  } else {
    if (st.constructing) b = bmenuSegHtml(clock, fmtClock(st.ms));
    else if (st.bdef.capacityBonus) {
      const used = getWarehouseUsed(), cap = getWarehouseCapacity();
      b = bmenuSegHtml(shopIconHtml("warehouse_icon"), `<span class="${used >= cap ? "bm-full" : ""}">${used}/${cap}</span>`);
    }
    else if (st.bdef.id === "flowerpatch") b = bmenuSegHtml("", "Галявина");
    else b = bmenuSegHtml("", st.bdef.name);
  }
  const segs = big ? [[".bm-seg-a", a], [".bm-seg-b", b]] : [[".bm-seg-c", b]];
  for (const [sel, html] of segs) {
    const seg = el.querySelector(sel);
    if (force || seg.dataset.h !== html) { seg.innerHTML = html; seg.dataset.h = html; bmenuFit(seg); }
  }
  bmenuSpeedBtn(el, cell, st);
  bmenuMoveBtn(el);
  bmenuPosition();
}

function bmenuMoveBtn(el) {
  if (el.querySelector(".bm-move")) return;
  const btn = document.createElement("button");
  btn.className = "bm-move";
  btn.type = "button";
  btn.innerHTML = `${uiIc("ui_tools")} Перенести`;
  ["pointerdown", "pointerup", "touchstart"].forEach(t => btn.addEventListener(t, e => e.stopPropagation()));
  btn.onclick = (e) => { e.stopPropagation(); if (bmenuState) startMove(bmenuState.x, bmenuState.y); };
  el.appendChild(btn);
}

// Пришвидшення будівництва за кристали: 2 за кожну хвилину, мінімум 5
function bmenuSpeedBtn(el, cell, st) {
  let btn = el.querySelector(".bm-speed");
  if (!st.constructing) { if (btn) btn.remove(); return; }
  const b = cell.building;
  const cost = () => Math.max(5, Math.ceil((b.readyAt - Date.now()) / 60000) * 2);
  if (!btn) {
    btn = document.createElement("button");
    btn.className = "bm-speed";
    btn.type = "button";
    ["pointerdown", "pointerup", "touchstart"].forEach(t => btn.addEventListener(t, e => e.stopPropagation()));
    el.appendChild(btn);
  }
  btn.onclick = (e) => {
    e.stopPropagation();
    const price = cost();
    if ((state.crystals || 0) < price) { showToast(`Не вистачає кристалів: треба ${price} 💎`); return; }
    if (!(btn._until > Date.now())) { btn._until = Date.now() + 3000; btn.innerHTML = `Точно? −${price} ${uiIc("ui_gem")}`; return; }
    state.crystals -= price;
    b.readyAt = Date.now();
    showToast(`Будівництво пришвидшено: −${price} 💎`);
    updateTopBar(); saveState(); closeBuildingMenu();
  };
  if (!(btn._until > Date.now())) { const h = `${uiIc("ui_bolt")} Добудувати за ${cost()} ${uiIc("ui_gem")}`; if (btn._h !== h || !btn.firstChild) { btn._h = h; btn.innerHTML = h; } }
}

function bmenuSafeRect() {
  let left = 4, top = 4, right = window.innerWidth - 4, bottom = window.innerHeight - 4;
  const tb = document.getElementById("topbar");
  if (tb && tb.offsetParent !== null) top = Math.max(top, tb.getBoundingClientRect().bottom + 4);
  const bar = document.getElementById("toolbar");
  if (bar && bar.offsetParent !== null) {
    const r = bar.getBoundingClientRect();
    if (r.width < r.height) left = Math.max(left, r.right + 4); else bottom = Math.min(bottom, r.top - 4);
  }
  return { left, top, right, bottom };
}

function bmenuSize() {
  if (!bmenuEl) return;
  const panel = bmenuEl.firstElementChild;
  if (!panel) return;
  const safe = bmenuSafeRect();
  const base = bmenuEl.dataset.kind === "big" ? 320 : 250;
  panel.style.width = Math.min(base, Math.max(180, safe.right - safe.left - 8)) + "px";
}

// Меню - статична панель знизу екрана (не залежить від зуму й руху карти)
function bmenuPosition() {
  if (!bmenuState || !bmenuEl) return;
  const safe = bmenuSafeRect();
  const mw = bmenuEl.offsetWidth, mh = bmenuEl.offsetHeight;
  const left = safe.left + (safe.right - safe.left - mw) / 2;
  const top = Math.max(safe.top, safe.bottom - mh - 6);
  bmenuEl.style.left = Math.round(left) + "px";
  bmenuEl.style.top = Math.round(top) + "px";
}

let bmenuSelEl = null;
function bmenuSetSelected(x, y) {
  if (bmenuSelEl) { bmenuSelEl.classList.remove("bm-selected"); bmenuSelEl = null; }
  if (x == null) return;
  const e = cellElCache[y] && cellElCache[y][x] && cellElCache[y][x].cellEl;
  if (e) { e.classList.add("bm-selected"); bmenuSelEl = e; }
}

function bmenuLoop(t) {
  if (!bmenuState) return;
  if (t - bmenuLastRefresh > 400) { bmenuLastRefresh = t; bmenuRefresh(false); }
  if (bmenuState) bmenuRaf = requestAnimationFrame(bmenuLoop);
}

function openBuildingMenu(x, y) {
  bmenuState = { x, y, confirmUntil: 0 };
  bmenuSetSelected(x, y);
  { const _c = state.grid[y][x]; if (_c && _c.building && _c.building.buildingId === "apiary" && !_c.building.constructing) playBee(0.8, 6000); }
  if (!window._bmResizeBound) { window._bmResizeBound = true; window.addEventListener("resize", () => { if (bmenuState) { bmenuSize(); bmenuRefresh(true); } }); }
  if (bmenuEl) bmenuEl.dataset.kind = "";
  bmenuRefresh(true);
  cancelAnimationFrame(bmenuRaf);
  bmenuLastRefresh = performance.now();
  bmenuRaf = requestAnimationFrame(bmenuLoop);
}

function closeBuildingMenu() {
  if (!bmenuState) return;
  bmenuState = null;
  bmenuSetSelected(null);
  cancelAnimationFrame(bmenuRaf);
  if (bmenuEl) bmenuEl.style.display = "none";
}

function bmenuOnX() {
  if (!bmenuState) return;
  const now = Date.now();
  if (bmenuState.confirmUntil > now) {
    const { x, y } = bmenuState;
    closeBuildingMenu();
    demolishBuildingAt(x, y);
  } else {
    bmenuState.confirmUntil = now + 3000;
    bmenuRefresh(true);
    setTimeout(() => { if (bmenuState && bmenuState.confirmUntil <= Date.now()) bmenuRefresh(true); }, 3100);
  }
}

function bmenuOnInfo() {
  if (!bmenuState) return;
  const { x, y } = bmenuState;
  const cell = state.grid[y][x];
  if (!cell || !cell.building) return;
  const now = Date.now();
  const st = bmenuStatus(x, y, now);
  const info = buildingInfo(st.bdef, getBuildingTier(st.bdef));
  if (st.constructing) info.lines.unshift(["🚧", `Будується, ще ${fmtClock(st.ms)}`]);
  else if (st.bdef.animalType) {
    const an = ANIMALS[st.bdef.animalType];
    info.lines.unshift(["🐾", `${an.name}: ${st.animals}/${st.slots}`]);
    if (st.hungry) info.lines.splice(1, 0, ["🍽️", `Голодних: ${st.hungry}`]);
  }
  if (!st.constructing && st.bdef.capacityBonus) info.lines.unshift(["📦", `Склад заповнено: ${getWarehouseUsed()}/${getWarehouseCapacity()}`]);
  if (!st.constructing && st.bdef.production) {
    st.bdef.production.recipes.forEach(id => { const r = RECIPES[id]; info.lines.push(["⚙️", `${r.name}: ${prodInputsText(r)} → ×${r.output.qty}, ${fmtDur(growDuration(r.ms))}`]); });
  }
  info.lines.push(["♻️", `Знесення повертає ${bmenuRefund(cell)} ${shopCoinImg()} (25% вартості)`]);
  showShopInfo(info);
}

function demolishBuildingAt(ox, oy) {
  const originCell = state.grid[oy] && state.grid[oy][ox];
  if (!originCell || !originCell.building) return;
  const bdef = BUILDINGS[originCell.building.buildingId];
  const refund = bmenuRefund(originCell);
  const size = bdef.size || { w: 1, h: 1 };
  for (let dy = 0; dy < size.h; dy++) {
    for (let dx = 0; dx < size.w; dx++) {
      const gx = ox + dx, gy = oy + dy;
      if (gy >= 0 && gy < GRID_SIZE && gx >= 0 && gx < GRID_SIZE) {
        state.grid[gy][gx].building = null;
        state.grid[gy][gx].animalSlots = [];
      }
    }
  }
  state.coins += refund;
  showToast(`Знесено: ${bdef.name}. Компенсація: +${refund}🪙`);
  forceRenderAllCells(Date.now());
  updateTopBar();
  renderToolbar();
  saveState();
}

// ---------- Магазин: допоміжні функції (інфо-вікно (!), повзунок кількості) ----------
const shopQtyMap = {}; // запам'ятовує вибрану кількість для кожного товару
let _lastShopTabRendered = null;

function fmtDur(ms) {
  const sec = Math.round(ms / 1000);
  if (sec < 60) return sec + " с";
  const min = ms / 60000;
  if (min < 60) return String(Math.round(min * 10) / 10).replace(".", ",") + " хв";
  const h = Math.floor(min / 60), m = Math.round(min - h * 60);
  return m ? `${h} год ${m} хв` : `${h} год`;
}
function shopCoinImg() { return `<img class="coin-ic" src="${SPRITES['shopui_coin']}">`; }
function shopIconHtml(spriteOrIcon) {
  return SPRITES[spriteOrIcon]
    ? `<img src="${SPRITES[spriteOrIcon]}">`
    : `<span style="font-size: 26px">${spriteOrIcon}</span>`;
}

function closeShopInfo() {
  const old = document.getElementById("shop-info-overlay");
  if (old) old.remove();
}
// емодзі в інфо-вікні (!) -> піксельні іконки
const INFO_ICONS = {
  "🌾":"ui_wheat", "🥕":"carrot_item", "🧺":"ui_bag", "🥔":"potato_item", "🥬":"cabbage_item", "🎃":"pumpkin_item", "🐔":"ui_paw", "🪙":"ui_coins", "🏆":"ui_trophy",
  "🔓":"u_lock", "💰":"ui_coins", "⏱️":"ui_clock", "📦":"ui_crate", "🌱":"ui_sprout", "📈":"ui_chartup", "⭐":"ui_star",
  "🏠":"ui_house", "🍽️":"ui_bread", "🥚":"u_egg", "⚡":"ui_bolt", "🐷":"ui_paw", "🥩":"u_meat", "🍄":"produce_truffle",
  "🌼":"ui_clover", "🍯":"honey_jar", "💎":"ui_gem", "🐾":"ui_paw", "🔨":"ui_hammer", "🔢":"ui_tower", "⚙️":"ui_gear",
  "♻️":"ui_chartdown", "🎒":"ui_bag", "🚧":"ui_tools",
};
function infoIconHtml(ic) {
  const src = SPRITES[INFO_ICONS[ic]];
  return src ? `<img src="${src}" width="20" height="20" alt="">` : ic;
}

function showShopInfo(info) {
  closeShopInfo();
  const ov = document.createElement("div");
  ov.id = "shop-info-overlay";
  const linesHtml = info.lines.map(([ic, t]) =>
    `<div class="si-line"><span class="si-ic">${infoIconHtml(ic)}</span><span class="si-tx">${t}</span></div>`).join("");
  ov.innerHTML = `
    <div id="shop-info-card">
      <button class="si-close" type="button">✕</button>
      <div class="si-head"><div class="si-icon">${shopIconHtml(info.icon)}</div><div class="si-title">${info.title}</div></div>
      <div class="si-lines">${linesHtml}</div>
      ${info.desc ? `<div class="si-desc">${info.desc}</div>` : ""}
    </div>`;
  ov.addEventListener("click", (e) => { if (e.target === ov) closeShopInfo(); });
  ov.querySelector(".si-close").onclick = closeShopInfo;
  document.body.appendChild(ov);
}

const CROP_DESC = {
  wheat:   "Найпростіша культура. Швидко росте й дешево коштує — ідеальна, щоб стартувати й підтримувати монети.",
  carrot:  "Невибаглива городина. Росте трохи довше за пшеницю, зате продається дорожче.",
  potato:  "Надійна культура середньої швидкості з хорошим прибутком.",
  cabbage: "Росте так само швидко, як морква, а продається трохи дорожче.",
  pumpkin: "Росте найдовше серед насіння в магазині, зате приносить найбільше монет і досвіду.",
};
const ANIMAL_DESC = {
  chicken: "Несе яйця. Після кожного яйця курка знову голодна — її треба нагодувати.",
  pig: "Росте від поросятка до дорослої свині й потребує годівлі на кожному етапі. Дорослу здають на м'ясо, іноді вона дає трюфель.",
  bee: "Корм не потрібен, але бджоли працюють тільки поруч із квітковими галявинами. Мед продається за кристали.",
};
const BUILDING_DESC = {
  coop: "Домівка для курок. Без курника курку купити не вийде.",
  sty: "Домівка для свиней. Кожна свиня займає одне місце.",
  barn: "Збільшує склад. Кожен наступний амбар коштує дорожче й відкривається на вищому рівні.",
  apiary: "Домівка для бджіл. Постав поруч квіткові галявини, щоб мед збирався швидше.",
  flowerpatch: "Декоративна галявина. Бджоли з пасіки поблизу (до 3 клітинок) збирають з неї мед: чим більше галявин, тим швидше.",
};
const FEED_DESC = {
  chicken_feed: "Годує одну курку на один цикл. Після яйця курка знову стає голодною.",
  chicken_feed_2x: "Курка зносить яйце вдвічі швидше, ніж зі звичайним кормом.",
  pig_feed: "Потрібен на кожному етапі росту свині. Без корму свиня не росте.",
  pig_feed_2x: "Свиня росте вдвічі швидше, ніж зі звичайним кормом.",
};

function cropInfo(crop) {
  const profit = crop.sellPrice - crop.seedCost;
  return {
    title: crop.name, icon: crop.itemSprite || crop.icon,
    lines: [
      ["🔓", `Відкривається на рівні ${crop.unlockLevel}`],
      ["⏱️", `Росте: ${fmtDur(growDuration(crop.growMs))}`],
      ["📦", `Врожай: 1 шт. з клітинки`],
      ["💰", `Продаж: ${crop.sellPrice} ${shopCoinImg()} за 1 шт.`],
      ["🌱", `Насіння: ${crop.seedCost} ${shopCoinImg()} за 1 шт.`],
      ["📈", `Прибуток: +${profit} ${shopCoinImg()} з клітинки`],
      ["⭐", `Досвід: +${crop.xp} XP за збір`],
    ],
    desc: CROP_DESC[crop.id] || "Культура для вирощування на ґрунті.",
  };
}

function animalInfo(animal, home) {
  const lines = [["🔓", `Відкривається на рівні ${animal.unlockLevel}`]];
  if (home) lines.push(["🏠", `Живе в: ${home.name}`]);
  if (animal.id === "chicken") {
    lines.push(["🍽️", `Їсть: Корм для курей, 1 шт. на кожне яйце`]);
    lines.push(["🥚", `Яйце: 1 шт. кожні ${fmtDur(growDuration(animal.produceMs))}`]);
    lines.push(["⚡", `З кормом 2×: вдвічі швидше`]);
    lines.push(["💰", `Яйце коштує ${PRODUCE.egg.sellPrice} ${shopCoinImg()}`]);
  } else if (animal.id === "pig") {
    const g = (typeof ANIMAL_WALK_CONFIG !== "undefined" && ANIMAL_WALK_CONFIG.pig) ? ANIMAL_WALK_CONFIG.pig.growth : null;
    const total = g ? g.reduce((s, st) => s + (st.durationMs ? growDuration(st.durationMs) : 0), 0) : 0;
    lines.push(["🍽️", `Їсть: Корм для свиней, 2 шт. (по одній на кожен етап росту)`]);
    if (total) lines.push(["🐷", `Росте до дорослої: ${fmtDur(total)}`]);
    lines.push(["🥩", `Здача: ${animal.produceMin}–${animal.produceMax} шт. м'яса, по ${PRODUCE.meat.sellPrice} ${shopCoinImg()}, один раз`]);
    lines.push(["🍄", `Шанс ${Math.round(animal.rareChance * 100)}% на трюфель (${PRODUCE.truffle.sellPrice} ${shopCoinImg()})`]);
  } else if (animal.id === "bee") {
    lines.push(["🍽️", `Корм не потрібен`]);
    lines.push(["🌼", `Потрібні квіткові галявини поруч (до 3 клітинок)`]);
    lines.push(["🍯", `Мед: ${animal.produceMin}–${animal.produceMax} шт. кожні ${fmtDur(growDuration(60*60*1000))} (1 квітка) або ${fmtDur(growDuration(40*60*1000))} (2+ квітки)`]);
    lines.push(["💰", `Банка меду: ${PRODUCE.honey.sellPrice} ${shopCoinImg()}`]);
  }
  lines.push(["💰", `Ціна: ${animal.cost} ${shopCoinImg()}`]);
  lines.push(["⭐", `Досвід: +${animal.xp} XP за покупку`]);
  return { title: animal.name, icon: animal.spriteIcon || animal.icon, lines, desc: ANIMAL_DESC[animal.id] || "" };
}

function buildingInfo(b, tier) {
  const lines = [
    ["🔓", `Відкривається на рівні ${tier.unlockLevel}`],
    ["💰", `Ціна: ${tier.cost} ${shopCoinImg()}`], ...(b.materials ? [["📦", "Матеріали: " + matText(b.materials)]] : []),
  ];
  if (b.buildMs) lines.push(["🔨", `Будівництво: ${fmtDur(growDuration(b.buildMs))}`]);
  if (b.slots) {
    const an = ANIMALS[b.animalType];
    lines.push(["🐾", `Місць для тварин: ${b.slots}${an ? " (" + an.name + ")" : ""}`]);
  }
  if (b.capacityBonus) lines.push(["📦", `+${b.capacityBonus} до місткості складу`]);
  if (b.isDecor) lines.push(["🌼", `Декор: займає 1 клітинку`]);
  if (b.production) lines.push(["⚙️", `Слотів виробництва: ${b.production.slots}`]);
  if (b.maxCount != null) lines.push(["🔢", `Максимум: ${b.maxCount} шт.`]);
  if (b.xp) lines.push(["⭐", `Досвід: +${b.xp} XP за будівництво`]);
  return { title: b.name, icon: b.sprite || (b.spriteVariants && b.spriteVariants[0]) || b.icon, lines, desc: BUILDING_DESC[b.id] || "" };
}

function feedInfo(feed) {
  const lines = [
    ["💰", `Ціна: ${feed.cost} ${shopCoinImg()} за 1 шт.`],
    ["🎒", `У тебе: ${state.feed[feed.id] || 0} шт.`],
  ];
  if (feed.speedBoost) lines.push(["⚡", `Прискорює виробництво вдвічі`]);
  return { title: feed.name, icon: feed.icon, lines, desc: FEED_DESC[feed.id] || "" };
}

// ======================= v0.6.0 =======================
// ---------- Анімовані спрайти будівель (млин, пекарня, шахта) ----------
const ART_DIMS = {"bld_mill_s1": [444, 325], "bld_mill_s2": [483, 389], "bld_mill_body": [480, 609], "bld_mill_rotor": [303, 303], "bld_bak_s1": [453, 339], "bld_bak_s2": [479, 410], "bld_bak_s3": [480, 452], "bld_bak_idle": [480, 391], "bld_bak_workbase": [480, 486], "bld_bak_fire": [3384, 127], "bld_bak_smoke": [1872, 205], "bld_bak_lantern": [528, 37], "bld_mine_l1": [480, 386], "bld_mine_l2": [480, 369], "bld_mine_l3": [486, 382]};
Object.assign(ART_DIMS, {"nx_dairy0": [480, 590], "nx_cheese": [128, 128], "nx_thread": [128, 128], "nx_weave_l2": [480, 342], "nx_weave_l1": [480, 443], "nx_cotton": [128, 128], "nx_melon1": [480, 360], "nx_dairy1": [480, 530], "nx_cotton2": [480, 360], "nx_sack": [128, 128], "nx_dairy2": [480, 508], "nx_cloth": [128, 128], "nx_butter": [128, 128], "nx_twine": [128, 128], "nx_cotton0": [480, 360], "nx_cotton1": [480, 360], "nx_melon2": [480, 360], "nx_melon3": [480, 360], "nx_melon0": [480, 360], "nx_milk": [128, 128]});
for (const k of ["nx_dairy0", "nx_dairy1"]) ART_DIMS[k] = ART_DIMS[k].map(v => v * 0.9);
const MILL_HUB = { x: 219.8, y: 120.0, rotor: 303 };
const BAKERY_FX = {
  smoke:   { x: 253, y: 0,   w: 78,  h: 205, key: "bld_bak_smoke" },
  // кадри мають по 2px розширення країв (щоб не було швів на стику з основою)
  fire:    { x: 209, y: 266, w: 145, h: 131, key: "bld_bak_fire" },
  lantern: { x: 100, y: 275, w: 26,  h: 41,  key: "bld_bak_lantern" },
  canvas:  { w: 480, h: 486 },
};

function bakeryIsWorking(b, now) {
  return !b.constructing && (b.jobs || []).some(j => now < j.readyAt);
}

// Повертає { html, box:{w,h} }: спрайт приклеєний до низу по центру, масштаб 480px арту = bdef.art.w
function buildArt(bdef, cell, stageSprite, now) {
  const art = buildArtBase(bdef, cell, stageSprite, now);
  if (art && !cell.building.constructing && (bdef.production || bdef.capacityBonus)) art.html = '<i class="night-glow"></i>' + art.html;
  return art;
}
function buildArtBase(bdef, cell, stageSprite, now) {
  const b = cell.building;
  const dim = (k) => ART_DIMS[k] || [480, 400];
  const mk = (key) => {
    const d = dim(key); const w = bdef.art.w * d[0] / 480;
    return { w, h: w * d[1] / d[0] };
  };
  const img = (key, extra) => `<img src="${SPRITES[key]}" draggable="false" style="position:absolute;left:0;top:0;width:100%;height:100%;object-fit:fill;image-rendering:auto;${extra || ""}">`;
  const strip = (fx, frames) => {
    const c = BAKERY_FX.canvas;
    return `<div class="bk-fx" style="left:${fx.x / c.w * 100}%;top:${fx.y / c.h * 100}%;width:${fx.w / c.w * 100}%;height:${fx.h / c.h * 100}%;background-image:url('${SPRITES[fx.key]}');background-size:${frames * 100}% 100%"></div>`;
  };
  const rdy = (cell.building.jobs || []).some(j => now >= j.readyAt) && !b.constructing;
  const bubble = rdy ? '<div class="prod-ready art-bubble">✅</div>' : "";

  if (b.constructing) {
    const key = stageSprite || bdef.constructingSprite || bdef.sprite;
    const box = mk(key);
    const faded = !stageSprite ? "opacity:0.55;filter:grayscale(0.4);" : "";
    return { html: img(key, faded), box };
  }
  if (bdef.art.kind === "works") {
    const key = bakeryIsWorking(b, now) ? bdef.art.work : bdef.sprite;
    return { html: img(key) + bubble, box: mk(key) };
  }
  if (bdef.art.kind === "mill") {
    const box = mk("bld_mill_body");
    const r = MILL_HUB.rotor, bw = 480, bh = 609;
    const rotor = `<img class="mill-rotor" src="${SPRITES.bld_mill_rotor}" draggable="false" style="left:${(MILL_HUB.x - r / 2) / bw * 100}%;top:${(MILL_HUB.y - r / 2) / bh * 100}%;width:${r / bw * 100}%;height:${r / bh * 100}%">`;
    return { html: img("bld_mill_body") + rotor + bubble, box };
  }
  if (bdef.art.kind === "bakery") {
    if (bakeryIsWorking(b, now)) {
      const box = mk("bld_bak_workbase");
      return { html: img("bld_bak_workbase") + strip(BAKERY_FX.fire, 24) + strip(BAKERY_FX.lantern, 24) + strip(BAKERY_FX.smoke, 24) + bubble, box };
    }
    const box = mk("bld_bak_idle");
    return { html: img("bld_bak_idle") + bubble, box };
  }
  if (bdef.art.kind === "levels") {
    const key = bdef.art.prefix + Math.min(bdef.levels.length, b.level || 1);
    return { html: img(key) + bubble, box: mk(key) };
  }
  if (bdef.art.kind === "mine") {
    const key = "bld_mine_l" + Math.min(3, Math.max(1, b.level || 1));
    return { html: img(key) + bubble, box: mk(key) };
  }
  const key = bdef.sprite;
  return { html: img(key) + bubble, box: mk(key) };
}

// ---------- Природа: дерева, кущі, камені, пеньки ----------
const NATURE = {};
NATURE["tree_blue"] = { id:"tree_blue", name:"Блакитне дерево", cat:"tree", w:138, h:215, res:{"item": "wood", "qty": 3} };
NATURE["tree_dark_green"] = { id:"tree_dark_green", name:"Дерево", cat:"tree", w:143, h:229, res:{"item": "wood", "qty": 3} };
NATURE["tree_flowering"] = { id:"tree_flowering", name:"Квітуче дерево", cat:"tree", w:148, h:212, res:{"item": "wood", "qty": 3} };
NATURE["tree_pine"] = { id:"tree_pine", name:"Ялина", cat:"tree", w:129, h:233, res:{"item": "wood", "qty": 3} };
NATURE["tree_willow"] = { id:"tree_willow", name:"Верба", cat:"tree", w:152, h:234, res:{"item": "wood", "qty": 3} };
NATURE["misc_r5_02"] = { id:"misc_r5_02", name:"Декор r5_02", cat:"decor", w:87, h:73, res:null };
NATURE["misc_r5_03"] = { id:"misc_r5_03", name:"Декор r5_03", cat:"decor", w:98, h:80, res:null };
NATURE["misc_r5_04"] = { id:"misc_r5_04", name:"Декор r5_04", cat:"decor", w:86, h:91, res:null };
NATURE["misc_r5_05"] = { id:"misc_r5_05", name:"Декор r5_05", cat:"decor", w:19, h:17, res:null };
NATURE["misc_r5_06"] = { id:"misc_r5_06", name:"Декор r5_06", cat:"decor", w:20, h:14, res:null };
NATURE["misc_r5_07"] = { id:"misc_r5_07", name:"Декор r5_07", cat:"decor", w:80, h:50, res:null };
NATURE["misc_r5_08"] = { id:"misc_r5_08", name:"Декор r5_08", cat:"decor", w:71, h:46, res:null };
NATURE["misc_r5_09"] = { id:"misc_r5_09", name:"Декор r5_09", cat:"decor", w:74, h:75, res:null };
NATURE["misc_r5_10"] = { id:"misc_r5_10", name:"Декор r5_10", cat:"decor", w:77, h:79, res:null };
NATURE["misc_r6_01"] = { id:"misc_r6_01", name:"Декор r6_01", cat:"decor", w:57, h:38, res:null };
NATURE["misc_r6_02"] = { id:"misc_r6_02", name:"Декор r6_02", cat:"decor", w:67, h:43, res:null };
NATURE["misc_r6_03"] = { id:"misc_r6_03", name:"Декор r6_03", cat:"decor", w:67, h:45, res:null };
NATURE["misc_r6_04"] = { id:"misc_r6_04", name:"Декор r6_04", cat:"decor", w:67, h:46, res:null };
NATURE["misc_r6_05"] = { id:"misc_r6_05", name:"Декор r6_05", cat:"decor", w:39, h:33, res:null };
NATURE["misc_r6_06"] = { id:"misc_r6_06", name:"Декор r6_06", cat:"decor", w:59, h:41, res:null };
NATURE["misc_r6_07"] = { id:"misc_r6_07", name:"Декор r6_07", cat:"decor", w:70, h:58, res:null };
NATURE["misc_r6_08"] = { id:"misc_r6_08", name:"Декор r6_08", cat:"decor", w:45, h:45, res:null };
NATURE["misc_r6_09"] = { id:"misc_r6_09", name:"Декор r6_09", cat:"decor", w:69, h:48, res:null };
NATURE["palm"] = { id:"palm", name:"Пальма", cat:"tree", w:149, h:212, res:{"item": "wood", "qty": 3} };
NATURE["tree_apple"] = { id:"tree_apple", name:"Яблуня", cat:"tree", w:153, h:205, res:{"item": "wood", "qty": 3} };
NATURE["tree_bonsai"] = { id:"tree_bonsai", name:"Бонсай", cat:"tree", w:156, h:218, res:{"item": "wood", "qty": 2} };
NATURE["tree_cherry"] = { id:"tree_cherry", name:"Вишня", cat:"tree", w:157, h:223, res:{"item": "wood", "qty": 3} };
NATURE["tree_oak"] = { id:"tree_oak", name:"Дуб", cat:"tree", w:146, h:219, res:{"item": "wood", "qty": 4} };
NATURE["tree_orange"] = { id:"tree_orange", name:"Осіннє дерево", cat:"tree", w:148, h:229, res:{"item": "wood", "qty": 3} };
NATURE["bush_01"] = { id:"bush_01", name:"Кущ 1", cat:"bush", w:98, h:101, res:null };
NATURE["bush_02"] = { id:"bush_02", name:"Кущ 2", cat:"bush", w:93, h:102, res:null };
NATURE["bush_03"] = { id:"bush_03", name:"Кущ 3", cat:"bush", w:91, h:83, res:null };
NATURE["bush_04"] = { id:"bush_04", name:"Кущ 4", cat:"bush", w:86, h:84, res:null };
NATURE["bush_05"] = { id:"bush_05", name:"Кущ 5", cat:"bush", w:78, h:79, res:null };
NATURE["bush_06"] = { id:"bush_06", name:"Кущ 6", cat:"bush", w:87, h:97, res:null };
NATURE["bush_07"] = { id:"bush_07", name:"Кущ 7", cat:"bush", w:88, h:83, res:null };
NATURE["bush_08"] = { id:"bush_08", name:"Кущ 8", cat:"bush", w:92, h:88, res:null };
NATURE["bush_09"] = { id:"bush_09", name:"Кущ 9", cat:"bush", w:95, h:100, res:null };
NATURE["grass_01"] = { id:"grass_01", name:"Трава 1", cat:"grass", w:90, h:81, res:null };
NATURE["grass_02"] = { id:"grass_02", name:"Трава 2", cat:"grass", w:86, h:83, res:null };
NATURE["grass_03"] = { id:"grass_03", name:"Трава 3", cat:"grass", w:90, h:75, res:null };
NATURE["grass_04"] = { id:"grass_04", name:"Трава 4", cat:"grass", w:97, h:84, res:null };
NATURE["grass_05"] = { id:"grass_05", name:"Трава 5", cat:"grass", w:91, h:65, res:null };
NATURE["grass_06"] = { id:"grass_06", name:"Трава 6", cat:"grass", w:102, h:69, res:null };
NATURE["grass_07"] = { id:"grass_07", name:"Трава 7", cat:"grass", w:89, h:69, res:null };
NATURE["grass_08"] = { id:"grass_08", name:"Трава 8", cat:"grass", w:84, h:58, res:null };
NATURE["grass_09"] = { id:"grass_09", name:"Трава 9", cat:"grass", w:73, h:52, res:null };
NATURE["rock_01"] = { id:"rock_01", name:"Камінь 1", cat:"rock", w:90, h:82, res:{"item": "stone", "qty": 2} };
NATURE["rock_02"] = { id:"rock_02", name:"Камінь 2", cat:"rock", w:89, h:77, res:{"item": "stone", "qty": 2} };
NATURE["rock_03"] = { id:"rock_03", name:"Камінь 3", cat:"rock", w:116, h:108, res:{"item": "stone", "qty": 3} };
NATURE["rock_04"] = { id:"rock_04", name:"Камінь 4", cat:"rock", w:125, h:115, res:{"item": "stone", "qty": 3} };
NATURE["rock_05"] = { id:"rock_05", name:"Камінь 5", cat:"rock", w:113, h:92, res:{"item": "stone", "qty": 3} };
NATURE["rock_06"] = { id:"rock_06", name:"Камінь 6", cat:"rock", w:142, h:126, res:{"item": "stone", "qty": 5} };
NATURE["rock_07"] = { id:"rock_07", name:"Камінь 7", cat:"rock", w:145, h:134, res:{"item": "stone", "qty": 5} };
NATURE["stump_01"] = { id:"stump_01", name:"Пеньок", cat:"stump", w:108, h:88, res:{"item": "wood", "qty": 1} };
const NATURE_CATS = {
  tree:  { name: "Дерева",  icon: "🌳" },
  bush:  { name: "Кущі",    icon: "🌿" },
  rock:  { name: "Камені",  icon: "🪨" },
  stump: { name: "Пеньки",  icon: "🪵" },
  grass: { name: "Трава",   icon: "🌾" },
  decor: { name: "Декор",   icon: "🍄" },
};
// ці категорії розчищаються звичайним тапом, решту (дерева, камені, пеньки) прибирає редактор
const NATURE_CLEARABLE = new Set(["bush", "grass", "decor"]);
const NATURE_BOTTOM = 14; // px: на скільки піднімати основу спрайту над низом клітинки (підлаштовується)

let lastInputTs = Date.now();
document.addEventListener("pointerdown", () => { lastInputTs = Date.now(); }, true);

function natureTap(x, y) {
  const cell = state.grid[y][x];
  const nd = NATURE[cell.nature];
  if (!nd) { cell.nature = null; return; }
  if (NATURE_CLEARABLE.has(nd.cat)) {
    cell.nature = null;
    sfx("sfx_menu_click", 0.6);
    showToast(`Розчищено: ${nd.name}`);
    saveState();
    return;
  }
  showToast(`Заважає: ${nd.name}. Прибрати можна в редакторі (зайдеш у налаштуваннях)`);
}

// Коли гравець нічого не робить, на вільній землі поступово виростають кущі
let _lastNatureTick = 0;
function natureGrowTick(now) {
  if (editorActive || document.hidden || !state || !state.grid) return;
  if (now - lastInputTs < 25000) return;
  if (Math.random() > 0.6) return;
  const pool = Object.values(NATURE).filter(o => o.cat === "bush" || o.cat === "grass").map(o => o.id);
  let bushes = 0, free = [];
  for (let y = 0; y < GRID_SIZE; y++) for (let x = 0; x < GRID_SIZE; x++) {
    const c = state.grid[y][x];
    if (c.nature) { if (NATURE[c.nature] && (NATURE[c.nature].cat === "bush")) bushes++; continue; }
    if (c.building || c.plant || c.type !== "grass") continue;
    free.push([x, y]);
  }
  if (bushes >= 30 || !free.length) return;
  const [x, y] = free[Math.floor(Math.random() * free.length)];
  state.grid[y][x].nature = pool[Math.floor(Math.random() * pool.length)];
  saveState();
}

// ---------- Редактор світу ----------
let editorActive = false, editorCat = "tree", editorSel = null, editorErase = false, editorDelUntil = 0;

function editorTap(x, y) {
  const cell = state.grid[y][x];
  if (cell.building) { showToast("Тут будівля: редактор ставить лише природу"); return; }
  if (editorErase) { if (cell.nature) { cell.nature = null; saveState(); } return; }
  if (!editorSel) { showToast("Спершу обери об'єкт унизу 👇"); return; }
  if (cell.plant || cell.type === "tilled") { showToast("Тут грядка, обери іншу клітинку"); return; }
  if (cell.nature === editorSel) return;
  cell.nature = editorSel;
  sfx("sfx_menu_click", 0.4);
  saveState();
}

function editorScatter(n) {
  const ids = Object.values(NATURE).filter(o => o.cat === editorCat).map(o => o.id);
  if (!ids.length) return;
  const safe = bmenuSafeRect();
  const bar = document.getElementById("editor-bar");
  const limitBottom = bar ? bar.getBoundingClientRect().top : safe.bottom;
  const cand = [];
  for (let y = 0; y < GRID_SIZE; y++) for (let x = 0; x < GRID_SIZE; x++) {
    const c = state.grid[y][x];
    if (c.building || c.plant || c.nature || c.type !== "grass") continue;
    const e = cellElCache[y][x].cellEl; if (!e) continue;
    const r = e.getBoundingClientRect(); const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    if (cx > safe.left && cx < safe.right && cy > safe.top && cy < limitBottom) cand.push([x, y]);
  }
  for (let i = cand.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [cand[i], cand[j]] = [cand[j], cand[i]]; }
  const take = cand.slice(0, n);
  take.forEach(([x, y]) => { state.grid[y][x].nature = ids[Math.floor(Math.random() * ids.length)]; });
  saveState();
  showToast(take.length ? `Розсипано: ${take.length}` : "Немає вільного місця на екрані");
}

function editorClearAll() {
  const now = Date.now();
  if (editorDelUntil > now) {
    for (let y = 0; y < GRID_SIZE; y++) for (let x = 0; x < GRID_SIZE; x++) state.grid[y][x].nature = null;
    editorDelUntil = 0; saveState(); showToast("Усю природу прибрано");
  } else {
    editorDelUntil = now + 3000; showToast("Тапни ще раз, щоб прибрати ВСЮ природу");
  }
  editorRender();
}

function openEditor() {
  closeBuildingMenu();
  selectedTool = null;
  try { renderToolbar(); } catch (e) {}
  editorActive = true; editorErase = false;
  let bar = document.getElementById("editor-bar");
  if (!bar) { bar = document.createElement("div"); bar.id = "editor-bar"; document.body.appendChild(bar); }
  bar.style.display = "block";
  editorRender();
  editorPosition();
  if (!window._edResize) { window._edResize = true; window.addEventListener("resize", () => { if (editorActive) editorPosition(); }); }
  showToast("🛠 Редактор: обери об'єкт і тапай по землі");
}
function closeEditor() {
  editorActive = false;
  const bar = document.getElementById("editor-bar"); if (bar) bar.style.display = "none";
  saveState();
}
function editorPosition() {
  const bar = document.getElementById("editor-bar"); if (!bar) return;
  const s = bmenuSafeRect();
  bar.style.left = s.left + "px"; bar.style.width = (s.right - s.left) + "px"; bar.style.bottom = (window.innerHeight - s.bottom + 2) + "px";
}
function editorRender() {
  const bar = document.getElementById("editor-bar"); if (!bar) return;
  const cats = Object.entries(NATURE_CATS).map(([id, c]) => `<button class="ed-tab${editorCat === id ? " on" : ""}" data-cat="${id}" type="button">${c.icon}<span>${c.name}</span></button>`).join("");
  const items = Object.values(NATURE).filter(o => o.cat === editorCat).map(o =>
    `<button class="ed-item${!editorErase && editorSel === o.id ? " on" : ""}" data-id="${o.id}" type="button" title="${o.name}"><img src="${SPRITES['nat_' + o.id]}" draggable="false"></button>`).join("");
  bar.innerHTML = `
    <div class="ed-tabs">${cats}</div>
    <div class="ed-items">${items}</div>
    <div class="ed-actions">
      <button class="ed-act${editorErase ? " on" : ""}" data-act="erase" type="button">🧽 Гумка</button>
      <button class="ed-act" data-act="scatter" type="button">🎲 +12</button>
      <button class="ed-act${editorDelUntil > Date.now() ? " sure" : ""}" data-act="clear" type="button">🗑 Все</button>
      <button class="ed-act ed-done" data-act="done" type="button">✔ Готово</button>
    </div>`;
  bar.onclick = (e) => {
    const t = e.target.closest("button"); if (!t) return;
    if (t.dataset.cat) { editorCat = t.dataset.cat; editorErase = false; editorRender(); return; }
    if (t.dataset.id) { editorSel = t.dataset.id; editorErase = false; editorRender(); return; }
    const a = t.dataset.act;
    if (a === "erase") { editorErase = !editorErase; editorRender(); }
    else if (a === "scatter") editorScatter(12);
    else if (a === "clear") editorClearAll();
    else if (a === "done") closeEditor();
  };
}

// ---------- Що нового ----------
const APP_VERSION = "0.7.1";
const CHANGELOG = [
  { v: "0.7.1",
    added: ["Бавовна та кавун", "Молочарня й ткацька майстерня", "Режим 30/60 FPS"],
    changed: ["Нові анімації свиней", "Обмежена камера й оптимізація"],
  },
  { v: "0.7.0",
    added: [
      "Лісопилка, кузня та обсерваторія-лабораторія",
      "День і ніч зі світлом у вікнах",
    ],
    changed: [
      "Мед продається за монети: 150 за банку",
      "Нове вікно складу",
      "Для прокачки шахти потрібні матеріали",
      "Кукурудза, соняшник і корм 2х для свиней тепер у магазині",
      "Будівництво можна пришвидшити за кристали",
      "Будівлі можна переносити (інструмент «Перенести»)",
      "Меню на зораній грядці: затоптати, посадити, інфо",
    ],
    removed: [
      "Торговець",
    ],
  },
  { v: "0.6.11",
    fixed: [
      "Повзунок «Музика» тепер змінює гучність музики в головному меню",
    ],
  },
  { v: "0.6.10",
    fixed: [
      "Текстури не повинні пропадати під час руху камери",
    ],
  },
  { v: "0.6.9",
    fixed: [
      "Зібраний урожай більше не зникає після перезапуску гри",
    ],
  },
  { v: "0.6.8",
    changed: [
      "Лічильник FPS переїхав на бокову панель",
    ],
  },
  { v: "0.6.7",
    added: [
      "Лічильник FPS у правому верхньому куті",
    ],
  },
  { v: "0.6.6",
    changed: [
      "Картинки завантажуються ще в меню і зберігаються на телефоні",
    ],
    fixed: [
      "Кури та свині більше не повинні блимати",
    ],
  },
  { v: "0.6.5",
    changed: [
      "Плавніша гра на телефонах",
    ],
  },
  { v: "0.6.4",
    changed: [
      "Пергаментне тло у вікнах завдань, статистики та налаштувань",
    ],
    fixed: [
      "Величезні іконки в завданнях на телефоні",
    ],
  },
  { v: "0.6.3",
    added: [
      "25 нових завдань чотирьох рівнів складності",
    ],
    fixed: [
      "Дерева, каміння та інші об'єкти більше не переорюються",
    ],
    removed: [
      "Кнопка «Знести» з бокової панелі",
    ],
  },
  { v: "0.6.2",
    added: [
      "Нові іконки продуктів: борошно, крохмаль, хліб, пиріг, камінь, руда, вугілля, самоцвіт, деревина, яйце, м'ясо",
    ],
    changed: [
      "Піксельні іконки замість емодзі в інформації (!)",
      "Нове вікно оновлень",
    ],
  },
  { v: "0.6.1",
    added: [
      "Експорт та імпорт збереження в налаштуваннях: можна перенести прогрес між версіями гри",
      "Гру можна встановити як застосунок з іконкою на екрані, і вона оновлюватиметься сама",
    ],
  },
  { v: "0.6.0",
    added: [
      "Шахта з рівнями 1-3: прокачуй її, щоб відкрити металеву руду, самоцвіти та більше слотів",
      "Природа: дерева, кущі, камені, пеньки й трава. Коли ти нічого не робиш, на землі потроху виростають кущі",
      "Редактор світу (Налаштування): розстав дерева та камені, або розсип одразу 12 штук",
      "Це вікно «Що нового»: воно з'являється після оновлення, а ще його можна відкрити в налаштуваннях",
    ],
    changed: [
      "Млин отримав справжні текстури: лопаті крутяться завжди, 3 стадії будівництва",
      "Пекарня: 3 стадії будівництва; поки нічого не печеться, вона стоїть, а під час роботи в печі вогонь і з димаря йде дим",
      "Новий справжній звук бджіл у пасіці",
    ],
  },
  { v: "0.5.x",
    added: [
      "Переробка: млин, пекарня (консервацію відкладено), одним тапом вікно виробництва",
      "6 видів квіткових галявин, склад показує заповненість 274/1000",
      "Меню будівель знизу екрана, інформація (!) про все в магазині, повзунок кількості",
    ],
    changed: [
      "Швидша гра на телефоні: вимкнено дрейф туману, стиснені текстури",
    ],
  },
];
const CHANGE_TYPES = [["added","Додано"], ["changed","Змінено"], ["fixed","Виправлено"], ["removed","Прибрано"]];
function closeChangelog() {
  const old = document.getElementById("news-overlay");
  if (old) old.remove();
}
function showChangelog() {
  closeChangelog();
  const body = CHANGELOG.map((ver, i) =>
    (i ? `<div class="news-ver">Версія ${ver.v}</div>` : "") +
    CHANGE_TYPES.filter(([k]) => ver[k] && ver[k].length).map(([k, name]) =>
      `<img class="news-badge" src="${SPRITES['badge_' + k]}" alt="${name}">
       <ul>${ver[k].map(t => `<li>${t}</li>`).join("")}</ul>`).join("")
  ).join("");
  const ov = document.createElement("div");
  ov.id = "news-overlay";
  ov.innerHTML = `
    <div id="news-card">
      <img id="news-frame" src="${SPRITES['updates_frame']}" alt="Оновлення">
      <div id="news-version">${APP_VERSION}</div>
      <div id="news-body">${body}</div>
      <button id="news-close" type="button" aria-label="Закрити"></button>
    </div>`;
  ov.addEventListener("click", (e) => { if (e.target === ov) closeChangelog(); });
  ov.querySelector("#news-close").onclick = closeChangelog;
  document.body.appendChild(ov);
  try { localStorage.setItem("pf_seen_version", APP_VERSION); } catch (e) {}
}
function maybeShowChangelog() {
  let seen = null; try { seen = localStorage.getItem("pf_seen_version"); } catch (e) {}
  if (seen !== APP_VERSION) showChangelog();
}

// ---------- Звук бджіл: зрізаний запис із плавним затуханням ----------
let _beeAudio = null;
function playBee(mul, maxMs) {
  const src = AUDIO.sfx_bee; if (!src) return;
  try {
    if (_beeAudio) { try { _beeAudio.pause(); } catch (e) {} _beeAudio = null; }
    const vol = Math.min(1, _sfxVol(mul == null ? 0.8 : mul));
    if (vol <= 0) return;
    const a = new Audio(src); a.volume = vol; _beeAudio = a;
    a.play().catch(() => {});
    const fade = 1200;
    setTimeout(() => {
      if (_beeAudio !== a) return;
      fadeAudioTo(a, 0, fade, () => { try { a.pause(); } catch (e) {} if (_beeAudio === a) _beeAudio = null; });
    }, Math.max(500, (maxMs || 6000) - fade));
  } catch (e) {}
}

// ---------- Збереження: експорт / імпорт (перенесення прогресу між версіями гри) ----------
function exportSave() {
  try {
    saveStateNow();
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) { showToast("Ще немає що зберігати"); return; }
    const d = new Date(), p2 = (n) => String(n).padStart(2, "0");
    const stamp = `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}_${p2(d.getHours())}${p2(d.getMinutes())}`;
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([raw], { type: "application/json" }));
    a.download = `pixel-farm-save-${stamp}.json`;
    document.body.appendChild(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 3000);
    showToast("💾 Збереження експортовано у файл");
  } catch (e) { showToast("Не вдалось експортувати збереження"); }
}
function importSave() {
  const inp = document.createElement("input");
  inp.type = "file"; inp.accept = ".json,application/json";
  inp.onchange = () => {
    const f = inp.files && inp.files[0]; if (!f) return;
    const rd = new FileReader();
    rd.onload = () => {
      try {
        const obj = JSON.parse(rd.result);
        if (!obj || !obj.grid || !obj.inventory || typeof obj.coins !== "number") throw new Error("bad");
        if (!confirm("Замінити поточне збереження тим, що у файлі? Поточний прогрес буде втрачено.")) return;
        window._importing = true;               // щоб гра не перезаписала імпортоване при перезавантаженні
        localStorage.setItem(STORAGE_KEY, rd.result);
        location.reload();
      } catch (e) { showToast("Це не схоже на файл збереження гри"); }
    };
    rd.readAsText(f);
  };
  inp.click();
}

// ---------- Переробка: млин, пекарня, консервація ----------
BUILDING_DESC.mill = "Мелe зерно на борошно, а картоплю на крохмаль. Має кілька слотів: можна готувати кілька партій одночасно.";
BUILDING_DESC.bakery = "Пече хліб і пироги з борошна, яєць та гарбузів. Продукція коштує значно дорожче за сировину.";
BUILDING_DESC.mine = "Видобуває камінь, руду, вугілля й рідкісні самоцвіти. Не потребує сировини, лише часу. Згодом тут працюватимуть мешканці.";
BUILDING_DESC.cannery = "Робить консерви, квашену капусту й джем з городини. Довше готується, але дорого продається.";

let prodState = null; // { x, y, timer, sig, delUntil }

function prodBuildingAt(ox, oy) {
  const c = state.grid[oy] && state.grid[oy][ox];
  return (c && c.building && c.building.isOrigin) ? c.building : null;
}
function prodJobs(b) { if (!b.jobs) b.jobs = []; return b.jobs; }
// кількість одночасних партій; згодом сюди додасться вплив працівників
function prodLevel(b) { return b.level || 1; }
function prodSlots(b) {
  const p = BUILDINGS[b.buildingId].production;
  return p.slotsByLevel ? p.slotsByLevel[Math.min(prodLevel(b), p.slotsByLevel.length) - 1] : p.slots;
}

function prodItemHtml(id) {
  const d = getItemDef(id);
  if (!d) return `<span class="pr-i">❓</span>`;
  return `<span class="pr-i">${shopIconHtml(d.itemSprite || d.sprite || d.icon)}</span>`;
}
function prodInputsHtml(r) {
  if (!Object.keys(r.inputs).length) return `<span class="pr-chip ok">Без сировини</span>`;
  return Object.entries(r.inputs).map(([id, n]) => {
    const have = state.inventory[id] || 0;
    return `<span class="pr-chip ${have >= n ? "ok" : "no"}">${prodItemHtml(id)}${have}/${n}</span>`;
  }).join("");
}
function prodOutHtml(r) { return `<span class="pr-chip">${prodItemHtml(r.output.id)}×${r.output.qty}</span>`; }
function prodInputsText(r) {
  return Object.entries(r.inputs).map(([id, n]) => { const d = getItemDef(id); return `${d ? d.name : id} ×${n}`; }).join(" + ") || "без сировини";
}
function prodCanStart(b, r) {
  const jobs = prodJobs(b);
  if (r.minLevel && prodLevel(b) < r.minLevel) return `Потрібна шахта рівня ${r.minLevel}`;
  if (jobs.length >= prodSlots(b)) return "Усі слоти зайняті — дочекайся готовності";
  for (const [id, n] of Object.entries(r.inputs)) {
    if ((state.inventory[id] || 0) < n) { const d = getItemDef(id); return `Не вистачає: ${d ? d.name : id} (треба ${n})`; }
  }
  return null;
}

function prodStart(ox, oy, recipeId) {
  const b = prodBuildingAt(ox, oy);
  if (!b || b.constructing) return false;
  const bdef = BUILDINGS[b.buildingId];
  const r = RECIPES[recipeId];
  if (!r || !bdef.production || !bdef.production.recipes.includes(recipeId)) return false;
  const why = prodCanStart(b, r);
  if (why) { showToast(why); sfx("sfx_out_of_resource"); return false; }
  for (const [id, n] of Object.entries(r.inputs)) state.inventory[id] -= n;
  const now = Date.now();
  prodJobs(b).push({ recipeId, startedAt: now, readyAt: now + growDuration(r.ms) });
  sfx("sfx_menu_click", 0.8);
  showToast(`Запущено: ${r.name} ⏱ ${fmtDur(growDuration(r.ms))}`);
  renderWarehouse(); renderToolbar(); saveState();
  return true;
}

// Забирає готові партії (onlyIdx - лише одну за номером)
function prodCollect(ox, oy, onlyIdx) {
  const b = prodBuildingAt(ox, oy);
  if (!b) return;
  const now = Date.now();
  const jobs = prodJobs(b);
  const cap = getWarehouseCapacity();
  let used = getWarehouseUsed();
  const gains = {}; let xp = 0, full = false;
  const keep = [];
  jobs.forEach((j, i) => {
    const r = RECIPES[j.recipeId];
    const wanted = (onlyIdx == null || onlyIdx === i) && now >= j.readyAt;
    if (!wanted) { keep.push(j); return; }
    const boost = PRODUCE[r.output.id] && PRODUCE[r.output.id].boost;
    if (boost) { applyBoost(boost); gains[r.output.id] = (gains[r.output.id] || 0) + 1; xp += r.xp; return; }
    if (used + r.output.qty > cap) { full = true; keep.push(j); return; }
    state.inventory[r.output.id] = (state.inventory[r.output.id] || 0) + r.output.qty;
    used += r.output.qty;
    gains[r.output.id] = (gains[r.output.id] || 0) + r.output.qty;
    state.stats.made = state.stats.made || {};
    state.stats.made[r.output.id] = (state.stats.made[r.output.id] || 0) + r.output.qty;
    xp += r.xp;
  });
  b.jobs = keep;
  const ids = Object.keys(gains);
  if (ids.length) {
    state.xp += xp;
    sfx("sfx_buy", 0.7);
    showToast("Зібрано: " + ids.map(id => { const d = getItemDef(id); return `${d.name} ${d.icon} ×${gains[id]}`; }).join(", ") + ` · +${xp}xp`);
  } else if (full) {
    showToast("Склад переповнений — спершу продай щось 📦");
  } else {
    showToast("Поки що нічого забирати");
  }
  updateTopBar(); renderWarehouse(); renderToolbar(); checkLevelUp(); forceRenderAllCells(now); saveState();
  if (prodState) renderProduction();
}

function prodSig(b, now) {
  const jobs = b.jobs || [];
  return jobs.map(j => (now >= j.readyAt ? 1 : 0)).join("") + ":" + jobs.length;
}

// Вікно виробництва - це те саме вікно, що й магазин, у тому ж стилі
function openProduction(x, y) {
  const b = prodBuildingAt(x, y);
  if (!b || b.constructing || !BUILDINGS[b.buildingId].production) return;
  closeBuildingMenu();
  if (prodState) clearInterval(prodState.timer);
  prodState = { x, y, timer: null, sig: "", delUntil: 0 };
  shopTab = "production";
  openShop();
  prodState.timer = setInterval(prodLiveTick, 1000);
}
function closeProduction() {
  if (prodState) { clearInterval(prodState.timer); prodState = null; }
}
function renderProduction() { renderShop(); }


function prodUpgrade(x, y) {
  const b = prodBuildingAt(x, y); if (!b) return;
  const bdef = BUILDINGS[b.buildingId]; if (!bdef.levels) return;
  const lv = prodLevel(b), next = bdef.levels[lv];
  if (!next) { showToast("Вже максимальний рівень"); return; }
  if (getLevel() < next.reqLevel) { showToast(`Для прокачки потрібен рівень гравця ${next.reqLevel}`); return; }
  if (state.coins < next.cost) { showToast("Не вистачає монет"); sfx("sfx_out_of_resource"); return; }
  if (!hasMats(next.materials)) { showToast("Потрібно: " + matText(next.materials)); sfx("sfx_out_of_resource"); return; }
  takeMats(next.materials);
  state.coins -= next.cost;
  b.level = lv + 1;
  state.xp += 50 * lv;
  sfx("sfx_buy", 0.9);
  showToast(`${bdef.name} прокачано до рівня ${b.level}! ⛏️`);
  updateTopBar(); renderToolbar(); checkLevelUp(); forceRenderAllCells(Date.now()); saveState();
  renderProduction();
}

function prodShowInfo() {
  if (!prodState) return;
  const { x, y } = prodState;
  const st = bmenuStatus(x, y, Date.now());
  const info = buildingInfo(st.bdef, getBuildingTier(st.bdef));
  st.bdef.production.recipes.forEach(id => { const r = RECIPES[id]; info.lines.push(["⚙️", `${r.name}: ${prodInputsText(r)} → ×${r.output.qty}, ${fmtDur(growDuration(r.ms))}`]); });
  info.lines.push(["♻️", `Знесення повертає ${bmenuRefund(state.grid[y][x])} ${shopCoinImg()} (25% вартості)`]);
  showShopInfo(info);
}

function prodBodyClick(e) {
  if (!prodState) return;
  const el = e.target.closest("[data-act]");
  if (!el) return;
  const { x, y } = prodState;
  const act = el.dataset.act;
  if (act === "start") {
    const b = prodBuildingAt(x, y); const r = RECIPES[el.dataset.id];
    if (b && r && prodStart(x, y, el.dataset.id)) renderProduction();
  }
  else if (act === "collect-one") prodCollect(x, y, parseInt(el.dataset.i, 10));
  else if (act === "collect-all") prodCollect(x, y);
  else if (act === "info") prodShowInfo();
  else if (act === "move") { closeShop(); startMove(x, y); }
  else if (act === "upgrade") prodUpgrade(x, y);
  else if (act === "del") {
    const now = Date.now();
    if (prodState.delUntil > now) {
      closeShop();
      demolishBuildingAt(x, y);
    } else {
      prodState.delUntil = now + 3000;
      renderProduction();
      setTimeout(() => { if (prodState && prodState.delUntil <= Date.now()) renderProduction(); }, 3100);
    }
  }
}

// Малює вміст у тіло вікна магазину (#shop-body)
function prodRenderInto(body, titleEl) {
  const b = prodState && prodBuildingAt(prodState.x, prodState.y);
  if (!b) { closeProduction(); setTimeout(() => { shopTab = "seeds"; renderShop(); }, 0); return; }
  const bdef = BUILDINGS[b.buildingId];
  const now = Date.now();
  const jobs = prodJobs(b), slots = prodSlots(b);
  titleEl.innerHTML = `${uiIc("ui_house", 24)} ${bdef.name}${bdef.levels ? " · рівень " + prodLevel(b) : ""}`;
  body.onclick = prodBodyClick;
  const add = (html) => { const d = document.createElement("div"); d.innerHTML = html.trim(); body.appendChild(d.firstElementChild); };

  add(`<div class="pr-status">Слоти: ${jobs.length}/${slots} · Склад: ${getWarehouseUsed()}/${getWarehouseCapacity()}</div>`);
  if (bdef.levels) {
    const lv = prodLevel(b), nxt = bdef.levels[lv];
    if (nxt) {
      const okLvl = getLevel() >= nxt.reqLevel, okCoin = state.coins >= nxt.cost;
      add(`<div class="shop-row skin-wood sr2 pr-up">
        <div class="sr-top" style="padding-left:0"><div class="sicon">${shopIconHtml(bdef.sprite)}</div>
          <div class="sinfo"><div class="sname">${uiIc("ui_up")} Рівень ${lv + 1}</div><div class="sdetail">Більше слотів${lv + 1 >= 2 ? ", нові ресурси" : ""}. Потрібен рівень гравця ${nxt.reqLevel}.</div></div></div>
        <div class="sr-actions"><button class="buy-btn buy-wide" type="button" data-act="upgrade" ${okLvl && okCoin ? "" : "disabled"}>${okLvl ? "Прокачати" : "🔒 Рівень " + nxt.reqLevel} · ${nxt.cost}<img class="coin-ic" src="${SPRITES['shopui_coin']}"></button></div>
      </div>`);
    } else {
      add(`<div class="pr-tip">⭐ Шахта на максимальному рівні</div>`);
    }
  }
  const readyCount = jobs.filter(j => now >= j.readyAt).length;
  if (jobs.length === 0) {
    add(`<div class="pr-tip">👇 Тапни по рецепту нижче, і виробництво почнеться. Сировина візьметься зі складу, а готове забереш тут.</div>`);
  } else {
    jobs.forEach((j, i) => {
      const r = RECIPES[j.recipeId];
      const done = now >= j.readyAt;
      const pct = done ? 100 : Math.min(100, Math.round((now - j.startedAt) / (j.readyAt - j.startedAt) * 100));
      add(`<div class="shop-row skin-wood sr2 pr-job-row${done ? " ready" : ""}" data-i="${i}">
        <div class="sr-top">
          <div class="sicon">${prodItemHtml(r.output.id)}</div>
          <div class="sinfo"><div class="sname">${r.name} ×${r.output.qty}</div><div class="sdetail pr-left">${done ? "✅ Готово!" : "⏱ " + fmtClock(j.readyAt - now)}</div></div>
        </div>
        <div class="pr-bar"><i style="width:${pct}%"></i></div>
        ${done ? `<div class="sr-actions"><button class="buy-btn buy-wide" type="button" data-act="collect-one" data-i="${i}">Забрати</button></div>` : ""}
      </div>`);
    });
    if (readyCount > 1) add(`<div class="shop-row skin-wood sr2 pr-job-row ready"><div class="sr-actions"><button class="buy-btn buy-wide" type="button" data-act="collect-all">Забрати все (${readyCount})</button></div></div>`);
  }

  add(`<div class="pc-sec">Рецепти</div>`);
  bdef.production.recipes.forEach(id => {
    const r = RECIPES[id];
    const why = prodCanStart(b, r);
    const out = getItemDef(r.output.id);
    add(`<div class="shop-row skin-wood sr2 pr-rec${why ? " cant" : ""}" data-act="start" data-id="${id}">
      <div class="sr-top">
        <div class="sicon">${prodItemHtml(r.output.id)}</div>
        <div class="sinfo"><div class="sname">${r.name}</div><div class="sdetail">⏱ ${fmtDur(growDuration(r.ms))} · ⭐ ${r.xp} · ${out && out.boost ? "діє при зборі" : `Продаж ${out ? out.sellPrice : "?"}<img class="coin-ic" src="${SPRITES['shopui_coin']}">`}</div></div>
      </div>
      <div class="pr-line"><span class="pr-lbl">Треба:</span>${prodInputsHtml(r)}</div>
      <div class="pr-line"><span class="pr-lbl">Вийде:</span>${prodOutHtml(r)}</div>
      <div class="sr-actions"><button class="buy-btn buy-wide" type="button" data-act="start" data-id="${id}" ${why ? "disabled" : ""}>${why ? (why.indexOf("Потрібна шахта") === 0 ? "🔒 " + why : jobs.length >= slots ? "Слоти зайняті" : "Не вистачає сировини") : "▶ Запустити"}</button></div>
    </div>`);
  });

  const refund = bmenuRefund(state.grid[prodState.y][prodState.x]);
  const confirming = prodState.delUntil > now;
  add(`<div class="pr-foot">
    <button class="buy5-btn" type="button" data-act="info">${uiIc("u_scroll")} Про будівлю</button>
    <button class="buy5-btn" type="button" data-act="move">${uiIc("ui_tools")} Перенести</button>
    <button class="buy5-btn pr-del${confirming ? " sure" : ""}" type="button" data-act="del">${confirming ? `Точно? +${refund}🪙` : "🗑 Знести"}</button>
  </div>`);
  prodState.sig = prodSig(b, now);
}

function prodLiveTick() {
  if (!prodState) return;
  const b = prodBuildingAt(prodState.x, prodState.y);
  if (!b) { closeProduction(); return; }
  const now = Date.now();
  if (prodSig(b, now) !== prodState.sig) { renderProduction(); return; }
  document.querySelectorAll("#shop-body .pr-job-row[data-i]").forEach(el => {
    const j = (b.jobs || [])[parseInt(el.dataset.i, 10)];
    if (!j) return;
    const pct = Math.min(100, Math.round((now - j.startedAt) / (j.readyAt - j.startedAt) * 100));
    const bar = el.querySelector(".pr-bar i"); if (bar) bar.style.width = pct + "%";
    const left = el.querySelector(".pr-left"); if (left) left.textContent = "⏱ " + fmtClock(j.readyAt - now);
  });
}

function renderShop() {
  const level = getLevel();
  const utilityTitles = { stats: `${uiIc("ui_chartup", 22)} Статистика`, settings: `${uiIc("ui_gear", 22)} Налаштування`, quests: `${uiIc("u_scroll", 22)} Завдання`, production: `${uiIc("ui_tools", 22)} Виробництво` };
  const titleEl = document.getElementById("shop-title");
  const tabsEl = document.getElementById("shop-tabs");
  const isUtility = utilityTitles.hasOwnProperty(shopTab);
  tabsEl.style.display = isUtility ? "none" : "";
  titleEl.innerHTML = isUtility ? utilityTitles[shopTab] : `${uiIc("ui_bag", 24)} Магазин`;
  document.getElementById("shop-header").classList.toggle("skin-wood", !isUtility);
  document.getElementById("shop-modal").classList.toggle("utility-modal", isUtility);
  document.getElementById("shop-modal").classList.toggle("prod-modal", shopTab === "production");
  tabsEl.innerHTML = "";
  const tabList = [["seeds",`${uiIc("ui_sprout", 18)} Насіння`], ["animals",`${uiIc("ui_paw", 18)} Тварини`], ["build",`${uiIc("ui_house", 18)} Будівлі`]];
  tabList.forEach(([id,label]) => {
    const b = document.createElement("button");
    const active = shopTab === id;
    const isSell = id === "sell";
    b.className = "shop-tab skin-wood" + (active ? " active" : "") + (isSell ? " shop-tab-sell" : "");
    b.innerHTML = label;
    b.onclick = () => setShopTab(id);
    tabsEl.appendChild(b);
  });

  const body = document.getElementById("shop-body");
  // зберігаємо прокрутку при перемальовуванні (наприклад після покупки), але на новій вкладці - з початку
  const keepScroll = (_lastShopTabRendered === shopTab) ? body.scrollTop : 0;
  _lastShopTabRendered = shopTab;
  body.innerHTML = "";
  body.onclick = null;
  setTimeout(() => { body.scrollTop = keepScroll; }, 0);

  function row({ spriteOrIcon, name, detail, price, canAfford, onBuy, buyLabel, onBuyMax, qty, locked, lockLevel, info }) {
    const r = document.createElement("div");
    r.className = "shop-row skin-wood sr2" + (locked ? " locked" : "");
    r.innerHTML = `
      <button class="info-btn" type="button" aria-label="Інформація">!</button>
      <div class="sr-top">
        <div class="sicon">${shopIconHtml(spriteOrIcon)}</div>
        <div class="sinfo">
          <div class="sname">${name}</div>
          <div class="sdetail">${locked ? `🔒 Відкриється на рівні ${lockLevel}` : (detail || "")}</div>
        </div>
      </div>
    `;
    r.querySelector(".info-btn").onclick = (e) => { e.stopPropagation(); if (info) showShopInfo(info); };

    if (!locked) {
      if (qty) {
        // повзунок кількості 1..999
        let n = Math.max(1, Math.min(999, shopQtyMap[qty.key] || 1));
        const qrow = document.createElement("div");
        qrow.className = "sr-qty";
        const minus = document.createElement("button");
        minus.type = "button"; minus.className = "qty-step"; minus.textContent = "−";
        const plus = document.createElement("button");
        plus.type = "button"; plus.className = "qty-step"; plus.textContent = "+";
        const slider = document.createElement("input");
        slider.type = "range"; slider.min = "1"; slider.max = "999"; slider.step = "1"; slider.value = String(n);
        qrow.appendChild(minus); qrow.appendChild(slider); qrow.appendChild(plus);
        r.appendChild(qrow);

        const acts = document.createElement("div");
        acts.className = "sr-actions";
        const label = document.createElement("div");
        label.className = "qty-label";
        const buyBtn = document.createElement("button");
        buyBtn.type = "button"; buyBtn.className = "buy-btn buy-wide";
        const refresh = () => {
          shopQtyMap[qty.key] = n;
          slider.value = String(n);
          label.textContent = "×" + n;
          const total = n * qty.unit;
          buyBtn.innerHTML = `Купити · ${total}<img class="coin-ic" src="${SPRITES['shopui_coin']}">`;
          buyBtn.disabled = state.coins < total;
        };
        slider.addEventListener("input", () => { n = parseInt(slider.value, 10) || 1; refresh(); });
        minus.onclick = () => { n = Math.max(1, n - 1); refresh(); };
        plus.onclick = () => { n = Math.min(999, n + 1); refresh(); };
        buyBtn.onclick = () => { qty.onBuyQty(n); };
        acts.appendChild(label); acts.appendChild(buyBtn);
        r.appendChild(acts);
        refresh();
      } else {
        const acts = document.createElement("div");
        acts.className = "sr-actions";
        if (onBuyMax) {
          const bMax = document.createElement("button");
          bMax.type = "button"; bMax.className = "buy5-btn";
          bMax.textContent = "Макс";
          bMax.onclick = onBuyMax;
          acts.appendChild(bMax);
        }
        const b = document.createElement("button");
        b.type = "button"; b.className = "buy-btn buy-wide";
        b.disabled = !canAfford;
        b.innerHTML = `${buyLabel} · ${price}<img class="coin-ic" src="${SPRITES['shopui_coin']}">`;
        b.onclick = onBuy;
        acts.appendChild(b);
        r.appendChild(acts);
      }
    }
    body.appendChild(r);
  }

  if (shopTab === "seeds") {
    Object.values(CROPS).filter(crop => !crop.traderOnly).forEach(crop => {
      const locked = crop.unlockLevel > level;
      row({
        spriteOrIcon: crop.itemSprite || crop.icon, name: crop.name,
        detail: `Ріст: ${Math.round(crop.growMs/60000)} хв · Насіння: ${crop.seedCost} 🪙`,
        qty: { key: "seed_" + crop.id, unit: crop.seedCost, onBuyQty: (n) => { buySeeds(crop.id, n); } },
        locked, lockLevel: crop.unlockLevel, info: cropInfo(crop),
      });
    });
  } else if (shopTab === "animals") {
    Object.values(ANIMALS).forEach(animal => {
      const locked = animal.unlockLevel > level;
      const homeBuilding = Object.values(BUILDINGS).find(b => b.animalType === animal.id);
      row({
        spriteOrIcon: animal.spriteIcon || animal.icon, name: animal.name,
        detail: homeBuilding ? `Потрібен: ${homeBuilding.name}` : "",
        price: animal.cost, canAfford: state.coins >= animal.cost,
        onBuy: () => { buyAnimal(animal.id); }, buyLabel: "Купити",
        onBuyMax: () => { buyAnimalMax(animal.id); },
        locked, lockLevel: animal.unlockLevel, info: animalInfo(animal, homeBuilding),
      });
    });
    [FEEDS.chicken_feed, FEEDS.pig_feed, FEEDS.chicken_feed_2x, FEEDS.pig_feed_2x].forEach(feed => {
      row({
        spriteOrIcon: feed.icon, name: feed.name,
        detail: `У тебе: ${state.feed[feed.id] || 0} шт. · ${feed.cost} 🪙 за 1 шт.`,
        qty: { key: "feed_" + feed.id, unit: feed.cost, onBuyQty: (n) => { buyFeed(feed.id, n); } },
        locked: false, info: feedInfo(feed),
      });
    });
  } else if (shopTab === "build") {
    Object.values(BUILDINGS).forEach(b => {
      if (b.hidden) return;
      const tier = getBuildingTier(b);
      const locked = tier.unlockLevel > level;
      const builtCount = b.maxCount != null ? countBuildingsOfType(b.id) : null;
      const atLimit = b.maxCount != null && builtCount >= b.maxCount;
      const slotsDetail = b.slots ? `Слотів для тварин: ${b.slots}`
        : b.capacityBonus ? `+${b.capacityBonus} місткості складу · Будівництво: ${Math.round(growDuration(b.buildMs)/60000)} хв`
        : b.production ? `Виробництво · слотів: ${b.production.slots} · будівництво ${Math.round(growDuration(b.buildMs)/60000)} хв`
        : "Декоративна / службова";
      const limitDetail = b.maxCount != null ? ` · ${builtCount}/${b.maxCount}` : "";
      row({
        spriteOrIcon: b.sprite || (b.spriteVariants && b.spriteVariants[0]) || b.icon, name: b.name,
        detail: slotsDetail + limitDetail + (b.materials ? " · " + matText(b.materials) : ""),
        price: tier.cost, canAfford: state.coins >= tier.cost && !atLimit,
        onBuy: () => {
          if (atLimit) { showToast(`Ліміт досягнуто: максимум ${b.maxCount} (${b.name})`); return; }
          selectTool(`build:${b.id}`); closeShop(); showToast(`Обрано: ${b.name} — клікни по травʼяній клітинці`);
        },
        buyLabel: atLimit ? "Ліміт" : "Будувати",
        locked, lockLevel: tier.unlockLevel, info: buildingInfo(b, tier),
      });
    });
  } else if (shopTab === "production") {
    prodRenderInto(body, titleEl);
  } else if (shopTab === "sell") {
    const items = Object.entries(state.inventory).filter(([,c]) => c > 0);
    if (items.length === 0) {
      body.innerHTML = `<div id="shop-empty">Інвентар порожній. Зберіть яйця, молоко тощо від тварин.</div>`;
      return;
    }
    items.forEach(([itemId, count]) => {
      const def = PRODUCE[itemId];
      const r = document.createElement("div");
      r.className = "shop-row skin-wood";
      const iconHtml = SPRITES[def.sprite]
        ? `<img src="${SPRITES[def.sprite]}" style="width:100%;height:100%;object-fit:contain;">`
        : `<span style="font-size: 20.8px">${def.icon}</span>`;
      r.innerHTML = `
        <div class="sicon">${iconHtml}</div>
        <div class="sinfo">
          <div class="sname">${def.name} x${count}</div>
          <div class="sdetail">${def.sellPrice}<img class="coin-ic" src="${SPRITES['shopui_coin']}"> за од.</div>
        </div>
      `;
      const b = document.createElement("button");
      b.className = "sell-btn";
      b.innerHTML = `Продати все (${count*def.sellPrice}<img class="coin-ic" src="${SPRITES['shopui_coin']}">)`;
      b.onclick = () => { sellAllOf(itemId); };
      r.appendChild(b);
      body.appendChild(r);
    });
  } else if (shopTab === "stats") {
    // живі підрахунки прямо по сітці - будівлі рахуємо тільки origin-клітинки, щоб не задвоїти
    let liveAnimals = 0, liveBuildings = 0, liveCropsGrowing = 0;
    for (let y = 0; y < state.grid.length; y++) {
      for (let x = 0; x < state.grid[y].length; x++) {
        const c = state.grid[y][x];
        if (c.animalSlots) liveAnimals += c.animalSlots.length;
        if (c.building && c.building.isOrigin) liveBuildings += 1;
        if (c.plant) liveCropsGrowing += 1;
      }
    }
    const dayMs = DAY_LENGTH_MIN * 60 * 1000;
    const dayCount = 1 + Math.floor((Date.now() - (state.dayStartedAt || Date.now())) / dayMs);
    const totalPlayMinutes = dayCount * DAY_LENGTH_MIN;
    const totalPlayHours = totalPlayMinutes / 60;
    const timeLabel = `${Math.round(totalPlayHours)} год`;
    const rows = [
      ["🏆", "Рівень", getLevel()],
      ["📅", "Ігровий день", dayCount],
      ["⏱️", "Час", timeLabel],
      ["🪙", "Монет зараз", state.coins],
      ["💰", "Всього зароблено монет", state.stats.coinsEarnedTotal],
      ["🌾", "Врожаю зібрано (всього)", state.stats.cropsHarvested],
      ["🥚", "Продукції тварин зібрано (всього)", state.stats.produceCollected],
      ["🌱", "Росте зараз на фермі", liveCropsGrowing],
      ["🐔", "Тварин зараз на фермі", liveAnimals],
      ["🏠", "Будівель зведено", liveBuildings],
    ];
    const wrap = document.createElement("div");
    wrap.style.padding = "4px 4px";
    rows.forEach(([icon, label, value]) => {
      const r = document.createElement("div");
      r.className = "shop-row skin-wood";
      r.innerHTML = `
        <div class="sicon"><span style="font-size: 17.6px">${icon}</span></div>
        <div class="sinfo"><div class="sname">${label}</div></div>
        <div style="font-weight:bold;color:var(--text-dark);font-size: 12px;">${value}</div>
      `;
      wrap.appendChild(r);
    });
    body.appendChild(wrap);
  } else if (shopTab === "settings") {
    const wrap = document.createElement("div");
    wrap.style.padding = "8px 4px";
    const tools = document.createElement("div");
    tools.style.cssText = "display:flex;gap:8px;margin-bottom:16px";
    tools.innerHTML = `<button class="buy-btn" type="button" style="flex:1;font-size:10px" data-x="editor">🛠 Редактор світу</button><button class="buy-btn" type="button" style="flex:1;font-size:10px" data-x="news">📋 Що нового</button>`;
    tools.querySelector('[data-x="editor"]').onclick = () => { closeShop(); openEditor(); };
    tools.querySelector('[data-x="news"]').onclick = () => showChangelog();
    wrap.appendChild(tools);
    const io = document.createElement("div");
    io.style.cssText = "display:flex;gap:8px;margin:-6px 0 16px";
    io.innerHTML = `<button class="buy-btn" type="button" style="flex:1;font-size:9px" data-x="exp">💾 Експорт збереження</button><button class="buy-btn" type="button" style="flex:1;font-size:9px" data-x="imp">📥 Імпорт збереження</button>`;
    io.querySelector('[data-x="exp"]').onclick = exportSave;
    io.querySelector('[data-x="imp"]').onclick = importSave;
    wrap.appendChild(io);

    const speedTitle = document.createElement("div");
    speedTitle.className = "sname";
    speedTitle.style.marginBottom = "6px";
    speedTitle.textContent = "Швидкість гри";
    wrap.appendChild(speedTitle);

    const speedDetail = document.createElement("div");
    speedDetail.className = "sdetail";
    speedDetail.style.marginBottom = "12px";
    speedDetail.textContent = "Впливає на швидкість росту рослин і виробництва тварин.";
    wrap.appendChild(speedDetail);

    const speedRow = document.createElement("div");
    speedRow.style.display = "flex";
    speedRow.style.gap = "10px";
    [1, 2, 5].forEach(sp => {
      const b = document.createElement("button");
      b.className = "buy-btn";
      b.style.flex = "1";
      b.textContent = sp + "x";
      if (state.gameSpeed === sp) { b.style.background = "var(--accent)"; b.style.opacity = "1"; }
      else { b.style.opacity = "0.55"; }
      b.onclick = () => { state.gameSpeed = sp; saveState(); renderShop(); };
      speedRow.appendChild(b);
    });
    wrap.appendChild(speedRow);

    // ---- Звук ----
    const soundTitle = document.createElement("div");
    soundTitle.className = "sdetail";
    soundTitle.style.marginTop = "18px";
    soundTitle.style.marginBottom = "8px";
    soundTitle.textContent = "🔊 Звук і музика";
    wrap.appendChild(soundTitle);

    function makeVolumeRow(label, storageKey, defaultVal, applyFn) {
      const row = document.createElement("div");
      row.style.display = "flex";
      row.style.alignItems = "center";
      row.style.gap = "10px";
      row.style.marginBottom = "10px";

      const savedMuted = localStorage.getItem(storageKey + "_muted") === "1";
      const savedVal = parseInt(localStorage.getItem(storageKey) || defaultVal, 10);

      const muteBtn = document.createElement("button");
      muteBtn.className = "mute-toggle-btn";
      muteBtn.textContent = savedMuted ? "🔇" : "🔊";
      if (savedMuted) muteBtn.classList.add("muted");

      const nameSpan = document.createElement("span");
      nameSpan.style.minWidth = "62px";
      nameSpan.style.fontSize = "0.85em";
      nameSpan.textContent = label;

      const slider = document.createElement("input");
      slider.type = "range"; slider.min = "0"; slider.max = "100"; slider.value = savedVal;
      slider.style.flex = "1"; slider.style.accentColor = "#c9922f"; slider.style.cursor = "pointer";
      slider.disabled = savedMuted;

      const valSpan = document.createElement("span");
      valSpan.style.minWidth = "34px"; valSpan.style.textAlign = "right"; valSpan.style.fontSize = "0.85em";
      valSpan.textContent = savedVal + "%";

      applyFn(savedMuted ? 0 : savedVal / 100, savedMuted);

      slider.addEventListener("input", () => {
        const v = parseInt(slider.value, 10);
        valSpan.textContent = v + "%";
        localStorage.setItem(storageKey, String(v));
        applyFn(v / 100, muteBtn.classList.contains("muted"));
        if (typeof refreshLoopVolumes === "function") refreshLoopVolumes();
      });
      muteBtn.addEventListener("click", () => {
        const nowMuted = !muteBtn.classList.contains("muted");
        muteBtn.classList.toggle("muted", nowMuted);
        muteBtn.textContent = nowMuted ? "🔇" : "🔊";
        slider.disabled = nowMuted;
        localStorage.setItem(storageKey + "_muted", nowMuted ? "1" : "0");
        applyFn(nowMuted ? 0 : parseInt(slider.value, 10) / 100, nowMuted);
        if (typeof refreshLoopVolumes === "function") refreshLoopVolumes();
      });

      row.appendChild(muteBtn); row.appendChild(nameSpan); row.appendChild(slider); row.appendChild(valSpan);
      return row;
    }

    wrap.appendChild(makeVolumeRow("Музика", "td_music_vol", "50", (v, muted) => {
      window.gameMusicVolume = v;
      window.gameMusicMuted = muted;
      if (typeof refreshLoopVolumes === "function") refreshLoopVolumes();
    }));
    wrap.appendChild(makeVolumeRow("Звук", "td_sfx_vol", "50", (v, muted) => {
      window.gameSfxVolume = v;
      window.gameSfxMuted = muted;
    }));

    // ---- Чит-панель (для тестування) ----
    const cheatTitle = document.createElement("div");
    cheatTitle.className = "sdetail";
    cheatTitle.style.marginTop = "18px";
    cheatTitle.style.marginBottom = "8px";
    cheatTitle.textContent = "🛠️ Чити (для тестування)";
    wrap.appendChild(cheatTitle);

    const cheatRow1 = document.createElement("div");
    cheatRow1.style.display = "flex";
    cheatRow1.style.gap = "10px";
    cheatRow1.style.marginBottom = "10px";

    const addLevelsBtn = document.createElement("button");
    addLevelsBtn.className = "buy-btn";
    addLevelsBtn.style.flex = "1";
    addLevelsBtn.style.fontSize = "8px";
    addLevelsBtn.style.padding = "7.2px 11.2px";
    addLevelsBtn.textContent = "+5 рівнів";
    addLevelsBtn.onclick = () => {
      const cur = getLevel();
      state.xp = xpForLevel(cur + 5);
      saveState();
      updateTopBar();
      checkLevelUp();
      showToast("+5 рівнів (чит)");
    };
    cheatRow1.appendChild(addLevelsBtn);

    wrap.appendChild(cheatRow1);

    const cheatRow2 = document.createElement("div");
    cheatRow2.style.display = "flex";
    cheatRow2.style.gap = "10px";

    wrap.appendChild(cheatRow2);

    const cheatRow3 = document.createElement("div");
    cheatRow3.style.display = "flex";
    cheatRow3.style.gap = "10px";
    cheatRow3.style.marginTop = "10px";
    const addCrystalsBtn = document.createElement("button");
    addCrystalsBtn.className = "buy-btn";
    addCrystalsBtn.style.flex = "1";
    addCrystalsBtn.style.fontSize = "8px";
    addCrystalsBtn.style.padding = "7.2px 11.2px";
    addCrystalsBtn.textContent = "💎 +50 кристалів";
    addCrystalsBtn.onclick = () => {
      state.crystals = (state.crystals || 0) + 50;
      updateTopBar();
      saveState();
      showToast("+50 кристалів (чит)");
    };
    cheatRow3.appendChild(addCrystalsBtn);
    wrap.appendChild(cheatRow3);

    body.appendChild(wrap);
  } else if (shopTab === "quests") {
    const list = document.createElement("div");
    list.className = "quest-list";
    QUEST_DEFS.forEach(def => {
      const claimed = state.quests.claimed.includes(def.id);
      const progress = Math.min(def.get(state), def.target);
      const pct = Math.round((progress / def.target) * 100);
      const ready = progress >= def.target && !claimed;
      const item = document.createElement("div");
      item.className = "quest-row" + (claimed ? " quest-done" : "");
      item.innerHTML = `
        <div class="qicon">${SPRITES[def.icon] || SPRITES[INFO_ICONS[def.icon]] ? `<img src="${SPRITES[def.icon] || SPRITES[INFO_ICONS[def.icon]]}" width="30" height="30" style="object-fit:contain" alt="">` : def.icon}</div>
        <div class="qinfo">
          ${def.diff != null ? `<div class="qdiff qdiff-${def.diff}">${["Легке", "Середнє", "Важке", "Дуже важке"][def.diff]}</div>` : ""}
          <div class="qtitle">${def.title}</div>
          <div class="qbar"><div class="qbar-fill" style="width:${pct}%"></div></div>
          <div class="qprogress">${claimed ? "Отримано ✅" : `${progress} / ${def.target}`}</div>
        </div>
        <div class="qreward">
          ${claimed
            ? `<span class="qreward-done">✓</span>`
            : `<button class="qclaim-btn" ${ready ? "" : "disabled"}>+${def.reward}🪙${def.crystals ? `<br>+${def.crystals}💎` : ""}</button>`}
        </div>`;
      if (ready) item.querySelector(".qclaim-btn").onclick = () => claimQuest(def.id);
      list.appendChild(item);
    });
    body.innerHTML = "";
    body.appendChild(list);
  }
}

function buyFromTrader(cropId) {
  const crop = CROPS[cropId];
  if (!crop || !crop.traderOnly) return;
  if (!state.traderPurchased) state.traderPurchased = {};
  if (state.traderPurchased[cropId]) { showToast("Вже куплено в цього торговця"); return; }
  const bundle = crop.traderBundle || 25;
  const price = crop.traderPrice || (crop.seedCost * bundle);
  if (state.coins < price) { showToast("Не вистачає монет 🪙"); return; }
  state.coins -= price;
  state.seeds[cropId] = (state.seeds[cropId] || 0) + bundle;
  state.traderPurchased[cropId] = true;
  showToast(`Куплено у торговця: ${crop.name} x${bundle}`);
  updateTopBar(); renderToolbar(); renderShop(); saveState();
}

/* ================= ПОВНОЕКРАННЕ ВІКНО ТОРГОВЦЯ ================= */
const TRADER_ITEMS = {
  corn:      { name: "Кукурудза",     get price(){ return CROPS.corn.traderPrice; },      get bundle(){ return CROPS.corn.traderBundle; } },
  sunflower: { name: "Соняшник",      get price(){ return CROPS.sunflower.traderPrice; }, get bundle(){ return CROPS.sunflower.traderBundle; } },
  double:    { name: "Корм 2х (свиня)", get price(){ return FEEDS.pig_feed_2x.traderPrice; }, get bundle(){ return FEEDS.pig_feed_2x.traderBundle; } },
};
let traderPendingId = null;

function openTraderShop() {
  const overlay = document.getElementById("trader-shop-overlay");
  document.getElementById("trader-scene").src = SPRITES["trader_scene_default"];
  document.getElementById("trader-gold-amt").textContent = state.coins;
  overlay.classList.add("show");
  document.getElementById("viewport").classList.add("trader-blur");
  document.getElementById("trader-confirm-overlay").classList.remove("show");
  document.getElementById("trader-buy-hint").classList.remove("show");
  traderPendingId = null;
}
function closeTraderShop() {
  document.getElementById("trader-shop-overlay").classList.remove("show");
  document.getElementById("viewport").classList.remove("trader-blur");
}
function traderItemBought(id) {
  return !!(state.traderPurchased && state.traderPurchased[id]);
}
function showTraderToast(msg) {
  const t = document.getElementById("trader-toast");
  t.textContent = msg;
  t.classList.add("show");
  setTimeout(() => t.classList.remove("show"), 1600);
}
function buyTraderItem(id) {
  const item = TRADER_ITEMS[id];
  if (!item) return;
  if (!state.traderPurchased) state.traderPurchased = {};
  if (traderItemBought(id)) return;
  if (state.coins < item.price) { showTraderToast("Не вистачає монет 🪙"); return; }
  state.coins -= item.price;
  state.traderPurchased[id] = true;
  if (id === "corn" || id === "sunflower") {
    const crop = CROPS[id];
    state.seeds[id] = (state.seeds[id] || 0) + crop.traderBundle;
    showTraderToast(`Куплено: ${crop.name} x${crop.traderBundle}`);
  } else if (id === "double") {
    state.feed.pig_feed_2x = (state.feed.pig_feed_2x || 0) + FEEDS.pig_feed_2x.traderBundle;
    showTraderToast(`Куплено: Корм 2х (свиня) x${FEEDS.pig_feed_2x.traderBundle}`);
  }
  updateTopBar(); renderToolbar();
  document.getElementById("trader-gold-amt").textContent = state.coins;
  sfxRandom(['sfx_trader_buy_1', 'sfx_trader_buy_2', 'sfx_trader_buy_3']);
  saveState();
}

function initTraderShopUI() {
  const scene = document.getElementById("trader-scene");
  const hint = document.getElementById("trader-buy-hint");
  const confirmOverlay = document.getElementById("trader-confirm-overlay");
  const confirmName = document.getElementById("trader-confirm-name");
  const confirmPrice = document.getElementById("trader-confirm-price");

  document.getElementById("trader-shop-close").addEventListener("click", closeTraderShop);
  document.getElementById("trader-shop-overlay").addEventListener("click", (e) => {
    if (e.target.id === "trader-shop-overlay") closeTraderShop();
  });

  document.querySelectorAll(".trader-zone").forEach(zone => {
    const id = zone.dataset.id;
    const item = TRADER_ITEMS[id];
    zone.addEventListener("mouseenter", () => {
      if (traderItemBought(id)) return;
      scene.src = SPRITES["trader_scene_" + id];
      hint.textContent = `Купити за ${item.price} монет`;
      hint.classList.add("show");
    });
    zone.addEventListener("mouseleave", () => {
      scene.src = SPRITES["trader_scene_default"];
      hint.classList.remove("show");
    });
    zone.addEventListener("touchstart", () => {
      if (traderItemBought(id)) return;
      scene.src = SPRITES["trader_scene_" + id];
    }, { passive: true });
    zone.addEventListener("click", () => {
      if (traderItemBought(id)) { showTraderToast("Вже куплено в цього торговця"); return; }
      traderPendingId = id;
      scene.src = SPRITES["trader_scene_" + id];
      confirmName.textContent = item.name;
      confirmPrice.textContent = `${item.price} монет`;
      confirmOverlay.classList.add("show");
    });
  });

  document.getElementById("trader-confirm-yes").addEventListener("click", () => {
    if (traderPendingId) buyTraderItem(traderPendingId);
    confirmOverlay.classList.remove("show");
    traderPendingId = null;
  });
  document.getElementById("trader-confirm-no").addEventListener("click", () => {
    confirmOverlay.classList.remove("show");
    traderPendingId = null;
  });
}

function buySeeds(cropId, amount) {
  const crop = CROPS[cropId];
  const cost = crop.seedCost * amount;
  if (state.coins < cost) { showToast("Не вистачає монет 🪙"); return; }
  state.coins -= cost;
  state.seeds[cropId] = (state.seeds[cropId] || 0) + amount;
  showToast(`Куплено насіння: ${crop.name} x${amount}`);
  sfx('sfx_buy');
  updateTopBar(); renderToolbar(); renderShop(); saveState();
}

function getBuildingTier(bdef) {
  // для звичайних будівель (без tiers) - просто повертає їхні статичні cost/unlockLevel
  if (!bdef.tiers) return { cost: bdef.cost, unlockLevel: bdef.unlockLevel };
  const built = countBuildingsOfType(bdef.id);
  if (built >= bdef.tiers.length) return bdef.tiers[bdef.tiers.length - 1];
  return bdef.tiers[built];
}

function countFlowersNear(originX, originY, size, radius) {
  radius = radius || 3;
  let count = 0;
  const minX = originX - radius, maxX = originX + size.w - 1 + radius;
  const minY = originY - radius, maxY = originY + size.h - 1 + radius;
  for (let y = Math.max(0, minY); y <= Math.min(GRID_SIZE - 1, maxY); y++) {
    for (let x = Math.max(0, minX); x <= Math.min(GRID_SIZE - 1, maxX); x++) {
      const c = state.grid[y][x];
      if (c.building && c.building.isOrigin && c.building.buildingId === "flowerpatch") count++;
    }
  }
  return count;
}

function beeProduceMs(originX, originY) {
  const flowers = countFlowersNear(originX, originY, BUILDINGS.apiary.size, 3);
  if (flowers >= 2) return 40 * 60 * 1000;
  if (flowers === 1) return 60 * 60 * 1000;
  return null;
}

function countBuildingsOfType(buildId) {
  let count = 0;
  for (let y = 0; y < state.grid.length; y++) {
    for (let x = 0; x < state.grid[y].length; x++) {
      const c = state.grid[y][x];
      if (c.building && c.building.isOrigin && c.building.buildingId === buildId) count++;
    }
  }
  return count;
}

function feedAnimalsInCell(cell, now) {
  let fedCount = 0;
  const missingFeed = new Set();
  for (const animal of cell.animalSlots) {
    if (!animal.hungry) continue;
    const adef = ANIMALS[animal.type];
    const regularFeedId = animal.type === "chicken" ? "chicken_feed" : "pig_feed";
    const boostFeedId = animal.type === "chicken" ? "chicken_feed_2x" : "pig_feed_2x";
    const activeFeed = FEEDS[state.activeFeedId];
    let useFeedId = null;
    if (activeFeed && activeFeed.animalType === animal.type && state.feed[activeFeed.id] > 0) {
      useFeedId = activeFeed.id;
    } else if (state.feed[regularFeedId] > 0) {
      useFeedId = regularFeedId;
    } else if (state.feed[boostFeedId] > 0) {
      useFeedId = boostFeedId;
    }
    if (useFeedId) {
      state.feed[useFeedId]--;
      animal.hungry = false;
      animal.cycleStart = now;
      animal.speedBoost = (useFeedId === boostFeedId);
      fedCount++;
    } else {
      missingFeed.add(adef.name);
    }
  }
  return { fedCount, missingFeed };
}

function buyFeed(feedId, amount) {
  const feed = FEEDS[feedId];
  if (!feed) return;
  const cost = feed.cost * amount;
  if (state.coins < cost) { showToast("Не вистачає монет 🪙"); return; }
  state.coins -= cost;
  state.feed[feedId] = (state.feed[feedId] || 0) + amount;
  showToast(`Куплено: ${feed.name} x${amount}`);
  sfx('sfx_buy');
  updateTopBar(); renderShop(); saveState();
}

function makeAnimalSlot(type, now) {
  const adef = ANIMALS[type];
  const noFeed = adef && adef.noFeed;
  return { type, bornAt: now, hungry: !noFeed, cycleStart: noFeed ? now : null, stageIdx: 0, speedBoost: false, walkPhase: Math.random() * 1000 };
}

function buyAnimal(animalTypeId) {
  const adef = ANIMALS[animalTypeId];
  if (state.coins < adef.cost) { showToast("Не вистачає монет 🪙"); return; }
  let placed = false;
  const now = Date.now();
  for (let y = 0; y < GRID_SIZE && !placed; y++) {
    for (let x = 0; x < GRID_SIZE && !placed; x++) {
      const cell = state.grid[y][x];
      if (cell.building && cell.building.isOrigin) {
        const bdef = BUILDINGS[cell.building.buildingId];
        const maxSlots = bdef.slots || 1;
        if (bdef.animalType === animalTypeId && cell.animalSlots.length < maxSlots) {
          cell.animalSlots.push(makeAnimalSlot(animalTypeId, now));
          placed = true;
        }
      }
    }
  }
  if (!placed) { showToast(`Потрібна вільна будівля для: ${adef.name}`); return; }
  state.stats.animalsBought = (state.stats.animalsBought || 0) + 1;
  state.coins -= adef.cost;
  state.xp += adef.xp;
  showToast(`Куплено: ${adef.name} ${adef.icon}`);
  sfx('sfx_buy');
  updateTopBar(); forceRenderAllCells(Date.now()); checkLevelUp(); saveState();
}

function buyAnimalMax(animalTypeId) {
  const adef = ANIMALS[animalTypeId];
  const now = Date.now();
  const freeCells = [];
  for (let y = 0; y < GRID_SIZE; y++) {
    for (let x = 0; x < GRID_SIZE; x++) {
      const cell = state.grid[y][x];
      if (cell.building && cell.building.isOrigin) {
        const bdef = BUILDINGS[cell.building.buildingId];
        if (bdef.animalType === animalTypeId) {
          const maxSlots = bdef.slots || 1;
          const free = maxSlots - cell.animalSlots.length;
          for (let i = 0; i < free; i++) freeCells.push(cell);
        }
      }
    }
  }
  if (freeCells.length === 0) { showToast(`Немає вільного місця для: ${adef.name}`); return; }
  const affordable = Math.floor(state.coins / adef.cost);
  if (affordable <= 0) { showToast("Не вистачає монет 🪙"); return; }
  const buyCount = Math.min(freeCells.length, affordable);
  for (let i = 0; i < buyCount; i++) {
    freeCells[i].animalSlots.push(makeAnimalSlot(animalTypeId, now));
    state.coins -= adef.cost;
    state.stats.animalsBought = (state.stats.animalsBought || 0) + 1;
    state.xp += adef.xp;
  }
  showToast(`Куплено ${buyCount}x ${adef.name} ${adef.icon}`);
  sfx('sfx_buy');
  updateTopBar(); forceRenderAllCells(Date.now()); checkLevelUp(); renderShop(); saveState();
}

function openWarehouse() {
  const overlay = document.getElementById("warehouse-overlay");
  const box = document.getElementById("warehouse-box");
  box.style.backgroundImage = `url(${SPRITES['warehouse_frame']})`;
  overlay.classList.add("show");
  renderWarehouse();
}
function closeWarehouse() {
  document.getElementById("warehouse-overlay").classList.remove("show");
}
function renderWarehouse() {
  const grid = document.getElementById("warehouse-grid");
  if (!grid) return;
  const capEl = document.getElementById("warehouse-capacity");
  if (capEl) {
    const used = getWarehouseUsed(), cap = getWarehouseCapacity();
    capEl.textContent = `${used} / ${cap}`;
    capEl.style.color = used >= cap ? "#ff8a7a" : "#e9d6ae";
  }
  const items = Object.entries(state.inventory).filter(([, c]) => c > 0);
  if (items.length === 0) {
    grid.classList.add("empty");
    grid.innerHTML = `<div id="warehouse-empty">📦 Склад порожній<br>Зберіть врожай на грядках<br>або продукцію тварин — і вона зʼявиться тут</div>`;
    return;
  }
  grid.classList.remove("empty");
  grid.innerHTML = "";
  items.forEach(([itemId, count]) => {
    const def = getItemDef(itemId);
    if (!def) return;
    const iconSrc = SPRITES[def.sprite] || SPRITES[def.itemSprite] || "";
    const cell = document.createElement("div");
    cell.className = "warehouse-cell";
    cell.style.backgroundImage = `url(${SPRITES['warehouse_cell']})`;
    cell.innerHTML = `
      ${iconSrc ? `<img src="${iconSrc}" alt="${def.name}">` : `<span style="font-size: 20.8px">${def.icon}</span>`}
      <div class="wh-count">${count}</div>
      <div class="wh-price">${def.sellPrice}${def.currency === "crystal" ? "💎" : "🪙"}/од.</div>
    `;
    cell.title = `Продати все: ${def.name}`;
    cell.addEventListener("click", () => sellAllOf(itemId));
    grid.appendChild(cell);
  });
}

function getItemDef(itemId) {
  return PRODUCE[itemId] || CROPS[itemId];
}

function sellAllOf(itemId) {
  const count = state.inventory[itemId] || 0;
  if (count <= 0) return;
  const def = getItemDef(itemId);
  if (!def) return;
  const earned = count * def.sellPrice;
  if (def.currency === "crystal") {
    state.crystals = (state.crystals || 0) + earned;
  } else {
    state.coins += earned;
    state.stats.coinsEarnedTotal += earned;
    if (CROPS[itemId]) {
      state.stats.coinsByCrop = state.stats.coinsByCrop || {};
      state.stats.coinsByCrop[itemId] = (state.stats.coinsByCrop[itemId] || 0) + earned;
    }
  }
  state.inventory[itemId] = 0;
  sfx('sfx_buy', 0.7);
  showToast(def.currency === "crystal" ? `Продано ${count}x ${def.name}: +${earned}💎` : `Продано ${count}x ${def.name}: +${earned}🪙`);
  updateTopBar(); renderWarehouse(); renderShop(); renderToolbar(); saveState();
}

Object.assign(ART_DIMS, {"bld_saw_1": [480, 245], "bld_saw_2": [480, 308], "bld_saw_3": [480, 316], "bld_forge_1": [480, 281], "bld_forge_2": [480, 334], "bld_forge_3": [480, 336], "bld_lab_1": [480, 267], "bld_lab_2": [480, 351], "bld_lab_3": [480, 344], "bld_saw_work": [480, 317], "bld_lab_work": [480, 333], "bld_forge_work": [480, 651]});
function matText(m) { return Object.entries(m || {}).map(([id, q]) => `${getItemDef(id).name} ×${q}`).join(", "); }
function hasMats(m) { return Object.entries(m || {}).every(([id, q]) => (state.inventory[id] || 0) >= q); }
function takeMats(m) { for (const [id, q] of Object.entries(m || {})) state.inventory[id] -= q; }
// лабораторія: готова партія одразу прискорює все, що зараз росте/виробляється
function applyBoost(kind) {
  const now = Date.now();
  for (const row of state.grid) for (const cell of row) {
    if (kind === "crops" && cell.plant && CROPS[cell.plant.cropId]) cell.plant.plantedAt -= growDuration(CROPS[cell.plant.cropId].growMs) / 2;
    if (kind === "animals") for (const a of cell.animalSlots || []) if (a && a.cycleStart != null && ANIMALS[a.type]) a.cycleStart -= growDuration(ANIMALS[a.type].produceMs || 0) / 2;
    if (kind === "jobs" && cell.building) for (const j of cell.building.jobs || []) if (j.readyAt > now) j.readyAt -= (j.readyAt - now) / 2;
  }
}

ART_DIMS.bld_forge_idle = [480, 345];

/* ===== Перенесення будівель: підсвітка місця + скасування ===== */
let movingFrom = null, movingTo = null;

function moveClearPreview() {
  document.querySelectorAll(".mv-tile").forEach(e => e.remove());
}
function movePaint(origin, size, ok) {
  for (let dy = 0; dy < size.h; dy++) for (let dx = 0; dx < size.w; dx++) {
    const c = cellElCache[origin.y + dy] && cellElCache[origin.y + dy][origin.x + dx];
    const cellEl = c && c.cellEl;
    if (!cellEl) continue;
    const t = document.createElement("i");
    t.className = "mv-tile " + (ok ? "ok" : "bad");
    t.style.cssText = `left:${cellEl.offsetLeft}px;top:${cellEl.offsetTop}px;width:${cellEl.offsetWidth}px;height:${cellEl.offsetHeight}px`;
    cellEl.parentNode.appendChild(t);
  }
}
// тимчасово прибираємо будівлю зі старого місця, щоб перевірити нове
function moveLift(from) {
  const o = state.grid[from.y][from.x].building, def = BUILDINGS[o.buildingId], size = def.size || { w: 1, h: 1 };
  const old = [];
  for (let dy = 0; dy < size.h; dy++) for (let dx = 0; dx < size.w; dx++) {
    const c = state.grid[from.y + dy][from.x + dx];
    old.push({ dx, dy, c, building: c.building, animals: c.animalSlots });
    c.building = null; c.animalSlots = [];
  }
  return { id: o.buildingId, def, size, old };
}
function movePut(lift, to) {
  for (const o of lift.old) {
    const c = to ? state.grid[to.y + o.dy][to.x + o.dx] : o.c;
    if (to) { o.building.originX = to.x; o.building.originY = to.y; c.nature = null; }
    c.building = o.building; c.animalSlots = o.animals || [];
  }
}
function moveCheck(x, y) {
  const lift = moveLift(movingFrom);
  const to = buildOriginFromClick(x, y, lift.size);
  const ok = canPlaceBuilding(state.grid, to.x, to.y, lift.id);
  movePut(lift, null);
  return { to, ok, size: lift.size, def: lift.def };
}
function moveBar(text, canConfirm) {
  let el = document.getElementById("move-bar");
  if (!el) {
    el = document.createElement("div");
    el.id = "move-bar";
    document.body.appendChild(el);
  }
  el.innerHTML = `<div class="mv-text">${text}</div>` +
    (canConfirm ? `<button type="button" data-a="ok">${uiIc("ui_plus")} Поставити</button>` : "") +
    `<button type="button" data-a="cancel">✖ Скасувати</button>`;
  el.onclick = (e) => {
    const btn = e.target.closest("button");
    if (!btn) return;
    if (btn.dataset.a === "ok") moveConfirm();
    else moveCancel();
  };
}
function moveReset() {
  movingFrom = null; movingTo = null;
  moveClearPreview();
  bmenuSetSelected(null);
}
function uiIc(key, size) {
  return `<img class="ui-ic" src="${SPRITES[key]}" width="${size || 20}" height="${size || 20}" alt="">`;
}
function startMove(x, y) {
  closeBuildingMenu();
  selectedTool = "move";
  renderToolbar();
  moveTap(x, y);
}
function moveCancel() {
  moveReset();
  selectedTool = "hoe";
  renderToolbar();
}
function moveSync() {
  const el = document.getElementById("move-bar");
  if (selectedTool === "move") {
    if (!el) moveBar("Тапни будівлю, яку перенести", false);
  } else if (el) {
    el.remove();
    moveReset();
  }
}
function moveTap(x, y) {
  const cell = state.grid[y][x];
  // перший тап (або тап по іншій будівлі) - обираємо, що переносити
  if (cell.building && (!movingFrom || cell.building.originX !== movingFrom.x || cell.building.originY !== movingFrom.y)) {
    moveReset();
    movingFrom = { x: cell.building.originX, y: cell.building.originY };
    bmenuSetSelected(movingFrom.x, movingFrom.y);
    moveBar(`${BUILDINGS[cell.building.buildingId].name}: тапни нове місце`, false);
    return;
  }
  if (!movingFrom) { showToast("Тапни по будівлі"); return; }
  const r = moveCheck(x, y);
  movingTo = r.ok ? r.to : null;
  moveClearPreview();
  movePaint(r.to, r.size, r.ok);
  moveBar(r.ok ? "Місце вільне" : "Тут зайнято - обери інше", r.ok);
}
function moveConfirm() {
  if (!movingFrom || !movingTo) return;
  const lift = moveLift(movingFrom);
  if (!canPlaceBuilding(state.grid, movingTo.x, movingTo.y, lift.id)) { movePut(lift, null); return; }
  movePut(lift, movingTo);
  moveReset();
  forceRenderAllCells(Date.now()); saveState(); sfx("sfx_buy");
  showToast(`Перенесено: ${lift.def.name}`);
  moveCancel();
}

/* ===== Меню зораної грядки ===== */
function closePlotMenu() {
  const el = document.getElementById("plot-menu");
  if (el) el.remove();
}
function openPlotMenu(x, y) {
  closePlotMenu(); closeBuildingMenu();
  const el = document.createElement("div");
  el.id = "plot-menu";
  el.innerHTML = `<button type="button" data-a="trample"><span>${uiIc("ui_paw", 30)}</span>Затоптати</button><button type="button" data-a="plant"><span>${uiIc("ui_sprout", 30)}</span>Посадити</button><button type="button" data-a="info"><span>${uiIc("u_scroll", 30)}</span>Інфо</button>`;
  el.addEventListener("click", (e) => {
    const btn = e.target.closest("button");
    if (!btn) return;
    const cell = state.grid[y][x];
    closePlotMenu();
    if (cell.type !== "tilled" || cell.plant || cell.building) return;
    if (btn.dataset.a === "trample") { cell.type = "grass"; forceRenderAllCells(Date.now()); saveState(); }
    else if (btn.dataset.a === "plant") plantFromWheel(x, y);
    else showToast("Зорана грядка. Посади насіння або затопчи, щоб повернути траву.");
  });
  document.body.appendChild(el);
}
// колесо насіння: тап по культурі - одразу садимо на вибрану грядку
function plantFromWheel(x, y) {
  openSeedWheel("seed");
  const ov = document.getElementById("seedwheel-overlay");
  const off = () => { ov.removeEventListener("pointerdown", move); ov.removeEventListener("pointermove", move); ov.removeEventListener("pointerup", up); };
  const move = (e) => updateSeedWheelHover({ x: e.clientX, y: e.clientY });
  const up = (e) => {
    move(e);
    const pick = seedWheelHoveredEl;
    const valid = pick && pick.dataset.future !== "1" && !pick.classList.contains("locked");
    finalizeSeedWheelSelection();
    closeSeedWheel(); off();
    if (valid) { handleCellAction(x, y); selectedTool = "hoe"; renderToolbar(); forceRenderAllCells(Date.now()); saveState(); }
  };
  ov.style.pointerEvents = "auto";
  setTimeout(() => { ov.addEventListener("pointerdown", move); ov.addEventListener("pointermove", move); ov.addEventListener("pointerup", up); }, 60);
}

BUILDING_DESC.dairy = "Робить молоко з пшениці, а з молока сир і масло.";
BUILDING_DESC.weaver = "Переробляє бавовну на нитки, тканину, мотузку й мішки. 2-й рівень дає 3 слоти.";
