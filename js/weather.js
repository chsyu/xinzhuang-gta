// Dynamic Multi-Weather Engine: Clear Stars, Drizzle, Thunderstorm, Downpour, Snow, Typhoon + Free Sliders
window.XZ = window.XZ || {};

XZ.createWeather = function (scene, world) {
  const Tex = XZ.Textures;
  const presets = XZ.CONFIG.weatherPresets;
  const def = presets[XZ.CONFIG.defaultWeather || 'drizzle'];

  // Current active weather parameters (freely adjustable at runtime!)
  const state = {
    presetId: def.id,
    name: def.name,
    rain: def.rain,           // 0..1
    snow: def.snow,           // 0..1
    wind: def.wind,           // 0..1 (maps to 0..12 Beaufort scale)
    lightning: def.lightning, // 0..1
    fog: def.fog,             // 0..1
    temp: def.temp,           // -2..26 °C
    windGust: 0.4,
    flashIntensity: 0,
  };

  function applyPreset(id) {
    const p = presets[id];
    if (!p) return state;
    state.presetId = p.id;
    state.name = p.name;
    state.rain = p.rain;
    state.snow = p.snow;
    state.wind = p.wind;
    state.lightning = p.lightning;
    state.fog = p.fog;
    state.temp = p.temp;
    return state;
  }

  function setParam(key, value) {
    if (!(key in state)) return state;
    state[key] = value;
    state.presetId = 'custom';
    state.name = '自訂天氣';
    return state;
  }

  // ================= 1. CLEAR NIGHT TWINKLING STARFIELD, DETAILED MOON & WIND-DRIVEN CLOUDS =================
  const STAR_COUNT = 950;
  const starPos = new Float32Array(STAR_COUNT * 3);
  const starColors = new Float32Array(STAR_COUNT * 3);
  const starPalette = [
    [0.95, 0.97, 1.0],
    [0.82, 0.9, 1.0],
    [1.0, 0.95, 0.84],
    [0.76, 0.86, 1.0],
  ];
  for (let i = 0; i < STAR_COUNT; i++) {
    const theta = Math.random() * Math.PI * 2;
    const elev = 0.18 + Math.random() * (Math.PI * 0.31); // full sky dome overhead!
    const rad = 240;
    starPos[i * 3] = Math.cos(theta) * Math.cos(elev) * rad;
    starPos[i * 3 + 1] = Math.sin(elev) * rad + 18;
    starPos[i * 3 + 2] = Math.sin(theta) * Math.cos(elev) * rad;
    const col = starPalette[i % starPalette.length];
    const bright = 0.65 + Math.random() * 0.35;
    starColors[i * 3] = col[0] * bright;
    starColors[i * 3 + 1] = col[1] * bright;
    starColors[i * 3 + 2] = col[2] * bright;
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
  starGeo.setAttribute('color', new THREE.BufferAttribute(starColors, 3));
  const starMat = new THREE.PointsMaterial({
    size: 2.1,
    vertexColors: true,
    transparent: true,
    opacity: 0.85,
    fog: false,
    depthWrite: false,
  });
  const stars = new THREE.Points(starGeo, starMat);
  stars.frustumCulled = false;
  scene.add(stars);

  // Second brighter star layer that gently twinkles out of phase
  const BRIGHT_STARS = 180;
  const bStarPos = new Float32Array(BRIGHT_STARS * 3);
  for (let i = 0; i < BRIGHT_STARS; i++) {
    const theta = Math.random() * Math.PI * 2;
    const elev = 0.2 + Math.random() * (Math.PI * 0.3);
    const rad = 232;
    bStarPos[i * 3] = Math.cos(theta) * Math.cos(elev) * rad;
    bStarPos[i * 3 + 1] = Math.sin(elev) * rad + 20;
    bStarPos[i * 3 + 2] = Math.sin(theta) * Math.cos(elev) * rad;
  }
  const bStarGeo = new THREE.BufferGeometry();
  bStarGeo.setAttribute('position', new THREE.BufferAttribute(bStarPos, 3));
  const bStarMat = new THREE.PointsMaterial({
    map: Tex.getGlowTexture('rgba(255,252,240,1)'),
    color: 0xffffff,
    size: 4.2,
    transparent: true,
    opacity: 0.9,
    fog: false,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const brightStars = new THREE.Points(bStarGeo, bStarMat);
  brightStars.frustumCulled = false;
  scene.add(brightStars);

  // Detailed Full Moon (high in WNW sky so you see it immediately when looking up along 復興路一段!)
  const moonMat = new THREE.SpriteMaterial({
    map: Tex.getMoonTexture(),
    transparent: true,
    opacity: 0.95,
    fog: false,
    depthWrite: false,
  });
  const moonSprite = new THREE.Sprite(moonMat);
  moonSprite.scale.set(42, 42, 1);
  scene.add(moonSprite);

  // 3D Wind-Driven Night Sky Cloud Layer (46 billowing cloud sprites drifting across the sky!)
  const CLOUD_COUNT = 46;
  const cloudTex = Tex.getCloudTexture();
  const clouds = [];
  const CLOUD_SPAN = 420;
  for (let i = 0; i < CLOUD_COUNT; i++) {
    const mat = new THREE.SpriteMaterial({
      map: cloudTex,
      color: new THREE.Color(0x5b6c87),
      transparent: true,
      opacity: 0.32,
      fog: false,
      depthWrite: false,
    });
    const sp = new THREE.Sprite(mat);
    const w = 52 + (i % 6) * 18 + Math.random() * 24;
    const h = w * (0.44 + (i % 3) * 0.06);
    sp.scale.set(w, h, 1);
    scene.add(sp);
    clouds.push({
      sprite: sp,
      ox: (Math.random() - 0.5) * CLOUD_SPAN,
      oy: 68 + (i % 5) * 9 + Math.random() * 8,
      oz: (Math.random() - 0.5) * CLOUD_SPAN,
      speedMul: 0.72 + Math.random() * 0.62,
      tier: i / CLOUD_COUNT, // 0..1: lower tier always visible even in clear weather, higher tier rolls in during storms!
    });
  }

  // ================= 2. 3D WIND-SLANTED RAIN (0 .. 3200 STREAKS) =================
  const MAX_RAIN = 3200;
  const BOX_XZ = 56;
  const BOX_Y = 27;

  const rainPositions = new Float32Array(MAX_RAIN * 6);
  const rainSeeds = new Float32Array(MAX_RAIN * 3);
  for (let i = 0; i < MAX_RAIN; i++) {
    rainSeeds[i * 3] = (Math.random() - 0.5) * BOX_XZ;
    rainSeeds[i * 3 + 1] = Math.random() * BOX_Y;
    rainSeeds[i * 3 + 2] = (Math.random() - 0.5) * BOX_XZ;
  }
  const rainGeo = new THREE.BufferGeometry();
  rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPositions, 3));
  const rainMat = new THREE.LineBasicMaterial({
    color: 0xb0d0f2,
    transparent: true,
    opacity: 0.38,
    depthWrite: false,
  });
  const rainLines = new THREE.LineSegments(rainGeo, rainMat);
  rainLines.frustumCulled = false;
  scene.add(rainLines);

  // ================= 3. 3D SWIRLING SNOWFLAKES (0 .. 1800 FLAKES) =================
  const MAX_SNOW = 1800;
  const snowPositions = new Float32Array(MAX_SNOW * 3);
  const snowSeeds = new Float32Array(MAX_SNOW * 4); // x, y, z, phase
  for (let i = 0; i < MAX_SNOW; i++) {
    snowSeeds[i * 4] = (Math.random() - 0.5) * BOX_XZ;
    snowSeeds[i * 4 + 1] = Math.random() * BOX_Y;
    snowSeeds[i * 4 + 2] = (Math.random() - 0.5) * BOX_XZ;
    snowSeeds[i * 4 + 3] = Math.random() * Math.PI * 2;
  }
  const snowGeo = new THREE.BufferGeometry();
  snowGeo.setAttribute('position', new THREE.BufferAttribute(snowPositions, 3));
  const snowMat = new THREE.PointsMaterial({
    map: Tex.getGlowTexture('rgba(248,252,255,0.95)'),
    color: 0xffffff,
    size: 0.42,
    transparent: true,
    opacity: 0.88,
    depthWrite: false,
  });
  const snowPoints = new THREE.Points(snowGeo, snowMat);
  snowPoints.frustumCulled = false;
  scene.add(snowPoints);

  // ================= 4. FLYING TYPHOON LEAVES & WIND DEBRIS =================
  const MAX_LEAVES = 140;
  const leaves = [];
  const leafGeo = new THREE.PlaneGeometry(0.24, 0.14);
  const leafColors = [0x2f5438, 0x5c4b2b, 0x3b6340, 0x705832];
  for (let i = 0; i < MAX_LEAVES; i++) {
    const mat = new THREE.MeshBasicMaterial({
      color: leafColors[i % leafColors.length],
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.85,
    });
    const m = new THREE.Mesh(leafGeo, mat);
    m.visible = false;
    scene.add(m);
    leaves.push({
      mesh: m,
      ox: (Math.random() - 0.5) * 44,
      oy: 0.4 + Math.random() * 11,
      oz: (Math.random() - 0.5) * 44,
      spinX: 2 + Math.random() * 6,
      spinY: 2 + Math.random() * 6,
      phase: Math.random() * Math.PI * 2,
    });
  }

  // ================= 5. 3D LIGHTNING BOLT & SKY FLASH =================
  const lightningLight = new THREE.DirectionalLight(0xd4e8ff, 0);
  lightningLight.position.set(-40, 120, -60);
  scene.add(lightningLight);

  const BOLT_SEGS = 14;
  const boltPos = new Float32Array((BOLT_SEGS + 1) * 3);
  const boltGeo = new THREE.BufferGeometry();
  boltGeo.setAttribute('position', new THREE.BufferAttribute(boltPos, 3));
  const boltMat = new THREE.LineBasicMaterial({
    color: 0xeaf4ff,
    transparent: true,
    opacity: 0,
    fog: false,
  });
  const boltLine = new THREE.Line(boltGeo, boltMat);
  boltLine.frustumCulled = false;
  scene.add(boltLine);

  let nextLightningTimer = 4.0;
  let flashTimer = 0;
  let flashDuration = 0.38;

  function triggerLightning(player, onThunder) {
    // Generate dramatic jagged bolt in the sky ahead/around the player
    const angle = Math.random() * Math.PI * 2;
    const dist = 95 + Math.random() * 85;
    const bx = player.x + Math.cos(angle) * dist;
    const bz = player.z + Math.sin(angle) * dist;
    const arr = boltGeo.attributes.position.array;
    let curX = bx;
    let curZ = bz;
    for (let i = 0; i <= BOLT_SEGS; i++) {
      const t = i / BOLT_SEGS;
      arr[i * 3] = curX;
      arr[i * 3 + 1] = 155 * (1 - t) + 12 * t;
      arr[i * 3 + 2] = curZ;
      curX += (Math.random() - 0.5) * 14;
      curZ += (Math.random() - 0.5) * 14;
    }
    boltGeo.attributes.position.needsUpdate = true;

    flashTimer = flashDuration;
    lightningLight.position.set(bx - player.x, 120, bz - player.z);
    if (onThunder) {
      const delayMs = 350 + Math.random() * 1150;
      const intensity = 0.65 + state.lightning * 0.35;
      setTimeout(() => onThunder(intensity), delayMs);
    }
  }

  // ================= 6. WET GROUND & LAKE RIPPLE RINGS =================
  const RIPPLE_COUNT = 65;
  const ripples = [];
  const rippleGeo = new THREE.RingGeometry(0.14, 0.2, 16);
  for (let i = 0; i < RIPPLE_COUNT; i++) {
    const mat = new THREE.MeshBasicMaterial({
      color: 0x9ec8f5,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const m = new THREE.Mesh(rippleGeo, mat);
    m.rotation.x = -Math.PI / 2;
    scene.add(m);
    ripples.push({
      mesh: m,
      age: Math.random(),
      life: 0.5 + Math.random() * 0.45,
      maxScale: 1.5 + Math.random() * 1.8,
    });
  }

  // ================= 7. COLD BREATH VAPOR & STREET FOOD STEAM =================
  const vaporTex = Tex.getGlowTexture('rgba(225,240,255,0.68)');
  const vapors = [];

  function spawnVapor(x, y, z, opts) {
    const o = opts || {};
    const mat = new THREE.SpriteMaterial({
      map: vaporTex,
      transparent: true,
      opacity: o.opacity || 0.34,
      depthWrite: false,
    });
    const sp = new THREE.Sprite(mat);
    sp.position.set(x, y, z);
    const s = o.startScale || 0.35;
    sp.scale.set(s, s, 1);
    scene.add(sp);
    vapors.push({
      sprite: sp,
      vx: o.vx || 0,
      vy: o.vy || 0.45,
      vz: o.vz || 0,
      age: 0,
      life: o.life || 2.0,
      startScale: s,
      endScale: o.endScale || 1.6,
      baseOpacity: o.opacity || 0.34,
    });
  }

  // ================= 8. 2D SCREEN LENS RAINDROPS OVERLAY =================
  const lensCanvas = document.getElementById('lens-drops');
  const lensCtx = lensCanvas ? lensCanvas.getContext('2d') : null;
  const lensDrops = [];
  for (let i = 0; i < 36; i++) {
    lensDrops.push({
      x: Math.random(),
      y: Math.random(),
      r: 1.6 + Math.random() * 3.4,
      vy: 0.015 + Math.random() * 0.045,
      alpha: 0.08 + Math.random() * 0.16,
    });
  }
  function resizeLens() {
    if (!lensCanvas) return;
    lensCanvas.width = window.innerWidth;
    lensCanvas.height = window.innerHeight;
  }
  resizeLens();
  window.addEventListener('resize', resizeLens);

  let breathTimer = 1.6;
  let steamTimer = 0;
  let lensVisibility = 0.4;
  const baseSkyColor = new THREE.Color();
  const flashSkyColor = new THREE.Color(0x526b96);
  const workColor = new THREE.Color();

  function update(dt, elapsedTime, player, callbacks) {
    // Wind gust dynamics scaled smoothly by state.wind (0..1)
    const gustOsc = 0.72 + Math.sin(elapsedTime * (0.45 + state.wind * 0.9)) * 0.32 + Math.sin(elapsedTime * 1.9) * 0.16;
    const windStrength = state.wind * gustOsc;
    state.windGust = windStrength;

    // NE monsoon / typhoon horizontal velocity
    const windX = -(0.6 + windStrength * 16.5);
    const windZ = (0.4 + windStrength * 11.0);
    const px = player.x;
    const pz = player.z;
    const half = BOX_XZ * 0.5;

    // ---- Sky, Fog, Twinkling Stars, Moon & Wind-Driven Clouds ----
    const storminess = Math.min(1, state.rain * 0.85 + state.snow * 0.75 + Math.max(0, state.fog - 0.2) * 0.9);
    const clearSkyFactor = Math.max(0, 1 - storminess * 1.15);
    starMat.opacity = clearSkyFactor * (0.76 + Math.sin(elapsedTime * 1.4) * 0.14);
    bStarMat.opacity = clearSkyFactor * (0.72 + Math.cos(elapsedTime * 2.7) * 0.24);
    moonMat.opacity = Math.max(0.08, clearSkyFactor * 0.96);
    stars.position.set(px, 0, pz);
    brightStars.position.set(px, 0, pz);
    // Moon placed gracefully in WNW high sky (~34° elevation) so looking slightly up reveals it right above the park!
    moonSprite.position.set(px - 155, 118, pz - 88);

    // Update 3D Wind-Driven Clouds (faster & thicker as wind & storminess increase!)
    const cloudSpeedX = -(1.4 + state.wind * 26.0) * (0.8 + windStrength * 0.45);
    const cloudSpeedZ = (0.9 + state.wind * 17.0) * (0.8 + windStrength * 0.45);
    const cloudHalf = CLOUD_SPAN * 0.5;
    const activeCloudRatio = 0.34 + storminess * 0.66; // clear night still has wispy clouds, storms fill the sky!
    const cloudFlash = state.flashIntensity || 0;

    for (let i = 0; i < CLOUD_COUNT; i++) {
      const cl = clouds[i];
      cl.ox += cloudSpeedX * cl.speedMul * dt;
      cl.oz += cloudSpeedZ * cl.speedMul * dt;
      if (cl.ox < -cloudHalf) cl.ox += CLOUD_SPAN;
      if (cl.ox > cloudHalf) cl.ox -= CLOUD_SPAN;
      if (cl.oz < -cloudHalf) cl.oz += CLOUD_SPAN;
      if (cl.oz > cloudHalf) cl.oz -= CLOUD_SPAN;

      cl.sprite.position.set(px + cl.ox, cl.oy, pz + cl.oz);

      const vis = cl.tier <= activeCloudRatio;
      const baseOp = vis ? (0.24 + storminess * 0.52) : 0;
      cl.sprite.material.opacity += (baseOp - cl.sprite.material.opacity) * Math.min(1, dt * 2.2);
      cl.sprite.visible = cl.sprite.material.opacity > 0.01;

      if (cl.sprite.visible) {
        if (state.snow > 0.35 && state.rain < 0.25) {
          cl.sprite.material.color.setRGB(0.55 + cloudFlash * 0.35, 0.62 + cloudFlash * 0.3, 0.74 + cloudFlash * 0.25);
        } else if (storminess > 0.45) {
          cl.sprite.material.color.setRGB(0.24 + cloudFlash * 0.65, 0.28 + cloudFlash * 0.62, 0.38 + cloudFlash * 0.55);
        } else {
          // Soft moonlight-rimmed clear night clouds
          cl.sprite.material.color.setRGB(0.42 + cloudFlash * 0.45, 0.5 + cloudFlash * 0.42, 0.64 + cloudFlash * 0.35);
        }
      }
    }

    // Target fog density & sky tone (snowy nights are softer blue-grey, clear is indigo, storm is dark slate)
    const targetFogDensity = 0.0014 + state.fog * 0.0074;
    if (scene.fog) {
      scene.fog.density += (targetFogDensity - scene.fog.density) * Math.min(1, dt * 3.0);
    }

    if (state.snow > 0.35 && state.rain < 0.25) {
      baseSkyColor.setRGB(0.065, 0.095, 0.155);
    } else if (clearSkyFactor > 0.45) {
      baseSkyColor.setRGB(0.042, 0.072, 0.145);
    } else {
      baseSkyColor.setRGB(0.032, 0.052, 0.098);
    }

    // ---- Lightning & Thunder ----
    if (state.lightning > 0.05) {
      nextLightningTimer -= dt;
      if (nextLightningTimer <= 0) {
        const minGap = 2.6 + (1 - state.lightning) * 10.5;
        nextLightningTimer = minGap + Math.random() * (4.5 + (1 - state.lightning) * 8);
        triggerLightning(player, callbacks && callbacks.onThunder);
      }
    }

    if (flashTimer > 0) {
      flashTimer = Math.max(0, flashTimer - dt);
      const t = flashTimer / flashDuration;
      // Double-flicker realistic lightning pulse!
      const pulse = t > 0.65 ? (t - 0.65) / 0.35 : t > 0.32 ? 0.2 : (t / 0.32) * 0.88;
      state.flashIntensity = pulse;
      lightningLight.intensity = pulse * 3.4;
      boltMat.opacity = Math.min(1, pulse * 1.4);
      workColor.copy(baseSkyColor).lerp(flashSkyColor, pulse * 0.72);
      scene.background.copy(workColor);
      if (scene.fog) scene.fog.color.copy(workColor);
    } else {
      state.flashIntensity = 0;
      lightningLight.intensity = 0;
      boltMat.opacity = 0;
      scene.background.copy(baseSkyColor);
      if (scene.fog) scene.fog.color.copy(baseSkyColor);
    }

    // Notify world for tree swaying, wet asphalt sheen & snowy grass frosting!
    if (world && world.setWeatherVisuals) {
      world.setWeatherVisuals(elapsedTime, state);
    }

    // ---- 3D Rain Streaks ----
    const activeRain = state.rain > 0.01 ? Math.floor(state.rain * MAX_RAIN) : 0;
    rainGeo.setDrawRange(0, activeRain * 2);
    rainLines.visible = activeRain > 0;
    if (activeRain > 0) {
      const fallSpeed = 17.5 + state.rain * 10.5 + windStrength * 5.0;
      const streakTime = 0.036 + state.rain * 0.022;
      rainMat.opacity = 0.22 + state.rain * 0.3;
      const pos = rainGeo.attributes.position.array;
      for (let i = 0; i < activeRain; i++) {
        const idx = i * 3;
        let rx = rainSeeds[idx] + windX * dt;
        let ry = rainSeeds[idx + 1] - fallSpeed * dt;
        let rz = rainSeeds[idx + 2] + windZ * dt;

        if (ry < 0.1) {
          ry = BOX_Y - Math.random() * 2;
          rx = (Math.random() - 0.5) * BOX_XZ;
          rz = (Math.random() - 0.5) * BOX_XZ;
        }
        if (rx < -half) rx += BOX_XZ;
        if (rx > half) rx -= BOX_XZ;
        if (rz < -half) rz += BOX_XZ;
        if (rz > half) rz -= BOX_XZ;

        rainSeeds[idx] = rx;
        rainSeeds[idx + 1] = ry;
        rainSeeds[idx + 2] = rz;

        const wx = px + rx;
        const wz = pz + rz;
        const pIdx = i * 6;
        pos[pIdx] = wx;
        pos[pIdx + 1] = ry;
        pos[pIdx + 2] = wz;
        pos[pIdx + 3] = wx - windX * streakTime;
        pos[pIdx + 4] = ry + fallSpeed * streakTime;
        pos[pIdx + 5] = wz - windZ * streakTime;
      }
      rainGeo.attributes.position.needsUpdate = true;
    }

    // ---- 3D Swirling Snowflakes ----
    const activeSnow = state.snow > 0.01 ? Math.floor(state.snow * MAX_SNOW) : 0;
    snowGeo.setDrawRange(0, activeSnow);
    snowPoints.visible = activeSnow > 0;
    if (activeSnow > 0) {
      const snowFall = 1.65 + state.snow * 1.1;
      const sPos = snowGeo.attributes.position.array;
      for (let i = 0; i < activeSnow; i++) {
        const idx = i * 4;
        const ph = snowSeeds[idx + 3];
        let sx = snowSeeds[idx] + (windX * 0.24 + Math.sin(elapsedTime * 1.4 + ph) * 0.85) * dt;
        let sy = snowSeeds[idx + 1] - snowFall * dt;
        let sz = snowSeeds[idx + 2] + (windZ * 0.24 + Math.cos(elapsedTime * 1.2 + ph) * 0.85) * dt;

        if (sy < 0.15) {
          sy = BOX_Y - Math.random() * 2;
          sx = (Math.random() - 0.5) * BOX_XZ;
          sz = (Math.random() - 0.5) * BOX_XZ;
        }
        if (sx < -half) sx += BOX_XZ;
        if (sx > half) sx -= BOX_XZ;
        if (sz < -half) sz += BOX_XZ;
        if (sz > half) sz -= BOX_XZ;

        snowSeeds[idx] = sx;
        snowSeeds[idx + 1] = sy;
        snowSeeds[idx + 2] = sz;

        sPos[i * 3] = px + sx;
        sPos[i * 3 + 1] = sy;
        sPos[i * 3 + 2] = pz + sz;
      }
      snowGeo.attributes.position.needsUpdate = true;
    }

    // ---- Flying Typhoon Leaves & Wind Debris (when wind > 0.5) ----
    const leafFactor = Math.max(0, (state.wind - 0.5) / 0.5);
    const activeLeaves = Math.floor(leafFactor * MAX_LEAVES);
    for (let i = 0; i < MAX_LEAVES; i++) {
      const lf = leaves[i];
      if (i >= activeLeaves) {
        lf.mesh.visible = false;
        continue;
      }
      lf.mesh.visible = true;
      lf.ox += windX * 0.95 * dt;
      lf.oz += windZ * 0.95 * dt;
      lf.oy += Math.sin(elapsedTime * 3.5 + lf.phase) * 1.8 * dt;
      if (lf.ox < -22) lf.ox += 44;
      if (lf.ox > 22) lf.ox -= 44;
      if (lf.oz < -22) lf.oz += 44;
      if (lf.oz > 22) lf.oz -= 44;
      if (lf.oy < 0.3) lf.oy = 5.5 + Math.random() * 4;
      if (lf.oy > 12) lf.oy = 1.2;

      lf.mesh.position.set(px + lf.ox, lf.oy, pz + lf.oz);
      lf.mesh.rotation.x += lf.spinX * dt;
      lf.mesh.rotation.y += lf.spinY * dt;
    }

    // ---- Puddle & Lake Ripples ----
    const activeRipples = Math.floor(state.rain * RIPPLE_COUNT);
    for (let i = 0; i < RIPPLE_COUNT; i++) {
      const rp = ripples[i];
      if (i >= activeRipples) {
        rp.mesh.material.opacity = 0;
        continue;
      }
      rp.age += dt;
      if (rp.age >= rp.life) {
        rp.age = 0;
        const rx = px + (Math.random() - 0.5) * 34;
        const rz = pz + (Math.random() - 0.5) * 34;
        if (world.getShelterAt(rx, rz)) {
          rp.mesh.material.opacity = 0;
        } else {
          const gy = world.getGroundHeight(rx, rz);
          rp.mesh.position.set(rx, gy + 0.04, rz);
          rp.mesh.scale.set(0.2, 0.2, 1);
          rp.mesh.material.opacity = 0.42;
        }
      } else {
        const t = rp.age / rp.life;
        const sc = 0.2 + t * rp.maxScale;
        rp.mesh.scale.set(sc, sc, 1);
        rp.mesh.material.opacity = Math.max(0, (1 - t) * (0.25 + state.rain * 0.25));
      }
    }

    // ---- Cold Breath Vapor (appears below 14°C, thicker in snow!) ----
    if (state.temp <= 14) {
      breathTimer -= dt * (player.isRunning ? 1.7 : 1.0);
      if (breathTimer <= 0) {
        breathTimer = 2.4 + Math.random() * 1.4;
        const fwdX = -Math.sin(player.facingYaw);
        const fwdZ = -Math.cos(player.facingYaw);
        const coldFactor = Math.min(1, (15 - state.temp) / 14);
        spawnVapor(
          player.x + fwdX * 0.25,
          player.y + 1.52,
          player.z + fwdZ * 0.25,
          {
            vx: fwdX * 0.55 + windX * 0.06,
            vy: 0.22,
            vz: fwdZ * 0.55 + windZ * 0.06,
            startScale: 0.22,
            endScale: 0.85 + coldFactor * 0.45,
            life: 1.55,
            opacity: 0.16 + coldFactor * 0.3,
          }
        );
      }
    }

    // ---- Street Food Steam Emitters ----
    steamTimer -= dt;
    if (steamTimer <= 0) {
      steamTimer = 0.22;
      for (let i = 0; i < world.steamEmitters.length; i++) {
        const em = world.steamEmitters[i];
        const dx = em.x - px;
        const dz = em.z - pz;
        if (dx * dx + dz * dz < 65 * 65 && Math.random() < 0.65) {
          spawnVapor(
            em.x + (Math.random() - 0.5) * 1.4,
            em.y,
            em.z + (Math.random() - 0.5) * 1.4,
            {
              vx: windX * 0.08 + (Math.random() - 0.5) * 0.25,
              vy: 0.95 + Math.random() * 0.45,
              vz: windZ * 0.08 + (Math.random() - 0.5) * 0.25,
              startScale: 0.65,
              endScale: 2.8,
              life: 2.3 + Math.random() * 0.8,
              opacity: 0.22,
            }
          );
        }
      }
    }

    // Update all vapor sprites
    for (let i = vapors.length - 1; i >= 0; i--) {
      const v = vapors[i];
      v.age += dt;
      if (v.age >= v.life) {
        scene.remove(v.sprite);
        v.sprite.material.dispose();
        vapors.splice(i, 1);
        continue;
      }
      const t = v.age / v.life;
      v.sprite.position.x += v.vx * dt;
      v.sprite.position.y += v.vy * dt;
      v.sprite.position.z += v.vz * dt;
      const sc = v.startScale + (v.endScale - v.startScale) * t;
      v.sprite.scale.set(sc, sc, 1);
      const fade = t < 0.18 ? t / 0.18 : 1 - (t - 0.18) / 0.82;
      v.sprite.material.opacity = Math.max(0, fade * v.baseOpacity);
    }

    // ---- 2D Lens Raindrop Overlay (scales cleanly with state.rain!) ----
    if (lensCtx && lensCanvas) {
      const rainVis = state.rain > 0.02 ? (player.inShelter ? 0.06 : player.umbrellaOpen ? 0.45 : 0.92) * state.rain : 0;
      lensVisibility += (rainVis - lensVisibility) * Math.min(1, dt * 2.5);
      lensCtx.clearRect(0, 0, lensCanvas.width, lensCanvas.height);
      if (lensVisibility > 0.03) {
        const count = Math.ceil(lensDrops.length * Math.min(1, state.rain + 0.2));
        for (let i = 0; i < count; i++) {
          const d = lensDrops[i];
          d.y += d.vy * dt * (0.6 + windStrength * 0.9);
          d.x -= 0.008 * dt * windStrength;
          if (d.y > 1.05 || d.x < -0.05) {
            d.y = -0.05;
            d.x = Math.random() * 1.05;
          }
          const cx = d.x * lensCanvas.width;
          const cy = d.y * lensCanvas.height;
          lensCtx.beginPath();
          lensCtx.ellipse(cx, cy, d.r, d.r * 1.35, 0.08, 0, Math.PI * 2);
          lensCtx.fillStyle = `rgba(195, 222, 248, ${(d.alpha * lensVisibility).toFixed(3)})`;
          lensCtx.fill();
        }
      }
    }

    return state;
  }

  return {
    state,
    applyPreset,
    setParam,
    triggerLightning,
    update,
  };
};
