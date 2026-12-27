/* ===================== ДАНІ ГРИ ===================== */
const AUDIO = {"sfx_bee":"audio/sfx_bee.mp3","sfx_build_saw":"audio/sfx_build_saw.mp3","sfx_build_hammer_1":"audio/sfx_build_hammer_1.mp3","sfx_build_hammer_2":"audio/sfx_build_hammer_2.mp3","sfx_chicken":"audio/sfx_chicken.mp3","sfx_buy":"audio/sfx_buy.mp3","sfx_exit":"audio/sfx_exit.mp3","music_game_2":"audio/music_game_2.mp3","ambient_river":"audio/ambient_river.mp3","sfx_menu_click":"audio/sfx_menu_click.mp3","sfx_pig":"audio/sfx_pig.mp3","sfx_trader_buy_2":"audio/sfx_trader_buy_2.mp3","sfx_trader_buy_1":"audio/sfx_trader_buy_1.mp3","sfx_trader_buy_3":"audio/sfx_trader_buy_3.mp3","ambient_forest":"audio/ambient_forest.mp3","sfx_levelup":"audio/sfx_levelup.mp3","music_game_1":"audio/music_game_1.mp3","sfx_out_of_resource":"audio/sfx_out_of_resource.mp3"};

/* ===================== ЗВУК ===================== */
const _audioLoops = []; // активні loop-елементи (музика/ембієнт) - для оновлення гучності
function _musicVol(mul) {
  if (window.gameMusicMuted) return 0;
  return (window.gameMusicVolume != null ? window.gameMusicVolume : 0.5) * mul;
}
function _sfxVol(mul) {
  if (window.gameSfxMuted) return 0;
  return (window.gameSfxVolume != null ? window.gameSfxVolume : 0.5) * mul;
}
function sfx(key, mul) {
  const src = AUDIO[key];
  if (!src) return;
  try {
    const a = new Audio(src);
    a.volume = Math.min(1, _sfxVol(mul == null ? 0.9 : mul));
    if (a.volume <= 0) return;
    a.play().catch(() => {});
  } catch (e) {}
}
function sfxRandom(keys, mul) {
  sfx(keys[Math.floor(Math.random() * keys.length)], mul);
}
function playConstructionStartSound() {
  sfx('sfx_build_saw', 0.85);
  sfxRandom(['sfx_build_hammer_1', 'sfx_build_hammer_2'], 0.85);
}
function _makeLoop(key, mul, cat) {
  const a = new Audio(AUDIO[key]);
  a.loop = true;
  a._volMul = mul;
  a._cat = cat || "sfx";
  a.volume = 0;
  _audioLoops.push(a);
  return a;
}
function fadeAudioTo(el, target, ms, onDone) {
  if (!el) return;
  const start = el.volume, t0 = performance.now();
  function step(t) {
    const p = Math.min(1, (t - t0) / ms);
    el.volume = start + (target - start) * p;
    if (p < 1) requestAnimationFrame(step);
    else if (onDone) onDone();
  }
  requestAnimationFrame(step);
}
function refreshLoopVolumes() {
  _audioLoops.forEach(a => {
    if (a.paused) return;
    const vol = a._cat === "music" ? _musicVol(a._volMul) : _sfxVol(a._volMul);
    a.volume = Math.min(1, vol);
  });
}

const MUSIC_PLAYLIST = ["music_game_1", "music_game_2"];
let _musicIndex = 0;
let _musicEl = null;
function _playNextMusic() {
  _musicEl = new Audio(AUDIO[MUSIC_PLAYLIST[_musicIndex]]);
  _musicEl._volMul = 0.5;
  _musicEl._cat = "music";
  _musicEl.volume = _musicVol(0.5);
  _musicEl.addEventListener("ended", () => {
    _musicIndex = (_musicIndex + 1) % MUSIC_PLAYLIST.length;
    _playNextMusic();
  });
  _musicEl.play().catch(() => {});
  _audioLoops.push(_musicEl);
}
function startGameMusic() {
  if (_musicEl) return;
  _playNextMusic();
}

let _ambientForestEl = null;
function startAmbientForest() {
  if (_ambientForestEl) return;
  _ambientForestEl = _makeLoop("ambient_forest", 0.32, "sfx");
  _ambientForestEl.volume = _sfxVol(0.32);
  _ambientForestEl.play().catch(() => {});
}

let _ambientRiverEl = null;
let _riverAmbientOn = false;
function setRiverAmbient(active) {
  if (active && !_riverAmbientOn) {
    _riverAmbientOn = true;
    if (!_ambientRiverEl) { _ambientRiverEl = _makeLoop("ambient_river", 0.38, "sfx"); }
    _ambientRiverEl.volume = 0;
    _ambientRiverEl.play().catch(() => {});
    fadeAudioTo(_ambientRiverEl, _sfxVol(0.38), 900);
  } else if (!active && _riverAmbientOn) {
    _riverAmbientOn = false;
    fadeAudioTo(_ambientRiverEl, 0, 900, () => { if (_ambientRiverEl) _ambientRiverEl.pause(); });
  }
}

