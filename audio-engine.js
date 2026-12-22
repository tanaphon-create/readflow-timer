/**
 * ReadFlow ("อ่านเพลิน") — Procedural Web Audio Engine
 * สังเคราะห์คลื่นสมอง (Brainwave Entrainment) และเสียงบรรยากาศธรรมชาติแบบเรียลไทม์ 100%
 * ไม่พึ่งไฟล์เสียงภายนอก ไม่มีรอยต่อ (Seamless Loop) ทำงานออฟไลน์ได้เสถียรตลอดกาล
 */

class ReadFlowAudioEngine {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.soundscapeBus = null;
    this.brainwaveBus = null;
    this.analyser = null;

    this.isPlaying = false;
    this.isMuted = false;
    this.masterVolume = 0.78;

    // Brainwave settings
    this.brainwaveType = 'alpha'; // 'off' | 'alpha' | 'theta' | 'smr' | 'gamma'
    this.outputMode = 'binaural'; // 'binaural' (หูฟัง) | 'isochronic' (ลำโพง)
    this.brainwaveVolume = 0.28;
    this.brainwaveNodes = null;

    // 6 Ambient Channels default levels
    this.channelLevels = {
      rain: 0.45,
      brown: 0.20,
      wind: 0.0,
      fire: 0.0,
      stream: 0.0,
      pad: 0.30
    };

