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
    // Park shelters: Grandstand roof (NE track), Sports Center canopy (SW 公園路), Pavilions, Bus shelters, Baseball awning, Gymnasium awning
    { x: 37.5, z: -42 }, { x: 37.5, z: -50 }, { x: -58, z: 71 }, { x: 2, z: 6 },
    { x: 91, z: 34 }, { x: -97, z: -50 }, { x: 87, z: 6 }, { x: -14, z: -86.8 }, { x: 106.8, z: 18 },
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
    const { coatColor, pantsColor, isSporty, hasUmbrella, umbColor, hasRacket, capColor, hasBat } = opts;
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

    if (capColor) {
      const capMat = new THREE.MeshStandardMaterial({ color: capColor, roughness: 0.65 });
      const crown = new THREE.Mesh(new THREE.SphereGeometry(0.122, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.55), capMat);
      crown.position.y = 0.175;
      const brim = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.02, 0.14), capMat);
      brim.position.set(0, 0.18, 0.11);
      headPivot.add(crown, brim);
    }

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

    // Optional Wooden Baseball Bat in Right Hand (for Batter inside 新莊棒球場!)
    let batProp = null;
    if (hasBat) {
      batProp = new THREE.Group();
      batProp.position.set(0, -0.44, 0.04);
      const batMesh = new THREE.Mesh(
        new THREE.CylinderGeometry(0.036, 0.018, 0.96, 8),
        new THREE.MeshStandardMaterial({ color: 0xc2935b, roughness: 0.5 })
      );
      batMesh.position.y = 0.44;
      batProp.add(batMesh);
      armR.add(batProp);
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
      umbrellaGroup, canopyMesh, phoneProp, racketProp, batProp,
    };
  }

  // Taiwanese local personas & role metadata for interactive NPC chat
  const personaNames = {
    street: ['怡君', '志明', '冠宇', '雅婷', '俊宏', '佳穎', '承翰', '佩蓉', '宗翰', '心怡', '建豪', '思妤', '家豪', '淑芬', '柏翰', '欣儀'],
    jogger: ['阿凱', '小涵', '哲維', '佩君', '子翔', '庭瑜', '宇軒', '郁婷'],
    park: ['林阿姨', '王伯伯', '陳大哥', '張媽媽', '吳爺爺', '許小姐', '黃先生', '蔡阿姨'],
    basketball: ['小宇', '阿翔', '大頭', '阿哲'],
    tennis: ['陳先生', '周小姐'],
    stadium: ['阿豪', '小安'],
  };
  const roleTitles = {
    street: '新莊街頭行人',
    jogger: '田徑場夜跑跑者',
    park: '運動公園散步居民',
    basketball: '公園路籃球場球友',
    tennis: '網球場球友',
    stadium: '新莊棒球場球迷',
  };
  const roleCounters = { street: 0, jogger: 0, park: 0, basketball: 0, tennis: 0, stadium: 0 };

  // Helper to create an NPC record
  function registerNPC(role, spawnX, spawnZ, config) {
    const idx = npcs.length;
    const isSporty = role === 'jogger' || role === 'basketball' || role === 'tennis';
    const hasUmbrella = config.hasUmbrella !== undefined
      ? config.hasUmbrella
      : (!isSporty && (idx % 4 !== 0)); // ~75% of pedestrians carry umbrellas, 25% dash for cover!
    const parts = buildNPCMesh({
      coatColor: config.coatColor || (isSporty ? sportPalette[idx % sportPalette.length] : coatPalette[idx % coatPalette.length]),
      pantsColor: pantsPalette[idx % pantsPalette.length],
      isSporty,
      hasUmbrella,
      umbColor: umbPalette[idx % umbPalette.length],
      hasRacket: role === 'tennis',
      capColor: config.capColor || null,
    });

    const rIdx = roleCounters[role] || 0;
    roleCounters[role] = rIdx + 1;
    const pool = personaNames[role] || personaNames.street;
    const displayName = config.displayName || pool[rIdx % pool.length];
    const roleLabel = config.roleLabel || roleTitles[role] || '路人';

    const shelter = findNearestShelter(spawnX, spawnZ);
    // Offset shelter target slightly so sheltering people don't overlap on the exact same pixel
    const shX = shelter.x + ((idx % 5) - 2) * 0.95;
    const shZ = shelter.z + ((Math.floor(idx / 5) % 3) - 1) * 0.85;

    const npc = Object.assign({
      id: idx,
      role,
      displayName,
      roleLabel,
      talkable: config.talkable !== false,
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

  // ================= 2. POPULATE 8 ATHLETIC TRACK JOGGERS (新莊田徑場 NE 6道橢圓跑道!) =================
  // Track center = (62, -46), oval half-width ~16.5..19.5m, half-length ~19.5..22.5m
  for (let i = 0; i < 8; i++) {
    const laneOffset = (i % 4) * 0.9;
    const rx = 16.5 + laneOffset;
    const rz = 19.6 + laneOffset;
    const angle = (i / 8) * Math.PI * 2;
    const sx = 62 + Math.cos(angle) * rx;
    const sz = -46 + Math.sin(angle) * rz;
    registerNPC('jogger', sx, sz, {
      trackCenterX: 62,
      trackCenterZ: -46,
      rx,
      rz,
      trackAngle: angle,
      runSpeed: 3.1 + (i % 3) * 0.55,
      hasUmbrella: false,
    });
  }

  // ================= 3. POPULATE 8 PARK STROLLERS (林蔭大道、陽光草坪、景觀湖木橋!) =================
  const parkStrollers = [
    // 林蔭大道 (Main E-W boulevard at Z = -14)
    { x: 36, z: -14, axis: 'x', minV: -86, maxV: 86, dir: -1, speed: 1.3 },
    { x: -10, z: -12.8, axis: 'x', minV: -86, maxV: 86, dir: 1, speed: 1.25 },
    { x: -52, z: -15.2, axis: 'x', minV: -86, maxV: 86, dir: 1, speed: 1.4 },
    // 景觀湖木棧拱橋 (Strolling right across the wooden bridge over the SE lake!)
    { x: 63.2, z: 42, axis: 'z', minV: 31, maxV: 72, dir: 1, speed: 1.1 },
    { x: 64.9, z: 62, axis: 'z', minV: 31, maxV: 72, dir: -1, speed: 1.15 },
    // 陽光草坪 & 公園步道
    { x: 32, z: 14, axis: 'z', minV: -66, maxV: 66, dir: 1, speed: 1.35 },
    { x: -28, z: -8, axis: 'z', minV: -66, maxV: 66, dir: -1, speed: 1.3 },
    { x: 0, z: -44, axis: 'x', minV: -18, maxV: 22, dir: 1, speed: 1.15 },
  ];
  parkStrollers.forEach((p) => registerNPC('park', p.x, p.z, p));

  // ================= 4. POPULATE 4 OUTDOOR BASKETBALL PLAYERS + BOUNCING BALLS (公園路側!) =================
  // Basketball courts along 公園路 at (-6, 58) and (14, 58)
  const bballSpecs = [
    { cx: -6, cz: 58, homeX: -9, homeZ: 51, hoopZ: 44.6 },
    { cx: -6, cz: 58, homeX: -3, homeZ: 54, hoopZ: 44.6 },
    { cx: 14, cz: 58, homeX: 11, homeZ: 65, hoopZ: 71.4 },
    { cx: 14, cz: 58, homeX: 17, homeZ: 63, hoopZ: 71.4 },
  ];
  bballSpecs.forEach((b) => registerNPC('basketball', b.homeX, b.homeZ, b));

  const ballMat = new THREE.MeshStandardMaterial({ color: 0xd96420, roughness: 0.55 });
  [[-6, 52], [14, 64]].forEach(([bx, bz], idx) => {
    const ball = new THREE.Mesh(new THREE.SphereGeometry(0.15, 12, 10), ballMat);
    ball.position.set(bx, 0.4, bz);
    scene.add(ball);
    courtProps.basketballs.push({ mesh: ball, baseX: bx, baseZ: bz, phase: idx * 2.1 });
  });

  // ================= 5. POPULATE 2 OUTDOOR TENNIS PLAYERS + VOLLEYING BALL =================
  // East tennis court center at (-61.5, 6)
  registerNPC('tennis', -61.5, -6.5, { homeX: -61.5, homeZ: -6.5, side: -1 });
  registerNPC('tennis', -61.5, 18.5, { homeX: -61.5, homeZ: 18.5, side: 1 });

  const tBall = new THREE.Mesh(
    new THREE.SphereGeometry(0.065, 8, 8),
    new THREE.MeshBasicMaterial({ color: 0xe6ff4d, fog: false })
  );
  tBall.position.set(-61.5, 1.5, 6);
  scene.add(tBall);
  courtProps.tennisBall = tBall;

  // ================= 5B. LIVE ANIMATED BASEBALL GAME INSIDE 新莊棒球場! =================
  const baseballGame = {
    active: Boolean(world.baseballStadium),
    ball: null,
    pitcher: null,
    catcher: null,
    batter: null,
    runner: null,
    fielders: [],
    spectators: [],
    playClock: 0,
    playIndex: 0,
    playStatus: '比賽進行中 · 7局下',
  };

  if (world.baseballStadium) {
    const bs = world.baseballStadium;
    const fieldY = 0.25;

    function spawnBallplayer(x, z, teamHome, extra) {
      const parts = buildNPCMesh({
        coatColor: teamHome ? '#1b4ca8' : '#b82a2a',
        pantsColor: '#e6ebf0',
        isSporty: true,
        hasUmbrella: false,
        capColor: teamHome ? '#13377a' : '#8c1c1c',
        hasBat: Boolean(extra && extra.hasBat),
      });
      parts.group.position.set(x, fieldY, z);
      return Object.assign({ x, z, baseX: x, baseZ: z, parts }, extra || {});
    }

    // Pitcher on mound (Home blue) facing Home Plate
    baseballGame.pitcher = spawnBallplayer(bs.mound.x, bs.mound.z, true, { role: 'pitcher' });
    baseballGame.pitcher.parts.group.rotation.y = Math.atan2(bs.home.x - bs.mound.x, bs.home.z - bs.mound.z);

    // Catcher behind Home Plate (Home blue) facing Pitcher
    baseballGame.catcher = spawnBallplayer(bs.home.x - 1.35, bs.home.z + 1.25, true, { role: 'catcher' });
    baseballGame.catcher.parts.group.rotation.y = Math.atan2(bs.mound.x - bs.home.x, bs.mound.z - bs.home.z);

    // Batter at Home Plate (Away red) holding wooden bat!
    baseballGame.batter = spawnBallplayer(bs.home.x - 0.55, bs.home.z - 0.85, false, { role: 'batter', hasBat: true });
    baseballGame.batter.parts.group.rotation.y = Math.atan2(bs.mound.x - bs.home.x, bs.mound.z - bs.home.z) + 0.55;

    // Active Base Runner (Away red) who sprints Home -> 1B -> 2B -> 3B -> Home on hits!
    baseballGame.runner = spawnBallplayer(bs.b1.x, bs.b1.z, false, { role: 'runner', progress: 0 });

    // 7 Fielders (1B, 2B, SS, 3B, LF, CF, RF — Home blue) facing Home Plate!
    const fielderCoords = [
      { key: '1B', x: bs.b1.x + 1.0, z: bs.b1.z - 2.2 },
      { key: '2B', x: bs.p2b.x, z: bs.p2b.z },
      { key: 'SS', x: bs.ss.x, z: bs.ss.z },
      { key: '3B', x: bs.b3.x + 1.2, z: bs.b3.z + 1.6 },
      { key: 'LF', x: bs.lf.x, z: bs.lf.z },
      { key: 'CF', x: bs.cf.x, z: bs.cf.z },
      { key: 'RF', x: bs.rf.x, z: bs.rf.z },
    ];
    fielderCoords.forEach((fc, idx) => {
      const fp = spawnBallplayer(fc.x, fc.z, true, { key: fc.key, phase: idx * 1.1 });
      fp.parts.group.rotation.y = Math.atan2(bs.home.x - fc.x, bs.home.z - fc.z);
      baseballGame.fielders.push(fp);
    });

    // Bright visible baseball flying across the diamond!
    const baseballMesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.14, 10, 8),
      new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false })
    );
    baseballMesh.position.set(bs.mound.x, 1.5, bs.mound.z);
    scene.add(baseballMesh);
    baseballGame.ball = baseballMesh;

    // 12 Cheering Spectators sitting on the tiered Home-Plate Grandstand Bleachers!
    for (let i = 0; i < 12; i++) {
      const a = Math.PI * 0.4 + (i / 11) * 1.18;
      const tier = i % 3;
      const rSpec = 23.2 + tier * 1.15;
      const spX = bs.cx + Math.cos(a) * rSpec;
      const spZ = bs.cz + Math.sin(a) * rSpec;
      const spY = 0.72 + tier * 0.72;
      const spParts = buildNPCMesh({
        coatColor: i % 3 === 0 ? '#d9e6f5' : '#1b4ca8',
        pantsColor: '#1f293a',
        isSporty: true,
        hasUmbrella: true,
        umbColor: umbPalette[i % umbPalette.length],
        capColor: i % 2 === 0 ? '#1b4ca8' : null,
      });
      spParts.group.position.set(spX, spY, spZ);
      spParts.group.rotation.y = Math.atan2(bs.mound.x - spX, bs.mound.z - spZ);
      baseballGame.spectators.push({ parts: spParts, phase: i * 0.65, baseY: spY });
    }

    // 2 Interactive Talkable Stadium NPCs right inside the open gates!
    registerNPC('stadium', bs.cx - 21.5, bs.cz + 6.5, {
      displayName: '阿豪',
      roleLabel: '富邦悍將資深球迷',
      coatColor: '#1b4ca8',
      capColor: '#13377a',
      axis: 'none',
      speed: 0,
      hasUmbrella: true,
    });
    registerNPC('stadium', bs.cx - 5.5, bs.cz - 22.5, {
      displayName: '小安',
      roleLabel: '新莊棒球場工作人員',
      coatColor: '#244b66',
      capColor: '#0c2340',
      axis: 'none',
      speed: 0,
      hasUmbrella: true,
    });
  }

  function updateBaseballMatch(dt, elapsedTime, weatherState) {
    if (!baseballGame.active || !world.baseballStadium) return;
    const bs = world.baseballStadium;
    const rain = (weatherState && weatherState.rain) || 0;
    const isRainy = rain >= 0.15;

    const cycleLen = 6.4;
    baseballGame.playClock += dt;
    if (baseballGame.playClock >= cycleLen) {
      baseballGame.playClock -= cycleLen;
      baseballGame.playIndex = (baseballGame.playIndex + 1) % 4;
    }
    const t = baseballGame.playClock;
    const outcome = baseballGame.playIndex; // 0=CF hit, 1=SS grounder, 2=RF double, 3=HOME RUN!

    const pitcher = baseballGame.pitcher.parts;
    const catcher = baseballGame.catcher.parts;
    const batter = baseballGame.batter.parts;
    const ball = baseballGame.ball;
    const fieldY = 0.25;

    // Catcher crouches behind home plate
    catcher.upperBody.rotation.x = 0.35;
    catcher.legL.rotation.x = -0.55;
    catcher.legR.rotation.x = -0.55;
    catcher.armL.rotation.x = -1.15;
    catcher.armR.rotation.x = -0.95;

    let crowdCheer = 0;

    if (t < 1.1) {
      // Phase 1: Pitcher wind-up!
      const u = t / 1.1;
      pitcher.legL.rotation.x = -Math.sin(u * Math.PI) * 0.95;
      pitcher.armR.rotation.x = -0.4 - Math.sin(u * Math.PI) * 2.1;
      pitcher.upperBody.rotation.x = -0.15 + u * 0.35;
      batter.armR.rotation.x = -1.85;
      batter.armR.rotation.z = -0.45;
      batter.upperBody.rotation.y = -0.35;
      ball.position.set(bs.mound.x, 1.45 + Math.sin(u * Math.PI) * 0.35, bs.mound.z);
    } else if (t < 1.85) {
      // Phase 2: Fastball flying from Mound -> Home Plate & Batter Swinging!
      const u = (t - 1.1) / 0.75;
      pitcher.legL.rotation.x *= 0.85;
      pitcher.armR.rotation.x = -0.4 + u * 0.6;
      ball.position.set(
        bs.mound.x + (bs.home.x - bs.mound.x) * u,
        1.45 - Math.sin(u * Math.PI) * 0.22,
        bs.mound.z + (bs.home.z - bs.mound.z) * u
      );
      if (u > 0.6) {
        const sw = (u - 0.6) / 0.4;
        batter.upperBody.rotation.y = -0.35 + sw * 1.45;
        batter.armR.rotation.x = -1.85 + sw * 1.05;
        batter.armR.rotation.z = -0.45 + sw * 1.25;
      }
    } else if (t < 4.5) {
      // Phase 3: Ball in Play!
      const u = (t - 1.85) / 2.65;
      batter.upperBody.rotation.y *= 0.9;
      pitcher.upperBody.rotation.x *= 0.9;

      if (outcome === 3) {
        // HOME RUN OVER CENTER FIELD WALL!
        crowdCheer = 1.0;
        const hrX = bs.cf.x + 12;
        const hrZ = bs.cf.z - 12;
        ball.position.set(
          bs.home.x + (hrX - bs.home.x) * u,
          1.25 + Math.sin(u * Math.PI) * 14.5,
          bs.home.z + (hrZ - bs.home.z) * u
        );
      } else if (outcome === 0 || outcome === 2) {
        // Outfield Base Hit -> Fielder runs & throws back to Pitcher!
        crowdCheer = 0.75;
        const target = outcome === 0 ? bs.cf : bs.rf;
        if (u < 0.55) {
          const v = u / 0.55;
          ball.position.set(
            bs.home.x + (target.x - bs.home.x) * v,
            1.2 + Math.sin(v * Math.PI) * 5.8,
            bs.home.z + (target.z - bs.home.z) * v
          );
        } else {
          const v = (u - 0.55) / 0.45;
          ball.position.set(
            target.x + (bs.mound.x - target.x) * v,
            1.3 + Math.sin(v * Math.PI) * 2.8,
            target.z + (bs.mound.z - target.z) * v
          );
        }
      } else {
        // Sharp Infield Grounder to Shortstop -> Throw to 1st Base!
        crowdCheer = 0.35;
        if (u < 0.45) {
          const v = u / 0.45;
          ball.position.set(
            bs.home.x + (bs.ss.x - bs.home.x) * v,
            0.35 + Math.abs(Math.sin(v * Math.PI * 3)) * 0.55,
            bs.home.z + (bs.ss.z - bs.home.z) * v
          );
        } else {
          const v = (u - 0.45) / 0.55;
          ball.position.set(
            bs.ss.x + (bs.b1.x - bs.ss.x) * v,
            1.25 + Math.sin(v * Math.PI) * 1.4,
            bs.ss.z + (bs.b1.z - bs.ss.z) * v
          );
        }
      }
    } else {
      // Phase 4: Return ball cleanly to pitcher for next pitch
      const u = (t - 4.5) / 1.9;
      ball.position.lerp(new THREE.Vector3(bs.mound.x, 1.45, bs.mound.z), Math.min(1, u * 0.25 + 0.08));
      batter.upperBody.rotation.y *= 0.85;
      batter.armR.rotation.x += (-1.45 - batter.armR.rotation.x) * 0.12;
      batter.armR.rotation.z *= 0.85;
    }

    // Animate Base Runner sprinting around the basepaths (Home -> 1B -> 2B -> 3B -> Home)!
    const runner = baseballGame.runner;
    const basePts = [bs.home, bs.b1, bs.b2, bs.b3];
    const runSpeed = crowdCheer > 0.6 ? 0.52 : 0.22;
    runner.progress = (runner.progress + dt * runSpeed) % 4;
    const segIdx = Math.floor(runner.progress);
    const segT = runner.progress - segIdx;
    const fromB = basePts[segIdx];
    const toB = basePts[(segIdx + 1) % 4];
    const rx = fromB.x + (toB.x - fromB.x) * segT;
    const rz = fromB.z + (toB.z - fromB.z) * segT;
    runner.parts.group.position.set(rx, fieldY + Math.abs(Math.sin(elapsedTime * 11)) * 0.08, rz);
    runner.parts.group.rotation.y = Math.atan2(toB.x - fromB.x, toB.z - fromB.z);
    const rStride = Math.sin(elapsedTime * 11);
    runner.parts.legL.rotation.x = rStride * 0.65;
    runner.parts.legR.rotation.x = -rStride * 0.65;
    runner.parts.armL.rotation.x = -rStride * 0.68;
    runner.parts.armR.rotation.x = rStride * 0.68;

    // Fielders subtle ready-stance bounce & glove tracking
    for (let i = 0; i < baseballGame.fielders.length; i++) {
      const f = baseballGame.fielders[i];
      const hop = Math.sin(elapsedTime * 3.2 + f.phase) * 0.04;
      f.parts.group.position.set(
        f.baseX + Math.sin(elapsedTime * 1.1 + f.phase) * 0.45,
        fieldY + Math.max(0, hop),
        f.baseZ + Math.cos(elapsedTime * 0.9 + f.phase) * 0.45
      );
      f.parts.upperBody.rotation.x = 0.14;
      f.parts.armL.rotation.x = -0.65;
      f.parts.armR.rotation.x = -0.55;
    }

    // Spectators cheering, waving & opening umbrellas in rain!
    for (let i = 0; i < baseballGame.spectators.length; i++) {
      const sp = baseballGame.spectators[i];
      const p = sp.parts;
      if (p.umbrellaGroup) {
        p.umbrellaGroup.visible = isRainy;
        if (isRainy) p.umbrellaGroup.rotation.x = 1.38;
      }
      const cheerWave = crowdCheer > 0.3 ? Math.sin(elapsedTime * 9 + sp.phase) * 0.55 : Math.sin(elapsedTime * 2.2 + sp.phase) * 0.15;
      p.group.position.y = sp.baseY + (crowdCheer > 0.6 ? Math.abs(Math.sin(elapsedTime * 7 + sp.phase)) * 0.16 : 0);
      p.armL.rotation.x = crowdCheer > 0.3 ? -2.4 + cheerWave : -0.45;
      p.armR.rotation.x = isRainy ? -1.35 : (crowdCheer > 0.3 ? -2.4 - cheerWave : -0.45);
    }
  }

  // ================= 5C. INTERACTIVE PEDESTRIAN DIALOGUE SYSTEM =================
  let talkingNpcId = -1;
  let talkingPlayerX = 0;
  let talkingPlayerZ = 0;

  function getNearestTalkable(px, pz, maxDist) {
    const limit = maxDist || 3.8;
    let best = null;
    let bestD = Infinity;
    for (let i = 0; i < npcs.length; i++) {
      const n = npcs[i];
      if (!n.talkable) continue;
      const d = Math.hypot(n.x - px, n.z - pz);
      if (d <= limit && d < bestD) {
        bestD = d;
        best = n;
      }
    }
    return best;
  }

  function setTalkingNpc(npc, px, pz) {
    talkingNpcId = npc ? npc.id : -1;
    talkingPlayerX = px || 0;
    talkingPlayerZ = pz || 0;
  }

  function getDialogueForNPC(npc, weatherState, lineIdx) {
    const ws = weatherState || { rain: 0, snow: 0, wind: 0.15, temp: 19 };
    const isTyphoon = ws.wind >= 0.78 && ws.rain >= 0.45;
    const isSnow = ws.snow >= 0.2 && ws.rain < 0.25;
    const isRain = !isTyphoon && ws.rain >= 0.1;

    const weatherLines = isTyphoon
      ? [
          '這颱風風雨太誇張了啦！雨傘差點被吹開花，你快找間騎樓或超商躲一下！',
          '剛才一陣強風差點把我吹跑，還好新莊周邊騎樓很連貫，趕快進店裡喝熱湯吧。',
        ]
      : isSnow
        ? [
            '天啊！新北市新莊運動公園竟然下雪了！我剛才狂拍了二十張照片傳給朋友看！',
            '長這麼大第一次在平地看到雪花飄在薑母鴨招牌前面，冷歸冷但真的好夢幻喔！',
          ]
        : isRain
          ? [
              '新莊寒流加上下雨真的好濕冷喔，我等一下想去復興路買碗熱薑母鴨或去五十嵐買熱奶茶！',
              '下雨天繞運動公園走其實蠻浪漫的，鞋子濕了可以去公園路那邊喝熱豆漿暖暖身。',
            ]
          : [
              '今晚天氣超舒服！抬頭看月亮跟星星好清楚，晚上來新莊運動公園散步最棒了。',
              '晚安！這附近晚上超熱鬧，復興路跟中華路有很多可以走進去逛的商店喔！',
            ];

    const roleLines = {
      jogger: [
        '嗨！我每天晚上都會來新莊田徑場跑個五公里，你要不要按 F 加入我們一起跑幾圈？',
        '這條紅土 PU 跑道彈性很好，跑完還可以去對面五十嵐買杯無糖青茶或去 7-11 補水！',
      ],
      basketball: [
        '安安！公園路這邊的戶外籃球場晚上超好打，剛剛這場鬥牛超激烈，要不要報隊？',
        '打完球過馬路就是永和豆漿大王跟新莊百年食品行，宵夜超方便的！',
      ],
      tennis: [
        '晚安！和興街這側的硬地網球場燈光很亮，打起來特別過癮。',
        '打完網球往北走幾步就是新莊棒球場入口，今晚裡面還有比賽在打呢！',
      ],
      park: [
        '年輕人晚上出來散步啊？運動公園裡有陽光草坪、景觀湖木橋，慢慢逛很放鬆喔。',
        '告訴你一個在地秘密：公園路上的新莊百年食品行有賣超道地的鹹光餅，可以走進去看看！',
      ],
      stadium: [
        '歡迎進來新莊棒球場！現在正在打七局下，富邦悍將 5 比 3 領先，剛剛還差點轟出全壘打！',
        '現場看夜間職棒是不是超有感覺？看完球出去和興街就有 7-11 跟深夜拉麵可以吃喔！',
      ],
      street: [
        '嗨！你也在逛新莊運動公園周邊嗎？中華路有寶島眼鏡跟康是美，復興路有薑母鴨、彩券行跟路易莎，都可以直接走進去喔！',
        '剛才經過復興路台灣彩券行，聽說裡面刮刮樂手氣很旺，你要不要也去試試看？',
      ],
    };

    const combined = weatherLines.concat(roleLines[npc.role] || roleLines.street);
    return combined[(lineIdx || 0) % combined.length];
  }

  // Contextual reply engine when the player says or types something to a pedestrian!
  function getReplyForMessage(npc, userText, weatherState, turnCount) {
    const t = String(userText || '').trim();
    const ws = weatherState || { rain: 0, snow: 0, wind: 0.15, temp: 19 };
    const isTyphoon = ws.wind >= 0.78 && ws.rain >= 0.45;
    const isSnow = ws.snow >= 0.2 && ws.rain < 0.25;
    const isRain = !isTyphoon && ws.rain >= 0.1;

    if (/你好|哈囉|嗨|晚安|早安|安安|hi|hello/i.test(t)) {
      if (isSnow) return `晚安你好！剛還在驚呼新莊竟然下雪，你也出來賞雪散步嗎？`;
      if (isRain || isTyphoon) return `晚安你好！外面風雨不小，記得撐好傘或進旁邊騎樓、店裡避一下喔！`;
      return `嗨！晚安呀！今晚新莊微風很涼爽，很適合繞運動公園慢慢走。`;
    }
    if (/棒球|球場|比賽|富邦|悍將|全壘打|球賽/.test(t)) {
      return `新莊棒球場今晚正在打七局下，富邦悍將 5 比 3 領先！從和興街西側入口或復興路北側入口都可以直接走進去現場看球員比賽喔！`;
    }
    if (/刮刮樂|彩券|樂透|運彩|發財|中獎/.test(t)) {
      return `復興路一段東邊那間「台灣彩券」門是開著的！走進去跟麗華姐買張刮刮樂可以現場抽獎，手氣好能贏回 500 元喔！`;
    }
    if (/眼鏡|寶島|洗眼鏡|視力/.test(t)) {
      return `中華路一段上的「寶島眼鏡」可以直接走進去！林師傅人超好，還會免費幫你超音波洗眼鏡跟測 C 字表視力喔。`;
    }
    if (/薑母鴨|火鍋|湯|暖|冷|寒流/.test(t)) {
      return `冷的話強烈推薦走進復興路一段的「霸味薑母鴨」，或是和興街的「北風深夜拉麵」、公園路「永和豆漿大王」，喝碗熱湯全身馬上暖起來！`;
    }
    if (/吃|餓|宵夜|豆漿|拉麵|食品|鹹光餅|零食|伴手禮/.test(t)) {
      return `肚子餓的話這附近選擇超多：公園路有「永和豆漿大王」跟賣鹹光餅的「新莊百年食品行」，復興路有「霸味薑母鴨」，和興街有「7-11」跟「北風深夜拉麵」，全都可以走進去點餐！`;
    }
    if (/飲料|奶茶|珍奶|波霸|五十嵐|50嵐|咖啡|路易莎|喝/.test(t)) {
      return `復興路一段上就有「五十嵐 50嵐」和「路易莎咖啡」，門都是開著的，可以直接走進去跟店員點熱波霸奶茶或莊園拿鐵！`;
    }
    if (/藥妝|康是美|暖暖包|護唇膏|超商|7-11|711|便利商店/.test(t)) {
      return `中華路一段有「康是美藥妝店」、和興街有「7-ELEVEN 便利商店」，走進去都可以買發熱暖暖包、關東煮跟熱咖啡喔！`;
    }
    if (/跑|運動|田徑|籃球|網球|公園/.test(t)) {
      return `新莊運動公園設施超齊全！東北角田徑場可以跟大家一起夜跑，公園路旁有戶外籃球場跟國民運動中心，和興街旁有網球場，東南邊還有景觀湖木橋！`;
    }
    if (/天氣|下雨|雨|下雪|雪|颱風|風|月亮|星/.test(t)) {
      if (isTyphoon) return `現在風力真的超強，我剛才都快站不穩了！你可以按 G 調整天氣，或是先進旁邊 10 間商店躲風避雨。`;
      if (isSnow) return `新莊下雪真的百年難得一見！草地跟路邊都積雪了，抬頭看夜空飄雪超美的。`;
      if (isRain) return `台北盆地的冬雨就是這麼濕冷，不過撐傘看著濕柏油路上的招牌倒影其實很有氣氛！`;
      return `今晚晴朗少雲，抬頭（滑鼠上移或按 Z）就能看到整片繁星跟大月亮喔！`;
    }
    if (/店|推薦|逛|哪裡|去哪/.test(t)) {
      const shops = world.walkInShops || [];
      if (shops.length > 0) {
        const pick = shops[(npc.id + (turnCount || 0)) % shops.length];
        return `推薦你走進${pick.road}的「${pick.name}」（${pick.category}）看看！按 M 打開全圖，橘色方塊標示的 10 家店全部都能直接走進去跟店員互動！`;
      }
    }
    return getDialogueForNPC(npc, weatherState, (turnCount || 0) + 1);
  }

  // Solid cylinder check against ALL pedestrians & baseball players so player can NEVER clip through NPCs!
  function isBlockedByNpc(px, pz, minDist) {
    const rad = minDist || 0.86;
    const radSq = rad * rad;
    for (let i = 0; i < npcs.length; i++) {
      const n = npcs[i];
      const dx = px - n.x;
      const dz = pz - n.z;
      if (dx * dx + dz * dz < radSq) return true;
    }
    if (baseballGame.active) {
      const bpList = [baseballGame.pitcher, baseballGame.catcher, baseballGame.batter, baseballGame.runner].concat(baseballGame.fielders);
      for (let i = 0; i < bpList.length; i++) {
        const bp = bpList[i];
        if (!bp || !bp.parts) continue;
        const dx = px - bp.parts.group.position.x;
        const dz = pz - bp.parts.group.position.z;
        if (dx * dx + dz * dz < radSq) return true;
      }
    }
    return false;
  }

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
  function update(dt, elapsedTime, weatherState, playerPos) {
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
          6 + u * 11.4
        );
      }
    }

    // Animate live baseball game inside 新莊棒球場!
    updateBaseballMatch(dt, elapsedTime, weatherState);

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
      const isTalkingToPlayer = n.id === talkingNpcId;
      const distToPlayer = playerPos ? Math.hypot(n.x - playerPos.x, n.z - playerPos.z) : 999;
      const yieldingToPlayer = !isTalkingToPlayer && (n.role === 'street' || n.role === 'park') && distToPlayer < 1.35;

      if (isTalkingToPlayer) {
        // Pause cleanly, turn smoothly toward the player, and wave gently while chatting!
        moving = false;
        showUmbrella = n.hasUmbrella && (isLightRain || isHeavyRain || isTyphoon);
        const targetYaw = Math.atan2(talkingPlayerX - n.x, talkingPlayerZ - n.z);
        n.yaw = targetYaw;
      } else if (yieldingToPlayer) {
        // Politely stop and face player instead of walking straight through the player's body!
        moving = false;
        showUmbrella = n.hasUmbrella && (isLightRain || isHeavyRain || isTyphoon);
        n.yaw = Math.atan2(playerPos.x - n.x, playerPos.z - n.z);
      } else if (n.role === 'stadium') {
        // Stationary welcoming stadium fan / staff near open entrances
        moving = false;
        showUmbrella = n.hasUmbrella && (isLightRain || isHeavyRain || isTyphoon);
        watchingSnow = isSnowing;
        takingSnowPhoto = isSnowing && n.snowPhotoFan;
        n.yaw = Math.atan2((world.baseballStadium ? world.baseballStadium.mound.x : -70) - n.x, (world.baseballStadium ? world.baseballStadium.mound.z : -47) - n.z);
      } else if (n.role === 'jogger') {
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

      if (isTalkingToPlayer) {
        // Friendly greeting wave & attentive posture while chatting with player!
        p.armL.rotation.x = -0.35;
        p.armL.rotation.z = 0.08;
        p.armR.rotation.x = showUmbrella ? -1.35 : (-1.65 + Math.sin(elapsedTime * 5.2) * 0.24);
        p.armR.rotation.z = showUmbrella ? 0 : (0.28 + Math.sin(elapsedTime * 5.2) * 0.16);
      } else if (handsOverHead) {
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
    baseballGame,
    onThunderFlash,
    getNearestTalkable,
    setTalkingNpc,
    getDialogueForNPC,
    getReplyForMessage,
    isBlockedByNpc,
    update,
  };
};