const SPRITES = {"bld_forge_idle":"bld_forge_idle.png","bld_saw_1":"bld_saw_1.png","bld_saw_2":"bld_saw_2.png","bld_saw_3":"bld_saw_3.png","bld_forge_1":"bld_forge_1.png","bld_forge_2":"bld_forge_2.png","bld_forge_3":"bld_forge_3.png","bld_lab_1":"bld_lab_1.png","bld_lab_2":"bld_lab_2.png","bld_lab_3":"bld_lab_3.png","bld_saw_work":"bld_saw_work.png","bld_lab_work":"bld_lab_work.png","bld_forge_work":"bld_forge_work.webp","it_plank":"it_plank.png","it_ingot":"it_ingot.png","it_nails":"it_nails.png","it_fert":"it_fert.png","it_feed":"it_feed.png","it_elixir":"it_elixir.png","item_bread":"images/item_bread.png","item_coal":"images/item_coal.png","item_flour_bowl":"images/item_flour_bowl.png","item_flour_sack":"images/item_flour_sack.png","item_gem":"images/item_gem.png","item_ore":"images/item_ore.png","item_pie":"images/item_pie.png","item_stone":"images/item_stone.png","u_book":"images/u_book.png","u_egg":"images/u_egg.png","u_lock":"images/u_lock.png","u_log":"images/u_log.png","u_meat":"images/u_meat.png","u_scroll":"images/u_scroll.png","ui_bag":"images/ui_bag.png","ui_barrel":"images/ui_barrel.png","ui_bolt":"images/ui_bolt.png","ui_bread":"images/ui_bread.png","ui_chartdown":"images/ui_chartdown.png","ui_chartup":"images/ui_chartup.png","ui_chest":"images/ui_chest.png","ui_clock":"images/ui_clock.png","ui_clover":"images/ui_clover.png","ui_coins":"images/ui_coins.png","ui_crate":"images/ui_crate.png","ui_demon":"images/ui_demon.png","ui_drop":"images/ui_drop.png","ui_fire":"images/ui_fire.png","ui_gear":"images/ui_gear.png","ui_gem":"images/ui_gem.png","ui_hammer":"images/ui_hammer.png","ui_heart":"images/ui_heart.png","ui_house":"images/ui_house.png","ui_ingot":"images/ui_ingot.png","ui_logs":"images/ui_logs.png","ui_paw":"images/ui_paw.png","ui_plus":"images/ui_plus.png","ui_shield":"images/ui_shield.png","ui_skull":"images/ui_skull.png","ui_sleep":"images/ui_sleep.png","ui_snow":"images/ui_snow.png","ui_sprout":"images/ui_sprout.png","ui_star":"images/ui_star.png","ui_stones":"images/ui_stones.png","ui_tools":"images/ui_tools.png","ui_tower":"images/ui_tower.png","ui_trophy":"images/ui_trophy.png","ui_up":"images/ui_up.png","ui_wheat":"images/ui_wheat.png","bld_mill_s1":"images/bld_mill_s1.png","bld_mill_s2":"images/bld_mill_s2.png","bld_mill_body":"images/bld_mill_body.png","bld_mill_rotor":"images/bld_mill_rotor.png","bld_bak_s1":"images/bld_bak_s1.png","bld_bak_s2":"images/bld_bak_s2.png","bld_bak_s3":"images/bld_bak_s3.png","bld_bak_idle":"images/bld_bak_idle.png","bld_bak_workbase":"images/bld_bak_workbase.png","bld_bak_fire":"images/bld_bak_fire.png","bld_bak_smoke":"images/bld_bak_smoke.png","bld_bak_lantern":"images/bld_bak_lantern.png","bld_mine_l1":"images/bld_mine_l1.png","bld_mine_l2":"images/bld_mine_l2.png","bld_mine_l3":"images/bld_mine_l3.png","nat_tree_blue":"images/nat_tree_blue.png","nat_tree_dark_green":"images/nat_tree_dark_green.png","nat_tree_flowering":"images/nat_tree_flowering.png","nat_tree_pine":"images/nat_tree_pine.png","nat_tree_willow":"images/nat_tree_willow.png","nat_misc_r5_02":"images/nat_misc_r5_02.png","nat_misc_r5_03":"images/nat_misc_r5_03.png","nat_misc_r5_04":"images/nat_misc_r5_04.png","nat_misc_r5_05":"images/nat_misc_r5_05.png","nat_misc_r5_06":"images/nat_misc_r5_06.png","nat_misc_r5_07":"images/nat_misc_r5_07.png","nat_misc_r5_08":"images/nat_misc_r5_08.png","nat_misc_r5_09":"images/nat_misc_r5_09.png","nat_misc_r5_10":"images/nat_misc_r5_10.png","nat_misc_r6_01":"images/nat_misc_r6_01.png","nat_misc_r6_02":"images/nat_misc_r6_02.png","nat_misc_r6_03":"images/nat_misc_r6_03.png","nat_misc_r6_04":"images/nat_misc_r6_04.png","nat_misc_r6_05":"images/nat_misc_r6_05.png","nat_misc_r6_06":"images/nat_misc_r6_06.png","nat_misc_r6_07":"images/nat_misc_r6_07.png","nat_misc_r6_08":"images/nat_misc_r6_08.png","nat_misc_r6_09":"images/nat_misc_r6_09.png","nat_palm":"images/nat_palm.png","nat_tree_apple":"images/nat_tree_apple.png","nat_tree_bonsai":"images/nat_tree_bonsai.png","nat_tree_cherry":"images/nat_tree_cherry.png","nat_tree_oak":"images/nat_tree_oak.png","nat_tree_orange":"images/nat_tree_orange.png","nat_bush_01":"images/nat_bush_01.png","nat_bush_02":"images/nat_bush_02.png","nat_bush_03":"images/nat_bush_03.png","nat_bush_04":"images/nat_bush_04.png","nat_bush_05":"images/nat_bush_05.png","nat_bush_06":"images/nat_bush_06.png","nat_bush_07":"images/nat_bush_07.png","nat_bush_08":"images/nat_bush_08.png","nat_bush_09":"images/nat_bush_09.png","nat_grass_01":"images/nat_grass_01.png","nat_grass_02":"images/nat_grass_02.png","nat_grass_03":"images/nat_grass_03.png","nat_grass_04":"images/nat_grass_04.png","nat_grass_05":"images/nat_grass_05.png","nat_grass_06":"images/nat_grass_06.png","nat_grass_07":"images/nat_grass_07.png","nat_grass_08":"images/nat_grass_08.png","nat_grass_09":"images/nat_grass_09.png","nat_rock_01":"images/nat_rock_01.png","nat_rock_02":"images/nat_rock_02.png","nat_rock_03":"images/nat_rock_03.png","nat_rock_04":"images/nat_rock_04.png","nat_rock_05":"images/nat_rock_05.png","nat_rock_06":"images/nat_rock_06.png","nat_rock_07":"images/nat_rock_07.png","nat_stump_01":"images/nat_stump_01.png","updates_frame":"images/updates_frame.png","badge_added":"images/badge_added.png","badge_changed":"images/badge_changed.png","badge_fixed":"images/badge_fixed.png","badge_removed":"images/badge_removed.png","apiary_stage1":"images/apiary_stage1.png","apiary_stage2":"images/apiary_stage2.png","apiary_stage3":"images/apiary_stage3.png","apiary_final":"images/apiary_final.png","honey_jar":"images/honey_jar.png","bee_icon":"images/bee_icon.png","flower_1":"images/flower_1.png","flower_2":"images/flower_2.png","flower_3":"images/flower_3.png","flower_4":"images/flower_4.png","flower_5":"images/flower_5.png","flower_6":"images/flower_6.png","barn_stage2":"images/barn_stage2.png","barn_stage3":"images/barn_stage3.png","barn_built":"images/barn_built.png","barn_foundation":"images/barn_foundation.png","hammer_medal":"images/hammer_medal.png","build_track":"images/build_track.png","coin_medal":"images/coin_medal.png","coin_bar":"images/coin_bar.png","crystal_medal":"images/crystal_medal.png","crystal_bar":"images/crystal_bar.png","warehouse_icon":"images/warehouse_icon.png","warehouse_frame":"images/warehouse_frame.png","warehouse_cell":"images/warehouse_cell.png","hunger_chicken_calm":"images/hunger_chicken_calm.png","hunger_chicken_hungry":"images/hunger_chicken_hungry.png","hunger_pig_calm":"images/hunger_pig_calm.png","hunger_pig_hungry":"images/hunger_pig_hungry.png","hunger_feed_chicken":"images/hunger_feed_chicken.png","hunger_feed_chicken_2x":"images/hunger_feed_chicken_2x.png","hunger_feed_pig":"images/hunger_feed_pig.png","hunger_feed_pig_2x":"images/hunger_feed_pig_2x.png","seedwheel_watermelon":"images/seedwheel_watermelon.png","seedwheel_apple":"images/seedwheel_apple.png","seedwheel_bg":"images/seedwheel_bg.png","seedwheel_wheat":"images/seedwheel_wheat.png","seedwheel_carrot":"images/seedwheel_carrot.png","seedwheel_potato":"images/seedwheel_potato.png","seedwheel_cabbage":"images/seedwheel_cabbage.png","seedwheel_pumpkin":"images/seedwheel_pumpkin.png","seedwheel_corn":"images/seedwheel_corn.png","seedwheel_sunflower":"images/seedwheel_sunflower.png","seedbag_icon":"images/seedbag_icon.png","seedbag_lock":"images/seedbag_lock.png","trader_scene_default":"images/trader_scene_default.jpg","trader_scene_corn":"images/trader_scene_corn.jpg","trader_scene_sunflower":"images/trader_scene_sunflower.jpg","trader_scene_double":"images/trader_scene_double.jpg","produce_truffle":"images/produce_truffle.png","shopui_header":"images/shopui_header.png","shopui_close":"images/shopui_close.png","shopui_tab_seeds_off":"images/shopui_tab_seeds_off.png","shopui_tab_animals_off":"images/shopui_tab_animals_off.png","shopui_tab_build_off":"images/shopui_tab_build_off.png","shopui_tab_seeds_on":"images/shopui_tab_seeds_on.png","shopui_tab_animals_on":"images/shopui_tab_animals_on.png","shopui_tab_build_on":"images/shopui_tab_build_on.png","shopui_tab_sell_on":"images/shopui_tab_sell_on.png","shopui_card":"images/shopui_card.png","shopui_row_card":"images/shopui_row_card.png","generic_modal_frame":"parchment_frame.png","water_corner":"images/water_corner.jpg","fog_texture":"fog_soft.png","user_sunflower_stage0":"images/user_sunflower_stage0.png","user_sunflower_stage1":"images/user_sunflower_stage1.png","user_sunflower_stage2":"images/user_sunflower_stage2.png","user_sunflower_stage3":"images/user_sunflower_stage3.png","user_corn_stage0":"images/user_corn_stage0.png","user_corn_stage1":"images/user_corn_stage1.png","user_corn_stage2":"images/user_corn_stage2.png","user_corn_stage3":"images/user_corn_stage3.png","user_sunflower_item":"images/user_sunflower_item.png","user_corn_item":"images/user_corn_item.png","river1":"images/river1.jpg","river2":"images/river2.jpg","river3":"images/river3.jpg","river4":"images/river4.jpg","river5":"images/river5.jpg","shore2":"images/shore2.jpg","water_bg":"images/water_bg.jpg","dock_pier":"images/dock_pier.png","trader_boat":"images/trader_boat.png","trader_stall":"images/trader_stall.png","trader_idle":"images/trader_idle.png","trader_wave1":"images/trader_wave1.png","trader_wave2":"images/trader_wave2.png","trader_wave3":"images/trader_wave3.png","forest_tile":"images/forest_tile.jpg","star_bronze":"images/star_bronze.png","star_silver":"images/star_silver.png","star_gold":"images/star_gold.png","star_blue":"images/star_blue.png","star_purple":"images/star_purple.png","tierpanel_bronze":"images/tierpanel_bronze.png","tierpanel_silver":"images/tierpanel_silver.png","tierpanel_gold":"images/tierpanel_gold.png","tierpanel_blue":"images/tierpanel_blue.png","tierpanel_purple":"images/tierpanel_purple.png","icon_pig_pixel":"images/icon_pig_pixel.png","icon_chicken_pixel":"images/icon_chicken_pixel.png","shopui_coin":"images/shopui_coin.png","icon_stats":"images/icon_stats.png","icon_quests":"images/icon_quests.png","icon_settings_menu":"images/icon_settings_menu.png","menu_icon_start":"images/menu_icon_start.png","menu_icon_achievements":"images/menu_icon_achievements.png","menu_icon_settings":"images/menu_icon_settings.png","menu_icon_exit":"images/menu_icon_exit.png","icon_hand_collect":"images/icon_hand_collect.png","pig_baby_walk_0":"images/pig_baby_walk_0.png","pig_baby_walk_1":"images/pig_baby_walk_1.png","pig_baby_walk_2":"images/pig_baby_walk_2.png","pig_baby_walk_3":"images/pig_baby_walk_3.png","pig_baby_walk_4":"images/pig_baby_walk_4.png","pig_baby_walk_5":"images/pig_baby_walk_5.png","pig_baby_walk_6":"images/pig_baby_walk_6.png","pig_medium_walk_0":"images/pig_medium_walk_0.png","pig_medium_walk_1":"images/pig_medium_walk_1.png","pig_medium_walk_2":"images/pig_medium_walk_2.png","pig_medium_walk_3":"images/pig_medium_walk_3.png","pig_medium_walk_4":"images/pig_medium_walk_4.png","pig_medium_walk_5":"images/pig_medium_walk_5.png","pig_medium_walk_6":"images/pig_medium_walk_6.png","sty_2x2_user":"images/sty_2x2_user.png","pig_walk_0":"images/pig_walk_0.png","pig_walk_1":"images/pig_walk_1.png","pig_walk_2":"images/pig_walk_2.png","pig_walk_3":"images/pig_walk_3.png","pig_walk_4":"images/pig_walk_4.png","pig_walk_5":"images/pig_walk_5.png","pig_walk_6":"images/pig_walk_6.png","pig_walk_7":"images/pig_walk_7.png","user_pumpkin_stage0":"images/user_pumpkin_stage0.png","user_pumpkin_stage1":"images/user_pumpkin_stage1.png","user_pumpkin_stage2":"images/user_pumpkin_stage2.png","user_pumpkin_stage3":"images/user_pumpkin_stage3.png","user_cabbage_stage0":"images/user_cabbage_stage0.png","user_cabbage_stage1":"images/user_cabbage_stage1.png","user_cabbage_stage2":"images/user_cabbage_stage2.png","user_cabbage_stage3":"images/user_cabbage_stage3.png","potato_stage0": "images/potato_stage0.png", "pumpkin_item": "images/pumpkin_item.png", "coop_building": "images/coop_building.png", "cabbage_item": "images/cabbage_item.png", "wheat_item": "images/wheat_item.png", "pumpkin_stage3": "images/pumpkin_stage3.png", "pumpkin_stage0": "images/pumpkin_stage0.png", "cabbage_stage4": "images/cabbage_stage4.png", "wheat_stage1": "images/wheat_stage1.png", "chicken_walk": "images/chicken_walk.png", "cabbage_stage1": "images/cabbage_stage1.png", "potato_item": "images/potato_item.png", "carrot_stage4": "images/carrot_stage4.png", "pumpkin_stage2": "images/pumpkin_stage2.png", "cabbage_stage2": "images/cabbage_stage2.png", "potato_stage4": "images/potato_stage4.png", "wheat_stage0": "images/wheat_stage0.png", "wheat_stage2": "images/wheat_stage2.png", "chicken_nest_egg": "images/chicken_nest_egg.png", "cabbage_stage3": "images/cabbage_stage3.png", "potato_stage1": "images/potato_stage1.png", "pumpkin_stage4": "images/pumpkin_stage4.png", "potato_stage2": "images/potato_stage2.png", "carrot_item": "images/carrot_item.png", "chicken_nest_empty": "images/chicken_nest_empty.png", "carrot_stage0": "images/carrot_stage0.png", "wheat_stage3": "images/wheat_stage3.png", "pumpkin_stage1": "images/pumpkin_stage1.png", "cabbage_stage0": "images/cabbage_stage0.png", "potato_stage3": "images/potato_stage3.png", "carrot_stage2": "images/carrot_stage2.png", "carrot_stage1": "images/carrot_stage1.png", "barn_building": "images/barn_building.png", "carrot_stage3": "images/carrot_stage3.png", "chicken_walk_4": "images/chicken_walk_4.png", "coop_2x2": "images/coop_2x2.png", "chicken_walk_1": "images/chicken_walk_1.png", "chicken_walk_3": "images/chicken_walk_3.png", "chicken_walk_5": "images/chicken_walk_5.png", "chicken_walk_6": "images/chicken_walk_6.png", "chicken_walk_0": "images/chicken_walk_0.png", "chicken_walk_7": "images/chicken_walk_7.png", "chicken_walk_2": "images/chicken_walk_2.png", "v2_potato_stage0": "images/v2_potato_stage0.png", "v2_wheat_stage1": "images/v2_wheat_stage1.png", "v2_wheat_stage4": "images/v2_wheat_stage4.png", "v2_potato_stage6": "images/v2_potato_stage6.png", "v2_carrot_stage4": "images/v2_carrot_stage4.png", "v2_wheat_stage5": "images/v2_wheat_stage5.png", "v2_potato_stage4": "images/v2_potato_stage4.png", "v2_wheat_stage0": "images/v2_potato_stage0.png", "v2_wheat_stage2": "images/v2_wheat_stage2.png", "v2_carrot_stage6": "images/v2_carrot_stage6.png", "v2_potato_stage5": "images/v2_potato_stage5.png", "v2_potato_stage1": "images/v2_potato_stage1.png", "v2_potato_stage2": "images/v2_potato_stage2.png", "v2_carrot_stage5": "images/v2_carrot_stage5.png", "v2_wheat_stage6": "images/v2_wheat_stage6.png", "v2_carrot_stage0": "images/v2_potato_stage0.png", "v2_wheat_stage3": "images/v2_wheat_stage3.png", "v2_potato_stage3": "images/v2_potato_stage3.png", "v2_carrot_stage2": "images/v2_carrot_stage2.png", "v2_carrot_stage1": "images/v2_carrot_stage1.png", "v2_carrot_stage3": "images/v2_carrot_stage3.png", "whole_carrot_whole_stage1": "images/whole_carrot_whole_stage1.png", "whole_potato_whole_stage0": "images/whole_potato_whole_stage0.png", "whole_potato_whole_stage3": "images/whole_potato_whole_stage3.png", "whole_wheat_whole_stage3": "images/whole_wheat_whole_stage3.png", "whole_potato_whole_stage2": "images/whole_potato_whole_stage2.png", "whole_carrot_whole_stage3": "images/whole_carrot_whole_stage3.png", "whole_carrot_whole_stage4": "images/whole_carrot_whole_stage4.png", "whole_potato_whole_stage4": "images/whole_potato_whole_stage4.png", "whole_wheat_whole_stage1": "images/whole_wheat_whole_stage1.png", "whole_wheat_whole_stage0": "images/whole_wheat_whole_stage0.png", "whole_potato_whole_stage5": "images/whole_potato_whole_stage5.png", "whole_wheat_whole_stage2": "images/whole_wheat_whole_stage2.png", "whole_carrot_whole_stage0": "images/whole_carrot_whole_stage0.png", "whole_potato_whole_stage1": "images/whole_potato_whole_stage1.png", "whole_carrot_whole_stage2": "images/whole_carrot_whole_stage2.png","icon_till":"images/icon_till.png","icon_collect":"images/icon_collect.png","icon_demolish":"images/icon_demolish.png","icon_shop":"images/icon_shop.png","coop_2x2_no_chicken":"images/coop_2x2_no_chicken.png","user_potato_stage0":"images/user_potato_stage0.png","user_potato_stage1":"images/user_potato_stage1.png","user_potato_stage2":"images/user_potato_stage2.png","user_potato_stage3":"images/user_potato_stage3.png","user_carrot_stage0":"images/user_carrot_stage0.png","user_carrot_stage1":"images/user_carrot_stage1.png","user_carrot_stage2":"images/user_carrot_stage2.png","user_wheat_stage0":"images/user_wheat_stage0.png","user_wheat_stage1":"images/user_wheat_stage1.png","user_wheat_stage2":"images/user_wheat_stage2.png","user_wheat_stage3":"images/user_wheat_stage3.png","coop_2x2_user":"images/coop_2x2_user.png"};
for (const k of ["nx_butter", "nx_cheese", "nx_cloth", "nx_cotton", "nx_cotton0", "nx_cotton1", "nx_cotton2", "nx_dairy0", "nx_dairy1", "nx_dairy2", "nx_melon0", "nx_melon1", "nx_melon2", "nx_melon3", "nx_milk", "nx_sack", "nx_thread", "nx_twine", "nx_weave_l1", "nx_weave_l2"]) SPRITES[k] = k + ".png";
for (let i = 0; i < 14; i++) SPRITES["pig_walk_" + i] = `new_pig_${i}.png`;
for (let i = 0; i < 8; i++) SPRITES["pig_medium_walk_" + i] = `new_med_${i}.png`;
const TERRAIN = {"grass1": "images/grass1.png", "grass2": "images/grass2.png", "grass3": "images/grass3.png", "grass4": "images/grass4.png", "soil_dry1": "images/soil_dry1.png", "soil_dry2": "images/soil_dry2.png", "soil_wet1": "images/soil_wet1.png", "soil_wet2": "images/soil_wet2.png", "field_empty": "images/field_empty.png", "field_sprouts": "images/field_sprouts.png", "field_growing": "images/field_growing.png", "field_ripe": "images/field_ripe.png"};

