/* إيقاع — التشغيل */
(function () {
  'use strict';
  document.addEventListener('DOMContentLoaded', () => {
    IQAA.UI.init();
    IQAA.Game.init();
    IQAA.Maker.init();
    /* تلميح الكيبورد: يظهر لو الجهاز فيه كيبورد (مش لمس) أو أول ما المستخدم يضغط زرار */
    if (!('ontouchstart' in window) || matchMedia('(pointer: fine)').matches) document.body.classList.add('has-kbd');
    window.addEventListener('keydown', () => document.body.classList.add('has-kbd'), { once: true });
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
    /* تحدي صديق من رابط ؟duel=D<مستوى>-<رقم> */
    try {
      const dq = new URLSearchParams(location.search).get('duel');
      if (dq) {
        const m = dq.match(/^D(\d+)-(\d+)$/);
        if (m && IQAA.LEVELS[+m[1]] && +m[2] > 0) {
          window.IQAA_PENDING_DUEL = { levelIndex: +m[1], rivalScore: +m[2] };
        }
        history.replaceState(null, '', location.pathname);
      }
    } catch (e) { /* نتجاهل */ }
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('sw.js').catch(() => { /* مش مشكلة */ });
    }
  });
})();
