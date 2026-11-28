/* إيقاع — التخزين المحلي */
(function () {
  'use strict';
  const KEY = 'iqaa.v1';

  const defaults = {
    bests: {},        /* levelId -> {score, acc, grade, stars, combo} */
    unlocked: 1,      /* عدد المستويات المفتوحة */
    settings: { volume: 0.8, offset: 0, flash: true, speed: 'normal' },
    beats: [],        /* إيقاعات المستخدم */
    endlessBest: 0,
    totalPlays: 0,
    ach: {},          /* الإنجازات المفتوحة */
    holdCount: 0,     /* عدد النغمات المطولة المكتملة */
    xp: 0             /* نقاط الخبرة */
  };

  let data = null;

  function load() {
    if (data) return data;
    try {
      const raw = localStorage.getItem(KEY);
      data = raw ? Object.assign({}, defaults, JSON.parse(raw)) : Object.assign({}, defaults);
      data.settings = Object.assign({}, defaults.settings, data.settings || {});
    } catch (e) {
      data = Object.assign({}, defaults);
    }
    return data;
  }

  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(data)); } catch (e) { /* مساحة ممتلئة مثلاً */ }
  }

  IQAA.Store = {
    get: load,
    save,
    best(id) { return load().bests[id] || null; },
    recordBest(id, result) {
      const d = load();
      const prev = d.bests[id];
      const isNew = !prev || result.score > prev.score;
      if (isNew) d.bests[id] = result;
      d.totalPlays++;
      save();
      return isNew;
    },
    unlockUpTo(n) {
      const d = load();
      if (n > d.unlocked) { d.unlocked = n; save(); }
    },
    setEndlessBest(score) {
      const d = load();
      if (score > d.endlessBest) { d.endlessBest = score; save(); return true; }
      return false;
    },
    updateSettings(patch) {
      const d = load();
      Object.assign(d.settings, patch);
      save();
    },
    addBeat(beat) {
      const d = load();
      d.beats.push(beat);
      save();
    },
    deleteBeat(id) {
      const d = load();
      d.beats = d.beats.filter(b => b.id !== id);
      save();
    },
    resetAll() {
      data = Object.assign({}, defaults);
      save();
    },
    unlockAch(id) {
      const d = load();
      if (d.ach[id]) return false;
      d.ach[id] = Date.now();
      save();
      return true;
    },
    addHolds(n) {
      const d = load();
      d.holdCount = (d.holdCount || 0) + n;
      save();
      return d.holdCount;
    },
    addXp(n) {
      const d = load();
      d.xp = (d.xp || 0) + Math.round(n);
      save();
      return d.xp;
    }
  };
})();
