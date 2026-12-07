/* إيقاع — إدارة الشاشات والواجهة */
(function () {
  'use strict';

  let deferredInstall = null;
  let lastConfig = null;

  /* ---------- الإنجازات ---------- */
  const ACHIEVEMENTS = [
    { id: 'first-play',  icon: '🎮', name: 'أول خطوة',       desc: 'العب أول مستوى' },
    { id: 'first-s',     icon: '👑', name: 'ملك الدقة',      desc: 'خد درجة S في أي مستوى' },
    { id: 'full-combo',  icon: '🔥', name: 'بلا غلطة',       desc: 'أنهِ مستوى بكومبو كامل' },
    { id: 'combo-50',    icon: '⚡', name: 'نص مية',         desc: 'وصّل لكومبو ٥٠' },
    { id: 'combo-100',   icon: '💥', name: 'كومبو أسطوري',   desc: 'وصّل لكومبو ١٠٠' },
    { id: 'stars-15',    icon: '⭐', name: 'جامع النجوم',    desc: 'اجمع ١٥ نجمة' },
    { id: 'maker-first', icon: '🥁', name: 'صانع الإيقاع',   desc: 'احفظ أول إيقاع من صنعك' },
    { id: 'daily-first', icon: '📅', name: 'مواظب',          desc: 'العب تحدي اليوم' },
    { id: 'endless-10k', icon: '♾️', name: 'ماراثون',        desc: 'عدّي ١٠ آلاف نقطة في بلا نهاية' },
    { id: 'hold-10',     icon: '🤝', name: 'إيد ثابتة',      desc: 'أكمل ١٠ نغمات مطوّلة' },
    { id: 'beat-summit', icon: '🏔️', name: 'قاهر القمة',     desc: 'عدّي المستوى الأخير «فوق السحاب»' },
    { id: 'streak-3',    icon: '🗓️', name: 'مواعيد ثابتة',   desc: 'العب تحدي اليوم ٣ أيام ورا بعض' },
    { id: 'plays-25',    icon: '🎹', name: 'مدمن إيقاع',     desc: 'العب ٢٥ لعبة' },
    { id: 'plays-50',    icon: '🎼', name: 'قلب إيقاع',      desc: 'العب ٥٠ لعبة' },
    { id: 'combo-200',   icon: '💫', name: 'عاصفة الكومبو',  desc: 'وصّل لكومبو ٢٠٠' },
    { id: 'stars-30',    icon: '🌟', name: 'سماء النجوم',    desc: 'اجمع ٣٠ نجمة' },
    { id: 'weekly-first', icon: '🗓️', name: 'تحدّي الكبار',  desc: 'كمّل تحدي الأسبوع' },
    { id: 'missions-10', icon: '🎯', name: 'منفّذ المهام',   desc: 'كمّل ١٠ مهام يومية' },
    { id: 'scales-5',    icon: '🎶', name: 'رحّالة المقامات', desc: 'العب على المقامات الخمسة كلها' },
    { id: 'wave-10',     icon: '🌊', name: 'راكب الأمواج',    desc: 'وصّل للموجة ١٠ في بلا نهاية' },
    { id: 'weekly-3',    icon: '🏆', name: 'نجم الأسبوع',    desc: 'كمّل كل مهام الأسبوع' },
    { id: 'hc-win',      icon: '💀', name: 'بلا رحمة',       desc: 'كمّل أي جيم في وضع بلا رحمة' },
    { id: 'endless-20k', icon: '💎', name: 'ماراثون أسطوري',  desc: 'عدّي ٢٠ ألف نقطة في بلا نهاية' },
    { id: 'duel-first',  icon: '⚔️', name: 'أول نزال',        desc: 'العب أول تحدي من صاحبك' },
    { id: 'duel-win-1',  icon: '🏅', name: 'أول انتصار',      desc: 'اكسب أول تحدي' },
    { id: 'duel-streak-3', icon: '🔥', name: 'سيد النزالات',  desc: 'اكسب ٣ تحديات ورا بعض' }
  ];

  function checkAchievements(result, config, newUnlocks) {
    const d = IQAA.Store.get();
    const isPractice = !!(config && config.practice);
    const tryUnlock = (id) => { if (IQAA.Store.unlockAch(id)) newUnlocks.push(id); };
    if (d.totalPlays >= 1) tryUnlock('first-play');
    if (result && !isPractice) {
      if (!result.failed && result.grade === 'S') tryUnlock('first-s');
      if (result.fullCombo) tryUnlock('full-combo');
      if (result.maxCombo >= 50) tryUnlock('combo-50');
      if (result.maxCombo >= 100) tryUnlock('combo-100');
      if (config && config.dailyId) tryUnlock('daily-first');
      if (config && config.levelIndex === -2 && result.score >= 10000) tryUnlock('endless-10k');
      if (config && config.levelIndex === -2 && result.score >= 20000) tryUnlock('endless-20k');
      if (config && config.levelIndex === -2 && result.wave >= 10) tryUnlock('wave-10');
    }
    const stars = Object.values(d.bests).reduce((s, b) => s + (b.stars || 0), 0);
    if (stars >= 15) tryUnlock('stars-15');
    if (d.beats.length >= 1) tryUnlock('maker-first');
    if ((d.holdCount || 0) >= 10) tryUnlock('hold-10');
    if ((d.dailyStreak || 0) >= 3) tryUnlock('streak-3');
    if (d.totalPlays >= 25) tryUnlock('plays-25');
    if (d.totalPlays >= 50) tryUnlock('plays-50');
    if (stars >= 30) tryUnlock('stars-30');
    if ((d.missionsTotal || 0) >= 10) tryUnlock('missions-10');
    if (result && !isPractice && result.maxCombo >= 200) tryUnlock('combo-200');
    if (result && !isPractice && !result.failed && config && config.weeklyId) tryUnlock('weekly-first');
    if (Object.keys(d.scalesPlayed || {}).length >= 5) tryUnlock('scales-5');
    const _wms = IQAA.Store.weekMissionState ? IQAA.Store.weekMissionState() : { done: [] };
    const _wpicks = IQAA.UI.weekMissions ? IQAA.UI.weekMissions() : [];
    if (_wpicks.length && _wpicks.every(m => _wms.done.indexOf(m.k) !== -1)) tryUnlock('weekly-3');
    if (result && !result.failed && config && config.levelIndex === IQAA.LEVELS.length - 1) tryUnlock('beat-summit');
    if (result && !result.failed && !isPractice && config && config.hardcore) tryUnlock('hc-win');
    const _duels = d.duels || [];
    const _dWins = _duels.filter(x => x.won).length;
    let _dStreak = 0;
    for (const x of _duels) { if (x.won) _dStreak++; else break; }
    if (_duels.length >= 1) tryUnlock('duel-first');
    if (_dWins >= 1) tryUnlock('duel-win-1');
    if (_dStreak >= 3) tryUnlock('duel-streak-3');
  }

  /* تقدم الإنجازات المقفلة: [الحالي, الهدف] */
  function achProgress(id, d, stars) {
    switch (id) {
      case 'combo-50':    return [d.bestComboEver || 0, 50];
      case 'combo-100':   return [d.bestComboEver || 0, 100];
      case 'stars-15':    return [stars, 15];
      case 'hold-10':     return [d.holdCount || 0, 10];
      case 'plays-25':    return [d.totalPlays || 0, 25];
      case 'plays-50':    return [d.totalPlays || 0, 50];
      case 'combo-200':   return [d.bestComboEver || 0, 200];
      case 'stars-30':    return [stars, 30];
      case 'missions-10': return [d.missionsTotal || 0, 10];
      case 'scales-5':    return [Object.keys(d.scalesPlayed || {}).length, 5];
      case 'streak-3':    return [d.dailyStreak || 0, 3];
      case 'duel-first':  return [(d.duels || []).length, 1];
      case 'duel-win-1':  return [(d.duels || []).filter(x => x.won).length, 1];
      case 'duel-streak-3': { let s = 0; for (const x of (d.duels || [])) { if (x.won) s++; else break; } return [s, 3]; }
      case 'endless-10k': return [d.endlessBest || 0, 10000];
      case 'endless-20k': return [d.endlessBest || 0, 20000];
      case 'wave-10':     return [d.endlessWave || 0, 10];
      case 'weekly-3': { const wms = IQAA.Store.weekMissionState(); const wp = IQAA.UI.weekMissions(); return [wp.filter(m => wms.done.indexOf(m.k) !== -1).length, wp.length || 3]; }
      default: return null;
    }
  }

  /* ---------- الرتب ---------- */
  const RANKS = [
    { xp: 0,     name: 'مبتدئ' },
    { xp: 2000,  name: 'موهوب' },
    { xp: 6000,  name: 'محترف' },
    { xp: 15000, name: 'نجم' },
    { xp: 40000, name: 'أسطورة الإيقاع' }
  ];
  function rankFor(xp) {
    let cur = RANKS[0], next = null;
    for (let i = 0; i < RANKS.length; i++) {
      if (xp >= RANKS[i].xp) cur = RANKS[i];
      else { next = RANKS[i]; break; }
    }
    return { cur, next };
  }

  const UI = {
    screens: {},

    init() {
      ['splash', 'home', 'levels', 'game', 'results', 'maker', 'settings', 'achievements', 'profile'].forEach(id => {
        this.screens[id] = document.getElementById('screen-' + id);
      });
      /* أزرار التنقل */
      document.querySelectorAll('[data-go]').forEach(btn => {
        btn.addEventListener('click', () => {
          const go = btn.getAttribute('data-go');
          if (go === 'endless') { this.startEndless(); return; }
          if (go === 'daily') { this.startDaily(); return; }
          if (go === 'weekly') { this.startWeekly(); return; }
          if (go === 'marathon') { this.startMarathon(); return; }
          if (go === 'achievements') { this.renderAchievements(); }
          if (go === 'profile') { this.renderProfile(); }
          if (go === 'levels') this.renderLevels();
          if (go === 'home') this.renderHomeStats();
          this.show(go);
        });
      });
      document.getElementById('btn-start').addEventListener('click', () => {
        IQAA.Audio.init();
        this.renderHomeStats();
        this.show('home');
        if (window.IQAA_PENDING_DUEL) {
          const pd = window.IQAA_PENDING_DUEL;
          window.IQAA_PENDING_DUEL = null;
          setTimeout(() => this.startDuel(pd.levelIndex, pd.rivalScore), 300);
        } else if (!IQAA.Store.get().settings.tutorialSeen) { this._pendingStart = true; setTimeout(() => this.showTutorial(), 450); }
      });
      document.getElementById('btn-duel').addEventListener('click', () => this.shareDuel());
      document.getElementById('btn-continue').addEventListener('click', () => {
        const i = this.nextLevelIndex();
        if (i !== null) this.startLevel(i);
      });
      const hideDoneCb = document.getElementById('lv-hide-done');
      if (hideDoneCb) {
        hideDoneCb.checked = !!IQAA.Store.get().settings.hideDone;
        hideDoneCb.addEventListener('change', () => {
          IQAA.Store.updateSettings({ hideDone: hideDoneCb.checked });
          this.renderLevels();
        });
      }
      const randBtn = document.getElementById('btn-random-level');
      if (randBtn) {
        randBtn.addEventListener('click', () => {
          const d = IQAA.Store.get();
          const pool = IQAA.LEVELS.map((lv, i) => i).filter(i => i < d.unlocked);
          if (!pool.length) { this.toast('لسه مفيش مستويات مفتوحة'); return; }
          const pick = pool[Math.floor(Math.random() * pool.length)];
          this.toast('🎲 وقع الاختيار على «' + IQAA.LEVELS[pick].name + '»');
          this.startLevel(pick);
        });
      }
      this.bindTutorial();
      /* النتائج */
      document.getElementById('btn-retry').addEventListener('click', () => {
        if (lastConfig) this.launch(lastConfig);
      });
      document.getElementById('btn-results-home').addEventListener('click', () => this.show('home'));
      document.getElementById('btn-share').addEventListener('click', () => this.shareResult());
      document.getElementById('btn-share-card').addEventListener('click', () => this.shareCard());
      document.getElementById('btn-next-level').addEventListener('click', () => {
        if (lastConfig && lastConfig.levelIndex >= 0 && lastConfig.levelIndex + 1 < IQAA.LEVELS.length) {
          this.startLevel(lastConfig.levelIndex + 1);
        }
      });
      this.bindSettings();
      this.bindInstall();
      /* رسالة مرة واحدة لو الإزاحة القديمة اتصفّرت */
      if (typeof window.IQAA_CALIB_RESET === 'number') {
        delete window.IQAA_CALIB_RESET;
        setTimeout(() => this.toast('المعايرة اتظبطت — اعمل معايرة جديدة من الإعدادات 🎯', 4500), 1400);
      }
      /* كيبورد شاشة النتائج: مسافة = إعادة، إنتر = التالي، Esc = القائمة */
      window.addEventListener('keydown', (e) => {
        if (!this.screens.results.classList.contains('active')) return;
        if (e.repeat) return;
        const tag = (document.activeElement && document.activeElement.tagName) || '';
        if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
        if (e.key === ' ') {
          e.preventDefault();
          document.getElementById('btn-retry').click();
        } else if (e.key === 'Enter') {
          const nb = document.getElementById('btn-next-level');
          if (!nb.classList.contains('hidden')) { e.preventDefault(); nb.click(); }
        } else if (e.key === 'Escape') {
          document.getElementById('btn-results-home').click();
        }
      });
    },

    show(id) {
      Object.values(this.screens).forEach(s => s.classList.remove('active'));
      this.screens[id].classList.add('active');
      document.body.dataset.screen = id;
      if (id === 'home') this.renderHomeStats();
      if (id === 'levels') this.renderLevels();
      if (id === 'settings') this.refreshOffsetRow();
    },

    /* صف الإزاحة بيقرا نفس الرقم اللي الحكم بيستخدمه */
    refreshOffsetRow() {
      const off = document.getElementById('set-offset');
      const offVal = document.getElementById('set-offset-val');
      if (!off || !offVal) return;
      const applied = (IQAA.Game && IQAA.Game.offsetMs) ? IQAA.Game.offsetMs() : (+IQAA.Store.get().settings.offset || 0);
      off.value = applied;
      offVal.textContent = this.offsetLabel(applied);
    },

    arNum(n) {
      try { return Number(n).toLocaleString('ar-EG'); }
      catch (e) { return String(n); }
    },

    /* الوسيط: رقم في النص، ما بيتأثرش بدوسة شاذة واحدة */
    median(arr) {
      const a = arr.filter(x => typeof x === 'number' && isFinite(x)).slice().sort((x, y) => x - y);
      if (!a.length) return 0;
      const m = Math.floor(a.length / 2);
      return a.length % 2 ? a[m] : (a[m - 1] + a[m]) / 2;
    },

    /* نفس الرقم اللي الحكم بيستخدمه، مع معناه */
    offsetLabel(ms) {
      const v = Math.round(ms);
      if (!v) return this.arNum(0) + ' (مفيش إزاحة)';
      return (v > 0 ? '+' : '−') + this.arNum(Math.abs(v)) + (v > 0 ? ' (بتدوس بدري)' : ' (بتدوس متأخر)');
    },

    toast(msg, ms) {
      const t = document.getElementById('toast');
      /* شيل الإيموجي من الرسائل — بيطلع مربعات فاضية على أجهزة كتير */
      msg = String(msg).replace(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B00}-\u{2BFF}\u{FE0F}]/gu, '').replace(/\s{2,}/g, ' ').trim();
      /* على شاشة الصانع الرسالة بتظهر في شريط فوق الشبكة — مش فوق الخلايا */
      if (document.body.dataset.screen === 'maker') {
        const bn = document.getElementById('maker-banner');
        if (bn) {
          bn.textContent = msg; bn.classList.remove('is-off');
          clearTimeout(this._bnTimer);
          this._bnTimer = setTimeout(() => bn.classList.add('is-off'), ms || 2200);
          return;
        }
      }
      t.textContent = msg;
      t.classList.remove('hidden');
      clearTimeout(this._toastTimer);
      this._toastTimer = setTimeout(() => t.classList.add('hidden'), ms || 2200);
    },

    renderAchievements() {
      const d = IQAA.Store.get();
      const grid = document.getElementById('ach-grid');
      grid.innerHTML = '';
      let done = 0;
      const starsTot = Object.values(d.bests).reduce((s, b) => s + (b.stars || 0), 0);
      /* المقفلة الأقرب للفتح تيجي الأول */
      const sorted = ACHIEVEMENTS.map(a => {
        const has = !!d.ach[a.id];
        const pr = has ? null : achProgress(a.id, d, starsTot);
        const pct = pr ? Math.min(pr[0], pr[1]) / pr[1] : -1;
        return { a, has, pct };
      }).sort((x, y) => (x.has === y.has ? y.pct - x.pct : (x.has ? -1 : 1)));
      for (const item of sorted) {
        const a = item.a, has = item.has;
        if (has) done++;
        const el = document.createElement('div');
        el.className = 'ach-card' + (has ? ' unlocked' : '');
        el.innerHTML = '<span class="ach-icon">' + (has ? a.icon : '🔒') + '</span>' +
          '<div class="ach-text"><div class="ach-name"></div><div class="ach-desc"></div></div>';
        el.querySelector('.ach-name').textContent = a.name;
        el.querySelector('.ach-desc').textContent = a.desc;
        if (!has) {
          const pr = achProgress(a.id, d, starsTot);
          if (pr) {
            const cur = Math.min(pr[0], pr[1]);
            const pct = Math.round(cur / pr[1] * 100);
            const pe = document.createElement('div');
            pe.className = 'ach-prog';
            pe.innerHTML = '<div class="ach-prog-track"><div class="ach-prog-fill" style="width:' + pct + '%"></div></div>' +
              '<span class="ach-prog-num">' + this.arNum(cur) + '/' + this.arNum(pr[1]) + '</span>';
            el.querySelector('.ach-text').appendChild(pe);
          }
        }
        grid.appendChild(el);
      }
      document.getElementById('ach-count').textContent = this.arNum(done) + ' / ' + this.arNum(ACHIEVEMENTS.length);
    },

    /* جمع عربي مبسّط: ١ مفرد، ٢ مثنى، ٣–١٠ جمع، ١١+ مفرد */
    plural(n, one, two, few) {
      const v = Math.abs(Math.round(n));
      if (v === 1) return one;
      if (v === 2) return two;
      if (v >= 3 && v <= 10) return few;
      return one;
    },

    renderHomeStats() {
      this.renderContinue();
      const d = IQAA.Store.get();
      const stars = Object.values(d.bests).reduce((s, b) => s + (b.stars || 0), 0);
      const { cur, next } = rankFor(d.xp || 0);
      const el = document.getElementById('home-stats');
      /* عدّاد تحدي اليوم الجاي */
      const dsub = document.getElementById('daily-sub');
      if (dsub) {
        const cairoNow = new Date(Date.now() + 2 * 3600000);
        const nextMid = Date.UTC(cairoNow.getUTCFullYear(), cairoNow.getUTCMonth(), cairoNow.getUTCDate() + 1) - 2 * 3600000;
        const rem = Math.max(0, nextMid - Date.now());
        const hh = Math.floor(rem / 3600000), mm = Math.floor(rem % 3600000 / 60000);
        const todayId = 'daily-' + new Date().toLocaleDateString('en-CA', { timeZone: 'Africa/Cairo' });
        const played = !!d.bests[todayId];
        const streakRisk = !played && (d.dailyStreak || 0) > 1 ? 'سلسلتك ' + this.arNum(d.dailyStreak) + ' أيام هتضيع لو ما لعبتش! · ' : '';
        const todayBest = played ? d.bests[todayId] : null;
        dsub.textContent = streakRisk + (played ? '✓ لعبت تحدي النهارده' + (todayBest ? ' · نتيجتك: ' + this.arNum(todayBest.score) + ' (' + todayBest.grade + ')' : '') + ' · ' : '') + 'التحدي الجاي بعد ' + (hh ? this.arNum(hh) + ' ' + this.plural(hh, 'ساعة', 'ساعتين', 'ساعات') + ' و' : '') + this.arNum(mm) + ' ' + this.plural(mm, 'دقيقة', 'دقيقتين', 'دقايق');
      }
      const statRows = [
        [ICONS.medal, cur.name + (next ? ' (' + this.arNum(d.xp || 0) + '/' + this.arNum(next.xp) + ' خبرة)' : '')],
        [ICONS.star, this.arNum(stars) + ' ' + this.plural(stars, 'نجمة', 'نجمتين', 'نجوم') + ' · ' + this.arNum(d.totalPlays) + ' ' + this.plural(d.totalPlays, 'لعبة', 'لعبتين', 'لعبات')]
      ];
      if (d.dailyStreak > 1) statRows.push([ICONS.flame, 'سلسلة التحدي: ' + this.arNum(d.dailyStreak) + ' ' + this.plural(d.dailyStreak, 'يوم', 'يومين', 'أيام')]);
      if (d.endlessBest) statRows.push([ICONS.inf, 'أفضل نتيجة بلا نهاية: ' + this.arNum(d.endlessBest)]);
      if (d.bests && d.bests.marathon) statRows.push([ICONS.run, 'ماراثون: ' + this.arNum(d.bests.marathon.score)]);
      if (d.lastPlayedAt) statRows.push([ICONS.clock, 'آخر لعبة: ' + this.relTime(d.lastPlayedAt)]);
      el.innerHTML = statRows.map(function (r) {
        return '<span class="home-stat"><span class="hs-ico">' + r[0] + '</span>' + r[1] + '</span>';
      }).join('');
      /* سطر تحدي الأسبوع */
      const wsub = document.getElementById('weekly-sub');
      if (wsub) {
        const wb = d.bests[this.weekId()];
        wsub.textContent = wb
          ? '✓ نتيجتك الأسبوع ده: ' + this.arNum(wb.score) + ' (' + wb.grade + ')'
          : 'أصعب وأطول — بيتجدد كل أسبوع';
      }
      const msub = document.getElementById('marathon-sub');
      if (msub) {
        const mb = d.bests && d.bests.marathon;
        msub.textContent = mb
          ? '✓ أحسن نتيجة: ' + this.arNum(mb.score) + ' (' + mb.grade + ')'
          : '١٢ مقطوعة بسرعة بتزيد — جلسة طويلة';
      }
      this.renderMissions();
      this.renderWeekMissions();
      /* نصيحة اليوم — بتتغير كل يوم */
      const tipEl = document.getElementById('home-tip');
      if (tipEl) {
        const TIPS = [
          'الدقة أهم من السرعة — كومبو طويل بيرفع نقطك أكتر من ضغط عشوائي.',
          'لو بتغلط في مسار معين، ركّز عينك على خط الضربة مش على النغمة وهي نازلة.',
          'جرب وضع التدريب على المستويات الصعبة — أبطأ ٢٥٪ ومن غير ما تخسر.',
          'النغمات المطوّلة بتديك بونص — ما ترفعش إيدك بدري.',
          'العب بصوت عالي أو سماعات — الإيقاع نفسه هو اللي بيوقّت ضغطاتك.',
          'تحدي اليوم بيتجدد نص الليل بتوقيت القاهرة — خلّصه قبل ما يضيع.',
          'لو حسّيت اللعبة متأخرة، جرب المعايرة التلقائية من الإعدادات.',
          'اصنع إيقاعك الخاص في الصانع وشاركه بكود مع صحابك.',
          'الضغط على بداية النغمة بالظبط (مثالية) بيدي أعلى نقاط.',
          'ريّح إيدك بين المستويات — الإجهاد بيقلل الدقة.'
        ];
        const dayNum = Math.floor(Date.now() / 86400000);
        tipEl.textContent = 'نصيحة اليوم: ' + TIPS[dayNum % TIPS.length];
      }
    },

    /* ---------- ملفي ---------- */
    renderProfile() {
      const d = IQAA.Store.get();
      const { cur, next } = rankFor(d.xp || 0);
      document.getElementById('prof-rank').textContent = cur.name;
      document.getElementById('prof-xp').textContent = this.arNum(d.xp || 0) + ' خبرة';
      let pct = 100;
      if (next) {
        const span = next.xp - cur.xp;
        pct = Math.max(0, Math.min(100, Math.round(((d.xp || 0) - cur.xp) / span * 100)));
        document.getElementById('prof-rank-next').textContent =
          'باقي ' + this.arNum(next.xp - (d.xp || 0)) + ' خبرة على رتبة «' + next.name + '»';
      } else {
        document.getElementById('prof-rank-next').textContent = 'وصلت أعلى رتبة 🎉';
      }
      document.getElementById('prof-rank-fill').style.width = pct + '%';

      const stars = Object.values(d.bests).reduce((s, b) => s + (b.stars || 0), 0);
      const acc = d.notesTotal ? Math.round(d.notesHit / d.notesTotal * 100) : 0;
      const items = [
        ['play', 'لعبات', this.arNum(d.totalPlays || 0)],
        ['acc', 'دقة عامة', this.arNum(acc) + '٪'],
        ['note', 'نغمات مضبوطة', this.arNum(d.notesHit || 0)],
        ['flame', 'أطول كومبو', this.arNum(d.bestComboEver || 0)],
        ['spark', 'أطول سلسلة ممتاز', this.arNum(d.bestPerfectStreak || 0)],
        ['star', 'نجوم', this.arNum(stars) + ' / ' + this.arNum(IQAA.LEVELS.length * 3)],
        ['hold', 'نغمات مطوّلة', this.arNum(d.holdCount || 0)],
        ['inf', 'أفضل نتيجة بلا نهاية', this.arNum(d.endlessBest || 0)],
        ['wave', 'أبعد موجة', this.arNum(d.endlessWave || 0)],
        ['clock', 'وقت اللعب', this.arNum(Math.round((d.playTimeSec || 0) / 60)) + ' دقيقة'],
        ['cal', 'سلسلة التحدي', this.arNum(d.dailyStreak || 0) + ' أيام'],
        ['cal', 'بتلعب من', d.firstPlayedAt ? this.relTime(d.firstPlayedAt) : '—']
      ];
      const grid = document.getElementById('prof-grid');
      grid.innerHTML = items.map(it =>
        '<div class="prof-item"><span class="prof-ico">' + (ICONS[it[0]] || '') + '</span>' +
        '<span class="prof-val">' + it[2] + '</span>' +
        '<span class="prof-label">' + it[1] + '</span></div>'
      ).join('');

      const table = document.getElementById('prof-table');
      table.innerHTML = '';
      IQAA.LEVELS.forEach((lv, i) => {
        const best = d.bests[lv.id];
        const locked = i >= d.unlocked;
        const row = document.createElement('div');
        row.className = 'prof-row' + (best ? ' has' : '') + (locked ? ' off' : '');
        row.innerHTML =
          '<span class="prof-num">' + this.arNum(i + 1) + '</span>' +
          '<span class="prof-lv"></span>' +
          '<span class="prof-score">' + (locked ? '🔒' : (best ? this.arNum(best.score) : '—')) + '</span>' +
          '<span class="prof-grade">' + (best ? best.grade : '') + '</span>';
        row.querySelector('.prof-lv').textContent = lv.name;
        table.appendChild(row);
      });
      /* دقة كل مسار */
      const laneBox = document.getElementById('lane-stats');
      if (laneBox) {
        laneBox.innerHTML = '';
        const hits = d.laneHit || [0, 0, 0, 0], miss = d.laneMiss || [0, 0, 0, 0];
        let any = false;
        for (let li = 0; li < 4; li++) {
          const tot = hits[li] + miss[li];
          if (tot < 5) continue;
          any = true;
          const pct = Math.round(hits[li] / tot * 100);
          const row2 = document.createElement('div');
          row2.className = 'lane-stat-row';
          row2.innerHTML = '<span class="lane-stat-name">المسار ' + this.arNum(li + 1) + '</span>' +
            '<div class="lane-stat-track"><div class="lane-stat-fill" style="width:' + pct + '%"></div></div>' +
            '<span class="lane-stat-pct">' + this.arNum(pct) + '٪</span>';
          laneBox.appendChild(row2);
        }
        if (!any) laneBox.innerHTML = '<p class="hint-small">العب شوية الأول عشان تظهر دقتك في كل مسار.</p>';
      }
      /* أعلى نتايج بلا نهاية */
      const etBox = document.getElementById('endless-top');
      if (etBox) {
        const et = d.endlessTop || [];
        if (!et.length) {
          etBox.innerHTML = '<p class="hint-small">لسه مجربتش بلا نهاية — جرّب تشوف هتوصل لفين!</p>';
        } else {
          etBox.innerHTML = '';
          et.forEach((e, i) => {
            const row = document.createElement('div');
            row.className = 'endless-top-row';
            row.innerHTML = '<span class="et-rank">' + this.arNum(i + 1) + '</span>' +
              '<span class="et-score">' + this.arNum(e.score) + ' نقطة</span>' +
              (e.wave ? '<span class="et-wave">موجة ' + this.arNum(e.wave) + '</span>' : '');
            etBox.appendChild(row);
          });
        }
      }
      /* ملخص التحديات: نسبة فوز + سلسلة انتصارات */
      const duelSum = document.getElementById('duel-summary');
      const allDuels = d.duels || [];
      if (duelSum) {
        if (!allDuels.length) {
          duelSum.innerHTML = '';
        } else {
          const wins = allDuels.filter(x => x.won).length;
          const total = allDuels.length;
          const wpct = Math.round(wins / total * 100);
          let wstreak = 0;
          for (const x of allDuels) { if (x.won) wstreak++; else break; }
          duelSum.innerHTML =
            '<div class="duel-sum-row">' +
              '<span class="duel-sum-label">⚔️ سجل التحديات</span>' +
              '<span class="duel-sum-num">' + this.arNum(wins) + ' / ' + this.arNum(total) + ' (' + this.arNum(wpct) + '٪)</span>' +
            '</div>' +
            '<div class="duel-sum-track"><div class="duel-sum-fill" style="width:' + wpct + '%"></div></div>' +
            (wstreak > 1 ? '<div class="duel-streak">🔥 سلسلة انتصارات: ' + this.arNum(wstreak) + ' ورا بعض</div>' : '');
        }
      }
      /* سجل التحديات */
      const duelBox = document.getElementById('duel-history');
      if (duelBox) {
        const duels = (d.duels || []).slice(0, 5);
        if (!duels.length) {
          duelBox.innerHTML = '<p class="hint-small">لسه مفيش تحديات — من شاشة النتيجة دوس «⚔️ تحدّ صاحبك» وابعتله الرابط.</p>';
        } else {
          duelBox.innerHTML = '';
          duels.forEach(du => {
            const row = document.createElement('div');
            row.className = 'duel-row ' + (du.won ? 'won' : 'lost');
            row.innerHTML = '<span class="duel-ico">' + (du.won ? '🏆' : '😤') + '</span>' +
              '<span class="duel-name">' + du.title + '</span>' +
              '<span class="duel-score">' + this.arNum(du.me) + ' × ' + this.arNum(du.rival) + '</span>';
            duelBox.appendChild(row);
          });
        }
      }
      /* منحنى الدقة لآخر الجيمات */
      const trend = document.getElementById('acc-trend');
      if (trend) {
        const rec = (d.recent || []).slice().reverse();
        const ctx = trend.getContext('2d');
        ctx.clearRect(0, 0, 320, 90);
        if (rec.length < 2) {
          ctx.fillStyle = '#ffffff66';
          ctx.font = '13px Cairo, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('العب جيمين أو أكتر عشان يظهر المنحنى', 160, 48);
        } else {
          const pts = rec.map(r => Math.max(0, Math.min(100, r.acc || 0)));
          const min = Math.min(...pts), max = Math.max(...pts);
          const pad = 14, W = 320 - pad * 2, H = 90 - 26;
          const y = v => 8 + (1 - v / 100) * H;
          const x = i => pad + (pts.length === 1 ? W / 2 : i / (pts.length - 1) * W);
          /* خط أساس */
          ctx.strokeStyle = '#ffffff18';
          ctx.beginPath(); ctx.moveTo(pad, y(0)); ctx.lineTo(320 - pad, y(0)); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(pad, y(100)); ctx.lineTo(320 - pad, y(100)); ctx.stroke();
          /* المنحنى */
          ctx.strokeStyle = '#7ddf8a';
          ctx.lineWidth = 2;
          ctx.beginPath();
          pts.forEach((v, i) => { i ? ctx.lineTo(x(i), y(v)) : ctx.moveTo(x(i), y(v)); });
          ctx.stroke();
          ctx.fillStyle = '#ffd700';
          pts.forEach((v, i) => { ctx.beginPath(); ctx.arc(x(i), y(v), 3, 0, 7); ctx.fill(); });
          ctx.fillStyle = '#ffffff88';
          ctx.font = '11px Cairo, sans-serif';
          ctx.textAlign = 'right';
          ctx.fillText('أعلى ' + this.arNum(max) + '٪', 316, 12);
          ctx.fillText('أقل ' + this.arNum(min) + '٪', 316, 86);
        }
      }
      /* سجل آخر الجيمات */
      const recBox = document.getElementById('recent-plays');
      if (recBox) {
        const rec = d.recent || [];
        if (!rec.length) {
          recBox.innerHTML = '<p class="hint-small">لسه معملتش ولا جيم — يلا نبدأ!</p>';
        } else {
          const now = Date.now();
          recBox.innerHTML = '';
          for (const r of rec) {
            const row = document.createElement('div');
            row.className = 'recent-row' + (r.failed ? ' failed' : '');
            const mins = Math.round((now - r.t) / 60000);
            const when = mins < 1 ? 'دلوقتي' : mins < 60 ? 'من ' + this.arNum(mins) + ' دقيقة'
              : mins < 1440 ? 'من ' + this.arNum(Math.round(mins / 60)) + ' ساعة'
              : 'من ' + this.arNum(Math.round(mins / 1440)) + ' يوم';
            row.innerHTML = '<span class="recent-grade grade-' + r.grade + '">' + (r.failed ? '✗' : r.grade) + '</span>' +
              '<span class="recent-title"></span>' +
              '<span class="recent-score">' + this.arNum(r.score) + '</span>' +
              '<span class="recent-when">' + when + '</span>';
            row.querySelector('.recent-title').textContent = r.title;
            recBox.appendChild(row);
          }
        }
      }
    },

    renderLevels() {
      this.stopPreview();
      const grid = document.getElementById('levels-grid');
      const d = IQAA.Store.get();
      /* شرائح تصفية الصعوبة */
      const fbox = document.getElementById('levels-filter');
      if (fbox) {
        const cur = this._lvFilter || 0;
        const opts = [[0, 'الكل'], [1, 'سهل'], [2, 'متوسط'], [3, 'صعب'], [4, 'أصعب'], [5, 'أسطوري']];
        fbox.innerHTML = '';
        for (const [v, label] of opts) {
          const b = document.createElement('button');
          b.className = 'filter-chip' + (cur === v ? ' active' : '');
          b.textContent = label;
          b.addEventListener('click', () => { this._lvFilter = v; this.renderLevels(); });
          fbox.appendChild(b);
        }
      }
      const starsEl = document.getElementById('levels-stars');
      if (starsEl) {
        const tot = Object.values(d.bests).reduce((sm, b) => sm + (b.stars || 0), 0);
        starsEl.textContent = '⭐ ' + this.arNum(tot) + ' / ' + this.arNum(IQAA.LEVELS.length * 3);
      }
      const hideDone = !!d.settings.hideDone;
      grid.innerHTML = '';
      IQAA.LEVELS.forEach((lv, i) => {
        const locked = i >= d.unlocked;
        const best = d.bests[lv.id];
        if (hideDone && best && best.stars >= 3) return;
        if ((this._lvFilter || 0) && lv.diff !== this._lvFilter) return;
        const card = document.createElement('button');
        card.className = 'level-card' + (locked ? ' locked' : '');
        if (!locked) card.style.background = 'linear-gradient(160deg, ' + lv.theme[1] + 'cc, ' + lv.theme[0] + 'e6)';
        let stars = '';
        for (let s = 0; s < 3; s++) stars += '<span class="' + (best && best.stars > s ? '' : 'off') + '">★</span>';
        const isPractice = !!d.settings.practice;
        card.innerHTML =
          '<span class="level-num">' + this.arNum(i + 1) + '</span>' +
          (locked ? '<span class="level-lock">🔒</span>' : '') +
          '<div class="level-name"></div>' +
          '<div class="level-meta">' + (isPractice ? '🎯 ' + this.arNum(Math.round(lv.bpm * 0.75)) : this.arNum(lv.bpm)) + ' BPM · مقام ' + IQAA.SCALES[lv.scale].name + '</div>' +
          '<div class="level-meta">' + lv.desc + '</div>' +
          '<span class="diff-pill diff-' + lv.diff + '">' + IQAA.DIFF_NAMES[lv.diff] + '</span>' +
          '<div class="level-stars">' + stars + '</div>' +
          (best && best.acc >= 99.9 ? '<span class="perfect-badge">💯 دقة كاملة</span>' : '') +
          (best ? '<div class="level-best">أفضل نتيجة: ' + this.arNum(best.score) + ' (' + best.grade + ')</div>' : '') +
          (best && best.acc != null ? '<div class="level-acc">الدقة: ' + this.arNum(best.acc) + '٪</div>' : '') +
          ((d.playCounts && d.playCounts[lv.id]) ? '<div class="level-plays">لعبتها ' + this.arNum(d.playCounts[lv.id]) + ' ' + (d.playCounts[lv.id] === 1 ? 'مرة' : d.playCounts[lv.id] === 2 ? 'مرتين' : d.playCounts[lv.id] <= 10 ? 'مرات' : 'مرة') + '</div>' : '');
        card.querySelector('.level-name').textContent = lv.name;
        /* ضغطة مطوّلة = معاينة صوتية */
        let pressTimer = null;
        card.addEventListener('pointerdown', () => {
          pressTimer = setTimeout(() => this.previewLevel(i, card), 550);
        });
        const cancelPress = () => clearTimeout(pressTimer);
        card.addEventListener('pointerup', cancelPress);
        card.addEventListener('pointerleave', cancelPress);
        card.addEventListener('pointercancel', cancelPress);
        card.addEventListener('click', () => {
          if (this._justPreviewed) { this._justPreviewed = false; return; }
          if (locked) { this.toast('عدّي المستوى اللي قبله الأول 🔒'); return; }
          this.startLevel(i);
        });
        grid.appendChild(card);
      });
    },

    /* معاينة المستوى: ٦ ثواني من أول الأغنية */
    previewLevel(i, card) {
      this.stopPreview();
      clearTimeout(this._jpTimer);
      this._justPreviewed = true;
      try {
        IQAA.Audio.init();
        const def = IQAA.LEVELS[i];
        const song = IQAA.generateSong(def);
        this._pvPlayer = IQAA.createPlayer(song);
        this._pvPlayer.start(0, () => this.stopPreview());
        this._pvTimer = setTimeout(() => this.stopPreview(), 6000);
        this._pvCard = card;
        card.classList.add('previewing');
        this.toast('▶ معاينة «' + def.name + '» — دوس أي حتة توقفها', 2500);
        setTimeout(() => document.addEventListener('pointerdown', this._pvStopListener = () => this.stopPreview(), { capture: true, once: true }), 150);
      } catch (e) { this._pvPlayer = null; }
    },

    stopPreview() {
      /* لو المعاينة اتقفلت من غير ضغطة على كارت، امسح العلامة بعد شوية عشان ما تبلعش ضغطة جاية */
      clearTimeout(this._jpTimer);
      this._jpTimer = setTimeout(() => { this._justPreviewed = false; }, 500);
      if (this._pvPlayer) { try { this._pvPlayer.stop(); } catch (e) { /* خلاص وقف */ } this._pvPlayer = null; }
      clearTimeout(this._pvTimer);
      if (this._pvCard) { this._pvCard.classList.remove('previewing'); this._pvCard = null; }
      if (this._pvStopListener) { document.removeEventListener('pointerdown', this._pvStopListener, { capture: true }); this._pvStopListener = null; }
    },

    startLevel(i) {
      const def = IQAA.LEVELS[i];
      const practice = !!IQAA.Store.get().settings.practice;
      const song = IQAA.generateSong(practice ? Object.assign({}, def, { bpm: Math.round(def.bpm * 0.75) }) : def);
      const best = IQAA.Store.best(def.id);
      this.launch({ song, title: (practice ? '🎯 تدريب · ' : '') + def.name, levelIndex: i, theme: def.theme, practice, targetScore: best ? best.score : 0, scale: def.scale });
    },

    startCustomLevel(song, title, scale) {
      this.launch({ song, title, levelIndex: -1, scale });
    },

    /* تحدي اليوم: مستوى مولّد من تاريخ النهارده — نفس التحدي لكل الناس */
    startDaily() {
      const dstr = new Date().toLocaleDateString('en-CA', { timeZone: 'Africa/Cairo' });
      const dayNum = +dstr.replace(/-/g, '');
      const scales = ['hijaz', 'nahawand', 'kurd', 'rast', 'bayati'];
      const def = {
        id: 'daily-' + dstr,
        name: 'تحدي اليوم',
        bpm: 118 + (dayNum % 5) * 8,
        scale: scales[dayNum % scales.length],
        root: [48, 50, 52, 53][dayNum % 4],
        seed: dayNum * 7919,
        bars: 30,
        diff: 3,
        theme: ['#0d2a1c', '#04150d']
      };
      const song = IQAA.generateSong(def);
      const st = IQAA.Store.touchDaily(dstr);
      const newUnlocks = [];
      checkAchievements(null, { dailyId: def.id, levelIndex: -3 }, newUnlocks);
      if (st.isNew && st.streak > 1) setTimeout(() => this.toast('🔥 سلسلة تحدي اليوم: ' + this.arNum(st.streak) + ' أيام ورا بعض', 3000), 400);
      if (newUnlocks.length) {
        const names = newUnlocks.map(id => {
          const a = ACHIEVEMENTS.find(x => x.id === id);
          return a ? a.icon + ' ' + a.name : id;
        });
        setTimeout(() => this.toast('🏆 إنجاز جديد: ' + names.join('، '), 3500), st.isNew && st.streak > 1 ? 3600 : 400);
      }
      const best = IQAA.Store.best(def.id);
      this.launch({ song, title: 'تحدي اليوم · ' + this.arNum(dstr.split('-')[2]) + '/' + this.arNum(dstr.split('-')[1]), levelIndex: -3, dailyId: def.id, theme: def.theme, targetScore: best ? best.score : 0, scale: def.scale });
    },

    /* مهام اليوم: ٣ مهام بتتجدد كل يوم */
    MISSION_POOL: [
      { k: 'play3', text: 'العب ٣ جيمات النهاردة', test: (r, c, d) => (d.playsToday && d.playsToday.n >= 3) },
      { k: 'combo40', text: 'اعمل كومبو ٤٠ أو أكتر', test: (r) => r.maxCombo >= 40 },
      { k: 'gradeA', text: 'جيب تقدير A أو أعلى', test: (r) => !r.failed && (r.grade === 'A' || r.grade === 'S') },
      { k: 'acc90', text: 'دقة ٩٠٪ أو أكتر في جيم', test: (r) => !r.failed && r.acc >= 90 },
      { k: 'daily', text: 'كمّل تحدي اليوم', test: (r, c) => !r.failed && !!c.dailyId },
      { k: 'weekly', text: 'كمّل تحدي الأسبوع', test: (r, c) => !r.failed && !!c.weeklyId },
      { k: 'makerplay', text: 'العب إيقاع من صنعك', test: (r, c) => !r.failed && c.levelIndex === -1 },
      { k: 'fc', text: 'جيم كامل من غير ولا Miss', test: (r) => !!r.fullCombo }
    ],

    todayMissions() {
      const t = new Date(Date.now() + 2 * 3600000).toISOString().slice(0, 10);
      let a = 0;
      for (let i = 0; i < t.length; i++) a = (a * 31 + t.charCodeAt(i)) | 0;
      /* mulberry32: مولّد أرقام عشوائية دقيق في ٣٢ بت */
      const rnd = () => {
        a = a + 0x6D2B79F5 | 0;
        let z = Math.imul(a ^ a >>> 15, 1 | a);
        z = z + Math.imul(z ^ z >>> 7, 61 | z) ^ z;
        return ((z ^ z >>> 14) >>> 0) / 4294967296;
      };
      const pool = this.MISSION_POOL.slice();
      for (let i = pool.length - 1; i > 0; i--) {
        const j = Math.floor(rnd() * (i + 1));
        const tmp = pool[i]; pool[i] = pool[j]; pool[j] = tmp;
      }
      return pool.slice(0, 3);
    },

    checkMissions(result, config) {
      const d = IQAA.Store.get();
      const done = IQAA.Store.missionState().done;
      for (const m of this.todayMissions()) {
        if (done.indexOf(m.k) !== -1) continue;
        let ok = false;
        try { ok = m.test(result, config, d); } catch (e) { ok = false; }
        if (ok && IQAA.Store.markMission(m.k)) {
          setTimeout(() => this.toast('مهمة خلصت: ' + m.text + ' 🎯', 2600), 900);
        }
      }
    },

    renderMissions() {
      const box = document.getElementById('missions-box');
      if (!box) return;
      const done = IQAA.Store.missionState().done;
      const ms = this.todayMissions();
      const allDone = ms.every(m => done.indexOf(m.k) !== -1);
      box.innerHTML = '<h3 class="missions-title">مهام اليوم 🎯</h3>' +
        ms.map(m => {
          const isDone = done.indexOf(m.k) !== -1;
          return '<div class="mission-row' + (isDone ? ' done' : '') + '">' +
            '<span class="mission-check">' + (isDone ? '✓' : '○') + '</span>' +
            '<span class="mission-text"></span></div>';
        }).join('') +
        (allDone ? '<p class="missions-all">كل مهام النهاردة خلصت — بطل 🔥</p>' : '');
      const texts = box.querySelectorAll('.mission-text');
      ms.forEach((m, i) => { texts[i].textContent = m.text; });
    },

    /* مهام الأسبوع: ٣ مهام أكبر بتتجدد كل أسبوع */
    WEEK_MISSION_POOL: [
      { k: 'w-points',   text: 'اجمع ٣٠ ألف نقطة الأسبوع ده',        prog: s => [Math.min(s.points, 30000), 30000], test: (r, c, s) => s.points >= 30000 },
      { k: 'w-plays12',  text: 'العب ١٢ جيم الأسبوع ده',              prog: s => [Math.min(s.plays, 12), 12],        test: (r, c, s) => s.plays >= 12 },
      { k: 'w-combo80',  text: 'اعمل كومبو ٨٠ أو أكتر في جيم واحد',                                                     test: (r) => r.maxCombo >= 80 },
      { k: 'w-s3',       text: 'جيب تقدير S في ٣ جيمات الأسبوع ده',   prog: s => [Math.min(s.s, 3), 3],              test: (r, c, s) => s.s >= 3 },
      { k: 'w-fc2',      text: 'جيمين كاملين من غير Miss الأسبوع ده', prog: s => [Math.min(s.fc, 2), 2],             test: (r, c, s) => s.fc >= 2 },
      { k: 'w-endless5k', text: 'عدّي ٥ آلاف نقطة في جيم بلا نهاية واحد',                                               test: (r, c) => !r.failed && c.levelIndex === -2 && r.score >= 5000 },
      { k: 'w-daily3',   text: 'كمّل تحدي اليوم ٣ مرات الأسبوع ده',   prog: s => [Math.min(s.daily, 3), 3],          test: (r, c, s) => s.daily >= 3 }
    ],

    weekMissions() {
      const w = IQAA.Store.weekKey();
      let a = 0;
      for (let i = 0; i < w.length; i++) a = (a * 31 + w.charCodeAt(i)) | 0;
      /* mulberry32 */
      const rnd = () => {
        a = a + 0x6D2B79F5 | 0;
        let z = Math.imul(a ^ a >>> 15, 1 | a);
        z = z + Math.imul(z ^ z >>> 7, 61 | z) ^ z;
        return ((z ^ z >>> 14) >>> 0) / 4294967296;
      };
      const pool = this.WEEK_MISSION_POOL.slice();
      for (let i = pool.length - 1; i > 0; i--) {
        const j = Math.floor(rnd() * (i + 1));
        const tmp = pool[i]; pool[i] = pool[j]; pool[j] = tmp;
      }
      return pool.slice(0, 3);
    },

    checkWeekMissions(result, config) {
      IQAA.Store.addWeekStats(result, config);
      const ms = IQAA.Store.weekMissionState();
      for (const m of this.weekMissions()) {
        if (ms.done.indexOf(m.k) !== -1) continue;
        let ok = false;
        try { ok = m.test(result, config, ms.stats); } catch (e) { ok = false; }
        if (ok && IQAA.Store.markWeekMission(m.k)) {
          setTimeout(() => this.toast('مهمة أسبوعية خلصت: ' + m.text + ' 🗓️', 2800), 1600);
        }
      }
    },

    renderWeekMissions() {
      const box = document.getElementById('week-missions-box');
      if (!box) return;
      const ms = IQAA.Store.weekMissionState();
      const picks = this.weekMissions();
      const allDone = picks.every(m => ms.done.indexOf(m.k) !== -1);
      box.innerHTML = '<h3 class="missions-title">مهام الأسبوع 🗓️</h3>' +
        picks.map(m => {
          const isDone = ms.done.indexOf(m.k) !== -1;
          let extra = '';
          if (!isDone && m.prog) {
            const p = m.prog(ms.stats);
            extra = '<span class="mission-prog">' + this.arNum(p[0]) + ' / ' + this.arNum(p[1]) + '</span>';
          }
          return '<div class="mission-row' + (isDone ? ' done' : '') + '">' +
            '<span class="mission-check">' + (isDone ? '✓' : '○') + '</span>' +
            '<span class="mission-text"></span>' + extra + '</div>';
        }).join('') +
        (allDone ? '<p class="missions-all">كل مهام الأسبوع خلصت — نجم 🏆</p>' : '');
      const texts = box.querySelectorAll('.mission-text');
      picks.forEach((m, i) => { texts[i].textContent = m.text; });
    },

    /* تحدي الأسبوع: أصعب وأطول، بيتجدد كل أسبوع بتوقيت القاهرة */
    weekId() {
      const now = new Date(Date.now() + 2 * 3600000);
      const y0 = Date.UTC(now.getUTCFullYear(), 0, 1);
      const week = Math.ceil((((now.getTime() - y0) / 86400000) + new Date(y0).getUTCDay() + 1) / 7);
      return 'weekly-' + now.getUTCFullYear() + '-W' + week;
    },

    startWeekly() {
      const wid = this.weekId();
      const wnum = +wid.replace(/\D/g, '');
      const scales = ['hijaz', 'nahawand', 'kurd', 'rast', 'bayati'];
      const def = {
        id: wid,
        name: 'تحدي الأسبوع',
        bpm: 135 + (wnum % 4) * 8,
        scale: scales[wnum % scales.length],
        root: [48, 50, 52, 53][wnum % 4],
        seed: wnum * 104729,
        bars: 40,
        diff: 4,
        theme: ['#2a0d1e', '#150410']
      };
      const song = IQAA.generateSong(def);
      const best = IQAA.Store.best(def.id);
      this.launch({ song, title: 'تحدي الأسبوع 🗓️', levelIndex: -4, weeklyId: def.id, theme: def.theme, targetScore: best ? best.score : 0, scale: def.scale });
    },

    /* الماراثون: ١٢ مقطوعة مترابطة، السرعة بتزيد كل مقطوعتين، وله نهاية */
    startMarathon() {
      const events = [], notes = [];
      let offset = 0, bpm = 100;
      for (let c = 0; c < 12; c++) {
        if (c > 0 && c % 2 === 0) bpm = Math.min(160, bpm + 10);
        const chunk = IQAA.generateEndlessChunk(c, bpm);
        for (const ev of chunk.song.events) events.push({ ...ev, t: ev.t + offset });
        for (const n of chunk.song.notes) notes.push({ ...n, t: n.t + offset });
        offset += chunk.song.duration;
      }
      const song = { bpm: 120, duration: offset, events, notes };
      const best = IQAA.Store.best('marathon');
      this.launch({
        song, title: 'ماراثون 🏃', levelIndex: -5,
        targetScore: best ? best.score : 0,
        milestones: [
          { f: 0.25, t: 'ربع الطريق — شد حيلك! 💪' },
          { f: 0.5,  t: 'نص الماراثون! 🔥' },
          { f: 0.75, t: 'الربع الأخير — فاضل شوية! ⚡' }
        ]
      });
    },

    startEndless() {
      const song = this.buildEndlessSong();
      this.launch({ song, title: 'بلا نهاية', levelIndex: -2, endlessBest: IQAA.Store.get().endlessBest || 0 });
    },

    buildEndlessSong() {
      const events = [], notes = [], chunkMarks = [];
      let offset = 0;
      let bpm = 100;
      for (let c = 0; c < 40; c++) {
        if (c > 0 && c % 4 === 0) bpm = Math.min(180, bpm + 8);
        const chunk = IQAA.generateEndlessChunk(c, bpm);
        chunkMarks.push({ start: offset, bpm });
        for (const ev of chunk.song.events) events.push({ ...ev, t: ev.t + offset });
        for (const n of chunk.song.notes) notes.push({ ...n, t: n.t + offset });
        offset += chunk.song.duration;
      }
      return { bpm: 120, duration: offset, events, notes, endless: true, chunkMarks };
    },

    launch(config) {
      this.stopPreview();
      config.hardcore = !!IQAA.Store.get().settings.hardcore;
      config.mirror = !!IQAA.Store.get().settings.mirror;
      const _mods = (config.hardcore ? '💀 ' : '') + (config.mirror ? '🪞 ' : '');
      if (_mods && config.title && config.title.indexOf('💀') !== 0 && config.title.indexOf('🪞') !== 0) config.title = _mods + config.title;
      lastConfig = config;
      this.show('game');
      IQAA.Game.start(config, (result, cfg) => this.showResults(result, cfg));
    },

    showResults(result, config) {
      const d = IQAA.Store.get();
      if (!d.firstPlayedAt) d.firstPlayedAt = Date.now();
      d.lastPlayedAt = Date.now();
      IQAA.Store.save();
      let newBest = false;
      let prevBestScore = 0;
      let newWave = false;
      if (result.holdsCompleted) IQAA.Store.addHolds(result.holdsCompleted);
      if (result.lanes) IQAA.Store.addLaneStats(result.lanes);
      IQAA.Store.touchPlay();
      IQAA.Store.addRecent({
        t: Date.now(),
        title: result.title || (config && config.title) || 'جيم',
        score: result.score, acc: result.acc, grade: result.grade, failed: !!result.failed
      });
      if (!result.failed && config && config.scale) IQAA.Store.addScalePlayed(config.scale);
      if (!result.failed && config && config.song && config.song.duration) IQAA.Store.addPlayTime(config.song.duration);
      this.checkMissions(result, config);
      this.checkWeekMissions(result, config);
      const c = result.counts || {};
      IQAA.Store.addPlayStats({
        hits: (c.perfect || 0) + (c.good || 0) + (c.ok || 0),
        total: (c.perfect || 0) + (c.good || 0) + (c.ok || 0) + (c.miss || 0),
        combo: result.maxCombo || 0
      });
      if (config.levelIndex >= 0) {
        const lvId = IQAA.LEVELS[config.levelIndex].id;
        IQAA.Store.addPlayCount(lvId);
        if (!result.failed && !config.practice) {
          const prev = IQAA.Store.best(lvId);
          prevBestScore = prev ? prev.score : 0;
          newBest = IQAA.Store.recordBest(lvId, {
            score: result.score, acc: result.acc, grade: result.grade,
            stars: result.stars, combo: result.maxCombo
          });
          if (result.stars > 0) IQAA.Store.unlockUpTo(config.levelIndex + 2);
        } else {
          IQAA.Store.get().totalPlays++;
          IQAA.Store.save();
        }
      } else if (config.levelIndex === -2) {
        prevBestScore = IQAA.Store.get().endlessBest || 0;
        newBest = IQAA.Store.setEndlessBest(result.score);
        if (result.wave) newWave = IQAA.Store.setEndlessWave(result.wave);
        IQAA.Store.addEndlessTop(result.score, result.wave);
        IQAA.Store.get().totalPlays++;
        IQAA.Store.save();
      } else if (config.levelIndex === -5) {
        if (!result.failed) {
          newBest = IQAA.Store.recordBest('marathon', {
            score: result.score, acc: result.acc, grade: result.grade,
            stars: result.stars, combo: result.maxCombo
          });
        } else {
          IQAA.Store.get().totalPlays++;
          IQAA.Store.save();
        }
      } else if (config.weeklyId) {
        if (!result.failed) {
          newBest = IQAA.Store.recordBest(config.weeklyId, {
            score: result.score, acc: result.acc, grade: result.grade,
            stars: result.stars, combo: result.maxCombo
          });
        } else {
          IQAA.Store.get().totalPlays++;
          IQAA.Store.save();
        }
      } else if (config.dailyId) {
        if (!result.failed) {
          newBest = IQAA.Store.recordBest(config.dailyId, {
            score: result.score, acc: result.acc, grade: result.grade,
            stars: result.stars, combo: result.maxCombo
          });
        } else {
          IQAA.Store.get().totalPlays++;
          IQAA.Store.save();
        }
      } else {
        IQAA.Store.get().totalPlays++;
        IQAA.Store.save();
      }

      document.getElementById('results-grade').textContent = result.failed ? '✖' : result.grade;
      document.getElementById('results-title').textContent =
        (result.failed ? 'الطاقة خلصت في ' : '') + result.title;
      let stars = '';
      for (let s = 0; s < 3; s++) stars += '<span class="' + (result.stars > s ? '' : 'off') + '">★</span>';
      document.getElementById('results-stars').innerHTML = stars;
      document.getElementById('res-score').textContent = this.arNum(result.score);
      document.getElementById('res-acc').textContent = this.arNum(result.acc) + '٪';
      document.getElementById('res-combo').textContent = this.arNum(result.maxCombo);
      let bestVal = result.score;
      if (config.levelIndex >= 0) {
        const b = IQAA.Store.best(IQAA.LEVELS[config.levelIndex].id);
        bestVal = b ? b.score : result.score;
      } else if (config.levelIndex === -2) {
        bestVal = IQAA.Store.get().endlessBest;
      } else if (config.levelIndex === -5) {
        const mb = IQAA.Store.best('marathon');
        bestVal = mb ? mb.score : result.score;
      }
      document.getElementById('res-best').textContent = this.arNum(bestVal);
      /* ملحوظة التوقيت: بدري ولا متأخر؟ */
      let biasEl = document.getElementById('results-bias');
      if (!biasEl) {
        biasEl = document.createElement('div');
        biasEl.id = 'results-bias';
        biasEl.className = 'results-bias hidden';
        const bdAnchor = document.getElementById('results-breakdown');
        bdAnchor.parentNode.insertBefore(biasEl, bdAnchor.nextSibling);
      }
      /* رسم توزيع التوقيت (مبكر/متأخر) */
      let histoCv = document.getElementById('results-histo');
      if (!histoCv) {
        histoCv = document.createElement('canvas');
        histoCv.id = 'results-histo';
        histoCv.width = 320; histoCv.height = 86;
        histoCv.className = 'results-histo hidden';
        biasEl.parentNode.insertBefore(histoCv, biasEl.nextSibling);
      }
      if (result.offsets && result.offsets.length >= 10 && !result.failed) {
        const BUCKETS = [-0.15, -0.1, -0.05, -0.02, 0.02, 0.05, 0.1, 0.15];
        const counts = new Array(BUCKETS.length + 1).fill(0);
        for (const o of result.offsets) {
          let bi = BUCKETS.length;
          for (let b = 0; b < BUCKETS.length; b++) if (o < BUCKETS[b]) { bi = b; break; }
          counts[bi]++;
        }
        const ctx = histoCv.getContext('2d');
        ctx.clearRect(0, 0, 320, 86);
        const max = Math.max(...counts);
        const bw = 320 / counts.length;
        for (let b = 0; b < counts.length; b++) {
          const hgt = Math.max(2, Math.round(counts[b] / max * 56));
          const isCenter = b === 3 || b === 4;
          ctx.fillStyle = isCenter ? '#7ddf8a' : '#ff2d78aa';
          ctx.fillRect(b * bw + 2, 62 - hgt, bw - 4, hgt);
        }
        ctx.fillStyle = '#ffffffaa';
        ctx.font = '12px Cairo, sans-serif';
        ctx.textAlign = 'right';
        ctx.fillText('متأخر ←', 318, 80);
        ctx.textAlign = 'left';
        ctx.fillText('→ بدري', 2, 80);
        ctx.textAlign = 'center';
        ctx.fillText('توزيع توقيت ضغطاتك', 160, 80);
        histoCv.classList.remove('hidden');
      } else {
        histoCv.classList.add('hidden');
      }
      const biasMs = result.avgBiasMs || 0;
      if (Math.abs(biasMs) >= 25 && !result.failed) {
        const dir = biasMs > 0 ? 'بتدوس بدري' : 'بتدوس متأخر';
        const tip = biasMs > 0 ? 'قلّل تعويض التأخير من الإعدادات' : 'زوّد تعويض التأخير من الإعدادات';
        biasEl.textContent = '⏱ أغلب ضغطاتك ' + dir + ' بحوالي ' + this.arNum(Math.abs(biasMs)) + ' مللي ثانية — ' + tip + '.';
        biasEl.classList.remove('hidden');
      } else {
        biasEl.classList.add('hidden');
      }
      /* أضعف مسار */
      let laneEl = document.getElementById('results-lane');
      if (!laneEl) {
        laneEl = document.createElement('div');
        laneEl.id = 'results-lane';
        laneEl.className = 'results-bias hidden';
        biasEl.parentNode.insertBefore(laneEl, biasEl.nextSibling);
      }
      const lanes = result.lanes;
      let laneTxt = null;
      if (lanes && !result.failed) {
        let worst = -1, worstRate = 1, best = -1, bestRate = 0;
        for (let li = 0; li < 4; li++) {
          const att = (lanes.hits[li] || 0) + (lanes.miss[li] || 0);
          if (att >= 4) {
            const rate = lanes.hits[li] / att;
            if (rate < worstRate) { worstRate = rate; worst = li; }
            if (rate > bestRate) { bestRate = rate; best = li; }
          }
        }
        if (best >= 0 && bestRate >= 0.97 && worst >= 0 && best !== worst) {
          laneTxt = '💪 أقوى مسار عندك: ' + this.arNum(best + 1) + ' (' + this.arNum(Math.round(bestRate * 100)) + '٪)';
        }
        if (worst >= 0 && worstRate < 0.85 && lanes.miss[worst] >= 2) {
          laneTxt = (laneTxt ? laneTxt + ' · ' : '') +
            '🎯 أضعف مسار: ' + this.arNum(worst + 1) + ' — دقتك فيه ' + this.arNum(Math.round(worstRate * 100)) + '٪. ركّز عليه في الليالة الجاية.';
        }
      }
      if (laneTxt) { laneEl.textContent = laneTxt; laneEl.classList.remove('hidden'); }
      else laneEl.classList.add('hidden');
      const bd = document.getElementById('results-breakdown');
      const tot = Math.max(1, result.counts.perfect + result.counts.good + result.counts.ok + result.counts.miss);
      const bar = (v, cls) => '<div class="bd-bar"><div class="bd-fill ' + cls + '" style="width:' + Math.round(v / tot * 100) + '%"></div></div>';
      bd.innerHTML =
        '<span>مثالية <b>' + this.arNum(result.counts.perfect) + '</b></span>' + bar(result.counts.perfect, 'bd-perfect') +
        '<span>جيدة <b>' + this.arNum(result.counts.good) + '</b></span>' + bar(result.counts.good, 'bd-good') +
        '<span>مقبولة <b>' + this.arNum(result.counts.ok) + '</b></span>' + bar(result.counts.ok, 'bd-ok') +
        '<span>فائتة <b>' + this.arNum(result.counts.miss) + '</b></span>' + bar(result.counts.miss, 'bd-miss');
      /* خبرة */
      const xpGain = Math.round(result.score / 10);
      const oldXp = IQAA.Store.get().xp || 0;
      const newXp = IQAA.Store.addXp(xpGain);
      const rOld = rankFor(oldXp), rNew = rankFor(newXp);
      const xpEl = document.getElementById('res-xp');
      xpEl.textContent = '+' + this.arNum(xpGain) + ' خبرة';
      if (rNew.cur.name !== rOld.cur.name) {
        xpEl.textContent += ' — رتبة جديدة: ' + rNew.cur.name + ' 🏅';
      }
      xpEl.classList.remove('hidden');
      /* شريط التقدم للرتبة الجاية */
      const rankBox = document.getElementById('res-rank');
      if (rankBox) {
        if (rNew.next) {
          const lo = rNew.cur.xp, hi = rNew.next.xp;
          const pct = Math.max(0, Math.min(100, Math.round((newXp - lo) / (hi - lo) * 100)));
          document.getElementById('res-rank-fill').style.width = pct + '%';
          document.getElementById('res-rank-label').textContent = 'الرتبة الجاية: ' + rNew.next.name + ' — ' + this.arNum(newXp - lo) + '/' + this.arNum(hi - lo) + ' خبرة';
          rankBox.classList.remove('hidden');
        } else {
          rankBox.classList.add('hidden');
        }
      }
      document.getElementById('results-newbest').classList.toggle('hidden', !newBest);
      /* أبعد موجة في بلا نهاية */
      const waveEl = document.getElementById('results-wave');
      if (waveEl) {
        if (config.levelIndex === -2 && result.wave) {
          waveEl.textContent = '🌊 وصلت للموجة ' + this.arNum(result.wave) + (newWave ? ' — أبعد موجة ليك لحد دلوقتي!' : ' · أبعد موجة مسجلة: ' + this.arNum(IQAA.Store.get().endlessWave || result.wave));
          waveEl.classList.remove('hidden');
        } else {
          waveEl.classList.add('hidden');
        }
      }
      /* فرق النقاط عن الرقم السابق */
      const deltaEl = document.getElementById('results-delta');
      if (deltaEl) {
        if (config.rivalScore != null && !result.failed) {
          const won = result.score > config.rivalScore;
          const def = config.levelIndex >= 0 ? IQAA.LEVELS[config.levelIndex] : null;
          IQAA.Store.addDuel({
            title: def ? def.name : result.title,
            me: result.score, rival: config.rivalScore, won, at: Date.now()
          });
          deltaEl.textContent = won
            ? '🏆 كسبت التحدي! رقمك ' + this.arNum(result.score) + ' مقابل ' + this.arNum(config.rivalScore) + ' لصاحبك'
            : '⚔️ صاحبك كسب المرة دي — رقمك ' + this.arNum(result.score) + ' مقابل ' + this.arNum(config.rivalScore) + '. حاول تاني!';
          deltaEl.classList.remove('hidden');
        } else if (prevBestScore > 0 && !result.failed && !config.practice) {
          const diff = result.score - prevBestScore;
          deltaEl.textContent = diff > 0
            ? '📈 تحسّنت ' + this.arNum(diff) + ' نقطة عن رقمك السابق (' + this.arNum(prevBestScore) + ')'
            : '🎯 رقمك القياسي ' + this.arNum(prevBestScore) + ' — ينقصك ' + this.arNum(prevBestScore - result.score) + ' نقطة عشان تكسره';
          deltaEl.classList.remove('hidden');
        } else {
          deltaEl.classList.add('hidden');
        }
      }
      document.getElementById('results-fullcombo').classList.toggle('hidden', !result.fullCombo);
      this._lastResult = { result, config };

      /* إنجازات جديدة؟ */
      const newUnlocks = [];
      checkAchievements(result, config, newUnlocks);
      if (newUnlocks.length) {
        const names = newUnlocks.map(id => {
          const a = ACHIEVEMENTS.find(x => x.id === id);
          return a ? a.icon + ' ' + a.name : id;
        });
        setTimeout(() => this.toast('🏆 إنجاز جديد: ' + names.join('، '), 3500), 700);
      }

      const duelBtn = document.getElementById('btn-duel');
      if (duelBtn) duelBtn.classList.toggle('hidden', !(config.levelIndex >= 0 && !result.failed));
      const nextBtn = document.getElementById('btn-next-level');
        const hasNext = config.levelIndex >= 0 && config.levelIndex + 1 < IQAA.LEVELS.length && !result.failed;
      nextBtn.classList.toggle('hidden', !hasNext);
      this.show('results');
    },

    /* لعبة بكود تحدي من صديق */
    startDuel(idx, rivalScore) {
      const def = IQAA.LEVELS[idx];
      if (!def) return;
      const song = IQAA.generateSong(def);
      this.launch({
        song, title: '⚔️ تحدي صديق · ' + def.name,
        levelIndex: idx, theme: def.theme,
        targetScore: rivalScore, rivalScore, scale: def.scale
      });
      this.toast('⚔️ تحدي! اكسر رقم صاحبك: ' + this.arNum(rivalScore) + ' نقطة', 3500);
    },

    shareDuel() {
      if (!this._lastResult) return;
      const { result, config } = this._lastResult;
      if (!(config.levelIndex >= 0)) return;
      const code = 'D' + config.levelIndex + '-' + result.score;
      const url = location.origin + location.pathname + '?duel=' + code;
      const text = '⚔️ تحدي إيقاع! جبت ' + this.arNum(result.score) + ' نقطة في «' + result.title + '». العب نفس المستوى بنفس الإيقاع واكسر رقمي: ' + url;
      const done = () => this.toast('رابط التحدي اتنسخ — ابعته لصاحبك ⚔️');
      if (navigator.share) {
        navigator.share({ text }).catch(() => {});
      } else if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(done).catch(() => prompt('انسخ التحدي ده:', text));
      } else {
        prompt('انسخ التحدي ده:', text);
      }
    },

    /* ---------- معايرة التوقيت ---------- */
    startCalibration() {
      IQAA.Audio.init();
      const eng = IQAA.Audio;
      if (!eng.ctx) { this.toast('الصوت مش متاح على الجهاز ده ❌'); return; }
      const ov = document.getElementById('calib-overlay');
      const pad = document.getElementById('calib-pad');
      const countEl = document.getElementById('calib-count');
      const resEl = document.getElementById('calib-result');
      resEl.classList.add('hidden');
      resEl.textContent = '';
      ov.classList.remove('hidden');
      const N = 16, STEP = 0.65;
      const t0 = eng.now() + 1.2;
      this._calib = { ticks: [], taps: [], timers: [] };
      for (let k = 0; k < N; k++) {
        const tk = t0 + k * STEP;
        this._calib.ticks.push(tk);
        const delay = Math.max(0, (tk - eng.now()) * 1000);
        this._calib.timers.push(setTimeout(() => {
          eng.sfxTick(k % 4 === 0);
          countEl.textContent = this.arNum(k + 1) + ' / ' + this.arNum(N);
          pad.classList.add('pulse');
          setTimeout(() => pad.classList.remove('pulse'), 120);
        }, delay));
      }
      this._calib.timers.push(setTimeout(() => this.finishCalibration(), (t0 + N * STEP - eng.now()) * 1000));
      pad.onpointerdown = () => {
        if (!this._calib) return;
        this._calib.taps.push(eng.now());
        pad.classList.add('pulse');
        setTimeout(() => pad.classList.remove('pulse'), 90);
      };
    },

    stopCalibration() {
      if (this._calib) {
        this._calib.timers.forEach(clearTimeout);
        this._calib = null;
      }
      document.getElementById('calib-overlay').classList.add('hidden');
    },

    finishCalibration() {
      if (!this._calib) return;
      const c = this._calib;
      this._calib = null;
      const resEl = document.getElementById('calib-result');
      /* كل ضغطة بتتنسب لأقرب نغمة */
      const diffs = [];
      for (const tap of c.taps) {
        let best = null, bestD = 1e9;
        for (const tk of c.ticks) {
          const dd = Math.abs(tap - tk);
          if (dd < bestD) { bestD = dd; best = tap - tk; }
        }
        if (bestD < 0.32) diffs.push(best);
      }
      if (diffs.length < 8) {
        resEl.textContent = 'ضغطات قليلة أو مش منتظمة — جرب تاني ودوس مع كل نغمة 🎵';
        resEl.classList.remove('hidden');
        this._calib = null;
        return;
      }
      diffs.sort((a, b) => a - b);
      const mid = diffs.slice(Math.floor(diffs.length * 0.2), Math.ceil(diffs.length * 0.8));
      const mean = mid.reduce((a, b) => a + b, 0) / mid.length;
      const ms = Math.max(-300, Math.min(300, Math.round(mean * 1000)));
      const st = IQAA.Store.get().settings;
      st.offset = ms;
      IQAA.Store.save();
      resEl.textContent = Math.abs(ms) < 15
        ? 'توقيتك مظبوط أصلًا! ✅ (' + this.arNum(ms) + ' مللي ثانية)'
        : 'التأخير عندك حوالي ' + this.arNum(ms) + ' مللي ثانية — اتظبط تلقائيًا ✅';
      resEl.classList.remove('hidden');
      setTimeout(() => this.stopCalibration(), 2600);
    },

    shareResult() {
      if (!this._lastResult) return;
      const { result } = this._lastResult;
      const link = location.origin + location.pathname;
      const text = result.failed
        ? 'حاولت أعدّي «' + result.title + '» في لعبة إيقاع وجبت ' + this.arNum(result.score) + ' نقطة. تقدر تغلبني؟ ' + link
        : 'جبت ' + result.grade + ' في «' + result.title + '» بلعبة إيقاع! دقتي ' + this.arNum(result.acc) + '٪ وكومبو ' + this.arNum(result.maxCombo) + ' ونقاطي ' + this.arNum(result.score) + (result.fullCombo ? ' — كومبو كامل بدون غلطة!' : '') + '. جرب تغلبني: ' + link;
      if (navigator.share) {
        navigator.share({ text }).catch(() => {});
      } else if (navigator.clipboard) {
        navigator.clipboard.writeText(text).then(() => this.toast('اتنسخت — ابعتها لصحابك ✅')).catch(() => this.toast(text, 5000));
      } else {
        this.toast(text, 5000);
      }
    },

    /* ---------- شرح أول مرة ---------- */
    TUT_STEPS: [
      { svg: '<svg viewBox="0 0 64 64" aria-hidden="true"><g fill="none" stroke="#ff3d8a" stroke-width="4" stroke-linecap="round"><path d="M8 52V12"/><path d="M24 52V12"/><path d="M40 52V12"/><path d="M56 52V12"/><path d="M4 40h56" stroke="#ffc93d"/></g><circle cx="24" cy="40" r="7" fill="#ffc93d"/></svg>',
        title: 'إزاي تلعب؟', text: 'النغمات بتنزل في ٤ مسارات ناحية خط الضربة. اضغط على المسار لحظة ما النغمة توصل للخط بالظبط.' },
      { svg: '<svg viewBox="0 0 64 64" aria-hidden="true"><rect x="20" y="10" width="24" height="16" rx="8" fill="#28e0ff"/><rect x="28" y="26" width="8" height="30" rx="4" fill="#28e0ff" opacity=".55"/><circle cx="32" cy="54" r="6" fill="#3dffa0"/></svg>',
        title: 'النغمات المطوّلة', text: 'لو ورا النغمة شعاع طويل، دوس وفضّل ضاغط لحد ما الشعاع يخلص — بتاخد بونص أكبر.' },
      { svg: '<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M34 4 12 36h16l-4 24 24-34H32z" fill="#ffc93d"/></svg>',
        title: 'الكومبو والطاقة', text: 'كل ضغطة مظبوطة بتزوّد الكومبو والنقاط. الغلطات بتنقّص الطاقة — لو خلصت، المستوى بيقف. تقدر تجرّب «وضع التدريب» من شاشة المستويات.' }
    ],

    showTutorial() {
      this._tutIdx = 0;
      this.renderTutorial();
      document.getElementById('tutorial').classList.remove('hidden');
    },

    renderTutorial() {
      const st = this.TUT_STEPS[this._tutIdx] || this.TUT_STEPS[0];
      document.getElementById('tut-icon').innerHTML = st.svg || '';
      document.getElementById('tut-title').textContent = st.title;
      document.getElementById('tut-text').textContent = st.text;
      const dots = document.getElementById('tut-dots');
      dots.innerHTML = this.TUT_STEPS.map((_, i) =>
        '<span class="tut-dot' + (i === this._tutIdx ? ' on' : '') + '"></span>').join('');
      const nextBtn = document.getElementById('tut-next');
      nextBtn.textContent = this._tutIdx >= this.TUT_STEPS.length - 1 ? 'يلا نلعب 🎮' : 'التالي';
      document.getElementById('tut-skip').classList.toggle('hidden', this._tutIdx >= this.TUT_STEPS.length - 1);
    },

    closeTutorial() {
      document.getElementById('tutorial').classList.add('hidden');
      IQAA.Store.updateSettings({ tutorialSeen: true });
      this.renderHomeStats();
      /* اللاعب دوس «ابدأ» عشان يلعب — نكمّل على طول بدل ما نرجّعه للرئيسية */
      const pending = this._pendingStart;
      this._pendingStart = false;
      if (pending) {
        const i = this.nextLevelIndex();
        if (i !== null) this.startLevel(i);
      }
    },

    bindTutorial() {
      document.getElementById('tut-next').addEventListener('click', () => {
        if (this._tutIdx >= this.TUT_STEPS.length - 1) { this.closeTutorial(); return; }
        this._tutIdx++;
        this.renderTutorial();
      });
      document.getElementById('tut-skip').addEventListener('click', () => this.closeTutorial());
    },

    /* ---------- كمّل من هنا ---------- */
    nextLevelIndex() {
      const d = IQAA.Store.get();
      const maxIdx = Math.min(IQAA.LEVELS.length, d.unlocked || 1) - 1;
      for (let i = 0; i <= maxIdx; i++) {
        if (!d.bests[IQAA.LEVELS[i].id]) return i;
      }
      return maxIdx >= 0 ? maxIdx : null;
    },

    renderContinue() {
      const btn = document.getElementById('btn-continue');
      const i = this.nextLevelIndex();
      if (i === null) { btn.classList.add('hidden'); return; }
      const lv = IQAA.LEVELS[i];
      const best = IQAA.Store.get().bests[lv.id];
      document.getElementById('continue-title').textContent = lv.name + (best ? ' — حاول تتحسن' : '');
      btn.classList.remove('hidden');
    },

    /* صورة النتيجة: كارت ١٠٨٠×١٠٨٠ يتشير أو يتنزّل */
    buildScoreCard(result) {
      const W = 1080, H = 1080;
      const cv = document.createElement('canvas');
      cv.width = W; cv.height = H;
      const c = cv.getContext('2d');
      const g = c.createLinearGradient(0, 0, W, H);
      g.addColorStop(0, '#1a0d44'); g.addColorStop(0.55, '#0b0620'); g.addColorStop(1, '#2c0f3d');
      c.fillStyle = g; c.fillRect(0, 0, W, H);
      const glow = (x, y, r, col) => {
        const rg = c.createRadialGradient(x, y, 0, x, y, r);
        rg.addColorStop(0, col); rg.addColorStop(1, 'rgba(0,0,0,0)');
        c.fillStyle = rg; c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill();
      };
      glow(W * 0.88, 90, 540, 'rgba(255,61,138,0.38)');
      glow(W * 0.08, H * 0.96, 580, 'rgba(40,224,255,0.26)');
      c.strokeStyle = 'rgba(255,255,255,0.16)'; c.lineWidth = 6;
      c.strokeRect(26, 26, W - 52, H - 52);

      c.textAlign = 'center'; c.direction = 'rtl';
      c.fillStyle = '#f4f0ff'; c.font = '900 86px Cairo, Tahoma, sans-serif';
      c.fillText('إيقاع', W / 2, 148);
      c.fillStyle = '#a99fd6'; c.font = '600 30px Cairo, Tahoma, sans-serif';
      c.fillText('لعبة الإيقاع العربية', W / 2, 232);

      const gradeTxt = result.failed ? '✖' : String(result.grade || '');
      c.font = '900 300px Cairo, Tahoma, sans-serif';
      const gg = c.createLinearGradient(W / 2 - 220, 300, W / 2 + 220, 580);
      gg.addColorStop(0, '#ffc93d'); gg.addColorStop(1, '#ff3d8a');
      c.fillStyle = gg;
      c.fillText(gradeTxt, W / 2, 560);

      c.fillStyle = '#f4f0ff'; c.font = '800 50px Cairo, Tahoma, sans-serif';
      const title = String(result.title || '');
      c.fillText(title.length > 26 ? title.slice(0, 26) + '…' : title, W / 2, 646);

      /* نجوم */
      const stars = result.stars || 0;
      c.font = '900 62px Cairo, Tahoma, sans-serif';
      const starW = 70, totalW = starW * 3;
      for (let i = 0; i < 3; i++) {
        c.fillStyle = i < stars ? '#ffc93d' : 'rgba(255,255,255,0.16)';
        c.fillText('★', W / 2 + totalW / 2 - starW * (i + 0.5), 720);
      }

      /* الأرقام */
      const boxW = 280, boxH = 150, gap = 30;
      const startX = W / 2 - (boxW * 3 + gap * 2) / 2;
      const stats = [
        ['النقاط', this.arNum(result.score || 0)],
        ['الدقة', this.arNum(result.acc || 0) + '٪'],
        ['أطول كومبو', this.arNum(result.maxCombo || 0)]
      ];
      stats.forEach((st, i) => {
        const x = startX + i * (boxW + gap);
        c.fillStyle = 'rgba(255,255,255,0.07)';
        c.strokeStyle = 'rgba(255,255,255,0.12)'; c.lineWidth = 2;
        const r = 26;
        c.beginPath();
        c.moveTo(x + r, 800); c.lineTo(x + boxW - r, 800);
        c.quadraticCurveTo(x + boxW, 800, x + boxW, 800 + r);
        c.lineTo(x + boxW, 800 + boxH - r);
        c.quadraticCurveTo(x + boxW, 800 + boxH, x + boxW - r, 800 + boxH);
        c.lineTo(x + r, 800 + boxH);
        c.quadraticCurveTo(x, 800 + boxH, x, 800 + boxH - r);
        c.lineTo(x, 800 + r);
        c.quadraticCurveTo(x, 800, x + r, 800);
        c.closePath(); c.fill(); c.stroke();
        c.fillStyle = '#f4f0ff'; c.font = '900 54px Cairo, Tahoma, sans-serif';
        c.fillText(st[1], x + boxW / 2, 880);
        c.fillStyle = '#a99fd6'; c.font = '600 28px Cairo, Tahoma, sans-serif';
        c.fillText(st[0], x + boxW / 2, 922);
      });

      c.fillStyle = 'rgba(255,255,255,0.55)'; c.font = '600 28px Cairo, Tahoma, sans-serif';
      c.fillText('mohamedelsayed16399-bit.github.io/iqaa-game', W / 2, 1010);
      return cv;
    },

    shareCard() {
      if (!this._lastResult) return;
      const { result } = this._lastResult;
      const build = () => {
        const cv = this.buildScoreCard(result);
        const done = (blob) => {
          if (!blob) { this.toast('مش قادر أعمل الصورة — جرب تاني', 3000); return; }
          const file = new File([blob], 'iqaa-score.png', { type: 'image/png' });
          if (navigator.canShare && navigator.canShare({ files: [file] })) {
            navigator.share({ files: [file], text: 'نتيجتي في إيقاع' }).catch(() => this.downloadBlob(blob));
          } else {
            this.downloadBlob(blob);
          }
        };
        if (cv.toBlob) cv.toBlob(done, 'image/png');
        else done(null);
      };
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(build).catch(build);
      else build();
    },

    downloadBlob(blob) {
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'iqaa-score.png';
      document.body.appendChild(a);
      a.click();
      setTimeout(() => { document.body.removeChild(a); URL.revokeObjectURL(url); }, 1500);
      this.toast('الصورة اتحمّلت — ابعتها لصحابك 🖼', 3000);
    },

    relTime(ts) {
      const m = Math.floor((Date.now() - ts) / 60000);
      if (m < 1) return 'دلوقتي حالًا';
      if (m < 60) return 'من ' + this.arNum(m) + (m === 1 ? ' دقيقة' : m === 2 ? ' دقيقتين' : m <= 10 ? ' دقايق' : ' دقيقة');
      const h = Math.floor(m / 60);
      if (h < 24) return 'من ' + this.arNum(h) + (h === 1 ? ' ساعة' : h === 2 ? ' ساعتين' : h <= 10 ? ' ساعات' : ' ساعة');
      const dys = Math.floor(h / 24);
      return 'من ' + this.arNum(dys) + (dys === 1 ? ' يوم' : dys === 2 ? ' يومين' : dys <= 10 ? ' أيام' : ' يوم');
    },

    applyMotion(on) {
      document.body.classList.toggle('reduce-motion', !!on);
    },

    applyBigText(on) {
      document.body.classList.toggle('big-text', !!on);
    },

    bindSettings() {
      const s = IQAA.Store.get().settings;
      const vol = document.getElementById('set-volume');
      const off = document.getElementById('set-offset');
      const offVal = document.getElementById('set-offset-val');
      const flash = document.getElementById('set-flash');
      const speed = document.getElementById('set-speed');
      speed.value = s.speed || 'normal';
      const skin = document.getElementById('set-skin');
      if (skin) {
        skin.value = s.skin || 'classic';
        skin.addEventListener('change', () => {
          IQAA.Store.updateSettings({ skin: skin.value });
          this.toast('ألوان النغمات اتغيّرت 🎨 — هتظهر في الليال الجاي');
        });
      }
      vol.value = Math.round(s.volume * 100);
      const appliedOff = (IQAA.Game && IQAA.Game.offsetMs) ? IQAA.Game.offsetMs() : s.offset;
      off.value = appliedOff;
      offVal.textContent = this.offsetLabel(appliedOff);
      flash.checked = !!s.flash;
      const light = document.getElementById('set-light');
      this.applyTheme(s.theme);
      if (light) {
        light.checked = s.theme === 'light';
        light.addEventListener('change', () => {
          const t = light.checked ? 'light' : 'dark';
          IQAA.Store.updateSettings({ theme: t });
          this.applyTheme(t);
          this.toast(light.checked ? 'الشكل الفاتح شغال ☀️' : 'رجعنا للشكل الغامق 🌙');
        });
      }
      const motion = document.getElementById('set-motion');
      if (motion) {
        motion.checked = !!s.reduceMotion;
        this.applyMotion(!!s.reduceMotion);
        motion.addEventListener('change', () => {
          IQAA.Store.updateSettings({ reduceMotion: motion.checked });
          this.applyMotion(motion.checked);
          this.toast(motion.checked ? 'الحركة اتقلّلت 🐢' : 'الأنيميشن رجع عادي ✨');
        });
      }
      const bigtext = document.getElementById('set-bigtext');
      if (bigtext) {
        bigtext.checked = !!s.bigText;
        this.applyBigText(!!s.bigText);
        bigtext.addEventListener('change', () => {
          IQAA.Store.updateSettings({ bigText: bigtext.checked });
          this.applyBigText(bigtext.checked);
          this.toast(bigtext.checked ? 'الخط كبّر 🔠' : 'الخط رجع لحجمه الطبيعي');
        });
      }
      const prac = document.getElementById('set-practice');
      if (prac) {
        prac.checked = !!s.practice;
        prac.addEventListener('change', () => {
          IQAA.Store.updateSettings({ practice: prac.checked });
          this.toast(prac.checked ? 'وضع التدريب شغال 🎯 — المستوى أبطأ ومش بتخسر' : 'وضع التدريب اتقفل — رجعنا للتحدي العادي');
        });
      }

      vol.addEventListener('input', () => {
        IQAA.Store.updateSettings({ volume: vol.value / 100 });
        IQAA.Audio.setVolume(vol.value / 100);
      });
      const mus = document.getElementById('set-music');
      const sfx = document.getElementById('set-sfx');
      if (mus) {
        mus.value = Math.round((s.musicVol == null ? 1 : s.musicVol) * 100);
        mus.addEventListener('input', () => {
          IQAA.Store.updateSettings({ musicVol: mus.value / 100 });
          IQAA.Audio.setMusicVol(mus.value / 100);
        });
      }
      if (sfx) {
        sfx.value = Math.round((s.sfxVol == null ? 1 : s.sfxVol) * 100);
        sfx.addEventListener('input', () => {
          IQAA.Store.updateSettings({ sfxVol: sfx.value / 100 });
          IQAA.Audio.setSfxVol(sfx.value / 100);
        });
      }
      off.addEventListener('input', () => {
        IQAA.Store.updateSettings({ offset: +off.value });
        offVal.textContent = this.offsetLabel(IQAA.Game.offsetMs());
      });
      flash.addEventListener('change', () => {
        IQAA.Store.updateSettings({ flash: flash.checked });
      });
      const hard = document.getElementById('set-hardcore');
      if (hard) {
        hard.checked = !!s.hardcore;
        hard.addEventListener('change', () => {
          IQAA.Store.updateSettings({ hardcore: hard.checked });
          this.toast(hard.checked ? 'وضع بلا رحمة شغال 💀 — أي Miss بتخسرك الجيم' : 'وضع بلا رحمة اتقفل — رجعنا للعادي');
        });
      }
      const shapes = document.getElementById('set-shapes');
      if (shapes) {
        shapes.checked = !!s.laneShapes;
        shapes.addEventListener('change', () => {
          IQAA.Store.updateSettings({ laneShapes: shapes.checked });
          this.toast(shapes.checked ? 'كل مسار ليه شكل مميز دلوقتي 🔷' : 'رجعنا للألوان بس');
        });
      }
      const easy = document.getElementById('set-easy');
      if (easy) {
        easy.checked = !!s.easyTiming;
        easy.onchange = () => IQAA.Store.updateSettings({ easyTiming: easy.checked });
      }
      const mir = document.getElementById('set-mirror');
      if (mir) {
        mir.checked = !!s.mirror;
        mir.addEventListener('change', () => {
          IQAA.Store.updateSettings({ mirror: mir.checked });
          this.toast(mir.checked ? 'وضع المرآة شغال 🪞 — المسارات اتعكست' : 'المرآة اتقفلت — المسارات رجعت طبيعي');
        });
      }
      speed.addEventListener('change', () => {
        IQAA.Store.updateSettings({ speed: speed.value });
        this.toast('اتحفظت السرعة ✅');
      });
      document.getElementById('btn-calibrate-auto').addEventListener('click', () => this.startCalibration());
      document.getElementById('calib-cancel').addEventListener('click', () => this.stopCalibration());
      document.getElementById('btn-export').addEventListener('click', () => {
        const code = IQAA.Store.exportData();
        const done = () => this.toast('كود النسخة الاحتياطية اتنسخ 📤 — خزّنه في مكان آمن');
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(code).then(done).catch(() => prompt('انسخ الكود ده وخزّنه:', code));
        } else {
          prompt('انسخ الكود ده وخزّنه:', code);
        }
      });
      document.getElementById('btn-import').addEventListener('click', () => {
        const code = prompt('الصق كود النسخة الاحتياطية هنا — هيستبدل تقدمك الحالي:');
        if (code === null) return;
        try {
          IQAA.Store.importData(code);
          this.toast('النسخة الاحتياطية رجعت ✅');
          this.renderHomeStats();
          setTimeout(() => location.reload(), 800);
        } catch (err) {
          this.toast('الكود ده مش نسخة احتياطية صالحة ❌', 3000);
        }
      });
      document.getElementById('btn-reset-data').addEventListener('click', () => {
        if (confirm('متأكد؟ كل تقدمك وإيقاعاتك المحفوظة هتتمسح.')) {
          IQAA.Store.resetAll();
          this.toast('اتمسح كل حاجة');
          this.renderHomeStats();
          IQAA.Maker.renderSaved();
        }
      });
      document.getElementById('btn-calibrate-timing').addEventListener('click', () => this.calibrate());
      document.getElementById('btn-tutorial').addEventListener('click', () => { this._pendingStart = false; this.showTutorial(); });
    },

    calibrate() {
      IQAA.Audio.init();
      const eng = IQAA.Audio;
      const bpm = 100, beatsN = 10;
      const interval = 60 / bpm;
      const t0 = eng.now() + 0.6;
      const taps = [];
      for (let i = 0; i < beatsN; i++) {
        const t = t0 + i * interval;
        const o = eng.ctx.createOscillator(), g = eng.ctx.createGain();
        o.type = 'square'; o.frequency.value = 1000;
        g.gain.setValueAtTime(0.15, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.07);
        o.connect(g); g.connect(eng.master);
        o.start(t); o.stop(t + 0.1);
      }
      this.toast('دوس على الشاشة مع كل تكة — ' + beatsN + ' تكات', 3500);
      const onTap = () => taps.push(eng.now());
      document.addEventListener('pointerdown', onTap);
      setTimeout(() => {
        document.removeEventListener('pointerdown', onTap);
        if (taps.length < 4) { this.toast('معايرة مكملتش — جرب تاني ودوس مع التكات'); return; }
        /* قارن كل ضغطة بأقرب تكة */
        const diffs = [];
        for (const tap of taps) {
          let bestD = Infinity;
          for (let i = 0; i < beatsN; i++) {
            const d = tap - (t0 + i * interval);
            if (Math.abs(d) < Math.abs(bestD)) bestD = d;
          }
          if (Math.abs(bestD) < 0.3) diffs.push(bestD);
        }
        if (!diffs.length) { this.toast('الضغطات بعيدة عن التكات — جرب تاني'); return; }
        /* الوسيط مش المتوسط: دوسة شاذة واحدة ما تلوّحش المعايرة كلها */
        const med = this.median(diffs);
        const ms = Math.round(-med * 1000 / 5) * 5;
        IQAA.Store.updateSettings({ offset: ms });
        const applied = IQAA.Game.offsetMs();
        document.getElementById('set-offset').value = applied;
        document.getElementById('set-offset-val').textContent = this.offsetLabel(applied);
        this.toast('اتظبط التعويض على ' + this.arNum(applied) + ' مللي ثانية ✅', 3000);
      }, (0.6 + beatsN * interval + 0.6) * 1000);
    },

    applyTheme(t) {
      document.body.classList.toggle('light', t === 'light');
    },

    bindInstall() {
      window.addEventListener('beforeinstallprompt', (e) => {
        e.preventDefault();
        deferredInstall = e;
        document.getElementById('btn-install').classList.remove('hidden');
      });
      document.getElementById('btn-install').addEventListener('click', async () => {
        if (!deferredInstall) return;
        deferredInstall.prompt();
        await deferredInstall.userChoice;
        deferredInstall = null;
        document.getElementById('btn-install').classList.add('hidden');
      });
    }
  };

  /* أيقونات SVG بدل الإيموجي — مضمونة على أي جهاز ومش معتمدة على خط */
  const ICON_SVG = (d) => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + d + '</svg>';
  const ICONS = {
    play:  ICON_SVG('<rect x="3" y="7" width="18" height="10" rx="4"/><path d="M8 12h3M9.5 10.5v3"/><circle cx="15.5" cy="11.5" r="1" fill="currentColor" stroke="none"/><circle cx="17.5" cy="13.5" r="1" fill="currentColor" stroke="none"/>'),
    acc:   ICON_SVG('<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3.5"/><circle cx="12" cy="12" r="1" fill="currentColor" stroke="none"/>'),
    note:  ICON_SVG('<path d="M9 17V6l9-2v11"/><circle cx="6.5" cy="17.5" r="2.5"/><circle cx="15.5" cy="15.5" r="2.5"/>'),
    flame: ICON_SVG('<path d="M12 3c3.5 4 5 6.5 5 9a5 5 0 0 1-10 0c0-1.8.8-3.2 2-4.5.4 1.5 1.2 2 2 2.2-.4-2.6.4-5 1-6.7Z"/>'),
    spark: ICON_SVG('<path d="M12 4l1.8 4.7L18.5 10l-4.7 1.8L12 16.5l-1.8-4.7L5.5 10l4.7-1.3z"/><path d="M18 16l.9 2.1L21 19l-2.1.9L18 22l-.9-2.1L15 19l2.1-.9z"/>'),
    star:  ICON_SVG('<path d="M12 3.5l2.6 5.3 5.9.8-4.3 4.1 1 5.8L12 16.8l-5.2 2.7 1-5.8L3.5 9.6l5.9-.8z"/>'),
    hold:  ICON_SVG('<path d="M8 12V6.5a1.5 1.5 0 0 1 3 0V12"/><path d="M11 12V5.5a1.5 1.5 0 0 1 3 0V12"/><path d="M14 12V8a1.5 1.5 0 0 1 3 0v5a6 6 0 0 1-6 6h-1a6 6 0 0 1-6-6v-1.5a1.5 1.5 0 0 1 3 0"/>'),
    inf:   ICON_SVG('<path d="M7.5 8.5a3.5 3.5 0 1 0 0 7c3 0 6-7 9-7a3.5 3.5 0 1 1 0 7c-3 0-6-7-9-7Z"/>'),
    wave:  ICON_SVG('<path d="M2.5 14c2 0 2.5-4 4.5-4s2.5 8 4.5 8 2.5-9 4.5-9 2.5 5 4.5 5"/>'),
    clock: ICON_SVG('<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>'),
    medal: ICON_SVG('<circle cx="12" cy="14" r="6"/><path d="M8 4l2 5M16 4l-2 5M9.5 3h5"/>'),
    run:   ICON_SVG('<circle cx="14.5" cy="4.5" r="2"/><path d="M8 21l2.5-5.5 3-2-1-4-3 1.2-2 2.8"/><path d="M12.5 11.5l4 2.5 1 4"/>'),
    cal:   ICON_SVG('<rect x="3.5" y="5" width="17" height="15" rx="3"/><path d="M3.5 10h17M8 3.5v3M16 3.5v3"/>')
  };

  IQAA.UI = UI;
})();
