(() => {
  'use strict';

  const $ = (id) => document.getElementById(id);
  const BANKS = window.DSST_BANKS;

  const LS_HISTORY = 'dsst_history_v2';
  const LS_THEME = 'dsst_theme';
  const LS_PREFS = 'dsst_prefs_v2';
  const PEEK_PENALTY_MS = 1500;
  const PEEK_SHOW_MS = 1200;
  const SLOT_KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0', '-', '='];

  const CONTROL_IDS = [
    'testMode', 'durationSec', 'targetCount', 'keyCount', 'symbolBank', 'directionMode',
    'antiHafalMode', 'shiftEvery', 'keyMode', 'studySec', 'wrongMode', 'wrongLock',
    'useTraining', 'useKeyboard', 'useSound', 'seedInput'
  ];

  const MODE_DESC = {
    shift: 'Pasangan simbol-angka dan posisi tombol diacak ulang setiap N soal supaya otak tidak sempat menghafal.',
    partial: 'Setiap N soal, 3 simbol diganti dengan simbol baru dan 2 pasangan ditukar. Sebagian kunci berubah, sebagian tetap, jadi kamu harus terus memeriksa tabel.',
    button_shuffle: 'Tabel kunci tetap selama sesi, tetapi posisi tombol jawaban pindah tiap soal (anti muscle-memory).',
    per_trial: 'Tabel kunci DAN posisi tombol diacak tiap soal. Murni melatih pemindaian visual.',
    session: 'Standar PsyToolkit: kunci diacak sekali di awal sesi lalu tetap konsisten.'
  };

  const TEST_MODE_DESC = {
    time: 'Jawab sebanyak mungkin dalam waktu yang ditentukan. Skor = jumlah jawaban benar.',
    count: 'Selesaikan target jawaban benar secepat mungkin. Skor = total waktu (penalti intip ditambahkan).'
  };

  const KEY_MODE_DESC = {
    visible: 'Tabel kunci selalu tampil di atas, seperti DSST klasik.',
    memory: 'Tabel kunci disembunyikan setelah waktu menghafal. Kalau lupa, tekan Intip (penalti 1,5 detik). Jam berhenti selama waktu menghafal.'
  };

  const BANK_LABEL = {
    geometric: 'Geometris', unicode: 'Yunani/Teknis', colored: 'Berwarna',
    dots: 'Titik', emoji: 'Emoji', mixed: 'Campuran'
  };

  const PRESETS = {
    santai: { testMode: 'time', durationSec: '90', keyCount: '5', symbolBank: 'colored', directionMode: 'digit_to_symbol', antiHafalMode: 'session', keyMode: 'visible', wrongMode: 'retry', wrongLock: '0', seedInput: '' },
    standar: { testMode: 'time', durationSec: '120', keyCount: '9', symbolBank: 'geometric', directionMode: 'digit_to_symbol', antiHafalMode: 'shift', shiftEvery: '10', keyMode: 'visible', wrongMode: 'next', wrongLock: '0', seedInput: '' },
    hardcore: { testMode: 'time', durationSec: '120', keyCount: '12', symbolBank: 'mixed', directionMode: 'mixed', antiHafalMode: 'partial', shiftEvery: '5', keyMode: 'visible', wrongMode: 'next', wrongLock: '600', seedInput: '' },
    memori: { testMode: 'time', durationSec: '120', keyCount: '7', symbolBank: 'dots', directionMode: 'digit_to_symbol', antiHafalMode: 'shift', shiftEvery: '15', keyMode: 'memory', studySec: '5', wrongMode: 'next', wrongLock: '300', seedInput: '' },
    sprint: { testMode: 'count', targetCount: '30', keyCount: '9', symbolBank: 'emoji', directionMode: 'mixed', antiHafalMode: 'button_shuffle', keyMode: 'visible', wrongMode: 'retry', wrongLock: '300', seedInput: '' }
  };

  // ---------- RNG (bisa di-seed) ----------
  let rng = Math.random;
  function hashStr(s) {
    let h = 2166136261;
    for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }
  function mulberry32(a) {
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function shuffle(arr) {
    const c = [...arr];
    for (let i = c.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [c[i], c[j]] = [c[j], c[i]];
    }
    return c;
  }

  // ---------- Elemen DOM ----------
  const setupView = $('setupView'), testView = $('testView'), resultsView = $('resultsView');
  const keyWrap = $('keyWrap'), keyTable = $('keyTable'), answerGrid = $('answerGrid');
  const promptBox = $('promptBox'), promptHint = $('promptHint'), shiftBanner = $('shiftBanner');
  const timerDisplay = $('timerDisplay');

  let S = { active: false, timers: [] };

  // ---------- Util kontrol ----------
  const getVal = (id) => {
    const el = $(id);
    return el.type === 'checkbox' ? el.checked : el.value;
  };
  const setVal = (id, v) => {
    const el = $(id);
    if (!el) return;
    if (el.type === 'checkbox') el.checked = !!v; else el.value = v;
  };

  function readConfig() {
    return {
      testMode: getVal('testMode'),
      durationSec: parseInt(getVal('durationSec'), 10),
      targetCount: parseInt(getVal('targetCount'), 10),
      keyCount: parseInt(getVal('keyCount'), 10),
      symbolBank: getVal('symbolBank'),
      directionMode: getVal('directionMode'),
      antiHafalMode: getVal('antiHafalMode'),
      shiftEvery: parseInt(getVal('shiftEvery'), 10),
      keyMode: getVal('keyMode'),
      studySec: parseInt(getVal('studySec'), 10),
      wrongMode: getVal('wrongMode'),
      wrongLock: parseInt(getVal('wrongLock'), 10),
      useTraining: getVal('useTraining'),
      useKeyboard: getVal('useKeyboard'),
      useSound: getVal('useSound'),
      seed: getVal('seedInput').trim()
    };
  }

  function savePrefs() {
    try {
      const o = {};
      CONTROL_IDS.forEach((id) => { o[id] = getVal(id); });
      localStorage.setItem(LS_PREFS, JSON.stringify(o));
    } catch (e) { /* abaikan */ }
  }

  function loadPrefs() {
    try {
      const raw = localStorage.getItem(LS_PREFS);
      if (!raw) return;
      const o = JSON.parse(raw);
      CONTROL_IDS.forEach((id) => { if (id in o) setVal(id, o[id]); });
    } catch (e) { /* abaikan */ }
  }

  function updateSetupUI() {
    const tm = getVal('testMode');
    $('rowDuration').classList.toggle('hidden', tm !== 'time');
    $('rowTarget').classList.toggle('hidden', tm !== 'count');
    $('testModeDesc').textContent = TEST_MODE_DESC[tm];

    const anti = getVal('antiHafalMode');
    $('rowShift').classList.toggle('hidden', !(anti === 'shift' || anti === 'partial'));
    $('modeDesc').textContent = MODE_DESC[anti];

    const km = getVal('keyMode');
    $('rowStudy').classList.toggle('hidden', km !== 'memory');
    $('keyModeDesc').textContent = KEY_MODE_DESC[km];

    // Mode memori tidak cocok dengan pengacakan tiap soal / sesi tunggal
    if (km === 'memory' && anti === 'per_trial') {
      setVal('antiHafalMode', 'shift');
      updateSetupUI();
      return;
    }

    // Peringatan jumlah simbol: bank harus cukup besar
    const n = parseInt(getVal('keyCount'), 10);
    const bank = BANKS[getVal('symbolBank')];
    if (bank.length < n + 3) setVal('keyCount', '9');
  }

  // ---------- Tema ----------
  function applyTheme(t) {
    document.documentElement.setAttribute('data-theme', t);
    const meta = document.querySelector('meta[name="theme-color"]');
    const colors = { dark: '#0f1115', light: '#eef1f6', contrast: '#000000' };
    if (meta) meta.setAttribute('content', colors[t] || colors.dark);
  }

  // ---------- Suara ----------
  let audioCtx = null;
  function beep(freq, dur, type, vol) {
    if (!S.cfg || !S.cfg.useSound) return;
    try {
      audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
      const o = audioCtx.createOscillator();
      const g = audioCtx.createGain();
      o.type = type || 'sine';
      o.frequency.value = freq;
      g.gain.value = vol || 0.05;
      o.connect(g); g.connect(audioCtx.destination);
      o.start();
      g.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + dur / 1000);
      o.stop(audioCtx.currentTime + dur / 1000 + 0.02);
    } catch (e) { /* abaikan */ }
  }

  // ---------- Timer helper ----------
  function later(fn, ms) {
    const id = setTimeout(fn, ms);
    S.timers.push(id);
    return id;
  }
  function clearAllTimers() {
    (S.timers || []).forEach((id) => { clearTimeout(id); clearInterval(id); });
    S.timers = [];
  }

  // ---------- Kunci & tombol ----------
  const digits = () => Array.from({ length: S.cfg.keyCount }, (_, i) => i + 1);

  function pickSymbols(n, exclude) {
    const skip = new Set((exclude || []).map((s) => s.id));
    return shuffle(BANKS[S.cfg.symbolBank].filter((s) => !skip.has(s.id))).slice(0, n);
  }

  function toMap(arr) {
    const m = {};
    arr.forEach((s, i) => { m[i + 1] = s; });
    return m;
  }

  function buildKeyMapping(kind) {
    const n = S.cfg.keyCount;
    if (kind === 'fresh' || !S.keyMap) {
      S.keyMap = toMap(pickSymbols(n));
      S.botOrder = shuffle(digits());
    } else if (kind === 'shuffle') {
      S.keyMap = toMap(shuffle(digits().map((d) => S.keyMap[d])));
      S.botOrder = shuffle(digits());
    } else if (kind === 'partial') {
      const current = digits().map((d) => S.keyMap[d]);
      const k = Math.min(3, Math.floor(n / 2));
      const targets = shuffle(digits()).slice(0, k);
      const fresh = pickSymbols(k, current);
      targets.forEach((d, i) => { if (fresh[i]) S.keyMap[d] = fresh[i]; });
      const [a, b] = shuffle(digits()).slice(0, 2);
      [S.keyMap[a], S.keyMap[b]] = [S.keyMap[b], S.keyMap[a]];
      S.botOrder = shuffle(digits());
    }
  }

  function renderKeyTable(dir) {
    keyTable.innerHTML = '';
    keyTable.style.setProperty('--n', S.cfg.keyCount);
    digits().forEach((d) => {
      const sym = S.keyMap[d];
      const cell = document.createElement('div');
      cell.className = 'key-cell';
      const top = document.createElement('div');
      top.className = 'key-top';
      const bot = document.createElement('div');
      bot.className = 'key-bot';
      if (dir === 'symbol_to_digit') {
        top.innerHTML = sym.render();
        bot.textContent = d;
      } else {
        top.textContent = d;
        bot.innerHTML = sym.render();
      }
      cell.appendChild(top);
      cell.appendChild(bot);
      keyTable.appendChild(cell);
    });
  }

  function renderAnswerButtons(dir) {
    answerGrid.innerHTML = '';
    answerGrid.style.setProperty('--n', S.cfg.keyCount);
    S.botOrder.forEach((digitVal, idx) => {
      const btn = document.createElement('button');
      btn.className = 'ans-btn';
      btn.type = 'button';
      btn.innerHTML = dir === 'symbol_to_digit'
        ? `<span class="digit-ans">${digitVal}</span>`
        : S.keyMap[digitVal].render();
      if (S.cfg.useKeyboard) {
        const hint = document.createElement('span');
        hint.className = 'slot-hint';
        hint.textContent = SLOT_KEYS[idx];
        btn.appendChild(hint);
      }
      btn.addEventListener('click', () => handleAnswer(digitVal));
      answerGrid.appendChild(btn);
    });
  }

  function showBanner(text, ms) {
    shiftBanner.textContent = text;
    shiftBanner.classList.add('show');
    clearTimeout(S.bannerTimeout);
    if (ms) {
      S.bannerTimeout = setTimeout(() => shiftBanner.classList.remove('show'), ms);
      S.timers.push(S.bannerTimeout);
    }
  }

  function setMasked(masked) {
    keyWrap.classList.toggle('masked', masked);
  }

  // ---------- Fase menghafal (mode memori) ----------
  function beginStudy() {
    if (S.cfg.keyMode !== 'memory' || S.phase !== 'REAL') return;
    S.studying = true;
    S.locked = true;
    S.pauseStart = performance.now();
    const until = S.pauseStart + S.cfg.studySec * 1000;
    setMasked(false);
    answerGrid.classList.add('locked');
    const iv = setInterval(() => {
      const left = until - performance.now();
      if (left <= 0) {
        clearInterval(iv);
        endStudy();
      } else {
        showBanner(`🧠 Hafalkan kunci! ${(left / 1000).toFixed(1)}s (jam berhenti)`);
      }
    }, 100);
    S.timers.push(iv);
    S.studyInterval = iv;
  }

  function endStudy() {
    if (!S.studying) return;
    const paused = performance.now() - S.pauseStart;
    S.startTime += paused;
    if (S.endTime) S.endTime += paused;
    S.studying = false;
    S.locked = false;
    answerGrid.classList.remove('locked');
    shiftBanner.classList.remove('show');
    setMasked(true);
    S.trialStartTime = performance.now();
  }

  function peekKey() {
    if (!S.active || S.phase !== 'REAL' || S.cfg.keyMode !== 'memory') return;
    if (S.studying || S.peeking) return;
    S.peeking = true;
    S.peeks++;
    S.penaltyMs += PEEK_PENALTY_MS;
    if (S.cfg.testMode === 'time') S.endTime -= PEEK_PENALTY_MS;
    setMasked(false);
    later(() => { setMasked(true); S.peeking = false; }, PEEK_SHOW_MS);
  }

  // ---------- Alur soal ----------
  function nextTrial() {
    if (!S.active) return;
    let reshuffled = false;

    if (S.phase === 'REAL' && S.advanced > 0) {
      const a = S.cfg.antiHafalMode;
      if (a === 'shift' && S.advanced % S.cfg.shiftEvery === 0) {
        buildKeyMapping('shuffle'); reshuffled = true;
        if (S.cfg.keyMode !== 'memory') showBanner('Kunci simbol & posisi tombol baru saja diacak ulang!', 1400);
      } else if (a === 'partial' && S.advanced % S.cfg.shiftEvery === 0) {
        buildKeyMapping('partial'); reshuffled = true;
        if (S.cfg.keyMode !== 'memory') showBanner('3 simbol diganti & beberapa pasangan ditukar!', 1600);
      } else if (a === 'per_trial') {
        buildKeyMapping('shuffle');
      } else if (a === 'button_shuffle') {
        S.botOrder = shuffle(digits());
      }
    }

    let dir = S.cfg.directionMode;
    if (dir === 'mixed') dir = rng() < 0.5 ? 'digit_to_symbol' : 'symbol_to_digit';
    S.currentDirection = dir;

    let nd;
    do { nd = Math.floor(rng() * S.cfg.keyCount) + 1; } while (nd === S.lastDigit);
    S.lastDigit = nd;
    S.targetDigit = nd;

    renderKeyTable(dir);
    renderAnswerButtons(dir);

    if (dir === 'symbol_to_digit') {
      promptHint.textContent = 'Cari angka untuk simbol ini';
      promptBox.innerHTML = S.keyMap[nd].render();
    } else {
      promptHint.textContent = 'Cari simbol untuk angka ini';
      promptBox.textContent = nd;
    }

    S.trialStartTime = performance.now();
    if (reshuffled && S.cfg.keyMode === 'memory') beginStudy();
  }

  function handleAnswer(chosenDigit) {
    if (!S.active || S.locked) return;

    const now = performance.now();
    const rt = Math.round(now - S.trialStartTime);
    const ok = chosenDigit === S.targetDigit;

    promptBox.classList.remove('flash-good', 'flash-bad');
    void promptBox.offsetWidth;
    promptBox.classList.add(ok ? 'flash-good' : 'flash-bad');
    if (ok) beep(880, 70, 'sine', 0.05);
    else {
      beep(170, 150, 'sawtooth', 0.05);
      if (navigator.vibrate) navigator.vibrate(40);
    }

    if (S.phase === 'TRAINING') {
      if (ok) {
        S.trainingRemaining--;
        if (S.trainingRemaining <= 0) { startRealPhase(); return; }
        $('phaseLabel').textContent = `LATIHAN (${S.trainingRemaining})`;
        nextTrial();
      }
      // salah di latihan: ulang soal yang sama
      return;
    }

    // Fase inti: catat
    if (ok) {
      S.correctCount++;
      S.streak++;
      S.maxStreak = Math.max(S.maxStreak, S.streak);
    } else {
      S.errorCount++;
      S.streak = 0;
    }

    S.records.push({
      trial: S.records.length + 1,
      digit: S.targetDigit,
      symbolId: S.keyMap[S.targetDigit].id,
      direction: S.currentDirection,
      rt,
      correct: ok ? 1 : 0,
      tMs: Math.round(now - S.startTime)
    });

    $('scoreDisplay').textContent = S.correctCount;
    $('errorDisplay').textContent = S.errorCount;
    $('streakDisplay').textContent = S.streak;

    if (S.cfg.testMode === 'count') {
      $('phaseLabel').textContent = `TES INTI ${S.correctCount}/${S.cfg.targetCount}`;
      if (S.correctCount >= S.cfg.targetCount) { finishTest(false); return; }
    }

    // Penalti kunci jika salah
    if (!ok && S.cfg.wrongLock > 0) {
      S.locked = true;
      answerGrid.classList.add('locked');
      later(() => {
        if (!S.studying) { S.locked = false; answerGrid.classList.remove('locked'); }
      }, S.cfg.wrongLock);
    }

    if (!ok && S.cfg.wrongMode === 'retry') return; // soal sama, ulangi
    S.advanced++;
    nextTrial();
  }

  function tick() {
    if (!S.active || S.phase !== 'REAL') return;
    const now = S.studying ? S.pauseStart : performance.now();
    if (S.cfg.testMode === 'time') {
      const rem = S.endTime - now;
      if (rem <= 0) { timerDisplay.textContent = '0.0s'; finishTest(false); return; }
      timerDisplay.textContent = (rem / 1000).toFixed(1) + 's';
    } else {
      const el = now - S.startTime + S.penaltyMs;
      timerDisplay.textContent = (el / 1000).toFixed(1) + 's';
    }
  }

  function startRealPhase() {
    S.phase = 'REAL';
    $('phasePill').classList.remove('training');
    $('phaseLabel').textContent = S.cfg.testMode === 'count' ? `TES INTI 0/${S.cfg.targetCount}` : 'TES INTI';
    S.keyMap = null;
    buildKeyMapping('fresh');
    S.startTime = performance.now();
    S.endTime = S.cfg.testMode === 'time' ? S.startTime + S.cfg.durationSec * 1000 : 0;
    S.advanced = 0;
    S.lastDigit = null;

    const iv = setInterval(tick, 100);
    S.timers.push(iv);

    if (S.cfg.keyMode === 'memory') {
      setMasked(true);
      $('peekRow').classList.remove('hidden');
    }
    nextTrial();
    if (S.cfg.keyMode === 'memory') beginStudy();
  }

  function startTest() {
    clearAllTimers();
    const cfg = readConfig();
    savePrefs();

    rng = cfg.seed ? mulberry32(hashStr(cfg.seed)) : Math.random;

    S = {
      active: true,
      timers: [],
      cfg,
      phase: cfg.useTraining ? 'TRAINING' : 'REAL',
      trainingRemaining: 3,
      correctCount: 0,
      errorCount: 0,
      streak: 0,
      maxStreak: 0,
      peeks: 0,
      penaltyMs: 0,
      advanced: 0,
      lastDigit: null,
      records: [],
      locked: false,
      studying: false,
      peeking: false,
      keyMap: null
    };

    $('scoreDisplay').textContent = '0';
    $('errorDisplay').textContent = '0';
    $('streakDisplay').textContent = '0';
    $('timerLabel').textContent = cfg.testMode === 'time' ? 'Sisa Waktu:' : 'Waktu:';
    timerDisplay.textContent = (cfg.testMode === 'time' ? cfg.durationSec : 0).toFixed(1) + 's';
    $('peekRow').classList.add('hidden');
    shiftBanner.classList.remove('show');
    answerGrid.classList.remove('locked');
    setMasked(false);

    setupView.classList.add('hidden');
    resultsView.classList.add('hidden');
    testView.classList.remove('hidden');

    if (S.phase === 'TRAINING') {
      $('phasePill').classList.add('training');
      $('phaseLabel').textContent = `LATIHAN (${S.trainingRemaining})`;
      buildKeyMapping('fresh');
      nextTrial();
    } else {
      startRealPhase();
    }
  }

  function finishTest(aborted) {
    if (!S.active) return;
    const now = S.studying ? S.pauseStart : performance.now();
    S.active = false;
    clearAllTimers();
    S.aborted = !!aborted;

    if (S.phase !== 'REAL' || !S.startTime) {
      S.elapsedMs = 0;
    } else if (S.cfg.testMode === 'time' && !aborted) {
      S.elapsedMs = S.cfg.durationSec * 1000;
    } else {
      S.elapsedMs = Math.max(0, now - S.startTime + (S.cfg.testMode === 'count' ? S.penaltyMs : 0));
    }

    testView.classList.add('hidden');
    if (S.records.length === 0) {
      resultsView.classList.add('hidden');
      setupView.classList.remove('hidden');
      renderHistory($('historySetup'), 8);
      return;
    }
    resultsView.classList.remove('hidden');
    renderResults();
  }

  // ---------- Riwayat ----------
  function loadHistory() {
    try { return JSON.parse(localStorage.getItem(LS_HISTORY)) || []; } catch (e) { return []; }
  }
  function saveHistory(list) {
    try { localStorage.setItem(LS_HISTORY, JSON.stringify(list.slice(-60))); } catch (e) { /* abaikan */ }
  }

  function describeConfig(c) {
    const fmt = c.testMode === 'time' ? `${c.durationSec}s` : `${c.targetCount} soal`;
    const extra = c.keyMode === 'memory' ? ' · memori' : '';
    return `${fmt} · ${c.keyCount} simbol · ${BANK_LABEL[c.symbolBank]}${extra}`;
  }

  function renderHistory(container, limit) {
    const list = loadHistory().slice(-limit).reverse();
    if (!list.length) {
      container.innerHTML = '<p class="empty-note">Belum ada riwayat. Selesaikan satu tes dulu.</p>';
      return;
    }
    container.innerHTML = list.map((h) => {
      const d = new Date(h.ts);
      const date = d.toLocaleDateString('id-ID', { day: '2-digit', month: 'short' }) + ' ' +
        d.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
      const main = h.testMode === 'time'
        ? `<strong>${h.correct}</strong> benar`
        : `<strong>${(h.elapsed / 1000).toFixed(1)}s</strong> total`;
      return `<div class="history-item">
        <span class="muted">${date}</span>
        <span>${h.label}${h.seed ? ' · seed ' + escapeHtml(h.seed) : ''}</span>
        <span>${main}</span>
        <span>${h.acc}% akurat</span>
        <span class="muted">${(h.meanMs / 1000).toFixed(2)}s/soal</span>
      </div>`;
    }).join('');
  }

  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  // ---------- Hasil ----------
  function sparkline(vals) {
    if (vals.length < 2) return '<p class="empty-note">Data terlalu sedikit untuk grafik.</p>';
    const w = 600, h = 80;
    const max = Math.max(...vals), min = Math.min(...vals);
    const pts = vals.map((v, i) => {
      const x = (i / (vals.length - 1)) * w;
      const y = h - 4 - ((v - min) / (max - min || 1)) * (h - 8);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    }).join(' ');
    return `<svg viewBox="0 0 ${w} ${h}" preserveAspectRatio="none"><polyline points="${pts}" fill="none" stroke="var(--accent)" stroke-width="2" vector-effect="non-scaling-stroke" stroke-linejoin="round"/></svg>`;
  }

  function gradeFor(cpm) {
    if (cpm < 15) return 'Pemanasan';
    if (cpm < 25) return 'Stabil';
    if (cpm < 35) return 'Cepat';
    if (cpm < 45) return 'Sangat cepat';
    return 'Elit';
  }

  function renderResults() {
    const c = S.cfg;
    const recs = S.records;
    const total = recs.length;
    const correctRecs = recs.filter((r) => r.correct === 1);
    const correct = correctRecs.length;
    const errors = total - correct;
    const acc = total ? ((correct / total) * 100).toFixed(1) : '0.0';
    const rts = correctRecs.map((r) => r.rt);
    const meanMs = rts.length ? Math.round(rts.reduce((a, b) => a + b, 0) / rts.length) : 0;
    const minMs = rts.length ? Math.min(...rts) : 0;
    const maxMs = rts.length ? Math.max(...rts) : 0;
    const net = correct - errors;
    const minutes = S.elapsedMs / 60000;
    const cpm = minutes > 0 ? correct / minutes : 0;

    $('resCorrect').textContent = correct;
    $('resTotalAttempts').textContent = `dari ${total} percobaan`;
    $('resAccuracy').textContent = `${acc}%`;
    $('resErrors').textContent = `${errors} kesalahan`;
    $('resMeanRt').textContent = `${(meanMs / 1000).toFixed(2)}s`;
    $('resMeanMs').textContent = `${meanMs} ms / soal`;
    $('resMinMax').textContent = `${(minMs / 1000).toFixed(2)}s / ${(maxMs / 1000).toFixed(2)}s`;
    $('resRate').textContent = cpm.toFixed(1);
    $('resRateSub').textContent = c.testMode === 'time' && !S.aborted ? `benar / menit · ${gradeFor(cpm)}` : 'benar / menit';
    $('resNet').textContent = net;
    $('resNetSub').textContent = c.testMode === 'count'
      ? `waktu ${(S.elapsedMs / 1000).toFixed(1)}s (termasuk penalti)`
      : 'benar − salah';
    $('resStreak').textContent = S.maxStreak;
    $('resPeeks').textContent = c.keyMode === 'memory'
      ? `${S.peeks}× intip (+${(S.penaltyMs / 1000).toFixed(1)}s)`
      : 'jawaban benar beruntun';

    if (rts.length >= 6) {
      const half = Math.floor(rts.length / 2);
      const f = rts.slice(0, half).reduce((a, b) => a + b, 0) / half;
      const s = rts.slice(-half).reduce((a, b) => a + b, 0) / half;
      $('resTrend').textContent = `Awal ${(f / 1000).toFixed(2)}s → Akhir ${(s / 1000).toFixed(2)}s`;
    } else {
      $('resTrend').textContent = 'Data terlalu sedikit untuk tren';
    }

    $('sparkWrap').innerHTML = sparkline(rts);

    // Rincian per angka
    $('digitTitle').textContent = `Rincian Kecepatan & Akurasi per Angka (1–${c.keyCount})`;
    let head = '<th>Angka</th>';
    let rowRt = '<td><strong>Rata-rata RT</strong></td>';
    let rowErr = '<td><strong>Salah / Total</strong></td>';
    for (let d = 1; d <= c.keyCount; d++) {
      head += `<th>${d}</th>`;
      const dRecs = recs.filter((r) => r.digit === d);
      const dOk = dRecs.filter((r) => r.correct === 1);
      const avg = dOk.length ? (dOk.reduce((a, b) => a + b.rt, 0) / dOk.length / 1000).toFixed(2) + 's' : '-';
      rowRt += `<td>${avg}</td>`;
      rowErr += `<td>${dRecs.length - dOk.length}/${dRecs.length}</td>`;
    }
    $('digitHead').innerHTML = head;
    $('digitStatsBody').innerHTML = `<tr>${rowRt}</tr><tr>${rowErr}</tr>`;

    // Perbandingan arah
    const dirPanel = $('dirPanel');
    if (c.directionMode === 'mixed') {
      dirPanel.classList.remove('hidden');
      const labels = { digit_to_symbol: 'Angka → Simbol', symbol_to_digit: 'Simbol → Angka' };
      $('dirBody').innerHTML = Object.keys(labels).map((k) => {
        const r = recs.filter((x) => x.direction === k);
        const ok = r.filter((x) => x.correct === 1);
        const a = r.length ? ((ok.length / r.length) * 100).toFixed(0) + '%' : '-';
        const m = ok.length ? (ok.reduce((s, x) => s + x.rt, 0) / ok.length / 1000).toFixed(2) + 's' : '-';
        return `<tr><td>${labels[k]}</td><td>${r.length}</td><td>${a}</td><td>${m}</td></tr>`;
      }).join('');
    } else {
      dirPanel.classList.add('hidden');
    }

    // Simpan riwayat + rekor
    const sig = `${c.testMode}-${c.testMode === 'time' ? c.durationSec : c.targetCount}-${c.keyCount}`;
    const entry = {
      ts: Date.now(), sig, testMode: c.testMode, label: describeConfig(c),
      correct, total, acc, meanMs, net, elapsed: Math.round(S.elapsedMs), seed: c.seed || ''
    };
    const hist = loadHistory();
    const same = hist.filter((h) => h.sig === sig);
    const badge = $('recordBadge');
    badge.classList.add('hidden');
    if (!S.aborted && correct > 0) {
      if (!same.length) {
        badge.textContent = '🏁 Rekor pertama untuk konfigurasi ini!';
        badge.classList.remove('hidden');
      } else {
        const better = c.testMode === 'time'
          ? net > Math.max(...same.map((h) => h.net))
          : entry.elapsed < Math.min(...same.map((h) => h.elapsed));
        if (better) {
          badge.textContent = '🏆 Rekor baru untuk konfigurasi ini!';
          badge.classList.remove('hidden');
        }
      }
    }
    if (!S.aborted) { hist.push(entry); saveHistory(hist); }
    renderHistory($('historyResults'), 6);
  }

  // ---------- Ekspor ----------
  function buildRows(sep) {
    const header = ['TRIAL', 'MODE', 'KEY_MODE', 'DIRECTION', 'DIGIT', 'SYMBOL_ID', 'RT_MS', 'T_MS', 'CORRECT'].join(sep);
    const lines = S.records.map((r) =>
      [r.trial, S.cfg.antiHafalMode, S.cfg.keyMode, r.direction, r.digit, r.symbolId, r.rt, r.tMs, r.correct].join(sep));
    return [header, ...lines].join('\n');
  }

  function flashButton(btn, text) {
    const old = btn.textContent;
    btn.textContent = text;
    setTimeout(() => { btn.textContent = old; }, 2000);
  }

  // ---------- Event ----------
  CONTROL_IDS.forEach((id) => $(id).addEventListener('change', () => { updateSetupUI(); savePrefs(); }));
  $('seedInput').addEventListener('input', savePrefs);

  $('themeSelect').addEventListener('change', (e) => {
    applyTheme(e.target.value);
    try { localStorage.setItem(LS_THEME, e.target.value); } catch (err) { /* abaikan */ }
  });

  document.querySelectorAll('[data-preset]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const p = PRESETS[btn.dataset.preset];
      Object.keys(p).forEach((k) => setVal(k, p[k]));
      updateSetupUI();
      savePrefs();
    });
  });

  $('startBtn').addEventListener('click', startTest);

  $('dailyBtn').addEventListener('click', () => {
    const d = new Date();
    const pad = (n) => String(n).padStart(2, '0');
    const seed = `harian-${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
    const p = { testMode: 'time', durationSec: '90', keyCount: '9', symbolBank: 'mixed', directionMode: 'mixed', antiHafalMode: 'partial', shiftEvery: '10', keyMode: 'visible', wrongMode: 'next', wrongLock: '300', seedInput: seed };
    Object.keys(p).forEach((k) => setVal(k, p[k]));
    updateSetupUI();
    startTest();
  });

  $('restartBtn').addEventListener('click', () => {
    // Tanpa seed -> acak baru; dengan seed -> soal yang sama persis
    startTest();
  });

  $('settingsBtn').addEventListener('click', () => {
    resultsView.classList.add('hidden');
    setupView.classList.remove('hidden');
    renderHistory($('historySetup'), 8);
  });

  $('abortBtn').addEventListener('click', () => finishTest(true));
  $('peekBtn').addEventListener('click', peekKey);

  $('copyRawBtn').addEventListener('click', () => {
    navigator.clipboard.writeText(buildRows('\t')).then(
      () => flashButton($('copyRawBtn'), 'Tersalin! Tinggal Paste ke Excel/Sheets'),
      () => flashButton($('copyRawBtn'), 'Gagal menyalin')
    );
  });

  $('csvBtn').addEventListener('click', () => {
    const blob = new Blob([buildRows(',')], { type: 'text/csv;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `dsst-${new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-')}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  });

  $('clearHistoryBtn').addEventListener('click', () => {
    if (confirm('Hapus semua riwayat tes di browser ini?')) {
      try { localStorage.removeItem(LS_HISTORY); } catch (e) { /* abaikan */ }
      renderHistory($('historySetup'), 8);
    }
  });

  document.addEventListener('keydown', (e) => {
    if (!S.active) return;
    const tag = (document.activeElement && document.activeElement.tagName) || '';
    if (tag === 'INPUT' || tag === 'SELECT') return;
    if ((e.key === 'i' || e.key === 'I')) { peekKey(); return; }
    if (!S.cfg.useKeyboard) return;
    const slot = SLOT_KEYS.indexOf(e.key);
    if (slot >= 0 && slot < S.cfg.keyCount && S.botOrder && S.botOrder[slot] !== undefined) {
      handleAnswer(S.botOrder[slot]);
    }
  });

  // ---------- Init ----------
  (function init() {
    let theme = 'dark';
    try { theme = localStorage.getItem(LS_THEME) || (window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark'); } catch (e) { /* abaikan */ }
    $('themeSelect').value = theme;
    applyTheme(theme);
    loadPrefs();
    updateSetupUI();
    renderHistory($('historySetup'), 8);
  })();
})();
