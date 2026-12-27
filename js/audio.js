// Procedural Web Audio Soundscape: Cold Rain, Umbrella/Arcade Acoustics, Wind, Footsteps, 7-11 Chime & Lo-fi Radio
window.XZ = window.XZ || {};

XZ.createAudio = function () {
  let ctx = null;
  let initialized = false;
  let rainFilter = null;
  let rainGain = null;
  let umbrellaGain = null;
  let windGain = null;
  let windFilter = null;
  let trafficGain = null;
  let radioEnabled = false;
  let radioInterval = null;
  let chordStep = 0;

  // Create looping pink-ish noise buffer
  function createNoiseBuffer(audioCtx, seconds, pink) {
    const len = audioCtx.sampleRate * seconds;
    const buf = audioCtx.createBuffer(1, len, audioCtx.sampleRate);
    const data = buf.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      if (pink) {
        b0 = 0.997 * b0 + white * 0.029;
        b1 = 0.985 * b1 + white * 0.032;
        b2 = 0.950 * b2 + white * 0.048;
        data[i] = (b0 + b1 + b2 + white * 0.12) * 0.55;
      } else {
        data[i] = white * 0.4;
      }
    }
    return buf;
  }

  function init() {
    if (initialized) {
      if (ctx && ctx.state === 'suspended') ctx.resume();
      return;
    }
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;

    ctx = new AudioCtx();
    initialized = true;

    const pinkBuf = createNoiseBuffer(ctx, 4, true);
    const whiteBuf = createNoiseBuffer(ctx, 3, false);

    // 1. Main Continuous Rain Layer
    const rainSrc = ctx.createBufferSource();
    rainSrc.buffer = pinkBuf;
    rainSrc.loop = true;
    rainFilter = ctx.createBiquadFilter();
    rainFilter.type = 'lowpass';
    rainFilter.frequency.value = 1750;
    rainGain = ctx.createGain();
    rainGain.gain.value = 0.24;
    rainSrc.connect(rainFilter);
    rainFilter.connect(rainGain);
    rainGain.connect(ctx.destination);
    rainSrc.start();

    // 2. Plastic Umbrella Canopy Rain Patter Layer (bandpass high-mid crispness)
    const umbSrc = ctx.createBufferSource();
    umbSrc.buffer = whiteBuf;
    umbSrc.loop = true;
    const umbFilter = ctx.createBiquadFilter();
    umbFilter.type = 'bandpass';
    umbFilter.frequency.value = 2600;
    umbFilter.Q.value = 1.1;
    umbrellaGain = ctx.createGain();
    umbrellaGain.gain.value = 0.06;
    umbSrc.connect(umbFilter);
    umbFilter.connect(umbrellaGain);
    umbrellaGain.connect(ctx.destination);
    umbSrc.start();

    // 3. Cold Northeast Monsoon Wind Layer
    const windSrc = ctx.createBufferSource();
    windSrc.buffer = pinkBuf;
    windSrc.loop = true;
    windFilter = ctx.createBiquadFilter();
    windFilter.type = 'bandpass';
    windFilter.frequency.value = 240;
    windFilter.Q.value = 2.6;
    windGain = ctx.createGain();
    windGain.gain.value = 0.14;
    windSrc.connect(windFilter);
    windFilter.connect(windGain);
    windGain.connect(ctx.destination);
    windSrc.start();

    // 4. Wet Tire Traffic Whoosh Layer (modulated by distance to nearest vehicle)
    const trafSrc = ctx.createBufferSource();
    trafSrc.buffer = pinkBuf;
    trafSrc.loop = true;
    const trafFilter = ctx.createBiquadFilter();
    trafFilter.type = 'bandpass';
    trafFilter.frequency.value = 620;
    trafFilter.Q.value = 0.9;
    trafficGain = ctx.createGain();
    trafficGain.gain.value = 0.01;
    trafSrc.connect(trafFilter);
    trafFilter.connect(trafficGain);
    trafficGain.connect(ctx.destination);
    trafSrc.start();
  }

  function updateAmbience(player, weatherState, nearestVehicleDist) {
    if (!initialized || !ctx) return;
    const now = ctx.currentTime;

    const rain = weatherState ? weatherState.rain : 0.4;
    const wind = weatherState ? weatherState.wind : 0.35;
    const windGust = weatherState ? weatherState.windGust : 0.4;

    // Acoustic transition: sheltered under 騎樓 arcade vs under umbrella vs bare rain
    const targetFreq = player.inShelter
      ? 520 + rain * 160
      : player.umbrellaOpen
        ? 1450 + rain * 520
        : 2100 + rain * 900;
    const targetRainVol = rain <= 0.01
      ? 0.0005
      : (player.inShelter ? 0.05 + rain * 0.16 : 0.08 + rain * 0.28);
    const targetUmbVol = !player.inShelter && player.umbrellaOpen && rain > 0.02
      ? 0.015 + rain * 0.065
      : 0.0005;

    rainFilter.frequency.setTargetAtTime(targetFreq, now, 0.25);
    rainGain.gain.setTargetAtTime(targetRainVol, now, 0.25);
    umbrellaGain.gain.setTargetAtTime(targetUmbVol, now, 0.22);

    // Wind roar scales from whisper breeze (clear) up to howling typhoon gale!
    const shelterMul = player.inShelter ? 0.38 : 1.0;
    const windVol = (0.015 + wind * wind * 0.34) * (0.65 + windGust * 0.5) * shelterMul;
    windGain.gain.setTargetAtTime(windVol, now, 0.3);
    windFilter.frequency.setTargetAtTime(150 + wind * 240 + windGust * 140, now, 0.35);

    // Passing traffic wet-tire hiss
    const proximity = Math.max(0, 1 - nearestVehicleDist / 38);
    trafficGain.gain.setTargetAtTime(proximity * proximity * (0.07 + rain * 0.12), now, 0.15);
  }

  // Procedural Rolling Thunder (distant boom + crackle decay!)
  function playThunder(intensity) {
    if (!initialized || !ctx) return;
    const now = ctx.currentTime;
    const amp = Math.min(1, intensity || 0.8);
    const dur = 3.2;
    const buf = createNoiseBuffer(ctx, dur, true);

    const src = ctx.createBufferSource();
    src.buffer = buf;

    const filt = ctx.createBiquadFilter();
    filt.type = 'lowpass';
    filt.frequency.setValueAtTime(380 * amp + 140, now);
    filt.frequency.exponentialRampToValueAtTime(68, now + dur);

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.42 * amp, now + 0.08);
    g.gain.linearRampToValueAtTime(0.24 * amp, now + 0.45);
    g.gain.linearRampToValueAtTime(0.32 * amp, now + 0.78);
    g.gain.exponentialRampToValueAtTime(0.001, now + dur);

    src.connect(filt);
    filt.connect(g);
    g.connect(ctx.destination);
    src.start(now);
    src.stop(now + dur + 0.05);
  }

  // Wet puddle footstep vs crisp dry ground/arcade footstep
  function playFootstep(inShelter, isRunning, isWetGround) {
    if (!initialized || !ctx) return;
    const now = ctx.currentTime;
    const wet = Boolean(isWetGround) && !inShelter;
    const dur = wet ? 0.085 : 0.045;
    const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * dur), ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) {
      const env = Math.pow(1 - i / d.length, 2.2);
      d[i] = (Math.random() * 2 - 1) * env;
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;

    const filt = ctx.createBiquadFilter();
    filt.type = 'bandpass';
    filt.frequency.value = wet ? 1950 + Math.random() * 450 : 820 + Math.random() * 180;
    filt.Q.value = wet ? 1.0 : 2.4;

    const gain = ctx.createGain();
    gain.gain.value = (isRunning ? 0.16 : 0.1) * (wet ? 1.0 : 0.72);

    src.connect(filt);
    filt.connect(gain);
    gain.connect(ctx.destination);
    src.start(now);
  }

  // Umbrella open/close rustle
  function playUmbrellaToggle(isOpen) {
    if (!initialized || !ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(isOpen ? 260 : 480, now);
    osc.frequency.exponentialRampToValueAtTime(isOpen ? 560 : 210, now + 0.11);
    g.gain.setValueAtTime(0.08, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.14);
  }

  // Classic Taiwanese Convenience Store 7-ELEVEN Doorbell Chime ("叮咚！")
  function play711Chime() {
    if (!initialized || !ctx) return;
    const now = ctx.currentTime;
    const notes = [
      { f: 784, t: 0, d: 0.24 },     // G5
      { f: 659.25, t: 0.2, d: 0.34 }, // E5
    ];
    notes.forEach((n) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(n.f, now + n.t);
      g.gain.setValueAtTime(0.001, now + n.t);
      g.gain.linearRampToValueAtTime(0.14, now + n.t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, now + n.t + n.d);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(now + n.t);
      osc.stop(now + n.t + n.d + 0.02);
    });
  }

  // Gentle cat meow
  function playCatMeow() {
    if (!initialized || !ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.linearRampToValueAtTime(760, now + 0.14);
    osc.frequency.exponentialRampToValueAtTime(460, now + 0.42);
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.1, now + 0.06);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.44);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.46);
  }

  // Soft warm chime for buying hot food / unlocking discovery
  function playSoftChime(high) {
    if (!initialized || !ctx) return;
    const now = ctx.currentTime;
    const freqs = high ? [523.25, 659.25, 783.99] : [440, 554.37];
    freqs.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, now + idx * 0.09);
      g.gain.setValueAtTime(0.001, now + idx * 0.09);
      g.gain.linearRampToValueAtTime(0.08, now + idx * 0.09 + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.09 + 0.38);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(now + idx * 0.09);
      osc.stop(now + idx * 0.09 + 0.4);
    });
  }

  // Rainy Night Lo-fi Electric Piano Radio (89.9 FM 新莊深夜)
  const lofiChords = [
    [174.61, 220.0, 261.63, 329.63], // Fmaj7
    [164.81, 196.0, 246.94, 293.66], // Em7
    [146.83, 174.61, 220.0, 261.63, 329.63], // Dm9
    [130.81, 164.81, 196.0, 246.94], // Cmaj7
    [220.0, 261.63, 329.63, 392.0],  // Am7
    [196.0, 246.94, 293.66, 349.23], // G7
  ];

  function playLofiChord() {
    if (!initialized || !ctx || !radioEnabled) return;
    const now = ctx.currentTime;
    const notes = lofiChords[chordStep % lofiChords.length];
    chordStep++;

    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const filt = ctx.createBiquadFilter();
      const g = ctx.createGain();

      osc.type = 'triangle';
      // Slight lo-fi warm detune
      osc.frequency.setValueAtTime(freq * (1 + (Math.random() - 0.5) * 0.004), now + i * 0.06);

      filt.type = 'lowpass';
      filt.frequency.value = 820;

      const start = now + i * 0.06;
      g.gain.setValueAtTime(0.0001, start);
      g.gain.linearRampToValueAtTime(0.032, start + 0.14);
      g.gain.exponentialRampToValueAtTime(0.0008, start + 3.4);

      osc.connect(filt);
      filt.connect(g);
      g.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 3.5);
    });
  }

  function toggleRadio() {
    init();
    radioEnabled = !radioEnabled;
    if (radioEnabled) {
      playLofiChord();
      radioInterval = setInterval(playLofiChord, 3400);
    } else if (radioInterval) {
      clearInterval(radioInterval);
      radioInterval = null;
    }
    return radioEnabled;
  }

  return {
    init,
    updateAmbience,
    playThunder,
    playFootstep,
    playUmbrellaToggle,
    play711Chime,
    playCatMeow,
    playSoftChime,
    toggleRadio,
    isRadioEnabled: () => radioEnabled,
  };
};