const GRASS_VARIANTS = ["grass1", "grass2", "grass3", "grass4"];
const TILLED_VARIANTS = ["field_empty"];
const SOIL_PLAIN_VARIANTS = ["soil_dry1", "soil_dry2", "soil_wet1", "soil_wet2"];

// детермінований "випадковий" вибір варіанту тайлу за координатами,
// щоб той самий x,y завжди показував той самий варіант (не миготіло при ререндері)
function pickVariant(list, x, y) {
  const h = ((x * 928371 + y * 123457) ^ (x * 17 + y * 31)) >>> 0;
  return list[h % list.length];
}

const GRID_SIZE = 36;
const OLD_GRID_SIZE = 12;
const GAME_VERSION = "v0.7.1";
const TILE_W = 144;   // ширина ромба тайлу на екрані
const TILE_H = 112;   // висота ромба тайлу (пропорція ~0.775, як у нових тайлах)
const DAY_LENGTH_MIN = 6;
const STORAGE_KEY = "quietvalley_pc_save_v1";

const CROPS = {
  wheat:   { id:"wheat",   name:"Пшениця", growMs: 3*60*1000, sellPrice: 6,  seedCost: 2, icon:"🌾", unlockLevel:1, xp:4, wholeTile:true,
             stages:["user_wheat_stage3","user_wheat_stage0","user_wheat_stage1","user_wheat_stage2"], itemSprite:"wheat_item",
             bgSize:"112% 118%" },
  carrot:  { id:"carrot",  name:"Морква",  growMs: 4*60*1000, sellPrice: 8,  seedCost: 3, icon:"🥕", unlockLevel:3, xp:5, wholeTile:true,
             stages:["user_carrot_stage0","user_carrot_stage2","user_carrot_stage1"], itemSprite:"carrot_item",
             bgSize:"112% 118%" },
  potato:  { id:"potato",  name:"Картопля",growMs: 5*60*1000, sellPrice: 10, seedCost: 4, icon:"🥔", unlockLevel:5, xp:6, wholeTile:true,
             stages:["user_potato_stage1","user_potato_stage0","user_potato_stage2","user_potato_stage3"], itemSprite:"potato_item",
             bgSize:"112% 118%" },
  cabbage: { id:"cabbage", name:"Капуста",  growMs: 4*60*1000, sellPrice: 9,  seedCost: 3, icon:"🥬", unlockLevel:8, xp:6, wholeTile:true,
             stages:["user_cabbage_stage0","user_cabbage_stage1","user_cabbage_stage2","user_cabbage_stage3"], itemSprite:"cabbage_item",
             bgSize:"112% 118%" },
  pumpkin: { id:"pumpkin", name:"Гарбуз",   growMs: 7*60*1000, sellPrice: 16, seedCost: 7, icon:"🎃", unlockLevel:12, xp:10, wholeTile:true,
             stages:["user_pumpkin_stage0","user_pumpkin_stage1","user_pumpkin_stage2","user_pumpkin_stage3"], itemSprite:"pumpkin_item",
             bgSize:"112% 118%" },
  sunflower: { id:"sunflower", name:"Соняшник", growMs: 6*60*1000, sellPrice: 14, seedCost: 6, icon:"🌻", unlockLevel:10, xp:8, wholeTile:true,
             stages:["user_sunflower_stage0","user_sunflower_stage1","user_sunflower_stage2","user_sunflower_stage3"], itemSprite:"user_sunflower_item",
             bgSize:"112% 118%", },
  corn: { id:"corn", name:"Кукурудза", growMs: 6*60*1000, sellPrice: 13, seedCost: 5, icon:"🌽", unlockLevel:9, xp:7, wholeTile:true,
             stages:["user_corn_stage0","user_corn_stage1","user_corn_stage2","user_corn_stage3"], itemSprite:"user_corn_item",
             bgSize:"112% 118%", },
  watermelon: { id:"watermelon", name:"Кавун", growMs:9*60*1000, sellPrice:24, seedCost:10, icon:"🌱", unlockLevel:16, xp:13, wholeTile:true, stages:["nx_melon0", "nx_melon1", "nx_melon2", "nx_melon3"], itemSprite:"seedwheel_watermelon", bgSize:"112% 118%" },
  cotton: { id:"cotton", name:"Бавовна", growMs:6*60*1000, sellPrice:13, seedCost:6, icon:"🌱", unlockLevel:14, xp:9, wholeTile:true, stages:["nx_cotton0", "nx_cotton1", "nx_cotton2"], itemSprite:"nx_cotton", bgSize:"112% 118%" },
};

const FEEDS = {
  chicken_feed:    { id: "chicken_feed",    name: "Корм для курей",  cost: 8,  icon: "hunger_feed_chicken",    animalType: "chicken" },
  pig_feed:        { id: "pig_feed",        name: "Корм для свиней", cost: 15, icon: "hunger_feed_pig",        animalType: "pig" },
  chicken_feed_2x: { id: "chicken_feed_2x", name: "Корм 2х (кури)",  cost: 14, icon: "hunger_feed_chicken_2x", animalType: "chicken", speedBoost: true },
  pig_feed_2x:     { id: "pig_feed_2x",     name: "Корм 2х (свиня)", cost: 18, icon: "hunger_feed_pig_2x",     animalType: "pig",     speedBoost: true },
};

const ANIMALS = {
  chicken:{ id:"chicken", name:"Курка", cost:25, produceMs:10*60*1000, produceItem:"egg",       icon:"🐔", spriteIcon:"icon_chicken_pixel", unlockLevel:5, xp:2 },
  pig:    { id:"pig",     name:"Свиня", cost:100, produceMs:4*60*1000, produceItem:"meat", produceMin:1, produceMax:3,
            rareItem:"truffle", rareChance:0.10, oneTimeHarvest:true, growthGated:true, icon:"🐖", spriteIcon:"icon_pig_pixel", unlockLevel:12, xp:6 },
  bee:    { id:"bee", name:"Бджоли", cost:150, produceMs:60*60*1000, produceItem:"honey", produceMin:1, produceMax:3,
            noFeed:true, needsFlowers:true, icon:"🐝", spriteIcon:"bee_icon", unlockLevel:10, xp:4 },
};

const PRODUCE = {
  milk: { id:"milk", name:"Молоко", sellPrice:25, icon:"📦", sprite:"nx_milk" },
  cheese: { id:"cheese", name:"Сир", sellPrice:110, icon:"📦", sprite:"nx_cheese" },
  butter: { id:"butter", name:"Масло", sellPrice:80, icon:"📦", sprite:"nx_butter" },
  thread: { id:"thread", name:"Нитки", sellPrice:55, icon:"📦", sprite:"nx_thread" },
  cloth: { id:"cloth", name:"Тканина", sellPrice:140, icon:"📦", sprite:"nx_cloth" },
  twine: { id:"twine", name:"Мотузка", sellPrice:40, icon:"📦", sprite:"nx_twine" },
  sack: { id:"sack", name:"Мішок", sellPrice:150, icon:"📦", sprite:"nx_sack" },
  egg:        { id:"egg",        name:"Яйце",          sellPrice:5,  icon:"🥚", sprite:"u_egg" },
  meat:       { id:"meat",       name:"М'ясо",         sellPrice:80, icon:"🥩", sprite:"u_meat" },
  truffle:    { id:"truffle",    name:"Трюфель",       sellPrice:250, icon:"🍄", sprite:"produce_truffle" },
  plank: { id:"plank", name:"Дошка", sellPrice:60, icon:"📦", sprite:"it_plank" },
  ingot: { id:"ingot", name:"Злиток", sellPrice:150, icon:"📦", sprite:"it_ingot" },
  nails: { id:"nails", name:"Цвяхи", sellPrice:35, icon:"📦", sprite:"it_nails" },
  fert: { id:"fert", name:"Добриво", sellPrice:0, icon:"📦", sprite:"it_fert", boost:"crops" },
  feed: { id:"feed", name:"Корм", sellPrice:0, icon:"📦", sprite:"it_feed", boost:"animals" },
  elixir: { id:"elixir", name:"Еліксир", sellPrice:0, icon:"📦", sprite:"it_elixir", boost:"jobs" },
  honey:      { id:"honey",      name:"Мед",           sellPrice:150,  icon:"🍯", sprite:"honey_jar" },
  // продукти переробки (поки з емодзі - текстури додадуться пізніше)
  flour:      { id:"flour",      name:"Борошно",       sellPrice:30,  icon:"🥣", sprite:"item_flour_sack" },
  starch:     { id:"starch",     name:"Крохмаль",      sellPrice:34,  icon:"🧂", sprite:"item_flour_bowl" },
  bread:      { id:"bread",      name:"Хліб",          sellPrice:105,  icon:"🍞", sprite:"item_bread" },
  pie:        { id:"pie",        name:"Гарбузовий пиріг", sellPrice:150, icon:"🥧", sprite:"item_pie" },
  can_carrot: { id:"can_carrot", name:"Консерви з моркви", sellPrice:56, icon:"🥫" },
  sauerkraut: { id:"sauerkraut", name:"Квашена капуста", sellPrice:64, icon:"🥬" },
  jam:        { id:"jam",        name:"Гарбузовий джем", sellPrice:90, icon:"🍒" },
  // продукти шахти
  wood:       { id:"wood",       name:"Деревина",       sellPrice:6,   icon:"🪵", sprite:"u_log" },
  stone:      { id:"stone",      name:"Камінь",         sellPrice:8,   icon:"🪨", sprite:"item_stone" },
  ore:        { id:"ore",        name:"Руда",           sellPrice:30,  icon:"🔩", sprite:"item_ore" },
  coal:       { id:"coal",       name:"Вугілля",        sellPrice:12,  icon:"⚫", sprite:"item_coal" },
  gem:        { id:"gem",        name:"Самоцвіт",       sellPrice:2,   icon:"🔷", sprite:"item_gem", currency:"crystal" },
};

// рецепти переробки: inputs - що потрібно зі складу, output - що вийде, ms - час, xp - досвід за збір
const RECIPES = {
  milk: { id:"milk", name:"Молоко", inputs:{"wheat": 3}, output:{ id:"milk", qty:1 }, ms:2*60*1000, xp:4 },
  cheese: { id:"cheese", name:"Сир", inputs:{"milk": 3}, output:{ id:"cheese", qty:1 }, ms:6*60*1000, xp:12 },
  butter: { id:"butter", name:"Масло", inputs:{"milk": 2}, output:{ id:"butter", qty:1 }, ms:4*60*1000, xp:8 },
  thread: { id:"thread", name:"Нитки", inputs:{"cotton": 3}, output:{ id:"thread", qty:1 }, ms:3*60*1000, xp:6 },
  cloth: { id:"cloth", name:"Тканина", inputs:{"thread": 2}, output:{ id:"cloth", qty:1 }, ms:6*60*1000, xp:12 },
  twine: { id:"twine", name:"Мотузка", inputs:{"cotton": 2}, output:{ id:"twine", qty:1 }, ms:3*60*1000, xp:6 },
  sack: { id:"sack", name:"Мішок", inputs:{"twine": 3}, output:{ id:"sack", qty:1 }, ms:5*60*1000, xp:10 },
  wood: { id:"wood", name:"Заготівля деревини", inputs:{}, output:{ id:"wood", qty:3 }, ms:3*60*1000, xp:2 },
  plank: { id:"plank", name:"Дошки", inputs:{ wood:3 }, output:{ id:"plank", qty:1 }, ms:4*60*1000, xp:4 },
  ingot: { id:"ingot", name:"Металевий злиток", inputs:{ ore:2, coal:1 }, output:{ id:"ingot", qty:1 }, ms:6*60*1000, xp:8 },
  nails: { id:"nails", name:"Цвяхи", inputs:{ ingot:1 }, output:{ id:"nails", qty:5 }, ms:3*60*1000, xp:4 },
  fert: { id:"fert", name:"Добриво: грядки −50% часу", inputs:{ wheat:10, cabbage:5 }, output:{ id:"fert", qty:1 }, ms:5*60*1000, xp:10 },
  feed: { id:"feed", name:"Корм: тварини −50% часу", inputs:{ wheat:8, carrot:8 }, output:{ id:"feed", qty:1 }, ms:5*60*1000, xp:10 },
  elixir: { id:"elixir", name:"Еліксир: виробництво −50% часу", inputs:{ gem:1, honey:2 }, output:{ id:"elixir", qty:1 }, ms:10*60*1000, xp:20 },
  flour:      { id:"flour",      name:"Борошно",            inputs:{ wheat:3 },                        output:{ id:"flour", qty:1 },      ms:2*60*1000, xp:2 },
  starch:     { id:"starch",     name:"Крохмаль",           inputs:{ potato:2 },                       output:{ id:"starch", qty:1 },     ms:3*60*1000, xp:2 },
  bread:      { id:"bread",      name:"Хліб",               inputs:{ flour:2 },                        output:{ id:"bread", qty:1 },      ms:3*60*1000, xp:4 },
  pie:        { id:"pie",        name:"Гарбузовий пиріг",   inputs:{ flour:1, pumpkin:2, egg:1 },      output:{ id:"pie", qty:1 },        ms:6*60*1000, xp:8 },
  can_carrot: { id:"can_carrot", name:"Консерви з моркви",  inputs:{ carrot:4 },                       output:{ id:"can_carrot", qty:1 }, ms:4*60*1000, xp:4 },
  sauerkraut: { id:"sauerkraut", name:"Квашена капуста",    inputs:{ cabbage:4 },                      output:{ id:"sauerkraut", qty:1 }, ms:5*60*1000, xp:5 },
  jam:        { id:"jam",        name:"Гарбузовий джем",    inputs:{ pumpkin:3 },                      output:{ id:"jam", qty:1 },        ms:7*60*1000, xp:7 },
  // шахта: рецепти без сировини (працівники з'являться разом із мешканцями)
  stone:      { id:"stone",      name:"Видобуток каменю",    inputs:{},  output:{ id:"stone", qty:3 }, ms:4*60*1000,  xp:3 },
  ore:        { id:"ore",        name:"Видобуток металевої руди", inputs:{},  output:{ id:"ore", qty:2 },   ms:8*60*1000,  xp:6, minLevel:2 },
  coal:       { id:"coal",       name:"Видобуток вугілля",   inputs:{},  output:{ id:"coal", qty:3 },  ms:6*60*1000,  xp:4 },
  gem:        { id:"gem",        name:"Пошук самоцвітів",    inputs:{},  output:{ id:"gem", qty:1 },   ms:30*60*1000, xp:12, minLevel:3 },
};