    this.channels = {};
    this.buffers = {};
    this.duckMultiplier = 1.0; // Used for gentle volume ducking during breaks
  }

  static get BRAINWAVE_PROFILES() {
    return {
      off: {
        id: 'off',
        name: 'ปิดคลื่นสมอง',
        badge: 'OFF',
        hz: 0,
        carrier: 0,
        desc: 'ฟังเฉพาะเสียงบรรยากาศธรรมชาติอย่างเดียว'
      },
      alpha: {
        id: 'alpha',
        name: 'Alpha 10 Hz • อ่านสบาย จำง่าย',
        badge: '10 Hz',
        hz: 10,
        carrier: 200,
        desc: 'คลื่นอัลฟาช่วยให้สมองผ่อนคลายแต่ตื่นตัว ลดความเครียด เปิดรับและจดจำเนื้อหาใหม่ได้ดีที่สุด'
      },
      smr: {
        id: 'smr',
        name: 'SMR/Beta 14 Hz • สมาธิคมชัด วิเคราะห์ลึก',
        badge: '14 Hz',
        hz: 14,
        carrier: 216,
        desc: 'คลื่นสมาธิจดจ่อ เหมาะกับตำราวิชาการ กฎหมาย คำนวณ หรืออ่านจับประเด็นยากๆ ก่อนสอบ'
      },
      theta: {
        id: 'theta',
        name: 'Theta 6 Hz • ทบทวน & เชื่อมโยงความจำ',
        badge: '6 Hz',
        hz: 6,
        carrier: 176,
        desc: 'คลื่นธีตาช่วยจัดระเบียบความจำระยะยาว เหมาะกับการอ่านทบทวนสรุป วรรณกรรม หรืออ่านช่วงค่ำ'
      },
      gamma: {
        id: 'gamma',
        name: 'Gamma 40 Hz • กระตุ้นการดึงความจำ',
        badge: '40 Hz',
        hz: 40,
        carrier: 236,
        desc: 'คลื่นแกมมาความถี่อ่อนโยน ช่วยกระตุ้นการประมวลผลของสมองและการทวนแฟลชการ์ด (Active Recall)'
      }
    };
  }

  static get PRESETS() {
    return [
      {
        id: 'memory-flow',
        name: '🧠 จำง่าย สบายสมอง',
        subtitle: 'Alpha 10Hz + ฝนพรำ + ดนตรีคลอ',
        brainwave: 'alpha',
        brainwaveVolume: 0.28,
        channels: { rain: 0.45, brown: 0.18, wind: 0.0, fire: 0.0, stream: 0.0, pad: 0.32 }
      },
      {
        id: 'rainy-library',
        name: '📚 ห้องสมุดคืนฝนตก',
        subtitle: 'Alpha 10Hz + ฝนพรำ + เตาผิงอุ่น',
        brainwave: 'alpha',
        brainwaveVolume: 0.22,
        channels: { rain: 0.52, brown: 0.15, wind: 0.0, fire: 0.42, stream: 0.0, pad: 0.15 }
      },
      {
        id: 'deep-shield',
        name: '🎯 ตัดเสียงรบกวนขั้นสุด',
        subtitle: 'SMR 14Hz + คลื่นทุ้ม Brown + สายลม',
        brainwave: 'smr',
        brainwaveVolume: 0.30,
        channels: { rain: 0.0, brown: 0.65, wind: 0.28, fire: 0.0, stream: 0.0, pad: 0.20 }
      },
      {
        id: 'forest-stream',
        name: '🌿 ธรรมชาติริมลำธาร',
        subtitle: 'Alpha 10Hz + ลำธาร + ลมใบไม้',
        brainwave: 'alpha',
        brainwaveVolume: 0.24,
        channels: { rain: 0.0, brown: 0.08, wind: 0.38, fire: 0.0, stream: 0.50, pad: 0.22 }
      },
      {
        id: 'night-review',
        name: '🌙 ทบทวนความจำก่อนนอน',
        subtitle: 'Theta 6Hz + เตาผิงอุ่น + Zen Pad',
        brainwave: 'theta',
        brainwaveVolume: 0.25,
        channels: { rain: 0.18, brown: 0.14, wind: 0.0, fire: 0.36, stream: 0.0, pad: 0.42 }
      },
      {
        id: 'exam-recall',
        name: '⚡ ทวนข้อสอบเร่งด่วน',
        subtitle: 'Gamma 40Hz + Brown Noise + ฝนเบาๆ',
        brainwave: 'gamma',
        brainwaveVolume: 0.24,
        channels: { rain: 0.25, brown: 0.48, wind: 0.0, fire: 0.0, stream: 0.0, pad: 0.18 }
      }
    ];
  }

  async init() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') {
        await this.ctx.resume();
      }
      return;
    }

    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) {
      console.warn('Web Audio API is not supported in this browser.');
      return;
    }

    this.ctx = new AudioCtx();

    // Master chain with gentle compressor/limiter for ear safety
    const limiter = this.ctx.createDynamicsCompressor();
    limiter.threshold.setValueAtTime(-6, this.ctx.currentTime);
    limiter.knee.setValueAtTime(12, this.ctx.currentTime);
    limiter.ratio.setValueAtTime(6, this.ctx.currentTime);
    limiter.attack.setValueAtTime(0.01, this.ctx.currentTime);
    limiter.release.setValueAtTime(0.25, this.ctx.currentTime);

    this.analyser = this.ctx.createAnalyser();
    this.analyser.fftSize = 128;
    this.analyser.smoothingTimeConstant = 0.88;

    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.setValueAtTime(0.0001, this.ctx.currentTime);

    this.soundscapeBus = this.ctx.createGain();
    this.soundscapeBus.gain.setValueAtTime(1.0, this.ctx.currentTime);

    this.brainwaveBus = this.ctx.createGain();
    this.brainwaveBus.gain.setValueAtTime(this.brainwaveVolume, this.ctx.currentTime);

    this.soundscapeBus.connect(this.masterGain);
    this.brainwaveBus.connect(this.masterGain);
    this.masterGain.connect(limiter);
    limiter.connect(this.analyser);
    this.analyser.connect(this.ctx.destination);

    // Unlock iOS Safari audio cleanly
    const unlockBuf = this.ctx.createBuffer(1, 1, 22050);
    const unlockSrc = this.ctx.createBufferSource();
    unlockSrc.buffer = unlockBuf;
    unlockSrc.connect(this.ctx.destination);
    unlockSrc.start(0);

    // Pre-generate seamless crossfaded noise & crackle buffers
    this._generateBuffers();
    this._setupAmbientChannels();
    this._rebuildBrainwaveNodes();

    if (this.ctx.state === 'suspended') {
      await this.ctx.resume();
    }
  }

  /**
   * Generates seamless stereo crossfaded buffers so looping never clicks
   */
  _generateBuffers() {
    const sr = this.ctx.sampleRate;
    const duration = 8; // 8 seconds
    const length = sr * duration;
    const fadeSamples = Math.floor(sr * 0.35);

    // 1. Seamless Stereo Pink Noise
    const pinkBuf = this.ctx.createBuffer(2, length, sr);
    for (let ch = 0; ch < 2; ch++) {
      const data = pinkBuf.getChannelData(ch);
      const raw = new Float32Array(length + fadeSamples);
      let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
      for (let i = 0; i < raw.length; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.99886 * b0 + white * 0.0555179;
        b1 = 0.99332 * b1 + white * 0.0750759;
        b2 = 0.96900 * b2 + white * 0.1538520;
        b3 = 0.86650 * b3 + white * 0.3104856;
        b4 = 0.55000 * b4 + white * 0.5329522;
        b5 = -0.7616 * b5 - white * 0.0168980;
        raw[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.045;
        b6 = white * 0.115926;
      }
      for (let i = 0; i < length; i++) {
        if (i < fadeSamples) {
          const t = i / fadeSamples;
          data[i] = raw[i + fadeSamples] * t + raw[i + length] * (1 - t);
        } else {
          data[i] = raw[i + fadeSamples];
        }
      }
    }
    this.buffers.pink = pinkBuf;

    // 2. Seamless Stereo Brown Noise
    const brownBuf = this.ctx.createBuffer(2, length, sr);
    for (let ch = 0; ch < 2; ch++) {
      const data = brownBuf.getChannelData(ch);
      const raw = new Float32Array(length + fadeSamples);
      let lastOut = 0;
      for (let i = 0; i < raw.length; i++) {
        const white = Math.random() * 2 - 1;
        lastOut = (lastOut + 0.022 * white) / 1.022;
        raw[i] = lastOut * 2.6;
      }
      for (let i = 0; i < length; i++) {
        if (i < fadeSamples) {
          const t = i / fadeSamples;
          data[i] = raw[i + fadeSamples] * t + raw[i + length] * (1 - t);
        } else {
          data[i] = raw[i + fadeSamples];
        }
      }
    }
    this.buffers.brown = brownBuf;

    // 3. Seamless Cozy Fireplace Crackle + Hearth Texture (10s stereo)
    const fireLen = sr * 10;
    const fireBuf = this.ctx.createBuffer(2, fireLen, sr);
    const L = fireBuf.getChannelData(0);
    const R = fireBuf.getChannelData(1);

    // Low warm hearth bed
    let hearthL = 0, hearthR = 0;
    for (let i = 0; i < fireLen; i++) {
      hearthL = (hearthL + 0.015 * (Math.random() * 2 - 1)) / 1.015;
      hearthR = (hearthR + 0.015 * (Math.random() * 2 - 1)) / 1.015;
      L[i] = hearthL * 0.85;
      R[i] = hearthR * 0.85;
    }

    // Add gentle wood crackles & warm ember pops
    const numCrackles = 85;
    for (let c = 0; c < numCrackles; c++) {
      const start = Math.floor(Math.random() * (fireLen - sr * 0.08));
      const durSamples = Math.floor(sr * (0.003 + Math.random() * 0.016));
      const amp = 0.08 + Math.random() * 0.24;
      const pan = 0.25 + Math.random() * 0.5;
      const toneFreq = 500 + Math.random() * 1700;
      for (let j = 0; j < durSamples; j++) {
        const env = Math.exp(-j / (durSamples * 0.28));
        const burst = ((Math.random() * 2 - 1) * 0.65 + Math.sin((2 * Math.PI * toneFreq * j) / sr) * 0.35) * amp * env;
        L[start + j] += burst * (1 - pan * 0.5);
        R[start + j] += burst * (0.5 + pan * 0.5);
      }
    }
    // Crossfade edges of fireBuf cleanly
    for (let i = 0; i < fadeSamples; i++) {
      const s = Math.sin((i / fadeSamples) * (Math.PI / 2));
      L[i] *= s;
      R[i] *= s;
      L[fireLen - 1 - i] *= s;
      R[fireLen - 1 - i] *= s;
    }
    this.buffers.fire = fireBuf;
  }

  _createLoopSource(buffer) {
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    src.loop = true;
    src.start(0);
    return src;
  }

  _setupAmbientChannels() {
    const now = this.ctx.currentTime;

    // 1. RAIN (เสียงฝนตกพรำริมหน้าต่าง)
    {
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(this.channelLevels.rain, now);

      const src = this._createLoopSource(this.buffers.pink);
      const hp = this.ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.setValueAtTime(180, now);

      const lp = this.ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(2900, now);
      lp.Q.setValueAtTime(0.5, now);

      // Gentle rain intensity swell LFO
      const swellGain = this.ctx.createGain();
      swellGain.gain.setValueAtTime(0.88, now);
      const lfo = this.ctx.createOscillator();
      lfo.type = 'sine';
      lfo.frequency.setValueAtTime(0.09, now);
      const lfoDepth = this.ctx.createGain();
      lfoDepth.gain.setValueAtTime(0.12, now);
      lfo.connect(lfoDepth);
      lfoDepth.connect(swellGain.gain);
      lfo.start(now);

      src.connect(hp);
      hp.connect(lp);
      lp.connect(swellGain);
      swellGain.connect(gain);
      gain.connect(this.soundscapeBus);

      this.channels.rain = { gain };
    }

    // 2. BROWN NOISE (คลื่นเสียงทุ้มตัดรบกวน)
    {
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(this.channelLevels.brown, now);

      const src = this._createLoopSource(this.buffers.brown);
      const lp = this.ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(420, now);
      lp.Q.setValueAtTime(0.55, now);

      src.connect(lp);
      lp.connect(gain);
      gain.connect(this.soundscapeBus);

      this.channels.brown = { gain };
    }

    // 3. FOREST BREEZE (สายลมพัดใบไม้)
    {
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(this.channelLevels.wind, now);

      const src = this._createLoopSource(this.buffers.pink);
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(440, now);
      bp.Q.setValueAtTime(1.45, now);

      const lp = this.ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(1400, now);

      // Slow organic wind sweep LFO
      const lfo = this.ctx.createOscillator();
      lfo.type = 'sine';
      lfo.frequency.setValueAtTime(0.075, now);
      const lfoGain = this.ctx.createGain();
      lfoGain.gain.setValueAtTime(210, now);
      lfo.connect(lfoGain);
      lfoGain.connect(bp.frequency);
      lfo.start(now);

      src.connect(bp);
      bp.connect(lp);
      lp.connect(gain);
      gain.connect(this.soundscapeBus);

      this.channels.wind = { gain };
    }

    // 4. COZY FIREPLACE (เตาผิงไฟอุ่นในห้องสมุด)
    {
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(this.channelLevels.fire, now);

      const src = this._createLoopSource(this.buffers.fire);
      const lp = this.ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(2800, now);

      const shelf = this.ctx.createBiquadFilter();
      shelf.type = 'lowshelf';
      shelf.frequency.setValueAtTime(200, now);
      shelf.gain.setValueAtTime(4, now);

      src.connect(shelf);
      shelf.connect(lp);
      lp.connect(gain);
      gain.connect(this.soundscapeBus);

      this.channels.fire = { gain };
    }

    // 5. GENTLE STREAM (ลำธารน้ำไหล)
    {
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(this.channelLevels.stream, now);

      const src = this._createLoopSource(this.buffers.pink);
      const bp1 = this.ctx.createBiquadFilter();
      bp1.type = 'bandpass';
      bp1.frequency.setValueAtTime(620, now);
      bp1.Q.setValueAtTime(1.2, now);

      const bp2 = this.ctx.createBiquadFilter();
      bp2.type = 'bandpass';
      bp2.frequency.setValueAtTime(1180, now);
      bp2.Q.setValueAtTime(1.5, now);

      const lfo1 = this.ctx.createOscillator();
      lfo1.frequency.setValueAtTime(0.24, now);
      const lfo1Gain = this.ctx.createGain();
      lfo1Gain.gain.setValueAtTime(140, now);
      lfo1.connect(lfo1Gain);
      lfo1Gain.connect(bp1.frequency);
      lfo1.start(now);

      const lfo2 = this.ctx.createOscillator();
      lfo2.frequency.setValueAtTime(0.39, now);
      const lfo2Gain = this.ctx.createGain();
      lfo2Gain.gain.setValueAtTime(220, now);
      lfo2.connect(lfo2Gain);
      lfo2Gain.connect(bp2.frequency);
      lfo2.start(now);

      const mix = this.ctx.createGain();
      mix.gain.setValueAtTime(0.65, now);

      src.connect(bp1);
      src.connect(bp2);
      bp1.connect(mix);
      bp2.connect(mix);
      mix.connect(gain);
      gain.connect(this.soundscapeBus);

      this.channels.stream = { gain };
    }

    // 6. ZEN AMBIENT PAD (ดนตรีบรรเลงคลอสมาธิ Fmaj9 Warm Drone)
    {
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(this.channelLevels.pad, now);

      const padFilter = this.ctx.createBiquadFilter();
      padFilter.type = 'lowpass';
      padFilter.frequency.setValueAtTime(560, now);
      padFilter.Q.setValueAtTime(0.7, now);

      // Slow breathing filter modulation
      const filterLfo = this.ctx.createOscillator();
      filterLfo.type = 'sine';
      filterLfo.frequency.setValueAtTime(0.055, now);
      const filterLfoGain = this.ctx.createGain();
      filterLfoGain.gain.setValueAtTime(160, now);
      filterLfo.connect(filterLfoGain);
      filterLfoGain.connect(padFilter.frequency);
      filterLfo.start(now);

      // Peaceful Fadd9 chord frequencies (warm, non-intrusive)
      const notes = [
        { freq: 87.31, type: 'sine', amp: 0.24, pan: 0 },     // F2
        { freq: 130.81, type: 'sine', amp: 0.20, pan: -0.35 }, // C3
        { freq: 174.61, type: 'triangle', amp: 0.14, pan: 0.35 }, // F3
        { freq: 220.00, type: 'sine', amp: 0.12, pan: -0.5 }, // A3
        { freq: 261.63, type: 'sine', amp: 0.10, pan: 0.5 },  // C4
        { freq: 392.00, type: 'sine', amp: 0.06, pan: 0.15 }  // G4
      ];

      notes.forEach((n, idx) => {
        const osc = this.ctx.createOscillator();
        osc.type = n.type;
        osc.frequency.setValueAtTime(n.freq, now);
        osc.detune.setValueAtTime((idx % 2 === 0 ? 1 : -1) * 3.5, now);

        const voiceGain = this.ctx.createGain();
        voiceGain.gain.setValueAtTime(n.amp, now);

        // Individual slow shimmer per voice
        const vLfo = this.ctx.createOscillator();
        vLfo.frequency.setValueAtTime(0.04 + idx * 0.017, now);
        const vLfoDepth = this.ctx.createGain();
        vLfoDepth.gain.setValueAtTime(n.amp * 0.25, now);
        vLfo.connect(vLfoDepth);
        vLfoDepth.connect(voiceGain.gain);
        vLfo.start(now);

        if (this.ctx.createStereoPanner) {
          const panner = this.ctx.createStereoPanner();
          panner.pan.setValueAtTime(n.pan, now);
          osc.connect(voiceGain);
          voiceGain.connect(panner);
          panner.connect(padFilter);
        } else {
          osc.connect(voiceGain);
          voiceGain.connect(padFilter);
        }
        osc.start(now);
      });

      padFilter.connect(gain);
      gain.connect(this.soundscapeBus);

      this.channels.pad = { gain };
    }
  }

  _teardownBrainwaveNodes() {
    if (!this.brainwaveNodes || !this.ctx) return;
    const now = this.ctx.currentTime;
    const nodes = this.brainwaveNodes;
    this.brainwaveNodes = null;

    try {
      nodes.envGain.gain.cancelScheduledValues(now);
      nodes.envGain.gain.setValueAtTime(nodes.envGain.gain.value, now);
      nodes.envGain.gain.linearRampToValueAtTime(0.0001, now + 0.25);
      setTimeout(() => {
        nodes.oscillators.forEach((o) => {
          try { o.stop(); o.disconnect(); } catch (_) {}
        });
        try { nodes.envGain.disconnect(); } catch (_) {}
      }, 300);
    } catch (_) {}
  }

  _rebuildBrainwaveNodes() {
    if (!this.ctx) return;
    this._teardownBrainwaveNodes();

    const profile = ReadFlowAudioEngine.BRAINWAVE_PROFILES[this.brainwaveType];
    if (!profile || profile.id === 'off') return;

    const now = this.ctx.currentTime;
    const envGain = this.ctx.createGain();
    envGain.gain.setValueAtTime(0.0001, now);
    envGain.gain.linearRampToValueAtTime(0.32, now + 0.45);
    envGain.connect(this.brainwaveBus);

    const oscillators = [];

    if (this.outputMode === 'binaural') {
      // Pure Stereo Binaural Beat: Left = carrier - hz/2, Right = carrier + hz/2
      const leftFreq = profile.carrier - profile.hz / 2;
      const rightFreq = profile.carrier + profile.hz / 2;

      const oscL = this.ctx.createOscillator();
      oscL.type = 'sine';
      oscL.frequency.setValueAtTime(leftFreq, now);

      const oscR = this.ctx.createOscillator();
      oscR.type = 'sine';
      oscR.frequency.setValueAtTime(rightFreq, now);

      const merger = this.ctx.createChannelMerger(2);
      const gainL = this.ctx.createGain();
      const gainR = this.ctx.createGain();
      gainL.gain.setValueAtTime(0.5, now);
      gainR.gain.setValueAtTime(0.5, now);

      oscL.connect(gainL);
      oscR.connect(gainR);
      gainL.connect(merger, 0, 0);
      gainR.connect(merger, 0, 1);
      merger.connect(envGain);

      oscL.start(now);
      oscR.start(now);
      oscillators.push(oscL, oscR);
    } else {
      // Gentle Isochronic Tone for Speakers: Smooth sine-wave amplitude modulation
      const carrier = this.ctx.createOscillator();
      carrier.type = 'sine';
      carrier.frequency.setValueAtTime(profile.carrier, now);

      // Add subtle octave warmth
      const sub = this.ctx.createOscillator();
      sub.type = 'sine';
      sub.frequency.setValueAtTime(profile.carrier * 0.5, now);
      const subGain = this.ctx.createGain();
      subGain.gain.setValueAtTime(0.18, now);

      const modGain = this.ctx.createGain();
      modGain.gain.setValueAtTime(0.65, now);

      const pulseLfo = this.ctx.createOscillator();
      pulseLfo.type = 'sine';
      pulseLfo.frequency.setValueAtTime(profile.hz, now);

      const pulseDepth = this.ctx.createGain();
      pulseDepth.gain.setValueAtTime(0.32, now);

      pulseLfo.connect(pulseDepth);
      pulseDepth.connect(modGain.gain);

      carrier.connect(modGain);
      sub.connect(subGain);
      subGain.connect(modGain);
      modGain.connect(envGain);

      carrier.start(now);
      sub.start(now);
      pulseLfo.start(now);
      oscillators.push(carrier, sub, pulseLfo);
    }

    this.brainwaveNodes = { envGain, oscillators };
  }

  async play() {
    await this.init();
    if (!this.ctx) return;
    this.isPlaying = true;
    this._applyMasterGain(0.55);
  }

  pause() {
    this.isPlaying = false;
    if (!this.ctx) return;
    this._applyMasterGain(0.45);
  }

  async togglePlay() {
    if (this.isPlaying) {
      this.pause();
    } else {
      await this.play();
    }
    return this.isPlaying;
  }

  setMuted(muted) {
    this.isMuted = Boolean(muted);
    this._applyMasterGain(0.2);
  }

  setMasterVolume(vol) {
    this.masterVolume = Math.max(0, Math.min(1, Number(vol)));
    this._applyMasterGain(0.12);
  }

  setDucking(isDucked) {
    this.duckMultiplier = isDucked ? 0.38 : 1.0;
    this._applyMasterGain(0.8);
  }

  _applyMasterGain(rampSec = 0.2) {
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const target = (this.isPlaying && !this.isMuted)
      ? Math.max(0.0001, this.masterVolume * this.duckMultiplier)
      : 0.0001;

    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setValueAtTime(this.masterGain.gain.value, now);
    this.masterGain.gain.linearRampToValueAtTime(target, now + rampSec);
  }

  setChannelLevel(channelId, value) {
    const level = Math.max(0, Math.min(1, Number(value)));
    this.channelLevels[channelId] = level;
    if (this.ctx && this.channels[channelId]) {
      const now = this.ctx.currentTime;
      const g = this.channels[channelId].gain.gain;
      g.cancelScheduledValues(now);
      g.setValueAtTime(g.value, now);
      g.linearRampToValueAtTime(level, now + 0.12);
    }
  }

  setBrainwaveType(type) {
    if (!ReadFlowAudioEngine.BRAINWAVE_PROFILES[type]) return;
    this.brainwaveType = type;
    if (this.ctx) {
      this._rebuildBrainwaveNodes();
    }
  }

  setOutputMode(mode) {
    this.outputMode = mode === 'isochronic' ? 'isochronic' : 'binaural';
    if (this.ctx) {
      this._rebuildBrainwaveNodes();
    }
  }

  setBrainwaveVolume(vol) {
    this.brainwaveVolume = Math.max(0, Math.min(1, Number(vol)));
    if (this.ctx && this.brainwaveBus) {
      const now = this.ctx.currentTime;
      this.brainwaveBus.gain.cancelScheduledValues(now);
      this.brainwaveBus.gain.setValueAtTime(this.brainwaveBus.gain.value, now);
      this.brainwaveBus.gain.linearRampToValueAtTime(this.brainwaveVolume, now + 0.12);
    }
  }

  applyPreset(preset) {
    if (!preset) return;
    this.setBrainwaveType(preset.brainwave || 'alpha');
    if (typeof preset.brainwaveVolume === 'number') {
      this.setBrainwaveVolume(preset.brainwaveVolume);
    }
    if (preset.channels) {
      Object.keys(this.channelLevels).forEach((ch) => {
        const val = typeof preset.channels[ch] === 'number' ? preset.channels[ch] : 0;
        this.setChannelLevel(ch, val);
      });
    }
  }

  /**
   * Synthesizes a peaceful Tibetan Singing Bowl / Zen Harmonic Chime
   * @param {'start'|'break'|'focus'} kind
   */
  async playChime(kind = 'break') {
    await this.init();
    if (!this.ctx || this.isMuted) return;

    const now = this.ctx.currentTime;
    const chimeMaster = this.ctx.createGain();
    chimeMaster.gain.setValueAtTime(0.45, now);
    chimeMaster.connect(this.ctx.destination);

    const playTone = (freq, startOffset, duration, amp) => {
      const t0 = now + startOffset;
      const osc = this.ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t0);

      const env = this.ctx.createGain();
      env.gain.setValueAtTime(0.0001, t0);
      env.gain.linearRampToValueAtTime(amp, t0 + 0.045);
      env.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);

      osc.connect(env);
      env.connect(chimeMaster);
      osc.start(t0);
      osc.stop(t0 + duration + 0.05);
    };

    if (kind === 'break') {
      // Warm Tibetan Singing Bowl (peaceful transition to rest)
      playTone(256, 0, 4.2, 0.34);
      playTone(257.5, 0, 3.8, 0.14); // Subtle organic shimmer beat
      playTone(512, 0.02, 3.2, 0.16);
      playTone(768, 0.04, 2.2, 0.07);
    } else if (kind === 'focus') {
      // Clear uplifting two-note invitation back to reading
      playTone(432, 0, 2.2, 0.24);
      playTone(864, 0, 1.4, 0.08);
      playTone(540, 0.32, 2.8, 0.26);
      playTone(1080, 0.32, 1.8, 0.08);
    } else {
      // Gentle single focus start bell
      playTone(528, 0, 2.4, 0.22);
      playTone(792, 0.02, 1.6, 0.09);
    }
  }

  /**
   * Returns smoothed 0..1 audio energy level for ambient UI aura animation
   */
  getEnergyLevel() {
    if (!this.ctx || !this.analyser || !this.isPlaying || this.isMuted) return 0;
    const arr = new Uint8Array(this.analyser.frequencyBinCount);
    this.analyser.getByteFrequencyData(arr);
    let sum = 0;
    for (let i = 0; i < arr.length; i++) {
      sum += arr[i];
    }
    return Math.min(1, sum / (arr.length * 140));
  }
}

window.ReadFlowAudioEngine = ReadFlowAudioEngine;
