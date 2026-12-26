  document.querySelectorAll('img[data-sprite]').forEach(function(img) {
    var key = img.getAttribute('data-sprite');
    if (typeof SPRITES !== 'undefined' && SPRITES[key]) {
      img.src = SPRITES[key];
    }
  });
  if (typeof SPRITES !== 'undefined') {
    var root = document.documentElement.style;
    root.setProperty('--shopui-header', `url(${SPRITES['shopui_header']})`);
    root.setProperty('--shopui-close',  `url(${SPRITES['shopui_close']})`);
    root.setProperty('--shopui-card',   `url(${SPRITES['shopui_card']})`);
    root.setProperty('--shopui-row-card', `url(${SPRITES['shopui_row_card']})`);
    root.setProperty('--generic-modal-frame', `url(${SPRITES['generic_modal_frame']})`);
  }

/* ===== iPhone/iPad: мало памʼяті для вкладки - вмикаємо легкий режим ===== */
const IS_IOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
if (IS_IOS) document.documentElement.classList.add("ios");

/* ===== Завантаження всіх картинок ще в меню ===== */
(function () {
  const btn = document.getElementById('start-btn');
  if (IS_IOS || !btn || typeof SPRITES === 'undefined') return; // на iOS не тримаємо всі картинки в памʼяті
  const list = [...new Set(Object.values(SPRITES))];
  const info = document.createElement('div');
  info.id = 'load-info';
  btn.after(info);
  btn.disabled = true;
  let done = 0, next = 0, ready = false;
  const keep = []; // тримаємо посилання, щоб браузер не викинув картинки з памʼяті

  function finish() {
    if (ready) return;
    ready = true;
    btn.disabled = false;
    info.remove();
  }
  function loadOne() {
    if (next >= list.length) return;
    const src = list[next++];
    const img = new Image();
    img.onload = img.onerror = () => {
      done++;
      if (!ready) info.textContent = 'Завантаження… ' + Math.round(done / list.length * 100) + '%';
      if (done === list.length) finish(); else loadOne();
    };
    img.src = src;
    keep.push(img);
  }
  info.textContent = 'Завантаження… 0%';
  for (let i = 0; i < 8; i++) loadOne();
  setTimeout(finish, 20000); // повільний інтернет не повинен заблокувати гру
})();