const BUILDINGS = {
  coop: { id:"coop", name:"Курник",        cost:40,  icon:"🏚️", unlockLevel:1, xp:8,  slots:4, animalType:"chicken", sprite:"coop_2x2_user", size:{w:2,h:2}, maxCount:4, buildMs:3*60*1000, constructingSprite:"coop_2x2_user" },
  sty:  { id:"sty",  name:"Свинарник",     cost:70,  icon:"🐖", unlockLevel:7, xp:10, slots:4, animalType:"pig",     sprite:"sty_2x2_user",  size:{w:2,h:2}, spriteOffsetX:6, spriteOffsetY:-10, maxCount:6, buildMs:6*60*1000, constructingSprite:"sty_2x2_user" },
  barn: {
    id:"barn", name:"Амбар", icon:"🌾", xp:25,
    sprite:"barn_built", constructingSprite:"barn_foundation",
    constructingStages: ["barn_foundation", "barn_stage2", "barn_stage3", "barn_built"],
    size:{w:3,h:3}, maxCount:3, buildMs:30*60*1000, capacityBonus:500,
    tiers: [
      { unlockLevel:5,  cost:5000 },
      { unlockLevel:12, cost:7500 },
      { unlockLevel:20, cost:10000 },
    ],
  },
  apiary: {
    id:"apiary", name:"Пасіка", icon:"🐝", cost:3000, unlockLevel:10, xp:22,
    sprite:"apiary_final", constructingSprite:"apiary_stage1",
    constructingStages: ["apiary_stage1", "apiary_stage2", "apiary_stage3", "apiary_final"],
    size:{w:2,h:2}, maxCount:2, buildMs:20*60*1000, slots:4, animalType:"bee",
  },
  flowerpatch: {
    id:"flowerpatch", name:"Квіткова галявина", icon:"🌼", cost:80, unlockLevel:8, xp:3,
    isDecor:true, size:{w:1,h:1}, spriteOffsetY:-36,
    spriteVariants: ["flower_1","flower_2","flower_3","flower_4","flower_5","flower_6"],
  },
  mill: {
    id:"mill", name:"Млин", icon:"⚙️", cost:2500, unlockLevel:6, xp:50,
    sprite:"bld_mill_body", art:{ kind:"mill", w:300 }, constructingStages:["bld_mill_s1","bld_mill_s2"],
    size:{w:2,h:2}, maxCount:2, buildMs:5*60*1000,
    production:{ slots:2, recipes:["flour","starch"] },
  },
  bakery: {
    id:"bakery", name:"Пекарня", icon:"🥖", cost:6000, unlockLevel:11, xp:110,
    sprite:"bld_bak_idle", art:{ kind:"bakery", w:300 }, constructingStages:["bld_bak_s1","bld_bak_s2","bld_bak_s3"],
    size:{w:2,h:2}, maxCount:2, buildMs:8*60*1000,
    production:{ slots:2, recipes:["bread","pie"] },
  },
  cannery: {
    id:"cannery", name:"Консервний цех", icon:"🥫", cost:12000, unlockLevel:15, xp:220,
    size:{w:2,h:2}, maxCount:2, buildMs:12*60*1000,
    production:{ slots:2, recipes:["can_carrot","sauerkraut","jam"] },
    hidden:true, // на паузі: не показується в магазині
  },
  sawmill: {
    id:"sawmill", name:"Лісопилка", icon:"🏠", cost:5000, unlockLevel:12, xp:100,
    sprite:"bld_saw_work", art:{ kind:"works", w:300, work:"bld_saw_work" }, constructingStages:["bld_saw_1","bld_saw_2","bld_saw_3"],
    size:{w:2,h:2}, maxCount:2, buildMs:6*60*1000,
    production:{ slots:2, recipes:["wood", "plank"] },
  },
  forge: {
    id:"forge", name:"Кузня", icon:"🏠", cost:9000, unlockLevel:20, xp:180,
    sprite:"bld_forge_idle", art:{ kind:"works", w:300, work:"bld_forge_work" }, constructingStages:["bld_forge_1","bld_forge_2","bld_forge_3"],
    size:{w:2,h:2}, maxCount:2, buildMs:6*60*1000,
    production:{ slots:2, recipes:["ingot", "nails"] },
  },
  lab: {
    id:"lab", name:"Обсерваторія-лабораторія", icon:"🏠", cost:20000, unlockLevel:25, xp:400,
    sprite:"bld_lab_work", art:{ kind:"works", w:300, work:"bld_lab_work" }, constructingStages:["bld_lab_1","bld_lab_2","bld_lab_3"],
    size:{w:2,h:2}, maxCount:1, buildMs:6*60*1000, materials:{ plank:10, nails:20 },
    production:{ slots:2, recipes:["fert", "feed", "elixir"] },
  },
  mine: {
    id:"mine", name:"Шахта", icon:"⛏️", cost:8000, unlockLevel:18, xp:150,
    sprite:"bld_mine_l1", art:{ kind:"mine", w:300 }, constructingSprite:"bld_mine_l1",
    levels:[ {}, { cost:12000, reqLevel:22, materials:{ plank:10, nails:10 } }, { cost:35000, reqLevel:30, materials:{ plank:25, ingot:10 } } ],
    size:{w:2,h:2}, maxCount:2, buildMs:15*60*1000,
    production:{ slots:1, slotsByLevel:[1,2,3], recipes:["stone","coal","ore","gem"] },
  },
  dairy: { id:"dairy", name:"Молочарня", icon:"🧀", cost:7000, unlockLevel:13, xp:120,
    sprite:"nx_dairy2", art:{ kind:"works", w:156, work:"nx_dairy2" }, constructingStages:["nx_dairy0","nx_dairy1"],
    size:{w:2,h:2}, maxCount:2, buildMs:8*60*1000, production:{ slots:2, recipes:["milk","cheese","butter"] } },
  weaver: { id:"weaver", name:"Ткацька майстерня", icon:"🧵", cost:9000, unlockLevel:15, xp:140,
    sprite:"nx_weave_l1", art:{ kind:"levels", prefix:"nx_weave_l", w:176 }, constructingSprite:"nx_weave_l1",
    levels:[ {}, { cost:15000, reqLevel:22, materials:{ plank:15, nails:10 } } ],
    size:{w:2,h:2}, maxCount:2, buildMs:10*60*1000, production:{ slots:1, slotsByLevel:[1,3], recipes:["thread","cloth","twine","sack"] } },
};
const WAREHOUSE_BASE_CAPACITY = 500;

function getWarehouseCapacity() {
  let cap = WAREHOUSE_BASE_CAPACITY;
  if (!state.grid) return cap;
  for (let y = 0; y < state.grid.length; y++) {
    for (let x = 0; x < state.grid[y].length; x++) {
      const c = state.grid[y][x];
      if (c.building && c.building.isOrigin && !c.building.constructing) {
        const bdef = BUILDINGS[c.building.buildingId];
        if (bdef && bdef.capacityBonus) cap += bdef.capacityBonus;
      }
    }
  }
  return cap;
}

function getWarehouseUsed() {
  return Object.values(state.inventory).reduce((s, c) => s + c, 0);
}

const LEVEL_REWARDS = {
  2: "Рівень 2! Продовжуй розвивати господарство 🌱",
  3: "Рівень 3! Гарний прогрес 🌾",
};
const LEVEL_BONUS_ITEMS = {
  3:  { seedId:"carrot",  qty:5,  label:"насіння моркви" },
  5:  { seedId:"potato",  qty:5,  label:"насіння картоплі" },
  8:  { seedId:"cabbage", qty:5,  label:"насіння капусти" },
  12: { seedId:"pumpkin", qty:10, label:"насіння гарбуза" },
};
function getLevelUpReward(level) {
  const coins = Math.round(level * 15);
  const bonus = LEVEL_BONUS_ITEMS[level] || null;
  return { coins, bonus };
}

function xpForLevel(level) {
  if (level <= 0) return 0;
  const a = 200, b = 160200/4851; // крок росте з 200 до ~3436, разом ~180k на 99 рівень
  return Math.round(a*level + b*level*(level-1)/2);
}
function levelFromXp(totalXp) {
  let lvl = 1;
  while (totalXp >= xpForLevel(lvl + 1) && lvl < 99) lvl++;
  return lvl;
}

const TIERS = [
  { min:1,  max:15, name:"Бронза",     star:"tierpanel_bronze", color:"#B0651B" },
  { min:16, max:30, name:"Срібло",     star:"tierpanel_silver", color:"#9AA5B1" },
  { min:31, max:50, name:"Золото",     star:"tierpanel_gold",   color:"#D4A017" },
  { min:51, max:75, name:"Кристал",    star:"tierpanel_blue",   color:"#2E86DE" },
  { min:76, max:99, name:"Небесний",   star:"tierpanel_purple", color:"#8E44AD" },
];
function getTier(level) {
  return TIERS.find(t => level >= t.min && level <= t.max) || TIERS[TIERS.length - 1];
}

/* ===================== СТАН ГРИ ===================== */
function placeBuilding(grid, originX, originY, buildingId) {
  const def = BUILDINGS[buildingId];
  const size = def.size || { w: 1, h: 1 };
  const now = Date.now();
  const constructing = !!def.buildMs;
  // декор з варіантами спрайтів (квіткова галявина): при встановленні обирається випадковий
  const variant = def.spriteVariants ? Math.floor(Math.random() * def.spriteVariants.length) : null;
  for (let dy = 0; dy < size.h; dy++) {
    for (let dx = 0; dx < size.w; dx++) {
      const gx = originX + dx, gy = originY + dy;
      if (gy < 0 || gy >= GRID_SIZE || gx < 0 || gx >= GRID_SIZE) continue;
      grid[gy][gx].nature = null; // кущі/трава під будівлею зникають
      grid[gy][gx].building = {
        buildingId,
        originX, originY,
        isOrigin: (dx === 0 && dy === 0),
        constructing,
        startedAt: now,
        readyAt: constructing ? now + growDuration(def.buildMs) : now,
        ...(variant != null ? { variant } : {}),
      };
    }
  }
}

function canPlaceBuilding(grid, originX, originY, buildingId) {
  const def = BUILDINGS[buildingId];
  const size = def.size || { w: 1, h: 1 };
  for (let dy = 0; dy < size.h; dy++) {
    for (let dx = 0; dx < size.w; dx++) {
      const gx = originX + dx, gy = originY + dy;
      if (gy < 0 || gy >= GRID_SIZE || gx < 0 || gx >= GRID_SIZE) return false;
      const c = grid[gy][gx];
      if (c.building || c.plant || c.type === "tilled") return false;
      if (c.nature && NATURE[c.nature] && !NATURE_CLEARABLE.has(NATURE[c.nature].cat)) return false;
    }
  }
  return true;
}

// Коли гравець клікає клітинку, щоб побудувати щось розміром >1x1, інтуїтивно очікується,
// що клітинка під курсором - це "передній" (найближчий до глядача) кутик будівлі,
// а не задній/верхній origin. Тому зсуваємо фактичний origin вліво-вгору на (size-1),
// щоб клікнута клітинка стала переднім кутиком 2x2 (чи більшої) плями.
function buildOriginFromClick(clickX, clickY, size) {
  const ox = Math.max(0, Math.min(GRID_SIZE - size.w, clickX - (size.w - 1)));
  const oy = Math.max(0, Math.min(GRID_SIZE - size.h, clickY - (size.h - 1)));
  return { x: ox, y: oy };
}

