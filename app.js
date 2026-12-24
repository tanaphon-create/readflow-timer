/**
 * ReadFlow ("อ่านเพลิน") — Main Application Controller
 * ระบบจับเวลาอ่านหนังสือแม่นยำสูง (Wall-Clock Drift-Free) + พักสายตา + ชั้นหนังสือ + โน้ตทวนจำ + สถิติ
 */

(function () {
  'use strict';

  const STORAGE_KEY = 'readflow_app_state_v1';

  const READING_TIPS = [
    '💡 เทคนิคจำแม่น: หลังอ่านจบ 1 รอบ ลองปิดหนังสือแล้วสรุปใจความสำคัญ 1 ประโยคลงในสมุดโน้ต',
    '🧠 คลื่น Alpha 10 Hz ช่วยลดความเครียดของสมอง ทำให้เปิดรับข้อมูลใหม่และจดจำได้นานขึ้น',
    '👀 ถนอมสายตา: ทุกๆ การพัก ให้มองออกไปไกล 6 เมตร นาน 20 วินาที เพื่อคลายกล้ามเนื้อตา',
    '📚 Active Recall: การตั้งคำถาม-คำตอบสั้นๆ จากหน้าที่เพิ่งอ่าน ช่วยให้ความจำคงทนกว่าอ่านซ้ำ 3 เท่า',
    '🌿 ช่วงเวลาพักสมองสำคัญพอๆ กับตอนอ่าน เพราะสมองส่วน Hippocampus กำลังบันทึกความจำระยะยาว',
    '💧 อย่าลืมจิบน้ำเปล่าเบาๆ ระหว่างอ่าน สมองที่ชุ่มชื้นช่วยให้สมาธิคมชัดและไม่ล้าเร็ว'
  ];

  const CHANNEL_META = [
    { id: 'keyboard', icon: '⌨️', name: 'พิมพ์คีย์บอร์ด ASMR', desc: 'เสียงกดคีย์บอร์ดนุ่มลึก เหมือนมีเพื่อนอ่านข้างๆ' },
    { id: 'epiano', icon: '🎶', name: 'คีย์บอร์ดเปียโน Lo-Fi', desc: 'คีย์บอร์ดไฟฟ้าโทนอุ่นนุ่มนวล สไตล์คาเฟ่' },
    { id: 'rain', icon: '🌧️', name: 'ฝนพรำริมหน้าต่าง', desc: 'เสียงฝนตกนุ่มนวล ลดความว้าวุ่น' },
    { id: 'brown', icon: '🌊', name: 'คลื่นทุ้ม Brown Noise', desc: 'กลบเสียงคุยและเสียงรบกวนรอบข้าง' },
    { id: 'wind', icon: '🍃', name: 'สายลมพัดใบไม้', desc: 'ลมธรรมชาติพัดเอื่อยเหมือนนั่งใต้ร่มไม้' },
    { id: 'fire', icon: '🔥', name: 'เตาผิงไฟห้องสมุด', desc: 'เสียงฟืนปะทุเบาๆ อบอุ่นเหมือนห้องสมุดยุโรป' },
    { id: 'stream', icon: '💧', name: 'ลำธารน้ำไหล', desc: 'สายน้ำไหลเย็นสบาย ช่วยให้ใจสงบ' },
    { id: 'pad', icon: '🎹', name: 'ดนตรีคลอ Zen Pad', desc: 'คอร์ดดนตรี Ambient นุ่มลึกเพิ่มสมาธิ' }
  ];

  function getTodayKey() {
    const d = new Date();
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    return `${yyyy}-${mm}-${dd}`;
  }

  function getDefaultState() {
    return {
      theme: 'midnight', // 'midnight' | 'paper' | 'forest'
      dailyGoalMin: 60,
      timerSettings: {
        preset: '25-5', // '25-5' | '50-10' | '90-20' | 'custom'
        focusMin: 25,
        shortBreakMin: 5,
        longBreakMin: 15,
        cyclesBeforeLong: 4,
        autoSound: true,
        duckBreak: true,
        autoNext: false
      },
      audioSettings: {
        presetId: 'memory-flow',
        masterVolume: 0.78,
        brainwaveType: 'alpha',
        outputMode: 'binaural',
        brainwaveVolume: 0.28,
        channels: { rain: 0.45, brown: 0.18, wind: 0.0, fire: 0.0, stream: 0.0, pad: 0.32, keyboard: 0.0, epiano: 0.0 },
        customPresets: []
      },
      activeBookId: null,
      books: [
        {
          id: 'book-sample-1',
          title: 'หนังสือเล่มโปรดของฉัน (ตัวอย่าง - แก้ไขหรือเพิ่มเล่มใหม่ได้)',
          totalPages: 250,
          currentPage: 35,
          minutesRead: 75,
          completed: false,
          createdAt: Date.now()
        }
      ],
      notes: [
        {
          id: 'note-sample-1',
          type: 'flashcard', // 'note' | 'flashcard'
          bookId: 'book-sample-1',
          page: '12',
          front: 'ทำไมการพักสมองสั้นๆ หลังอ่านหนังสือจึงช่วยให้จำแม่นขึ้น?',
          back: 'เพราะสมองส่วน Hippocampus จะฉายซ้ำ (Replay) ข้อมูลที่เพิ่งอ่านด้วยความเร็วสูงเพื่อบันทึกลงความจำระยะยาว',
          createdAt: Date.now()
        }
      ],
      dailyLogs: {}, // { 'YYYY-MM-DD': { minutes: 0, sessions: 0, pages: 0 } }
      sessions: []   // Recent sessions [{ id, date, mode, durationMin, bookTitle }]
    };
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        const def = getDefaultState();
        def.activeBookId = def.books[0]?.id || null;
        return def;
      }
      const parsed = JSON.parse(raw);
      const def = getDefaultState();
      return {
        ...def,
        ...parsed,
        timerSettings: { ...def.timerSettings, ...(parsed.timerSettings || {}) },
        audioSettings: {
          ...def.audioSettings,
          ...(parsed.audioSettings || {}),
          channels: { ...def.audioSettings.channels, ...(parsed.audioSettings?.channels || {}) },
          customPresets: Array.isArray(parsed.audioSettings?.customPresets)
            ? parsed.audioSettings.customPresets
            : []
        },
        books: Array.isArray(parsed.books) ? parsed.books : def.books,
        notes: Array.isArray(parsed.notes) ? parsed.notes : def.notes,
        dailyLogs: parsed.dailyLogs && typeof parsed.dailyLogs === 'object' ? parsed.dailyLogs : {},
        sessions: Array.isArray(parsed.sessions) ? parsed.sessions : []
      };
    } catch (e) {
      console.warn('Failed to parse saved state, falling back to default:', e);
      return getDefaultState();
    }
  }

  const state = loadState();
  const audio = new window.ReadFlowAudioEngine();

  // Runtime Timer State (Wall-Clock Drift-Free)
  const runtime = {
    mode: 'focus', // 'focus' | 'shortBreak' | 'longBreak' | 'stopwatch'
    isRunning: false,
    cycleCount: 1,
    totalSeconds: state.timerSettings.focusMin * 60,
    remainingSeconds: state.timerSettings.focusMin * 60,
    elapsedStopwatchSec: 0,
    targetTimestamp: null,
    stopwatchStartTimestamp: null,
    stopwatchAccumulatedMs: 0,
    sessionFocusedMs: 0,
    lastTickTimestamp: null,
    tickIntervalId: null,
    auraRafId: null,
    wakeLock: null,
    isZen: false,
    breathingActive: false,
    breathingTimerId: null,
    eyeRestTimerId: null,
    tipIndex: 0,
    quizCards: [],
    quizIndex: 0,
    quizFlipped: false
  };

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) {
      console.warn('Could not save state:', e);
    }
  }

  // Helper DOM getter
  const $ = (id) => document.getElementById(id);

  function showToast(message, icon = '✨') {
    const container = $('toastContainer');
    if (!container) return;
    const el = document.createElement('div');
    el.className = 'toast-item';
    el.innerHTML = `<span class="toast-icon">${icon}</span><span>${escapeHtml(message)}</span>`;
    container.appendChild(el);
    requestAnimationFrame(() => el.classList.add('visible'));
    setTimeout(() => {
      el.classList.remove('visible');
      setTimeout(() => el.remove(), 320);
    }, 3400);
  }

  function escapeHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function formatTime(totalSec) {
    const s = Math.max(0, Math.floor(totalSec));
    const hrs = Math.floor(s / 3600);
    const mins = Math.floor((s % 3600) / 60);
    const secs = s % 60;
    if (hrs > 0) {
      return `${hrs}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
    }
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }

  // ==================== THEME & WAKE LOCK & ZEN ====================

  function applyTheme(themeName) {
    const valid = ['midnight', 'paper', 'forest'].includes(themeName) ? themeName : 'midnight';
    state.theme = valid;
    document.documentElement.setAttribute('data-theme', valid);

    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      const colors = { midnight: '#0f1523', paper: '#f5efe4', forest: '#0f1d18' };
      metaTheme.setAttribute('content', colors[valid]);
    }

    document.querySelectorAll('.theme-btn').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.theme === valid);
    });
    saveState();
  }

  async function toggleWakeLock() {
    const btn = $('btnWakeLock');
    if (!('wakeLock' in navigator)) {
      showToast('เบราว์เซอร์นี้ไม่รองรับการล็อกหน้าจอไม่ให้ดับอัตโนมัติ', 'ℹ️');
      return;
    }
    try {
      if (runtime.wakeLock) {
        await runtime.wakeLock.release();
        runtime.wakeLock = null;
        btn?.classList.remove('active');
        showToast('ปิดโหมดเปิดหน้าจอค้างแล้ว', '💡');
      } else {
        runtime.wakeLock = await navigator.wakeLock.request('screen');
        btn?.classList.add('active');
        runtime.wakeLock.addEventListener('release', () => {
          runtime.wakeLock = null;
          btn?.classList.remove('active');
        });
        showToast('เปิดหน้าจอค้างขณะอ่านหนังสือแล้ว จอจะไม่ดับเอง', '💡');
      }
    } catch (err) {
      showToast('ไม่สามารถเปิดโหมดล็อกหน้าจอได้ในขณะนี้', '⚠️');
    }
  }

  function toggleZenMode() {
    runtime.isZen = !runtime.isZen;
    document.body.classList.toggle('zen-mode', runtime.isZen);
    const btn = $('btnZenMode');
    if (btn) {
      btn.classList.toggle('active', runtime.isZen);
      btn.innerHTML = runtime.isZen ? '✕ ออกเต็มจอ' : '⛶ สมาธิเต็มจอ';
    }
    if (runtime.isZen && document.documentElement.requestFullscreen) {
      document.documentElement.requestFullscreen().catch(() => {});
    } else if (!runtime.isZen && document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
    }
  }

  // ==================== AUDIO CONTROLLER ====================

  function syncAudioFromState() {
    const a = state.audioSettings;
    audio.setMasterVolume(a.masterVolume);
    audio.setBrainwaveType(a.brainwaveType);
    audio.setOutputMode(a.outputMode);
    audio.setBrainwaveVolume(a.brainwaveVolume);
    Object.keys(a.channels).forEach((ch) => {
      audio.setChannelLevel(ch, a.channels[ch]);
    });
  }

  function renderAudioUI() {
    const a = state.audioSettings;

    // Master bar
    const toggleBtn = $('btnAudioToggle');
    if (toggleBtn) {
      toggleBtn.classList.toggle('playing', audio.isPlaying);
      toggleBtn.innerHTML = audio.isPlaying
        ? '<span class="pulse-dot"></span> ⏸ หยุดคลื่นเสียง'
        : '🔊 เปิดคลื่นเสียงช่วยจำ';
    }

    const muteBtn = $('btnAudioMute');
    if (muteBtn) {
      muteBtn.textContent = audio.isMuted ? '🔇' : '🔈';
      muteBtn.classList.toggle('muted', audio.isMuted);
    }

    const masterSlider = $('sliderMasterVol');
    if (masterSlider) masterSlider.value = Math.round(a.masterVolume * 100);
    const masterVal = $('labelMasterVol');
    if (masterVal) masterVal.textContent = `${Math.round(a.masterVolume * 100)}%`;

    // Active summary badge
    const profile = window.ReadFlowAudioEngine.BRAINWAVE_PROFILES[a.brainwaveType];
    const activeAmbients = CHANNEL_META.filter((c) => (a.channels[c.id] || 0) > 0.02)
      .map((c) => c.icon)
      .join(' ');
    const summaryEl = $('activeSoundSummary');
    if (summaryEl) {
      const bwPart = profile && profile.id !== 'off' ? `${profile.badge}` : 'ธรรมชาติล้วน';
      summaryEl.textContent = `${bwPart} ${activeAmbients || ''}`.trim();
    }

    // Output Mode buttons
    $('btnModeBinaural')?.classList.toggle('active', a.outputMode === 'binaural');
    $('btnModeIsochronic')?.classList.toggle('active', a.outputMode === 'isochronic');

    // Brainwave selector cards
    document.querySelectorAll('.bw-option').forEach((el) => {
      el.classList.toggle('active', el.dataset.bw === a.brainwaveType);
    });
    const bwDesc = $('brainwaveDesc');
    if (bwDesc && profile) {
      bwDesc.textContent = profile.desc;
    }

    const bwSlider = $('sliderBrainwaveVol');
    if (bwSlider) {
      bwSlider.value = Math.round(a.brainwaveVolume * 100);
      bwSlider.disabled = a.brainwaveType === 'off';
    }
    const bwLabel = $('labelBrainwaveVol');
    if (bwLabel) {
      bwLabel.textContent = a.brainwaveType === 'off' ? 'ปิด' : `${Math.round(a.brainwaveVolume * 100)}%`;
    }

    // Presets grid
    renderPresetsGrid();

    // 6-channel sliders
    CHANNEL_META.forEach((ch) => {
      const val = Math.round((a.channels[ch.id] || 0) * 100);
      const slider = $(`slider-ch-${ch.id}`);
      const label = $(`label-ch-${ch.id}`);
      const card = $(`card-ch-${ch.id}`);
      if (slider) slider.value = val;
      if (label) label.textContent = val > 0 ? `${val}%` : 'ปิด';
      if (card) card.classList.toggle('active-channel', val > 0);
    });
  }

  function renderPresetsGrid() {
    const grid = $('presetGrid');
    if (!grid) return;

    const builtIn = window.ReadFlowAudioEngine.PRESETS;
    const custom = state.audioSettings.customPresets || [];

    const htmlBuiltIn = builtIn
      .map(
        (p) => `
      <button type="button" class="preset-card ${state.audioSettings.presetId === p.id ? 'active' : ''}" data-preset-id="${p.id}">
        <span class="preset-title">${escapeHtml(p.name)}</span>
        <span class="preset-sub">${escapeHtml(p.subtitle)}</span>
      </button>
    `
      )
      .join('');

    const htmlCustom = custom
      .map(
        (p) => `
      <div class="preset-card custom-preset ${state.audioSettings.presetId === p.id ? 'active' : ''}" data-preset-id="${p.id}">
        <div class="preset-custom-top">
          <span class="preset-title">⭐ ${escapeHtml(p.name)}</span>
          <button type="button" class="btn-del-preset" data-del-preset="${p.id}" title="ลบสูตรเสียงนี้">✕</button>
        </div>
        <span class="preset-sub">${escapeHtml(p.subtitle || 'สูตรเสียงที่บันทึกไว้')}</span>
      </div>
    `
      )
      .join('');

    grid.innerHTML = htmlBuiltIn + htmlCustom;

    grid.querySelectorAll('[data-preset-id]').forEach((card) => {
      card.addEventListener('click', async (e) => {
        if (e.target.closest('[data-del-preset]')) return;
        const pid = card.dataset.presetId;
        const all = [...builtIn, ...custom];
        const found = all.find((x) => x.id === pid);
        if (!found) return;

        state.audioSettings.presetId = found.id;
        state.audioSettings.brainwaveType = found.brainwave;
        state.audioSettings.brainwaveVolume = found.brainwaveVolume;
        state.audioSettings.channels = { ...state.audioSettings.channels, ...found.channels };
        saveState();

        audio.applyPreset(found);
        if (!audio.isPlaying) {
          await audio.play();
        }
        renderAudioUI();
        showToast(`เปิดสูตรเสียง "${found.name}" แล้ว`, '🎧');
      });
    });

    grid.querySelectorAll('[data-del-preset]').forEach((delBtn) => {
      delBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        const id = delBtn.dataset.delPreset;
        state.audioSettings.customPresets = state.audioSettings.customPresets.filter((p) => p.id !== id);
        if (state.audioSettings.presetId === id) state.audioSettings.presetId = 'custom';
        saveState();
        renderPresetsGrid();
        showToast('ลบสูตรเสียงที่บันทึกไว้แล้ว', '🗑️');
      });
    });
  }

  function renderMixerChannels() {
    const container = $('mixerGrid');
    if (!container) return;

    container.innerHTML = CHANNEL_META.map((ch) => {
      const val = Math.round((state.audioSettings.channels[ch.id] || 0) * 100);
      return `
        <div class="mixer-card ${val > 0 ? 'active-channel' : ''}" id="card-ch-${ch.id}">
          <div class="mixer-header">
            <button type="button" class="mixer-icon-btn" data-toggle-ch="${ch.id}" title="คลิกเพื่อเปิด/ปิดเสียงนี้">
              <span class="mixer-emoji">${ch.icon}</span>
              <div class="mixer-titles">
                <span class="mixer-name">${ch.name}</span>
                <span class="mixer-desc">${ch.desc}</span>
              </div>
            </button>
            <span class="mixer-val" id="label-ch-${ch.id}">${val > 0 ? val + '%' : 'ปิด'}</span>
          </div>
          <input type="range" min="0" max="100" value="${val}" class="styled-slider channel-slider" id="slider-ch-${ch.id}" data-ch="${ch.id}" aria-label="${ch.name}">
        </div>
      `;
    }).join('');

    container.querySelectorAll('.channel-slider').forEach((slider) => {
      slider.addEventListener('input', async () => {
        const chId = slider.dataset.ch;
        const norm = Number(slider.value) / 100;
        state.audioSettings.channels[chId] = norm;
        state.audioSettings.presetId = 'custom';
        audio.setChannelLevel(chId, norm);
        if (norm > 0 && !audio.isPlaying) {
          await audio.play();
        }
        saveState();
        renderAudioUI();
      });
    });

    container.querySelectorAll('[data-toggle-ch]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const chId = btn.dataset.toggleCh;
        const current = state.audioSettings.channels[chId] || 0;
        const next = current > 0.02 ? 0 : 0.45;
        state.audioSettings.channels[chId] = next;
        state.audioSettings.presetId = 'custom';
        audio.setChannelLevel(chId, next);
        if (next > 0 && !audio.isPlaying) {
          await audio.play();
        }
        saveState();
        renderAudioUI();
      });
    });
  }

  // ==================== TIMER ENGINE (DRIFT-FREE) ====================

  function getModeDurationSec(mode) {
    const t = state.timerSettings;
    if (mode === 'focus') return Math.max(1, Number(t.focusMin) || 25) * 60;
    if (mode === 'shortBreak') return Math.max(1, Number(t.shortBreakMin) || 5) * 60;
    if (mode === 'longBreak') return Math.max(1, Number(t.longBreakMin) || 15) * 60;
    return 0;
  }

  function switchTimerMode(newMode, autoStart = false) {
    pauseTimerInternal();
    runtime.mode = newMode;

    if (newMode === 'stopwatch') {
      runtime.elapsedStopwatchSec = 0;
      runtime.stopwatchAccumulatedMs = 0;
      runtime.stopwatchStartTimestamp = null;
    } else {
      const dur = getModeDurationSec(newMode);
      runtime.totalSeconds = dur;
      runtime.remainingSeconds = dur;
    }

    // Handle sound ducking on breaks
    const isBreak = newMode === 'shortBreak' || newMode === 'longBreak';
    if (state.timerSettings.duckBreak) {
      audio.setDucking(isBreak);
    } else {
      audio.setDucking(false);
    }

    // Toggle wellness break card prominence
    const breakCard = $('breakWellnessCard');
    if (breakCard) {
      breakCard.classList.toggle('highlight-break', isBreak);
      if (isBreak) {
        $('wellnessBody')?.classList.remove('collapsed');
      }
    }

    renderTimerUI();
    if (autoStart) {
      startTimer();
    }
  }

  async function startTimer() {
    if (runtime.isRunning) return;
    runtime.isRunning = true;
    const now = Date.now();
    runtime.lastTickTimestamp = now;

    if (runtime.mode === 'stopwatch') {
      runtime.stopwatchStartTimestamp = now;
    } else {
      runtime.targetTimestamp = now + runtime.remainingSeconds * 1000;
    }

    // Auto-play soundscape when starting focus if enabled
    const isFocusLike = runtime.mode === 'focus' || runtime.mode === 'stopwatch';
    if (isFocusLike && state.timerSettings.autoSound && !audio.isPlaying) {
      await audio.play();
      renderAudioUI();
    } else {
      await audio.playChime('start');
    }

    if (state.timerSettings.duckBreak) {
      const isBreak = runtime.mode === 'shortBreak' || runtime.mode === 'longBreak';
      audio.setDucking(isBreak);
    }

    if (runtime.tickIntervalId) clearInterval(runtime.tickIntervalId);
    runtime.tickIntervalId = setInterval(onTimerTick, 250);
    renderTimerUI();
  }

  function pauseTimerInternal() {
    if (!runtime.isRunning) return;
    const now = Date.now();

    // Flush focused time accumulation
    accrueFocusedTime(now);

    if (runtime.mode === 'stopwatch') {
      if (runtime.stopwatchStartTimestamp) {
        runtime.stopwatchAccumulatedMs += now - runtime.stopwatchStartTimestamp;
        runtime.stopwatchStartTimestamp = null;
      }
    } else if (runtime.targetTimestamp) {
      runtime.remainingSeconds = Math.max(0, Math.ceil((runtime.targetTimestamp - now) / 1000));
      runtime.targetTimestamp = null;
    }

    runtime.isRunning = false;
    runtime.lastTickTimestamp = null;
    if (runtime.tickIntervalId) {
      clearInterval(runtime.tickIntervalId);
      runtime.tickIntervalId = null;
    }
    renderTimerUI();
  }

  function accrueFocusedTime(now) {
    if (!runtime.lastTickTimestamp) {
      runtime.lastTickTimestamp = now;
      return;
    }
    const deltaMs = Math.max(0, now - runtime.lastTickTimestamp);
    runtime.lastTickTimestamp = now;

    if (runtime.mode === 'focus' || runtime.mode === 'stopwatch') {
      runtime.sessionFocusedMs += deltaMs;
      // Commit every full 60 seconds to persistent daily stats immediately so zero progress is ever lost!
      while (runtime.sessionFocusedMs >= 60000) {
        runtime.sessionFocusedMs -= 60000;
        recordReadingMinute(1);
      }
    }
  }

  function recordReadingMinute(mins) {
    const today = getTodayKey();
    if (!state.dailyLogs[today]) {
      state.dailyLogs[today] = { minutes: 0, sessions: 0, pages: 0 };
    }
    state.dailyLogs[today].minutes += mins;

    const activeBook = getActiveBook();
    if (activeBook) {
      activeBook.minutesRead = (activeBook.minutesRead || 0) + mins;
    }

    saveState();
    renderDailyGoalPill();
    renderStatsTab();
    renderBooksList();
  }

  function onTimerTick() {
    if (!runtime.isRunning) return;
    const now = Date.now();
    accrueFocusedTime(now);

    if (runtime.mode === 'stopwatch') {
      const totalMs = runtime.stopwatchAccumulatedMs + (now - (runtime.stopwatchStartTimestamp || now));
      runtime.elapsedStopwatchSec = Math.floor(totalMs / 1000);
      renderTimerDigitsOnly();
      return;
    }

    const remMs = (runtime.targetTimestamp || now) - now;
    if (remMs <= 0) {
      runtime.remainingSeconds = 0;
      handlePhaseComplete();
    } else {
      const nextSec = Math.ceil(remMs / 1000);
      if (nextSec !== runtime.remainingSeconds) {
        runtime.remainingSeconds = nextSec;
        renderTimerDigitsOnly();
      }
    }
  }

  async function handlePhaseComplete() {
    pauseTimerInternal();

    const completedMode = runtime.mode;
    const t = state.timerSettings;

    if (completedMode === 'focus') {
      // Increment completed session count
      const today = getTodayKey();
      if (!state.dailyLogs[today]) {
        state.dailyLogs[today] = { minutes: 0, sessions: 0, pages: 0 };
      }
      state.dailyLogs[today].sessions += 1;

      const activeBook = getActiveBook();
      state.sessions.unshift({
        id: 'sess-' + Date.now(),
        timestamp: Date.now(),
        durationMin: t.focusMin,
        bookTitle: activeBook ? activeBook.title : 'อ่านหนังสือทั่วไป'
      });
      if (state.sessions.length > 30) state.sessions.length = 30;
      saveState();
      renderDailyGoalPill();
      renderStatsTab();

      await audio.playChime('break');
      sendBrowserNotification(
        '🎉 จบรอบโฟกัสอ่านหนังสือแล้ว!',
        'ได้เวลาพักสายตา มองไกล 20 วินาที และบันทึกหน้าที่อ่านถึงกันครับ'
      );
      showToast('เยี่ยมมาก! จบรอบโฟกัสแล้ว พักสายตาสักครู่นะครับ', '🎉');

      // Open quick page progress modal if user has an active book
      if (activeBook && !activeBook.completed) {
        openQuickPageModal();
      }

      // Transition to Short Break or Long Break
      const isLong = runtime.cycleCount >= (Number(t.cyclesBeforeLong) || 4);
      if (isLong) {
        runtime.cycleCount = 1;
        switchTimerMode('longBreak', t.autoNext);
      } else {
        runtime.cycleCount += 1;
        switchTimerMode('shortBreak', t.autoNext);
      }
    } else {
      // Break finished -> back to Focus
      await audio.playChime('focus');
      sendBrowserNotification(
        '📖 พักสมองครบเวลาแล้ว',
        'สมองปลอดโปร่งพร้อมเริ่มรอบอ่านหนังสือถัดไปแล้วครับ!'
      );
      showToast('พักสายตาครบเวลาแล้ว พร้อมลุยรอบอ่านถัดไป!', '📖');
      switchTimerMode('focus', t.autoNext);
    }
  }

  function resetCurrentTimer() {
    if (runtime.mode === 'stopwatch' && runtime.elapsedStopwatchSec >= 60) {
      const mins = Math.floor(runtime.elapsedStopwatchSec / 60);
      const activeBook = getActiveBook();
      state.sessions.unshift({
        id: 'sess-' + Date.now(),
        timestamp: Date.now(),
        durationMin: mins,
        bookTitle: activeBook ? activeBook.title : 'อ่านอิสระ'
      });
      saveState();
      renderStatsTab();
    }
    switchTimerMode(runtime.mode, false);
    showToast('รีเซ็ตเวลาเรียบร้อย', '↺');
  }

  function addFiveMinutes() {
    if (runtime.mode === 'stopwatch') return;
    runtime.totalSeconds += 300;
    runtime.remainingSeconds += 300;
    if (runtime.isRunning && runtime.targetTimestamp) {
      runtime.targetTimestamp += 300 * 1000;
    }
    renderTimerUI();
    showToast('เพิ่มเวลาอีก +5 นาที สำหรับอ่านต่อให้จบตอน', '⏱️');
  }

  function sendBrowserNotification(title, body) {
    if (!('Notification' in window)) return;
    if (Notification.permission === 'granted') {
      try {
        new Notification(title, { body, icon: './favicon.svg' });
      } catch (_) {}
    }
  }

  function renderTimerDigitsOnly() {
    const displayEl = $('timerDisplay');
    const sec = runtime.mode === 'stopwatch' ? runtime.elapsedStopwatchSec : runtime.remainingSeconds;
    const formatted = formatTime(sec);
    if (displayEl) displayEl.textContent = formatted;

    // SVG Ring progress
    const circle = $('timerProgressCircle');
    if (circle) {
      const radius = 136;
      const circumference = 2 * Math.PI * radius;
      circle.style.strokeDasharray = `${circumference}`;
      let ratio = 1;
      if (runtime.mode === 'stopwatch') {
        ratio = (runtime.elapsedStopwatchSec % 1800) / 1800;
      } else if (runtime.totalSeconds > 0) {
        ratio = runtime.remainingSeconds / runtime.totalSeconds;
      }
      const offset = circumference * (1 - Math.max(0, Math.min(1, ratio)));
      circle.style.strokeDashoffset = `${offset}`;
    }

    // Dynamic Browser Tab Title
    const modeNames = {
      focus: 'กำลังอ่าน',
      shortBreak: 'พักสายตา',
      longBreak: 'พักสมองยาว',
      stopwatch: 'อ่านอิสระ'
    };
    if (runtime.isRunning) {
      document.title = `${formatted} • ${modeNames[runtime.mode]} — อ่านเพลิน`;
    } else {
      document.title = 'อ่านเพลิน (ReadFlow) — ระบบจับเวลาอ่านหนังสือ & คลื่นเสียงช่วยจำ';
    }
  }

  function renderTimerUI() {
    // Mode buttons
    document.querySelectorAll('.mode-tab').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.mode === runtime.mode);
    });

    // Preset pills
    const presetRow = $('timerPresetsRow');
    if (presetRow) {
      presetRow.style.display = runtime.mode === 'stopwatch' ? 'none' : 'flex';
    }
    document.querySelectorAll('.timer-preset-pill').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.timerPreset === state.timerSettings.preset);
    });
    const customDrawer = $('customTimerDrawer');
    if (customDrawer) {
      customDrawer.classList.toggle(
        'open',
        state.timerSettings.preset === 'custom' && runtime.mode !== 'stopwatch'
      );
    }

    // Phase badge
    const badge = $('timerPhaseBadge');
    if (badge) {
      const totalCycles = state.timerSettings.cyclesBeforeLong || 4;
      if (runtime.mode === 'focus') {
        badge.textContent = `📖 รอบโฟกัสที่ ${runtime.cycleCount}/${totalCycles}`;
        badge.dataset.phase = 'focus';
      } else if (runtime.mode === 'shortBreak') {
        badge.textContent = '☕ พักสายตา & ผ่อนคลายสมอง';
        badge.dataset.phase = 'break';
      } else if (runtime.mode === 'longBreak') {
        badge.textContent = '🌿 พักสมองยาว (บันทึกความจำระยะยาว)';
        badge.dataset.phase = 'break';
      } else {
        badge.textContent = '⏱️ โหมดอ่านอิสระไร้ขีดจำกัด';
        badge.dataset.phase = 'focus';
      }
    }

    // Start / Pause CTA
    const btnStart = $('btnStartPause');
    if (btnStart) {
      btnStart.classList.toggle('running', runtime.isRunning);
      if (runtime.isRunning) {
        btnStart.innerHTML = '⏸ พักเวลาชั่วคราว';
      } else if (runtime.mode === 'focus' || runtime.mode === 'stopwatch') {
        btnStart.innerHTML = '▶ เริ่มโฟกัสอ่านหนังสือ';
      } else {
        btnStart.innerHTML = '▶ เริ่มจับเวลาพักสายตา';
      }
    }

    // Add 5 min button visibility
    const btnAdd5 = $('btnAdd5Min');
    if (btnAdd5) {
      btnAdd5.style.display = runtime.mode === 'stopwatch' ? 'none' : 'inline-flex';
    }

    // Skip button label
    const btnSkip = $('btnSkipPhase');
    if (btnSkip) {
      btnSkip.style.display = runtime.mode === 'stopwatch' ? 'none' : 'inline-flex';
      btnSkip.textContent = runtime.mode === 'focus' ? '⏭ ข้ามไปพัก' : '⏭ กลับไปอ่าน';
    }

    renderTimerDigitsOnly();
  }

  // ==================== SOUND AURA ANIMATION LOOP ====================

  function startAuraAnimation() {
    const aura = $('soundAura');
    const step = () => {
      if (aura) {
        const energy = audio.getEnergyLevel();
        const scale = 1 + energy * 0.14;
        const opacity = audio.isPlaying && !audio.isMuted ? 0.25 + energy * 0.55 : 0.06;
        aura.style.transform = `scale(${scale.toFixed(3)})`;
        aura.style.opacity = opacity.toFixed(3);
      }
      runtime.auraRafId = requestAnimationFrame(step);
    };
    runtime.auraRafId = requestAnimationFrame(step);
  }

  // ==================== BREAK WELLNESS: 20-20-20 EYE CARE & BREATHING ====================

  function triggerEyeRest20s() {
    const btn = $('btnEyeRest20s');
    if (!btn) return;
    if (runtime.eyeRestTimerId) {
      clearInterval(runtime.eyeRestTimerId);
      runtime.eyeRestTimerId = null;
      btn.textContent = '👀 เริ่มพักสายตา 20 วินาที';
      btn.classList.remove('active');
      return;
    }

    let sec = 20;
    btn.classList.add('active');
    btn.textContent = `👀 มองไกล 6 เมตร... (${sec} วิ)`;
    runtime.eyeRestTimerId = setInterval(async () => {
      sec -= 1;
      if (sec <= 0) {
        clearInterval(runtime.eyeRestTimerId);
        runtime.eyeRestTimerId = null;
        btn.textContent = '✅ พักสายตาครบ 20 วิแล้ว!';
        btn.classList.remove('active');
        await audio.playChime('start');
        setTimeout(() => {
          if (!runtime.eyeRestTimerId) btn.textContent = '👀 เริ่มพักสายตา 20 วินาที';
        }, 3000);
      } else {
        btn.textContent = `👀 มองไกล 6 เมตร... (${sec} วิ)`;
      }
    }, 1000);
  }

  function toggleBreathingCoach() {
    const orb = $('breathingOrb');
    const text = $('breathingText');
    const btn = $('btnBreathingToggle');
    if (!orb || !text || !btn) return;

    if (runtime.breathingActive) {
      runtime.breathingActive = false;
      clearTimeout(runtime.breathingTimerId);
      orb.className = 'breathing-orb';
      text.textContent = 'กดเพื่อฝึกหายใจผ่อนคลายสมอง (4-4-6)';
      btn.textContent = '🌬️ เริ่มฝึกหายใจ';
      return;
    }

    runtime.breathingActive = true;
    btn.textContent = '⏹ หยุดฝึกหายใจ';

    const runCycle = () => {
      if (!runtime.breathingActive) return;
      // Phase 1: Inhale 4s
      orb.className = 'breathing-orb inhale';
      text.textContent = 'หายใจเข้าลึกๆ ช้าๆ... (4 วิ)';
      runtime.breathingTimerId = setTimeout(() => {
        if (!runtime.breathingActive) return;
        // Phase 2: Hold 4s
        orb.className = 'breathing-orb hold';
        text.textContent = 'กลั้นลมหายใจเบาๆ... (4 วิ)';
        runtime.breathingTimerId = setTimeout(() => {
          if (!runtime.breathingActive) return;
          // Phase 3: Exhale 6s
          orb.className = 'breathing-orb exhale';
          text.textContent = 'ผ่อนลมหายใจออกยาวๆ... (6 วิ)';
          runtime.breathingTimerId = setTimeout(runCycle, 6000);
        }, 4000);
      }, 4000);
    };

    runCycle();
  }

  // ==================== BOOKSHELF & READING SPEED TRACKER ====================

  function getActiveBook() {
    if (!state.books.length) return null;
    return state.books.find((b) => b.id === state.activeBookId) || state.books[0];
  }

  function renderActiveBookBanner() {
    const banner = $('activeBookBanner');
    if (!banner) return;
    const book = getActiveBook();
    if (!book) {
      banner.innerHTML = `
        <div class="active-book-empty">
          <span>📚 ยังไม่ได้เลือกหนังสือที่กำลังอ่าน</span>
          <button type="button" class="btn-tiny-action" id="btnJumpAddBook">+ เพิ่มหนังสือเล่มแรก</button>
        </div>
      `;
      $('btnJumpAddBook')?.addEventListener('click', () => activateCompanionTab('books'));
      return;
    }

    const pct = book.totalPages > 0 ? Math.min(100, Math.round((book.currentPage / book.totalPages) * 100)) : 0;
    banner.innerHTML = `
      <div class="active-book-info">
        <div class="active-book-row">
          <span class="active-book-label">📖 กำลังอ่าน:</span>
          <strong class="active-book-title">${escapeHtml(book.title)}</strong>
        </div>
        <div class="active-book-progress-row">
          <div class="mini-progress-track"><div class="mini-progress-fill" style="width:${pct}%"></div></div>
          <span class="active-book-pages">หน้า ${book.currentPage}/${book.totalPages} (${pct}%)</span>
        </div>
      </div>
      <button type="button" class="btn-log-page" id="btnQuickLogPage" title="บันทึกหน้าที่อ่านถึง">+ อัปเดตหน้า</button>
    `;
    $('btnQuickLogPage')?.addEventListener('click', openQuickPageModal);
  }

  function updateBookPage(bookId, newPage) {
    const book = state.books.find((b) => b.id === bookId);
    if (!book) return;
    const clamped = Math.max(0, Math.min(book.totalPages, Math.floor(Number(newPage) || 0)));
    const diff = clamped - book.currentPage;
    book.currentPage = clamped;

    if (diff > 0) {
      const today = getTodayKey();
      if (!state.dailyLogs[today]) {
        state.dailyLogs[today] = { minutes: 0, sessions: 0, pages: 0 };
      }
      state.dailyLogs[today].pages += diff;
    }

    if (book.currentPage >= book.totalPages && !book.completed) {
      book.completed = true;
      showToast(`🎉 ยินดีด้วย! คุณอ่าน "${book.title}" จบเล่มแล้ว!`, '🏆');
      audio.playChime('focus');
    } else if (book.currentPage < book.totalPages) {
      book.completed = false;
    }

    saveState();
    renderActiveBookBanner();
    renderBooksList();
    renderStatsTab();
    renderNotesFilterOptions();
  }

  function renderBooksList() {
    const list = $('booksList');
    if (!list) return;

    if (!state.books.length) {
      list.innerHTML = `<div class="empty-card">ยังไม่มีหนังสือในชั้น เพิ่มชื่อหนังสือและจำนวนหน้าด้านบนเพื่อคำนวณความคืบหน้าและเวลาที่จะอ่านจบเล่มครับ 📖</div>`;
      return;
    }

    const active = getActiveBook();
    list.innerHTML = state.books
      .map((book) => {
        const isCurrent = active && active.id === book.id;
        const pct = book.totalPages > 0 ? Math.min(100, Math.round((book.currentPage / book.totalPages) * 100)) : 0;
        const remainingPages = Math.max(0, book.totalPages - book.currentPage);

        // Estimate reading speed & finish time
        let speedEstimate = 'เริ่มจับเวลาและอัปเดตหน้าเพื่อคำนวณความเร็วการอ่าน';
        if (book.minutesRead >= 5 && book.currentPage > 0) {
          const pagesPerHour = Math.round((book.currentPage / book.minutesRead) * 60);
          if (pagesPerHour > 0 && remainingPages > 0) {
            const hrsLeft = (remainingPages / pagesPerHour).toFixed(1);
            speedEstimate = `⚡ เฉลี่ย ~${pagesPerHour} หน้า/ชม. • เหลืออีกประมาณ ${hrsLeft} ชม. จบเล่ม`;
          } else if (remainingPages === 0) {
            speedEstimate = `🏆 อ่านจบเล่มสมบูรณ์แล้ว! (เวลารวม ${book.minutesRead} นาที)`;
          }
        } else if (remainingPages === 0) {
          speedEstimate = '🏆 อ่านจบเล่มสมบูรณ์แล้ว!';
        }

        return `
          <div class="book-card ${isCurrent ? 'active-book-card' : ''} ${book.completed ? 'completed-book' : ''}">
            <div class="book-card-header">
              <div>
                <div class="book-badges">
                  ${isCurrent ? '<span class="badge-active">กำลังอ่านเล่มนี้</span>' : `<button type="button" class="btn-select-book" data-select-book="${book.id}">เลือกอ่านเล่มนี้</button>`}
                  ${book.completed ? '<span class="badge-done">🎉 จบเล่มแล้ว</span>' : ''}
                </div>
                <h4 class="book-title">${escapeHtml(book.title)}</h4>
              </div>
              <button type="button" class="btn-icon-del" data-del-book="${book.id}" title="ลบหนังสือ">✕</button>
            </div>

            <div class="book-progress-bar">
              <div class="book-progress-fill" style="width:${pct}%"></div>
            </div>
            <div class="book-meta-row">
              <span>หน้า <strong>${book.currentPage}</strong> จาก ${book.totalPages} (${pct}%)</span>
              <span>เหลือ ${remainingPages} หน้า</span>
            </div>
            <div class="book-estimate">${speedEstimate}</div>

            <div class="book-quick-controls">
              <button type="button" class="btn-page-step" data-step-book="${book.id}" data-step="-1">-1</button>
              <button type="button" class="btn-page-step" data-step-book="${book.id}" data-step="1">+1 หน้า</button>
              <button type="button" class="btn-page-step" data-step-book="${book.id}" data-step="5">+5 หน้า</button>
              <button type="button" class="btn-page-step" data-step-book="${book.id}" data-step="10">+10 หน้า</button>
              <div class="book-direct-input">
                <input type="number" min="0" max="${book.totalPages}" value="${book.currentPage}" id="direct-page-${book.id}" aria-label="เลขหน้าปัจจุบัน">
                <button type="button" class="btn-set-page" data-set-book="${book.id}">บันทึก</button>
              </div>
            </div>
          </div>
        `;
      })
      .join('');

    list.querySelectorAll('[data-select-book]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.activeBookId = btn.dataset.selectBook;
        saveState();
        renderActiveBookBanner();
        renderBooksList();
        showToast('เปลี่ยนหนังสือเล่มที่กำลังอ่านแล้ว', '📖');
      });
    });

    list.querySelectorAll('[data-step-book]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const b = state.books.find((x) => x.id === btn.dataset.stepBook);
        if (!b) return;
        updateBookPage(b.id, b.currentPage + Number(btn.dataset.step));
      });
    });

    list.querySelectorAll('[data-set-book]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.setBook;
        const inp = $(`direct-page-${id}`);
        if (inp) {
          updateBookPage(id, Number(inp.value));
          showToast('อัปเดตเลขหน้าเรียบร้อยแล้ว', '✅');
        }
      });
    });

    list.querySelectorAll('[data-del-book]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.delBook;
        state.books = state.books.filter((b) => b.id !== id);
        if (state.activeBookId === id) {
          state.activeBookId = state.books[0]?.id || null;
        }
        saveState();
        renderActiveBookBanner();
        renderBooksList();
        renderNotesFilterOptions();
        showToast('ลบหนังสือออกจากชั้นแล้ว', '🗑️');
      });
    });
  }

  function openQuickPageModal() {
    const book = getActiveBook();
    if (!book) {
      activateCompanionTab('books');
      return;
    }
    const modal = $('modalLogPages');
    const titleEl = $('modalBookTitle');
    const inputEl = $('modalInputPage');
    const totalEl = $('modalTotalPages');
    if (!modal || !inputEl) return;

    if (titleEl) titleEl.textContent = book.title;
    if (totalEl) totalEl.textContent = `/ ${book.totalPages} หน้า`;
    inputEl.max = book.totalPages;
    inputEl.value = book.currentPage;
    modal.classList.add('open');
    setTimeout(() => {
      inputEl.focus();
      inputEl.select();
    }, 60);
  }

  // ==================== NOTES & ACTIVE RECALL FLASHCARDS ====================

  let currentNoteMode = 'note'; // 'note' | 'flashcard'

  function renderNotesFilterOptions() {
    const sel = $('filterNotesBook');
    if (!sel) return;
    const prev = sel.value || 'all';
    const opts = [
      `<option value="all">📚 ทุกเล่ม (${state.notes.length})</option>`,
      ...state.books.map((b) => {
        const count = state.notes.filter((n) => n.bookId === b.id).length;
        return `<option value="${b.id}">${escapeHtml(b.title)} (${count})</option>`;
      })
    ];
    sel.innerHTML = opts.join('');
    if ([...sel.options].some((o) => o.value === prev)) {
      sel.value = prev;
    }
  }

  function renderNotesList() {
    const list = $('notesList');
    if (!list) return;
    const filterBookId = $('filterNotesBook')?.value || 'all';

    const filtered = state.notes.filter((n) => filterBookId === 'all' || n.bookId === filterBookId);
    const flashcardCount = filtered.filter((n) => n.type === 'flashcard').length;
    const btnQuiz = $('btnStartQuiz');
    if (btnQuiz) {
      btnQuiz.textContent = `🧠 ทายคำตอบ Flashcards (${flashcardCount})`;
      btnQuiz.disabled = flashcardCount === 0;
    }

    if (!filtered.length) {
      list.innerHTML = `<div class="empty-card">ยังไม่มีโน้ตสรุปหรือการ์ดทวนจำ ลองจดใจความสำคัญสั้นๆ หลังอ่านจบแต่ละรอบ จะช่วยให้จำแม่นขึ้นมากครับ ✨</div>`;
      return;
    }

    list.innerHTML = filtered
      .map((n) => {
        const book = state.books.find((b) => b.id === n.bookId);
        const bookName = book ? book.title : 'บันทึกทั่วไป';
        const isCard = n.type === 'flashcard';
        return `
          <div class="note-card ${isCard ? 'is-flashcard' : ''}">
            <div class="note-card-top">
              <div class="note-tags">
                <span class="note-type-tag ${isCard ? 'tag-card' : 'tag-note'}">${isCard ? '🃏 คำถามทวนจำ' : '💡 สรุปใจความ'}</span>
                <span class="note-book-tag">${escapeHtml(bookName)}</span>
                ${n.page ? `<span class="note-page-tag">หน้า ${escapeHtml(n.page)}</span>` : ''}
              </div>
              <button type="button" class="btn-icon-del" data-del-note="${n.id}" title="ลบโน้ตนี้">✕</button>
            </div>
            <div class="note-front">${escapeHtml(n.front)}</div>
            ${
              isCard
                ? `
              <details class="note-answer-reveal">
                <summary>👀 คลิกเพื่อเฉลยคำตอบ</summary>
                <div class="note-back">${escapeHtml(n.back)}</div>
              </details>
            `
                : ''
            }
          </div>
        `;
      })
      .join('');

    list.querySelectorAll('[data-del-note]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.notes = state.notes.filter((n) => n.id !== btn.dataset.delNote);
        saveState();
        renderNotesFilterOptions();
        renderNotesList();
        showToast('ลบโน้ตแล้ว', '🗑️');
      });
    });
  }

  function openFlashcardQuiz() {
    const filterBookId = $('filterNotesBook')?.value || 'all';
    const cards = state.notes.filter(
      (n) => n.type === 'flashcard' && (filterBookId === 'all' || n.bookId === filterBookId)
    );
    if (!cards.length) {
      showToast('ยังไม่มีการ์ดคำถามทวนจำ สร้างการ์ดก่อนเริ่มทบทวนนะครับ', '🃏');
      return;
    }
    // Shuffle cards for genuine Active Recall
    runtime.quizCards = [...cards].sort(() => Math.random() - 0.5);
    runtime.quizIndex = 0;
    runtime.quizFlipped = false;
    $('modalQuiz')?.classList.add('open');
    renderQuizCard();
  }

  function renderQuizCard() {
    const total = runtime.quizCards.length;
    if (runtime.quizIndex >= total) {
      $('quizBody').innerHTML = `
        <div class="quiz-complete">
          <div class="quiz-trophy">🏆</div>
          <h4>ทบทวนครบทั้ง ${total} ข้อแล้ว!</h4>
          <p>สมองของคุณได้ดึงความจำเชิงรุก (Active Recall) เรียบร้อย ช่วยให้จำแม่นระยะยาวขึ้นมากครับ</p>
          <button type="button" class="btn-primary-cta" id="btnQuizRestart">🔄 ทบทวนอีกรอบ</button>
        </div>
      `;
      $('btnQuizRestart')?.addEventListener('click', openFlashcardQuiz);
      return;
    }

    const card = runtime.quizCards[runtime.quizIndex];
    const book = state.books.find((b) => b.id === card.bookId);
    $('quizBody').innerHTML = `
      <div class="quiz-progress">ข้อที่ ${runtime.quizIndex + 1} จาก ${total} ${card.page ? `• หน้า ${escapeHtml(card.page)}` : ''}</div>
      <div class="quiz-flip-box ${runtime.quizFlipped ? 'flipped' : ''}" id="quizFlipBox">
        <div class="quiz-book-caption">${escapeHtml(book ? book.title : '')}</div>
        <div class="quiz-label">${runtime.quizFlipped ? '✅ เฉลยคำตอบ' : '❓ คำถาม'}</div>
        <div class="quiz-content">${escapeHtml(runtime.quizFlipped ? card.back : card.front)}</div>
        <div class="quiz-hint">${runtime.quizFlipped ? 'ประเมินความจำของคุณด้านล่าง' : 'แตะที่การ์ดเพื่อพลิกดูเฉลย'}</div>
      </div>
      <div class="quiz-actions">
        ${
          !runtime.quizFlipped
            ? `<button type="button" class="btn-primary-cta" id="btnRevealAnswer">👀 พลิกดูเฉลย</button>`
            : `
              <button type="button" class="btn-secondary-action" id="btnQuizRetry">🔄 ทวนซ้ำท้ายรอบ</button>
              <button type="button" class="btn-primary-cta" id="btnQuizGotIt">✅ จำได้แม่น!</button>
            `
        }
      </div>
    `;

    $('quizFlipBox')?.addEventListener('click', () => {
      runtime.quizFlipped = !runtime.quizFlipped;
      renderQuizCard();
    });
    $('btnRevealAnswer')?.addEventListener('click', () => {
      runtime.quizFlipped = true;
      renderQuizCard();
    });
    $('btnQuizRetry')?.addEventListener('click', () => {
      runtime.quizCards.push(card);
      runtime.quizIndex += 1;
      runtime.quizFlipped = false;
      renderQuizCard();
    });
    $('btnQuizGotIt')?.addEventListener('click', () => {
      runtime.quizIndex += 1;
      runtime.quizFlipped = false;
      renderQuizCard();
    });
  }

  function formatNotesMarkdown() {
    if (!state.notes.length) return '';
    const lines = ['# สรุปการอ่านหนังสือ — อ่านเพลิน (ReadFlow)\n'];
    state.notes.forEach((n, idx) => {
      const book = state.books.find((b) => b.id === n.bookId);
      const bookTitle = book ? book.title : 'ทั่วไป';
      const pageStr = n.page ? ` (หน้า ${n.page})` : '';
      if (n.type === 'flashcard') {
        lines.push(`## ${idx + 1}. [คำถามทวนจำ] ${bookTitle}${pageStr}`);
        lines.push(`- **ถาม:** ${n.front}`);
        lines.push(`- **ตอบ:** ${n.back}\n`);
      } else {
        lines.push(`## ${idx + 1}. [สรุปใจความ] ${bookTitle}${pageStr}`);
        lines.push(`${n.front}\n`);
      }
    });
    return lines.join('\n');
  }

  // ==================== ANALYTICS, STREAK & DAILY GOAL ====================

  function calculateStreak() {
    let streak = 0;
    const d = new Date();
    const todayKey = getTodayKey();
    // If today has minutes > 0, start counting from today; otherwise check from yesterday
    if (!state.dailyLogs[todayKey] || state.dailyLogs[todayKey].minutes <= 0) {
      d.setDate(d.getDate() - 1);
    }

    for (let i = 0; i < 365; i++) {
      const yyyy = d.getFullYear();
      const mm = String(d.getMonth() + 1).padStart(2, '0');
      const dd = String(d.getDate()).padStart(2, '0');
      const key = `${yyyy}-${mm}-${dd}`;
      if (state.dailyLogs[key] && state.dailyLogs[key].minutes > 0) {
        streak += 1;
        d.setDate(d.getDate() - 1);
      } else {
        break;
      }
    }
    return streak;
  }

  function renderDailyGoalPill() {
    const today = getTodayKey();
    const todayMin = state.dailyLogs[today]?.minutes || 0;
    const goal = state.dailyGoalMin || 60;
    const pct = Math.min(100, Math.round((todayMin / goal) * 100));
    const streak = calculateStreak();

    const textEl = $('dailyGoalText');
    const barEl = $('dailyGoalFill');
    const streakEl = $('streakBadge');

    if (textEl) textEl.textContent = `วันนี้ ${todayMin}/${goal} นาที`;
    if (barEl) barEl.style.width = `${pct}%`;
    if (streakEl) streakEl.textContent = `🔥 ${streak} วัน`;
  }

  function renderStatsTab() {
    const today = getTodayKey();
    const log = state.dailyLogs[today] || { minutes: 0, sessions: 0, pages: 0 };
    const streak = calculateStreak();

    let totalMinAllTime = 0;
    Object.values(state.dailyLogs).forEach((entry) => {
      totalMinAllTime += entry.minutes || 0;
    });

    if ($('statTodayMin')) $('statTodayMin').textContent = `${log.minutes} นาที`;
    if ($('statStreakDays')) $('statStreakDays').textContent = `${streak} วัน`;
    if ($('statTodayPages')) $('statTodayPages').textContent = `${log.pages || 0} หน้า`;
    if ($('statTotalHours')) {
      const hrs = (totalMinAllTime / 60).toFixed(1);
      $('statTotalHours').textContent = `${hrs} ชม.`;
    }
    if ($('selectDailyGoal')) {
      $('selectDailyGoal').value = String(state.dailyGoalMin || 60);
    }

    // 7-day bar chart
    const chart = $('weeklyChart');
    if (chart) {
      const dayNames = ['อา.', 'จ.', 'อ.', 'พ.', 'พฤ.', 'ศ.', 'ส.'];
      const days = [];
      let maxMin = Math.max(state.dailyGoalMin || 60, 30);

      for (let i = 6; i >= 0; i--) {
        const d = new Date();
        d.setDate(d.getDate() - i);
        const yyyy = d.getFullYear();
        const mm = String(d.getMonth() + 1).padStart(2, '0');
        const dd = String(d.getDate()).padStart(2, '0');
        const key = `${yyyy}-${mm}-${dd}`;
        const mins = state.dailyLogs[key]?.minutes || 0;
        if (mins > maxMin) maxMin = mins;
        days.push({
          label: i === 0 ? 'วันนี้' : dayNames[d.getDay()],
          mins,
          isToday: i === 0
        });
      }

      chart.innerHTML = days
        .map((d) => {
          const hPct = Math.max(6, Math.round((d.mins / maxMin) * 100));
          const metGoal = d.mins >= (state.dailyGoalMin || 60);
          return `
            <div class="chart-col ${d.isToday ? 'today-col' : ''}">
              <span class="chart-val">${d.mins > 0 ? d.mins : ''}</span>
              <div class="chart-bar-wrap">
                <div class="chart-bar ${metGoal ? 'goal-met' : ''}" style="height:${d.mins === 0 ? 4 : hPct}%"></div>
              </div>
              <span class="chart-day">${d.label}</span>
            </div>
          `;
        })
        .join('');
    }

    // Recent session history
    const histEl = $('sessionHistoryList');
    if (histEl) {
      if (!state.sessions.length) {
        histEl.innerHTML = `<div class="empty-card">เมื่ออ่านครบรอบ ประวัติการโฟกัสจะบันทึกไว้ที่นี่โดยอัตโนมัติครับ</div>`;
      } else {
        histEl.innerHTML = state.sessions
          .slice(0, 8)
          .map((s) => {
            const dt = new Date(s.timestamp);
            const timeStr = dt.toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit' });
            const dateStr = dt.toLocaleDateString('th-TH', { day: 'numeric', month: 'short' });
            return `
              <div class="history-row">
                <div>
                  <strong>📖 ${escapeHtml(s.bookTitle)}</strong>
                  <span class="history-date">${dateStr} • ${timeStr}</span>
                </div>
                <span class="history-min">+${s.durationMin} นาที</span>
              </div>
            `;
          })
          .join('');
      }
    }
  }

  // ==================== COMPANION TABS ====================

  function activateCompanionTab(tabId) {
    document.querySelectorAll('.comp-tab-btn').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.tab === tabId);
    });
    document.querySelectorAll('.comp-tab-pane').forEach((pane) => {
      pane.classList.toggle('active', pane.id === `tab-${tabId}`);
    });
  }

  // ==================== EVENT BINDINGS & INIT ====================

  function bindEvents() {
    // Theme buttons
    document.querySelectorAll('.theme-btn').forEach((btn) => {
      btn.addEventListener('click', () => applyTheme(btn.dataset.theme));
    });

    $('btnWakeLock')?.addEventListener('click', toggleWakeLock);
    $('btnZenMode')?.addEventListener('click', toggleZenMode);
    $('dailyGoalPill')?.addEventListener('click', () => activateCompanionTab('stats'));

    // Timer Mode Tabs
    document.querySelectorAll('.mode-tab').forEach((btn) => {
      btn.addEventListener('click', () => switchTimerMode(btn.dataset.mode, false));
    });

    // Timer Presets
    document.querySelectorAll('.timer-preset-pill').forEach((btn) => {
      btn.addEventListener('click', () => {
        const p = btn.dataset.timerPreset;
        state.timerSettings.preset = p;
        if (p === '25-5') {
          state.timerSettings.focusMin = 25;
          state.timerSettings.shortBreakMin = 5;
          state.timerSettings.longBreakMin = 15;
        } else if (p === '50-10') {
          state.timerSettings.focusMin = 50;
          state.timerSettings.shortBreakMin = 10;
          state.timerSettings.longBreakMin = 20;
        } else if (p === '90-20') {
          state.timerSettings.focusMin = 90;
          state.timerSettings.shortBreakMin = 20;
          state.timerSettings.longBreakMin = 30;
        }
        syncCustomTimerInputs();
        saveState();
        if (runtime.mode !== 'stopwatch') {
          switchTimerMode(runtime.mode, false);
        } else {
          renderTimerUI();
        }
      });
    });

    // Custom timer inputs
    const onCustomTimeChange = () => {
      state.timerSettings.focusMin = Math.max(1, Math.min(180, Number($('inputFocusMin')?.value) || 25));
      state.timerSettings.shortBreakMin = Math.max(1, Math.min(60, Number($('inputShortBreakMin')?.value) || 5));
      state.timerSettings.longBreakMin = Math.max(5, Math.min(90, Number($('inputLongBreakMin')?.value) || 15));
      state.timerSettings.cyclesBeforeLong = Math.max(2, Math.min(8, Number($('inputCyclesBeforeLong')?.value) || 4));
      saveState();
      if (!runtime.isRunning && runtime.mode !== 'stopwatch') {
        switchTimerMode(runtime.mode, false);
      }
    };

    ['inputFocusMin', 'inputShortBreakMin', 'inputLongBreakMin', 'inputCyclesBeforeLong'].forEach((id) => {
      $(id)?.addEventListener('change', onCustomTimeChange);
    });

    $('chkAutoSound')?.addEventListener('change', (e) => {
      state.timerSettings.autoSound = e.target.checked;
      saveState();
    });
    $('chkDuckBreak')?.addEventListener('change', (e) => {
      state.timerSettings.duckBreak = e.target.checked;
      const isBreak = runtime.mode === 'shortBreak' || runtime.mode === 'longBreak';
      audio.setDucking(e.target.checked && isBreak);
      saveState();
    });
    $('chkAutoNext')?.addEventListener('change', (e) => {
      state.timerSettings.autoNext = e.target.checked;
      saveState();
    });

    // Primary Timer Actions
    $('btnStartPause')?.addEventListener('click', () => {
      if ('Notification' in window && Notification.permission === 'default') {
        Notification.requestPermission().catch(() => {});
      }
      if (runtime.isRunning) {
        pauseTimerInternal();
      } else {
        startTimer();
      }
    });

    $('btnResetTimer')?.addEventListener('click', resetCurrentTimer);
    $('btnAdd5Min')?.addEventListener('click', addFiveMinutes);
    $('btnSkipPhase')?.addEventListener('click', () => {
      if (runtime.mode === 'focus') {
        switchTimerMode('shortBreak', false);
      } else {
        switchTimerMode('focus', false);
      }
    });

    // Break Wellness controls
    $('btnToggleWellness')?.addEventListener('click', () => {
      $('wellnessBody')?.classList.toggle('collapsed');
    });
    $('btnEyeRest20s')?.addEventListener('click', triggerEyeRest20s);
    $('btnBreathingToggle')?.addEventListener('click', toggleBreathingCoach);
    $('breathingOrb')?.addEventListener('click', toggleBreathingCoach);

    // Master Audio controls
    $('btnAudioToggle')?.addEventListener('click', async () => {
      await audio.togglePlay();
      renderAudioUI();
    });
    $('btnAudioMute')?.addEventListener('click', () => {
      audio.setMuted(!audio.isMuted);
      renderAudioUI();
    });
    $('sliderMasterVol')?.addEventListener('input', (e) => {
      const vol = Number(e.target.value) / 100;
      state.audioSettings.masterVolume = vol;
      audio.setMasterVolume(vol);
      saveState();
      renderAudioUI();
    });

    // Brainwave controls
    $('btnModeBinaural')?.addEventListener('click', () => {
      state.audioSettings.outputMode = 'binaural';
      audio.setOutputMode('binaural');
      saveState();
      renderAudioUI();
      showToast('สลับเป็นโหมดหูฟัง (Binaural Stereo) แยกความถี่ซ้าย-ขวา', '🎧');
    });
    $('btnModeIsochronic')?.addEventListener('click', () => {
      state.audioSettings.outputMode = 'isochronic';
      audio.setOutputMode('isochronic');
      saveState();
      renderAudioUI();
      showToast('สลับเป็นโหมดเปิดลำโพง (Isochronic Soft Pulse) ไม่ต้องใส่หูฟังก็ใช้ได้', '🔊');
    });

    document.querySelectorAll('.bw-option').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const bw = btn.dataset.bw;
        state.audioSettings.brainwaveType = bw;
        state.audioSettings.presetId = 'custom';
        audio.setBrainwaveType(bw);
        if (bw !== 'off' && !audio.isPlaying) {
          await audio.play();
        }
        saveState();
        renderAudioUI();
      });
    });

    $('sliderBrainwaveVol')?.addEventListener('input', (e) => {
      const vol = Number(e.target.value) / 100;
      state.audioSettings.brainwaveVolume = vol;
      audio.setBrainwaveVolume(vol);
      saveState();
      renderAudioUI();
    });

    // Save custom sound preset
    $('btnSaveCustomPreset')?.addEventListener('click', () => {
      const nameInput = $('inputCustomPresetName');
      const name = nameInput?.value.trim() || `สูตรของฉัน #${(state.audioSettings.customPresets.length || 0) + 1}`;
      const profile = window.ReadFlowAudioEngine.BRAINWAVE_PROFILES[state.audioSettings.brainwaveType];
      const activeIcons = CHANNEL_META.filter((c) => (state.audioSettings.channels[c.id] || 0) > 0.02)
        .map((c) => c.icon)
        .join(' ');
      const newPreset = {
        id: 'user-preset-' + Date.now(),
        name,
        subtitle: `${profile ? profile.badge : ''} ${activeIcons}`.trim(),
        brainwave: state.audioSettings.brainwaveType,
        brainwaveVolume: state.audioSettings.brainwaveVolume,
        channels: { ...state.audioSettings.channels }
      };
      state.audioSettings.customPresets.push(newPreset);
      state.audioSettings.presetId = newPreset.id;
      if (nameInput) nameInput.value = '';
      saveState();
      renderPresetsGrid();
      showToast(`บันทึกสูตรเสียง "${name}" เรียบร้อย!`, '⭐');
    });

    // Companion Tabs
    document.querySelectorAll('.comp-tab-btn').forEach((btn) => {
      btn.addEventListener('click', () => activateCompanionTab(btn.dataset.tab));
    });

    // Bookshelf form
    $('formAddBook')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const title = $('inputBookTitle')?.value.trim();
      const total = Math.max(1, Number($('inputBookTotalPages')?.value) || 200);
      const curr = Math.max(0, Math.min(total, Number($('inputBookCurrentPage')?.value) || 0));
      if (!title) return;

      const newBook = {
        id: 'book-' + Date.now(),
        title,
        totalPages: total,
        currentPage: curr,
        minutesRead: 0,
        completed: curr >= total,
        createdAt: Date.now()
      };
      state.books.unshift(newBook);
      state.activeBookId = newBook.id;
      $('inputBookTitle').value = '';
      $('inputBookCurrentPage').value = '0';
      saveState();
      renderActiveBookBanner();
      renderBooksList();
      renderNotesFilterOptions();
      showToast(`เพิ่มหนังสือ "${title}" เข้าชั้นแล้ว!`, '📚');
    });

    // Quick Log Pages Modal
    $('formModalLogPages')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const book = getActiveBook();
      if (book) {
        const val = Number($('modalInputPage')?.value);
        updateBookPage(book.id, val);
        showToast(`บันทึกความคืบหน้าหน้า ${book.currentPage} เรียบร้อย!`, '📖');
      }
      $('modalLogPages')?.classList.remove('open');
    });
    $('btnCloseModalPages')?.addEventListener('click', () => {
      $('modalLogPages')?.classList.remove('open');
    });

    // Notes & Flashcards form
    document.querySelectorAll('.note-mode-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        currentNoteMode = btn.dataset.noteMode;
        document.querySelectorAll('.note-mode-btn').forEach((b) => b.classList.toggle('active', b === btn));
        const backWrap = $('noteBackFieldWrap');
        const frontLabel = $('labelNoteFront');
        if (currentNoteMode === 'flashcard') {
          backWrap?.classList.remove('hidden');
          if (frontLabel) frontLabel.placeholder = 'คำถามด้านหน้าการ์ด (เช่น แนวคิดหลักของบทนี้คืออะไร?)';
        } else {
          backWrap?.classList.add('hidden');
          if (frontLabel) frontLabel.placeholder = 'จดสรุปใจความสำคัญ ประโยคเด็ด หรือสิ่งที่ได้เรียนรู้...';
        }
      });
    });

    $('formAddNote')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const front = $('labelNoteFront')?.value.trim();
      const back = $('inputNoteBack')?.value.trim();
      const page = $('inputNotePage')?.value.trim();
      if (!front) return;
      if (currentNoteMode === 'flashcard' && !back) {
        showToast('กรุณากรอกคำตอบด้านหลังการ์ดสำหรับการทบทวนความจำครับ', '🃏');
        $('inputNoteBack')?.focus();
        return;
      }

      const activeBook = getActiveBook();
      state.notes.unshift({
        id: 'note-' + Date.now(),
        type: currentNoteMode,
        bookId: activeBook ? activeBook.id : null,
        page,
        front,
        back: currentNoteMode === 'flashcard' ? back : '',
        createdAt: Date.now()
      });

      $('labelNoteFront').value = '';
      if ($('inputNoteBack')) $('inputNoteBack').value = '';
      if ($('inputNotePage')) $('inputNotePage').value = '';
      saveState();
      renderNotesFilterOptions();
      renderNotesList();
      showToast(
        currentNoteMode === 'flashcard' ? 'สร้างการ์ดคำถามทวนจำเรียบร้อย!' : 'บันทึกโน้ตสรุปเรียบร้อย!',
        '📝'
      );
    });

    $('filterNotesBook')?.addEventListener('change', renderNotesList);
    $('btnStartQuiz')?.addEventListener('click', openFlashcardQuiz);
    $('btnCloseQuiz')?.addEventListener('click', () => $('modalQuiz')?.classList.remove('open'));

    $('btnCopyNotes')?.addEventListener('click', async () => {
      const md = formatNotesMarkdown();
      if (!md) {
        showToast('ยังไม่มีโน้ตให้คัดลอก', 'ℹ️');
        return;
      }
      try {
        await navigator.clipboard.writeText(md);
        showToast('คัดลอกโน้ตสรุปทั้งหมดไปยังคลิปบอร์ดแล้ว!', '📋');
      } catch (_) {
        showToast('เบราว์เซอร์ไม่อนุญาตคัดลอกอัตโนมัติ ลองกดดาวน์โหลดไฟล์แทนครับ', '⚠️');
      }
    });

    $('btnExportNotesMd')?.addEventListener('click', () => {
      const md = formatNotesMarkdown();
      if (!md) {
        showToast('ยังไม่มีโน้ตให้ดาวน์โหลด', 'ℹ️');
        return;
      }
      const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `readflow-notes-${getTodayKey()}.md`;
      a.click();
      URL.revokeObjectURL(url);
      showToast('ดาวน์โหลดไฟล์สรุปโน้ต (.md) เรียบร้อย!', '⬇️');
    });

    // Stats & Backup
    $('selectDailyGoal')?.addEventListener('change', (e) => {
      state.dailyGoalMin = Number(e.target.value) || 60;
      saveState();
      renderDailyGoalPill();
      renderStatsTab();
      showToast(`ตั้งเป้าหมายการอ่านเป็น ${state.dailyGoalMin} นาที/วัน`, '🎯');
    });

    $('btnBackupJson')?.addEventListener('click', () => {
      const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `readflow-backup-${getTodayKey()}.json`;
      a.click();
      URL.revokeObjectURL(url);
      showToast('ดาวน์โหลดไฟล์สำรองข้อมูลเรียบร้อย!', '💾');
    });

    $('inputRestoreJson')?.addEventListener('change', (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const imported = JSON.parse(String(reader.result));
          if (!imported || typeof imported !== 'object') throw new Error('Invalid format');
          localStorage.setItem(STORAGE_KEY, JSON.stringify(imported));
          window.location.reload();
        } catch (_) {
          showToast('ไฟล์สำรองข้อมูลไม่ถูกต้อง กรุณาตรวจสอบไฟล์ JSON', '⚠️');
        }
      };
      reader.readAsText(file);
    });

    // Close modals when clicking backdrop
    ['modalLogPages', 'modalQuiz'].forEach((mid) => {
      const modal = $(mid);
      modal?.addEventListener('click', (e) => {
        if (e.target === modal) modal.classList.remove('open');
      });
    });

    // Keyboard Shortcuts
    window.addEventListener('keydown', async (e) => {
      const tag = document.activeElement?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      if (e.code === 'Space') {
        e.preventDefault();
        if (runtime.isRunning) pauseTimerInternal();
        else startTimer();
      } else if (e.key === 'm' || e.key === 'M') {
        audio.setMuted(!audio.isMuted);
        renderAudioUI();
        showToast(audio.isMuted ? 'ปิดเสียงชั่วคราว (Mute)' : 'เปิดเสียงแล้ว', '🔈');
      } else if (e.key === 's' || e.key === 'S') {
        await audio.togglePlay();
        renderAudioUI();
      } else if (e.key === 'z' || e.key === 'Z') {
        toggleZenMode();
      } else if (e.key === 'Escape') {
        $('modalLogPages')?.classList.remove('open');
        $('modalQuiz')?.classList.remove('open');
        if (runtime.isZen) toggleZenMode();
      }
    });

    // Ensure accurate recalc when user returns to tab
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden && runtime.isRunning) {
        onTimerTick();
      }
    });
  }

  function syncCustomTimerInputs() {
    const t = state.timerSettings;
    if ($('inputFocusMin')) $('inputFocusMin').value = t.focusMin;
    if ($('inputShortBreakMin')) $('inputShortBreakMin').value = t.shortBreakMin;
    if ($('inputLongBreakMin')) $('inputLongBreakMin').value = t.longBreakMin;
    if ($('inputCyclesBeforeLong')) $('inputCyclesBeforeLong').value = t.cyclesBeforeLong;
    if ($('chkAutoSound')) $('chkAutoSound').checked = Boolean(t.autoSound);
    if ($('chkDuckBreak')) $('chkDuckBreak').checked = Boolean(t.duckBreak);
    if ($('chkAutoNext')) $('chkAutoNext').checked = Boolean(t.autoNext);
  }

  function startTipRotation() {
    const tipEl = $('timerSubtext');
    if (!tipEl) return;
    tipEl.textContent = READING_TIPS[0];
    setInterval(() => {
      runtime.tipIndex = (runtime.tipIndex + 1) % READING_TIPS.length;
      tipEl.style.opacity = '0';
      setTimeout(() => {
        tipEl.textContent = READING_TIPS[runtime.tipIndex];
        tipEl.style.opacity = '1';
      }, 280);
    }, 16000);
  }

  function init() {
    applyTheme(state.theme);
    syncCustomTimerInputs();
    syncAudioFromState();
    renderMixerChannels();
    renderAudioUI();
    renderActiveBookBanner();
    renderBooksList();
    renderNotesFilterOptions();
    renderNotesList();
    renderDailyGoalPill();
    renderStatsTab();
    switchTimerMode('focus', false);
    bindEvents();
    startAuraAnimation();
    startTipRotation();

    if ('serviceWorker' in navigator && window.location.protocol.startsWith('http')) {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
