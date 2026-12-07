/* إيقاع — صانع الإيقاع */
(function () {
  'use strict';

  const ROWS = [
    { key: 'kick',  label: 'طبلة',      color: 0 },
    { key: 'snare', label: 'صفقة',      color: 1 },
    { key: 'hat',   label: 'صاجات',     color: 2 },
    { key: 'bass',  label: 'باص',       color: 3 },
    { key: 'lead1', label: 'لحن منخفض', color: 4 },
    { key: 'lead2', label: 'لحن عالي',  color: 5 }
  ];
  const STEPS = 16;

  /* أنماط إيقاعية مصرية جاهزة (طبلة = دوم، صفقة = تك، صاجات خفيفة) */
  const PRESETS = {
    maqsum: { name: 'مقسوم',  kick: [0, 8],    snare: [2, 6, 12],    hat: [0, 4, 8, 12] },
    baladi: { name: 'بلدي',   kick: [0, 2, 8], snare: [6, 12],       hat: [0, 4, 8, 12] },
    saidi:  { name: 'صعيدي',  kick: [0, 6, 8], snare: [2, 12],       hat: [0, 4, 8, 12] },
    malfuf: { name: 'مالفوف', kick: [0, 8],    snare: [2, 4, 10, 12], hat: [4, 12] },
    zaffa:  { name: 'زفة',    kick: [0, 4, 8, 12], snare: [2, 6, 10, 14], hat: [0, 2, 4, 6, 8, 10, 12, 14] },
    ayoub:  { name: 'أيوب',   kick: [0, 2, 8, 10], snare: [4, 12], hat: [0, 4, 8, 12] },
    samri:  { name: 'سامري',  kick: [0, 6, 8, 14], snare: [3, 11], hat: [0, 4, 8, 12] }
  };

  const Maker = {
    grid: [],        /* rows x steps booleans */
    steps: 16,       /* ١٦ أو ٣٢ خطوة */
    playing: false,
    timer: null,
    step: 0,
    nextTime: 0,
    cells: [],
    els: {},

    init() {
      this.els = {
        grid: document.getElementById('maker-grid'),
        play: document.getElementById('maker-play'),
        tempo: document.getElementById('maker-tempo'),
        tempoVal: document.getElementById('maker-tempo-val'),
        scale: document.getElementById('maker-scale'),
        clear: document.getElementById('maker-clear'),
        save: document.getElementById('maker-save'),
        playAsGame: document.getElementById('maker-play-as-game'),
        saved: document.getElementById('maker-saved'),
        stepsBtn: document.getElementById('maker-steps'),
        preset: document.getElementById('maker-preset'),
        importBtn: document.getElementById('maker-import'),
        randomBtn: document.getElementById('maker-random'),
        metro: document.getElementById('maker-metro')
      };
      this.emptyGrid();
      this.loadDraft();
      this.buildGrid();
      this.refreshGrid();
      this.bind();
      this.renderSaved();
    },

    saveDraft() {
      try {
        localStorage.setItem('iqaa-maker-draft', JSON.stringify({
          steps: this.steps, grid: this.grid,
          bpm: +this.els.tempo.value, scale: this.els.scale.value
        }));
      } catch (e) {}
    },

    loadDraft() {
      try {
        const raw = localStorage.getItem('iqaa-maker-draft');
        if (!raw) return;
        const dr = JSON.parse(raw);
        if (dr && dr.grid && dr.grid.length === ROWS.length) {
          this.steps = dr.steps === 32 ? 32 : 16;
          this.grid = dr.grid.map(row => {
            const arr = new Array(this.steps).fill(false);
            for (let i = 0; i < Math.min(row.length, this.steps); i++) arr[i] = !!row[i];
            return arr;
          });
          if (dr.bpm) { this.els.tempo.value = dr.bpm; this.els.tempoVal.textContent = IQAA.UI.arNum(dr.bpm); }
          if (dr.scale && this.els.scale.querySelector('option[value="' + dr.scale + '"]')) this.els.scale.value = dr.scale;
          this.els.stepsBtn.textContent = IQAA.UI.arNum(this.steps) + ' خطوة';
        }
      } catch (e) {}
    },

    randomize() {
      this.stop();
      this.emptyGrid();
      const s = this.steps;
      /* طبلة على أول خطوة دايمًا عشان الإيقاع يبقى ليه نبضة */
      this.grid[0][0] = true;
      for (let st = 0; st < s; st++) {
        if (st % 4 === 0 && Math.random() < 0.6) this.grid[0][st] = true;
        if (st % 4 === 2 && Math.random() < 0.5) this.grid[1][st] = true;
        if (st % 2 === 0 && Math.random() < 0.65) this.grid[2][st] = true;
        if (Math.random() < 0.12) this.grid[3][st] = true;
        if (Math.random() < 0.12) this.grid[4][st] = true;
        if (Math.random() < 0.10) this.grid[5][st] = true;
      }
      this.refreshGrid();
      this.saveDraft();
      IQAA.UI.toast('🎲 إيقاع عشوائي جاهز — عدّل عليه أو دوس تاني');
    },

    applyPreset(key) {
      const p = PRESETS[key];
      if (!p) return;
      this.stop();
      this.emptyGrid();
      const rowIdx = { kick: 0, snare: 1, hat: 2 };
      for (const key2 of Object.keys(rowIdx)) {
        const r = rowIdx[key2];
        for (const s of p[key2]) {
          this.grid[r][s] = true;
          if (this.steps === 32) this.grid[r][s + 16] = true;
        }
      }
      this.refreshGrid();
      this.saveDraft();
      IQAA.UI.toast('اتطبّق نمط ' + p.name + ' — عدّل عليه براحتك');
    },

    emptyGrid() {
      this.grid = ROWS.map(() => new Array(this.steps).fill(false));
    },

    setSteps(n) {
      if (this.playing) this.stop();
      this.steps = n;
      /* احتفظ بالموجود */
      this.grid = ROWS.map((row, r) => {
        const old = this.grid[r] || [];
        const arr = new Array(n).fill(false);
        for (let i = 0; i < Math.min(old.length, n); i++) arr[i] = old[i];
        return arr;
      });
      this.buildGrid();
      this.els.stepsBtn.textContent = IQAA.UI.arNum(n) + ' خطوة';
      this.saveDraft();
    },

    buildGrid() {
      const wrap = this.els.grid;
      wrap.innerHTML = '';
      this.cells = [];
      ROWS.forEach((row, r) => {
        const rowEl = document.createElement('div');
        rowEl.className = 'maker-row';
        const label = document.createElement('div');
        label.className = 'maker-row-label';
        label.textContent = row.label;
        rowEl.appendChild(label);
        const rowCells = [];
        for (let s = 0; s < this.steps; s++) {
          const c = document.createElement('button');
          c.className = 'maker-cell r' + r + (s % 4 === 0 ? ' beat-4' : '');
          c.setAttribute('aria-label', row.label + ' ' + (s + 1));
          c.addEventListener('click', () => {
            this.grid[r][s] = !this.grid[r][s];
            c.classList.toggle('on', this.grid[r][s]);
            if (this.grid[r][s]) this.previewRow(r);
            this.saveDraft();
          });
          rowEl.appendChild(c);
          rowCells.push(c);
        }
        wrap.appendChild(rowEl);
        this.cells.push(rowCells);
      });
    },

    bind() {
      this.els.play.addEventListener('click', () => this.togglePlay());
      if (this.els.importBtn) this.els.importBtn.addEventListener('click', () => this.importCode());
      this.els.tempo.addEventListener('input', () => {
        this.els.tempoVal.textContent = IQAA.UI.arNum(+this.els.tempo.value);
        this.saveDraft();
      });
      this.els.scale.addEventListener('change', () => this.saveDraft());
      this.els.clear.addEventListener('click', () => {
        this.stop();
        this.emptyGrid();
        this.refreshGrid();
        this.saveDraft();
      });
      this.els.stepsBtn.addEventListener('click', () => {
        this.setSteps(this.steps === 16 ? 32 : 16);
      });
      if (this.els.randomBtn) this.els.randomBtn.addEventListener('click', () => this.randomize());
      /* مسطرة المسافة = تشغيل/إيقاف المعاينة */
      window.addEventListener('keydown', (e) => {
        if (e.key !== ' ' || e.repeat) return;
        if (!IQAA.UI.screens.maker.classList.contains('active')) return;
        const tag = (document.activeElement && document.activeElement.tagName) || '';
        if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
        e.preventDefault();
        this.togglePlay();
      });
      this.els.preset.addEventListener('change', () => {
        if (this.els.preset.value) this.applyPreset(this.els.preset.value);
        this.els.preset.value = '';
      });
      const gridEl = document.getElementById('maker-grid');
      if (gridEl) gridEl.addEventListener('scroll', () => this.updateScrollState(), { passive: true });
      window.addEventListener('resize', () => this.updateScrollState());
      this.els.save.addEventListener('click', () => this.saveBeat());
      this.els.playAsGame.addEventListener('click', () => {
        if (!this.hasAnyCell()) { IQAA.UI.toast('ركّب إيقاع الأول — دوس على المربعات'); return; }
        const song = this.toSong('إيقاعك الخاص');
        this.stop();
        IQAA.UI.startCustomLevel(song, 'إيقاعك الخاص', this.els.scale.value);
      });
    },

    refreshGrid() {
      for (let r = 0; r < ROWS.length; r++)
        for (let s = 0; s < this.steps; s++)
          this.cells[r][s].classList.toggle('on', this.grid[r][s]);
      this.renderMini();
      this.updateScrollState();
    },

    /* خريطة مصغّرة بتوريك الـ١٦ خطوة كلهم مرة واحدة (قراءة بس) */
    renderMini() {
      const mini = document.getElementById('maker-mini');
      if (!mini) return;
      let out = '';
      for (let r = 0; r < ROWS.length; r++) {
        for (let s = 0; s < this.steps; s++) {
          const on = this.grid[r] && this.grid[r][s];
          out += '<i class="mini-cell' + (on ? ' on r' + r : '') + '"></i>';
        }
      }
      mini.style.setProperty('--steps', this.steps);
      mini.innerHTML = out;
    },

    /* مؤشر «الخطوات ١–٦ من ١٦» + تلاشي على الحد لما فيه خطوات مخفية */
    updateScrollState() {
      const g = document.getElementById('maker-grid');
      const wrap = document.getElementById('maker-grid-wrap');
      const pos = document.getElementById('maker-pos');
      if (!g || !wrap || !pos) return;
      const total = this.steps;
      let first = 1, last = total;
      const row = this.cells && this.cells[0];
      if (row && row.length) {
        const gr = g.getBoundingClientRect();
        first = total; last = 1;
        for (let s = 0; s < row.length; s++) {
          const r = row[s].getBoundingClientRect();
          if (r.right > gr.left + 4) { if (s + 1 < first) first = s + 1; }
          if (r.left < gr.right - 4) { if (s + 1 > last) last = s + 1; }
        }
        if (first > last) { first = 1; last = total; }
      }
      pos.textContent = 'الخطوات ' + IQAA.UI.arNum(first) + '–' + IQAA.UI.arNum(last) + ' من ' + IQAA.UI.arNum(total);
      const atEnd = g.scrollLeft + g.clientWidth >= g.scrollWidth - 2;
      wrap.classList.toggle('at-end', atEnd);
      wrap.classList.toggle('has-more', g.scrollWidth > g.clientWidth + 2 && !atEnd);
    },

    hasAnyCell() {
      return this.grid.some(row => row.some(Boolean));
    },

    tempo() { return +this.els.tempo.value; },
    stepDur() { return (60 / this.tempo()) / 4; },

    previewRow(r) {
      IQAA.Audio.init();
      const t = IQAA.Audio.now() + 0.02;
      this.playCell(r, t);
    },

    playCell(r, t) {
      const eng = IQAA.Audio;
      const scaleKey = this.els.scale.value;
      const scale = IQAA.SCALES[scaleKey].degrees;
      switch (ROWS[r].key) {
        case 'kick': eng.kick(t, 1); break;
        case 'snare': eng.clap(t, 0.9); break;
        case 'hat': eng.hat(t, false, 0.8); break;
        case 'bass': eng.bass(t, IQAA.midiToFreq(41), this.stepDur() * 2.5, 0.9); break;
        case 'lead1': {
          const deg = scale[(r * 2 + this.step) % scale.length];
          eng.lead(t, IQAA.midiToFreq(57 + deg), this.stepDur() * 1.8, 0.8);
          break;
        }
        case 'lead2': {
          const deg = scale[(3 + this.step) % scale.length];
          eng.lead(t, IQAA.midiToFreq(69 + deg), this.stepDur() * 1.4, 0.7);
          break;
        }
      }
    },

    togglePlay() {
      if (this.playing) { this.stop(); return; }
      IQAA.Audio.init();
      this.playing = true;
      this.els.play.textContent = '⏸ وقّف';
      this.step = 0;
      this.nextTime = IQAA.Audio.now() + 0.08;
      this.timer = setInterval(() => this.tick(), 25);
    },

    tick() {
      const ahead = IQAA.Audio.now() + 0.12;
      while (this.nextTime < ahead) {
        const s = this.step;
        const t = this.nextTime;
        for (let r = 0; r < ROWS.length; r++) {
          if (this.grid[r][s]) this.playCellAt(r, s, t);
        }
        /* ميترونوم: طقّة على كل نبضة، أعلى على أول النبضات */
        if (this.els.metro && this.els.metro.checked && s % 4 === 0) {
          IQAA.Audio.hat(t, s === 0 || s % 8 === 0, s % 8 === 0 ? 0.7 : 0.45);
        }
        /* إضاءة العمود */
        const delay = Math.max(0, (t - IQAA.Audio.now()) * 1000);
        setTimeout(() => this.lightColumn(s), delay);
        this.step = (this.step + 1) % this.steps;
        this.nextTime += this.stepDur();
      }
    },

    playCellAt(r, s, t) {
      const eng = IQAA.Audio;
      const scale = IQAA.SCALES[this.els.scale.value].degrees;
      switch (ROWS[r].key) {
        case 'kick': eng.kick(t, 1); break;
        case 'snare': eng.clap(t, 0.9); break;
        case 'hat': eng.hat(t, s % 4 === 2, 0.8); break;
        case 'bass': {
          const deg = scale[s % 8 === 4 ? 3 : 0];
          eng.bass(t, IQAA.midiToFreq(41 + deg), this.stepDur() * 2.5, 0.9);
          break;
        }
        case 'lead1': {
          const deg = scale[(s * 2) % scale.length] + scale[Math.floor(s / 8) * 2 % scale.length];
          eng.lead(t, IQAA.midiToFreq(57 + deg), this.stepDur() * 1.8, 0.8);
          break;
        }
        case 'lead2': {
          const deg = scale[(s + 3) % scale.length] + scale[Math.floor(s / 4) % scale.length];
          eng.lead(t, IQAA.midiToFreq(69 + deg), this.stepDur() * 1.4, 0.7);
          break;
        }
      }
    },

    lightColumn(s) {
      if (!this.playing) return;
      for (let r = 0; r < ROWS.length; r++) {
        for (let i = 0; i < this.steps; i++) {
          this.cells[r][i].classList.toggle('playing', i === s);
        }
      }
    },

    stop() {
      this.playing = false;
      this.els.play.textContent = '▶ شغّل';
      if (this.timer) { clearInterval(this.timer); this.timer = null; }
      for (const row of this.cells) for (const c of row) c.classList.remove('playing');
    },

    /* تحويل الإيقاع لأغنية قابلة للعب */
    toSong(title, savedBeat) {
      const bpm = savedBeat ? savedBeat.bpm : this.tempo();
      const scaleKey = savedBeat ? savedBeat.scale : this.els.scale.value;
      const grid = savedBeat ? savedBeat.grid : this.grid;
      const steps = savedBeat ? (savedBeat.steps || 16) : this.steps;
      const stepDur = (60 / bpm) / 4;
      const scale = IQAA.SCALES[scaleKey].degrees;
      const repeats = steps === 16 ? 12 : 6;
      const events = [];
      const notes = [];
      const rnd = IQAA.mulberry32(4242);

      for (let rep = 0; rep < repeats; rep++) {
        for (let s = 0; s < steps; s++) {
          const t = (rep * steps + s) * stepDur;
          for (let r = 0; r < ROWS.length; r++) {
            if (!grid[r][s]) continue;
            switch (ROWS[r].key) {
              case 'kick':
                events.push({ t, inst: 'kick', vel: 1 });
                events.push({ t, inst: 'bass', freq: IQAA.midiToFreq(41), dur: stepDur * 2.5, vel: 0.9 });
                break;
              case 'snare': events.push({ t, inst: 'clap', vel: 0.9 }); break;
              case 'hat': events.push({ t, inst: 'hat', open: s % 4 === 2, vel: 0.8 }); break;
              case 'bass': {
                const deg = scale[s % 8 === 4 ? 3 : 0];
                events.push({ t, inst: 'bass', freq: IQAA.midiToFreq(41 + deg), dur: stepDur * 2.5, vel: 0.9 });
                break;
              }
              case 'lead1': {
                const deg = scale[(s * 2) % scale.length];
                events.push({ t, inst: 'lead', freq: IQAA.midiToFreq(57 + deg), dur: stepDur * 1.8, vel: 0.8 });
                break;
              }
              case 'lead2': {
                const deg = scale[(s + 3) % scale.length];
                events.push({ t, inst: 'lead', freq: IQAA.midiToFreq(69 + deg), dur: stepDur * 1.4, vel: 0.7 });
                break;
              }
            }
            /* خلايا الصفوف دي بتتحول لنغمات لعب */
            if (r <= 3 && rep >= 2 && rnd() < 0.85) {
              notes.push({ t, lane: r % 4 });
            }
          }
        }
      }
      notes.sort((a, b) => a.t - b.t || a.lane - b.lane);
      /* شيل اللي على نفس الخطوة في نفس المسار */
      const clean = [];
      for (const n of notes) {
        if (clean.length && Math.abs(n.t - clean[clean.length - 1].t) < stepDur * 0.9 && n.lane === clean[clean.length - 1].lane) continue;
        clean.push(n);
      }
      return {
        bpm, title,
        duration: repeats * steps * stepDur,
        events: events.sort((a, b) => a.t - b.t),
        notes: clean
      };
    },

    saveBeat() {
      if (!this.hasAnyCell()) { IQAA.UI.toast('مفيش إيقاع يتحفظ — دوس على المربعات الأول'); return; }
      const n = IQAA.Store.get().beats.length + 1;
      const name = prompt('اسم الإيقاع؟', 'إيقاعي ' + IQAA.UI.arNum(n));
      if (name === null) return;
      const beat = {
        id: 'beat-' + Date.now(),
        name: name.trim() || ('إيقاعي ' + n),
        bpm: this.tempo(),
        scale: this.els.scale.value,
        steps: this.steps,
        grid: this.grid.map(row => row.slice()),
        created: Date.now()
      };
      IQAA.Store.addBeat(beat);
      this.renderSaved();
      IQAA.UI.toast('اتحفظ ✅');
    },

      /* أكواد المشاركة: إيقاع ← نص قصير يتبعت لأي حد */
    encodeBeat(b) {
      const payload = {
        v: 2, n: b.name, b: b.bpm, s: b.scale, st: b.steps || 16,
        g: (b.grid || []).map(row => row.reduce((acc, c) => acc * 2 + (c ? 1 : 0), 0).toString(36))
      };
      const json = JSON.stringify(payload);
      const b64 = btoa(unescape(encodeURIComponent(json)));
      return 'IQ1' + b64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    },

    decodeCode(code) {
      const clean = String(code || '').trim().replace(/\s+/g, '');
      if (!/^IQ1[A-Za-z0-9_-]+$/.test(clean)) return null;
      try {
        let b64 = clean.slice(3).replace(/-/g, '+').replace(/_/g, '/');
        while (b64.length % 4) b64 += '=';
        const payload = JSON.parse(decodeURIComponent(escape(atob(b64))));
        const st = payload.st === 32 ? 32 : 16;
        if (!Array.isArray(payload.g) || payload.g.length !== ROWS.length) return null;
        const grid = payload.g.map(row => {
          if (typeof row !== 'string' || !/^[0-9a-z]+$/.test(row)) throw new Error('bad row');
          const bits = parseInt(row, 36).toString(2).padStart(st, '0');
          if (bits.length !== st) throw new Error('bad width');
          return bits.split('').map(c => c === '1');
        });
        const bpm = Math.max(60, Math.min(180, Math.round(+payload.b || 100)));
        const scale = IQAA.SCALES[payload.s] ? payload.s : 'hijaz';
        const name = String(payload.n || 'إيقاع مستورد').slice(0, 40);
        return { id: 'beat-' + Date.now(), name, bpm, scale, steps: st, grid, created: Date.now() };
      } catch (e) { return null; }
    },

    shareCode(b) {
      const code = this.encodeBeat(b);
      const done = () => IQAA.UI.toast('الكود اتنسخ — ابعته لأي حد يلعب إيقاعك 📋', 3000);
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(code).then(done).catch(() => prompt('انسخ الكود ده:', code));
      } else {
        prompt('انسخ الكود ده:', code);
      }
    },

    /* رابط مباشر: اللي يفتحه يلاقي الإيقاع اتضاف عنده */
    shareLink(b) {
      const url = location.origin + location.pathname + '?b=' + this.encodeBeat(b);
      const done = () => IQAA.UI.toast('الرابط اتنسخ — اللي يفتحه هيلاقي الإيقاع عنده 🔗', 3000);
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(url).then(done).catch(() => prompt('انسخ الرابط ده:', url));
      } else {
        prompt('انسخ الرابط ده:', url);
      }
    },

    importCode() {
      const code = prompt('الصق كود الإيقاع هنا:');
      if (code === null) return;
      const beat = this.decodeCode(code);
      if (!beat) { IQAA.UI.toast('الكود مش مظبوط — اتأكد إنك نسخته كله ❌', 3000); return; }
      IQAA.Store.addBeat(beat);
      this.renderSaved();
      IQAA.UI.toast('إيقاع «' + beat.name + '» اتضاف ✅', 2600);
    },

    renderSaved() {
      const wrap = this.els.saved;
      const beats = IQAA.Store.get().beats;
      wrap.innerHTML = '';
      if (!beats.length) {
        wrap.innerHTML = '<p style="color:var(--muted);font-size:13px;margin:4px 0;">لسه مفيش إيقاعات محفوظة.</p>';
        return;
      }
      for (const b of beats) {
        const el = document.createElement('div');
        el.className = 'saved-beat';
        const info = document.createElement('div');
        info.style.flex = '1';
        info.innerHTML = '<div class="name"></div><div class="meta"></div>';
        info.querySelector('.name').textContent = b.name;
        info.querySelector('.meta').textContent =
          'سرعة ' + IQAA.UI.arNum(b.bpm) + ' · مقام ' + (IQAA.SCALES[b.scale] ? IQAA.SCALES[b.scale].name : b.scale);
        const btnLoad = document.createElement('button');
        btnLoad.className = 'btn btn-ghost';
        btnLoad.textContent = 'فتح';
        btnLoad.addEventListener('click', () => {
          this.stop();
          const bsteps = b.steps || 16;
          this.grid = b.grid.map(row => row.slice());
          this.els.tempo.value = b.bpm;
          this.els.tempoVal.textContent = IQAA.UI.arNum(b.bpm);
          this.els.scale.value = b.scale;
          if (bsteps !== this.steps) { this.setSteps(bsteps); this.grid = b.grid.map(row => row.slice()); }
          this.refreshGrid();
          IQAA.UI.toast('اتفتح — عدّل براحتك');
        });
        const btnPlay = document.createElement('button');
        btnPlay.className = 'btn btn-accent';
        btnPlay.textContent = '🎮 العب';
        btnPlay.addEventListener('click', () => {
          this.stop();
          IQAA.UI.startCustomLevel(this.toSong(b.name, b), b.name, b.scale);
        });
        const btnDel = document.createElement('button');
        btnDel.className = 'btn btn-danger';
        btnDel.textContent = '🗑';
        btnDel.addEventListener('click', () => {
          if (confirm('تمسح «' + b.name + '»؟')) {
            IQAA.Store.deleteBeat(b.id);
            this.renderSaved();
          }
        });
        const btnCode = document.createElement('button');
        btnCode.className = 'btn btn-ghost';
        btnCode.textContent = '📋 كود';
        btnCode.addEventListener('click', () => this.shareCode(b));
        const btnLink = document.createElement('button');
        btnLink.className = 'btn btn-ghost';
        btnLink.textContent = '🔗 رابط';
        btnLink.addEventListener('click', () => this.shareLink(b));
        const btnDup = document.createElement('button');
        btnDup.className = 'btn btn-ghost';
        btnDup.textContent = '⧉ نسخ';
        btnDup.addEventListener('click', () => {
          IQAA.Store.addBeat({
            id: 'beat-' + Date.now(),
            name: b.name + ' نسخة',
            bpm: b.bpm, scale: b.scale, steps: b.steps || 16,
            grid: b.grid.map(row => row.slice()),
            created: Date.now()
          });
          this.renderSaved();
          IQAA.UI.toast('اتعملت نسخة من «' + b.name + '» ⧉');
        });
        el.appendChild(info);
        el.appendChild(btnCode);
        el.appendChild(btnDup);
        el.appendChild(btnLoad);
        el.appendChild(btnPlay);
        el.appendChild(btnDel);
        wrap.appendChild(el);
      }
    }
  };

  IQAA.Maker = Maker;
})();