function createEmptyGrid() {
  const grid = [];
  for (let y = 0; y < GRID_SIZE; y++) {
    const row = [];
    for (let x = 0; x < GRID_SIZE; x++) {
      row.push({ type: "grass", plant: null, building: null, animalSlots: [] });
    }
    grid.push(row);
  }
  const startOffset = Math.floor((GRID_SIZE - OLD_GRID_SIZE) / 2);
  placeBuilding(grid, startOffset + 8, startOffset + 1, "coop");
  // курник стоїть з самого початку, але порожній - курку гравець купує сам у магазині
  for (let y = startOffset + 5; y <= startOffset + 6; y++) {
    for (let x = startOffset + 4; x <= startOffset + 7; x++) grid[y][x].type = "tilled";
  }
  return grid;
}

function defaultState() {
  return {
    coins: 60,
    xp: 0,
    inventory: {},
    seeds: { wheat: 3, carrot: 2, potato: 1 },
    grid: createEmptyGrid(),
    dayStartedAt: Date.now(),
    lastLevelSeen: 1,
    gameSpeed: 1,
    stats: { cropsHarvested: 0, produceCollected: 0, coinsEarnedTotal: 0, harvestByCrop: {}, coinsByCrop: {} },
    quests: { active: [], claimed: [] },
    claimedLevelRewards: [],
    achievements: { claimed: [] },
    traderPurchased: {},
    activeSeedId: "wheat",
    activeFeedId: "chicken_feed",
    crystals: 0,
    feed: { chicken_feed: 0, pig_feed: 0, chicken_feed_2x: 0, pig_feed_2x: 0 },
  };
}

// Скільки реального часу має минути, щоб таймер (ріст/виробництво) вважався виконаним,
// з урахуванням обраної в налаштуваннях швидкості гри (1x/2x).
function growDuration(baseMs) {
  return baseMs / ((state && state.gameSpeed) || 1);
}

let state = null;
let selectedTool = "hoe"; // hoe | seed:<id> | harvest | collect | build:<id>
let view = { scale: 1, x: 0, y: 0 };
// найбільше віддалення: все ігрове поле вміщується на екран
function minZoom() {
  return Math.min(window.innerWidth / (GRID_SIZE * TILE_W * 1.04), window.innerHeight / (GRID_SIZE * TILE_H * 1.04));
}
function clampView() {
  // Невидима стіна: не дає прогорнути карту за межі ферми.
  // Запас залежить від зуму: на 2x — 100px, на 1.5x — 300px (лінійна залежність між ними).
  const farmW = GRID_SIZE * TILE_W;
  const farmH = GRID_SIZE * TILE_H;
  const vpW = window.innerWidth;
  const vpH = window.innerHeight;
  view.scale = Math.max(minZoom(), Math.min(2, view.scale));
  const margin = 40;
  const maxPanX = Math.max(0, (farmW * view.scale) / 2 - vpW / 2 + margin);
  const maxPanY = Math.max(0, (farmH * view.scale) / 2 - vpH / 2 + margin);
  view.x = Math.max(-maxPanX, Math.min(maxPanX, view.x));
  view.y = Math.max(-maxPanY, Math.min(maxPanY, view.y));
}

// ---------- Торговий кораблик ----------
// Координати у % відносно #worldborder-water (де намальована бухта з причалом)
// Точні координати (px, відносно #worldborder-water), виміряні гравцем прапорцями на сітці.
// Точні координати з редактора сцени (гравець сам розставив і виміряв кожен об'єкт).
// Точні координати з нового розміщення (12.07 21:36).
const TRADER_START    = { x: 3113, y: 5299 };  // повернуто до попереднього шляху (до дзеркалення)
const TRADER_DOCK      = { x: 1787, y: 4275 };  // центр "Човен (фініш)"
const TRADER_NPC_SPOT  = { x: 2086, y: 4149 };  // точний прапорець гравця
const TRADER_CLEARING  = { x: 2049, y: 4093 };  // центр "Будка"
const TRADER_STALL_POS = { x: 2049, y: 4093 };

// Декор набережної/берега/пірса прибрано на прохання гравця — текстури не пасували одна одній.
// Кораблик, торговець і будка лишаються на тих самих координатах, що й раніше.
// Декор нового варіанту річки (гравець зібрав вручну в редакторі сцени, 12.07 21:36).
const SCENE_DECOR = [
  { spriteKey: "river5", left: 1407, top: 3936, w: 900, h: 600 },  // Річка 5 #2
  { spriteKey: "river3", left: 801,  top: 3453, w: 729, h: 552 },  // Річка 3 #1
  { spriteKey: "river3", left: 2085, top: 4498, w: 900, h: 600 },  // Річка 3 #2
  { spriteKey: "river2", left: 2663, top: 4999, w: 900, h: 600 },  // Річка 2 #2
  { spriteKey: "shore2", left: 2557, top: 5510, w: 600, h: 600 },  // Набережна 2 #1
  { spriteKey: "river1", left: 53,   top: 2900, w: 900, h: 600 },  // Річка 1 #5
  { spriteKey: "river3", left: 3253, top: 5534, w: 900, h: 600 },  // Річка 3 #1 (бонус, друга штука "Річка 4 #1" пропущена)
];

function renderSceneDecor() {
  document.querySelectorAll(".decor-piece").forEach(el => el.remove());
  const border = document.getElementById("worldborder");
  if (!border) return;
  SCENE_DECOR.forEach(d => {
    const el = document.createElement("div");
    el.className = "decor-piece";
    el.style.left = d.left + "px";
    el.style.top = d.top + "px";
    el.style.width = d.w + "px";
    el.style.height = d.h + "px";
    el.style.backgroundImage = SPRITES[d.spriteKey] ? `url(${SPRITES[d.spriteKey]})` : "none";
    el.dataset.spriteKey = d.spriteKey;
    border.appendChild(el);
  });
}


let traderState = "away"; // away | sailing | docked | present | leaving
let traderWaveTimer = null;

/* ===================== ДЕБАГ-СІТКА ДЛЯ ТОЧНИХ КООРДИНАТ ===================== */
let debugGridOn = false;
const DEBUG_GEOM = {};

let editorModeOn = false; // false = флажки, true = редактор сцени
let cameraFrozen = false;

function toggleCameraFreeze() {
  cameraFrozen = !cameraFrozen;
  const btn = document.getElementById("freeze-btn");
  if (btn) {
    btn.classList.toggle("active", cameraFrozen);
    btn.textContent = cameraFrozen ? "🔓 Розморозити камеру" : "🔒 Заморозити камеру";
  }
}

function toggleDebugGrid() {
  debugGridOn = !debugGridOn;
  const btn = document.getElementById("grid-btn");
  const canvas = document.getElementById("debug-grid-canvas");
  const switchBtn = document.getElementById("mode-switch-btn");
  if (btn) btn.classList.toggle("active", debugGridOn);
  if (canvas) canvas.style.display = debugGridOn ? "block" : "none";
  if (switchBtn) switchBtn.style.display = debugGridOn ? "inline-flex" : "none";
  if (debugGridOn) drawDebugGrid();
  if (!debugGridOn) { flagMode = null; updateFlagButtonsUI(); }
  applyToolbarMode();
}

function toggleEditorMode() {
  editorModeOn = !editorModeOn;
  applyToolbarMode();
}

function applyToolbarMode() {
  const flagToolbar = document.getElementById("flag-toolbar");
  const editorToolbar = document.getElementById("editor-toolbar");
  const switchBtn = document.getElementById("mode-switch-btn");
  const showFlags = debugGridOn && !editorModeOn;
  const showEditor = debugGridOn && editorModeOn;
  if (flagToolbar) flagToolbar.classList.toggle("on", showFlags);
  if (editorToolbar) editorToolbar.classList.toggle("on", showEditor);
  if (switchBtn) switchBtn.textContent = editorModeOn ? "🚩 Режим: редактор" : "🛠️ Режим: прапорці";
}

/* ===================== ПРАПОРЦІ (ручне розмічення координат) ===================== */
const FLAG_LIMITS = { river: 2, dock: 1, boat: 2, fogYes: 12, fogNo: 12 };
const FLAG_LABELS = { river: "Річка", dock: "Причал", boat: "Човен", fogYes: "Туман тут", fogNo: "Без туману тут" };
const FLAG_COLORS = { river: "#00c8ff", dock: "#ff3c3c", boat: "#ffd400", fogYes: "#9b59b6", fogNo: "#2ecc71" };
let flagMode = null;
const flags = { river: [], dock: [], boat: [], fogYes: [], fogNo: [] };

function setFlagMode(type) {
  flagMode = (flagMode === type) ? null : type;
  updateFlagButtonsUI();
}

function updateFlagButtonsUI() {
  document.querySelectorAll(".flag-type-btn").forEach(b => {
    b.classList.toggle("active", b.dataset.flag === flagMode);
  });
  const status = document.getElementById("flag-status");
  if (status) {
    if (flagMode) {
      const n = flags[flagMode].length, max = FLAG_LIMITS[flagMode];
      status.textContent = `${FLAG_LABELS[flagMode]}: постав точку ${n + 1} з ${max} — тапни по карті`;
    } else {
      status.textContent = "Обери тип прапорця, потім тапни по карті";
    }
  }
}

// Переводить координати тапу на екрані (clientX/clientY) у координати світу
// (ту саму систему, що й дебаг-сітка: 0,0 = верхній лівий кут #worldborder)
function screenToWorld(clientX, clientY) {
  const viewportEl = document.getElementById("viewport");
  const rect = viewportEl.getBoundingClientRect();
  const vx = clientX - rect.left, vy = clientY - rect.top;
  const cx = rect.width / 2, cy = rect.height / 2;
  const dx = (vx - cx - view.x) / view.scale;
  const dy = (vy - cy - view.y) / view.scale;
  const worldX = (DEBUG_GEOM.borderW || 0) / 2 + dx;
  const worldY = (DEBUG_GEOM.borderH || 0) / 2 + dy;
  return { x: Math.round(worldX), y: Math.round(worldY) };
}

function handleFlagTap(clientX, clientY) {
  if (!flagMode) return;
  const p = screenToWorld(clientX, clientY);
  const arr = flags[flagMode];
  const max = FLAG_LIMITS[flagMode];
  if (arr.length >= max) arr.shift(); // нова точка замінює найстарішу
  arr.push(p);
  updateFlagButtonsUI();
  renderFlagMarkers();
}

function renderFlagMarkers() {
  document.querySelectorAll(".flag-marker").forEach(el => el.remove());
  const border = document.getElementById("worldborder");
  if (!border) return;
  Object.keys(flags).forEach(type => {
    flags[type].forEach((p, i) => {
      const el = document.createElement("div");
      el.className = "flag-marker";
      el.style.left = p.x + "px";
      el.style.top = p.y + "px";
      const seq = flags[type].length > 1 ? (i === 0 ? " (початок)" : " (кінець)") : "";
      el.innerHTML = `<div class="flag-dot" style="background:${FLAG_COLORS[type]}"></div>
        <div class="flag-label" style="color:${FLAG_COLORS[type]}">${FLAG_LABELS[type]}${seq}: ${p.x},${p.y}</div>`;
      border.appendChild(el);
    });
  });
}

function clearFlags() {
  flags.river = []; flags.dock = []; flags.boat = [];
  renderFlagMarkers();
  updateFlagButtonsUI();
}

function showFlagResults() {
  const lines = [];
  const anyFlags = flags.river.length || flags.dock.length || flags.boat.length || flags.fogYes.length || flags.fogNo.length;
  if (!anyFlags) {
    lines.push("Прапорців ще немає — постав хоча б один на карті.");
  } else {
    if (flags.dock.length) {
      lines.push("⚓ Причал:");
      flags.dock.forEach(p => lines.push(`   left=${p.x}  top=${p.y}`));
      lines.push("");
    }
    if (flags.river.length) {
      lines.push("🌊 Річка:");
      flags.river.forEach((p, i) => lines.push(`   ${i === 0 ? "початок" : "кінець"}: left=${p.x}  top=${p.y}`));
      lines.push("");
    }
    if (flags.boat.length) {
      lines.push("🚤 Шлях човна:");
      flags.boat.forEach((p, i) => lines.push(`   ${i === 0 ? "звідки" : "куди"}: left=${p.x}  top=${p.y}`));
      lines.push("");
    }
    if (flags.fogYes.length) {
      lines.push("🌫️ Тут МАЄ бути туман:");
      flags.fogYes.forEach((p, i) => lines.push(`   точка ${i + 1}: left=${p.x}  top=${p.y}`));
      lines.push("");
    }
    if (flags.fogNo.length) {
      lines.push("☀️ Тут туману НЕ МАЄ бути:");
      flags.fogNo.forEach((p, i) => lines.push(`   точка ${i + 1}: left=${p.x}  top=${p.y}`));
      lines.push("");
    }
  }
  document.getElementById("flag-results-text").textContent = lines.join("\n");
  document.getElementById("flag-results-overlay").classList.add("on");
}

