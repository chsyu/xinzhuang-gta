// Living Taiwanese NPC Crowd & Dynamic Weather-Reaction Engine
// Street shoppers, athletic track joggers, park strollers, basketball & tennis players reacting to Clear / Rain / Storm / Snow / Typhoon!
window.XZ = window.XZ || {};

XZ.createNPCs = function (scene, world) {
  const Tex = XZ.Textures;
  const npcs = [];
  const courtProps = { basketballs: [], tennisBall: null };

  // Shared materials for performance
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xe6be9e, roughness: 0.7 });
  const shoeMat = new THREE.MeshStandardMaterial({ color: 0x222730, roughness: 0.65 });
  const soleMat = new THREE.MeshStandardMaterial({ color: 0xe4e8ee, roughness: 0.7 });
  const shaftMat = new THREE.MeshStandardMaterial({ color: 0xd4dde8, metalness: 0.7, roughness: 0.3 });
  const phoneScreenMat = new THREE.MeshBasicMaterial({ color: 0xdaf0ff, fog: false });
  const phoneBodyMat = new THREE.MeshStandardMaterial({ color: 0x161920, roughness: 0.4 });
  const racketFrameMat = new THREE.MeshStandardMaterial({ color: 0x283447, metalness: 0.5, roughness: 0.35 });
  const racketMeshMat = new THREE.MeshBasicMaterial({ color: 0xe6edf5, wireframe: true });

  const coatPalette = [
    '#28384f', '#4a2c35', '#2a453b', '#3c364f', '#4d3b2b',
    '#2e343d', '#5c3c31', '#264257', '#3f4732', '#523447',
  ];
  const sportPalette = [
    '#d95338', '#2c7cc4', '#2e9e6d', '#e09b2d', '#7c4db8', '#c93c64', '#2a9cb8', '#d6d9df',
  ];
  const umbPalette = [0xd8f0ff, 0xffe28a, 0xff9fb2, 0x9ce8c9, 0x3b5c8a, 0x7a4b68, 0xe8f4ff];
  const pantsPalette = ['#1f293a', '#262b33', '#302c28', '#1b2430'];

  // Shelter target spots around the streets & park where NPCs run during heavy rain / typhoon!
  const shelterSpots = [
    // North 復興路騎樓
    { x: 54, z: -116 }, { x: 28, z: -116 }, { x: -22, z: -116 }, { x: -64, z: -116 },
    // East 中華路騎樓
    { x: 136, z: -58 }, { x: 136, z: -18 }, { x: 136, z: 26 }, { x: 136, z: 68 },
    // South 公園路騎樓
    { x: 56, z: 116 }, { x: 4, z: 116 }, { x: -22, z: 116 }, { x: -56, z: 116 },
    // West 和興街騎樓
    { x: -136, z: -48 }, { x: -136, z: -22 }, { x: -136, z: 34 },
    // Park shelters: Grandstand roof, Sports Center canopy, Pavilions, Bus shelters, Baseball awning
    { x: -24.5, z: 42 }, { x: -24.5, z: 50 }, { x: 56, z: -70 }, { x: 48, z: -2 },
    { x: 89, z: 26 }, { x: -97, z: -50 }, { x: -62, z: 68 }, { x: -14, z: -86.8 }, { x: 106.8, z: 18 },
  ];

  function findNearestShelter(x, z) {
    let best = shelterSpots[0];
    let bestD = Infinity;
    for (let i = 0; i < shelterSpots.length; i++) {
      const s = shelterSpots[i];
      const d = (s.x - x) * (s.x - x) + (s.z - z) * (s.z - z);
      if (d < bestD) {
        bestD = d;
        best = s;
      }
    }
    return best;
  }

  // ---- Build Smooth Organic Human NPC Mesh (Local forward = +Z) ----
  function buildNPCMesh(opts) {
    const { coatColor, pantsColor, isSporty, hasUmbrella, umbColor, hasRacket } = opts;
    const g = new THREE.Group();

    const headMat = new THREE.MeshStandardMaterial({
      map: Tex.createOrganicHeadTexture('#efd0b6', '#1c1d22'),
      roughness: 0.65,
    });
    const torsoMat = new THREE.MeshStandardMaterial({
      map: Tex.createParkaWrapTexture(coatColor, isSporty ? '#f2f4f8' : '#9c3a3a'),
      roughness: isSporty ? 0.65 : 0.78,
    });
    const sleeveMat = new THREE.MeshStandardMaterial({ color: coatColor, roughness: 0.78 });
    const legMat = new THREE.MeshStandardMaterial({
      map: Tex.createJeansTexture(pantsColor || '#1f293a'),
      roughness: 0.85,
    });

    // Upper body pivot (can lean forward into typhoon wind or tilt back looking at snow!)
    const upperBody = new THREE.Group();
    upperBody.position.y = 0.88;
    g.add(upperBody);

    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.185, 0.54, 14), torsoMat);
    torso.scale.set(1.14, 1.0, 0.74);
    torso.rotation.y = Math.PI; // face front +Z
    torso.position.y = 0.27;
    upperBody.add(torso);

    // Head pivot (can tilt UP to watch snowfall / stars!)
    const headPivot = new THREE.Group();
    headPivot.position.set(0, 0.58, 0);
    upperBody.add(headPivot);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.115, 16, 12), headMat);
    head.scale.set(0.95, 1.1, 1.02);
    head.rotation.y = -Math.PI / 2; // u=0.5 face points +Z!
    head.position.y = 0.15;
    headPivot.add(head);

    // Legs (Hip pivots)
    function makeLeg(sideSign) {
      const hip = new THREE.Group();
      hip.position.set(sideSign * 0.1, 0.86, 0);
      const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.06, 0.54, 6, 10), legMat);
      leg.position.y = -0.35;
      const shoe = new THREE.Mesh(new THREE.CapsuleGeometry(0.05, 0.11, 6, 8), shoeMat);
      shoe.rotation.x = Math.PI / 2;
      shoe.position.set(0, -0.71, 0.04);
      const sole = new THREE.Mesh(new THREE.CapsuleGeometry(0.052, 0.115, 6, 8), soleMat);
      sole.rotation.x = Math.PI / 2;
      sole.scale.set(1.05, 1.0, 0.3);
      sole.position.set(0, -0.75, 0.04);
      hip.add(leg, shoe, sole);
      return hip;
    }
    const legL = makeLeg(-1);
    const legR = makeLeg(1);
    g.add(legL, legR);

    // Arms (Shoulder pivots)
    function makeArm(sideSign) {
      const sh = new THREE.Group();
      sh.position.set(sideSign * 0.215, 0.48, 0);
      const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.048, 0.38, 6, 8), sleeveMat);
      arm.position.y = -0.22;
      const hand = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 8), skinMat);
      hand.position.y = -0.45;
      sh.add(arm, hand);
      return sh;
    }
    const armL = makeArm(-1);
    const armR = makeArm(1);
    upperBody.add(armL, armR);

    // Glowing Smartphone prop in Left Hand (held up during snow to take photos!)
    const phoneProp = new THREE.Group();
    phoneProp.position.set(0, -0.46, 0.05);
    const pBody = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.13, 0.015), phoneBodyMat);
    const pScr = new THREE.Mesh(new THREE.PlaneGeometry(0.06, 0.11), phoneScreenMat);
    pScr.position.z = -0.01;
    pScr.rotation.y = Math.PI;
    phoneProp.add(pBody, pScr);
    phoneProp.visible = false;
    armL.add(phoneProp);

    // Optional Tennis Racket in Right Hand
    let racketProp = null;
    if (hasRacket) {
      racketProp = new THREE.Group();
      racketProp.position.set(0, -0.46, 0.06);
      racketProp.rotation.x = Math.PI / 2;
      const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.016, 0.24, 6), phoneBodyMat);
      grip.position.y = 0.12;
      const hoop = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.014, 6, 14), racketFrameMat);
      hoop.scale.set(0.85, 1.15, 1);
      hoop.position.y = 0.39;
      const strings = new THREE.Mesh(new THREE.CircleGeometry(0.12, 10), racketMeshMat);
      strings.position.y = 0.39;
      racketProp.add(grip, hoop, strings);
      armR.add(racketProp);
    }

    // Optional Toggleable Umbrella attached to Right Hand
    let umbrellaGroup = null;
    let canopyMesh = null;
    if (hasUmbrella) {
      umbrellaGroup = new THREE.Group();
      umbrellaGroup.position.set(0, -0.44, 0.03);
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.94, 6), shaftMat);
      shaft.position.y = 0.42;
      canopyMesh = new THREE.Mesh(
        new THREE.ConeGeometry(0.76, 0.26, 12, 1, true),
        new THREE.MeshStandardMaterial({
          color: umbColor || 0xd8f0ff,
          transparent: true,
          opacity: umbColor === 0xd8f0ff || umbColor === 0xe8f4ff ? 0.42 : 0.78,
          side: THREE.DoubleSide,
          roughness: 0.2,
        })
      );
      canopyMesh.position.y = 0.86;
      umbrellaGroup.add(shaft, canopyMesh);
      umbrellaGroup.visible = false;
      armR.add(umbrellaGroup);
    }

    scene.add(g);
    return {
      group: g, upperBody, headPivot, legL, legR, armL, armR,
      umbrellaGroup, canopyMesh, phoneProp, racketProp,
    };
  }

  // Helper to create an NPC record
  function registerNPC(role, spawnX, spawnZ, config) {
    const idx = npcs.length;
    const isSporty = role === 'jogger' || role === 'basketball' || role === 'tennis';
    const hasUmbrella = config.hasUmbrella !== undefined
      ? config.hasUmbrella
      : (!isSporty && (idx % 4 !== 0)); // ~75% of pedestrians carry umbrellas, 25% dash for cover!
    const parts = buildNPCMesh({
      coatColor: isSporty ? sportPalette[idx % sportPalette.length] : coatPalette[idx % coatPalette.length],
      pantsColor: pantsPalette[idx % pantsPalette.length],
      isSporty,
      hasUmbrella,
      umbColor: umbPalette[idx % umbPalette.length],
      hasRacket: role === 'tennis',
    });

    const shelter = findNearestShelter(spawnX, spawnZ);
    // Offset shelter target slightly so sheltering people don't overlap on the exact same pixel
    const shX = shelter.x + ((idx % 5) - 2) * 0.95;
    const shZ = shelter.z + ((Math.floor(idx / 5) % 3) - 1) * 0.85;

    const npc = Object.assign({
      id: idx,
      role,
      x: spawnX,
      z: spawnZ,
      yaw: 0,
      hasUmbrella,
      braveInTyphoon: role === 'street' && (idx === 1 || idx === 6 || idx === 11),
      invertedUmbrella: role === 'street' && idx === 6, // Classic Taiwan typhoon blown-inside-out umbrella!
      snowPhotoFan: idx % 2 === 0, // Takes photos with smartphone during snow!
      hardcoreRunner: role === 'jogger' && (idx % 4 === 0), // Keeps jogging even in light drizzle!
      shelterX: shX,
      shelterZ: shZ,
      phase: Math.random() * Math.PI * 2,
      walkCycle: Math.random() * Math.PI * 2,
      flinchTimer: 0,
      parts,
    }, config);

    parts.group.position.set(spawnX, world.getGroundHeight(spawnX, spawnZ), spawnZ);
    npcs.push(npc);
    return npc;
  }

  // ================= 1. POPULATE 16 STREET SHOPPERS & STROLLERS AROUND ALL 4 ROADS =================
  const streetWalkers = [
    // 北側 復興路一段 (Both park sidewalk & shop sidewalk — right in view from spawn!)
    { x: 74, z: -85.8, axis: 'x', minV: -82, maxV: 94, dir: -1, speed: 1.5 },
    { x: 32, z: -85.8, axis: 'x', minV: -82, maxV: 94, dir: 1, speed: 1.35 },
    { x: -18, z: -85.8, axis: 'x', minV: -82, maxV: 94, dir: -1, speed: 1.6 },
    { x: 60, z: -111.2, axis: 'x', minV: -85, maxV: 88, dir: -1, speed: 1.45 },
    { x: 10, z: -111.2, axis: 'x', minV: -85, maxV: 88, dir: 1, speed: 1.3 },
    { x: -42, z: -111.2, axis: 'x', minV: -85, maxV: 88, dir: 1, speed: 1.55 },
    // 東側 中華路一段 (Bustling avenue)
    { x: 105.8, z: -50, axis: 'z', minV: -76, maxV: 76, dir: 1, speed: 1.55 },
    { x: 105.8, z: 22, axis: 'z', minV: -76, maxV: 76, dir: -1, speed: 1.4 },
    { x: 130.8, z: -36, axis: 'z', minV: -78, maxV: 76, dir: 1, speed: 1.5 },
    { x: 130.8, z: 18, axis: 'z', minV: -78, maxV: 76, dir: -1, speed: 1.35 },
    // 南側 公園路
    { x: 44, z: 85.8, axis: 'x', minV: -85, maxV: 85, dir: -1, speed: 1.4 },
    { x: -34, z: 85.8, axis: 'x', minV: -85, maxV: 85, dir: 1, speed: 1.5 },
    { x: 16, z: 111.2, axis: 'x', minV: -82, maxV: 82, dir: -1, speed: 1.45 },
    { x: -46, z: 111.2, axis: 'x', minV: -82, maxV: 82, dir: 1, speed: 1.35 },
    // 西側 和興街
    { x: -105.8, z: -20, axis: 'z', minV: -74, maxV: 74, dir: 1, speed: 1.4 },
    { x: -130.8, z: 24, axis: 'z', minV: -74, maxV: 74, dir: -1, speed: 1.45 },
  ];
  streetWalkers.forEach((w) => registerNPC('street', w.x, w.z, w));

  // ================= 2. POPULATE 8 ATHLETIC TRACK JOGGERS (新莊田徑場 6道橢圓跑道!) =================
  // Track center = (2, 46), oval half-width ~18.5..21.5m, half-length ~21.5..25m
  for (let i = 0; i < 8; i++) {
    const laneOffset = (i % 4) * 0.95;
    const rx = 17.5 + laneOffset;
    const rz = 21.2 + laneOffset;
    const angle = (i / 8) * Math.PI * 2;
    const sx = 2 + Math.cos(angle) * rx;
    const sz = 46 + Math.sin(angle) * rz;
    registerNPC('jogger', sx, sz, {
      trackCenterX: 2,
      trackCenterZ: 46,
      rx,
      rz,
      trackAngle: angle,
      runSpeed: 3.1 + (i % 3) * 0.55,
      hasUmbrella: false,
    });
  }

  // ================= 3. POPULATE 8 PARK STROLLERS (林蔭大道、陽光草坪、景觀湖木橋!) =================
  const parkStrollers = [
    // 林蔭大道 (Main E-W boulevard)
    { x: 64, z: -18, axis: 'x', minV: -88, maxV: 88, dir: -1, speed: 1.3 },
    { x: 8, z: -16.5, axis: 'x', minV: -88, maxV: 88, dir: 1, speed: 1.25 },
    { x: -46, z: -19.2, axis: 'x', minV: -88, maxV: 88, dir: 1, speed: 1.4 },
    // 景觀湖木棧拱橋 (Strolling right across the wooden bridge over the lake!)
    { x: 63.2, z: 36, axis: 'z', minV: 24, maxV: 66, dir: 1, speed: 1.1 },
    { x: 64.9, z: 56, axis: 'z', minV: 24, maxV: 66, dir: -1, speed: 1.15 },
    // 陽光草坪 & 環園步道
    { x: 30, z: -4, axis: 'z', minV: -66, maxV: 66, dir: 1, speed: 1.35 },
    { x: -34, z: 10, axis: 'z', minV: -66, maxV: 66, dir: -1, speed: 1.3 },
    { x: 4, z: -4, axis: 'x', minV: -20, maxV: 26, dir: 1, speed: 1.15 },
  ];
  parkStrollers.forEach((p) => registerNPC('park', p.x, p.z, p));

  // ================= 4. POPULATE 4 OUTDOOR BASKETBALL PLAYERS + BOUNCING BALLS =================
  // Basketball courts at (-19.5, -54) and (-0.5, -54)
  const bballSpecs = [
    { cx: -19.5, cz: -54, homeX: -22.5, homeZ: -61, hoopZ: -67.4 },
    { cx: -19.5, cz: -54, homeX: -16.5, homeZ: -58, hoopZ: -67.4 },
    { cx: -0.5, cz: -54, homeX: -3.5, homeZ: -47, hoopZ: -40.6 },
    { cx: -0.5, cz: -54, homeX: 2.5, homeZ: -49, hoopZ: -40.6 },
  ];
  bballSpecs.forEach((b) => registerNPC('basketball', b.homeX, b.homeZ, b));

  // 2 Bouncing 3D Orange Basketballs
  const ballMat = new THREE.MeshStandardMaterial({ color: 0xd96420, roughness: 0.55 });
  [[-19.5, -60], [-0.5, -48]].forEach(([bx, bz], idx) => {
    const ball = new THREE.Mesh(new THREE.SphereGeometry(0.15, 12, 10), ballMat);
    ball.position.set(bx, 0.4, bz);
    scene.add(ball);
    courtProps.basketballs.push({ mesh: ball, baseX: bx, baseZ: bz, phase: idx * 2.1 });
  });

  // ================= 5. POPULATE 2 OUTDOOR TENNIS PLAYERS + VOLLEYING BALL =================
  // East tennis court center at (-61.5, 4)
  registerNPC('tennis', -61.5, -8.5, { homeX: -61.5, homeZ: -8.5, side: -1 });
  registerNPC('tennis', -61.5, 16.5, { homeX: -61.5, homeZ: 16.5, side: 1 });

  const tBall = new THREE.Mesh(
    new THREE.SphereGeometry(0.065, 8, 8),
    new THREE.MeshBasicMaterial({ color: 0xe6ff4d, fog: false })
  );
  tBall.position.set(-61.5, 1.5, 4);
  scene.add(tBall);
  courtProps.tennisBall = tBall;

  // ================= 6. HELPER: MOVE NPC TOWARD TARGET =================
  function moveToward(npc, tx, tz, speed, dt) {
    const dx = tx - npc.x;
    const dz = tz - npc.z;
    const dist = Math.hypot(dx, dz);
    if (dist < 0.35) return false; // arrived
    const step = Math.min(dist, speed * dt);
    npc.x += (dx / dist) * step;
    npc.z += (dz / dist) * step;
    npc.yaw = Math.atan2(dx, dz);
    return true;
  }

  // Trigger brief thunder startle flinch on exposed outdoor NPCs
  function onThunderFlash() {
    for (let i = 0; i < npcs.length; i++) {
      const n = npcs[i];
      if (!world.getShelterAt(n.x, n.z)) {
        n.flinchTimer = 0.65;
      }
    }
  }

  // ================= 7. MAIN FRAME UPDATE & WEATHER REACTION STATE MACHINE =================
  function update(dt, elapsedTime, weatherState) {
    const ws = weatherState || { rain: 0, snow: 0, wind: 0.14, windGust: 0.14, temp: 19 };
    const rain = ws.rain || 0;
    const snow = ws.snow || 0;
    const wind = ws.wind || 0;

    // Classify current weather reaction mode cleanly (supports both presets AND custom sliders!)
    const isTyphoon = wind >= 0.78 && rain >= 0.45;
    const isHeavyRain = !isTyphoon && rain >= 0.55;
    const isLightRain = !isTyphoon && !isHeavyRain && rain >= 0.1;
    const isSnowing = snow >= 0.2 && rain < 0.25;
    const isGoodWeather = !isTyphoon && !isHeavyRain && !isLightRain && !isSnowing;

    // Animate Basketballs & Tennis Ball ONLY when courts are active (good weather)!
    const courtsActive = isGoodWeather;
    courtProps.basketballs.forEach((b) => {
      b.mesh.visible = courtsActive;
      if (courtsActive) {
        const t = elapsedTime * 2.8 + b.phase;
        b.mesh.position.set(
          b.baseX + Math.sin(t * 0.7) * 2.4,
          0.37 + Math.abs(Math.sin(t * 2.4)) * 1.9,
          b.baseZ + Math.cos(t * 0.6) * 2.2
        );
      }
    });
    if (courtProps.tennisBall) {
      courtProps.tennisBall.visible = courtsActive;
      if (courtsActive) {
        const u = Math.sin(elapsedTime * 1.9);
        const arc = 1.0 - u * u;
        courtProps.tennisBall.position.set(
          -61.5 + Math.sin(elapsedTime * 0.95) * 3.4,
          1.15 + arc * 1.65,
          4 + u * 11.8
        );
      }
    }

    for (let i = 0; i < npcs.length; i++) {
      const n = npcs[i];
      const p = n.parts;

      if (n.flinchTimer > 0) n.flinchTimer = Math.max(0, n.flinchTimer - dt);

      let moving = false;
      let speedFactor = 1.0;
      let showUmbrella = false;
      let handsOverHead = false;
      let watchingSnow = false;
      let takingSnowPhoto = false;
      let leaningIntoWind = false;
      let sheltering = false;

      // ---- DECIDE BEHAVIOR BY ROLE & LIVE WEATHER ----
      if (n.role === 'jogger') {
        if (isGoodWeather || (isLightRain && n.hardcoreRunner)) {
          // Actively jogging counter-clockwise around the athletic track!
          const angSpeed = n.runSpeed / ((n.rx + n.rz) * 0.5);
          n.trackAngle -= angSpeed * dt;
          const nx = n.trackCenterX + Math.cos(n.trackAngle) * n.rx;
          const nz = n.trackCenterZ + Math.sin(n.trackAngle) * n.rz;
          n.yaw = Math.atan2(nx - n.x, nz - n.z);
          n.x = nx;
          n.z = nz;
          moving = true;
          speedFactor = 2.05;
        } else if (isSnowing) {
          // Stop running and marvel at the rare Xinzhuang snowfall!
          watchingSnow = true;
          takingSnowPhoto = n.snowPhotoFan;
          moving = false;
        } else {
          // Run to shelter under the track grandstand roof!
          moving = moveToward(n, n.shelterX, n.shelterZ, 4.6, dt);
          speedFactor = 2.1;
          handsOverHead = moving && rain > 0.2;
          sheltering = !moving;
        }
      } else if (n.role === 'basketball') {
        if (isGoodWeather) {
          // Playing half-court basketball!
          const tx = n.homeX + Math.sin(elapsedTime * 1.4 + n.phase) * 3.2;
          const tz = n.homeZ + Math.cos(elapsedTime * 1.1 + n.phase) * 3.4;
          moving = moveToward(n, tx, tz, 2.8, dt);
          n.yaw = Math.atan2(n.cx - n.x, n.hoopZ - n.z);
          speedFactor = 1.6;
        } else if (isSnowing) {
          watchingSnow = true;
          takingSnowPhoto = n.snowPhotoFan;
        } else {
          moving = moveToward(n, n.shelterX, n.shelterZ, 4.4, dt);
          speedFactor = 2.0;
          handsOverHead = moving && rain > 0.2;
          sheltering = !moving;
        }
      } else if (n.role === 'tennis') {
        if (isGoodWeather) {
          // Side-stepping along the tennis baseline & rallying!
          const tx = n.homeX + Math.sin(elapsedTime * 1.15 + n.phase) * 4.2;
          const tz = n.homeZ + Math.cos(elapsedTime * 0.8 + n.phase) * 1.4;
          moving = moveToward(n, tx, tz, 3.1, dt);
          n.yaw = n.side < 0 ? 0 : Math.PI; // face net!
          speedFactor = 1.65;
        } else if (isSnowing) {
          watchingSnow = true;
          takingSnowPhoto = n.snowPhotoFan;
        } else {
          moving = moveToward(n, n.shelterX, n.shelterZ, 4.0, dt);
          speedFactor = 1.9;
          handsOverHead = moving && rain > 0.2;
          sheltering = !moving;
        }
      } else {
        // 'street' shoppers & 'park' strollers
        if (isTyphoon) {
          if (n.braveInTyphoon) {
            // 3 brave souls battling the typhoon wind along the streets!
            leaningIntoWind = true;
            showUmbrella = n.hasUmbrella;
            const spd = n.speed * 0.78;
            if (n.axis === 'z') {
              n.z += n.dir * spd * dt;
              if (n.z > n.maxV) n.dir = -1;
              if (n.z < n.minV) n.dir = 1;
              n.yaw = n.dir > 0 ? 0 : Math.PI;
            } else {
              n.x += n.dir * spd * dt;
              if (n.x > n.maxV) n.dir = -1;
              if (n.x < n.minV) n.dir = 1;
              n.yaw = n.dir > 0 ? Math.PI / 2 : -Math.PI / 2;
            }
            moving = true;
            speedFactor = 1.25;
          } else {
            // Everyone else rushes into 騎樓 arcades, bus stops & pavilions!
            moving = moveToward(n, n.shelterX, n.shelterZ, 4.5, dt);
            speedFactor = 2.0;
            showUmbrella = moving && n.hasUmbrella;
            handsOverHead = moving && !n.hasUmbrella;
            sheltering = !moving;
          }
        } else if (isHeavyRain) {
          if (n.hasUmbrella) {
            // Hurry along with umbrella tilted into the downpour
            showUmbrella = true;
            const spd = n.speed * 1.45;
            if (n.axis === 'z') {
              n.z += n.dir * spd * dt;
              if (n.z > n.maxV) n.dir = -1;
              if (n.z < n.minV) n.dir = 1;
              n.yaw = n.dir > 0 ? 0 : Math.PI;
            } else {
              n.x += n.dir * spd * dt;
              if (n.x > n.maxV) n.dir = -1;
              if (n.x < n.minV) n.dir = 1;
              n.yaw = n.dir > 0 ? Math.PI / 2 : -Math.PI / 2;
            }
            moving = true;
            speedFactor = 1.45;
          } else {
            // No umbrella in a downpour -> sprint to nearest 騎樓 / gazebo!
            moving = moveToward(n, n.shelterX, n.shelterZ, 4.2, dt);
            speedFactor = 1.9;
            handsOverHead = moving;
            sheltering = !moving;
          }
        } else if (isLightRain) {
          if (n.hasUmbrella) {
            showUmbrella = true;
            const spd = n.speed * 1.1;
            if (n.axis === 'z') {
              n.z += n.dir * spd * dt;
              if (n.z > n.maxV) n.dir = -1;
              if (n.z < n.minV) n.dir = 1;
              n.yaw = n.dir > 0 ? 0 : Math.PI;
            } else {
              n.x += n.dir * spd * dt;
              if (n.x > n.maxV) n.dir = -1;
              if (n.x < n.minV) n.dir = 1;
              n.yaw = n.dir > 0 ? Math.PI / 2 : -Math.PI / 2;
            }
            moving = true;
          } else {
            // Light rain without umbrella: briskly walk to shelter with hand shielding head
            moving = moveToward(n, n.shelterX, n.shelterZ, 3.0, dt);
            handsOverHead = moving;
            sheltering = !moving;
            speedFactor = 1.5;
          }
        } else if (isSnowing) {
          // Taiwanese winter snow delight: stroll slowly, periodically pause to look UP at the snow & take phone photos!
          const cycle = (elapsedTime * 0.25 + n.phase) % 6.0;
          if (cycle < 3.4) {
            watchingSnow = true;
            takingSnowPhoto = n.snowPhotoFan;
            showUmbrella = false; // Fold umbrella to enjoy the rare snow!
            moving = false;
          } else {
            showUmbrella = n.hasUmbrella && (n.id % 5 === 0); // Only a few keep umbrellas open in snow
            const spd = n.speed * 0.72;
            if (n.axis === 'z') {
              n.z += n.dir * spd * dt;
              if (n.z > n.maxV) n.dir = -1;
              if (n.z < n.minV) n.dir = 1;
              n.yaw = n.dir > 0 ? 0 : Math.PI;
            } else {
              n.x += n.dir * spd * dt;
              if (n.x > n.maxV) n.dir = -1;
              if (n.x < n.minV) n.dir = 1;
              n.yaw = n.dir > 0 ? Math.PI / 2 : -Math.PI / 2;
            }
            moving = true;
            speedFactor = 0.75;
          }
        } else {
          // Clear pleasant night: stroll leisurely, occasional brief window-shopping pause!
          const pauseCycle = (elapsedTime * 0.18 + n.phase) % 9.0;
          if (pauseCycle > 7.6) {
            moving = false;
          } else {
            if (n.axis === 'z') {
              n.z += n.dir * n.speed * dt;
              if (n.z > n.maxV) n.dir = -1;
              if (n.z < n.minV) n.dir = 1;
              n.yaw = n.dir > 0 ? 0 : Math.PI;
            } else {
              n.x += n.dir * n.speed * dt;
              if (n.x > n.maxV) n.dir = -1;
              if (n.x < n.minV) n.dir = 1;
              n.yaw = n.dir > 0 ? Math.PI / 2 : -Math.PI / 2;
            }
            moving = true;
          }
        }
      }

      // ---- APPLY BODY POSTURE, LIMB ANIMATION, UMBRELLA & SNOW/TYPHOON REACTIONS ----
      const gy = world.getGroundHeight(n.x, n.z);

      if (moving) {
        n.walkCycle += dt * 5.4 * speedFactor;
        const stride = Math.sin(n.walkCycle);
        const amp = speedFactor > 1.7 ? 0.62 : 0.36;
        p.legL.rotation.x = stride * amp;
        p.legR.rotation.x = -stride * amp;
        p.group.position.set(n.x, gy + Math.abs(stride) * (speedFactor > 1.7 ? 0.08 : 0.035), n.z);
      } else {
        p.legL.rotation.x *= 0.82;
        p.legR.rotation.x *= 0.82;
        // Excited tiny bounce if watching snow without phone!
        const snowHop = watchingSnow && !takingSnowPhoto ? Math.abs(Math.sin(elapsedTime * 3.8 + n.phase)) * 0.05 : 0;
        p.group.position.set(n.x, gy + snowHop, n.z);
      }

      p.group.rotation.y = n.yaw;

      // Upper body lean: forward into typhoon wind, hunched on thunder flinch, or slight lean back admiring snow
      const targetLean = n.flinchTimer > 0
        ? 0.24
        : leaningIntoWind
          ? 0.26
          : watchingSnow
            ? -0.08
            : (moving && speedFactor > 1.7 ? 0.12 : 0);
      p.upperBody.rotation.x += (targetLean - p.upperBody.rotation.x) * Math.min(1, dt * 8);

      // Head pitch: tilt UP toward sky when admiring snow, slight glance around when sheltering!
      const targetHeadX = watchingSnow ? -0.52 : (sheltering ? 0.06 : 0);
      p.headPivot.rotation.x += (targetHeadX - p.headPivot.rotation.x) * Math.min(1, dt * 6);
      p.headPivot.rotation.y = sheltering ? Math.sin(elapsedTime * 0.9 + n.phase) * 0.32 : 0;

      // Arms, Umbrella, Phone & Racket animation
      p.phoneProp.visible = takingSnowPhoto;
      if (p.racketProp) p.racketProp.visible = n.role === 'tennis' && isGoodWeather;

      if (p.umbrellaGroup) {
        p.umbrellaGroup.visible = showUmbrella;
        if (showUmbrella && p.canopyMesh) {
          // Typhoon easter egg: one poor pedestrian's umbrella blows inside-out (開花)!
          const blownInsideOut = isTyphoon && n.invertedUmbrella;
          p.canopyMesh.scale.y = blownInsideOut ? -1.15 : 1.0;
          const shake = isTyphoon ? Math.sin(elapsedTime * 16 + n.phase) * 0.16 : wind * Math.sin(elapsedTime * 6 + n.phase) * 0.04;
          p.umbrellaGroup.rotation.z = shake;
          p.umbrellaGroup.rotation.x = 1.35 + (isTyphoon ? 0.36 : isHeavyRain ? 0.18 : 0.04);
        }
      }

      if (handsOverHead) {
        // Both hands raised over head shielding from rain while sprinting!
        p.armL.rotation.x = -2.55;
        p.armR.rotation.x = -2.55;
        p.armL.rotation.z = -0.35;
        p.armR.rotation.z = 0.35;
      } else if (takingSnowPhoto) {
        // Left hand holding glowing smartphone up toward the snowy night sky!
        p.armL.rotation.x = -1.75;
        p.armL.rotation.z = -0.15;
        p.armR.rotation.x = -0.25;
        p.armR.rotation.z = 0;
      } else if (watchingSnow) {
        // Reaching hands out gently to catch snowflakes!
        p.armL.rotation.x = -1.05 + Math.sin(elapsedTime * 2.4 + n.phase) * 0.12;
        p.armR.rotation.x = -1.05 + Math.cos(elapsedTime * 2.4 + n.phase) * 0.12;
        p.armL.rotation.z = 0.25;
        p.armR.rotation.z = -0.25;
      } else if (n.role === 'tennis' && isGoodWeather) {
        // Swinging tennis racket!
        p.armR.rotation.x = -0.8 + Math.sin(elapsedTime * 3.8 + n.phase) * 0.85;
        p.armL.rotation.x = -0.4;
        p.armL.rotation.z = 0;
        p.armR.rotation.z = 0;
      } else if (n.role === 'basketball' && isGoodWeather) {
        // Dribbling / shooting posture!
        const shoot = Math.sin(elapsedTime * 2.5 + n.phase);
        p.armR.rotation.x = shoot > 0.65 ? -2.2 : -0.85;
        p.armL.rotation.x = shoot > 0.65 ? -2.0 : -0.65;
        p.armL.rotation.z = 0;
        p.armR.rotation.z = 0;
      } else {
        // Normal walking / running / holding umbrella
        const swing = moving ? Math.sin(n.walkCycle) * (speedFactor > 1.7 ? 0.65 : 0.34) : 0;
        p.armL.rotation.x = -swing;
        p.armL.rotation.z = 0;
        p.armR.rotation.z = 0;
        if (showUmbrella) {
          p.armR.rotation.x = -1.35;
        } else {
          p.armR.rotation.x = swing;
        }
      }
    }
  }

  return {
    npcs,
    onThunderFlash,
    update,
  };
};
