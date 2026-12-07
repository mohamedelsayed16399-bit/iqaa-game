/* إيقاع — التخزين المحلي */
(function () {
  'use strict';
  const KEY = 'iqaa.v1';

  const defaults = {
    bests: {},        /* levelId -> {score, acc, grade, stars, combo} */
    unlocked: 1,      /* عدد المستويات المفتوحة */
    settings: { volume: 0.8, musicVol: 1, sfxVol: 1, hardcore: false, laneShapes: false, mirror: false, offset: 0, flash: true, speed: 'normal', practice: false, tutorialSeen: false, theme: 'dark' },
    beats: [],        /* إيقاعات المستخدم */
    endlessBest: 0,
    totalPlays: 0,
    ach: {},          /* الإنجازات المفتوحة */
    holdCount: 0,     /* عدد النغمات المطولة المكتملة */
    xp: 0,            /* نقاط الخبرة */
    notesHit: 0,      /* إجمالي النغمات المضبوطة */
    notesTotal: 0,    /* إجمالي النغمات اللي اتعرضت */
    bestComboEver: 0, /* أطول كومبو على الإطلاق */
    bestPerfectStreak: 0, /* أطول سلسلة «ممتاز» ورا بعض */
    dailyStreak: 0,   /* أيام ورا بعض في تحدي اليوم */
    lastDaily: null,  /* تاريخ آخر تحدي (yyyy-mm-dd) */
    firstPlayedAt: null /* أول مرة لعب */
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
    migrateOffset();
    return data;
  }

  /* migration مرة واحدة: الإزاحة القديمة اتظبطت على سلايدر مكانش بيقراه الحكم،
     فالرقم اللي فيه ضجيج. بنصفّره ونعلم عليه، واللاعب يعاير من جديد على كونترول شغّال. */
  function migrateOffset() {
    const st = data.settings;
    if (st.offsetMigrated) return;
    const had = Math.round(+st.offset || 0);
    st.offset = 0;
    st.offsetMigrated = true;
    if (had !== 0) { try { window.IQAA_CALIB_RESET = had; } catch (e) {} }
    save();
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
    setPerfectStreak(n) {
      const d = load();
      if (n > (d.bestPerfectStreak || 0)) { d.bestPerfectStreak = n; save(); return true; }
      return false;
    },

    setEndlessBest(score) {
      const d = load();
      if (score > d.endlessBest) { d.endlessBest = score; save(); return true; }
      return false;
    },
    setEndlessWave(wave) {
      const d = load();
      if (wave > (d.endlessWave || 0)) { d.endlessWave = wave; save(); return true; }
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
    },
    /* إحصائيات تراكمية بعد كل مستوى */
    addPlayStats(o) {
      const d = load();
      d.notesHit = (d.notesHit || 0) + (o.hits || 0);
      d.notesTotal = (d.notesTotal || 0) + (o.total || 0);
      if ((o.combo || 0) > (d.bestComboEver || 0)) d.bestComboEver = o.combo;
      save();
    },
    /* وقت اللعب الكلي (ثواني) */
    addPlayTime(sec) {
      if (!sec || sec <= 0) return;
      const d = load();
      d.playTimeSec = (d.playTimeSec || 0) + Math.round(sec);
      save();
    },
    /* سجّل مقام اتلعب عليه */
    addScalePlayed(scale) {
      if (!scale) return;
      const d = load();
      d.scalesPlayed = d.scalesPlayed || {};
      if (!d.scalesPlayed[scale]) { d.scalesPlayed[scale] = 1; save(); }
    },
    /* عداد مرات لعب كل مستوى */
    addPlayCount(levelId) {
      const d = load();
      d.playCounts = d.playCounts || {};
      d.playCounts[levelId] = (d.playCounts[levelId] || 0) + 1;
      save();
    },
    /* أعلى ٥ نتايج بلا نهاية */
    addEndlessTop(score, wave) {
      const d = load();
      d.endlessTop = d.endlessTop || [];
      d.endlessTop.push({ score, wave: wave || 0, t: Date.now() });
      d.endlessTop.sort((a, b) => b.score - a.score);
      d.endlessTop = d.endlessTop.slice(0, 5);
      save();
      return d.endlessTop.findIndex(e => e.score === score && e.t) ;
    },
    /* سجل آخر الجيمات (٨ كحد أقصى) */
    addRecent(entry) {
      const d = load();
      d.recent = d.recent || [];
      d.recent.unshift(entry);
      d.recent = d.recent.slice(0, 8);
      save();
    },
    /* عداد جيمات النهاردة (لمهام اليوم) */
    touchPlay() {
      const d = load();
      const t = new Date(Date.now() + 2 * 3600000).toISOString().slice(0, 10);
      if (!d.playsToday || d.playsToday.date !== t) d.playsToday = { date: t, n: 0 };
      d.playsToday.n++;
      save();
      return d.playsToday.n;
    },
    /* حالة مهام اليوم */
    missionState() {
      const d = load();
      const t = new Date(Date.now() + 2 * 3600000).toISOString().slice(0, 10);
      if (!d.missionDay || d.missionDay.date !== t) { d.missionDay = { date: t, done: [] }; save(); }
      return d.missionDay;
    },
    markMission(k) {
      const ms = this.missionState();
      if (ms.done.includes(k)) return false;
      ms.done.push(k);
      const d = load();
      d.missionsTotal = (d.missionsTotal || 0) + 1;
      save();
      return true;
    },

    /* مهام الأسبوع: بتتصفّر كل أسبوع بتوقيت القاهرة */
    weekKey() {
      const now = new Date(Date.now() + 2 * 3600000);
      const y0 = Date.UTC(now.getUTCFullYear(), 0, 1);
      const week = Math.ceil((((now.getTime() - y0) / 86400000) + new Date(y0).getUTCDay() + 1) / 7);
      return now.getUTCFullYear() + '-W' + week;
    },
    weekMissionState() {
      const d = load();
      const w = this.weekKey();
      if (!d.missionWeek || d.missionWeek.week !== w) {
        d.missionWeek = { week: w, done: [], stats: { points: 0, plays: 0, s: 0, fc: 0, daily: 0 } };
        save();
      }
      if (!d.missionWeek.stats) d.missionWeek.stats = { points: 0, plays: 0, s: 0, fc: 0, daily: 0 };
      return d.missionWeek;
    },
    addWeekStats(result, config) {
      if (!result) return;
      const ms = this.weekMissionState();
      ms.stats.plays += 1;
      ms.stats.points += result.score || 0;
      if (!result.failed && result.grade === 'S') ms.stats.s += 1;
      if (result.fullCombo) ms.stats.fc += 1;
      if (!result.failed && config && config.dailyId) ms.stats.daily += 1;
      save();
    },
    markWeekMission(k) {
      const ms = this.weekMissionState();
      if (ms.done.includes(k)) return false;
      ms.done.push(k);
      save();
      return true;
    },
    /* إحصائيات تراكمية لكل مسار */
    addDuel(entry) {
      const d = load();
      d.duels = d.duels || [];
      d.duels.unshift(entry);
      if (d.duels.length > 20) d.duels.length = 20;
      save();
    },

    addLaneStats(lanes) {
      const d = load();
      if (!lanes || !lanes.hits) return;
      d.laneHit = d.laneHit || [0, 0, 0, 0];
      d.laneMiss = d.laneMiss || [0, 0, 0, 0];
      for (let i = 0; i < 4; i++) {
        d.laneHit[i] += lanes.hits[i] || 0;
        d.laneMiss[i] += (lanes.miss && lanes.miss[i]) || 0;
      }
      save();
    },
    /* سلسلة تحدي اليوم: يوم ورا يوم */
    /* نسخة احتياطية: تصدير/استيراد كل التقدم ككود */
    exportData() {
      return btoa(unescape(encodeURIComponent(JSON.stringify(load()))));
    },
    importData(code) {
      const obj = JSON.parse(decodeURIComponent(escape(atob(String(code).trim()))));
      if (!obj || typeof obj !== 'object' || !obj.settings || !obj.bests) throw new Error('كود مش صالح');
      data = Object.assign({}, defaults, obj);
      data.settings = Object.assign({}, defaults.settings, obj.settings || {});
    data.settings.offsetMigrated = true;
      save();
    },
    touchDaily(todayStr) {
      const d = load();
      if (d.lastDaily === todayStr) return { streak: d.dailyStreak || 0, isNew: false };
      const y = new Date(todayStr + 'T00:00:00Z');
      y.setUTCDate(y.getUTCDate() - 1);
      const yStr = y.toISOString().slice(0, 10);
      d.dailyStreak = (d.lastDaily === yStr) ? (d.dailyStreak || 0) + 1 : 1;
      d.lastDaily = todayStr;
      save();
      return { streak: d.dailyStreak, isNew: true };
    }
  };
})();
