/* إيقاع — مشهد اللعب */
(function () {
  'use strict';

  const SKINS = {
    classic: ['#ff3d8a', '#ffc93d', '#3dffa0', '#28e0ff'],
    sunset: ['#ff6b3d', '#ffb03d', '#ff3d5e', '#c93dff'],
    candy: ['#7d5cff', '#ff7ad9', '#5cc8ff', '#ffd95c']
  };
  const BASE_WINDOWS = { perfect: 0.07, good: 0.14, ok: 0.21 };
  /* نافذة أوسع اختيارية من الإعدادات — أسهل على الموبايل */
  let WINDOWS = Object.assign({}, BASE_WINDOWS);
  /* إزاحة إدخال الجهاز بالثانية. موجب = اللاعب بيدوس بدري، سالب = متأخر.
     مصدر واحد للرقم: readOffsetMs() — الإعدادات بتعرض نفس الدالة اللي الحكم بيستخدمها. */
  let INPUT_OFFSET = 0;
  let APPLIED_MS = 0;
  function readOffsetMs() {
    let v = 0;
    try { v = +IQAA.Store.get().settings.offset || 0; } catch (e) {}
    return Math.round(Math.max(-200, Math.min(200, v)));
  }
  function applyWindows() {
    let easy = false;
    try { easy = !!IQAA.Store.get().settings.easyTiming; } catch (e) {}
    WINDOWS = easy ? { perfect: 0.10, good: 0.19, ok: 0.28 } : Object.assign({}, BASE_WINDOWS);
    APPLIED_MS = readOffsetMs();
    INPUT_OFFSET = APPLIED_MS / 1000;
  }
  const JUDGE_TEXT = { perfect: 'مثالية!', good: 'جيدة', ok: 'مقبولة', miss: 'فائتة' };
  const LANE_SHAPES = ['●', '■', '▲', '◆'];
  const SCORES = { perfect: 300, good: 150, ok: 60 };

  const Game = {
    canvas: null, ctx: null,
    running: false, paused: false,
    config: null, player: null, song: null,
    notes: [], noteIdx: 0,
    score: 0, combo: 0, maxCombo: 0,
    counts: null, energy: 100,
    approach: 1.5,
    raf: 0, lastFrame: 0,
    laneFlash: [0, 0, 0, 0],
    particles: [],
    onFinish: null,
    finished: false,
    activeHolds: [null, null, null, null],
    pointerLanes: {},

    els: {},

    init() {
      this.canvas = document.getElementById('game-canvas');
      this.ctx = this.canvas.getContext('2d');
      this.els = {
        score: document.getElementById('hud-score'),
        combo: document.getElementById('hud-combo'),
        comboWrap: document.getElementById('hud-combo-wrap'),
        energy: document.getElementById('hud-energy-fill'),
        judgment: document.getElementById('game-judgment'),
        countdown: document.getElementById('game-countdown'),
        pauseOverlay: document.getElementById('game-pause-overlay')
      };
      this.bindInput();
      window.addEventListener('resize', () => this.resize());
      document.addEventListener('visibilitychange', () => {
        if (document.hidden && this.running && !this.paused && !this.finished) this.pause();
      });
    },

    resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.canvas.width = this.canvas.clientWidth * dpr;
      this.canvas.height = this.canvas.clientHeight * dpr;
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      this.W = this.canvas.clientWidth;
      this.H = this.canvas.clientHeight;
    },

    bindInput() {
      this.canvas.addEventListener('pointerdown', (e) => {
        if (!this.running || this.paused || this.finished) return;
        const rect = this.canvas.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const lane = Math.max(0, Math.min(3, Math.floor(x / (rect.width / 4))));
        this.pointerLanes[e.pointerId] = lane;
        this.laneDown(lane);
      });
      const up = (e) => {
        const lane = this.pointerLanes[e.pointerId];
        if (lane === undefined) return;
        delete this.pointerLanes[e.pointerId];
        this.laneUp(lane);
      };
      this.canvas.addEventListener('pointerup', up);
      this.canvas.addEventListener('pointercancel', up);
      window.addEventListener('keydown', (e) => {
        if (!this.running || this.paused || this.finished || e.repeat) return;
        const lane = this.keyLane(e);
        if (lane !== null) { e.preventDefault(); this.laneDown(lane); }
      });
      window.addEventListener('keyup', (e) => {
        const lane = this.keyLane(e);
        if (lane !== null) this.laneUp(lane);
      });
      document.getElementById('btn-pause').addEventListener('click', () => this.pause());
      const pvol = document.getElementById('pause-volume');
      if (pvol) {
        pvol.addEventListener('input', () => {
          const v = pvol.value / 100;
          IQAA.Audio.setVolume(v);
          IQAA.Store.updateSettings({ volume: v });
        });
      }
      document.getElementById('btn-resume').addEventListener('click', () => this.resume());
      document.getElementById('btn-restart').addEventListener('click', () => {
        this.stopAll();
        this.start(this.config, this.onFinish);
      });
      document.getElementById('btn-quit').addEventListener('click', () => {
        this.stopAll();
        IQAA.UI.show('home');
      });
    },

    keyLane(e) {
      const map = { d: 0, f: 1, j: 2, k: 3, ArrowLeft: 3, ArrowDown: 2, ArrowUp: 1, ArrowRight: 0, '1': 0, '2': 1, '3': 2, '4': 3 };
      const v = map[e.key] !== undefined ? map[e.key] : map[(e.key || '').toLowerCase()];
      return v === undefined ? null : v;
    },

    /* config: { song, title, levelIndex, isEndless, approach, theme } */
    start(config, onFinish) {
      this.config = config;
      this.onFinish = onFinish;
      this.song = config.song;
      this.notes = this.song.notes.map(n => ({ t: n.t, lane: n.lane, len: n.len || 0, judged: false, result: null, holding: false, holdComplete: false, earlyRelease: false }));
      this.noteIdx = 0;
      this.msIdx = 0;
      this.score = 0; this.combo = 0; this.maxCombo = 0;
      this.counts = { perfect: 0, good: 0, ok: 0, miss: 0 };
      this.pStreak = 0;
      this.hitOffsets = [];
      this.laneHits = [0, 0, 0, 0];
      this.laneMiss = [0, 0, 0, 0];
      this.biasSum = 0; this.biasN = 0;
      applyWindows();
      this.energy = 100;
      this.finished = false;
      this.particles = [];
      this.laneFlash = [0, 0, 0, 0];
      this.activeHolds = [null, null, null, null];
      this.pointerLanes = {};
      this.palette = SKINS[(IQAA.Store.get().settings.skin)] || SKINS.classic;
      this.laneShapes = !!IQAA.Store.get().settings.laneShapes;
      this.mirror = !!config.mirror;
      if (this.mirror) this.notes.forEach(n => { n.lane = 3 - n.lane; });
      this.approach = config.approach || Math.max(1.0, 1.7 - (this.song.bpm - 90) / 100);
      const spd = IQAA.Store.get().settings.speed;
      if (spd === 'slow') this.approach *= 1.25;
      else if (spd === 'fast') this.approach *= 0.75;
      this.chunkMarks = this.song.chunkMarks || null;
      this.curBpm = 0;
      this.curWave = 0;
      this.progFill = document.getElementById('hud-progress-fill');
      if (this.progFill) this.progFill.style.width = '0%';
      const bpmEl = document.getElementById('hud-bpm');
      bpmEl.classList.toggle('hidden', !this.chunkMarks);
      this.bestTarget = config.endlessBest || config.targetScore || 0;
      this.bestBeaten = false;
      const bestEl = document.getElementById('hud-best');
      if (bestEl) {
        bestEl.classList.toggle('hidden', !this.bestTarget);
        bestEl.classList.remove('beaten');
        if (this.bestTarget) bestEl.textContent = 'قياسي ' + IQAA.UI.arNum(this.bestTarget);
      }
      IQAA.Audio.init();
      IQAA.Audio.setVolume(IQAA.Store.get().settings.volume);
      this.resize();
      this.updateHUD();
      this.running = true;
      this.paused = false;
      this.els.pauseOverlay.classList.add('hidden');
      const readyEl = document.getElementById('game-ready');
      if (readyEl) {
        readyEl.textContent = this.config.title + ' · ' + IQAA.UI.arNum(this.song.bpm) + ' BPM';
        readyEl.classList.remove('hidden');
      }
      this.runCountdown(() => {
        if (readyEl) readyEl.classList.add('hidden');
        this.player = IQAA.createPlayer(this.song);
        this.player.start(0, () => this.finish(false));
        this.lastFrame = performance.now();
        cancelAnimationFrame(this.raf);
        this.raf = requestAnimationFrame((ts) => this.frame(ts));
      });
    },

    runCountdown(done) {
      const cd = this.els.countdown;
      const steps = ['٣', '٢', '١', 'يلا!'];
      let i = 0;
      cd.classList.remove('hidden');
      const next = () => {
        if (i >= steps.length) {
          cd.classList.add('hidden');
          done();
          return;
        }
        cd.textContent = steps[i];
        cd.classList.remove('zoom');
        void cd.offsetWidth;
        cd.classList.add('zoom');
        IQAA.Audio.sfxTick(i === steps.length - 1);
        i++;
        setTimeout(next, i === steps.length ? 500 : 700);
      };
      next();
    },

    pause() {
      if (!this.running || this.finished) return;
      this.paused = true;
      if (this.player) this.player.pause();
      const pvol2 = document.getElementById('pause-volume');
      if (pvol2) pvol2.value = Math.round((IQAA.Store.get().settings.volume || 0) * 100);
      const statsEl = document.getElementById('pause-stats');
      if (statsEl) {
        const st = Math.max(0, this.songTime());
        const pct = this.song.duration ? Math.min(100, Math.round(st / this.song.duration * 100)) : 0;
        statsEl.textContent = 'النقاط: ' + IQAA.UI.arNum(this.score) + ' · أطول كومبو: ' + IQAA.UI.arNum(this.maxCombo) + ' · واصل لـ ' + IQAA.UI.arNum(pct) + '٪ من الأغنية';
      }
      this.els.pauseOverlay.classList.remove('hidden');
    },

    resume() {
      if (!this.paused) return;
      this.els.pauseOverlay.classList.add('hidden');
      /* عدّاد صغير قبل الرجوع عشان متخسرش وأنت مش مركّز */
      this.runCountdown(() => {
        if (this.player) this.player.resume();
        this.paused = false;
        this.lastFrame = performance.now();
      });
    },

    stopAll() {
      this.running = false;
      this.paused = false;
      cancelAnimationFrame(this.raf);
      if (this.player) { this.player.stop(); this.player = null; }
      this.els.pauseOverlay.classList.add('hidden');
      this.els.countdown.classList.add('hidden');
      const readyEl2 = document.getElementById('game-ready');
      if (readyEl2) readyEl2.classList.add('hidden');
    },

    songTime() {
      const off = (IQAA.Store.get().settings.offset || 0) / 1000;
      return this.player ? this.player.songTime() + off : -99;
    },

    /* سلسلة «ممتاز» ورا بعض: كل ١٠ بيطلع ختم دهبي وصوت أحلى */
    perfectStreakFx(n) {
      IQAA.Audio.sfxPerfectStreak();
      const scr = document.getElementById('screen-game');
      if (!scr) return;
      const t = document.createElement('div');
      t.className = 'perfect-streak';
      t.textContent = '✨ ' + IQAA.UI.arNum(n) + ' ممتاز ورا بعض';
      scr.appendChild(t);
      setTimeout(() => t.remove(), 1100);
    },

    /* كسر كومبو طويل: صوت وومضة حمرا ونص بيقع */
    comboBroken(lost) {
      IQAA.Audio.sfxBreak();
      const scr = document.getElementById('screen-game');
      if (!scr) return;
      const t = document.createElement('div');
      t.className = 'combo-break';
      t.textContent = 'اتكسر الكومبو ' + IQAA.UI.arNum(lost);
      scr.appendChild(t);
      setTimeout(() => t.remove(), 1000);
      if (IQAA.Store.get().settings.flash) {
        scr.classList.remove('break-flash'); void scr.offsetWidth; scr.classList.add('break-flash');
        setTimeout(() => scr.classList.remove('break-flash'), 450);
        if (navigator.vibrate) navigator.vibrate([30, 40, 30]);
      }
    },

    laneDown(lane) {
      if (!this.running || this.paused || this.finished) return;
      /* الإزاحة بتتطبق هنا مرة واحدة بس — مكان الحكم الوحيد */
      const st = this.songTime() + INPUT_OFFSET;
      if (st < -0.5) return;
      this.laneFlash[lane] = 1;
      /* أقرب نغمة في المسار */
      let best = null, bestDt = Infinity;
      for (let i = 0; i < this.notes.length; i++) {
        const n = this.notes[i];
        if (n.judged || n.lane !== lane) continue;
        const dt = Math.abs(n.t - st);
        if (dt < bestDt) { bestDt = dt; best = n; }
        if (n.t - st > WINDOWS.ok) break;
      }
      if (best && bestDt <= WINDOWS.ok) {
        best.judged = true;
        let kind;
        if (bestDt <= WINDOWS.perfect) kind = 'perfect';
        else if (bestDt <= WINDOWS.good) kind = 'good';
        else kind = 'ok';
        best.result = kind;
        if (kind === 'perfect') {
          this.pStreak = (this.pStreak || 0) + 1;
          IQAA.Store.setPerfectStreak(this.pStreak);
          if (this.pStreak % 10 === 0) this.perfectStreakFx(this.pStreak);
        } else this.pStreak = 0;
        /* موجب = ضغط بدري، سالب = متأخر */
        this.biasSum += (best.t - st); this.biasN++;
        if (this.hitOffsets.length < 2000) this.hitOffsets.push(best.t - st);
        this.counts[kind]++;
        this.laneHits[lane]++;
        this.combo++;
        if (this.combo > this.maxCombo) this.maxCombo = this.combo;
        const mult = 1 + Math.min(this.combo, 100) / 100;
        this.score += Math.round(SCORES[kind] * mult);
        this.energy = Math.min(100, this.energy + (kind === 'perfect' ? 3 : kind === 'good' ? 2 : 1));
        this.showJudgment(kind);
        this.spawnParticles(lane, kind);
        IQAA.Audio.sfxHit(kind);
        if (this.combo > 0 && this.combo % 25 === 0) {
          IQAA.Audio.sfxCombo();
          /* احتفال الكومبو: نص كبير بيطير */
          const burst = document.createElement('div');
          burst.className = 'combo-burst' + (this.combo >= 100 ? ' big' : '');
          burst.textContent = IQAA.UI.arNum(this.combo) + ' كومبو!';
          (document.getElementById('screen-game') || document.body).appendChild(burst);
          setTimeout(() => burst.remove(), 1300);
          const el = this.els.judgment;
          el.textContent = '🔥 ' + IQAA.UI.arNum(this.combo) + ' كومبو!';
          el.className = 'judgment j-milestone';
          void el.offsetWidth;
          el.classList.add('show');
        }
        if (IQAA.Store.get().settings.flash && navigator.vibrate) navigator.vibrate(kind === 'perfect' ? 12 : 8);
        this.els.comboWrap.classList.add('bump');
        setTimeout(() => this.els.comboWrap.classList.remove('bump'), 110);
        /* نغمة مطوّلة؟ */
        if (best.len > 0) {
          best.holding = true;
          this.activeHolds[lane] = best;
        }
        this.updateHUD();
      }
    },

    laneUp(lane) {
      const h = this.activeHolds[lane];
      if (!h) return;
      const st = this.songTime();
      if (st < h.t + h.len - 0.12) {
        h.earlyRelease = true;
        h.holding = false;
      }
      this.activeHolds[lane] = null;
    },

    /* نفس الرقم اللي الحكم بيستخدمه — الإعدادات بتقرا من هنا */
    offsetMs() { return readOffsetMs(); },
    appliedOffsetMs() { return APPLIED_MS; },

    showJudgment(kind) {
      const el = this.els.judgment;
      el.textContent = JUDGE_TEXT[kind];
      el.className = 'judgment j-' + kind;
      void el.offsetWidth;
      el.classList.add('show');
    },

    spawnParticles(lane, kind) {
      const laneW = this.W / 4;
      const cx = laneW * lane + laneW / 2;
      const cy = this.H * 0.82;
      const n = kind === 'perfect' ? 14 : kind === 'good' ? 9 : 5;
      for (let i = 0; i < n; i++) {
        const a = Math.random() * Math.PI * 2;
        const sp = 60 + Math.random() * 180;
        this.particles.push({
          x: cx, y: cy,
          vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 60,
          life: 1, color: this.palette[lane],
          size: 2 + Math.random() * 4
        });
      }
      /* حلقة بتتوسّع عند خط الضربة — إحساس إن الضربة وقعت في مكانها */
      this.particles.push({
        x: cx, y: cy, vx: 0, vy: 0, life: 1, ring: true,
        color: this.palette[lane], size: kind === 'perfect' ? 15 : kind === 'good' ? 12 : 9
      });
    },

    frame(ts) {
      if (!this.running) return;
      const dt = Math.min(0.05, (ts - this.lastFrame) / 1000);
      this.lastFrame = ts;

      if (!this.paused && !this.finished) {
        const st = this.songTime();
        /* شريط تقدم الأغنية */
        if (this.progFill && this.song.duration) {
          const pct = Math.max(0, Math.min(100, st / this.song.duration * 100));
          this.progFill.style.width = pct.toFixed(1) + '%';
        }
        /* محطات الماراثون */
        if (this.config.milestones && this.song.duration) {
          const frac = st / this.song.duration;
          const mst = this.config.milestones[this.msIdx || 0];
          if (mst && frac >= mst.f) {
            this.msIdx = (this.msIdx || 0) + 1;
            const el = this.els.judgment;
            el.textContent = mst.t;
            el.className = 'judgment j-milestone';
            void el.offsetWidth;
            el.classList.add('show');
          }
        }
        /* عدّاد السرعة في بلا نهاية */
        if (this.chunkMarks) {
          let b = this.chunkMarks[0].bpm, wave = 1;
          for (let mi = 0; mi < this.chunkMarks.length; mi++) { if (st >= this.chunkMarks[mi].start) { b = this.chunkMarks[mi].bpm; wave = mi + 1; } else break; }
          if (b !== this.curBpm || wave !== this.curWave) {
            const jumped = this.curBpm !== 0 && b !== this.curBpm;
            this.curBpm = b; this.curWave = wave;
            document.getElementById('hud-bpm').textContent = '⚡ ' + IQAA.UI.arNum(b) + ' BPM · الموجة ' + IQAA.UI.arNum(wave) + '/' + IQAA.UI.arNum(this.chunkMarks.length);
            if (jumped) {
              const el = this.els.judgment;
              el.textContent = '⚡ السرعة زادت!';
              el.className = 'judgment j-milestone';
              void el.offsetWidth;
              el.classList.add('show');
            }
          }
        }
        /* فوّت النغمات اللي عدت */
        while (this.noteIdx < this.notes.length) {
          const n = this.notes[this.noteIdx];
          if (n.judged) { this.noteIdx++; continue; }
          if (st + INPUT_OFFSET - n.t > WINDOWS.ok) {
            n.judged = true; n.result = 'miss';
            this.counts.miss++;
            this.laneMiss[n.lane]++;
            if (this.combo >= 10) this.comboBroken(this.combo);
            this.pStreak = 0;
            this.combo = 0;
            this.energy -= this.config.practice ? 0 : (this.config.hardcore ? 100 : 8);
            this.showJudgment('miss');
            IQAA.Audio.sfxHit('miss');
            this.updateHUD();
            this.noteIdx++;
            if (this.energy <= 0 && !this.config.practice) { this.finish(true); return; }
          } else break;
        }
        /* الهولدات النشطة */
        for (let lane = 0; lane < 4; lane++) {
          const h = this.activeHolds[lane];
          if (!h) continue;
          if (st >= h.t + h.len - 0.12) {
            h.holdComplete = true;
            h.holding = false;
            this.activeHolds[lane] = null;
            const bonus = Math.round(h.len * 120);
            this.score += bonus;
            this.spawnParticles(lane, 'perfect');
            IQAA.Audio.sfxHit('perfect');
            const jel = this.els.judgment;
            jel.textContent = '🤝 ثبات +' + IQAA.UI.arNum(bonus);
            jel.className = 'judgment j-perfect';
            void jel.offsetWidth;
            jel.classList.add('show');
            this.updateHUD();
          } else {
            this.laneFlash[lane] = Math.max(this.laneFlash[lane], 0.4);
          }
        }
        for (let i = 0; i < 4; i++) this.laneFlash[i] = Math.max(0, this.laneFlash[i] - dt * 5);
        /* جزيئات */
        for (let i = this.particles.length - 1; i >= 0; i--) {
          const p = this.particles[i];
          if (p.ring) {
            p.life -= dt * 2.8;
          } else {
            p.x += p.vx * dt; p.y += p.vy * dt;
            p.vy += 300 * dt;
            p.life -= dt * 1.8;
          }
          if (p.life <= 0) this.particles.splice(i, 1);
        }
        this.render(st, dt);
      }
      this.raf = requestAnimationFrame((t2) => this.frame(t2));
    },

    noteY(t, st, hitY) {
      return hitY * (1 - (t - st) / this.approach);
    },

    render(st) {
      const ctx = this.ctx, W = this.W, H = this.H;
      const laneW = W / 4;
      const hitY = H * 0.82;
      const level = IQAA.Audio.getLevel();
      const flash = IQAA.Store.get().settings.flash;
      const theme = (this.config && this.config.theme) || ['#0b0620', '#1a0b3a'];

      /* خلفية */
      const g = ctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, theme[1]);
      g.addColorStop(1, theme[0]);
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);

      /* توهج مع الصوت */
      if (flash && level > 0.02) {
        const rg = ctx.createRadialGradient(W / 2, hitY, 10, W / 2, hitY, W * 0.8);
        rg.addColorStop(0, 'rgba(184,41,255,' + (level * 0.35).toFixed(3) + ')');
        rg.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = rg;
        ctx.fillRect(0, 0, W, H);
      }

      /* تحذير أحمر على الأطراف لما الطاقة تبقى على وشك تخلص */
      if (!this.config.practice && this.energy <= 30 && this.energy > 0) {
        const calm = document.body.classList.contains('reduce-motion');
        const pulse = calm ? 0.55 : 0.5 + 0.5 * Math.sin(performance.now() / 180);
        const vg = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.3, W / 2, H / 2, Math.max(W, H) * 0.72);
        vg.addColorStop(0, 'rgba(255,45,75,0)');
        vg.addColorStop(1, 'rgba(255,45,75,' + (0.45 * pulse).toFixed(3) + ')');
        ctx.fillStyle = vg;
        ctx.fillRect(0, 0, W, H);
      }

      /* توهج بيكبر مع الكومبو — الخلفية بتولّع كل ما تكبّر الكومبو */
      const comboBoost = Math.min(1, (this.combo || 0) / 50);
      if (comboBoost > 0.02 && !document.body.classList.contains('reduce-motion')) {
        const cg = ctx.createRadialGradient(W / 2, hitY, 8, W / 2, hitY, W * 0.95);
        cg.addColorStop(0, 'rgba(255,201,61,' + (comboBoost * 0.16).toFixed(3) + ')');
        cg.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = cg;
        ctx.fillRect(0, 0, W, H);
      }

      /* خطوط المسارات */
      for (let i = 0; i < 4; i++) {
        if (this.laneFlash[i] > 0) {
          ctx.fillStyle = this.palette[i] + Math.round(this.laneFlash[i] * 40).toString(16).padStart(2, '0');
          ctx.fillRect(i * laneW, 0, laneW, H);
        }
        ctx.strokeStyle = 'rgba(255,255,255,0.07)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(i * laneW, 0);
        ctx.lineTo(i * laneW, H);
        ctx.stroke();
      }

      /* خط الضربة */
      ctx.fillStyle = 'rgba(255,255,255,0.16)';
      ctx.fillRect(0, hitY - 2, W, 4);
      for (let i = 0; i < 4; i++) {
        ctx.beginPath();
        ctx.arc(laneW * i + laneW / 2, hitY, Math.min(laneW * 0.22, 26), 0, Math.PI * 2);
        ctx.strokeStyle = this.palette[i];
        ctx.lineWidth = 3;
        ctx.globalAlpha = 0.85;
        ctx.stroke();
        if (this.laneShapes) {
          ctx.fillStyle = this.palette[i];
          ctx.font = 'bold ' + Math.round(Math.min(laneW * 0.22, 26)) + 'px Cairo, sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(LANE_SHAPES[i], laneW * i + laneW / 2, hitY);
        }
        ctx.globalAlpha = 1;
      }

      /* النغمات — ارجع لأقدم هولد شغال عشان ميختفيش وهو مضغوط */
      let drawStart = this.noteIdx;
      for (let hi = 0; hi < 4; hi++) {
        const hn = this.activeHolds[hi];
        if (hn) {
          const hidx = this.notes.indexOf(hn);
          if (hidx >= 0 && hidx < drawStart) drawStart = hidx;
        }
      }
      for (let i = drawStart; i < this.notes.length; i++) {
        const n = this.notes[i];
        const until = n.t - st;
        if (until > this.approach) break;
        if (n.result === 'miss') continue;
        const isActiveHold = n.len > 0 && n.judged && !n.holdComplete && !n.earlyRelease;
        if (n.judged && !isActiveHold) continue;

        const x = laneW * n.lane + laneW / 2;
        const r = Math.min(laneW * 0.19, 22);

        if (n.len > 0) {
          /* شعاع الهولد */
          let headY, tailY;
          if (isActiveHold && n.holding) {
            headY = hitY;
          } else {
            headY = this.noteY(n.t, st, hitY);
          }
          tailY = Math.min(H + 30, this.noteY(n.t + n.len, st, hitY));
          ctx.fillStyle = this.palette[n.lane] + '55';
          const bw = r * 0.9;
          const topY = Math.min(headY, tailY);
          const beamH = Math.abs(tailY - headY);
          ctx.fillRect(x - bw / 2, topY, bw, beamH);
          ctx.strokeStyle = this.palette[n.lane];
          ctx.lineWidth = 2;
          ctx.strokeRect(x - bw / 2, topY, bw, beamH);
          /* رأس النغمة */
          ctx.shadowColor = this.palette[n.lane];
          ctx.shadowBlur = 14;
          ctx.beginPath();
          ctx.arc(x, isActiveHold ? hitY : headY, r, 0, Math.PI * 2);
          ctx.fillStyle = this.palette[n.lane];
          ctx.fill();
          ctx.shadowBlur = 0;
          if (this.laneShapes) {
            ctx.fillStyle = 'rgba(255,255,255,0.92)';
            ctx.font = 'bold ' + Math.round(r * 1.1) + 'px Cairo, sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(LANE_SHAPES[n.lane], x, isActiveHold ? hitY : headY);
          } else {
            ctx.beginPath();
            ctx.arc(x, isActiveHold ? hitY : headY, r * 0.55, 0, Math.PI * 2);
            ctx.fillStyle = 'rgba(255,255,255,0.85)';
            ctx.fill();
          }
          /* قوس تقدم الهولد */
          if (isActiveHold && n.holding) {
            const frac = Math.max(0, Math.min(1, (st - n.t) / n.len));
            ctx.beginPath();
            ctx.arc(x, hitY, r + 8, -Math.PI / 2, -Math.PI / 2 + frac * Math.PI * 2);
            ctx.strokeStyle = 'rgba(255,255,255,0.92)';
            ctx.lineWidth = 4;
            ctx.lineCap = 'round';
            ctx.stroke();
          }
        } else {
          const y = this.noteY(n.t, st, hitY);
          if (y < -30) continue;
          ctx.shadowColor = this.palette[n.lane];
          ctx.shadowBlur = 14;
          ctx.beginPath();
          ctx.arc(x, y, r, 0, Math.PI * 2);
          ctx.fillStyle = this.palette[n.lane];
          ctx.fill();
          ctx.shadowBlur = 0;
          if (this.laneShapes) {
            ctx.fillStyle = 'rgba(255,255,255,0.92)';
            ctx.font = 'bold ' + Math.round(r * 1.1) + 'px Cairo, sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(LANE_SHAPES[n.lane], x, y);
          } else {
            ctx.beginPath();
            ctx.arc(x, y, r * 0.55, 0, Math.PI * 2);
            ctx.fillStyle = 'rgba(255,255,255,0.85)';
            ctx.fill();
          }
        }
      }

      /* جزيئات + حلقات الضربة */
      for (const p of this.particles) {
        ctx.globalAlpha = Math.max(0, p.life);
        if (p.ring) {
          const rr = p.size + (1 - p.life) * p.size * 2.4;
          ctx.strokeStyle = p.color;
          ctx.lineWidth = 1 + p.life * 2.5;
          ctx.beginPath();
          ctx.arc(p.x, p.y, rr, 0, Math.PI * 2);
          ctx.stroke();
          continue;
        }
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    },

    updateHUD() {
      this.els.score.textContent = IQAA.UI.arNum(this.score);
      /* دقة حية */
      const accEl = document.getElementById('hud-acc');
      if (accEl) {
        const tot = this.counts.perfect + this.counts.good + this.counts.ok + this.counts.miss;
        if (tot >= 4) {
          const w = this.counts.perfect + this.counts.good * 0.65 + this.counts.ok * 0.3;
          accEl.textContent = '🎯 ' + IQAA.UI.arNum(Math.round(w / tot * 100)) + '٪';
          accEl.classList.remove('hidden');
        }
      }
      this.els.combo.textContent = IQAA.UI.arNum(this.combo);
      this.els.energy.style.width = Math.max(0, this.energy) + '%';
      const hudWrap = document.getElementById('game-hud');
      if (hudWrap) hudWrap.classList.toggle('danger', !this.config.practice && this.energy <= 30 && !this.finished);
      if (this.bestTarget && !this.bestBeaten && this.score > this.bestTarget) {
        this.bestBeaten = true;
        const bestEl = document.getElementById('hud-best');
        if (bestEl) { bestEl.classList.add('beaten'); bestEl.textContent = '🎉 كسرت رقمك!'; }
        IQAA.UI.toast('🎉 كسرت رقمك القياسي!', 2600);
      }
    },

    finish(failed) {
      if (this.finished) return;
      this.finished = true;
      this.stopAll();
      const total = this.counts.perfect + this.counts.good + this.counts.ok + this.counts.miss;
      const weighted = this.counts.perfect + this.counts.good * 0.65 + this.counts.ok * 0.3;
      const acc = total ? Math.round((weighted / total) * 1000) / 10 : 0;
      let grade = 'D';
      if (!failed) {
        if (acc >= 95) grade = 'S';
        else if (acc >= 88) grade = 'A';
        else if (acc >= 78) grade = 'B';
        else if (acc >= 65) grade = 'C';
      }
      let stars = 0;
      if (!failed) {
        if (acc >= 95) stars = 3;
        else if (acc >= 85) stars = 2;
        else stars = 1;
      }
      const result = {
        score: this.score, acc, grade, stars,
        avgBiasMs: this.biasN ? Math.round(this.biasSum / this.biasN * 1000) : 0,
        offsets: this.hitOffsets.slice(),
        maxCombo: this.maxCombo, counts: this.counts,
        failed, title: this.config.title,
        fullCombo: !failed && this.counts.miss === 0 && total > 0,
        wave: this.chunkMarks ? this.curWave : 0,
        lanes: { hits: this.laneHits.slice(), miss: this.laneMiss.slice() },
        holdsCompleted: this.notes.filter(n => n.holdComplete).length
      };
      if (this.onFinish) this.onFinish(result, this.config);
    }
  };

  IQAA.Game = Game;
})();