function closeFlagResults() {
  document.getElementById("flag-results-overlay").classList.remove("on");
}

/* ===================== РЕДАКТОР СЦЕНИ (перетягування/ресайз/нахил) ===================== */
const ASSET_DEFS = {
  pier:     { label: "Пірс",              spriteKey: "water_corner", multi: true,  w: 500, h: 500 },
  shore:    { label: "Набережна",         spriteKey: "water_corner", multi: true,  w: 600, h: 600 },
  shore2:   { label: "Набережна 2",       spriteKey: "shore2",       multi: true,  w: 600, h: 600 },
  river1:   { label: "Річка 1",           spriteKey: "river1",       multi: true,  w: 900, h: 600 },
  river2:   { label: "Річка 2",           spriteKey: "river2",       multi: true,  w: 900, h: 600 },
  river3:   { label: "Річка 3",           spriteKey: "river3",       multi: true,  w: 900, h: 600 },
  river4:   { label: "Річка 4",           spriteKey: "river4",       multi: true,  w: 900, h: 600 },
  river5:   { label: "Річка 5",           spriteKey: "river5",       multi: true,  w: 900, h: 600 },
  water:    { label: "Вода",              spriteKey: "water_bg",     multi: true,  w: 800, h: 800 },
  boatStart:{ label: "Човен (старт)",     spriteKey: "trader_boat",  multi: false, w: 300, h: 210 },
  boatEnd:  { label: "Човен (фініш)",     spriteKey: "trader_boat",  multi: false, w: 300, h: 210 },
  trader:   { label: "Торговець",         spriteKey: "trader_idle",  multi: false, w: 120, h: 220 },
  stall:    { label: "Будка",             spriteKey: "trader_stall", multi: false, w: 200, h: 200 },
};
let sceneAssets = [];      // { id, type, left, top, width, height, rot }
let sceneAssetSeq = 1;
let sceneTypeCounters = {};
let selectedAssetId = null;

function viewportCenterWorld() {
  const viewportEl = document.getElementById("viewport");
  const rect = viewportEl.getBoundingClientRect();
  return screenToWorld(rect.left + rect.width / 2, rect.top + rect.height / 2);
}

function addSceneAsset(type) {
  const def = ASSET_DEFS[type];
  if (!def) return;
  if (!def.multi) {
    // одиничний тип — прибираємо попередній екземпляр, якщо є
    sceneAssets = sceneAssets.filter(a => a.type !== type);
  }
  const c = viewportCenterWorld();
  sceneTypeCounters[type] = (sceneTypeCounters[type] || 0) + 1;
  const asset = {
    id: "a" + (sceneAssetSeq++),
    type,
    index: sceneTypeCounters[type],
    left: Math.round(c.x - def.w / 2),
    top: Math.round(c.y - def.h / 2),
    width: def.w,
    height: def.h,
    rot: 0,
  };
  sceneAssets.push(asset);
  selectedAssetId = asset.id;
  renderSceneAssets();
}

function selectSceneAsset(id) {
  selectedAssetId = (selectedAssetId === id) ? null : id;
  renderSceneAssets();
}

function deleteSceneAsset(id) {
  sceneAssets = sceneAssets.filter(a => a.id !== id);
  if (selectedAssetId === id) selectedAssetId = null;
  renderSceneAssets();
}

function clearSceneAssets() {
  sceneAssets = [];
  selectedAssetId = null;
  sceneTypeCounters = {};
  renderSceneAssets();
}

function renderSceneAssets() {
  document.querySelectorAll(".scene-asset").forEach(el => el.remove());
  const border = document.getElementById("worldborder");
  if (border) {
    sceneAssets.forEach(a => {
      const def = ASSET_DEFS[a.type];
      const el = document.createElement("div");
      el.className = "scene-asset" + (a.id === selectedAssetId ? " selected" : "");
      el.dataset.id = a.id;
      el.style.left = a.left + "px";
      el.style.top = a.top + "px";
      el.style.width = a.width + "px";
      el.style.height = a.height + "px";
      el.style.transform = `rotate(${a.rot}deg)`;
      el.style.backgroundImage = SPRITES[def.spriteKey] ? `url(${SPRITES[def.spriteKey]})` : "none";

      const label = document.createElement("div");
      label.className = "scene-asset-label";
      label.textContent = `${def.label} #${a.index}`;
      el.appendChild(label);

      if (a.id === selectedAssetId) {
        ["nw", "ne", "sw", "se"].forEach(corner => {
          const h = document.createElement("div");
          h.className = "resize-handle " + corner;
          h.addEventListener("pointerdown", (e) => startResize(e, a.id, corner));
          el.appendChild(h);
        });
        const stick = document.createElement("div");
        stick.className = "rotate-stick";
        el.appendChild(stick);
        const rh = document.createElement("div");
        rh.className = "rotate-handle";
        rh.addEventListener("pointerdown", (e) => startRotate(e, a.id));
        el.appendChild(rh);
      }

      el.addEventListener("pointerdown", (e) => {
        if (e.target !== el && e.target !== label) return; // не body, а хендл — пропускаємо
        selectSceneAsset(a.id);
        startDrag(e, a.id);
      });
      ["touchstart", "touchmove", "touchend", "mousedown"].forEach(evt => {
        el.addEventListener(evt, (e) => e.stopPropagation(), { passive: false });
      });

      border.appendChild(el);
    });
  }
  renderEditorList();
}

function renderEditorList() {
  const list = document.getElementById("editor-list");
  if (!list) return;
  list.innerHTML = "";
  sceneAssets.forEach(a => {
    const def = ASSET_DEFS[a.type];
    const row = document.createElement("div");
    row.className = "editor-list-item" + (a.id === selectedAssetId ? " selected" : "");
    row.innerHTML = `<span>${def.label} #${a.index}: left=${a.left} top=${a.top} w=${a.width} h=${a.height} rot=${a.rot}°</span>`;
    const btn = document.createElement("button");
    btn.textContent = "✕";
    btn.onclick = (ev) => { ev.stopPropagation(); deleteSceneAsset(a.id); };
    row.appendChild(btn);
    row.addEventListener("click", () => selectSceneAsset(a.id));
    list.appendChild(row);
  });
}

function getAsset(id) { return sceneAssets.find(a => a.id === id); }

function startDrag(e, id) {
  e.preventDefault(); e.stopPropagation();
  const a = getAsset(id);
  if (!a) return;
  const startX = e.clientX, startY = e.clientY;
  const startLeft = a.left, startTop = a.top;
  function onMove(ev) {
    const dx = (ev.clientX - startX) / view.scale;
    const dy = (ev.clientY - startY) / view.scale;
    a.left = Math.round(startLeft + dx);
    a.top = Math.round(startTop + dy);
    renderSceneAssets();
    selectedAssetId = id; // renderSceneAssets скидає лише DOM, стан лишається
  }
  function onUp() {
    window.removeEventListener("pointermove", onMove);
    window.removeEventListener("pointerup", onUp);
  }
  window.addEventListener("pointermove", onMove);
  window.addEventListener("pointerup", onUp);
}

function startResize(e, id, corner) {
  e.preventDefault(); e.stopPropagation();
  const a = getAsset(id);
  if (!a) return;
  const startX = e.clientX, startY = e.clientY;
  const start = { left: a.left, top: a.top, width: a.width, height: a.height };
  function onMove(ev) {
    const dx = (ev.clientX - startX) / view.scale;
    const dy = (ev.clientY - startY) / view.scale;
    if (corner === "se") {
      a.width = Math.max(20, Math.round(start.width + dx));
      a.height = Math.max(20, Math.round(start.height + dy));
    } else if (corner === "sw") {
      a.width = Math.max(20, Math.round(start.width - dx));
      a.height = Math.max(20, Math.round(start.height + dy));
      a.left = Math.round(start.left + (start.width - a.width));
    } else if (corner === "ne") {
      a.width = Math.max(20, Math.round(start.width + dx));
      a.height = Math.max(20, Math.round(start.height - dy));
      a.top = Math.round(start.top + (start.height - a.height));
    } else if (corner === "nw") {
      a.width = Math.max(20, Math.round(start.width - dx));
      a.height = Math.max(20, Math.round(start.height - dy));
      a.left = Math.round(start.left + (start.width - a.width));
      a.top = Math.round(start.top + (start.height - a.height));
    }
    renderSceneAssets();
    selectedAssetId = id;
  }
  function onUp() {
    window.removeEventListener("pointermove", onMove);
    window.removeEventListener("pointerup", onUp);
  }
  window.addEventListener("pointermove", onMove);
  window.addEventListener("pointerup", onUp);
}

function startRotate(e, id) {
  e.preventDefault(); e.stopPropagation();
  const a = getAsset(id);
  if (!a) return;
  const el = document.querySelector(`.scene-asset[data-id="${id}"]`);
  function onMove(ev) {
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2, cy = rect.top + rect.height / 2;
    const angle = Math.atan2(ev.clientY - cy, ev.clientX - cx) * 180 / Math.PI;
    a.rot = Math.round(angle + 90);
    renderSceneAssets();
    selectedAssetId = id;
  }
  function onUp() {
    window.removeEventListener("pointermove", onMove);
    window.removeEventListener("pointerup", onUp);
  }
  window.addEventListener("pointermove", onMove);
  window.addEventListener("pointerup", onUp);
}

function showSceneResults() {
  const lines = [];
  if (!sceneAssets.length) {
    lines.push("Об'єктів ще немає — додай хоча б один кнопкою вище.");
  } else {
    sceneAssets.forEach(a => {
      const def = ASSET_DEFS[a.type];
      lines.push(`${def.label} #${a.index}:`);
      lines.push(`   left=${a.left}  top=${a.top}  width=${a.width}  height=${a.height}  rot=${a.rot}°`);
      lines.push("");
    });
  }
  document.getElementById("scene-results-text").textContent = lines.join("\n");
  document.getElementById("scene-results-overlay").classList.add("on");
}

function closeSceneResults() {
  document.getElementById("scene-results-overlay").classList.remove("on");
}

function drawDebugGrid() {
  const canvas = document.getElementById("debug-grid-canvas");
  if (!canvas || !DEBUG_GEOM.borderW) return;
  const W = DEBUG_GEOM.borderW, H = DEBUG_GEOM.borderH;
  // Рамка й так величезна (тисячі px), тому НЕ множимо на devicePixelRatio —
  // інакше canvas виходить за ліміт браузера на розмір буфера і малює порожнє біле полотно.
  canvas.width = Math.round(W);
  canvas.height = Math.round(H);
  canvas.style.width = W + "px";
  canvas.style.height = H + "px";
  const ctx = canvas.getContext("2d");
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, W, H);

  const step = 200; // крок сітки в пікселях (в тих же px, що і CSS left/top/right/bottom)
  ctx.font = "18px monospace";
  ctx.lineWidth = 1;

  // Тонкі лінії сітки з підписом координат (0,0 = верхній лівий кут #worldborder)
  for (let x = 0; x <= W; x += step) {
    ctx.strokeStyle = "rgba(255,0,255,0.35)";
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke();
    ctx.fillStyle = "rgba(255,0,255,0.9)";
    ctx.fillText(String(x), x + 3, 18);
  }
  for (let y = 0; y <= H; y += step) {
    ctx.strokeStyle = "rgba(255,0,255,0.35)";
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
    ctx.fillStyle = "rgba(255,0,255,0.9)";
    ctx.fillText(String(y), 3, y + 16);
  }

  // (Стару жовту рамку "межа ферми" прибрано — вона рахувалась неправильно
  // і не збігалась з реальним ромбом поля, тільки плутала.)

  // Великий шар води (блакитним)
  if (DEBUG_GEOM.waterW != null) {
    const wx = DEBUG_GEOM.waterLeft, wy = DEBUG_GEOM.waterTop;
    ctx.strokeStyle = "rgba(0,200,255,0.9)";
    ctx.lineWidth = 3;
    ctx.strokeRect(wx, wy, DEBUG_GEOM.waterW, DEBUG_GEOM.waterH);
    ctx.fillStyle = "rgba(0,200,255,0.95)";
    ctx.fillText(`water: left=${Math.round(wx)} top=${Math.round(wy)} w=${Math.round(DEBUG_GEOM.waterW)} h=${Math.round(DEBUG_GEOM.waterH)}`, wx + 6, wy + 22);
  }

  // Точка причалу, яку задав гравець (зелений хрестик)
  if (DEBUG_GEOM.dockTarget) {
    const tx = DEBUG_GEOM.dockTarget.left, ty = DEBUG_GEOM.dockTarget.top;
    ctx.strokeStyle = "rgba(0,255,90,0.95)";
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(tx - 20, ty); ctx.lineTo(tx + 20, ty); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(tx, ty - 20); ctx.lineTo(tx, ty + 20); ctx.stroke();
    ctx.fillStyle = "rgba(0,255,90,0.95)";
    ctx.fillText(`ціль причалу: left=${tx} top=${ty}`, tx + 24, ty - 8);
  }

  // Сцена причалу (червоним)
  if (DEBUG_GEOM.dockSceneW != null && DEBUG_GEOM.dockTarget) {
    const dx = DEBUG_GEOM.dockTarget.left - DEBUG_GEOM.dockSceneW / 2;
    const dy = DEBUG_GEOM.dockTarget.top - DEBUG_GEOM.dockSceneH / 2;
    ctx.strokeStyle = "rgba(255,60,60,0.95)";
    ctx.lineWidth = 3;
    ctx.strokeRect(dx, dy, DEBUG_GEOM.dockSceneW, DEBUG_GEOM.dockSceneH);
    ctx.fillStyle = "rgba(255,60,60,0.95)";
    ctx.fillText(`dock-scene: left=${Math.round(dx)} top=${Math.round(dy)} 700x700`, dx + 6, dy + 22);
  }
}

