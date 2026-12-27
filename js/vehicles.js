// Realistic Taiwanese Vehicle Builders: 125cc Scooters (SYM/KYMCO style), Yellow Taxis (小黃) & 299 City Bus
window.XZ = window.XZ || {};

XZ.Vehicles = (function () {
  const plates = ['MKA-8291', 'NBY-3076', 'EPL-5142', 'MBJ-9920', 'NDF-4183', 'TDX-628'];
  let plateCounter = 0;

  function addLightPool(parent, x, z, w, h, colorStr, opacity) {
    const tex = XZ.Textures.getGlowTexture(colorStr);
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({
        map: tex,
        transparent: true,
        opacity: opacity || 0.34,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      })
    );
    m.rotation.x = -Math.PI / 2;
    m.position.set(x, 0.05, z);
    parent.add(m);
  }

  // Wheel with rubber tire + alloy rim
  function makeWheel(radius, tube, widthScale) {
    const wg = new THREE.Group();
    const tireMat = new THREE.MeshStandardMaterial({ color: 0x15181e, roughness: 0.85 });
    const rimMat = new THREE.MeshStandardMaterial({ color: 0x9aa6b5, metalness: 0.78, roughness: 0.28 });

    const tire = new THREE.Mesh(new THREE.TorusGeometry(radius, tube, 10, 18), tireMat);
    tire.rotation.y = Math.PI / 2;
    tire.scale.set(1, 1, widthScale || 1.1);
    wg.add(tire);

    const hub = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.62, radius * 0.62, tube * 1.4, 12), rimMat);
    hub.rotation.z = Math.PI / 2;
    wg.add(hub);
    return wg;
  }

  // ================= 1. REALISTIC 125cc TAIWANESE SCOOTER =================
  // Local forward = +Z
  function createScooter(opts) {
    const o = opts || {};
    const Tex = XZ.Textures;
    const g = new THREE.Group();

    const bodyColors = [0x1c2d4a, 0x8a1f24, 0xd8dee6, 0x2c3642, 0x204d3e, 0x4b3f54];
    const bodyHex = o.colorHex || bodyColors[Math.floor(Math.random() * bodyColors.length)];
    const bodyMat = new THREE.MeshStandardMaterial({ color: bodyHex, roughness: 0.24, metalness: 0.42 });
    const plasticMat = new THREE.MeshStandardMaterial({ color: 0x1b1f26, roughness: 0.72, metalness: 0.12 });
    const chromeMat = new THREE.MeshStandardMaterial({ color: 0xc2ccd8, metalness: 0.85, roughness: 0.22 });
    const seatMat = new THREE.MeshStandardMaterial({ color: 0x17191f, roughness: 0.88 });

    // Front & rear rubber tires + alloy wheels
    const frontWheel = makeWheel(0.24, 0.068, 1.0);
    frontWheel.position.set(0, 0.29, 0.62);
    const rearWheel = makeWheel(0.23, 0.075, 1.15);
    rearWheel.position.set(0, 0.28, -0.56);
    g.add(frontWheel, rearWheel);

    // Front telescopic forks & curved front mudguard fender
    [-0.08, 0.08].forEach((fx) => {
      const fork = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.022, 0.56, 8), chromeMat);
      fork.position.set(fx, 0.52, 0.54);
      fork.rotation.x = -0.28;
      g.add(fork);
    });
    const fender = new THREE.Mesh(
      new THREE.CylinderGeometry(0.29, 0.29, 0.15, 12, 1, true, -Math.PI * 0.35, Math.PI * 0.7),
      bodyMat
    );
    fender.rotation.z = Math.PI / 2;
    fender.position.set(0, 0.32, 0.62);
    g.add(fender);

    // Iconic Flat Step-Through Floorboard (腳踏板)
    const floorboard = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.12, 0.64), plasticMat);
    floorboard.position.set(0, 0.27, 0.06);
    g.add(floorboard);

    // Angled Front Leg-Shield Fairing (車頭斜板)
    const shield = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.64, 0.22), bodyMat);
    shield.position.set(0, 0.64, 0.48);
    shield.rotation.x = -0.26;
    g.add(shield);

    // Inner dark knee pocket panel
    const innerShield = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.56, 0.1), plasticMat);
    innerShield.position.set(0, 0.62, 0.38);
    innerShield.rotation.x = -0.26;
    g.add(innerShield);

    // Handlebar Head Cowl, Grips & Twin Rearview Mirrors (龍頭與後照鏡)
    const cowl = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.19, 0.24), bodyMat);
    cowl.position.set(0, 1.03, 0.41);
    g.add(cowl);

    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.68, 8), plasticMat);
    bar.rotation.z = Math.PI / 2;
    bar.position.set(0, 1.02, 0.37);
    g.add(bar);

    [-0.24, 0.24].forEach((mx) => {
      const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.2, 6), chromeMat);
      stalk.position.set(mx, 1.15, 0.4);
      stalk.rotation.z = mx > 0 ? -0.35 : 0.35;
      const mirror = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.065, 0.03), plasticMat);
      mirror.position.set(mx * 1.25, 1.24, 0.4);
      g.add(stalk, mirror);
    });

    // Sculpted Rear Body Side Fairings & Tapered Tail
    const rearBody = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.38, 0.84), bodyMat);
    rearBody.position.set(0, 0.58, -0.36);
    g.add(rearBody);
    const tailCone = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.28, 0.22), bodyMat);
    tailCone.position.set(0, 0.64, -0.82);
    tailCone.rotation.x = 0.22;
    g.add(tailCone);

    // Contoured Black Double Seat (坐墊)
    const seat = new THREE.Mesh(new THREE.CapsuleGeometry(0.17, 0.56, 6, 10), seatMat);
    seat.rotation.x = Math.PI / 2;
    seat.scale.set(1.18, 1.0, 0.52);
    seat.position.set(0, 0.8, -0.34);
    g.add(seat);

    // Rear Passenger Grab Rail (後扶手)
    const grabRail = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.018, 6, 12, Math.PI), chromeMat);
    grabRail.rotation.x = Math.PI / 2;
    grabRail.rotation.z = Math.PI;
    grabRail.position.set(0, 0.84, -0.76);
    g.add(grabRail);

    // Exhaust Muffler Pipe on Right Side (排氣管)
    const muffler = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.068, 0.56, 10), plasticMat);
    muffler.rotation.x = Math.PI / 2 + 0.14;
    muffler.position.set(-0.22, 0.36, -0.52);
    g.add(muffler);
    const mufflerTip = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.04, 0.08, 8), chromeMat);
    mufflerTip.rotation.x = Math.PI / 2 + 0.14;
    mufflerTip.position.set(-0.22, 0.4, -0.81);
    g.add(mufflerTip);

    // Rear Mudguard & Authentic White Taiwanese License Plate (白牌車牌)
    const rearFlap = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.28, 0.04), plasticMat);
    rearFlap.position.set(0, 0.44, -0.84);
    rearFlap.rotation.x = 0.24;
    g.add(rearFlap);

    const plateTex = Tex.getLicensePlateTexture(plates[plateCounter++ % plates.length], false);
    const plate = new THREE.Mesh(
      new THREE.PlaneGeometry(0.22, 0.11),
      new THREE.MeshBasicMaterial({ map: plateTex })
    );
    plate.rotation.y = Math.PI;
    plate.rotation.x = -0.24;
    plate.position.set(0, 0.49, -0.875);
    g.add(plate);

    // Headlight, Blinkers & Taillight (lit when running, dim when parked)
    const isLit = Boolean(o.withRider);
    const hlMat = isLit
      ? new THREE.MeshBasicMaterial({ color: 0xfff6dc, fog: false })
      : new THREE.MeshStandardMaterial({ color: 0x7b8899, roughness: 0.2, metalness: 0.5 });
    const tlMat = isLit
      ? new THREE.MeshBasicMaterial({ color: 0xff2b22, fog: false })
      : new THREE.MeshStandardMaterial({ color: 0x5c1414, roughness: 0.35 });

    const headlight = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.13, 0.06), hlMat);
    headlight.position.set(0, 0.78, 0.58);
    headlight.rotation.x = -0.26;
    g.add(headlight);

    const taillight = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.12, 0.06), tlMat);
    taillight.position.set(0, 0.72, -0.92);
    g.add(taillight);

    // Optional Organic Human Rider in Raincoat & Full-Face Helmet!
    if (o.withRider) {
      const rcColors = [0xd6b532, 0x2f6ea8, 0xb84258, 0x3b8f7a, 0x3d4859];
      const rcMat = new THREE.MeshStandardMaterial({
        color: rcColors[Math.floor(Math.random() * rcColors.length)],
        roughness: 0.42,
      });
      const pantsMat = new THREE.MeshStandardMaterial({ color: 0x1a202c, roughness: 0.85 });
      const bootMat = new THREE.MeshStandardMaterial({ color: 0x16181e, roughness: 0.7 });
      const visorMat = new THREE.MeshStandardMaterial({ color: 0x0c111a, roughness: 0.1, metalness: 0.75 });
      const helmMat = new THREE.MeshStandardMaterial({ color: 0xe6ecf4, roughness: 0.2, metalness: 0.2 });

      // Smooth organic torso leaning slightly forward
      const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.18, 0.36, 8, 12), rcMat);
      torso.scale.set(1.12, 1.0, 0.78);
      torso.position.set(0, 1.18, -0.14);
      torso.rotation.x = 0.22;
      g.add(torso);

      // Rounded helmet + dark visor
      const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.165, 14, 12), helmMat);
      helmet.scale.set(0.95, 1.0, 1.08);
      helmet.position.set(0, 1.62, -0.04);
      g.add(helmet);
      const visor = new THREE.Mesh(
        new THREE.SphereGeometry(0.168, 12, 8, -Math.PI * 0.34, Math.PI * 0.68, Math.PI * 0.32, Math.PI * 0.34),
        visorMat
      );
      visor.rotation.y = Math.PI / 2;
      visor.position.set(0, 1.61, -0.01);
      g.add(visor);

      // Sculpted Capsule Arms gripping the handlebars
      [-0.22, 0.22].forEach((ax) => {
        const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.42, 6, 8), rcMat);
        arm.position.set(ax, 1.19, 0.11);
        arm.rotation.x = Math.PI / 2 - 0.35;
        arm.rotation.z = ax > 0 ? 0.18 : -0.18;
        g.add(arm);
      });

      // Legs & boots resting cleanly on the flat floorboard
      [-0.14, 0.14].forEach((lx) => {
        const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.072, 0.26, 6, 8), pantsMat);
        thigh.position.set(lx, 0.79, -0.06);
        thigh.rotation.x = Math.PI / 2 - 0.22;
        const calf = new THREE.Mesh(new THREE.CapsuleGeometry(0.058, 0.28, 6, 8), pantsMat);
        calf.position.set(lx, 0.56, 0.08);
        calf.rotation.x = -0.12;
        const boot = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.1, 6, 8), bootMat);
        boot.rotation.x = Math.PI / 2;
        boot.position.set(lx, 0.37, 0.14);
        g.add(thigh, calf, boot);
      });

      // Wet road headlight & taillight pools
      addLightPool(g, 0, 3.8, 2.3, 5.4, 'rgba(255,245,215,0.85)', 0.3);
      addLightPool(g, 0, -2.2, 1.7, 2.4, 'rgba(255,48,40,0.85)', 0.3);
    }

    return g;
  }

  // ================= 2. DETAILED TAIWANESE YELLOW TAXI (小黃) / NIGHT SEDAN =================
  function createCar(isTaxi) {
    const Tex = XZ.Textures;
    const g = new THREE.Group();
    const colors = [0x1c2533, 0x2f3845, 0xd8dfe8, 0x3b1f24, 0x24332d];
    const bodyHex = isTaxi ? 0xf2ba18 : colors[Math.floor(Math.random() * colors.length)];
    const bodyMat = new THREE.MeshStandardMaterial({ color: bodyHex, roughness: 0.22, metalness: 0.45 });
    const glassMat = new THREE.MeshStandardMaterial({ color: 0x0d1724, roughness: 0.08, metalness: 0.78 });
    const bumperMat = new THREE.MeshStandardMaterial({ color: 0x1a1f27, roughness: 0.65 });

    // Lower chassis & bumpers
    const chassis = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.62, 4.45), bodyMat);
    chassis.position.set(0, 0.62, 0);
    g.add(chassis);

    const grille = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.26, 0.08), bumperMat);
    grille.position.set(0, 0.54, 2.24);
    g.add(grille);

    // Tapered cabin greenhouse (sloped front windshield & rear window!)
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.64, 0.56, 2.15), bodyMat);
    cabin.position.set(0, 1.18, -0.15);
    g.add(cabin);

    const frontGlass = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.58, 0.08), glassMat);
    frontGlass.position.set(0, 1.14, 0.98);
    frontGlass.rotation.x = -0.45;
    const rearGlass = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.54, 0.08), glassMat);
    rearGlass.position.set(0, 1.14, -1.28);
    rearGlass.rotation.x = 0.42;
    const sideGlass = new THREE.Mesh(new THREE.BoxGeometry(1.67, 0.44, 1.95), glassMat);
    sideGlass.position.set(0, 1.18, -0.15);
    g.add(frontGlass, rearGlass, sideGlass);

    // Side mirrors
    [-1.0, 1.0].forEach((mx) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.1, 0.12), bodyMat);
      m.position.set(mx, 0.98, 0.85);
      g.add(m);
    });

    // Illuminated TAXI roof dome
    if (isTaxi) {
      const sign = new THREE.Mesh(
        new THREE.BoxGeometry(0.68, 0.24, 0.3),
        new THREE.MeshBasicMaterial({ color: 0xffe46b, fog: false })
      );
      sign.position.set(0, 1.56, 0.05);
      g.add(sign);
    }

    // 4 Realistic rubber tires with alloy rims
    [[-0.92, 1.32], [0.92, 1.32], [-0.92, -1.32], [0.92, -1.32]].forEach(([wx, wz]) => {
      const w = makeWheel(0.28, 0.09, 1.15);
      w.position.set(wx, 0.34, wz);
      g.add(w);
    });

    // License plate
    const plateTex = Tex.getLicensePlateTexture(isTaxi ? 'TDX-628' : plates[plateCounter++ % plates.length], isTaxi);
    const rPlate = new THREE.Mesh(new THREE.PlaneGeometry(0.36, 0.16), new THREE.MeshBasicMaterial({ map: plateTex }));
    rPlate.rotation.y = Math.PI;
    rPlate.position.set(0, 0.52, -2.25);
    g.add(rPlate);

    // Headlights & Taillights
    const hlMat = new THREE.MeshBasicMaterial({ color: 0xfff3d4, fog: false });
    const tlMat = new THREE.MeshBasicMaterial({ color: 0xff2c22, fog: false });
    [-0.65, 0.65].forEach((lx) => {
      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.16, 0.08), hlMat);
      hl.position.set(lx, 0.68, 2.24);
      const tl = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.16, 0.08), tlMat);
      tl.position.set(lx, 0.7, -2.24);
      g.add(hl, tl);
    });

    addLightPool(g, 0, 5.6, 4.4, 7.8, 'rgba(255,245,215,0.85)', 0.34);
    addLightPool(g, 0, -3.6, 3.2, 3.6, 'rgba(255,48,40,0.85)', 0.32);
    return g;
  }

  // ================= 3. DETAILED TAIPEI 299 CITY BUS =================
  function createBus() {
    const Tex = XZ.Textures;
    const g = new THREE.Group();
    const bodyMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.32, metalness: 0.25 });
    const sideMat = new THREE.MeshBasicMaterial({ map: Tex.getBusSideTexture() });
    const frontGlassMat = new THREE.MeshStandardMaterial({ color: 0x162436, roughness: 0.12, metalness: 0.7 });

    const hull = new THREE.Mesh(
      new THREE.BoxGeometry(2.55, 2.85, 9.8),
      [sideMat, sideMat, bodyMat, bodyMat, bodyMat, bodyMat]
    );
    hull.position.y = 1.82;
    g.add(hull);

    // Front panoramic windshield
    const fWin = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 1.45), frontGlassMat);
    fWin.position.set(0, 1.98, 4.92);
    g.add(fWin);

    // Rooftop AC pod
    const acPod = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.36, 4.2), bodyMat);
    acPod.position.set(0, 3.4, -0.4);
    g.add(acPod);

    // Front orange LED route board
    const led = new THREE.Mesh(
      new THREE.PlaneGeometry(2.0, 0.46),
      new THREE.MeshBasicMaterial({ map: Tex.getBusLedTexture(), fog: false })
    );
    led.position.set(0, 2.98, 4.92);
    g.add(led);

    // 4 Heavy bus wheels
    [[-1.24, 3.0], [1.24, 3.0], [-1.24, -2.9], [1.24, -2.9]].forEach(([wx, wz]) => {
      const w = makeWheel(0.42, 0.14, 1.25);
      w.position.set(wx, 0.52, wz);
      g.add(w);
    });

    const hlMat = new THREE.MeshBasicMaterial({ color: 0xfff4d6, fog: false });
    const tlMat = new THREE.MeshBasicMaterial({ color: 0xff2822, fog: false });
    [-0.88, 0.88].forEach((lx) => {
      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.22, 0.1), hlMat);
      hl.position.set(lx, 0.82, 4.92);
      const tl = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.42, 0.1), tlMat);
      tl.position.set(lx, 1.12, -4.92);
      g.add(hl, tl);
    });

    addLightPool(g, 0, 8.8, 5.4, 9.8, 'rgba(255,245,215,0.85)', 0.38);
    addLightPool(g, 0, -6.4, 4.2, 4.4, 'rgba(255,48,40,0.85)', 0.34);
    return g;
  }

  return {
    createScooter,
    createCar,
    createBus,
  };
})();
