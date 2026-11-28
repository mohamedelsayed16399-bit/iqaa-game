/* إيقاع — التشغيل */
(function () {
  'use strict';
  document.addEventListener('DOMContentLoaded', () => {
    IQAA.UI.init();
    IQAA.Game.init();
    IQAA.Maker.init();
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('sw.js').catch(() => { /* مش مشكلة */ });
    }
  });
})();
