// 3D World Builder: Realistic Textured Xinzhuang Sports Park (Stadiums, Tennis, Basketball, Track, Lawn, Lake) & Taiwanese Streets
// North (-Z): 復興路一段 | South (+Z): 公園路 | East (+X): 中華路一段 | West (-X): 和興街
window.XZ = window.XZ || {};

XZ.createWorld = function (scene) {
  const cfg = XZ.CONFIG;
  const Tex = XZ.Textures;
  const Veh = XZ.Vehicles;
  const colliders = [];
  const shelters = [];
  const interactables = [];
  const steamEmitters = [];
  const trafficLights = [];
  const mapBuildings = [];
  const trees = [];
  const wetReflectors = [];
  const rainPuddles = [];
  const snowMounds = [];
  const snowSheets = [];
  const elevatedPlatforms = []; // Raised walkable floors (pavilions, gazebos, plazas) so player/NPCs never sink!
  const shopClerks = []; // Animated clerks standing behind counters inside the 10 walk-in shops
  const walkInShops = []; // Metadata for map markers & NPC recommendations
  let baseballStadium = null;

  const lakeBounds = { x: 64, z: 52, rx: 24, rz: 18 };
  const bridgeInfo = { x: 64, zMin: 34, zMax: 70, halfW: 2.3 };

  const worldGroup = new THREE.Group();
  scene.add(worldGroup);

  function addCollider(minX, maxX, minZ, maxZ) {
    colliders.push({ minX, maxX, minZ, maxZ });
  }

  function addShelter(minX, maxX, minZ, maxZ, label) {
    shelters.push({ minX, maxX, minZ, maxZ, label: label || '騎樓下' });
  }

  function addWetReflection(x, z, w, h, colorHex, opacity) {
    const mat = new THREE.MeshBasicMaterial({
      map: Tex.getGlowTexture(colorHex),
      transparent: true,
      opacity: opacity || 0.34,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
    m.rotation.x = -Math.PI / 2;
    m.position.set(x, 0.045, z);
    worldGroup.add(m);
    wetReflectors.push({ mesh: m, baseOpacity: opacity || 0.34 });
    return m;
  }

  function addGlowSprite(x, y, z, scale, colorStr, opacity) {
    const mat = new THREE.SpriteMaterial({
      map: Tex.getGlowTexture(colorStr),
      transparent: true,
      opacity: opacity || 0.52,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const sp = new THREE.Sprite(mat);
    sp.position.set(x, y, z);
    sp.scale.set(scale, scale, 1);
    worldGroup.add(sp);
    return sp;
  }

  // ================= 1. LIGHTING & RAINY NIGHT ATMOSPHERE =================
  scene.background = new THREE.Color(0x080e1b);
  scene.fog = new THREE.FogExp2(0x0a1324, 0.0048);

  const hemi = new THREE.HemisphereLight(0x6c96cf, 0x223045, 0.96);
  scene.add(hemi);

  const moonDir = new THREE.DirectionalLight(0x90baee, 0.5);
  moonDir.position.set(60, 110, -70);
  scene.add(moonDir);

  const heroLights = [
    { x: 118, y: 6.5, z: -104, color: 0xfff0d6, intensity: 2.3, dist: 46 }, // NE 7-11 & 復興路
    { x: 28, y: 5.5, z: -108, color: 0xff9a4d, intensity: 2.2, dist: 42 },  // 霸味薑母鴨 & 狂一鍋
    { x: -35, y: 5.5, z: -108, color: 0xffcf82, intensity: 2.1, dist: 42 }, // 珍品鴨肉 & 義倆廚房
    { x: 126, y: 5.5, z: -18, color: 0xffc478, intensity: 2.1, dist: 42 },  // 中華路 忠將蔥蔬餅
    { x: -22, y: 5.5, z: 108, color: 0xffbe72, intensity: 2.0, dist: 40 },  // 公園路 永和豆漿
    { x: -64, y: 12.0, z: -48, color: 0x5eb4ff, intensity: 2.3, dist: 52 }, // 新莊棒球場 (NW)
    { x: 8, y: 9.0, z: 58, color: 0xdff0ff, intensity: 2.0, dist: 42 },     // 戶外籃球場 (公園路側!)
    { x: -72, y: 9.0, z: 6, color: 0xd8f5e8, intensity: 2.0, dist: 42 },    // 戶外網球場 (和興街側)
    { x: -56, y: 9.0, z: 54, color: 0xffd088, intensity: 2.2, dist: 44 },   // 新莊國民運動中心 (公園路11號)
    { x: 56, y: 11.0, z: -44, color: 0xffe4b8, intensity: 1.9, dist: 48 },  // 新莊田徑場 (NE)
    { x: 64, y: 5.5, z: 52, color: 0xffbe6b, intensity: 1.9, dist: 38 },    // 景觀湖木橋 (SE)
  ];
  heroLights.forEach((hl) => {
    const pl = new THREE.PointLight(hl.color, hl.intensity, hl.dist, 1.55);
    pl.position.set(hl.x, hl.y, hl.z);
    scene.add(pl);
  });

  // ================= 2. PBR WET ROADS, INTERLOCKING BRICK SIDEWALKS & LUSH GRASS =================
  const baseGround = new THREE.Mesh(
    new THREE.PlaneGeometry(500, 460),
    new THREE.MeshStandardMaterial({ color: 0x0e1420, roughness: 0.72, metalness: 0.1 })
  );
  baseGround.rotation.x = -Math.PI / 2;
  baseGround.position.y = -0.05;
  worldGroup.add(baseGround);

  // Helper to clone a texture with aspect-correct repeat so bricks/tiles/asphalt never stretch
  function cloneRepeat(tex, rx, ry) {
    if (!tex || typeof tex.clone !== 'function') return tex;
    const t = tex.clone();
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(rx, ry);
    t.needsUpdate = true;
    return t;
  }

  // A. 一般道路 (Deep Charcoal-Black Coarse Asphalt with Tire Wear & Rain Puddle Roughness)
  const roadMaps = Tex.getRoadAsphaltMaps();
  const asphaltMatEW = new THREE.MeshStandardMaterial({
    map: cloneRepeat(roadMaps.map, 46, 3),
    roughnessMap: cloneRepeat(roadMaps.roughnessMap, 46, 3),
    color: 0xffffff,
    roughness: 0.95,
    metalness: 0.08,
  });
  const asphaltMatNS = new THREE.MeshStandardMaterial({
    map: cloneRepeat(roadMaps.map, 3, 42),
    roughnessMap: cloneRepeat(roadMaps.roughnessMap, 3, 42),
    color: 0xffffff,
    roughness: 0.95,
    metalness: 0.08,
  });
  const roadMats = [asphaltMatEW, asphaltMatNS];

  const r = cfg.roads;
  [-1, 1].forEach((dir) => {
    const rz = dir < 0 ? r.northZ : r.southZ;
    const road = new THREE.Mesh(new THREE.PlaneGeometry(380, r.width), asphaltMatEW);
    road.rotation.x = -Math.PI / 2;
    road.position.set(0, 0.01, rz);
    worldGroup.add(road);
  });
  [-1, 1].forEach((dir) => {
    const rx = dir < 0 ? r.westX : r.eastX;
    const road = new THREE.Mesh(new THREE.PlaneGeometry(r.width, 340), asphaltMatNS);
    road.rotation.x = -Math.PI / 2;
    road.position.set(rx, 0.015, 0);
    worldGroup.add(road);
  });

  const yellowLineMat = new THREE.MeshBasicMaterial({ color: 0xe2aa2b });
  const whiteLineMat = new THREE.MeshBasicMaterial({ color: 0xd8e3f2 });
  const redCurbMat = new THREE.MeshBasicMaterial({ color: 0xd43131 });

  function addHorizontalRoadLines(zCenter) {
    [[-185, -132], [-104, 104], [132, 185]].forEach(([x1, x2]) => {
      const len = x2 - x1;
      const cx = (x1 + x2) / 2;
      [-0.22, 0.22].forEach((off) => {
        const yl = new THREE.Mesh(new THREE.PlaneGeometry(len, 0.14), yellowLineMat);
        yl.rotation.x = -Math.PI / 2;
        yl.position.set(cx, 0.03, zCenter + off);
        worldGroup.add(yl);
      });
      [-8.55, 8.55].forEach((off) => {
        const rl = new THREE.Mesh(new THREE.PlaneGeometry(len, 0.16), redCurbMat);
        rl.rotation.x = -Math.PI / 2;
        rl.position.set(cx, 0.03, zCenter + off);
        worldGroup.add(rl);
      });
      for (let x = x1 + 3; x < x2 - 3; x += 9) {
        [-4.5, 4.5].forEach((off) => {
          const dl = new THREE.Mesh(new THREE.PlaneGeometry(4, 0.12), whiteLineMat);
          dl.rotation.x = -Math.PI / 2;
          dl.position.set(x, 0.03, zCenter + off);
          worldGroup.add(dl);
        });
      }
    });
  }

  function addVerticalRoadLines(xCenter) {
    [[-165, -112], [-84, 84], [112, 165]].forEach(([z1, z2]) => {
      const len = z2 - z1;
      const cz = (z1 + z2) / 2;
      [-0.22, 0.22].forEach((off) => {
        const yl = new THREE.Mesh(new THREE.PlaneGeometry(0.14, len), yellowLineMat);
        yl.rotation.x = -Math.PI / 2;
        yl.position.set(xCenter + off, 0.03, cz);
        worldGroup.add(yl);
      });
      [-8.55, 8.55].forEach((off) => {
        const rl = new THREE.Mesh(new THREE.PlaneGeometry(0.16, len), redCurbMat);
        rl.rotation.x = -Math.PI / 2;
        rl.position.set(xCenter + off, 0.03, cz);
        worldGroup.add(rl);
      });
      for (let z = z1 + 3; z < z2 - 3; z += 9) {
        [-4.5, 4.5].forEach((off) => {
          const dl = new THREE.Mesh(new THREE.PlaneGeometry(0.12, 4), whiteLineMat);
          dl.rotation.x = -Math.PI / 2;
          dl.position.set(xCenter + off, 0.03, z);
          worldGroup.add(dl);
        });
      }
    });
  }

  addHorizontalRoadLines(r.northZ);
  addHorizontalRoadLines(r.southZ);
  addVerticalRoadLines(r.westX);
  addVerticalRoadLines(r.eastX);

  function addCrosswalk(cx, cz, verticalRoad) {
    for (let i = -3; i <= 3; i++) {
      const stripe = new THREE.Mesh(
        new THREE.PlaneGeometry(verticalRoad ? 1.1 : 3.6, verticalRoad ? 3.6 : 1.1),
        whiteLineMat
      );
      stripe.rotation.x = -Math.PI / 2;
      stripe.position.set(cx + (verticalRoad ? i * 2.1 : 0), 0.032, cz + (verticalRoad ? 0 : i * 2.1));
      worldGroup.add(stripe);
    }
  }

  const scooterBoxMat = new THREE.MeshBasicMaterial({ map: Tex.getScooterBoxTexture(), transparent: true, opacity: 0.85 });
  function addScooterBox(x, z, rotZ) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(6.8, 4.4), scooterBoxMat);
    m.rotation.x = -Math.PI / 2;
    m.rotation.z = rotZ;
    m.position.set(x, 0.034, z);
    worldGroup.add(m);
  }

  const intersections = [
    { x: r.eastX, z: r.northZ, names: ['中華路一段', '復興路一段'] },
    { x: r.westX, z: r.northZ, names: ['和興街', '復興路一段'] },
    { x: r.eastX, z: r.southZ, names: ['中華路一段', '公園路'] },
    { x: r.westX, z: r.southZ, names: ['和興街', '公園路'] },
  ];
  intersections.forEach((ix) => {
    addCrosswalk(ix.x, ix.z - 11.5, true);
    addCrosswalk(ix.x, ix.z + 11.5, true);
    addCrosswalk(ix.x - 11.5, ix.z, false);
    addCrosswalk(ix.x + 11.5, ix.z, false);
    addScooterBox(ix.x + 4.3, ix.z + 16.5, 0);
    addScooterBox(ix.x - 4.3, ix.z - 16.5, Math.PI);
    addScooterBox(ix.x - 16.5, ix.z + 4.3, -Math.PI / 2);
    addScooterBox(ix.x + 16.5, ix.z - 4.3, Math.PI / 2);
  });
  addCrosswalk(r.eastX, 0, true);
  addCrosswalk(r.westX, 0, true);
  addCrosswalk(0, r.northZ, false);
  addCrosswalk(0, r.southZ, false);

  // B. 街道人行道 (Warm Sandstone/Terracotta-Grey Interlocking Brick Pavers + BumpMap!)
  const swMaps = Tex.getSidewalkMaps();
  function makeSidewalkMat(rx, ry) {
    return new THREE.MeshStandardMaterial({
      map: cloneRepeat(swMaps.map, rx, ry),
      bumpMap: cloneRepeat(swMaps.bumpMap, rx, ry),
      bumpScale: 0.065,
      color: 0xdad4cc,
      roughness: 0.68,
      metalness: 0.05,
    });
  }
  const sidewalkParkMat = makeSidewalkMat(38, 32);
  const sidewalkOuterEWMat = makeSidewalkMat(56, 6);
  const sidewalkOuterNSMat = makeSidewalkMat(6, 52);
  const sidewalkMats = [sidewalkParkMat, sidewalkOuterEWMat, sidewalkOuterNSMat];

  const parkSidewalk = new THREE.Mesh(new THREE.BoxGeometry(218, 0.16, 178), sidewalkParkMat);
  parkSidewalk.position.set(0, 0.08, 0);
  worldGroup.add(parkSidewalk);

  // Yellow Taiwanese Tactile Guide Strips (導盲磚) around park perimeter sidewalk!
  const tactileMat = new THREE.MeshStandardMaterial({ map: Tex.getTactilePavingTexture(), roughness: 0.5 });
  const tactN = new THREE.Mesh(new THREE.PlaneGeometry(212, 0.42), tactileMat);
  tactN.rotation.x = -Math.PI / 2;
  tactN.position.set(0, 0.168, -87.4);
  const tactS = tactN.clone();
  tactS.position.z = 87.4;
  const tactE = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 172), tactileMat);
  tactE.rotation.x = -Math.PI / 2;
  tactE.position.set(107.4, 0.168, 0);
  const tactW = tactE.clone();
  tactW.position.x = -107.4;
  worldGroup.add(tactN, tactS, tactE, tactW);

  // C. 草地 (Rich Matte Emerald Mowed Park Grass Lawn + Blade BumpMap!)
  const grassMaps = Tex.getParkGrassMaps();
  const parkGrassMat = new THREE.MeshStandardMaterial({
    map: grassMaps.map,
    bumpMap: grassMaps.bumpMap,
    bumpScale: 0.1,
    color: 0xc2dec2,
    roughness: 0.96,
    metalness: 0.0,
  });
  const parkGrass = new THREE.Mesh(new THREE.BoxGeometry(202, 0.18, 162), parkGrassMat);
  parkGrass.position.set(0, 0.095, 0);
  worldGroup.add(parkGrass);

  [
    { x: -145, z: 0, w: 36, d: 300, mat: sidewalkOuterNSMat },
    { x: 145, z: 0, w: 36, d: 300, mat: sidewalkOuterNSMat },
    { x: 0, z: -125, w: 320, d: 36, mat: sidewalkOuterEWMat },
    { x: 0, z: 125, w: 320, d: 36, mat: sidewalkOuterEWMat },
  ].forEach((s) => {
    const sw = new THREE.Mesh(new THREE.BoxGeometry(s.w, 0.16, s.d), s.mat);
    sw.position.set(s.x, 0.08, s.z);
    worldGroup.add(sw);
  });

  // D. 公園內部步道與涼亭廣場 (Warm Ochre/Red-Clay & Cream Sandstone Plaza Tiles + BumpMap!)
  const parkTileMaps = Tex.getParkTileMaps();
  function makeParkTileMat(rx, ry) {
    return new THREE.MeshStandardMaterial({
      map: cloneRepeat(parkTileMaps.map, rx, ry),
      bumpMap: cloneRepeat(parkTileMaps.bumpMap, rx, ry),
      bumpScale: 0.055,
      color: 0xe6dcd2,
      roughness: 0.58,
      metalness: 0.08,
    });
  }
  const parkWalkEWMat = makeParkTileMat(42, 2);
  const parkWalkNSMat = makeParkTileMat(2, 34);
  const parkPlazaMat = makeParkTileMat(8, 8);
  const parkPavilionTileMat = makeParkTileMat(3, 3);
  const parkTileMats = [parkWalkEWMat, parkWalkNSMat, parkPlazaMat, parkPavilionTileMat];

  // Retained weathered stone curb concrete only for tree pits / bleachers / shoreline
  const concreteMat = new THREE.MeshStandardMaterial({
    map: Tex.getConcreteTexture('#5c636e'),
    roughness: 0.72,
    metalness: 0.06,
  });
  [
    { x: 0, z: -14, w: 204, d: 6.0, mat: parkWalkEWMat },   // Main E-W 林蔭大道
    { x: -28, z: 0, w: 5.5, d: 164, mat: parkWalkNSMat },   // West N-S boulevard
    { x: 32, z: 0, w: 5.5, d: 164, mat: parkWalkNSMat },    // East N-S boulevard
    { x: 0, z: 32, w: 204, d: 5.2, mat: parkWalkEWMat },    // South cross promenade (above 籃球場 & 國民運動中心)
  ].forEach((pp) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(pp.w, pp.d), pp.mat);
    m.rotation.x = -Math.PI / 2;
    m.position.set(pp.x, 0.2, pp.z);
    worldGroup.add(m);
  });

  // ================= 3. COMPLETE XINZHUANG SPORTS PARK FACILITIES =================

  // ---- 3A. Park Corner Monument Sign: 新北市新莊運動公園 ----
  (function buildParkMonument() {
    const g = new THREE.Group();
    g.position.set(96, 0.18, -79);
    g.rotation.y = Math.PI / 4;
    const base = new THREE.Mesh(
      new THREE.BoxGeometry(8.6, 2.5, 0.9),
      new THREE.MeshStandardMaterial({ map: Tex.getConcreteTexture('#35404f'), roughness: 0.45 })
    );
    base.position.y = 1.25;
    const signTex = Tex.createSignTexture({
      text: '新北市新莊運動公園',
      subtext: 'NEW TAIPEI XINZHUANG SPORTS PARK',
      bg: '#0c3042',
      fg: '#ffffff',
      accent: '#5ce8b8',
    });
    const plaque = new THREE.Mesh(new THREE.PlaneGeometry(7.8, 1.85), new THREE.MeshBasicMaterial({ map: signTex, fog: false }));
    plaque.position.set(0, 1.32, 0.48);
    g.add(base, plaque);
    worldGroup.add(g);
    // Tight rotated colliders along the 45° park monument signboard so player cannot walk through it!
    for (let d = -3.6; d <= 3.6; d += 1.44) {
      const mx = 96 + Math.cos(Math.PI / 4) * d;
      const mz = -79 - Math.sin(Math.PI / 4) * d;
      addCollider(mx - 0.65, mx + 0.65, mz - 0.65, mz + 0.65);
    }
    addWetReflection(96, -79, 10, 10, 'rgba(92,232,184,0.48)', 0.34);
  })();

  // ---- 3B. 新莊棒球場 (NW Quadrant — Walkable Open-Air Stadium with Diamond, Scoreboard, Grandstands & Live Game!) ----
  (function buildBaseballStadium() {
    const sx = -66, sz = -50;
    const g = new THREE.Group();
    g.position.set(sx, 0.18, sz);

    const wallMat = new THREE.MeshStandardMaterial({
      map: Tex.getStadiumCladdingTexture(),
      roughness: 0.48,
      metalness: 0.18,
    });
    const metalRoofMat = new THREE.MeshStandardMaterial({
      map: Tex.getMetalPanelTexture(),
      roughness: 0.34,
      metalness: 0.48,
    });

    // 1) Segmented Open-Air Circular Stadium Outer Wall (16 segments, leaving West & North Gates OPEN for walk-in!)
    const segCount = 16;
    const outerR = 29.0;
    const segW = 11.7;
    const wallH = 13.5;
    for (let i = 0; i < segCount; i++) {
      const a = (i / segCount) * Math.PI * 2; // 0=+X, PI/2=+Z, PI=-X(West/和興街), 1.5*PI=-Z(North/復興路)
      const isWestGate = i === 8;
      const isNorthGate = i === 12;
      const wx = Math.cos(a) * outerR;
      const wz = Math.sin(a) * outerR;

      if (isWestGate || isNorthGate) {
        // Open walk-in archway (clear 6.8m wide × 4.6m tall entrance portal!)
        const lintel = new THREE.Mesh(new THREE.BoxGeometry(segW, wallH - 4.6, 1.4), wallMat);
        lintel.position.set(wx, 4.6 + (wallH - 4.6) / 2, wz);
        lintel.rotation.y = -a + Math.PI / 2;
        g.add(lintel);

        // Gate pillars on left/right edges of portal
        const sideMat = new THREE.MeshStandardMaterial({ color: 0x1d3a66, roughness: 0.4, metalness: 0.3 });
        [-4.5, 4.5].forEach((off) => {
          const px = wx + Math.cos(a + Math.PI / 2) * off;
          const pz = wz + Math.sin(a + Math.PI / 2) * off;
          const pil = new THREE.Mesh(new THREE.BoxGeometry(1.4, 4.6, 1.6), sideMat);
          pil.position.set(px, 2.3, pz);
          pil.rotation.y = -a + Math.PI / 2;
          g.add(pil);
        });

        // Glowing Welcome Entrance Banner right above the open gate
        const gateTex = Tex.createSignTexture({
          text: isWestGate ? '新莊棒球場 · 主入口' : '新莊棒球場 · 北側入口',
          subtext: 'LIVE 棒球比賽進行中 · 歡迎直接步入觀賽',
          bg: '#092554',
          fg: '#ffffff',
          accent: '#54ccff',
        });
        const gSign = new THREE.Mesh(new THREE.PlaneGeometry(8.6, 1.9), new THREE.MeshBasicMaterial({ map: gateTex, fog: false }));
        const outX = Math.cos(a) * (outerR + 0.85);
        const outZ = Math.sin(a) * (outerR + 0.85);
        gSign.position.set(outX, 5.7, outZ);
        gSign.rotation.y = -a + Math.PI / 2;
        g.add(gSign);
      } else {
        const panel = new THREE.Mesh(new THREE.BoxGeometry(segW, wallH, 1.4), wallMat);
        panel.position.set(wx, wallH / 2, wz);
        panel.rotation.y = -a + Math.PI / 2;
        g.add(panel);

        // Perimeter arc colliders (2 small boxes per solid segment so player can't clip walls, while gates stay 100% open)
        [-2.7, 2.7].forEach((tang) => {
          const cx = sx + wx + Math.cos(a + Math.PI / 2) * tang;
          const cz = sz + wz + Math.sin(a + Math.PI / 2) * tang;
          addCollider(cx - 2.2, cx + 2.2, cz - 2.2, cz + 2.2);
        });
      }
    }

    // Hollow Open-Center Stadium Roof Ring (open sky above the diamond so stars/rain/snow fall right onto the field!)
    const roofRing = new THREE.Mesh(new THREE.TorusGeometry(28.4, 1.45, 8, 24), metalRoofMat);
    roofRing.rotation.x = Math.PI / 2;
    roofRing.position.y = 14.2;
    g.add(roofRing);

    // Signature Fubon Guardians Blue & White Exterior Light Bands
    const band1 = new THREE.Mesh(
      new THREE.CylinderGeometry(29.85, 29.85, 0.55, 24, 1, true),
      new THREE.MeshBasicMaterial({ color: 0x35a2ff, fog: false })
    );
    band1.position.y = 11.2;
    const band2 = new THREE.Mesh(
      new THREE.CylinderGeometry(29.9, 29.9, 0.26, 24, 1, true),
      new THREE.MeshBasicMaterial({ color: 0xe6f6ff, fog: false })
    );
    band2.position.y = 12.1;
    g.add(band1, band2);

    // 2) Full Walkable Baseball Diamond & Outfield Field Surface!
    const fieldMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(56, 56),
      new THREE.MeshStandardMaterial({
        map: Tex.getBaseballFieldTexture(),
        roughness: 0.82,
        metalness: 0.04,
      })
    );
    fieldMesh.rotation.x = -Math.PI / 2;
    fieldMesh.position.y = 0.06;
    g.add(fieldMesh);

    // Slight raised dirt pitcher's mound in the infield
    const moundMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(1.1, 2.1, 0.22, 14),
      new THREE.MeshStandardMaterial({ color: 0xa6633f, roughness: 0.92 })
    );
    moundMesh.position.set(-4, 0.14, 3);
    g.add(moundMesh);

    // 3) Outfield Padded Home-Run Wall (NE arc) with Yellow Top Rail
    const hrWallMat = new THREE.MeshStandardMaterial({ color: 0x0d2b5c, roughness: 0.65 });
    const hrTopMat = new THREE.MeshBasicMaterial({ color: 0xf7d136, fog: false });
    for (let i = -3; i <= 3; i++) {
      const a = -Math.PI / 4 + i * 0.22; // Centered on NE (+X, -Z) center field
      const rWall = 23.8;
      const hx = Math.cos(a) * rWall;
      const hz = Math.sin(a) * rWall;
      const seg = new THREE.Mesh(new THREE.BoxGeometry(5.5, 2.3, 0.55), hrWallMat);
      seg.position.set(hx, 1.2, hz);
      seg.rotation.y = -a + Math.PI / 2;
      const rail = new THREE.Mesh(new THREE.BoxGeometry(5.5, 0.16, 0.6), hrTopMat);
      rail.position.set(hx, 2.4, hz);
      rail.rotation.y = -a + Math.PI / 2;
      g.add(seg, rail);
    }

    // 4) Giant Illuminated Outfield LED Scoreboard (facing Home Plate!)
    const sbGroup = new THREE.Group();
    sbGroup.position.set(17.5, 10.2, -17.5);
    sbGroup.rotation.y = -Math.PI / 4;
    const sbFrame = new THREE.Mesh(
      new THREE.BoxGeometry(16.6, 8.6, 0.8),
      new THREE.MeshStandardMaterial({ color: 0x101824, roughness: 0.5, metalness: 0.5 })
    );
    const sbScreen = new THREE.Mesh(
      new THREE.PlaneGeometry(15.6, 7.8),
      new THREE.MeshBasicMaterial({ map: Tex.getBaseballScoreboardTexture(), fog: false })
    );
    sbScreen.position.z = 0.45;
    sbGroup.add(sbFrame, sbScreen);
    [-6.2, 6.2].forEach((px) => {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.4, 10.2, 8), new THREE.MeshStandardMaterial({ color: 0x3b485c, metalness: 0.6 }));
      leg.position.set(px, -5.1, -0.2);
      sbGroup.add(leg);
    });
    g.add(sbGroup);

    // 5) Tiered Spectator Grandstand Bleachers (curving behind Home Plate, 3B & 1B!)
    const tierConcrete = new THREE.MeshStandardMaterial({ map: Tex.getConcreteTexture('#4b5563'), roughness: 0.72 });
    const seatBlueMat = new THREE.MeshStandardMaterial({ color: 0x1a56b0, roughness: 0.5 });
    const railSteelMat = new THREE.MeshStandardMaterial({ color: 0xc2ccd8, metalness: 0.7, roughness: 0.3 });
    for (let s = 0; s < 6; s++) {
      // Arc from South-East (+72°) around South-West Home Plate (+135°) to South-West-West (+152°)
      const a = Math.PI * 0.35 + s * 0.24;
      for (let tier = 0; tier < 4; tier++) {
        const tr = 23.2 + tier * 1.15;
        const th = 0.6 + tier * 0.72;
        const step = new THREE.Mesh(new THREE.BoxGeometry(6.0, 0.68, 1.1), tierConcrete);
        step.position.set(Math.cos(a) * tr, th, Math.sin(a) * tr);
        step.rotation.y = -a + Math.PI / 2;
        const seat = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.22, 0.55), seatBlueMat);
        seat.position.set(Math.cos(a) * (tr - 0.1), th + 0.4, Math.sin(a) * (tr - 0.1));
        seat.rotation.y = -a + Math.PI / 2;
        g.add(step, seat);
      }
      // Front safety railing separating bleachers from infield warning track
      const fr = 22.1;
      const rail = new THREE.Mesh(new THREE.BoxGeometry(5.8, 0.08, 0.08), railSteelMat);
      rail.position.set(Math.cos(a) * fr, 1.05, Math.sin(a) * fr);
      rail.rotation.y = -a + Math.PI / 2;
      g.add(rail);
    }

    // Bright interior field lighting so players, bases, and flying ball read crisply at night!
    const fieldLight = new THREE.PointLight(0xeef6ff, 2.4, 62, 1.35);
    fieldLight.position.set(sx, 18.5, sz);
    scene.add(fieldLight);

    // Exterior Landmark Signage & West Ticket Awning
    const signTexN = Tex.createSignTexture({
      text: '新莊棒球場',
      subtext: 'XINZHUANG BASEBALL STADIUM · 和興街66號',
      bg: '#092554',
      fg: '#ffffff',
      accent: '#54ccff',
    });
    const signN = new THREE.Mesh(new THREE.PlaneGeometry(16, 3.6), new THREE.MeshBasicMaterial({ map: signTexN, fog: false }));
    signN.rotation.y = Math.PI;
    signN.position.set(0, 9.5, -29.8);
    g.add(signN);

    const signW = new THREE.Mesh(new THREE.PlaneGeometry(15, 3.4), new THREE.MeshBasicMaterial({ map: signTexN, fog: false }));
    signW.rotation.y = -Math.PI / 2;
    signW.position.set(-29.8, 9.5, 0);
    g.add(signW);

    const awning = new THREE.Mesh(
      new THREE.BoxGeometry(5.2, 0.36, 15),
      new THREE.MeshStandardMaterial({ color: 0x2d415e, roughness: 0.32, metalness: 0.48 })
    );
    awning.position.set(-31.8, 4.4, 0);
    g.add(awning);
    addShelter(sx - 35, sx - 28.5, sz - 8, sz + 8, '棒球場售票口雨遮');
    addWetReflection(sx, sz - 32, 22, 10, 'rgba(66,175,255,0.65)', 0.4);
    addWetReflection(sx - 32, sz, 10, 20, 'rgba(66,175,255,0.62)', 0.4);

    // 4 Towering Stadium Floodlight Masts
    const poleMat = new THREE.MeshStandardMaterial({ color: 0x4b5a70, metalness: 0.6, roughness: 0.4 });
    [[-21, -21], [21, -21], [-21, 21], [21, 21]].forEach(([tx, tz]) => {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.8, 34, 8), poleMat);
      pole.position.set(tx, 17, tz);
      g.add(pole);
      const bank = new THREE.Mesh(new THREE.BoxGeometry(5.6, 2.6, 1.1), new THREE.MeshBasicMaterial({ color: 0xd4eeff, fog: false }));
      bank.position.set(tx, 34, tz);
      bank.lookAt(sx, 12, sz);
      g.add(bank);
      addGlowSprite(sx + tx, 34.5, sz + tz, 19, 'rgba(130,200,255,0.55)', 0.46);
      addGlowSprite(sx + tx, 36.2, sz + tz, 3.0, 'rgba(255,60,50,0.95)', 0.78);
    });

    worldGroup.add(g);
    mapBuildings.push({ type: 'circle', x: sx, z: sz, r: 28, color: '#1b4735', label: '新莊棒球場(可進入)' });

    // Publish exact world-space diamond coordinates for live animated baseball match in npcs.js!
    baseballStadium = {
      cx: sx,
      cz: sz,
      home:  { x: sx - 12, z: sz + 11 },
      mound: { x: sx - 4,  z: sz + 3 },
      b1:    { x: sx - 1,  z: sz + 12 },
      b2:    { x: sx + 4,  z: sz - 4 },
      b3:    { x: sx - 13, z: sz - 1 },
      lf:    { x: sx - 5,  z: sz - 16 },
      cf:    { x: sx + 11, z: sz - 11 },
      rf:    { x: sx + 15, z: sz + 4 },
      ss:    { x: sx - 6,  z: sz - 4 },
      p2b:   { x: sx + 3,  z: sz + 4 },
    };

    interactables.push({
      id: 'baseball_cheer',
      x: sx - 19, z: sz + 14, radius: 7.5,
      prompt: '在棒球場看台為富邦悍將大聲加油',
      thought: '「悍將加油！安打全壘打！」全場球迷一起揮舞加油棒，現場看夜間職棒的熱血氣氛讓人全身發熱！',
      warmthDelta: 15,
      sfx: 'cheer',
    });
  })();

  // ---- 3C. 戶外籃球場 (2 Full Outdoor Basketball Courts — RIGHT ALONG 公園路南側!) ----
  (function buildBasketballCourts() {
    const bx = 4, bz = 58;
    const courtTex = Tex.getBasketballCourtTexture();
    const courtMat = new THREE.MeshStandardMaterial({ map: courtTex, roughness: 0.25, metalness: 0.25 });
    const poleMat = new THREE.MeshStandardMaterial({ color: 0x263140, metalness: 0.65, roughness: 0.35 });
    const glassMat = new THREE.MeshStandardMaterial({ color: 0xdcf0ff, transparent: true, opacity: 0.55, roughness: 0.1 });
    const rimMat = new THREE.MeshStandardMaterial({ color: 0xe65c22, metalness: 0.5, roughness: 0.35 });
    const netMat = new THREE.MeshBasicMaterial({ color: 0xf2f4f8, wireframe: true });

    function makeBasketballHoop(hx, hz, facingZ) {
      const hg = new THREE.Group();
      hg.position.set(hx, 0.22, hz);
      if (facingZ < 0) hg.rotation.y = Math.PI;
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 3.6, 8), poleMat);
      post.position.set(0, 1.8, -0.8);
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 1.25), poleMat);
      arm.position.set(0, 3.35, -0.2);
      const board = new THREE.Mesh(new THREE.BoxGeometry(1.85, 1.15, 0.06), glassMat);
      board.position.set(0, 3.45, 0.4);
      const border = new THREE.Mesh(new THREE.BoxGeometry(1.9, 1.2, 0.04), new THREE.MeshBasicMaterial({ color: 0xffffff, wireframe: true }));
      border.position.set(0, 3.45, 0.41);
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.025, 8, 16), rimMat);
      rim.rotation.x = Math.PI / 2;
      rim.position.set(0, 3.05, 0.72);
      const net = new THREE.Mesh(new THREE.CylinderGeometry(0.23, 0.13, 0.44, 10, 2, true), netMat);
      net.position.set(0, 2.82, 0.72);

      hg.add(post, arm, board, border, rim, net);
      worldGroup.add(hg);
    }

    [-10, 10].forEach((dx) => {
      const cx = bx + dx;
      const surf = new THREE.Mesh(new THREE.PlaneGeometry(16, 30), courtMat);
      surf.rotation.x = -Math.PI / 2;
      surf.position.set(cx, 0.22, bz);
      worldGroup.add(surf);

      makeBasketballHoop(cx, bz - 13.4, 1);
      makeBasketballHoop(cx, bz + 13.4, -1);
    });

    // Court light poles
    [[-20, -14], [20, -14], [-20, 14], [20, 14]].forEach(([lx, lz]) => {
      const lp = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.14, 8.5, 8), poleMat);
      lp.position.set(bx + lx, 4.4, bz + lz);
      worldGroup.add(lp);
      addGlowSprite(bx + lx, 8.6, bz + lz, 5.2, 'rgba(220,242,255,0.72)', 0.48);
    });

    mapBuildings.push({ type: 'rect', x: bx - 19, z: bz - 15, w: 38, h: 30, color: '#27524f', label: '籃球場' });
    interactables.push({
      id: 'basketball_court',
      x: bx, z: bz, radius: 7.5,
      prompt: '站在公園路旁的戶外籃球場中線',
      thought: '緊鄰公園路的戶外籃球場平常晚上總是擠滿鬥牛的球友，路過就能聽見清脆的運球聲。',
    });
  })();

  // ---- 3D. 戶外網球場 (2 Full Regulation Tennis Courts along 和興街西側!) ----
  (function buildTennisCourts() {
    const tx = -72, tz = 6;
    const courtTex = Tex.getTennisCourtTexture();
    const courtMat = new THREE.MeshStandardMaterial({ map: courtTex, roughness: 0.24, metalness: 0.22 });
    const fenceMat = new THREE.MeshBasicMaterial({
      map: Tex.getChainLinkTexture(),
      transparent: true,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const fPoleMat = new THREE.MeshStandardMaterial({ color: 0x1e4030, metalness: 0.55, roughness: 0.4 });
    const netMat = new THREE.MeshBasicMaterial({ color: 0xdfe6ee, wireframe: true });

    [-10.5, 10.5].forEach((dx) => {
      const cx = tx + dx;
      const surf = new THREE.Mesh(new THREE.PlaneGeometry(18, 32), courtMat);
      surf.rotation.x = -Math.PI / 2;
      surf.position.set(cx, 0.22, tz);
      worldGroup.add(surf);

      const netMesh = new THREE.Mesh(new THREE.PlaneGeometry(13.2, 1.05, 18, 3), netMat);
      netMesh.position.set(cx, 0.76, tz);
      const topTape = new THREE.Mesh(new THREE.BoxGeometry(13.2, 0.08, 0.06), new THREE.MeshBasicMaterial({ color: 0xf4f7fa }));
      topTape.position.set(cx, 1.28, tz);
      [-6.7, 6.7].forEach((px) => {
        const np = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.06, 1.25, 8), fPoleMat);
        np.position.set(cx + px, 0.8, tz);
        worldGroup.add(np);
      });
      worldGroup.add(netMesh, topTape);
    });

    const fw = 42, fd = 34, fh = 3.8;
    const fNorth = new THREE.Mesh(new THREE.PlaneGeometry(fw, fh), fenceMat);
    fNorth.position.set(tx, 0.2 + fh / 2, tz - fd / 2);
    const fSouth = fNorth.clone();
    fSouth.position.z = tz + fd / 2;
    const fWest = new THREE.Mesh(new THREE.PlaneGeometry(fd, fh), fenceMat);
    fWest.rotation.y = Math.PI / 2;
    fWest.position.set(tx - fw / 2, 0.2 + fh / 2, tz);
    [-10, 10].forEach((dz) => {
      const fE = new THREE.Mesh(new THREE.PlaneGeometry(14, fh), fenceMat);
      fE.rotation.y = Math.PI / 2;
      fE.position.set(tx + fw / 2, 0.2 + fh / 2, tz + dz);
      worldGroup.add(fE);
    });
    worldGroup.add(fNorth, fSouth, fWest);

    for (let px = -fw / 2; px <= fw / 2; px += 7) {
      [-fd / 2, fd / 2].forEach((pz) => {
        const p = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, fh, 6), fPoleMat);
        p.position.set(tx + px, 0.2 + fh / 2, tz + pz);
        worldGroup.add(p);
      });
    }
    [[-21, -17], [21, -17], [-21, 17], [21, 17]].forEach(([lx, lz]) => {
      const lp = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.15, 9.2, 8), fPoleMat);
      lp.position.set(tx + lx, 4.7, tz + lz);
      worldGroup.add(lp);
      addGlowSprite(tx + lx, 9.4, tz + lz, 5.8, 'rgba(215,248,235,0.75)', 0.5);
    });

    addCollider(tx - fw / 2 - 0.3, tx + fw / 2 + 0.3, tz - fd / 2 - 0.3, tz - fd / 2 + 0.3);
    addCollider(tx - fw / 2 - 0.3, tx + fw / 2 + 0.3, tz + fd / 2 - 0.3, tz + fd / 2 + 0.3);
    addCollider(tx - fw / 2 - 0.3, tx - fw / 2 + 0.3, tz - fd / 2, tz + fd / 2);

    mapBuildings.push({ type: 'rect', x: tx - 21, z: tz - 17, w: 42, h: 34, color: '#1d4c66', label: '網球場' });
    interactables.push({
      id: 'tennis_court',
      x: tx + 10, z: tz, radius: 6.5,
      prompt: '走進新莊網球場看藍綠硬地球場',
      thought: '鐵絲網圍籬外的和興街靜悄悄的，藍綠色的硬地球場在夜燈下顯得格外清新。',
    });
  })();

  // ---- 3E. 新莊國民運動中心 (SW Quadrant — 公園路 11 號, facing 公園路南側!) ----
  (function buildSportsCenter() {
    const cx = -58, cz = 56;
    const g = new THREE.Group();
    g.position.set(cx, 0.18, cz);

    const body = new THREE.Mesh(
      new THREE.BoxGeometry(40, 12.5, 26),
      new THREE.MeshStandardMaterial({ map: Tex.getWoodSlatFacadeTexture(), roughness: 0.62, metalness: 0.06 })
    );
    body.position.y = 6.25;
    g.add(body);

    const roof = new THREE.Mesh(
      new THREE.BoxGeometry(44, 1.5, 30),
      new THREE.MeshStandardMaterial({ map: Tex.getConcreteTexture('#2a664b'), roughness: 0.56, metalness: 0.12 })
    );
    roof.position.y = 13.0;
    roof.rotation.z = -0.04;
    g.add(roof);

    // Warm illuminated curtain glass facing South (公園路 11 號) & West (和興街)
    const warmGlass = new THREE.MeshBasicMaterial({ map: Tex.getGlassCurtainTexture(true), fog: false });
    const facadeS = new THREE.Mesh(new THREE.PlaneGeometry(34, 8.6), warmGlass);
    facadeS.position.set(0, 5.2, 13.14);
    const facadeW = new THREE.Mesh(new THREE.PlaneGeometry(20, 8.6), warmGlass);
    facadeW.rotation.y = -Math.PI / 2;
    facadeW.position.set(-20.14, 5.2, 0);
    g.add(facadeS, facadeW);

    const signTex = Tex.createSignTexture({
      text: '新莊國民運動中心',
      subtext: '公園路11號 · 溫水游泳池 · 體適能中心',
      bg: '#0c3a30',
      fg: '#ffffff',
      accent: '#7cf5c4',
    });
    const signS = new THREE.Mesh(new THREE.PlaneGeometry(17, 3.4), new THREE.MeshBasicMaterial({ map: signTex, fog: false }));
    signS.position.set(0, 10.8, 13.24);
    g.add(signS);

    const awning = new THREE.Mesh(
      new THREE.BoxGeometry(16, 0.42, 5.2),
      new THREE.MeshStandardMaterial({ color: 0x29394a, metalness: 0.5, roughness: 0.3 })
    );
    awning.position.set(0, 4.1, 15.4);
    g.add(awning);
    addShelter(cx - 8, cx + 8, cz + 12.8, cz + 18.2, '國民運動中心門廊');
    addWetReflection(cx, cz + 18, 28, 12, 'rgba(255,210,125,0.62)', 0.42);

    // Hot Beverage Vending Machine next to entrance on 公園路!
    const vm = new THREE.Mesh(new THREE.BoxGeometry(1.5, 2.2, 1.1), new THREE.MeshStandardMaterial({ color: 0xe6edf5, roughness: 0.3 }));
    vm.position.set(12, 1.1, 13.8);
    const vmFront = new THREE.Mesh(new THREE.PlaneGeometry(1.25, 1.65), new THREE.MeshBasicMaterial({ color: 0xffe0b5, fog: false }));
    vmFront.position.set(12, 1.2, 14.38);
    g.add(vm, vmFront);
    addGlowSprite(cx + 12, 1.6, cz + 14.8, 3.2, 'rgba(255,215,150,0.8)', 0.52);

    worldGroup.add(g);
    addCollider(cx - 20.5, cx + 20.5, cz - 13.5, cz + 13.5);
    mapBuildings.push({ type: 'rect', x: cx - 20, z: cz - 13, w: 40, h: 26, color: '#1b4942', label: '國民運動中心' });

    interactables.push({
      id: 'vending_soup',
      x: cx + 12, z: cz + 16.2, radius: 4.5,
      prompt: '投幣買罐熱玉米濃湯 (NT$ 30)',
      cost: 30,
      itemName: '熱罐玉米濃湯',
      warmthDelta: 30,
      thought: '「叩咚」一聲滾出來的燙手鋁罐，先貼在臉頰上敷了五秒才拉開拉環。',
      sfx: 'vending',
    });
  })();

  // ---- 3F. 陽光草坪 (Sunlit Lawn) & 中央景觀涼亭 (With Exact Walkable Raised Floor Height!) ----
  (function buildSunlitLawnAndPavilion() {
    // Wide lush grass zone across Central-North (between 棒球場, 田徑場 & 林蔭大道)
    const lawnCenterX = 0, lawnCenterZ = -48;
    const stoneMat = new THREE.MeshStandardMaterial({ map: Tex.getConcreteTexture('#586270'), roughness: 0.45 });
    for (let i = -5; i <= 5; i++) {
      const step = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.65, 0.08, 10), stoneMat);
      step.position.set(lawnCenterX + i * 3.0, 0.21, lawnCenterZ + Math.sin(i * 0.55) * 4.0);
      worldGroup.add(step);
    }

    const bollardMat = new THREE.MeshStandardMaterial({ color: 0x262e38, metalness: 0.55, roughness: 0.4 });
    const bollardLampMat = new THREE.MeshBasicMaterial({ color: 0xffd288, fog: false });
    const lawnBollards = [
      [-18, -64], [-4, -64], [14, -64], [-18, -32], [14, -32],
      [-16, 4], [14, 4], [-16, 20], [16, 20],
    ];
    lawnBollards.forEach(([bx, bz]) => {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.95, 8), bollardMat);
      post.position.set(bx, 0.65, bz);
      const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.22, 8), bollardLampMat);
      lens.position.set(bx, 1.02, bz);
      worldGroup.add(post, lens);
      addGlowSprite(bx, 1.05, bz, 2.4, 'rgba(255,195,110,0.72)', 0.46);
      addWetReflection(bx, bz, 4.8, 4.8, 'rgba(130,195,110,0.34)', 0.32);
    });

    // 中央景觀涼亭 (Warm terracotta-sandstone plaza tile deck + dark cedar roof, registered in elevatedPlatforms!)
    const px = 2, pz = 6;
    const pavStep = new THREE.Mesh(
      new THREE.CylinderGeometry(7.0, 7.3, 0.22, 8),
      new THREE.MeshStandardMaterial({ map: Tex.getConcreteTexture('#58544e'), roughness: 0.68 })
    );
    pavStep.position.set(px, 0.26, pz);
    const pavBase = new THREE.Mesh(
      new THREE.CylinderGeometry(6.2, 6.5, 0.36, 8),
      parkPavilionTileMat
    );
    pavBase.position.set(px, 0.38, pz);
    const pavRoof = new THREE.Mesh(
      new THREE.ConeGeometry(7.4, 2.8, 8),
      new THREE.MeshStandardMaterial({ map: Tex.getBarkTexture(), color: 0x5c4230, roughness: 0.58 })
    );
    pavRoof.position.set(px, 6.0, pz);
    worldGroup.add(pavStep, pavBase, pavRoof);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.2, 4.3, 8), bollardMat);
      col.position.set(px + Math.cos(a) * 5.2, 2.7, pz + Math.sin(a) * 5.2);
      worldGroup.add(col);
    }
    addGlowSprite(px, 4.5, pz, 5.4, 'rgba(255,205,120,0.75)', 0.52);
    addShelter(px - 5.5, px + 5.5, pz - 5.5, pz + 5.5, '陽光草坪景觀涼亭');
    // Register exact raised walkable floor heights so player & NPCs NEVER sink into the floor!
    elevatedPlatforms.push({ type: 'circle', x: px, z: pz, r: 6.3, topY: 0.56 });
    elevatedPlatforms.push({ type: 'circle', x: px, z: pz, r: 7.2, topY: 0.37 });

    mapBuildings.push({ type: 'rect', x: -22, z: -66, w: 46, h: 42, color: '#1f422b', label: '陽光草坪' });
  })();

  // ---- 3G. 新莊體育館 (East-Center — 中華路一段 75 號, facing 中華路一段!) ----
  (function buildGymnasium() {
    const gx = 68, gz = 6;
    const g = new THREE.Group();
    g.position.set(gx, 0.18, gz);

    const plaza = new THREE.Mesh(new THREE.BoxGeometry(42, 0.32, 38), parkPlazaMat);
    plaza.position.y = 0.16;
    g.add(plaza);

    const base = new THREE.Mesh(
      new THREE.BoxGeometry(34, 10, 30),
      new THREE.MeshStandardMaterial({ map: Tex.getMetalPanelTexture(), roughness: 0.34, metalness: 0.52 })
    );
    base.position.y = 5.3;
    g.add(base);

    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(20, 22, 12, 0, Math.PI * 2, 0, Math.PI * 0.46),
      new THREE.MeshStandardMaterial({ map: Tex.getMetalPanelTexture(), color: 0xd6e6f5, roughness: 0.26, metalness: 0.62 })
    );
    dome.scale.set(0.95, 0.52, 0.92);
    dome.position.y = 9.5;
    g.add(dome);

    // Glowing glass lobby facing East (中華路一段 75 號!)
    const lobby = new THREE.Mesh(
      new THREE.PlaneGeometry(22, 6.2),
      new THREE.MeshBasicMaterial({ map: Tex.getGlassCurtainTexture(false), fog: false })
    );
    lobby.rotation.y = Math.PI / 2;
    lobby.position.set(17.15, 3.6, 0);
    g.add(lobby);

    const signTex = Tex.createSignTexture({
      text: '新莊體育館',
      subtext: '中華路一段75號 · XINZHUANG GYMNASIUM',
      bg: '#10243d',
      fg: '#ffffff',
      accent: '#7cd4ff',
    });
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(15, 3.4), new THREE.MeshBasicMaterial({ map: signTex, fog: false }));
    sign.rotation.y = Math.PI / 2;
    sign.position.set(17.25, 8.6, 0);
    g.add(sign);

    const canopy = new THREE.Mesh(
      new THREE.BoxGeometry(5, 0.45, 18),
      new THREE.MeshStandardMaterial({ color: 0x324155, roughness: 0.3, metalness: 0.5 })
    );
    canopy.position.set(19.5, 4.4, 0);
    g.add(canopy);
    addShelter(gx + 16.5, gx + 22.5, gz - 9, gz + 9, '新莊體育館大門雨遮');
    addWetReflection(gx + 21, gz, 10, 22, 'rgba(130,205,255,0.6)', 0.38);

    worldGroup.add(g);
    addCollider(gx - 17.5, gx + 17.5, gz - 15.5, gz + 15.5);
    elevatedPlatforms.push({ type: 'rect', minX: gx - 21, maxX: gx + 21, minZ: gz - 19, maxZ: gz + 19, topY: 0.5 });
    mapBuildings.push({ type: 'rect', x: gx - 17, z: gz - 15, w: 34, h: 30, color: '#274060', label: '新莊體育館' });
  })();

  // ---- 3H. 新莊田徑場 (NE Quadrant — Vivid Granular Brick-Red PU Track + Striped Soccer Pitch + Grandstand!) ----
  let trackSurfaceMat = null;
  (function buildTrackField() {
    const tx = 62, tz = -46;
    const g = new THREE.Group();
    g.position.set(tx, 0.22, tz);

    trackSurfaceMat = new THREE.MeshStandardMaterial({
      map: Tex.getTrackFieldTexture(),
      color: 0xffffff,
      transparent: true,
      roughness: 0.68,
      metalness: 0.04,
    });
    const trackPlane = new THREE.Mesh(new THREE.PlaneGeometry(46, 52), trackSurfaceMat);
    trackPlane.rotation.x = -Math.PI / 2;
    g.add(trackPlane);

    const goalMat = new THREE.MeshStandardMaterial({ color: 0xeaf0f7, roughness: 0.35 });
    [-13.5, 13.5].forEach((gzOff) => {
      const crossbar = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 5.2, 8), goalMat);
      crossbar.rotation.z = Math.PI / 2;
      crossbar.position.set(0, 2.1, gzOff);
      const postL = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.1, 8), goalMat);
      postL.position.set(-2.6, 1.05, gzOff);
      const postR = postL.clone();
      postR.position.x = 2.6;
      g.add(crossbar, postL, postR);
    });

    const standMat = new THREE.MeshStandardMaterial({ map: Tex.getConcreteTexture('#404b5c'), roughness: 0.6 });
    for (let tier = 0; tier < 4; tier++) {
      const step = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.65, 26), standMat);
      step.position.set(-23.5 - tier * 0.95, 0.4 + tier * 0.62, 0);
      g.add(step);
    }
    const standRoof = new THREE.Mesh(
      new THREE.BoxGeometry(6.8, 0.4, 28),
      new THREE.MeshStandardMaterial({ color: 0x3b485b, metalness: 0.45, roughness: 0.35 })
    );
    standRoof.position.set(-24.6, 5.6, 0);
    standRoof.rotation.z = -0.1;
    g.add(standRoof);

    const pMat = new THREE.MeshStandardMaterial({ color: 0x3b4656, metalness: 0.6 });
    [[-22, -22], [22, -22], [-22, 22], [22, 22]].forEach(([lx, lz]) => {
      const lp = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.2, 12.5, 8), pMat);
      lp.position.set(lx, 6.25, lz);
      g.add(lp);
      addGlowSprite(tx + lx, 12.8, tz + lz, 7.5, 'rgba(255,232,190,0.68)', 0.45);
    });

    addCollider(tx - 27.5, tx - 22.8, tz - 13.5, tz + 13.5);
    worldGroup.add(g);
    mapBuildings.push({ type: 'ellipse', x: tx, z: tz, rx: 21, rz: 24, color: '#592926', label: '新莊田徑場' });

    // Interactive Track Jogging Zone — lets player join the 8 NPC runners around the 6-lane red PU oval!
    interactables.push({
      id: 'track_jog_join',
      x: tx, z: tz, radius: 26.5,
      actionType: 'track_jog',
      prompt: '加入田徑場夜跑（沿跑道跟 NPC 一起繞圈）',
    });
  })();

  // ---- 3I. 景觀湖、木棧拱橋 & 湖畔涼亭 (SE Quadrant — Raised Gazebo Floor Height Registered!) ----
  (function buildScenicLake() {
    const lx = lakeBounds.x, lz = lakeBounds.z;
    const water = new THREE.Mesh(
      new THREE.CircleGeometry(1, 40),
      new THREE.MeshStandardMaterial({ color: 0x0b1d30, roughness: 0.08, metalness: 0.72 })
    );
    water.rotation.x = -Math.PI / 2;
    water.scale.set(lakeBounds.rx, lakeBounds.rz, 1);
    water.position.set(lx, 0.16, lz);
    worldGroup.add(water);

    const shore = new THREE.Mesh(
      new THREE.RingGeometry(0.98, 1.07, 40),
      new THREE.MeshStandardMaterial({ map: Tex.getConcreteTexture('#444e5c'), roughness: 0.65 })
    );
    shore.rotation.x = -Math.PI / 2;
    shore.scale.set(lakeBounds.rx, lakeBounds.rz, 1);
    shore.position.set(lx, 0.21, lz);
    worldGroup.add(shore);

    const woodMat = new THREE.MeshStandardMaterial({ map: Tex.getBarkTexture(), color: 0x997052, roughness: 0.65 });
    const railMat = new THREE.MeshStandardMaterial({ color: 0x6b4931, roughness: 0.6 });
    const plankCount = 28;
    const zSpan = bridgeInfo.zMax - bridgeInfo.zMin;
    for (let i = 0; i <= plankCount; i++) {
      const t = i / plankCount;
      const pz = bridgeInfo.zMin + t * zSpan;
      const archY = 0.22 + Math.sin(t * Math.PI) * 1.45;
      const plank = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.18, 1.35), woodMat);
      plank.position.set(lx, archY, pz);
      worldGroup.add(plank);
      if (i % 3 === 0) {
        [-2.05, 2.05].forEach((side) => {
          const post = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.15, 0.16), railMat);
          post.position.set(lx + side, archY + 0.58, pz);
          worldGroup.add(post);
        });
      }
    }
    [-2.1, 2.1].forEach((side) => {
      const lantern = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 8), new THREE.MeshBasicMaterial({ color: 0xffd07d, fog: false }));
      lantern.position.set(lx + side, 2.85, lz);
      worldGroup.add(lantern);
      addGlowSprite(lx + side, 2.85, lz, 4.2, 'rgba(255,195,105,0.88)', 0.68);
    });
    addWetReflection(lx, lz, 18, 18, 'rgba(255,180,95,0.58)', 0.44);

    const gx = 91, gz = 34;
    const gazeboFloor = new THREE.Mesh(new THREE.CylinderGeometry(4.4, 4.6, 0.35, 6), parkPavilionTileMat);
    gazeboFloor.position.set(gx, 0.35, gz);
    const gazeboRoof = new THREE.Mesh(
      new THREE.ConeGeometry(5.4, 2.5, 6),
      new THREE.MeshStandardMaterial({ map: Tex.getBarkTexture(), color: 0x543c2c, roughness: 0.56 })
    );
    gazeboRoof.position.set(gx, 5.0, gz);
    worldGroup.add(gazeboFloor, gazeboRoof);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 3.7, 8), woodMat);
      col.position.set(gx + Math.cos(a) * 3.7, 2.15, gz + Math.sin(a) * 3.7);
      worldGroup.add(col);
    }
    addGlowSprite(gx, 3.65, gz, 4.2, 'rgba(255,205,120,0.8)', 0.58);
    addShelter(gx - 4.2, gx + 4.2, gz - 4.2, gz + 4.2, '景觀湖畔涼亭');
    // Register exact gazebo floor height so player & NPCs stand ON TOP cleanly!
    elevatedPlatforms.push({ type: 'circle', x: gx, z: gz, r: 4.6, topY: 0.53 });

    interactables.push({
      id: 'lake_bridge',
      x: lx, z: lz, radius: 5.5,
      prompt: '靠在木橋欄杆上看湖景',
      thought: '站在景觀湖木橋中央，四周的微風與燈影倒映在湖面上，整個人都安靜了下來。',
    });
    interactables.push({
      id: 'lake_gazebo',
      x: gx, z: gz, radius: 4.5,
      prompt: '在湖畔涼亭稍作歇息',
      thought: '坐在涼亭長椅上吹吹晚風，遠處公園路的車燈一輛輛駛過。',
      warmthDelta: 12,
      drynessDelta: 20,
    });

    mapBuildings.push({ type: 'ellipse', x: lx, z: lz, rx: lakeBounds.rx, rz: lakeBounds.rz, color: '#10314f', label: '景觀湖' });
  })();

  // ================= 4. STREETLAMPS, TRAFFIC LIGHTS & REALISTIC MULTI-CANOPY TREES =================
  const lampPoleMat = new THREE.MeshStandardMaterial({ color: 0x35404f, metalness: 0.65, roughness: 0.35 });
  const warmLampMat = new THREE.MeshBasicMaterial({ color: 0xffd58f, fog: false });

  function addStreetLamp(x, z, armAngle, isParkLamp) {
    const h = isParkLamp ? 5.2 : 7.8;
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.15, h, 8), lampPoleMat);
    pole.position.set(x, h / 2, z);
    worldGroup.add(pole);

    const lx = x + (isParkLamp ? 0 : Math.cos(armAngle) * 1.9);
    const lz = z + (isParkLamp ? 0 : Math.sin(armAngle) * 1.9);
    if (!isParkLamp) {
      const arm = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.12, 0.12), lampPoleMat);
      arm.position.set((x + lx) / 2, h - 0.15, (z + lz) / 2);
      arm.rotation.y = -armAngle;
      worldGroup.add(arm);
    }
    const head = new THREE.Mesh(
      isParkLamp ? new THREE.SphereGeometry(0.28, 10, 10) : new THREE.BoxGeometry(0.75, 0.18, 0.36),
      warmLampMat
    );
    head.position.set(lx, h - (isParkLamp ? -0.1 : 0.24), lz);
    worldGroup.add(head);

    addGlowSprite(lx, h - 0.1, lz, isParkLamp ? 4.4 : 6.4, 'rgba(255,190,100,0.82)', 0.54);
    addWetReflection(lx, lz, isParkLamp ? 6.5 : 11, isParkLamp ? 6.5 : 11, 'rgba(255,175,80,0.58)', 0.35);
    addCollider(x - 0.24, x + 0.24, z - 0.24, z + 0.24);
  }

  for (let z = -80; z <= 80; z += 32) {
    addStreetLamp(-108.5, z, Math.PI, false);
    addStreetLamp(-127.5, z + 16, 0, false);
    addStreetLamp(108.5, z, 0, false);
    addStreetLamp(127.5, z + 16, Math.PI, false);
  }
  for (let x = -92; x <= 92; x += 36) {
    addStreetLamp(x, -88.5, -Math.PI / 2, false);
    addStreetLamp(x + 18, -107.5, Math.PI / 2, false);
    addStreetLamp(x, 88.5, Math.PI / 2, false);
    addStreetLamp(x + 18, 107.5, -Math.PI / 2, false);
  }
  [
    [-86, -18], [-44, -18], [0, -18], [44, -18], [86, -18],
    [-34, 24], [30, -34], [30, 24], [64, 20], [64, 70],
  ].forEach(([x, z]) => addStreetLamp(x, z, 0, true));

  function addTrafficLightCorner(ix, iz, names) {
    const corners = [
      { x: ix - 9.8, z: iz - 9.8, axis: 'NS' },
      { x: ix + 9.8, z: iz + 9.8, axis: 'EW' },
    ];
    corners.forEach((c, idx) => {
      const g = new THREE.Group();
      g.position.set(c.x, 0, c.z);
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 6.8, 8), lampPoleMat);
      pole.position.y = 3.4;
      const arm = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.16, 0.16), lampPoleMat);
      arm.position.set(idx === 0 ? 2.8 : -2.8, 6.4, 0);
      const box = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.65, 0.45), new THREE.MeshStandardMaterial({ color: 0x161a22, roughness: 0.5 }));
      box.position.set(idx === 0 ? 4.4 : -4.4, 6.2, 0);
      g.add(pole, arm, box);

      const redMat = new THREE.MeshBasicMaterial({ color: 0x330808, fog: false });
      const yelMat = new THREE.MeshBasicMaterial({ color: 0x332808, fog: false });
      const grnMat = new THREE.MeshBasicMaterial({ color: 0x083318, fog: false });
      const mkLens = (dx, mat) => {
        const m = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 8), mat);
        m.position.set((idx === 0 ? 4.4 : -4.4) + dx, 6.2, 0.23);
        g.add(m);
        const m2 = m.clone();
        m2.position.z = -0.23;
        g.add(m2);
      };
      mkLens(-0.54, redMat);
      mkLens(0, yelMat);
      mkLens(0.54, grnMat);

      const refl = addWetReflection(c.x + (idx === 0 ? 4 : -4), c.z, 9, 9, 'rgba(255,70,60,0.68)', 0.28);
      const roadSignTex = Tex.createSignTexture({ text: names[idx] || '新莊區', subtext: '新北市新莊區', style: 'road' });
      const roadSign = new THREE.Mesh(new THREE.BoxGeometry(3.3, 1.0, 0.12), new THREE.MeshBasicMaterial({ map: roadSignTex, fog: false }));
      roadSign.position.set(idx === 0 ? 2.1 : -2.1, 6.95, 0);
      g.add(roadSign);

      if (c.axis === 'EW') g.rotation.y = Math.PI / 2;
      worldGroup.add(g);
      addCollider(c.x - 0.28, c.x + 0.28, c.z - 0.28, c.z + 0.28);
      trafficLights.push({ axis: c.axis, redMat, yelMat, grnMat, refl });
    });
  }
  intersections.forEach((ix) => addTrafficLightCorner(ix.x, ix.z, ix.names));

  // ---- Realistic Multi-Branch Banyan & Street Trees (Textured Bark + Multi-Clustered Foliage) ----
  const barkMat = new THREE.MeshStandardMaterial({ map: Tex.getBarkTexture(), roughness: 0.9 });
  const leafMat1 = new THREE.MeshStandardMaterial({ color: 0x163826, roughness: 0.78 });
  const leafMat2 = new THREE.MeshStandardMaterial({ color: 0x204d34, roughness: 0.74 });
  const leafMat3 = new THREE.MeshStandardMaterial({ color: 0x122b1e, roughness: 0.82 });

  function addTree(x, z, scale) {
    const s = scale || 1;
    const g = new THREE.Group();
    g.position.set(x, 0.16, z);

    // Textured tapered trunk + 2 main forked boughs
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.19 * s, 0.34 * s, 2.8 * s, 8), barkMat);
    trunk.position.y = 1.4 * s;
    g.add(trunk);

    [[-0.45, 0.4], [0.45, -0.3]].forEach(([rz, rx]) => {
      const bough = new THREE.Mesh(new THREE.CylinderGeometry(0.08 * s, 0.15 * s, 1.8 * s, 6), barkMat);
      bough.position.set(rz * 0.65 * s, 3.0 * s, rx * 0.55 * s);
      bough.rotation.z = -rz;
      bough.rotation.x = rx;
      g.add(bough);
    });

    // Organic multi-cluster canopy (5 overlapping varied spheres)
    const clusters = [
      [0, 4.2, 0, 1.85, leafMat1],
      [1.15, 3.6, 0.55, 1.35, leafMat2],
      [-1.1, 3.7, -0.45, 1.4, leafMat3],
      [0.35, 3.5, -1.05, 1.25, leafMat2],
      [-0.4, 4.7, 0.45, 1.15, leafMat1],
    ];
    clusters.forEach(([cx, cy, cz, cr, mat]) => {
      const m = new THREE.Mesh(new THREE.SphereGeometry(cr * s, 10, 8), mat);
      m.scale.set(1.12, 0.78, 1.08);
      m.position.set(cx * s, cy * s, cz * s);
      g.add(m);
    });

    // Low brick tree pit border on sidewalk
    const pit = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.12, 1.5), concreteMat);
    pit.position.y = 0.06;
    g.add(pit);

    worldGroup.add(g);
    addCollider(x - 0.42 * s, x + 0.42 * s, z - 0.42 * s, z + 0.42 * s);
    trees.push({ group: g, phase: (x * 0.17 + z * 0.23) });
  }

  for (let z = -72; z <= 72; z += 22) {
    if (Math.abs(z + 48) > 16) addTree(-103.5, z, 1.0);
    if (Math.abs(z) > 8) addTree(103.5, z, 1.0);
  }
  for (let x = -86; x <= 86; x += 24) {
    if (Math.abs(x + 66) > 18 && Math.abs(x - 56) > 18) addTree(x, -83.5, 1.0);
    if (Math.abs(x + 62) > 18) addTree(x, 83.5, 1.0);
  }
  // Trees lining 陽光草坪 & 林蔭大道 (clear of all courts & stadiums)
  [
    [-26, -24, 1.15], [16, -24, 1.2], [28, -68, 1.15],
    [-24, 16, 1.1], [28, 16, 1.15], [90, 68, 1.2],
    [34, 70, 1.1], [-92, 28, 1.1], [-18, -70, 1.15],
  ].forEach(([x, z, s]) => addTree(x, z, s));

  // ================= 5. DENSE TAIWANESE STREETFRONTS & MULTI-FLOOR SIGNBOARDS =================
  const pillarMat = new THREE.MeshStandardMaterial({ map: Tex.getTerrazzoPillarTexture(), roughness: 0.62, metalness: 0.05 });
  const arcadeCeilingMat = new THREE.MeshStandardMaterial({ map: Tex.getConcreteTexture('#3c3a36'), roughness: 0.82 });

  const upperTenants = [
    { text: '新莊牙醫診所', bg: '#0c4e6b', fg: '#ffffff', accent: '#7ce8ff' },
    { text: '佳音美語補習班', bg: '#183d82', fg: '#ffe76b', accent: '#ffffff' },
    { text: '寶島眼鏡', bg: '#0c5238', fg: '#ffffff', accent: '#ffcf48' },
    { text: '永慶房屋仲介', bg: '#9e1919', fg: '#ffe859', accent: '#ffffff' },
    { text: '運動筋膜按摩', bg: '#3e235c', fg: '#ffffff', accent: '#ff9ee8' },
    { text: '元大健保藥局', bg: '#0d6338', fg: '#ffffff', accent: '#a8ffcf' },
    { text: '日式精緻剪髮', bg: '#212936', fg: '#ffe0a3', accent: '#ff9642' },
    { text: '台灣運動彩券', bg: '#b82514', fg: '#fff475', accent: '#ffcf33' },
  ];

  function buildTaiwanShopBuilding(opts) {
    const { side, pos, width = 20, floors = 5, seed = 1, tileColor = '#2c3543', shop } = opts;
    const depth = 16;
    const arcadeDepth = 4.6;
    const groundH = 4.2;
    const upperH = (floors - 1) * 3.15;
    const isNS = side === 'W' || side === 'E';

    const group = new THREE.Group();
    let cx = 0, cz = 0, rotY = 0;
    if (side === 'W') { cx = -134 - depth / 2; cz = pos; rotY = Math.PI / 2; }
    if (side === 'E') { cx = 134 + depth / 2; cz = pos; rotY = -Math.PI / 2; }
    if (side === 'N') { cx = pos; cz = -114 - depth / 2; rotY = 0; }
    if (side === 'S') { cx = pos; cz = 114 + depth / 2; rotY = Math.PI; }

    group.position.set(cx, 0.16, cz);
    group.rotation.y = rotY;

    const aptTex = Tex.createApartmentFacade(seed, tileColor);
    const upperMat = new THREE.MeshStandardMaterial({ map: aptTex, roughness: 0.68, metalness: 0.08 });
    const sideWallMat = new THREE.MeshStandardMaterial({ map: Tex.getCeramicTileWallTexture(tileColor), roughness: 0.7, metalness: 0.06 });
    const upperMesh = new THREE.Mesh(
      new THREE.BoxGeometry(width - 0.25, upperH, depth),
      [sideWallMat, sideWallMat, sideWallMat, arcadeCeilingMat, upperMat, upperMat]
    );
    upperMesh.position.set(0, groundH + upperH / 2, 0);
    group.add(upperMesh);

    if (seed % 2 === 0) {
      const tank = new THREE.Mesh(
        new THREE.CylinderGeometry(0.95, 0.95, 2.3, 10),
        new THREE.MeshStandardMaterial({ color: 0x8a99ad, metalness: 0.75, roughness: 0.28 })
      );
      tank.position.set(-width * 0.24, groundH + upperH + 1.15, -2);
      group.add(tank);
    }
    if (seed % 3 === 1) {
      const tinRoof = new THREE.Mesh(
        new THREE.BoxGeometry(width * 0.65, 2.3, depth * 0.55),
        new THREE.MeshStandardMaterial({ map: Tex.getConcreteTexture('#1e3d34'), roughness: 0.6, metalness: 0.35 })
      );
      tinRoof.position.set(width * 0.1, groundH + upperH + 1.15, -1.5);
      group.add(tinRoof);
    }

    const coreDepth = depth - arcadeDepth;
    const wallZ = depth / 2 - arcadeDepth + 0.06;
    const isOpen = shop && shop.open !== false;
    const isWalkIn = Boolean(shop && shop.walkIn && isOpen);

    // Helper: convert building-local (lx, lz) point / box to world coordinates for any N/S/E/W orientation
    const cosR = Math.cos(rotY);
    const sinR = Math.sin(rotY);
    function localPt(lx, lz) {
      return {
        x: cx + lx * cosR + lz * sinR,
        z: cz - lx * sinR + lz * cosR,
      };
    }
    function addLocalCollider(minLx, maxLx, minLz, maxLz) {
      const p1 = localPt(minLx, minLz);
      const p2 = localPt(maxLx, maxLz);
      addCollider(Math.min(p1.x, p2.x), Math.max(p1.x, p2.x), Math.min(p1.z, p2.z), Math.max(p1.z, p2.z));
    }
    function addLocalShelter(minLx, maxLx, minLz, maxLz, label) {
      const p1 = localPt(minLx, minLz);
      const p2 = localPt(maxLx, maxLz);
      addShelter(Math.min(p1.x, p2.x), Math.max(p1.x, p2.x), Math.min(p1.z, p2.z), Math.max(p1.z, p2.z), label);
    }

    if (isWalkIn) {
      // ===== WALK-IN SHOP INTERIOR: Hollow Room, Custom Furniture, Animated Clerk & Open 4.8m Doorway! =====
      const iType = shop.interiorType || 'convenience';
      const floorKind = (iType === 'cafe' || iType === 'ramen' || iType === 'foodshop')
        ? 'wood'
        : (iType === 'gingerduck' || iType === 'lottery' || iType === 'drinks' ? 'warmtile' : 'tile');
      const intFloorMat = new THREE.MeshStandardMaterial({
        map: Tex.getShopInteriorFloorTexture(floorKind),
        roughness: 0.42,
        metalness: 0.08,
      });
      const intWallColor = (iType === 'cafe' || iType === 'ramen' || iType === 'gingerduck')
        ? 0x4b382d
        : (iType === 'lottery' ? 0x6b201c : 0xdce2e8);
      const intWallMat = new THREE.MeshStandardMaterial({ color: intWallColor, roughness: 0.72 });
      const backWallMat = new THREE.MeshBasicMaterial({
        map: Tex.getShopInteriorWallTexture(iType, shop.name),
        fog: false,
      });

      // Floor & bright ceiling
      const floor = new THREE.Mesh(new THREE.PlaneGeometry(width - 1.0, coreDepth), intFloorMat);
      floor.rotation.x = -Math.PI / 2;
      floor.position.set(0, 0.04, -arcadeDepth / 2);
      group.add(floor);

      const ceiling = new THREE.Mesh(
        new THREE.PlaneGeometry(width - 1.0, coreDepth),
        new THREE.MeshBasicMaterial({ color: shop.warmLight ? 0xfff1d6 : 0xeef6ff, fog: false })
      );
      ceiling.rotation.x = Math.PI / 2;
      ceiling.position.set(0, groundH - 0.1, -arcadeDepth / 2);
      group.add(ceiling);

      // Left, Right & Back Interior Walls
      const backW = new THREE.Mesh(new THREE.BoxGeometry(width - 0.3, groundH, 0.5), sideWallMat);
      backW.position.set(0, groundH / 2, -depth / 2 + 0.25);
      const backGraphic = new THREE.Mesh(new THREE.PlaneGeometry(width - 2.4, 3.6), backWallMat);
      backGraphic.position.set(0, 2.05, -depth / 2 + 0.56);
      const leftW = new THREE.Mesh(new THREE.BoxGeometry(0.55, groundH, coreDepth), intWallMat);
      leftW.position.set(-width / 2 + 0.38, groundH / 2, -arcadeDepth / 2);
      const rightW = new THREE.Mesh(new THREE.BoxGeometry(0.55, groundH, coreDepth), intWallMat);
      rightW.position.set(width / 2 - 0.38, groundH / 2, -arcadeDepth / 2);
      group.add(backW, backGraphic, leftW, rightW);

      // Front Storefront Glass Wings with WIDE 4.8m Open Walk-In Sliding Doorway in Center!
      const glassMat = new THREE.MeshStandardMaterial({
        color: 0xdaf0ff,
        transparent: true,
        opacity: 0.28,
        roughness: 0.12,
        metalness: 0.25,
      });
      const frameMat = new THREE.MeshStandardMaterial({ color: 0x26303d, metalness: 0.6, roughness: 0.35 });
      [-5.9, 5.9].forEach((gx) => {
        const pane = new THREE.Mesh(new THREE.BoxGeometry(6.8, 3.3, 0.14), glassMat);
        pane.position.set(gx, 1.7, wallZ);
        const topBar = new THREE.Mesh(new THREE.BoxGeometry(6.9, 0.14, 0.2), frameMat);
        topBar.position.set(gx, 3.35, wallZ);
        const botBar = new THREE.Mesh(new THREE.BoxGeometry(6.9, 0.36, 0.22), frameMat);
        botBar.position.set(gx, 0.18, wallZ);
        group.add(pane, topBar, botBar);
      });
      // Doorway lintel & glowing "歡迎光臨 · 可入內" badge + welcome mat
      const doorFrameL = new THREE.Mesh(new THREE.BoxGeometry(0.16, 3.5, 0.24), frameMat);
      doorFrameL.position.set(-2.45, 1.75, wallZ);
      const doorFrameR = doorFrameL.clone();
      doorFrameR.position.x = 2.45;
      const doorTopTex = Tex.createSignTexture({
        text: '歡迎光臨 · 可直接步入',
        subtext: shop.clerkTitle ? `${shop.clerkTitle}在內服務` : 'OPEN',
        bg: shop.bg || '#152540',
        fg: '#ffffff',
        accent: shop.accent || '#ffba42',
      });
      const doorHeader = new THREE.Mesh(new THREE.BoxGeometry(5.1, 0.85, 0.22), new THREE.MeshBasicMaterial({ map: doorTopTex, fog: false }));
      doorHeader.position.set(0, 3.65, wallZ + 0.05);
      const welcomeMat = new THREE.Mesh(
        new THREE.PlaneGeometry(3.2, 1.15),
        new THREE.MeshStandardMaterial({ color: 0x3b2d26, roughness: 0.92 })
      );
      welcomeMat.rotation.x = -Math.PI / 2;
      welcomeMat.position.set(0, 0.055, wallZ - 0.5);
      group.add(doorFrameL, doorFrameR, doorHeader, welcomeMat);

      // Service Counter at Back-Center (localZ = -3.7)
      const counterColor = {
        convenience: 0x0d5c3e,
        optical: 0xe2e8f0,
        gingerduck: 0x6b2c1d,
        lottery: 0xa61d1d,
        drinks: 0x0c3b7a,
        foodshop: 0x6b4428,
        drugstore: 0xf2f0eb,
        soymilk: 0xb8bec6,
        cafe: 0x3a2a1e,
        ramen: 0x5c3c24,
      }[iType] || 0x45505e;
      const counterMat = new THREE.MeshStandardMaterial({ color: counterColor, roughness: 0.45, metalness: 0.15 });
      const topMat = new THREE.MeshStandardMaterial({ color: 0xded9cf, roughness: 0.32 });
      const counter = new THREE.Mesh(new THREE.BoxGeometry(7.2, 1.02, 0.92), counterMat);
      counter.position.set(0, 0.51, -3.7);
      const counterTop = new THREE.Mesh(new THREE.BoxGeometry(7.4, 0.08, 1.06), topMat);
      counterTop.position.set(0, 1.05, -3.7);
      // POS cash register monitor on counter
      const posBase = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.36, 0.35), new THREE.MeshStandardMaterial({ color: 0x1e242c, roughness: 0.4 }));
      posBase.position.set(-1.6, 1.26, -3.7);
      const posScr = new THREE.Mesh(new THREE.PlaneGeometry(0.38, 0.24), new THREE.MeshBasicMaterial({ color: 0x9be2ff, fog: false }));
      posScr.position.set(-1.6, 1.32, -3.51);
      group.add(counter, counterTop, posBase, posScr);

      // Shop-Specific 3D Interior Furniture (Shelves / Tables / Displays!)
      const woodM = new THREE.MeshStandardMaterial({ color: 0x734b2e, roughness: 0.65 });
      const shelfM = new THREE.MeshStandardMaterial({ color: 0xd8dee6, roughness: 0.45 });
      const propColors = [0xd95338, 0x3482c4, 0x3ea86b, 0xe8b238, 0xd46ba6];

      if (iType === 'convenience' || iType === 'drugstore' || iType === 'foodshop') {
        // Side stocked product aisles on left (-5.8) & right (+5.8), leaving wide center walk aisle!
        [-6.0, 6.0].forEach((sx, si) => {
          const rack = new THREE.Mesh(new THREE.BoxGeometry(1.1, 2.0, 4.6), iType === 'foodshop' ? woodM : shelfM);
          rack.position.set(sx, 1.0, -0.2);
          group.add(rack);
          for (let row = 0; row < 3; row++) {
            for (let k = -1; k <= 1; k++) {
              const box = new THREE.Mesh(
                new THREE.BoxGeometry(0.42, 0.34, 0.85),
                new THREE.MeshStandardMaterial({ color: propColors[(si * 3 + row + k + 5) % propColors.length], roughness: 0.5 })
              );
              box.position.set(sx + (si === 0 ? 0.45 : -0.45), 0.55 + row * 0.52, -0.2 + k * 1.25);
              group.add(box);
            }
          }
        });
      } else if (iType === 'optical') {
        // Illuminated white glass eyeglasses display showcases on left & right!
        [-5.6, 5.6].forEach((sx) => {
          const cab = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.85, 4.4), shelfM);
          cab.position.set(sx, 0.42, -0.2);
          const glassTop = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.42, 4.42), glassMat);
          glassTop.position.set(sx, 1.05, -0.2);
          group.add(cab, glassTop);
          for (let k = -1; k <= 1; k++) {
            const framePair = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.08, 0.14), new THREE.MeshStandardMaterial({ color: 0x1d232b }));
            framePair.position.set(sx, 0.9, -0.2 + k * 1.2);
            group.add(framePair);
          }
        });
      } else if (iType === 'gingerduck' || iType === 'soymilk' || iType === 'cafe' || iType === 'ramen') {
        // Cozy dining tables & stools on left & right sides (with glowing clay pots for 薑母鴨 / warm bowls!)
        const isLow = iType === 'gingerduck';
        const tblH = isLow ? 0.56 : 0.78;
        [-5.6, 5.6].forEach((tx) => {
          [-1.2, 1.3].forEach((tz) => {
            const tbl = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.08, 1.2), iType === 'soymilk' ? shelfM : woodM);
            tbl.position.set(tx, tblH, tz);
            const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, tblH, 6), frameMat);
            leg.position.set(tx, tblH / 2, tz);
            group.add(tbl, leg);
            [-0.95, 0.95].forEach((so) => {
              const stool = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, isLow ? 0.32 : 0.46, 8), woodM);
              stool.position.set(tx + so, isLow ? 0.16 : 0.23, tz);
              group.add(stool);
            });
            if (iType === 'gingerduck') {
              const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.24, 0.24, 10), new THREE.MeshStandardMaterial({ color: 0x7c3621, roughness: 0.6 }));
              pot.position.set(tx, tblH + 0.15, tz);
              const ember = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.06, 8), new THREE.MeshBasicMaterial({ color: 0xff5a1f, fog: false }));
              ember.position.set(tx, tblH + 0.04, tz);
              group.add(pot, ember);
            }
          });
        });
      } else if (iType === 'lottery') {
        // Scratch-off writing table + glowing red lanterns + golden lucky cat on counter!
        const desk = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.08, 1.3), woodM);
        desk.position.set(-5.2, 0.78, 0.2);
        const dLeg = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.74, 0.2), frameMat);
        dLeg.position.set(-5.2, 0.37, 0.2);
        const catGold = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 8), new THREE.MeshStandardMaterial({ color: 0xf5c438, metalness: 0.55, roughness: 0.28 }));
        catGold.position.set(2.2, 1.24, -3.7);
        group.add(desk, dLeg, catGold);
      } else if (iType === 'drinks') {
        // Tea dispensers & waiting bench on side
        for (let k = -1; k <= 1; k++) {
          const disp = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.55, 10), new THREE.MeshStandardMaterial({ color: 0xb8c4d0, metalness: 0.75, roughness: 0.22 }));
          disp.position.set(1.2 + k * 0.7, 1.36, -3.7);
          group.add(disp);
        }
        const bench = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.44, 3.6), woodM);
        bench.position.set(-6.0, 0.22, 0.2);
        group.add(bench);
      }

      // Animated 3D Shop Clerk Standing Behind Counter (facing +Z toward entering player!)
      const clerkGroup = new THREE.Group();
      clerkGroup.position.set(0.5, 0.05, -4.85);
      const uniformHex = shop.clerkUniform || shop.bg || '#1f4e78';
      const cHeadMat = new THREE.MeshStandardMaterial({
        map: Tex.createOrganicHeadTexture('#efd0b6', '#1c1d22'),
        roughness: 0.65,
      });
      const cTorsoMat = new THREE.MeshStandardMaterial({
        map: Tex.createParkaWrapTexture(uniformHex, shop.accent || '#ffffff'),
        roughness: 0.72,
      });
      const cSleeveMat = new THREE.MeshStandardMaterial({ color: uniformHex, roughness: 0.75 });
      const cSkinMat = new THREE.MeshStandardMaterial({ color: 0xe6be9e, roughness: 0.7 });
      const cPantsMat = new THREE.MeshStandardMaterial({ color: 0x202630, roughness: 0.85 });

      const cTorso = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.185, 0.56, 12), cTorsoMat);
      cTorso.scale.set(1.12, 1.0, 0.74);
      cTorso.rotation.y = Math.PI;
      cTorso.position.y = 1.15;
      const cHead = new THREE.Mesh(new THREE.SphereGeometry(0.115, 14, 10), cHeadMat);
      cHead.scale.set(0.95, 1.1, 1.02);
      cHead.rotation.y = -Math.PI / 2;
      cHead.position.y = 1.61;
      const cLegL = new THREE.Mesh(new THREE.CapsuleGeometry(0.06, 0.54, 6, 8), cPantsMat);
      cLegL.position.set(-0.1, 0.52, 0);
      const cLegR = cLegL.clone();
      cLegR.position.x = 0.1;
      const cArmL = new THREE.Mesh(new THREE.CapsuleGeometry(0.046, 0.36, 6, 8), cSleeveMat);
      cArmL.position.set(-0.22, 1.14, 0.06);
      cArmL.rotation.x = -0.35;
      const cArmR = new THREE.Group();
      cArmR.position.set(0.22, 1.36, 0);
      const cArmRMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.046, 0.36, 6, 8), cSleeveMat);
      cArmRMesh.position.y = -0.2;
      const cHandR = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 8), cSkinMat);
      cHandR.position.y = -0.42;
      cArmR.add(cArmRMesh, cHandR);
      clerkGroup.add(cTorso, cHead, cLegL, cLegR, cArmL, cArmR);
      group.add(clerkGroup);

      const clerkWorld = localPt(0.5, -4.85);
      shopClerks.push({
        group: clerkGroup,
        armR: cArmR,
        head: cHead,
        worldX: clerkWorld.x,
        worldZ: clerkWorld.z,
        phase: seed * 0.7,
      });

      // Hollow Interior Colliders (leaves 4.8m wide center doorway + browsing floor 100% open!)
      addLocalCollider(-width / 2, width / 2, -depth / 2 - 0.4, -depth / 2 + 0.65);     // Back wall
      addLocalCollider(-width / 2 - 0.3, -width / 2 + 0.8, -depth / 2, wallZ + 0.25);   // Left wall
      addLocalCollider(width / 2 - 0.8, width / 2 + 0.3, -depth / 2, wallZ + 0.25);     // Right wall
      addLocalCollider(-width / 2, -2.4, wallZ - 0.25, wallZ + 0.25);                   // Front-left glass
      addLocalCollider(2.4, width / 2, wallZ - 0.25, wallZ + 0.25);                     // Front-right glass
      addLocalCollider(-3.8, 3.8, -4.3, -3.15);                                         // Service counter
      // Side shelves / showcases / tables colliders (keeping wide center aisle 100% open!)
      if (iType === 'convenience' || iType === 'drugstore' || iType === 'foodshop' || iType === 'optical') {
        addLocalCollider(-6.8, -4.9, -2.5, 2.1);
        addLocalCollider(4.9, 6.8, -2.5, 2.1);
      } else if (iType === 'gingerduck' || iType === 'soymilk' || iType === 'cafe' || iType === 'ramen') {
        addLocalCollider(-6.7, -4.5, -2.0, 2.1);
        addLocalCollider(4.5, 6.7, -2.0, 2.1);
      } else if (iType === 'lottery') {
        addLocalCollider(-6.6, -3.8, -0.5, 0.9);
      } else if (iType === 'drinks') {
        addLocalCollider(-6.7, -5.3, -1.6, 2.0);
      }

      // Register entire interior room as a warm indoor shelter!
      addLocalShelter(-width / 2 + 0.5, width / 2 - 0.5, -depth / 2 + 0.5, wallZ + 0.2, `${shop.name} 店內`);

      // Register Interactive Clerk Counter Trigger inside the shop!
      const counterInteractWorld = localPt(0, -1.8);
      const entranceWorld = localPt(0, wallZ + 1.4);
      interactables.push({
        id: 'clerk_' + (shop.shopId || seed),
        actionType: 'shop_clerk',
        x: counterInteractWorld.x,
        z: counterInteractWorld.z,
        radius: 4.2,
        prompt: `與「${shop.name}」${shop.clerkTitle || '店員'}（${shop.clerkName || '店員'}）互動`,
        shopData: {
          shopId: shop.shopId || ('shop_' + seed),
          name: shop.name,
          category: shop.category || '商店',
          interiorType: iType,
          clerkName: shop.clerkName || '店員',
          clerkTitle: shop.clerkTitle || '店員',
          greeting: shop.greeting || `歡迎光臨${shop.name}！外面冷嗎？慢慢看喔！`,
          menu: shop.menu || [],
          chatLines: shop.chatLines || [`歡迎來${shop.name}逛逛！`],
          sfx: shop.sfx || 'buy',
        },
      });
      walkInShops.push({
        name: shop.name,
        category: shop.category || '商店',
        x: entranceWorld.x,
        z: entranceWorld.z,
        road: side === 'N' ? '復興路一段' : side === 'E' ? '中華路一段' : side === 'S' ? '公園路' : '和興街',
      });
    } else {
      // Standard closed exterior storefront
      const coreMesh = new THREE.Mesh(new THREE.BoxGeometry(width - 0.25, groundH, coreDepth), sideWallMat);
      coreMesh.position.set(0, groundH / 2, -arcadeDepth / 2);
      group.add(coreMesh);

      const winKind = !isOpen
        ? 'shutter'
        : shop.winKind || (shop.style === '711' || shop.style === 'family' ? 'convenience' : 'food');
      const winTex = Tex.createShopWindowTexture(winKind, shop && shop.accent);
      const winMat = isOpen
        ? new THREE.MeshBasicMaterial({ map: winTex, fog: false })
        : new THREE.MeshStandardMaterial({ map: winTex, roughness: 0.55, metalness: 0.4 });
      const winMesh = new THREE.Mesh(new THREE.PlaneGeometry(width - 2.2, 3.25), winMat);
      winMesh.position.set(0, 1.72, wallZ);
      group.add(winMesh);
    }

    const frontZ = depth / 2 - 0.35;
    [-width / 2 + 0.6, width / 2 - 0.6].forEach((px) => {
      const p = new THREE.Mesh(new THREE.BoxGeometry(0.75, groundH, 0.75), pillarMat);
      p.position.set(px, groundH / 2, frontZ);
      group.add(p);
      addLocalCollider(px - 0.4, px + 0.4, frontZ - 0.4, frontZ + 0.4);
    });

    const ceilLight = new THREE.Mesh(
      new THREE.PlaneGeometry(width * 0.48, 0.5),
      new THREE.MeshBasicMaterial({ color: (shop && shop.warmLight) ? 0xffe4b3 : 0xdff2ff, fog: false })
    );
    ceilLight.rotation.x = Math.PI / 2;
    ceilLight.position.set(0, groundH - 0.05, depth / 2 - arcadeDepth / 2);
    group.add(ceilLight);

    if (shop) {
      const awning = new THREE.Mesh(
        new THREE.BoxGeometry(width - 1.0, 0.16, 1.35),
        new THREE.MeshStandardMaterial({ color: shop.bg || '#8f1e1e', roughness: 0.65 })
      );
      awning.position.set(0, groundH - 0.55, depth / 2 + 0.55);
      awning.rotation.x = 0.28;
      group.add(awning);
    }

    if (shop && shop.name) {
      const hTex = Tex.createSignTexture({
        text: shop.name,
        subtext: shop.sub || '',
        style: shop.style || 'default',
        bg: shop.bg || '#152540',
        fg: shop.fg || '#ffffff',
        accent: shop.accent || '#ffae52',
      });
      const hMat = isOpen
        ? new THREE.MeshBasicMaterial({ map: hTex, fog: false })
        : new THREE.MeshStandardMaterial({ map: hTex, roughness: 0.5 });
      const hSign = new THREE.Mesh(new THREE.BoxGeometry(width - 0.8, 2.35, 0.42), hMat);
      hSign.position.set(0, groundH + 1.05, depth / 2 + 0.28);
      group.add(hSign);

      const vTex = Tex.createSignTexture({
        text: shop.vSign || shop.name.slice(0, 4),
        vertical: true,
        bg: shop.bg || '#8c1d18',
        fg: shop.fg || '#fff7d6',
        accent: shop.accent || '#ffd166',
      });
      const vMat = isOpen
        ? new THREE.MeshBasicMaterial({ map: vTex, fog: false })
        : new THREE.MeshStandardMaterial({ map: vTex, roughness: 0.55 });
      const vSign = new THREE.Mesh(new THREE.BoxGeometry(0.38, 5.2, 1.65), vMat);
      vSign.position.set(width / 2 - 1.1, groundH + 4.9, depth / 2 + 1.25);
      group.add(vSign);

      if (floors >= 5) {
        const up = upperTenants[seed % upperTenants.length];
        const uTex = Tex.createSignTexture({ text: up.text, vertical: true, bg: up.bg, fg: up.fg, accent: up.accent });
        const uSign = new THREE.Mesh(new THREE.BoxGeometry(0.34, 4.4, 1.35), new THREE.MeshBasicMaterial({ map: uTex, fog: false }));
        uSign.position.set(-width / 2 + 1.2, groundH + 6.8, depth / 2 + 1.1);
        group.add(uSign);
      }
    }

    worldGroup.add(group);

    const halfW = width / 2;
    const mapCol = isWalkIn ? '#63492c' : (isOpen ? '#36322d' : '#1e242e');
    if (side === 'W') {
      if (!isWalkIn) addCollider(-156, -138.6, pos - halfW, pos + halfW);
      addShelter(-138.6, -133.5, pos - halfW, pos + halfW, '和興街騎樓下');
      mapBuildings.push({ type: 'rect', x: -152, z: pos - halfW, w: 16, h: width - 0.4, color: mapCol, walkIn: isWalkIn, label: isWalkIn ? shop.vSign : null });
    } else if (side === 'E') {
      if (!isWalkIn) addCollider(138.6, 156, pos - halfW, pos + halfW);
      addShelter(133.5, 138.6, pos - halfW, pos + halfW, '中華路騎樓下');
      mapBuildings.push({ type: 'rect', x: 136, z: pos - halfW, w: 16, h: width - 0.4, color: mapCol, walkIn: isWalkIn, label: isWalkIn ? shop.vSign : null });
    } else if (side === 'N') {
      if (!isWalkIn) addCollider(pos - halfW, pos + halfW, -136, -118.6);
      addShelter(pos - halfW, pos + halfW, -118.6, -113.5, '復興路騎樓下');
      mapBuildings.push({ type: 'rect', x: pos - halfW, z: -132, w: width - 0.4, h: 16, color: mapCol, walkIn: isWalkIn, label: isWalkIn ? shop.vSign : null });
    } else if (side === 'S') {
      if (!isWalkIn) addCollider(pos - halfW, pos + halfW, 118.6, 136);
      addShelter(pos - halfW, pos + halfW, 113.5, 118.6, '公園路騎樓下');
      mapBuildings.push({ type: 'rect', x: pos - halfW, z: 116, w: width - 0.4, h: 16, color: mapCol, walkIn: isWalkIn, label: isWalkIn ? shop.vSign : null });
    }

    if (isOpen) {
      let wx = cx, wz = cz;
      if (side === 'W') { wx = -130.5; wz = pos; }
      if (side === 'E') { wx = 130.5; wz = pos; }
      if (side === 'N') { wx = pos; wz = -110.5; }
      if (side === 'S') { wx = pos; wz = 110.5; }

      const glowColor = shop.glow || (shop.warmLight ? 'rgba(255,175,88,0.68)' : 'rgba(160,225,255,0.64)');
      addWetReflection(wx, wz, isNS ? 12 : width * 0.9, isNS ? width * 0.9 : 12, glowColor, 0.36);

      if (shop.steam) {
        const sx = side === 'W' ? -136.2 : side === 'E' ? 136.2 : pos;
        const sz = side === 'N' ? -116.2 : side === 'S' ? 116.2 : pos;
        steamEmitters.push({ x: sx, y: 1.5, z: sz, rate: 1.0 });
      }
      if (shop.interact && !isWalkIn) {
        const ix = side === 'W' ? -135.5 : side === 'E' ? 135.5 : pos;
        const iz = side === 'N' ? -115.5 : side === 'S' ? 115.5 : pos;
        interactables.push(Object.assign({ x: ix, z: iz, radius: 5.2 }, shop.interact));
      }
    }
  }

  function buildCornerBuilding(cx, cz, signA, signB, winKind, interact) {
    const g = new THREE.Group();
    g.position.set(cx, 0.16, cz);
    const w = 18, h = 19, d = 18;
    const cornerPalette = ['#7d584b', '#847868', '#5c6a63', '#6e635a'];
    const cTile = cornerPalette[Math.abs(Math.round(cx + cz)) % cornerPalette.length];
    const aptTex = Tex.createApartmentFacade(Math.abs(cx + cz), cTile);
    const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshStandardMaterial({ map: aptTex, roughness: 0.66, metalness: 0.08 }));
    body.position.y = h / 2;
    g.add(body);

    const winTex = Tex.createShopWindowTexture(winKind || 'convenience', signA.accent);
    const winMat = new THREE.MeshBasicMaterial({ map: winTex, fog: false });
    const signMatA = new THREE.MeshBasicMaterial({ map: Tex.createSignTexture(signA), fog: false });
    const signMatB = new THREE.MeshBasicMaterial({ map: Tex.createSignTexture(signB || signA), fog: false });

    const dirX = cx > 0 ? -1 : 1;
    const dirZ = cz > 0 ? -1 : 1;

    const sX = new THREE.Mesh(new THREE.BoxGeometry(0.45, 2.6, w - 1.2), signMatA);
    sX.position.set(dirX * (w / 2 + 0.25), 5.2, 0);
    const wX = new THREE.Mesh(new THREE.PlaneGeometry(w - 2.4, 3.3), winMat);
    wX.rotation.y = dirX > 0 ? Math.PI / 2 : -Math.PI / 2;
    wX.position.set(dirX * (w / 2 + 0.08), 1.8, 0);
    g.add(sX, wX);

    const sZ = new THREE.Mesh(new THREE.BoxGeometry(w - 1.2, 2.6, 0.45), signMatB);
    sZ.position.set(0, 5.2, dirZ * (d / 2 + 0.25));
    const wZ = new THREE.Mesh(new THREE.PlaneGeometry(w - 2.4, 3.3), winMat);
    wZ.rotation.y = dirZ > 0 ? 0 : Math.PI;
    wZ.position.set(0, 1.8, dirZ * (d / 2 + 0.08));
    g.add(sZ, wZ);

    const vTex = Tex.createSignTexture({
      text: signA.vSign || signA.text.slice(0, 4),
      vertical: true,
      bg: signA.bg || '#00704a',
      fg: signA.fg || '#ffffff',
      accent: signA.accent || '#ffbe55',
    });
    const vSign = new THREE.Mesh(new THREE.BoxGeometry(1.5, 6.2, 1.5), new THREE.MeshBasicMaterial({ map: vTex, fog: false }));
    vSign.position.set(dirX * (w / 2 + 0.9), 10.2, dirZ * (d / 2 + 0.9));
    vSign.rotation.y = Math.PI / 4;
    g.add(vSign);

    worldGroup.add(g);
    addCollider(cx - w / 2, cx + w / 2, cz - d / 2, cz + d / 2);
    addWetReflection(cx + dirX * 12, cz + dirZ * 12, 16, 16, signA.glow || 'rgba(255,210,145,0.68)', 0.42);
    mapBuildings.push({ type: 'rect', x: cx - w / 2, z: cz - d / 2, w, h: d, color: '#3b342b' });

    if (interact) {
      interactables.push(Object.assign({ x: cx + dirX * 11, z: cz + dirZ * 11, radius: 6.0 }, interact));
    }
  }

  buildCornerBuilding(143, -123,
    { text: '7-ELEVEN', subtext: '中華復興門市 · CITY CAFE', style: '711', vSign: '7-11', bg: '#ffffff', fg: '#006e48', accent: '#f58220', glow: 'rgba(255,220,170,0.75)' },
    null, 'convenience',
    { id: 'corner_711_ne', prompt: '走進轉角 7-ELEVEN 買杯熱美式 (NT$ 45)', cost: 45, itemName: 'CITY CAFE 熱美式', warmthDelta: 40, drynessDelta: 15, thought: '「叮咚！」一聲推開轉角超商的玻璃門，暖氣與咖啡香瞬間把 11 度的寒意擋在門外。', sfx: '711' }
  );
  buildCornerBuilding(143, 123,
    { text: 'M 麥當當 24H', subtext: '中華公園門市 · 歡樂送', style: 'mcd', vSign: '麥當當', bg: '#c8102e', fg: '#ffc72c', accent: '#ffc72c', glow: 'rgba(255,165,65,0.78)' },
    null, 'food',
    { id: 'corner_mcd_se', prompt: '外帶一杯熱玉米湯與薯條暖手 (NT$ 75)', cost: 75, itemName: '熱呼呼玉米湯', warmthDelta: 42, thought: '黃紅相間的招牌在雨夜裡特別顯眼，剛炸好的薯條袋把口袋捂得暖烘烘的。', sfx: 'buy' }
  );
  buildCornerBuilding(-143, 123,
    { text: '屈臣氏 Watsons', subtext: '暖暖包 · 藥妝生活百貨', bg: '#008c8c', fg: '#ffffff', accent: '#a8fff0', vSign: '屈臣氏', glow: 'rgba(80,235,225,0.7)' },
    null, 'convenience',
    { id: 'corner_watsons', prompt: '買一包搓熱的暖暖包塞進外套口袋 (NT$ 25)', cost: 25, itemName: '發熱暖暖包', warmthDelta: 34, thought: '撕開包裝用力搓了幾下，暖暖包慢慢發熱，放進外套口袋裡握著超幸福。', sfx: 'buy' }
  );
  buildCornerBuilding(-143, -123,
    { text: '全家 FamilyMart', subtext: '新莊棒球場門市 · 夯番薯', style: 'family', vSign: '全家', bg: '#ffffff', fg: '#006eb8', accent: '#00a650', glow: 'rgba(110,220,255,0.72)' },
    null, 'convenience',
    { id: 'corner_family_nw', prompt: '進棒球場對面全家買顆夯番薯配熱可可 (NT$ 65)', cost: 65, itemName: '熱夯番薯', warmthDelta: 44, drynessDelta: 14, thought: '全家門鈴響起，地瓜爐的甜香迎面撲來，燙手的夯番薯根本是寒流救星。', sfx: '711' }
  );

  const northShops = [
    { pos: -84, floors: 6, seed: 41, tileColor: '#785046', shop: { name: '萬客什鍋', sub: '石頭火鍋 · 燒酒雞鍋', bg: '#6e1616', fg: '#fff3c4', accent: '#ffba49', vSign: '萬客什鍋', warmLight: true, steam: true, glow: 'rgba(255,120,55,0.75)' } },
    { pos: -64, floors: 5, seed: 42, tileColor: '#877a68', shop: { name: '義倆義式廚房', sub: '復興路一段37號 · 義大利麵 燉飯', bg: '#3d281a', fg: '#fff4dc', accent: '#ffbf69', vSign: '義式廚房', warmLight: true, winKind: 'cafe' } },
    {
      pos: -44, floors: 6, seed: 43, tileColor: '#566473',
      shop: {
        name: '路易莎咖啡 LOUISA', sub: '莊園拿鐵 · 可入內點單內用', bg: '#211c1a', fg: '#ffffff', accent: '#ff8a24', vSign: '路易莎', warmLight: true, winKind: 'cafe',
        walkIn: true, interiorType: 'cafe', shopId: 'louisa', category: '咖啡廳', clerkName: '小琪', clerkTitle: '咖啡師', clerkUniform: '#2e2622',
        greeting: '歡迎光臨路易莎！進來吹吹暖氣，要喝杯現煮熱咖啡或拿鐵嗎？',
        menu: [
          { label: '莊園熱美式咖啡', cost: 55, warmth: 32, dryness: 12, itemName: '莊園熱美式', note: '現磨黑咖啡的微苦香氣在店裡散開，雙手瞬間暖了起來。' },
          { label: '熱黑糖雪點奶茶', cost: 60, warmth: 38, dryness: 15, itemName: '黑糖雪點奶茶', note: '綿密奶泡撒上黑糖粉，微甜暖胃，坐在窗邊看棒球場燈柱好愜意。' },
          { label: '剛烤熱肉桂捲', cost: 65, warmth: 26, dryness: 10, itemName: '溫熱肉桂捲', note: '剛回烤的肉桂捲外酥內軟，配著新莊夜色特別療癒。' },
        ],
        chatLines: [
          '這家店正對面就是棒球場，有比賽的日子開打前整間店都是穿藍色球衣的球迷！',
          '店裡有暖氣也有座位，想避雨或休息隨時都可以進來坐喔。',
        ],
      },
    },
    { pos: -22, floors: 5, seed: 44, tileColor: '#825746', shop: { name: '珍品餐飲坊 · 鴨肉', sub: '復興路一段97號 · 必比登推薦 薑絲鴨肉湯', bg: '#b81d18', fg: '#fff899', accent: '#ffd54f', vSign: '珍品鴨肉', warmLight: true, steam: true, glow: 'rgba(255,140,60,0.8)', interact: { id: 'shop_zhenpin', prompt: '買碗招牌薑絲鴨肉湯配鴨滷飯 (NT$ 85)', cost: 85, itemName: '薑絲鴨肉湯', warmthDelta: 52, thought: '棒球場正對面的必比登鴨肉名店！清甜的熱湯帶著老薑辛香，寒流夜裡一口下去全身都舒暢了。', sfx: 'buy' } } },
    {
      pos: 2, floors: 6, seed: 45, tileColor: '#596b64',
      shop: {
        name: '五十嵐 50嵐', sub: '波霸奶茶 · 可入內現點手搖', bg: '#f2c318', fg: '#0c3b7a', accent: '#0c3b7a', vSign: '五十嵐', warmLight: false, winKind: 'cafe', glow: 'rgba(255,215,75,0.72)',
        walkIn: true, interiorType: 'drinks', shopId: '50lan', category: '飲料店', clerkName: '阿哲', clerkTitle: '手搖店員', clerkUniform: '#0c3b7a',
        greeting: '你好！歡迎光臨五十嵐，今天要喝熱的還是冰的？甜度冰塊都可以客製喔！',
        menu: [
          { label: '熱波霸奶茶（微糖）', cost: 55, warmth: 36, dryness: 8, itemName: '50嵐波霸奶茶', note: 'Q彈飽滿的黑糖波霸配上滾燙濃郁的奶茶，標準台灣手搖幸福感！' },
          { label: '四季春＋珍波椰（一號）', cost: 45, warmth: 16, dryness: 5, itemName: '50嵐一號四季春', note: '點一杯經典一號邊走邊咬，清香茶韻配料超有嚼勁。' },
          { label: '熱阿薩姆紅茶拿鐵', cost: 65, warmth: 40, dryness: 10, itemName: '熱紅茶拿鐵', note: '鮮奶與阿薩姆紅茶的溫潤比例，握在手心剛剛好。' },
        ],
        chatLines: [
          '剛去運動公園跑完步嗎？很多夜跑的人跑完都會順路來買一杯無糖四季春！',
          '寒流一來熱紅茶拿鐵和熱波霸奶茶點單率直接翻倍。',
        ],
      },
    },
    {
      pos: 28, floors: 5, seed: 46, tileColor: '#7a4b3f',
      shop: {
        name: '霸味薑母鴨', sub: '炭燒陶鍋 · 可入內吃鍋暖身', bg: '#a81414', fg: '#fff7ad', accent: '#ffd54f', vSign: '薑母鴨', warmLight: true, steam: true, glow: 'rgba(255,105,40,0.85)',
        walkIn: true, interiorType: 'gingerduck', shopId: 'gingerduck', category: '薑母鴨', clerkName: '豪哥', clerkTitle: '薑母鴨老闆', clerkUniform: '#8f1919',
        greeting: '來來來裡面坐！炭火剛燒紅、老薑麻油正香，要外帶一袋還是現場來一鍋？',
        menu: [
          { label: '外帶炭燒薑母湯（老薑麻油）', cost: 80, warmth: 55, dryness: 18, itemName: '炭燒薑母湯', note: '提著滾燙的老薑麻油湯，喝一口從喉嚨暖到指尖，寒流直接投降！' },
          { label: '內用炭燒薑母鴨暖身全鍋', cost: 180, warmth: 80, dryness: 35, itemName: '暖呼呼炭火鍋氣', note: '坐在矮木桌前看著炭火陶鍋翻滾，啃著鴨肉喝著湯，全身暖到冒汗！' },
          { label: '古早味麻油麵線', cost: 40, warmth: 30, dryness: 12, itemName: '麻油麵線', note: '拌上油蔥與麻油的熱麵線滑順噴香，簡單又滿足。' },
        ],
        chatLines: [
          '我們家復興路這間只要氣溫低於 15 度就天天客滿，炭火陶鍋煮出來的湯頭最香！',
          '等一下吃飽可以順路走去對面新莊運動公園散步消化一下。',
        ],
      },
    },
    { pos: 54, floors: 6, seed: 47, tileColor: '#7a7165', shop: { name: '狂一鍋 · 台式火鍋', sub: '復興路一段1號 · 爆炒石頭鍋', bg: '#8c1414', fg: '#ffffff', accent: '#ffba42', vSign: '狂一鍋', warmLight: true, steam: true, glow: 'rgba(255,115,65,0.75)' } },
    {
      pos: 80, floors: 5, seed: 48, tileColor: '#5b6673',
      shop: {
        name: '台灣彩券 · 運彩', sub: '大樂透 · 刮刮樂 · 可入內試手氣', bg: '#d49b0d', fg: '#a10d0d', accent: '#ffffff', vSign: '台灣彩券', warmLight: true, winKind: 'convenience',
        walkIn: true, interiorType: 'lottery', shopId: 'lottery', category: '彩券行', clerkName: '麗華姐', clerkTitle: '彩券行老闆娘', clerkUniform: '#b51d1d',
        greeting: '恭喜發財！今晚頭獎上看五億元，進來吹吹暖氣順便刮一張試手氣吧！',
        menu: [
          { label: '現場刮一張「新莊發財刮刮樂」', cost: 100, special: 'scratch_lottery', warmth: 12, dryness: 10, note: '拿著硬幣在櫃檯旁慢慢刮開銀漆……' },
          { label: '大樂透電腦選號一注', cost: 50, special: 'lotto_quick', warmth: 10, dryness: 8, note: '「嗶！」機器印出一張熱騰騰的六組幸運號碼！' },
          { label: '台灣運彩：力挺富邦悍將勝出', cost: 50, special: 'sports_bet', warmth: 16, dryness: 8, note: '買張運彩支持隔壁新莊棒球場的主場悍將，看球更刺激！' },
        ],
        chatLines: [
          '這間店靠中華路復興路口，上個月才有人在這裡刮中一萬元喔！',
          '很多人看完新莊棒球場比賽都會順路進來買張運彩沾沾喜氣。',
        ],
      },
    },
  ];
  northShops.forEach((b) => buildTaiwanShopBuilding(Object.assign({ side: 'N', width: 20 }, b)));

  const eastShops = [
    {
      pos: -78, floors: 6, seed: 11, tileColor: '#827666',
      shop: {
        name: '康是美 COSMED', sub: '藥妝 · 暖暖包 · 可入內逛逛', bg: '#e86f1c', fg: '#ffffff', accent: '#fff4d4', vSign: '康是美', warmLight: false, winKind: 'convenience', glow: 'rgba(255,150,70,0.7)',
        walkIn: true, interiorType: 'drugstore', shopId: 'cosmed', category: '藥妝店', clerkName: '佩珊', clerkTitle: '藥妝顧問', clerkUniform: '#d9641a',
        greeting: '歡迎光臨康是美！天冷容易乾燥，暖暖包、護唇膏跟維他命熱飲都在架上喔！',
        menu: [
          { label: '小白兔手握發熱暖暖包', cost: 25, warmth: 38, dryness: 14, itemName: '發熱暖暖包', note: '拆開用力搓熱塞進外套口袋，手心瞬間像握著小暖爐！' },
          { label: '熱蜂蜜檸檬維他命C沖泡飲', cost: 45, warmth: 32, dryness: 12, itemName: '維他命C熱飲', note: '酸酸甜甜的熱維他命飲，在冬夜裡補充活力預防感冒。' },
          { label: '深層滋潤修護護唇膏', cost: 85, warmth: 16, dryness: 22, itemName: '保濕護唇膏', note: '塗上一層清爽不黏膩的護唇膏，冷風吹來嘴唇也不會乾裂了。' },
        ],
        chatLines: [
          '這兩天寒流來，門口那排暖暖包跟薑汁泡澡粉幾乎每小時都在補貨！',
          '如果有逛累了，對面就是新莊田徑場跟運動公園入口。',
        ],
      },
    },
    {
      pos: -58, floors: 5, seed: 12, tileColor: '#754e42',
      shop: {
        name: '寶島眼鏡', sub: '專業驗光 · 免費洗眼鏡 · 可入內', bg: '#0c5238', fg: '#ffffff', accent: '#ffcf48', vSign: '寶島眼鏡', warmLight: false, winKind: 'convenience', glow: 'rgba(110,230,175,0.68)',
        walkIn: true, interiorType: 'optical', shopId: 'optical', category: '眼鏡行', clerkName: '林師傅', clerkTitle: '專業驗光師', clerkUniform: '#e8eef2',
        greeting: '歡迎光臨寶島眼鏡！鏡片淋到雨起霧了嗎？免費幫你超音波洗一下眼鏡吧！',
        menu: [
          { label: '免費超音波清洗眼鏡＋調螺絲', cost: 0, warmth: 12, dryness: 28, itemName: '亮晶晶眼鏡', note: '「嗡嗡嗡——」超音波洗完後鏡片亮得像沒戴一樣，整個新莊街景瞬間變超清晰！' },
          { label: '免費視力快速檢測（C字表）', cost: 0, special: 'eye_exam', warmth: 10, dryness: 15, note: '盯著牆上的 C 字表比了幾個方向，林師傅笑著說你的雙眼狀態很不錯！' },
          { label: '防霧抗藍光拭鏡布組', cost: 60, warmth: 10, dryness: 30, itemName: '防霧拭鏡布', note: '擦過防霧布後，就算去吃薑母鴨或淋寒雨，鏡片也不再起白霧了！' },
        ],
        chatLines: [
          '我們在新莊中華路一段開了二十幾年，附近居民調整鼻墊跟洗眼鏡都直接走進來。',
          '下雨或下雪天鏡片最容易霧掉，記得擦一下防霧拭鏡布喔！',
        ],
      },
    },
    { pos: -38, floors: 6, seed: 13, tileColor: '#5b6a64', shop: { name: '新莊茶坊 · 手搖飲', sub: '手作黑糖薑母茶 · 桂圓紅棗', bg: '#452b12', fg: '#ffe9b8', accent: '#ffae42', vSign: '熱薑茶', warmLight: true, steam: true, winKind: 'cafe', interact: { id: 'shop_tea', prompt: '買杯熱黑糖薑母茶 (NT$ 55)', cost: 55, itemName: '熱黑糖薑母茶', warmthDelta: 38, thought: '微辣的老薑混著黑糖香滑進喉嚨，雙手瞬間暖了起來。', sfx: 'buy' } } },
    { pos: -18, floors: 5, seed: 14, tileColor: '#825548', shop: { name: '忠將蔥蔬餅', sub: '中華路一段182號 · 美秀市場口人氣小吃', bg: '#c92a1d', fg: '#fff599', accent: '#ffd54f', vSign: '蔥蔬餅', warmLight: true, steam: true, glow: 'rgba(255,125,55,0.78)', interact: { id: 'shop_pancake', prompt: '買份剛起鍋的爆量高麗菜蔥蔬餅 (NT$ 50)', cost: 50, itemName: '酥脆蔥蔬餅', warmthDelta: 42, thought: '美秀市場口這攤總是排隊！滿滿高麗菜加蛋煎得金黃酥脆，在雨夜咬下一口太滿足了。', sfx: 'buy' } } },
    { pos: 4, floors: 6, seed: 15, tileColor: '#786e63', shop: { name: '阿亮鹹酥雞 · 滷味', sub: '九層塔現炸 · 寒流宵夜首選', bg: '#8a1616', fg: '#fff5b8', accent: '#ffcf48', vSign: '鹹酥雞', warmLight: true, steam: true, glow: 'rgba(255,110,60,0.75)', interact: { id: 'shop_fried', prompt: '買份熱呼呼鹽酥雞+甜不辣 (NT$ 85)', cost: 85, itemName: '現炸鹽酥雞', warmthDelta: 44, thought: '牛皮紙袋透出滾燙的溫度與胡椒九層塔香氣，在中華路騎樓下偷吃一塊甜不辣太罪惡了。', sfx: 'buy' } } },
    { pos: 26, floors: 6, seed: 16, tileColor: '#566475', shop: { name: '全家 FamilyMart', sub: '中華運動公園店', style: 'family', vSign: '全家', bg: '#ffffff', fg: '#006eb8', accent: '#00a650', warmLight: false, winKind: 'convenience', glow: 'rgba(110,220,255,0.72)' } },
    { pos: 48, floors: 5, seed: 17, tileColor: '#7d5246', shop: { name: '八方雲集', sub: '鍋貼 · 水餃 · 酸辣湯 玉米濃湯', bg: '#b81f1f', fg: '#ffffff', accent: '#ffe073', vSign: '八方雲集', warmLight: true, steam: true } },
    { pos: 70, floors: 6, seed: 18, tileColor: '#877c6b', shop: { name: '星巴克 STARBUCKS', sub: '中華路門市 · 往捷運新莊站', bg: '#006341', fg: '#ffffff', accent: '#a8f0cf', vSign: '星巴克', warmLight: true, winKind: 'cafe', glow: 'rgba(85,220,155,0.68)' } },
  ];
  eastShops.forEach((b) => buildTaiwanShopBuilding(Object.assign({ side: 'E', width: 20 }, b)));

  const southShops = [
    { pos: -80, floors: 5, seed: 21, tileColor: '#7a5244', shop: { name: '公園口大腸麵線', sub: '脆皮臭豆腐 · 蚵仔麵線', bg: '#781d14', fg: '#fff4cc', accent: '#ffba49', vSign: '臭豆腐', warmLight: true, steam: true } },
    { pos: -56, floors: 6, seed: 22, tileColor: '#857868', shop: { name: '福隆一嘉便當', sub: '公園路49號 · 招牌腿庫 雞腿飯', bg: '#b53714', fg: '#fff6cc', accent: '#ffd54f', vSign: '福隆便當', warmLight: true, steam: true } },
    {
      pos: -22, floors: 5, seed: 23, tileColor: '#5c6975',
      shop: {
        name: '永和豆漿大王', sub: '24H 宵夜 · 可入內吃熱豆漿蛋餅', bg: '#a81818', fg: '#ffffff', accent: '#ffe169', vSign: '永和豆漿', warmLight: true, steam: true, glow: 'rgba(255,140,80,0.75)',
        walkIn: true, interiorType: 'soymilk', shopId: 'soymilk', category: '宵夜豆漿店', clerkName: '美珠姨', clerkTitle: '豆漿阿姨', clerkUniform: '#9c2424',
        greeting: '少年仔進來坐！剛磨好的滾燙豆漿跟現煎蛋餅正香，要點什麼？',
        menu: [
          { label: '滾燙古早味熱豆漿', cost: 25, warmth: 35, dryness: 12, itemName: '滾燙熱豆漿', note: '帶著微微焦香的濃醇熱豆漿滑下喉嚨，雙手瞬間回溫！' },
          { label: '現煎牽絲起司蛋餅', cost: 45, warmth: 32, dryness: 10, itemName: '起司蛋餅', note: '鐵板滋滋作響剛起鍋，焦脆餅皮包著融化起司加醬油膏超讚！' },
          { label: '燒餅油條一套', cost: 40, warmth: 28, dryness: 10, itemName: '酥脆燒餅油條', note: '層層酥香的燒餅夾著金黃油條，沾一口熱豆漿最對味。' },
          { label: '蒸籠鮮肉小籠包（一籠）', cost: 75, warmth: 46, dryness: 15, itemName: '熱騰騰小籠包', note: '掀開竹蒸籠冒出一團白霧，咬開還有滾燙肉汁！' },
        ],
        chatLines: [
          '我們對面就是籃球場跟國民運動中心，打完球肚子餓的年輕人都會來吃宵夜！',
          '半夜三點我們也開著，新莊晚上睡不著隨時可以來喝碗熱豆漿。',
        ],
      },
    },
    {
      pos: 4, floors: 6, seed: 24, tileColor: '#586961',
      shop: {
        name: '新莊百年食品行', sub: '鹹光餅 · 古早味零嘴伴手禮 · 可入內', bg: '#7d2a16', fg: '#fff4d6', accent: '#ffcf48', vSign: '食品行', warmLight: true, winKind: 'food', glow: 'rgba(255,190,105,0.7)',
        walkIn: true, interiorType: 'foodshop', shopId: 'foodshop', category: '食品行', clerkName: '陳伯伯', clerkTitle: '食品行老闆', clerkUniform: '#5c3c24',
        greeting: '歡迎來逛新莊老字號食品行！剛出爐的新莊鹹光餅跟古早味零嘴都在架上喔！',
        menu: [
          { label: '新莊特產・鹹光餅（一袋）', cost: 45, warmth: 24, dryness: 10, itemName: '新莊鹹光餅', note: '新莊最具代表性的傳統平安餅！越嚼越香的麵粉與淡淡芝麻鹽味。' },
          { label: '古早味麥芽餅乾桶', cost: 50, warmth: 18, dryness: 8, itemName: '古早味麥芽餅', note: '鹹甜酥脆的圓餅夾著拉絲麥芽糖，滿滿童年回憶！' },
          { label: '手工炭烤芝麻蛋捲禮盒', cost: 90, warmth: 22, dryness: 12, itemName: '手工芝麻蛋捲', note: '濃濃蛋香與黑芝麻香氣，拿來當新莊散步伴手禮最剛好。' },
        ],
        chatLines: [
          '說到新莊伴手禮，鹹光餅跟麥芽糖可是從老街傳承下來的老味道！',
          '對面公園路籃球場每天晚上都很熱鬧，很多家長帶小孩逛完公園都會順路買零嘴。',
        ],
      },
    },
    { pos: 30, floors: 5, seed: 25, tileColor: '#805145', shop: { name: '老張紅燒牛肉麵', sub: '24小時營業 · 酸菜免費', bg: '#6e1414', fg: '#ffeed2', accent: '#ff9e44', vSign: '牛肉麵', warmLight: true, steam: true } },
    { pos: 56, floors: 5, seed: 26, tileColor: '#7c7266', shop: { name: '暖烘 24H 自助洗衣', sub: '高溫烘乾 · 免費Wi-Fi', bg: '#134263', fg: '#ffffff', accent: '#7ce8ff', vSign: '自助洗衣', warmLight: true, winKind: 'laundry', glow: 'rgba(255,215,140,0.75)', interact: { id: 'shop_laundry', prompt: '在自助洗衣店烘衣機前吹暖風烘乾外套', cost: 0, warmthDelta: 28, drynessDelta: 40, thought: '暖烘烘的衣物柔軟精味道撲面而來，看著滾筒裡翻滾的衣服，身上的濕氣一下子散了大半。', sfx: 'warm' } } },
    { pos: 82, floors: 5, seed: 27, tileColor: '#556170', shop: { name: '康健大藥局', sub: '健保處方 · 口罩 暖暖包', bg: '#0c4f37', fg: '#ffffff', accent: '#70ffb5', vSign: '大藥局', warmLight: false, winKind: 'convenience' } },
  ];
  southShops.forEach((b) => buildTaiwanShopBuilding(Object.assign({ side: 'S', width: 20 }, b)));

  const westShops = [
    { pos: -72, floors: 5, seed: 31, tileColor: '#7a5144', shop: { name: '球場口切仔麵', sub: '黑白切 · 燙青菜 · 貢丸湯', bg: '#731919', fg: '#ffffff', accent: '#ffba52', vSign: '切仔麵', warmLight: true, steam: true } },
    { pos: -48, floors: 5, seed: 32, tileColor: '#857867', shop: { name: '和興古早味豆花', sub: '熱薑汁豆花 · 紅豆湯圓 燒仙草', bg: '#692f10', fg: '#fff1d1', accent: '#ffb74d', vSign: '熱豆花', warmLight: true, steam: true, interact: { id: 'shop_douhua', prompt: '來碗熱薑汁花生豆花 (NT$ 50)', cost: 50, itemName: '薑汁熱豆花', warmthDelta: 42, thought: '綿密的豆花浸在辛香微甜的薑汁裡，配著和興街安靜的雨聲，整個人都慢下來了。', sfx: 'buy' } } },
    {
      pos: -22, floors: 5, seed: 33, tileColor: '#566573',
      shop: {
        name: '7-ELEVEN', sub: '和興球場門市 · 可入內購物', style: '711', vSign: '7-11', bg: '#ffffff', fg: '#006e48', accent: '#f58220', warmLight: false, winKind: 'convenience',
        walkIn: true, interiorType: 'convenience', shopId: '711_hexing', category: '便利商店', clerkName: '阿緯', clerkTitle: '超商店員', clerkUniform: '#006e48', sfx: '711',
        greeting: '「叮咚！」歡迎光臨 7-ELEVEN 和興球場門市！關東煮跟 CITY CAFE 都是熱騰騰的喔！',
        menu: [
          { label: 'CITY CAFE 熱美式咖啡', cost: 45, warmth: 36, dryness: 15, itemName: 'CITY CAFE 熱美式', note: '熱騰騰的紙杯握在手裡，超商的暖氣跟咖啡香瞬間趕走所有寒意。' },
          { label: '關東煮暖湯組（蘿蔔＋黑輪）', cost: 55, warmth: 44, dryness: 15, itemName: '熱關東煮湯', note: '自己盛了滿滿一碗柴魚高湯配入味白蘿蔔，冬天逛超商最療癒的享受！' },
          { label: '所長茶葉蛋（一顆）', cost: 13, warmth: 20, dryness: 8, itemName: '熱騰騰茶葉蛋', note: '滷到裂紋滿滿的中藥茶香，剝開蛋殼還燙手！' },
          { label: '急用輕便暖暖包', cost: 25, warmth: 34, dryness: 12, itemName: '發熱暖暖包', note: '塞進口袋裡慢慢發熱，繼續繞新莊運動公園也不怕冷了。' },
        ],
        chatLines: [
          '往北走幾步就是新莊棒球場主入口，今晚裡面剛好有夜間棒球比賽，你可以直接走進去看喔！',
          '下雨天或下雪天隨時都可以進來吹暖氣躲雨，不用客氣！',
        ],
      },
    },
    { pos: 8, floors: 4, seed: 34, tileColor: '#756c62', shop: { name: '早安美芝城', sub: '已打烊 · 明早 05:30 營業', bg: '#a32c1f', fg: '#fff2cc', accent: '#ffcf48', vSign: '早餐店', open: false } },
    {
      pos: 34, floors: 5, seed: 35, tileColor: '#825548',
      shop: {
        name: '北風深夜拉麵', sub: '濃厚豚骨 · 可入內吧台吃麵', bg: '#1e212b', fg: '#fff4e0', accent: '#ff7043', vSign: '深夜拉麵', warmLight: true, steam: true,
        walkIn: true, interiorType: 'ramen', shopId: 'ramen', category: '拉麵館', clerkName: '健太郎', clerkTitle: '拉麵師傅', clerkUniform: '#242933',
        greeting: 'いらっしゃいませ！歡迎進來吧台坐，今晚的豚骨高湯熬了十四個小時！',
        menu: [
          { label: '濃厚蒜香豚骨拉麵', cost: 160, warmth: 68, dryness: 28, itemName: '濃厚豚骨拉麵', note: '濃郁乳白湯頭配上炙燒叉燒與硬麵，一口喝下整個人徹底復活！' },
          { label: '寒流限定・辛味噌拉麵', cost: 170, warmth: 75, dryness: 30, itemName: '辛味噌拉麵', note: '微辣香濃的赤味噌湯頭在寒夜裡太犯規了，吃到額頭微微冒汗！' },
          { label: '單點半熟溫泉溏心蛋', cost: 30, warmth: 16, dryness: 10, itemName: '溫泉溏心蛋', note: '冰涼鹹香的橘黃蛋黃入口即化，超滿足。' },
        ],
        chatLines: [
          '和興街這邊晚上特別安靜，很多加班晚歸的客人走過網球場就會進來吃一碗熱拉麵。',
          '麵條軟硬度都可以調整，慢慢吃不用趕！',
        ],
      },
    },
    { pos: 60, floors: 5, seed: 36, tileColor: '#596b63', shop: { name: '新莊剪髮 $100', sub: '快速剪髮 · 體育館對面', bg: '#163563', fg: '#ffffff', accent: '#58c9ff', vSign: '百元剪髮', warmLight: false, winKind: 'convenience' } },
  ];
  westShops.forEach((b) => buildTaiwanShopBuilding(Object.assign({ side: 'W', width: 20 }, b)));

  // ================= 6. AUTHENTIC TAIWAN STREET PROPS & REALISTIC PARKED 125cc SCOOTERS =================

  // Taipower Painted Utility Transformer Boxes (台電彩繪變電箱)
  const taipowerMat = new THREE.MeshStandardMaterial({ map: Tex.getTaipowerBoxTexture(), roughness: 0.55 });
  [[105.5, -42], [105.5, 42], [-105.5, -14], [12, -85.5], [-40, 85.5]].forEach(([ux, uz]) => {
    const box = new THREE.Mesh(new THREE.BoxGeometry(1.45, 1.55, 0.95), taipowerMat);
    box.position.set(ux, 0.94, uz);
    worldGroup.add(box);
    addCollider(ux - 0.8, ux + 0.8, uz - 0.55, uz + 0.55);
  });

  // Red Fire Hydrants (消防栓) & Dual Park Trash Bins (雙分類垃圾桶)
  const hydrantMat = new THREE.MeshStandardMaterial({ color: 0xb82424, roughness: 0.4, metalness: 0.35 });
  const binMat = new THREE.MeshStandardMaterial({ color: 0x204f3a, roughness: 0.5 });
  const bollardSteelMat = new THREE.MeshStandardMaterial({ color: 0x9aa6b5, metalness: 0.82, roughness: 0.25 });

  [[107.8, -76], [-107.8, -76], [107.8, 76], [-107.8, 76]].forEach(([hx, hz]) => {
    const hy = new THREE.Group();
    hy.position.set(hx, 0.16, hz);
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 0.72, 10), hydrantMat);
    body.position.y = 0.36;
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.15, 10, 8), hydrantMat);
    cap.position.y = 0.72;
    const side = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.38, 8), hydrantMat);
    side.rotation.z = Math.PI / 2;
    side.position.y = 0.5;
    hy.add(body, cap, side);
    worldGroup.add(hy);
    addCollider(hx - 0.24, hx + 0.24, hz - 0.24, hz + 0.24);
  });

  [[92, -84.5], [16, -84.5], [-46, -84.5], [104.5, -2], [-104.5, 2], [30, 84.5]].forEach(([bx, bz]) => {
    const bin = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.88, 0.48), binMat);
    bin.position.set(bx, 0.6, bz);
    worldGroup.add(bin);
    addCollider(bx - 0.52, bx + 0.52, bz - 0.32, bz + 0.32);
  });

  // Stainless Steel Park Entrance Bollards (不鏽鋼阻車柱) at main park entrances
  [-4, -2, 0, 2, 4].forEach((off) => {
    const b1 = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.85, 8), bollardSteelMat);
    b1.position.set(off, 0.58, -83.5);
    const b2 = b1.clone();
    b2.position.set(103.5, 0.58, -18 + off);
    worldGroup.add(b1, b2);
    addCollider(off - 0.14, off + 0.14, -83.64, -83.36);
    addCollider(103.36, 103.64, -18 + off - 0.14, -18 + off + 0.14);
  });

  // Realistic Parked 125cc Taiwanese Scooters (with solid colliders so player can't walk through parked scooters!)
  const scooterColors = [0x1c2d4a, 0x8a1f24, 0xd8dee6, 0x2c3642, 0x204d3e];
  for (let i = 0; i < 6; i++) {
    const scW = Veh.createScooter({ withRider: false, colorHex: scooterColors[i % scooterColors.length] });
    scW.position.set(-130.5, 0.16, -2 + i * 2.2);
    scW.rotation.y = Math.PI / 2 - 0.15;
    worldGroup.add(scW);
    addCollider(-131.4, -129.6, -2 + i * 2.2 - 0.42, -2 + i * 2.2 + 0.42);

    const scE = Veh.createScooter({ withRider: false, colorHex: scooterColors[(i + 2) % scooterColors.length] });
    scE.position.set(130.5, 0.16, -32 + i * 2.3);
    scE.rotation.y = -Math.PI / 2 + 0.12;
    worldGroup.add(scE);
    addCollider(129.6, 131.4, -32 + i * 2.3 - 0.42, -32 + i * 2.3 + 0.42);

    const scN = Veh.createScooter({ withRider: false, colorHex: scooterColors[(i + 1) % scooterColors.length] });
    scN.position.set(-64 + i * 2.3, 0.16, -110.5);
    scN.rotation.y = 0.12;
    worldGroup.add(scN);
    addCollider(-64 + i * 2.3 - 0.42, -64 + i * 2.3 + 0.42, -111.4, -109.6);
  }

  // YouBike 2.0 Station
  (function buildYouBikeStation() {
    const ux = 104, uz = -64;
    const yellowMat = new THREE.MeshStandardMaterial({ color: 0xf7c925, roughness: 0.35, metalness: 0.25 });
    const whiteMat = new THREE.MeshStandardMaterial({ color: 0xe6edf5, roughness: 0.4 });
    const tireMat = new THREE.MeshStandardMaterial({ color: 0x151820, roughness: 0.8 });
    for (let i = 0; i < 6; i++) {
      const bz = uz + i * 1.45;
      const dock = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.95, 0.24), whiteMat);
      dock.position.set(ux + 0.7, 0.62, bz);
      worldGroup.add(dock);
      const bike = new THREE.Group();
      bike.position.set(ux - 0.1, 0.52, bz);
      const w1 = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.05, 6, 12), tireMat);
      w1.position.set(-0.48, 0, 0);
      const w2 = w1.clone();
      w2.position.set(0.48, 0, 0);
      const frame = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.1, 0.08), yellowMat);
      frame.position.set(0, 0.22, 0);
      const basket = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.24, 0.32), whiteMat);
      basket.position.set(0.52, 0.56, 0);
      bike.add(w1, w2, frame, basket);
      worldGroup.add(bike);
    }
    addCollider(ux - 0.85, ux + 0.95, uz - 0.55, uz + 5 * 1.45 + 0.55);
    interactables.push({
      id: 'youbike_dock',
      x: ux, z: uz + 3.5, radius: 4.5,
      prompt: '看看淋濕的 YouBike 2.0 租借站',
      thought: '每台車的坐墊都積滿了水珠。這種 11 度的寒流大雨騎腳踏車，手一定會直接凍僵吧，還是撐傘慢慢走好了。',
    });
  })();

  // Bus Shelters
  function buildBusShelter(x, z, rotY, stationName) {
    const g = new THREE.Group();
    g.position.set(x, 0.16, z);
    g.rotation.y = rotY;
    const frameMat = new THREE.MeshStandardMaterial({ color: 0x2c3748, metalness: 0.6, roughness: 0.3 });
    const glassMat = new THREE.MeshStandardMaterial({ color: 0x5c85b0, transparent: true, opacity: 0.32, roughness: 0.15 });
    const roof = new THREE.Mesh(new THREE.BoxGeometry(6.2, 0.18, 2.2), frameMat);
    roof.position.set(0, 2.7, 0);
    const back = new THREE.Mesh(new THREE.BoxGeometry(5.8, 2.4, 0.08), glassMat);
    back.position.set(0, 1.4, -0.95);
    const bench = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.12, 0.55), frameMat);
    bench.position.set(-0.6, 0.52, -0.45);
    g.add(roof, back, bench);
    [-2.8, 2.8].forEach((px) => {
      const p = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.7, 0.14), frameMat);
      p.position.set(px, 1.35, -0.95);
      g.add(p);
    });
    const boardTex = Tex.createSignTexture({ text: stationName, subtext: '299 / 99 / 藍18 即將進站', bg: '#0c2340', fg: '#ffffff', accent: '#ffba42' });
    const board = new THREE.Mesh(new THREE.BoxGeometry(1.75, 1.95, 0.16), new THREE.MeshBasicMaterial({ map: boardTex, fog: false }));
    board.position.set(2.1, 1.45, -0.82);
    g.add(board);
    worldGroup.add(g);
    // Solid collider for bus shelter back glass wall & LED route signboard (front waiting area stays open!)
    const bCos = Math.cos(rotY), bSin = Math.sin(rotY);
    const bp1x = x + (-2.9) * bCos + (-1.1) * bSin;
    const bp1z = z - (-2.9) * bSin + (-1.1) * bCos;
    const bp2x = x + (2.9) * bCos + (-0.75) * bSin;
    const bp2z = z - (2.9) * bSin + (-0.75) * bCos;
    addCollider(Math.min(bp1x, bp2x), Math.max(bp1x, bp2x), Math.min(bp1z, bp2z), Math.max(bp1z, bp2z));
    addGlowSprite(x, 2.2, z, 4.5, 'rgba(170,220,255,0.68)', 0.45);
    addShelter(x - 2.6, x + 2.6, z - 2.6, z + 2.6, stationName + '候車亭');
    interactables.push({
      id: 'bus_' + stationName,
      x, z, radius: 4.5,
      prompt: `在「${stationName}」看公車動態看板`,
      thought: `橘色 LED 跑馬燈寫著「299 路 3 分鐘進站」。今晚不用趕車，就讓公車載著別人回家吧。`,
      warmthDelta: 5,
      drynessDelta: 10,
    });
  }
  buildBusShelter(-14, -86.8, 0, '新莊棒球場站');
  buildBusShelter(106.8, 18, -Math.PI / 2, '新莊體育場站');

  // MRT Wayfinder
  (function buildMrtWayfinder() {
    const tex = Tex.createSignTexture({ text: '捷運新莊站 ↘ 450m', subtext: 'MRT Xinzhuang Sta. (中和新蘆線)', style: 'road' });
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 3.6, 6), lampPoleMat);
    pole.position.set(106, 1.9, 86);
    const sign = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.95, 0.12), new THREE.MeshBasicMaterial({ map: tex, fog: false }));
    sign.position.set(106, 3.3, 86);
    sign.rotation.y = -Math.PI / 4;
    worldGroup.add(pole, sign);
    addCollider(105.7, 106.3, 85.7, 86.3);
  })();

  // Sheltering Orange Cat (和興街躲雨胖橘貓)
  let catMeshGroup = null;
  (function buildShelteringCat() {
    const cx = -134.8, cz = 12;
    const g = new THREE.Group();
    g.position.set(cx, 0.18, cz);
    g.rotation.y = Math.PI / 2;
    const orangeMat = new THREE.MeshStandardMaterial({ color: 0xe68a38, roughness: 0.85 });
    const creamMat = new THREE.MeshStandardMaterial({ color: 0xf7dcc0, roughness: 0.85 });
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 10), orangeMat);
    body.scale.set(1.0, 0.78, 1.32);
    body.position.y = 0.22;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 10), orangeMat);
    head.position.set(0, 0.36, 0.28);
    const chest = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 8), creamMat);
    chest.position.set(0, 0.21, 0.24);
    const earL = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.12, 4), orangeMat);
    earL.position.set(-0.1, 0.53, 0.28);
    const earR = earL.clone();
    earR.position.x = 0.1;
    const tail = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.045, 0.38, 6), orangeMat);
    tail.rotation.z = Math.PI / 2.4;
    tail.position.set(0.24, 0.18, -0.22);
    g.add(body, head, chest, earL, earR, tail);
    worldGroup.add(g);
    catMeshGroup = g;
    addGlowSprite(cx, 0.65, cz, 2.0, 'rgba(255,195,120,0.5)', 0.42);
    interactables.push({
      id: 'hexing_cat',
      x: cx + 1.5, z: cz, radius: 4.8,
      prompt: '蹲下來摸摸躲雨的胖橘貓',
      thought: '牠把四隻腳收成一顆毛球縮在機車旁，摸到下巴時發出微微的呼嚕聲，心底突然暖了好多。',
      warmthDelta: 18,
      sfx: 'cat',
    });
  })();

  // Park Benches along 陽光草坪 & 林蔭大道
  [
    [-16, -14, 0], [18, -14, 0], [66, -14, 0], [-30, 8, Math.PI / 2], [34, 24, Math.PI / 2],
  ].forEach(([bx, bz, ry]) => {
    const bg = new THREE.Group();
    bg.position.set(bx, 0.2, bz);
    bg.rotation.y = ry;
    const woodB = new THREE.MeshStandardMaterial({ map: Tex.getBarkTexture(), color: 0x8c6244, roughness: 0.7 });
    const seat = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.1, 0.6), woodB);
    seat.position.y = 0.45;
    const back = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.5, 0.08), woodB);
    back.position.set(0, 0.76, -0.26);
    bg.add(seat, back);
    worldGroup.add(bg);
    if (Math.abs(ry) < 0.2) addCollider(bx - 1.15, bx + 1.15, bz - 0.38, bz + 0.38);
    else addCollider(bx - 0.38, bx + 0.38, bz - 1.15, bz + 1.15);
  });

  // ================= 6B. DYNAMIC STANDING RAIN PUDDLES (積水窪) & ACCUMULATING 3D SNOW COVER (積雪) =================
  (function buildWeatherGroundLayers() {
    // 1) 48 Organic Glossy Standing Rain Puddles across roads, crosswalks, sidewalks & park courts!
    const puddleTex = Tex.getPuddleTexture();
    const puddleMat = new THREE.MeshStandardMaterial({
      map: puddleTex,
      color: 0x6ea0db,
      roughness: 0.04,
      metalness: 0.88,
      transparent: true,
      opacity: 0,
      depthWrite: false,
    });

    const puddleSpots = [
      // 復興路一段 (North road & sidewalk — immediately visible right at spawn!)
      [82, -91, 6.2, 4.4], [64, -104, 7.0, 4.8], [46, -91, 5.8, 4.0], [26, -104, 6.8, 4.6],
      [4, -91, 6.4, 4.5], [-18, -104, 7.2, 4.8], [-40, -91, 5.8, 4.2], [-66, -104, 6.6, 4.4],
      [88, -86, 4.4, 3.2], [54, -85.5, 4.6, 3.0], [18, -85.5, 4.8, 3.4], [-28, -85.5, 4.4, 3.2],
      // 中華路一段 (East road & sidewalk)
      [111, -70, 4.6, 6.6], [124, -42, 4.8, 6.8], [111, -12, 4.4, 6.2], [124, 18, 4.8, 7.0],
      [111, 48, 4.6, 6.4], [124, 74, 4.8, 6.6], [105.5, -52, 3.2, 4.6], [105.5, 10, 3.4, 4.8],
      // 公園路 (South road)
      [74, 91, 6.4, 4.4], [42, 104, 6.8, 4.6], [8, 91, 6.2, 4.4], [-28, 104, 7.0, 4.8],
      [-62, 91, 6.0, 4.2], [-88, 104, 6.4, 4.5],
      // 和興街 (West road)
      [-111, -66, 4.5, 6.4], [-124, -34, 4.6, 6.8], [-111, 4, 4.4, 6.2], [-124, 38, 4.6, 6.6],
      [-111, 68, 4.4, 6.0],
      // Inside Park: 林蔭大道, 籃球場 (公園路側), 網球場, 田徑場 (NE), 陽光草坪
      [10, -14, 5.6, 4.2], [-28, -14, 5.2, 4.0], [32, 32, 5.8, 4.2],
      [-6, 58, 5.4, 4.6], [14, 58, 5.2, 4.4],     // Basketball courts along 公園路
      [-82, 6, 5.6, 4.6], [-62, 6, 5.4, 4.4],     // Tennis courts
      [62, -46, 7.0, 5.6], [52, -32, 5.8, 4.2],   // Track & Field (NE)
      [42, 32, 5.2, 3.8], [-28, 32, 5.4, 4.0],
    ];
    puddleSpots.forEach(([px, pz, w, h], idx) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), puddleMat);
      m.rotation.x = -Math.PI / 2;
      m.rotation.z = (idx * 0.7) % Math.PI;
      const gy = getGroundHeight(px, pz);
      m.position.set(px, gy + 0.036, pz);
      m.visible = false;
      worldGroup.add(m);
      rainPuddles.push({ mesh: m, baseW: w, baseH: h });
    });

    // 2) Accumulating 3D Snow Blanket Sheets (Park Lawn, Sidewalks & Road Shoulders!)
    const snowTex = Tex.getSnowGroundTexture();
    const snowSheetMat = new THREE.MeshStandardMaterial({
      map: snowTex,
      color: 0xeaf2fa,
      roughness: 0.72,
      metalness: 0.06,
      transparent: true,
      opacity: 0,
      depthWrite: false,
    });

    const sheetSpecs = [
      // Park lawn & perimeter sidewalk blanket
      { x: 0, y: 0.21, z: 0, w: 218, d: 178 },
      // Outer 4 sidewalks snow blanket (outside covered 騎樓!)
      { x: 0, y: 0.2, z: -110.5, w: 268, d: 7.2 },
      { x: 0, y: 0.2, z: 110.5, w: 268, d: 7.2 },
      { x: 130.5, y: 0.2, z: 0, w: 7.2, d: 228 },
      { x: -130.5, y: 0.2, z: 0, w: 7.2, d: 228 },
      // Road shoulder snow strips (leaving darker tire-tracked center lanes!)
      { x: 0, y: 0.04, z: -90.2, w: 220, d: 3.2 },
      { x: 0, y: 0.04, z: -105.8, w: 220, d: 3.2 },
      { x: 0, y: 0.04, z: 90.2, w: 220, d: 3.2 },
      { x: 0, y: 0.04, z: 105.8, w: 220, d: 3.2 },
      { x: 110.2, y: 0.04, z: 0, w: 3.2, d: 185 },
      { x: 125.8, y: 0.04, z: 0, w: 3.2, d: 185 },
      { x: -110.2, y: 0.04, z: 0, w: 3.2, d: 185 },
      { x: -125.8, y: 0.04, z: 0, w: 3.2, d: 185 },
    ];
    sheetSpecs.forEach((sp) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(sp.w, sp.d), snowSheetMat);
      m.rotation.x = -Math.PI / 2;
      m.position.set(sp.x, sp.y, sp.z);
      m.visible = false;
      worldGroup.add(m);
      snowSheets.push({ mesh: m, mat: snowSheetMat, baseY: sp.y });
    });

    // 3) 44 Sculpted 3D Snowdrifts / Snow Mounds (積雪堆 along curbs, benches, trees, lawn!)
    const snowMoundMat = new THREE.MeshStandardMaterial({
      map: snowTex,
      color: 0xf0f6fc,
      roughness: 0.78,
      metalness: 0.05,
    });
    const moundSpots = [
      // Along 復興路一段 park curb (immediately visible when switching to snow!)
      [90, -83.5, 2.8, 1.5], [74, -83.5, 3.2, 1.6], [52, -83.5, 3.0, 1.5], [32, -83.5, 2.6, 1.4],
      [14, -83.5, 3.4, 1.7], [-8, -83.5, 2.9, 1.5], [-28, -83.5, 3.2, 1.6], [-48, -83.5, 2.8, 1.5],
      [-74, -83.5, 3.0, 1.6], [84, -108.5, 2.5, 1.3], [40, -108.5, 2.8, 1.4], [-12, -108.5, 2.6, 1.3],
      // Along 中華路一段 curb
      [103.5, -62, 1.6, 3.0], [103.5, -36, 1.6, 3.2], [103.5, -8, 1.5, 2.8], [103.5, 24, 1.6, 3.2],
      [103.5, 56, 1.6, 3.0], [128.5, -48, 1.4, 2.6], [128.5, 8, 1.4, 2.8],
      // Along 公園路 & 和興街 curbs
      [62, 83.5, 3.0, 1.6], [24, 83.5, 3.2, 1.6], [-22, 83.5, 3.0, 1.5], [-68, 83.5, 2.8, 1.5],
      [-103.5, -42, 1.6, 3.0], [-103.5, 8, 1.6, 3.0], [-103.5, 48, 1.5, 2.8],
      // Inside Park: 陽光草坪, benches, courts & lakeside snowbanks!
      [-16, -13, 2.8, 1.6], [18, -13, 3.0, 1.8], [66, -13, 2.8, 1.6],
      [-4, -2, 4.4, 3.2], [14, 4, 4.8, 3.4], [36, -6, 4.0, 2.8], [72, -2, 3.8, 2.8],
      [-44, -20, 3.4, 2.2], [-44, 24, 3.2, 2.2], [36, 34, 3.6, 2.4], [86, 56, 3.8, 2.6],
    ];
    moundSpots.forEach(([mx, mz, rx, rz]) => {
      const mound = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.52), snowMoundMat);
      mound.position.set(mx, 0.16, mz);
      mound.scale.set(rx, 0.01, rz);
      mound.visible = false;
      worldGroup.add(mound);
      snowMounds.push({ mesh: mound, rx, rz, maxH: 0.34 + ((Math.abs(mx + mz) % 5) * 0.06) });
    });
  })();

  // ================= 7. RUNTIME HELPERS =================
  function getSignalState(elapsedTime) {
    const c = cfg.signalCycle;
    const half = c.green + c.yellow + c.allRed;
    const t = elapsedTime % (half * 2);
    if (t < c.green) return { ns: 'green', ew: 'red' };
    if (t < c.green + c.yellow) return { ns: 'yellow', ew: 'red' };
    if (t < half) return { ns: 'red', ew: 'red' };
    const t2 = t - half;
    if (t2 < c.green) return { ns: 'red', ew: 'green' };
    if (t2 < c.green + c.yellow) return { ns: 'red', ew: 'yellow' };
    return { ns: 'red', ew: 'red' };
  }

  function update(elapsedTime) {
    const sig = getSignalState(elapsedTime);
    trafficLights.forEach((tl) => {
      const state = tl.axis === 'NS' ? sig.ns : sig.ew;
      tl.redMat.color.setHex(state === 'red' ? 0xff2b2b : 0x2e0808);
      tl.yelMat.color.setHex(state === 'yellow' ? 0xffc824 : 0x2e2408);
      tl.grnMat.color.setHex(state === 'green' ? 0x22ff78 : 0x062e14);
      if (tl.refl) tl.refl.material.opacity = state === 'red' ? 0.34 : 0.18;
    });
    if (catMeshGroup) {
      catMeshGroup.scale.y = 1 + Math.sin(elapsedTime * 2.2) * 0.04;
    }
    // Gentle welcoming wave & head nod for the 10 indoor shop clerks!
    for (let i = 0; i < shopClerks.length; i++) {
      const ck = shopClerks[i];
      ck.head.rotation.z = Math.sin(elapsedTime * 1.4 + ck.phase) * 0.06;
      ck.armR.rotation.x = -0.5 + Math.sin(elapsedTime * 2.1 + ck.phase) * 0.25;
      ck.armR.rotation.z = 0.12 + Math.sin(elapsedTime * 2.4 + ck.phase) * 0.14;
    }
    return sig;
  }

  // Dynamically adapt trees, standing rain puddles, wet reflections, and 3D accumulating snow!
  const grassNormalCol = new THREE.Color(0xc2dec2);
  const grassSnowCol = new THREE.Color(0xdbe6f2);
  const leafNormalCol1 = new THREE.Color(0x163826);
  const leafNormalCol2 = new THREE.Color(0x204d34);
  const leafSnowCol1 = new THREE.Color(0xaec2d4);
  const leafSnowCol2 = new THREE.Color(0xd5e3f0);
  let snowCover = 0;
  let puddleLevel = 0;

  function setWeatherVisuals(elapsedTime, ws) {
    const w = ws.wind || 0;
    const gust = ws.windGust || 0;
    const rain = ws.rain || 0;
    const snow = ws.snow || 0;

    // 1) Tree bending & swaying with wind / typhoon gusts
    const leanAmp = w * w * 0.14;
    const oscAmp = 0.008 + w * 0.065;
    for (let i = 0; i < trees.length; i++) {
      const tr = trees[i];
      const sway = Math.sin(elapsedTime * (1.8 + w * 3.8) + tr.phase) * oscAmp;
      tr.group.rotation.z = leanAmp * (0.7 + gust * 0.5) + sway;
      tr.group.rotation.x = leanAmp * 0.65 + Math.cos(elapsedTime * (1.5 + w * 3.0) + tr.phase) * oscAmp * 0.7;
    }

    // 2) Standing Rain Puddles (積水窪) fill up briskly in rain & evaporate cleanly in clear/snow!
    const targetPuddle = rain > 0.04 ? Math.min(1, 0.25 + rain * 0.85) : 0;
    puddleLevel += (targetPuddle - puddleLevel) * (targetPuddle > puddleLevel ? 0.055 : 0.03);
    if (rainPuddles.length > 0) {
      const pMat = rainPuddles[0].mesh.material;
      pMat.opacity = puddleLevel * 0.84;
      const showPuddle = puddleLevel > 0.02;
      const scaleMul = 0.55 + puddleLevel * 0.55;
      for (let i = 0; i < rainPuddles.length; i++) {
        const rp = rainPuddles[i];
        rp.mesh.visible = showPuddle;
        if (showPuddle) {
          rp.mesh.scale.set(scaleMul, scaleMul, 1);
        }
      }
    }

    // 3) Distinct per-surface wetness response (asphalt -> dark glossy mirror; brick/tile -> damp sheen; PU track -> wet rubber; grass stays matte!)
    const wetFactor = Math.min(1, puddleLevel * 1.15 + snow * 0.25);
    for (let i = 0; i < roadMats.length; i++) {
      roadMats[i].roughness = 0.95 - wetFactor * 0.54;
      roadMats[i].metalness = 0.08 + wetFactor * 0.42;
    }
    for (let i = 0; i < sidewalkMats.length; i++) {
      sidewalkMats[i].roughness = 0.72 - wetFactor * 0.36;
      sidewalkMats[i].metalness = 0.04 + wetFactor * 0.18;
    }
    for (let i = 0; i < parkTileMats.length; i++) {
      parkTileMats[i].roughness = 0.62 - wetFactor * 0.34;
      parkTileMats[i].metalness = 0.06 + wetFactor * 0.2;
    }
    if (trackSurfaceMat) {
      trackSurfaceMat.roughness = 0.68 - wetFactor * 0.34;
      trackSurfaceMat.metalness = 0.04 + wetFactor * 0.16;
    }
    const reflMul = 0.18 + wetFactor * 1.05;
    for (let i = 0; i < wetReflectors.length; i++) {
      const wr = wetReflectors[i];
      wr.mesh.material.opacity = Math.min(0.68, wr.baseOpacity * reflMul);
    }

    // 4) Accumulating 3D Snow Blanket & Snowdrifts (積雪)!
    const targetSnow = snow > 0.08 ? Math.min(1, 0.35 + snow * 0.75) : 0;
    snowCover += (targetSnow - snowCover) * (targetSnow > snowCover ? 0.045 : 0.035);
    parkGrassMat.color.copy(grassNormalCol).lerp(grassSnowCol, snowCover);
    leafMat1.color.copy(leafNormalCol1).lerp(leafSnowCol1, snowCover * 0.88);
    leafMat2.color.copy(leafNormalCol2).lerp(leafSnowCol2, snowCover * 0.92);

    const showSnow = snowCover > 0.02;
    if (snowSheets.length > 0) {
      snowSheets[0].mat.opacity = Math.min(0.82, snowCover * 0.86);
      for (let i = 0; i < snowSheets.length; i++) {
        const sh = snowSheets[i];
        sh.mesh.visible = showSnow;
        if (showSnow) sh.mesh.position.y = sh.baseY + snowCover * 0.04;
      }
    }
    for (let i = 0; i < snowMounds.length; i++) {
      const sm = snowMounds[i];
      sm.mesh.visible = showSnow;
      if (showSnow) {
        const sc = 0.45 + snowCover * 0.55;
        sm.mesh.scale.set(sm.rx * sc, Math.max(0.02, sm.maxH * snowCover), sm.rz * sc);
      }
    }
  }

  function getGroundHeight(x, z) {
    if (
      Math.abs(x - bridgeInfo.x) <= bridgeInfo.halfW &&
      z >= bridgeInfo.zMin &&
      z <= bridgeInfo.zMax
    ) {
      const t = (z - bridgeInfo.zMin) / (bridgeInfo.zMax - bridgeInfo.zMin);
      return 0.32 + Math.sin(t * Math.PI) * 1.45;
    }
    // Check raised walkable platforms (pavilions, gazebos, stadium plazas) so player & NPCs never sink!
    let highest = -1;
    for (let i = 0; i < elevatedPlatforms.length; i++) {
      const ep = elevatedPlatforms[i];
      if (ep.type === 'circle') {
        const dx = x - ep.x;
        const dz = z - ep.z;
        if (dx * dx + dz * dz <= ep.r * ep.r && ep.topY > highest) {
          highest = ep.topY;
        }
      } else if (ep.type === 'rect') {
        if (x >= ep.minX && x <= ep.maxX && z >= ep.minZ && z <= ep.maxZ && ep.topY > highest) {
          highest = ep.topY;
        }
      }
    }
    if (highest > 0) return highest;

    const inRoadX = Math.abs(x - r.westX) < r.halfWidth || Math.abs(x - r.eastX) < r.halfWidth;
    const inRoadZ = Math.abs(z - r.northZ) < r.halfWidth || Math.abs(z - r.southZ) < r.halfWidth;
    if (inRoadX || inRoadZ) return 0.02;
    return 0.18;
  }

  function isInLakeWater(x, z) {
    if (
      Math.abs(x - bridgeInfo.x) <= bridgeInfo.halfW - 0.15 &&
      z >= bridgeInfo.zMin - 0.5 &&
      z <= bridgeInfo.zMax + 0.5
    ) {
      return false;
    }
    const nx = (x - lakeBounds.x) / (lakeBounds.rx - 1.2);
    const nz = (z - lakeBounds.z) / (lakeBounds.rz - 1.2);
    return nx * nx + nz * nz < 1.0;
  }

  function isBlocked(x, z, radius) {
    const rad = radius || 0.45;
    if (x < cfg.bounds.minX || x > cfg.bounds.maxX || z < cfg.bounds.minZ || z > cfg.bounds.maxZ) {
      return true;
    }
    if (isInLakeWater(x, z)) return true;
    for (let i = 0; i < colliders.length; i++) {
      const c = colliders[i];
      if (x + rad > c.minX && x - rad < c.maxX && z + rad > c.minZ && z - rad < c.maxZ) {
        return true;
      }
    }
    return false;
  }

  function getShelterAt(x, z) {
    for (let i = 0; i < shelters.length; i++) {
      const s = shelters[i];
      if (x >= s.minX && x <= s.maxX && z >= s.minZ && z <= s.maxZ) {
        return s.label;
      }
    }
    return null;
  }

  return {
    colliders,
    shelters,
    interactables,
    steamEmitters,
    mapBuildings,
    lakeBounds,
    bridgeInfo,
    baseballStadium,
    walkInShops,
    shopClerks,
    update,
    setWeatherVisuals,
    getSignalState,
    getGroundHeight,
    isBlocked,
    getShelterAt,
  };
};
