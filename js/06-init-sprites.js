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