function setTraderPos(el, pos) {
  el.style.left = pos.x + "px";
  el.style.top = pos.y + "px";
}

function toggleTraderEvent() {
  const btn = document.getElementById("trader-btn");
  const boat = document.getElementById("trader-boat");
  const npc = document.getElementById("trader-npc");
  const npcImg = npc.querySelector("img");
  const stall = document.getElementById("trader-stall");
  if (!boat || !npc || !stall) return;

  if (traderState === "away") {
    traderState = "sailing";
    if (btn) btn.classList.add("active");

    boat.src = SPRITES["trader_boat"] || "";
    boat.style.transition = "none";
    boat.style.transform = "translate(-50%,-70%) scaleX(-1)"; // ніс човна вперед, пливе зліва направо
    setTraderPos(boat, TRADER_START);
    boat.classList.add("visible");
    void boat.offsetWidth; // форсуємо reflow перед анімацією
    boat.style.transition = "left 5.5s linear, top 5.5s linear, opacity 0.7s ease";
    requestAnimationFrame(() => setTraderPos(boat, TRADER_DOCK));

    setTimeout(() => {
      traderState = "docked";
      npcImg.src = SPRITES["trader_idle"] || "";
      stall.src = SPRITES["trader_stall"] || "";
      npc.style.transition = "none";
      setTraderPos(npc, TRADER_NPC_SPOT);
      npc.classList.add("visible");
      void npc.offsetWidth;

      setTimeout(() => {
        npc.style.transition = "left 1.8s ease, top 1.8s ease, opacity 0.7s ease";
        setTraderPos(npc, TRADER_CLEARING);

        setTimeout(() => {
          setTraderPos(stall, TRADER_STALL_POS);
          stall.classList.add("visible");
          const hitarea = document.getElementById("trader-hitarea");
          if (hitarea) { setTraderPos(hitarea, TRADER_STALL_POS); hitarea.classList.add("visible"); }
          traderState = "present";
          startTraderWave();
          if (typeof showToast === "function") {
            showToast("До причалу пришвартувався торговець! 🛍️");
          }
        }, 1900);
      }, 60);
    }, 5700);
  } else if (traderState === "present" || traderState === "docked") {
    traderState = "leaving";
    stopTraderWave();
    if (btn) btn.classList.remove("active");
    stall.classList.remove("visible");
    const hitarea = document.getElementById("trader-hitarea");
    if (hitarea) hitarea.classList.remove("visible");

    npc.style.transition = "left 1.4s ease, top 1.4s ease, opacity 0.7s ease";
    setTraderPos(npc, TRADER_NPC_SPOT);

    setTimeout(() => {
      npc.classList.remove("visible");
      boat.style.transform = "translate(-50%,-70%) scaleX(1)"; // розвертається носом назад у відкриту воду
      boat.style.transition = "left 5.5s linear, top 5.5s linear, opacity 0.7s ease";
      setTraderPos(boat, TRADER_START);

      setTimeout(() => {
        boat.classList.remove("visible");
        traderState = "away";
        // асортимент торговця оновлюється лише коли він відплив і повернувся заново
        state.traderPurchased = {};
        saveState();
      }, 5700);
    }, 1500);
  }
}

function startTraderWave() {
  const npcImg = document.querySelector("#trader-npc img");
  if (!npcImg) return;
  const frames = ["trader_wave1", "trader_wave2", "trader_wave3", "trader_wave2", "trader_wave1", "trader_idle"];
  let i = 0;
  stopTraderWave();
  traderWaveTimer = setInterval(() => {
    if (i >= frames.length) { stopTraderWave(); return; }
    npcImg.src = SPRITES[frames[i]] || "";
    i++;
  }, 420);
}
function stopTraderWave() {
  if (traderWaveTimer) { clearInterval(traderWaveTimer); traderWaveTimer = null; }
}
let saveTimer = null;
let cellElCache = [];      // [y][x] -> {cellEl, content} - кеш DOM-вузлів, щоб не шукати querySelector щокадру
let cellRenderState = [];  // [y][x] -> останній відрендерений стан, для пропуску зайвих DOM-записів
let lastSlowRenderAt = 0;  // час останнього "повільного" рендеру (трава/рослини/будівлі)
const SLOW_RENDER_INTERVAL_MS = 500; // статичні об'єкти оновлюються 2 рази/сек, не 60

function sanitizeState(s) {
  // захист від старих збережень, де є посилання на культури/тварин/будівлі,
  // яких більше немає у поточній версії гри (інакше гра "зависає" на помилці рендеру)
  if (!s || !s.grid) return defaultState();
  if (!s.traderPurchased) s.traderPurchased = {};
  if (!s.activeSeedId) s.activeSeedId = "wheat";
  if (!s.activeFeedId) s.activeFeedId = "chicken_feed";
  if (s.crystals == null) s.crystals = 0;
  if (!Number.isFinite(s.coins)) {
    s.coins = Number.isFinite(s.stats && s.stats.coinsEarnedTotal) ? s.stats.coinsEarnedTotal : 0;
    console.warn("Баланс монет був NaN — відновлено з статистики.");
  }
  if (!s.feed) s.feed = { chicken_feed: 0, pig_feed: 0, chicken_feed_2x: 0, pig_feed_2x: 0 };
  if (s.grid) {
    const nowMig = Date.now();
    for (let y = 0; y < s.grid.length; y++) {
      for (let x = 0; x < s.grid[y].length; x++) {
        const c = s.grid[y][x];
        if (c && c.animalSlots) {
          c.animalSlots.forEach(a => {
            if (a.hungry === undefined) {
              a.hungry = false;
              a.cycleStart = nowMig;
              a.stageIdx = a.type === "pig" ? 2 : 0; // старі свині вважаються вже дорослими
              a.speedBoost = false;
            }
          });
        }
      }
    }
  }

  // міграція старої (меншої) карти в нову більшу: стара ферма лишається на місці,
  // просто центрується всередині нової, більшої за розміром землі
  if (s.grid.length && s.grid.length < GRID_SIZE) {
    const oldSize = s.grid.length;
    const offset = Math.floor((GRID_SIZE - oldSize) / 2);
    const newGrid = [];
    for (let y = 0; y < GRID_SIZE; y++) {
      const row = [];
      for (let x = 0; x < GRID_SIZE; x++) row.push({ type: "grass", plant: null, building: null, animalSlots: [] });
      newGrid.push(row);
    }
    for (let y = 0; y < oldSize; y++) {
      for (let x = 0; x < oldSize; x++) {
        const cell = s.grid[y][x];
        if (!cell) continue;
        if (cell.building && typeof cell.building.originX === "number") {
          cell.building.originX += offset;
          cell.building.originY += offset;
        }
        newGrid[y + offset][x + offset] = cell;
      }
    }
    s.grid = newGrid;
  }

  for (let y = 0; y < s.grid.length; y++) {
    for (let x = 0; x < s.grid[y].length; x++) {
      const cell = s.grid[y][x];
      if (!cell) continue;
      if (cell.plant && !CROPS[cell.plant.cropId]) {
        cell.plant = null;
        if (cell.type === "tilled") { /* лишаємо зораним, просто без рослини */ }
      }
      // конвертація зі старого формату (одна тварина -> масив) для сумісності зі старими збереженнями
      if (cell.animalSlot !== undefined) {
        cell.animalSlots = cell.animalSlot ? [cell.animalSlot] : [];
        delete cell.animalSlot;
      }
      if (!cell.animalSlots) cell.animalSlots = [];
      if (cell.building && !BUILDINGS[cell.building.buildingId]) {
        cell.building = null;
        cell.animalSlots = [];
      }
      cell.animalSlots = cell.animalSlots.filter(a => ANIMALS[a.type]);
      // зорана раніше земля під деревом/камінням або будівлею - повертаємо траву
      if ((cell.nature || cell.building) && cell.type === "tilled" && !cell.plant) cell.type = "grass";
    }
  }
  // другий прохід: чистимо "клітинки-примари" - ті, що думають, ніби є частиною
  // будівлі (cell.building з originX/originY), але на самій origin-клітинці
  // насправді немає відповідної будівлі (лишилось після знесення/старого багу).
  // Саме такі клітинки виглядають порожньою травою, але не дають ні зорати, ні посадити.
  for (let y = 0; y < s.grid.length; y++) {
    for (let x = 0; x < s.grid[y].length; x++) {
      const cell = s.grid[y][x];
      if (!cell || !cell.building) continue;
      const ox = cell.building.originX, oy = cell.building.originY;
      const originCell = (s.grid[oy] || [])[ox];
      const valid = originCell && originCell.building &&
        originCell.building.isOrigin && originCell.building.buildingId === cell.building.buildingId;
      if (!valid) {
        cell.building = null;
        cell.animalSlots = [];
      }
    }
  }
  if (s.seeds) {
    for (const key of Object.keys(s.seeds)) {
      if (!CROPS[key]) delete s.seeds[key];
    }
  }
  if (s.inventory) {
    for (const key of Object.keys(s.inventory)) {
      if (!PRODUCE[key] && !CROPS[key]) delete s.inventory[key];
    }
  }
  if (typeof s.coins !== "number") s.coins = 60;
  if (typeof s.xp !== "number") s.xp = 0;
  if (typeof s.lastLevelSeen !== "number") s.lastLevelSeen = 1;
  { const actualLevel = levelFromXp(Number(s.xp) || 0); if (s.lastLevelSeen > actualLevel) s.lastLevelSeen = actualLevel; }
  if (!Array.isArray(s.claimedLevelRewards)) s.claimedLevelRewards = [];
  if (typeof s.dayStartedAt !== "number") s.dayStartedAt = Date.now();
  if (s.gameSpeed !== 1 && s.gameSpeed !== 2 && s.gameSpeed !== 5) s.gameSpeed = 1;
  if (!s.stats || typeof s.stats !== "object") s.stats = {};
  s.stats.cropsHarvested = Number(s.stats.cropsHarvested) || 0;
  s.stats.produceCollected = Number(s.stats.produceCollected) || 0;
  s.stats.coinsEarnedTotal = Number(s.stats.coinsEarnedTotal) || 0;
  if (!s.stats.harvestByCrop || typeof s.stats.harvestByCrop !== "object") s.stats.harvestByCrop = {};
  if (!s.stats.coinsByCrop || typeof s.stats.coinsByCrop !== "object") s.stats.coinsByCrop = {};
  if (!s.stats.made || typeof s.stats.made !== "object") s.stats.made = {};
  if (!s.quests || typeof s.quests !== "object") s.quests = { active: [], claimed: [] };
  if (!Array.isArray(s.quests.active)) s.quests.active = [];
  if (!Array.isArray(s.quests.claimed)) s.quests.claimed = [];
  if (!s.achievements || typeof s.achievements !== "object") s.achievements = { claimed: [] };
  if (!Array.isArray(s.achievements.claimed)) s.achievements.claimed = [];
  return s;
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) { state = sanitizeState(JSON.parse(raw)); return; }
  } catch (e) {}
  state = defaultState();
}

function saveState() {
  if (saveTimer) clearTimeout(saveTimer);
  saveTimer = setTimeout(saveStateNow, 500);
}

function saveStateNow() {
  if (window._importing) return;
  if (saveTimer) { clearTimeout(saveTimer); saveTimer = null; }
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (e) {}
}

// довідково: коли вкладку згортають/закривають, звичайний setTimeout(500мс) може не встигнути
// відпрацювати - тож тут форсуємо негайне збереження на ці події, щоб прогрес точно не губився.
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "hidden" && state) saveStateNow();
});
window.addEventListener("pagehide", () => { if (state) saveStateNow(); });
window.addEventListener("beforeunload", () => { if (state) saveStateNow(); });

function getLevel() { return levelFromXp(state.xp); }

