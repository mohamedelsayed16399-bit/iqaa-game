/* إيقاع — محرك الصوت وتوليد الموسيقى (Web Audio API) */
(function () {
  'use strict';
  window.IQAA = window.IQAA || {};

  /* ---------- أدوات عشوائية ثابتة البذرة ---------- */
  function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function pick(rnd, arr) { return arr[Math.floor(rnd() * arr.length)]; }

  /* ---------- المقامات (أنصاف أصوات من الأساس) ---------- */
  const SCALES = {
    hijaz:    { name: 'حجاز',   degrees: [0, 1, 4, 5, 7, 8, 10] },
    nahawand: { name: 'نهاوند', degrees: [0, 2, 3, 5, 7, 8, 11] },
    kurd:     { name: 'كرد',    degrees: [0, 1, 3, 5, 7, 8, 10] },
    rast:     { name: 'راست',   degrees: [0, 2, 4, 5, 7, 9, 10] },
    bayati:   { name: 'بياتي',  degrees: [0, 1.5, 3, 5, 7, 8, 10] },
    saba:     { name: 'صبا',    degrees: [0, 1.5, 3, 5, 6, 8, 10] },
    ajam:     { name: 'عجم',    degrees: [0, 2, 4, 5, 7, 9, 11] },
    sikah:    { name: 'سيكا',   degrees: [0, 1.5, 3.5, 5, 7, 8, 10] }
  };

  function midiToFreq(m) { return 440 * Math.pow(2, (m - 69) / 12); }

  /* ---------- تعريف المستويات ---------- */
  const LEVELS = [
    { id: 'lv1', name: 'أول نبضة',      bpm: 92,  scale: 'nahawand', root: 50, seed: 1101, bars: 24, diff: 1, introBars: 1, desc: 'خدها على مهلك',          theme: ['#1a0b3a', '#0b0620'] },
    { id: 'lv2', name: 'خطوة خطوة',     bpm: 102, scale: 'bayati',   root: 52, seed: 2202, bars: 28, diff: 2, desc: 'إيقاع بياتي دافي',       theme: ['#2a0e2e', '#12061c'] },
    { id: 'lv3', name: 'نبض المدينة',   bpm: 112, scale: 'hijaz',    root: 50, seed: 3303, bars: 32, diff: 2, desc: 'حجاز على الطريقة المصرية', theme: ['#0e2438', '#07101f'] },
    { id: 'lv4', name: 'إيقاع البلدي',  bpm: 120, scale: 'hijaz',    root: 55, seed: 4404, bars: 32, diff: 3, desc: 'دقات بلدي متزحزحة',       theme: ['#33130a', '#170803'] },
    { id: 'lv5', name: 'ليالي الصحراء', bpm: 128, scale: 'kurd',     root: 48, seed: 5505, bars: 36, diff: 3, desc: 'غموض وسرعة',              theme: ['#2b1a04', '#120b02'] },
    { id: 'lv6', name: 'موجة النيون',   bpm: 136, scale: 'rast',     root: 53, seed: 6606, bars: 36, diff: 4, desc: 'إلكترو بنكهة عربية',      theme: ['#062a33', '#03141c'] },
    { id: 'lv7', name: 'العاصفة',       bpm: 148, scale: 'kurd',     root: 50, seed: 7707, bars: 40, diff: 4, desc: 'مش هتاخد نفسك',           theme: ['#26062b', '#10031a'] },
    { id: 'lv8', name: 'أسطورة الإيقاع', bpm: 160, scale: 'hijaz',   root: 52, seed: 8808, bars: 44, diff: 5, desc: 'للمحترفين بس',            theme: ['#330616', '#170208'] },
    { id: 'lv9', name: 'طبلة النار',    bpm: 168, scale: 'bayati',  root: 50, seed: 9909, bars: 48, diff: 5, desc: 'بياتي سريع زي البرق',     theme: ['#33240a', '#170f02'] },
    { id: 'lv10', name: 'القمة',        bpm: 176, scale: 'rast',    root: 53, seed: 1010, bars: 52, diff: 5, desc: 'الاختبار الأخير',          theme: ['#1e0a33', '#0d0317'] },
    { id: 'lv11', name: 'زفة الفرح',     bpm: 184, scale: 'bayati',  root: 55, seed: 1111, bars: 54, diff: 5, desc: 'زفة سريعة على آخر نفس',    theme: ['#2e0a2a', '#150312'] },
    { id: 'lv12', name: 'الخلود',        bpm: 192, scale: 'hijaz',   root: 50, seed: 1212, bars: 56, diff: 5, desc: 'ما بعد القمة',              theme: ['#0a1033', '#03051a'] },
    { id: 'lv13', name: 'رقصة السيوف',    bpm: 196, scale: 'nahawand', root: 52, seed: 1313, bars: 58, diff: 5, desc: 'نحواند حاد زي السيف',      theme: ['#2a1a06', '#120c02'] },
    { id: 'lv14', name: 'النبض الأخير',   bpm: 200, scale: 'kurd',     root: 53, seed: 1414, bars: 60, diff: 5, desc: '٢٠٠ نبضة في الدقيقة',      theme: ['#26060f', '#100307'] },
    { id: 'lv15', name: 'برق القاهرة',    bpm: 204, scale: 'rast',     root: 50, seed: 1515, bars: 62, diff: 5, desc: 'راست سريع زي البرق',       theme: ['#0a2e26', '#031512'] },
    { id: 'lv16', name: 'فوق السحاب',     bpm: 208, scale: 'hijaz',    root: 55, seed: 1616, bars: 64, diff: 5, desc: 'أسرع من الكل',             theme: ['#2e1a33', '#150a1c'] },
    { id: 'lv17', name: 'صبا الليل',      bpm: 212, scale: 'saba',     root: 50, seed: 1717, bars: 66, diff: 5, desc: 'صبا حزين وسريع — مقام جديد', theme: ['#1c0a2e', '#0a0416'] },
    { id: 'lv18', name: 'عجم الفرح',      bpm: 216, scale: 'ajam',     root: 55, seed: 1818, bars: 68, diff: 5, desc: 'عجم مبهج على ٢١٦',          theme: ['#2e2206', '#150f02'] },
    { id: 'lv19', name: 'آخر الليل',      bpm: 220, scale: 'saba',     root: 48, seed: 1919, bars: 70, diff: 5, desc: '٢٢٠ نبضة — صبا أغمق وأسرع',     theme: ['#2b0410', '#12020a'] },
    { id: 'lv20', name: 'سيكا وحنين',     bpm: 224, scale: 'sikah',    root: 52, seed: 2020, bars: 72, diff: 5, desc: 'مقام سيكا — جديد تماماً',    theme: ['#0b2033', '#040d17'] },
    { id: 'lv21', name: 'زفة النصر',      bpm: 228, scale: 'rast',     root: 50, seed: 2121, bars: 74, diff: 5, desc: '٢٢٨ نبضة على مقام الراست',  theme: ['#33230a', '#171002'] },
    { id: 'lv22', name: 'برق أخير',       bpm: 232, scale: 'hijaz',    root: 53, seed: 2222, bars: 76, diff: 5, desc: 'حجاز على ٢٣٢ — من غير أي وقفة',  theme: ['#0a2a33', '#03121a'] },
    { id: 'lv23', name: 'الختام',         bpm: 236, scale: 'saba',     root: 48, seed: 2323, bars: 78, diff: 5, desc: '٢٣٦ نبضة — صبا على آخر نفس', theme: ['#330a1e', '#17040d'] },
    { id: 'lv24', name: 'طلعة الفجر',     bpm: 240, scale: 'nahawand', root: 50, seed: 2424, bars: 80, diff: 5, restEvery: 5, boost: 1.4, fillTo: 7, desc: '٢٤٠ نبضة — نهاوند سريع بدفعات فيها نفس', theme: ['#0a2233', '#040d17'] }
  ];

  const DIFF_NAMES = { 1: 'سهل', 2: 'متوسط', 3: 'صعب', 4: 'أصعب', 5: 'أسطوري' };
  /* أكبر عدد نغمات لعب في البار الواحد حسب الصعوبة */
  const NOTES_PER_BAR = { 1: 3, 2: 4, 3: 6, 4: 8, 5: 11 };

  /* ---------- محرك الصوت ---------- */
  const AudioEngine = {
    ctx: null,
    master: null,
    analyser: null,
    noiseBuf: null,
    delay: null,
    volume: 0.8,
    musicVol: 1,
    sfxVol: 1,

    init() {
      if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
      const AC = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AC();
      const ctx = this.ctx;

      /* المستويات المحفوظة تتقرا قبل ما نبني قنوات الصوت، عشان ترجع من أول لحظة */
      try { const st = IQAA.Store.get().settings; this.musicVol = st.musicVol == null ? 1 : st.musicVol; this.sfxVol = st.sfxVol == null ? 1 : st.sfxVol; if (st.volume != null) this.volume = st.volume; } catch (e) { /* نكمل بالافتراضي */ }

      this.master = ctx.createGain();
      this.master.gain.value = this.volume;

      /* قناة الموسيقى وقناة المؤثرات — كل واحدة ليها مستوى لوحدها */
      this.musicGain = ctx.createGain(); this.musicGain.gain.value = this.musicVol;
      this.sfxGain = ctx.createGain(); this.sfxGain.gain.value = this.sfxVol;
      this.musicGain.connect(this.master);
      this.sfxGain.connect(this.master);

      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -18;
      comp.ratio.value = 6;

      this.analyser = ctx.createAnalyser();
      this.analyser.fftSize = 128;

      this.master.connect(comp);
      comp.connect(this.analyser);
      this.analyser.connect(ctx.destination);

      /* ديلاي للّحن */
      this.delay = ctx.createDelay(1);
      this.delay.delayTime.value = 0.28;
      const fb = ctx.createGain(); fb.gain.value = 0.32;
      const wet = ctx.createGain(); wet.gain.value = 0.22;
      this.delay.connect(fb); fb.connect(this.delay);
      this.delay.connect(wet); wet.connect(this.musicGain);

      /* بافر ضوضاء */
      const len = ctx.sampleRate * 0.5;
      this.noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
      const d = this.noiseBuf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    },

    setVolume(v) {
      this.volume = v;
      if (this.master) this.master.gain.setTargetAtTime(v, this.ctx.currentTime, 0.02);
    },

    setMusicVol(v) {
      this.musicVol = v;
      if (this.musicGain) this.musicGain.gain.setTargetAtTime(v, this.ctx.currentTime, 0.02);
    },

    setSfxVol(v) {
      this.sfxVol = v;
      if (this.sfxGain) this.sfxGain.gain.setTargetAtTime(v, this.ctx.currentTime, 0.02);
    },

    now() { return this.ctx ? this.ctx.currentTime : 0; },

    /* --- آلات --- */
    kick(t, vel) {
      const ctx = this.ctx;
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(160, t);
      o.frequency.exponentialRampToValueAtTime(42, t + 0.11);
      g.gain.setValueAtTime((vel || 1) * 0.95, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.26);
      o.connect(g); g.connect(this.musicGain);
      o.start(t); o.stop(t + 0.3);
    },

    snare(t, vel) {
      const ctx = this.ctx;
      const n = ctx.createBufferSource(); n.buffer = this.noiseBuf;
      const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 1900; bp.Q.value = 0.8;
      const g = ctx.createGain();
      g.gain.setValueAtTime((vel || 1) * 0.5, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
      n.connect(bp); bp.connect(g); g.connect(this.musicGain);
      n.start(t); n.stop(t + 0.2);
      const o = ctx.createOscillator(), g2 = ctx.createGain();
      o.type = 'triangle'; o.frequency.value = 185;
      g2.gain.setValueAtTime((vel || 1) * 0.35, t);
      g2.gain.exponentialRampToValueAtTime(0.001, t + 0.09);
      o.connect(g2); g2.connect(this.musicGain);
      o.start(t); o.stop(t + 0.1);
    },

    clap(t, vel) {
      const ctx = this.ctx;
      for (let i = 0; i < 3; i++) {
        const n = ctx.createBufferSource(); n.buffer = this.noiseBuf;
        const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 1400; bp.Q.value = 1.6;
        const g = ctx.createGain();
        const tt = t + i * 0.014;
        g.gain.setValueAtTime((vel || 1) * 0.4, tt);
        g.gain.exponentialRampToValueAtTime(0.001, tt + (i === 2 ? 0.22 : 0.05));
        n.connect(bp); bp.connect(g); g.connect(this.musicGain);
        n.start(tt); n.stop(tt + 0.25);
      }
    },

    hat(t, open, vel) {
      const ctx = this.ctx;
      const n = ctx.createBufferSource(); n.buffer = this.noiseBuf;
      const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 7500;
      const g = ctx.createGain();
      const dur = open ? 0.16 : 0.035;
      g.gain.setValueAtTime((vel || 0.6) * 0.28, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + dur);
      n.connect(hp); hp.connect(g); g.connect(this.musicGain);
      n.start(t); n.stop(t + dur + 0.02);
    },

    bass(t, freq, dur, vel) {
      const ctx = this.ctx;
      const o = ctx.createOscillator(), o2 = ctx.createOscillator(), g = ctx.createGain();
      const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 340;
      o.type = 'sawtooth'; o.frequency.value = freq;
      o2.type = 'sine'; o2.frequency.value = freq / 2;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime((vel || 1) * 0.4, t + 0.015);
      g.gain.setTargetAtTime(0.0001, t + dur * 0.7, 0.05);
      o.connect(lp); o2.connect(lp); lp.connect(g); g.connect(this.musicGain);
      o.start(t); o2.start(t);
      o.stop(t + dur + 0.3); o2.stop(t + dur + 0.3);
    },

    lead(t, freq, dur, vel) {
      const ctx = this.ctx;
      const g = ctx.createGain();
      const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2600; lp.Q.value = 1;
      const o1 = ctx.createOscillator(); o1.type = 'triangle'; o1.frequency.value = freq;
      const o2 = ctx.createOscillator(); o2.type = 'sawtooth'; o2.frequency.value = freq * 1.004;
      const g2 = ctx.createGain(); g2.gain.value = 0.18;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime((vel || 1) * 0.30, t + 0.02);
      g.gain.setTargetAtTime(0.0001, t + dur * 0.75, 0.06);
      o1.connect(lp); o2.connect(g2); g2.connect(lp);
      lp.connect(g); g.connect(this.musicGain); g.connect(this.delay);
      o1.start(t); o2.start(t);
      o1.stop(t + dur + 0.4); o2.stop(t + dur + 0.4);
    },

    /* --- مؤثرات --- */
    sfxHit(kind) {
      if (!this.ctx) return;
      const t = this.now() + 0.001;
      const ctx = this.ctx;
      const o = ctx.createOscillator(), g = ctx.createGain();
      if (kind === 'perfect') {
        o.type = 'sine';
        o.frequency.setValueAtTime(880, t);
        o.frequency.exponentialRampToValueAtTime(1320, t + 0.06);
        g.gain.setValueAtTime(0.25, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
      } else if (kind === 'good') {
        o.type = 'sine'; o.frequency.value = 660;
        g.gain.setValueAtTime(0.18, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.1);
      } else if (kind === 'ok') {
        o.type = 'sine'; o.frequency.value = 440;
        g.gain.setValueAtTime(0.13, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.08);
      } else { /* miss */
        o.type = 'square'; o.frequency.setValueAtTime(140, t);
        o.frequency.exponentialRampToValueAtTime(60, t + 0.12);
        g.gain.setValueAtTime(0.14, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
      }
      o.connect(g); g.connect(this.sfxGain);
      o.start(t); o.stop(t + 0.25);
    },

    sfxPerfectStreak() {
      if (!this.ctx) return;
      const t = this.now() + 0.001;
      [1046, 1318, 1568, 2093].forEach((f, i) => {
        const o = this.ctx.createOscillator(), g = this.ctx.createGain();
        o.type = 'sine'; o.frequency.value = f;
        const s = t + i * 0.045;
        g.gain.setValueAtTime(0.13, s);
        g.gain.exponentialRampToValueAtTime(0.001, s + 0.22);
        o.connect(g); g.connect(this.sfxGain);
        o.start(s); o.stop(s + 0.26);
      });
    },

    sfxBreak() {
      if (!this.ctx) return;
      const t = this.now() + 0.001;
      [392, 330, 262, 196].forEach((f, i) => {
        const o = this.ctx.createOscillator(), g = this.ctx.createGain();
        o.type = 'triangle'; o.frequency.value = f;
        const s = t + i * 0.06;
        g.gain.setValueAtTime(0.16, s);
        g.gain.exponentialRampToValueAtTime(0.001, s + 0.18);
        o.connect(g); g.connect(this.sfxGain);
        o.start(s); o.stop(s + 0.22);
      });
    },

    sfxCombo() {
      if (!this.ctx) return;
      const t0 = this.now() + 0.001;
      [523, 659, 784, 1046].forEach((f, i) => {
        const o = this.ctx.createOscillator(), g = this.ctx.createGain();
        o.type = 'sine'; o.frequency.value = f;
        const t = t0 + i * 0.05;
        g.gain.setValueAtTime(0.16, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
        o.connect(g); g.connect(this.sfxGain);
        o.start(t); o.stop(t + 0.2);
      });
    },

    sfxTick(hi) {
      if (!this.ctx) return;
      const t = this.now() + 0.001;
      const o = this.ctx.createOscillator(), g = this.ctx.createGain();
      o.type = 'square'; o.frequency.value = hi ? 1200 : 800;
      g.gain.setValueAtTime(0.12, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.07);
      o.connect(g); g.connect(this.sfxGain);
      o.start(t); o.stop(t + 0.1);
    },

    getLevel() {
      if (!this.analyser) return 0;
      const arr = new Uint8Array(this.analyser.frequencyBinCount);
      this.analyser.getByteFrequencyData(arr);
      let s = 0;
      for (let i = 0; i < arr.length; i++) s += arr[i];
      return s / (arr.length * 255);
    }
  };

  /* ---------- توليد أغنية مستوى ---------- */
  /* يرجع: { bpm, duration, events:[{t,inst,freq,dur,vel}], notes:[{t,lane}] } */
  function generateSong(def) {
    const rnd = mulberry32(def.seed);
    const scale = SCALES[def.scale].degrees;
    const stepDur = (60 / def.bpm) / 4;      /* مدة الـ 16th */
    const barSteps = 16;
    const totalSteps = def.bars * barSteps;
    const events = [];
    const notes = [];
    const diff = def.diff;

    const introBars = (def.introBars != null) ? def.introBars : 2;
    const outroStart = totalSteps - barSteps;
    const chorusStart = Math.floor(def.bars * 0.45) * barSteps;
    const chorusEnd = Math.floor(def.bars * 0.8) * barSteps;

    /* لحن: ماشي على المقام */
    let melDeg = Math.floor(rnd() * 5);
    const degToMidi = (deg, oct) => {
      const len = scale.length;
      const o = Math.floor(deg / len) + (oct || 0);
      const idx = ((deg % len) + len) % len;
      return def.root + 12 * o + scale[idx];
    };

    /* كثافة النغمات المسموحة في البار */
    const boost = def.boost || 1;
    const maxNotes = (NOTES_PER_BAR[diff] || 4) * boost;
    let lastLane = -1;

    for (let bar = 0; bar < def.bars; bar++) {
      const inIntro = bar < introBars;
      const inOutro = bar >= def.bars - 1;
      const inChorus = bar * barSteps >= chorusStart && bar * barSteps < chorusEnd;
      const energy = inIntro ? 0.45 : inOutro ? 0.5 : inChorus ? 1 : 0.75;
      const density = energy * (0.55 + diff * 0.12);

      let barNotes = 0;
      const noteBudget = Math.max(2, Math.round(maxNotes * energy));
      /* خطوات مرشحة للنغمات — الأقوى أولاً */
      const candidates = [0, 8, 4, 12, 6, 10, 14, 2, 7, 11, 3, 5, 9, 13, 1, 15];

      for (let s = 0; s < barSteps; s++) {
        const step = bar * barSteps + s;
        const t = step * stepDur;
        const strong = s === 0 || s === 8;
        const back = s === 4 || s === 12;

        /* طبلة */
        let kickP = strong ? 0.95 : back ? 0.12 : 0.10 * density;
        if (inIntro && !strong) kickP *= 0.3;
        const isKick = rnd() < kickP;
        if (isKick) {
          events.push({ t, inst: 'kick', vel: strong ? 1 : 0.8 });
          /* باص مع الطبلة */
          const bdeg = pick(rnd, [0, 0, 0, 3, 4]);
          events.push({ t, inst: 'bass', freq: midiToFreq(degToMidi(bdeg, -1)), dur: stepDur * 3, vel: 0.9 });
        }

        /* صفقة/سنير */
        let snareP = back ? (inIntro ? 0.5 : 0.92) : (diff >= 3 ? 0.06 * density : 0);
        if (rnd() < snareP) {
          events.push({ t, inst: diff >= 3 && rnd() < 0.4 ? 'clap' : 'snare', vel: back ? 1 : 0.7 });
        }

        /* صاجات */
        const hatEvery = diff >= 4 ? 1 : 2;
        if (s % hatEvery === 0 && rnd() < 0.9 * energy + 0.1) {
          events.push({ t, inst: 'hat', open: s === 14 && rnd() < 0.5, vel: strong ? 0.9 : 0.55 });
        }

        /* لحن */
        if (!inIntro) {
          let melP = (s % 2 === 0 ? 0.34 : 0.14) * density * boost;
          if (melP > 0.95) melP = 0.95;
          if (inOutro && s > 8) melP = 0;
          if (rnd() < melP) {
            /* مشية على المقام */
            const move = pick(rnd, [-2, -1, -1, 0, 1, 1, 2, 3, -3]);
            melDeg += move;
            if (melDeg < 0) melDeg = 0;
            if (melDeg > 10) melDeg = 10;
            const durSteps = pick(rnd, [1, 2, 2, 4]);
            const midi = degToMidi(melDeg, 1);
            events.push({ t, inst: 'lead', freq: midiToFreq(midi), dur: stepDur * durSteps, vel: 0.9 });
            /* نغمة لعب على الحركات المهمة */
            if (barNotes < noteBudget && Math.abs(move) >= 2 && candidates.indexOf(s) < 10) {
              notes.push({ t, lane: -1, step });
              barNotes++;
            }
          }
        }

        /* نغمات لعب من الطبلة والصفقة */
        if ((isKick && strong) || (back && rnd() < 0.7)) {
          if (barNotes < noteBudget && !inIntro) {
            notes.push({ t, lane: -1, step });
            barNotes++;
          }
        }
      }

      /* تعبئة لكثافة مستهدفة في البار — بمسافة ٨th على الأقل بين النغمات عشان تفضل قابلة للضرب */
      if (def.fillTo && !inIntro && !inOutro) {
        const used = notes.filter(n => Math.floor(n.step / barSteps) === bar).map(n => n.step % barSteps);
        for (const s of candidates) {
          if (barNotes >= def.fillTo) break;
          if (used.some(u => Math.abs(u - s) < 2)) continue;
          const step = bar * barSteps + s;
          notes.push({ t: step * stepDur, lane: -1, step });
          used.push(s);
          barNotes++;
        }
      }

      /* لو البار طلع فاضي زيادة، زوّد نغمات على الضربات القوية */
      if (!inIntro && barNotes < 2) {
        for (const s of [0, 8]) {
          if (barNotes >= 2) break;
          notes.push({ t: (bar * barSteps + s) * stepDur, lane: -1, step: bar * barSteps + s });
          barNotes++;
        }
      }
    }

    /* ترتيب وتعيين المسارات */
    notes.sort((a, b) => a.t - b.t);
    /* شيل المتكرر في نفس اللحظة */
    const clean = [];
    for (const n of notes) {
      if (clean.length && Math.abs(n.t - clean[clean.length - 1].t) < stepDur * 0.9) continue;
      clean.push(n);
    }
    for (const n of clean) {
      let lane;
      let guard = 0;
      do {
        lane = Math.floor(rnd() * 4);
        guard++;
      } while (guard < 8 && lane === lastLane && rnd() < 0.75);
      n.lane = lane;
      lastLane = lane;
      /* كورد (نغمتين مع بعض) في الصعب */
      if (diff >= 3 && n.step % 16 === 0 && rnd() < 0.4) {
        let l2 = (lane + 1 + Math.floor(rnd() * 3)) % 4;
        clean.push({ t: n.t, lane: l2, step: n.step });
      }
    }
    clean.sort((a, b) => a.t - b.t || a.lane - b.lane);

    /* نغمات مطوّلة (هولد) على الضربات القوية في الكورس */
    if (diff >= 2) {
      for (const n of clean) {
        if (n.step % 8 !== 0) continue;
        if (n.t < chorusStart * stepDur || n.t > chorusEnd * stepDur) continue;
        if (rnd() > 0.2) continue;
        const lenSteps = pick(rnd, [4, 6, 8]);
        const len = lenSteps * stepDur;
        /* متتداخلش مع نغمة تانية في نفس المسار */
        const clash = clean.some(m => m !== n && m.lane === n.lane && m.t > n.t - 0.01 && m.t < n.t + len + 0.25);
        if (!clash) n.len = len;
      }
    }

    /* استراحة إجبارية: كل كذا بار بار فاضي — الصعوبة من السرعة مش من الطول */
    let finalNotes = clean;
    if (def.restEvery) {
      const barDur = barSteps * stepDur;
      finalNotes = clean.filter(n => (Math.floor(n.t / barDur) % def.restEvery) !== (def.restEvery - 1));
    }

    return {
      bpm: def.bpm,
      duration: totalSteps * stepDur,
      events: events.sort((a, b) => a.t - b.t),
      notes: finalNotes
    };
  }

  /* ---------- توليد مقطع "بلا نهاية" ---------- */
  function generateEndlessChunk(chunkIdx, bpm) {
    const diff = Math.min(5, 1 + Math.floor(chunkIdx / 3));
    const def = {
      bpm,
      scale: pick(mulberry32(chunkIdx * 77 + 5), ['hijaz', 'nahawand', 'kurd', 'bayati', 'rast']),
      root: pick(mulberry32(chunkIdx * 31 + 9), [48, 50, 52, 53]),
      seed: 9000 + chunkIdx * 137,
      bars: 8,
      diff
    };
    return { song: generateSong(def), diff, scale: def.scale };
  }

  /* ---------- مشغّل الأغنية (مجدولة دقيقة) ---------- */
  function createPlayer(song) {
    const eng = AudioEngine;
    let timer = null;
    let startCtxTime = 0;
    let idx = 0;
    let playing = false;
    let onEnd = null;
    let onBeat = null;
    const stepDur = 60 / song.bpm / 4;

    function scheduleEvent(ev, ctxT) {
      switch (ev.inst) {
        case 'kick': eng.kick(ctxT, ev.vel); break;
        case 'snare': eng.snare(ctxT, ev.vel); break;
        case 'clap': eng.clap(ctxT, ev.vel); break;
        case 'hat': eng.hat(ctxT, ev.open, ev.vel); break;
        case 'bass': eng.bass(ctxT, ev.freq, ev.dur, ev.vel); break;
        case 'lead': eng.lead(ctxT, ev.freq, ev.dur, ev.vel); break;
      }
    }

    function tick() {
      const ahead = eng.now() + 0.14;
      while (idx < song.events.length) {
        const ev = song.events[idx];
        const ctxT = startCtxTime + ev.t;
        if (ctxT > ahead) break;
        if (ctxT >= eng.now() - 0.05) scheduleEvent(ev, ctxT);
        idx++;
      }
      if (onBeat) {
        const st = songTime();
        if (st >= 0) {
          const beat = Math.floor(st / (stepDur * 4));
          onBeat(beat, st);
        }
      }
      if (songTime() > song.duration + 0.5) {
        stop();
        if (onEnd) onEnd();
      }
    }

    function songTime() { return eng.now() - startCtxTime; }

    function start(offsetSec, endCb, beatCb) {
      eng.init();
      onEnd = endCb || null;
      onBeat = beatCb || null;
      idx = 0;
      /* نتخطى الأحداث اللي قبل الأوفست */
      while (idx < song.events.length && song.events[idx].t < (offsetSec || 0) - 0.05) idx++;
      startCtxTime = eng.now() + 0.08 - (offsetSec || 0);
      playing = true;
      timer = setInterval(tick, 25);
      tick();
    }

    function stop() {
      playing = false;
      if (timer) { clearInterval(timer); timer = null; }
    }

    function pause() { if (eng.ctx) eng.ctx.suspend(); }
    function resume() { if (eng.ctx) eng.ctx.resume(); }

    return { start, stop, pause, resume, songTime, isPlaying: () => playing, stepDur };
  }

  IQAA.Audio = AudioEngine;
  IQAA.LEVELS = LEVELS;
  IQAA.DIFF_NAMES = DIFF_NAMES;
  IQAA.SCALES = SCALES;
  IQAA.generateSong = generateSong;
  IQAA.generateEndlessChunk = generateEndlessChunk;
  IQAA.createPlayer = createPlayer;
  IQAA.midiToFreq = midiToFreq;
  IQAA.mulberry32 = mulberry32;
})();
