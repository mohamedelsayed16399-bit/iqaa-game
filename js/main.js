/* إيقاع — التشغيل */
(function () {
  'use strict';
  document.addEventListener('DOMContentLoaded', () => {
    IQAA.UI.init();
    IQAA.Game.init();
    IQAA.Maker.init();
    /* استقبال إيقاع متبعت برابط ?b=IQ1... */
    try {
      const code = new URLSearchParams(location.search).get('b');
      if (code) {
        const beat = IQAA.Maker.decodeCode(code);
        if (beat) {
          IQAA.Store.addBeat(beat);
          if (IQAA.Maker.renderSaved) IQAA.Maker.renderSaved();
          setTimeout(() => IQAA.UI.toast('وصلك إيقاع «' + beat.name + '» — هتلاقيه في اصنع إيقاعك 🥁', 3500), 1200);
        } else {
          setTimeout(() => IQAA.UI.toast('رابط الإيقاع مش مظبوط ❌', 2600), 1200);
        }
        history.replaceState(null, '', location.pathname);
      }
    } catch (e) { /* نتجاهل */ }
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('sw.js').catch(() => { /* مش مشكلة */ });
    }
  });
})();