const QUEST_DEFS = [
  { id:"harvest_wheat_50",   title:"Зберіть 50 пшениці",              icon:"🌾", get:s => s.stats.harvestByCrop.wheat||0,   target:50,    reward:50 },
  { id:"harvest_wheat_250",  title:"Зберіть 250 пшениці",             icon:"🌾", get:s => s.stats.harvestByCrop.wheat||0,   target:250,   reward:150 },
  { id:"harvest_carrot_100", title:"Зберіть 100 моркви",              icon:"🥕", get:s => s.stats.harvestByCrop.carrot||0,  target:100,   reward:80 },
  { id:"crops_total_500",    title:"Зберіть 500 будь-яких культур",   icon:"🧺", get:s => s.stats.cropsHarvested||0,        target:500,   reward:250 },
  { id:"coins_total_5000",   title:"Заробіть 5000 монет за всю гру",  icon:"💰", get:s => s.stats.coinsEarnedTotal||0,      target:5000,  reward:300 },
  { id:"coins_total_10000",  title:"Заробіть 10000 монет за всю гру", icon:"💰", get:s => s.stats.coinsEarnedTotal||0,      target:10000, reward:500 },
  { id:"coins_wheat_3000",   title:"Заробіть 3000 монет саме на пшениці", icon:"🌾", get:s => s.stats.coinsByCrop.wheat||0, target:3000,  reward:200 },
  { id:"level_10",           title:"Досягніть 10 рівня",              icon:"⭐", get:s => getLevel(),                       target:10,    reward:200 },
  { id:"produce_100",        title:"Зберіть 100 продукції тварин",    icon:"🥚", get:s => s.stats.produceCollected||0,      target:100,   reward:120 },
  { id:"animals_3",          title:"Придбайте 3 тварин",              icon:"🐔", get:s => s.stats.animalsBought||0,         target:3,     reward:100 },
  { id:"q_potato_60", title:"Зберіть 60 картоплі", icon:"potato_item", get:s=>s.stats.harvestByCrop.potato||0, target:60, reward:120, crystals:0, diff:0 },
  { id:"q_cabbage_60", title:"Зберіть 60 капусти", icon:"cabbage_item", get:s=>s.stats.harvestByCrop.cabbage||0, target:60, reward:140, crystals:0, diff:0 },
  { id:"q_egg_25", title:"Зберіть 25 яєць", icon:"u_egg", get:s=>(s.stats.made||{}).egg||0, target:25, reward:150, crystals:0, diff:0 },
  { id:"q_flour_10", title:"Змеліть 10 борошна", icon:"item_flour_sack", get:s=>(s.stats.made||{}).flour||0, target:10, reward:200, crystals:0, diff:0 },
  { id:"q_stone_30", title:"Видобудьте 30 каменю", icon:"item_stone", get:s=>(s.stats.made||{}).stone||0, target:30, reward:200, crystals:0, diff:0 },
  { id:"q_coop_2", title:"Майте 2 курники", icon:"ui_house", get:s=>countBuildingsOfType("coop"), target:2, reward:150, crystals:0, diff:0 },
  { id:"q_flowers_6", title:"Посадіть 6 квіткових галявин", icon:"ui_clover", get:s=>countBuildingsOfType("flowerpatch"), target:6, reward:200, crystals:0, diff:0 },
  { id:"q_pumpkin_200", title:"Зберіть 200 гарбузів", icon:"pumpkin_item", get:s=>s.stats.harvestByCrop.pumpkin||0, target:200, reward:600, crystals:0, diff:1 },
  { id:"q_bread_25", title:"Спечіть 25 хлібів", icon:"item_bread", get:s=>(s.stats.made||{}).bread||0, target:25, reward:900, crystals:0, diff:1 },
  { id:"q_starch_30", title:"Отримайте 30 крохмалю", icon:"item_flour_bowl", get:s=>(s.stats.made||{}).starch||0, target:30, reward:700, crystals:0, diff:1 },
  { id:"q_coal_90", title:"Видобудьте 90 вугілля", icon:"item_coal", get:s=>(s.stats.made||{}).coal||0, target:90, reward:800, crystals:0, diff:1 },
  { id:"q_meat_40", title:"Отримайте 40 шт. м'яса", icon:"u_meat", get:s=>(s.stats.made||{}).meat||0, target:40, reward:1200, crystals:0, diff:1 },
  { id:"q_honey_30", title:"Зберіть 30 меду", icon:"honey_jar", get:s=>(s.stats.made||{}).honey||0, target:30, reward:800, crystals:10, diff:1 },
  { id:"q_animals_20", title:"Придбайте 20 тварин", icon:"ui_paw", get:s=>s.stats.animalsBought||0, target:20, reward:1000, crystals:0, diff:1 },
  { id:"q_pie_40", title:"Спечіть 40 гарбузових пирогів", icon:"item_pie", get:s=>(s.stats.made||{}).pie||0, target:40, reward:3000, crystals:15, diff:2 },
  { id:"q_ore_80", title:"Видобудьте 80 руди", icon:"item_ore", get:s=>(s.stats.made||{}).ore||0, target:80, reward:2500, crystals:10, diff:2 },
  { id:"q_crops_5000", title:"Зберіть 5000 будь-яких культур", icon:"ui_crate", get:s=>s.stats.cropsHarvested||0, target:5000, reward:3000, crystals:15, diff:2 },
  { id:"q_produce_600", title:"Зберіть 600 продукції тварин", icon:"ui_heart", get:s=>s.stats.produceCollected||0, target:600, reward:2500, crystals:10, diff:2 },
  { id:"q_coins_100k", title:"Заробіть 100 000 монет за всю гру", icon:"ui_coins", get:s=>s.stats.coinsEarnedTotal||0, target:100000, reward:4000, crystals:20, diff:2 },
  { id:"q_barn_3", title:"Збудуйте 3 амбари", icon:"ui_tower", get:s=>countBuildingsOfType("barn"), target:3, reward:4000, crystals:20, diff:2 },
  { id:"q_coins_1m", title:"Заробіть 1 000 000 монет за всю гру", icon:"ui_chest", get:s=>s.stats.coinsEarnedTotal||0, target:1000000, reward:25000, crystals:100, diff:3 },
  { id:"q_crops_50k", title:"Зберіть 50 000 будь-яких культур", icon:"ui_trophy", get:s=>s.stats.cropsHarvested||0, target:50000, reward:15000, crystals:80, diff:3 },
  { id:"q_bread_500", title:"Спечіть 500 хлібів", icon:"item_bread", get:s=>(s.stats.made||{}).bread||0, target:500, reward:12000, crystals:60, diff:3 },
  { id:"q_gem_50", title:"Знайдіть 50 самоцвітів", icon:"item_gem", get:s=>(s.stats.made||{}).gem||0, target:50, reward:10000, crystals:100, diff:3 },
  { id:"q_level_99", title:"Досягніть 99 рівня", icon:"ui_star", get:s=>getLevel(), target:99, reward:20000, crystals:150, diff:3 },
];

const ACHIEVEMENT_DEFS = [
  { id:"first_harvest", title:"Перший врожай",  icon:"🌾", check:s => (s.stats.cropsHarvested||0) >= 1 },
  { id:"level_5",       title:"Рівень 5",        icon:"⭐", check:s => getLevel() >= 5 },
  { id:"level_20",      title:"Рівень 20",       icon:"🌟", check:s => getLevel() >= 20 },
  { id:"first_animal",  title:"Перша тварина",   icon:"🐔", check:s => (s.stats.animalsBought||0) >= 1 },
  { id:"collector",     title:"Колекціонер",     icon:"🎯", check:s => ["wheat","carrot","potato","cabbage","pumpkin"].every(c => (s.stats.harvestByCrop[c]||0) >= 1) },
];

function claimQuest(id) {
  const def = QUEST_DEFS.find(q => q.id === id);
  if (!def) return;
  if (state.quests.claimed.includes(id)) return;
  const progress = def.get(state);
  if (progress < def.target) return;
  state.quests.claimed.push(id);
  state.coins += def.reward;
  state.crystals = (state.crystals || 0) + (def.crystals || 0);
  showToast(`Завдання виконано! +${def.reward} 🪙${def.crystals ? ` +${def.crystals} 💎` : ""}`);
  saveState();
  renderShop();
  updateTopBar();
}

function checkNewAchievements() {
  ACHIEVEMENT_DEFS.forEach(def => {
    if (!state.achievements.claimed.includes(def.id) && def.check(state)) {
      state.achievements.claimed.push(def.id);
      showToast(`Досягнення розблоковано: ${def.title} ${def.icon}`);
    }
  });
}

window.renderAchievementsPanel = function() {
  const body = document.getElementById("achievements-empty");
  if (!body || !body.parentElement) return;
  const container = body.parentElement;
  container.innerHTML = "";
  const list = document.createElement("div");
  list.className = "achievement-list";
  ACHIEVEMENT_DEFS.forEach(def => {
    const unlocked = state.achievements.claimed.includes(def.id);
    const item = document.createElement("div");
    item.className = "achievement-row" + (unlocked ? " unlocked" : " locked");
    item.innerHTML = `
      <div class="aicon2">${def.icon}</div>
      <div class="ainfo">
        <div class="atitle">${def.title}</div>
        <div class="astatus">${unlocked ? "Розблоковано ✅" : "Ще не отримано 🔒"}</div>
      </div>`;
    list.appendChild(item);
  });
  container.appendChild(list);
};


/* ===================== ДОПОМІЖНІ ===================== */
function showToast(text) {
  const el = document.getElementById("toast");
  el.textContent = text;
  el.classList.add("show");
  clearTimeout(showToast._t);
  showToast._t = setTimeout(() => el.classList.remove("show"), 1700);
}

let _lvlupMaxLevel = 1;
let _lvlupViewLevel = 1;

function showLevelUp(level, msg) {
  _lvlupMaxLevel = level;
  // за замовчуванням показуємо перший ще не забраний рівень, якщо є, інакше поточний
  let firstUnclaimed = null;
  for (let l = 1; l <= level; l++) {
    if (!state.claimedLevelRewards.includes(l)) { firstUnclaimed = l; break; }
  }
  _lvlupViewLevel = firstUnclaimed !== null ? firstUnclaimed : level;
  document.getElementById("lvlup-overlay").classList.add("open");
  renderLvlupCard();
}

function renderLvlupCard() {
  const level = _lvlupViewLevel;
  const tier = getTier(level);
  const panel = document.getElementById("lvlup-panel");
  panel.style.setProperty("--tier-color", tier.color);
  document.getElementById("lvlup-star").src = SPRITES[tier.star] || "";
  document.getElementById("lvlup-levelnum").textContent = level;
  document.getElementById("lvlup-tiername").textContent = tier.name;

  document.getElementById("lvlup-prev").disabled = level <= 1;
  document.getElementById("lvlup-next").disabled = level >= _lvlupMaxLevel;

  const curTotal = state.xp;
  const curThresh = xpForLevel(level);
  const nextThresh = xpForLevel(level + 1);
  const span = Math.max(1, nextThresh - curThresh);
  const into = Math.max(0, Math.min(span, curTotal - curThresh));
  const pct = level >= 99 ? 100 : Math.round((into / span) * 100);
  document.getElementById("lvlup-bar-fill").style.width = pct + "%";
  document.getElementById("lvlup-xptext").textContent = level >= 99
    ? "Максимальний рівень!"
    : `${into} / ${span} XP (ще ${span - into} до ${level + 1} рівня)`;

  const reward = getLevelUpReward(level);
  const claimed = state.claimedLevelRewards.includes(level);
  const rw = document.getElementById("lvlup-rewards");
  rw.innerHTML = `<div class="rw-item"><span class="rw-ic">🪙</span> ${reward.coins} монет</div>` +
    (reward.bonus ? `<div class="rw-item"><span class="rw-ic">🌱</span> ${reward.bonus.qty} ${reward.bonus.label}</div>` : "");

  const claimBtn = document.getElementById("lvlup-claim");
  claimBtn.textContent = claimed ? "Отримано" : "Забрати";
  claimBtn.disabled = claimed;
}

function claimCurrentLvlupReward() {
  const level = _lvlupViewLevel;
  if (state.claimedLevelRewards.includes(level)) return;
  const reward = getLevelUpReward(level);
  state.coins += reward.coins || 0;
  if (reward.bonus) {
    state.seeds[reward.bonus.seedId] = (state.seeds[reward.bonus.seedId] || 0) + reward.bonus.qty;
  }
  state.claimedLevelRewards.push(level);
  updateTopBar();
  renderToolbar();
  saveState();
  showToast(`Забрано нагороду за рівень ${level}! +${reward.coins}🪙`);
  if (level < _lvlupMaxLevel) _lvlupViewLevel = level + 1;
  renderLvlupCard();
}

document.getElementById("lvlup-claim").addEventListener("click", claimCurrentLvlupReward);
document.getElementById("lvlup-prev").addEventListener("click", () => {
  if (_lvlupViewLevel > 1) { _lvlupViewLevel--; renderLvlupCard(); }
});
document.getElementById("lvlup-next").addEventListener("click", () => {
  if (_lvlupViewLevel < _lvlupMaxLevel) { _lvlupViewLevel++; renderLvlupCard(); }
});
document.getElementById("lvlup-close").addEventListener("click", () => {
  document.getElementById("lvlup-overlay").classList.remove("open");
});
document.getElementById("lvlup-overlay").addEventListener("click", (e) => {
  if (e.target.id === "lvlup-overlay") document.getElementById("lvlup-overlay").classList.remove("open");
});



function spriteImg(name, cls) {
  if (SPRITES[name]) {
    return `<img src="${SPRITES[name]}" class="${cls||''}" draggable="false">`;
  }
  return `<span class="emoji-fallback">❓</span>`;
}
