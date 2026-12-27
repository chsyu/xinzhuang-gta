// Living Taiwanese Night Traffic: Realistic Scooters, Taxis, 299 Bus & Smooth Organic Human Pedestrians
window.XZ = window.XZ || {};

XZ.createTraffic = function (scene, world) {
  const r = XZ.CONFIG.roads;
  const Tex = XZ.Textures;
  const Veh = XZ.Vehicles;
  const vehicles = [];
  const pedestrians = [];

  // Waypoint Loops (Taiwan Right-Hand Drive)
  const outerLoop = [
    { x: r.eastX + 4.2, z: r.southZ + 4.2 },
    { x: r.eastX + 4.2, z: r.northZ - 4.2 },
    { x: r.westX - 4.2, z: r.northZ - 4.2 },
    { x: r.westX - 4.2, z: r.southZ + 4.2 },
  ];
  const innerLoop = [
    { x: r.westX + 4.2, z: r.southZ - 4.2 },
    { x: r.westX + 4.2, z: r.northZ + 4.2 },
    { x: r.eastX - 4.2, z: r.northZ + 4.2 },
    { x: r.eastX - 4.2, z: r.southZ - 4.2 },
  ];

  function spawnVehicle(type, loop, segIdx, tOnSeg) {
    let mesh, speed, halfLen;
    if (type === 'bus') {
      mesh = Veh.createBus();
      speed = 8.4;
      halfLen = 5.4;
    } else if (type === 'scooter') {
      mesh = Veh.createScooter({ withRider: true });
      speed = 11.5 + Math.random() * 2.5;
      halfLen = 1.4;
    } else {
      mesh = Veh.createCar(type === 'taxi');
      speed = 10.0 + Math.random() * 2.2;
      halfLen = 2.6;
    }

    const p0 = loop[segIdx];
    const p1 = loop[(segIdx + 1) % loop.length];
    mesh.position.set(
      p0.x + (p1.x - p0.x) * tOnSeg,
      0.02,
      p0.z + (p1.z - p0.z) * tOnSeg
    );
    scene.add(mesh);
    vehicles.push({ type, mesh, loop, segIdx, maxSpeed: speed, curSpeed: speed, halfLen });
  }

  spawnVehicle('bus', outerLoop, 1, 0.15);
  spawnVehicle('bus', innerLoop, 1, 0.62);
  spawnVehicle('taxi', outerLoop, 0, 0.45);
  spawnVehicle('taxi', outerLoop, 1, 0.55);
  spawnVehicle('taxi', innerLoop, 1, 0.18);
  spawnVehicle('taxi', innerLoop, 3, 0.65);
  spawnVehicle('car', outerLoop, 2, 0.35);
  spawnVehicle('car', innerLoop, 2, 0.42);
  spawnVehicle('scooter', outerLoop, 0, 0.72);
  spawnVehicle('scooter', outerLoop, 1, 0.32);
  spawnVehicle('scooter', innerLoop, 0, 0.15);
  spawnVehicle('scooter', innerLoop, 2, 0.75);
  spawnVehicle('scooter', innerLoop, 3, 0.25);

  // ---- Smooth Organic Human Umbrella Pedestrians (Zero Robot Blocks!) ----
  function spawnUmbrellaWalker(x, z, axis, minV, maxV, dir, coatHex, umbColor) {
    const g = new THREE.Group();
    const headMat = new THREE.MeshStandardMaterial({
      map: Tex.createOrganicHeadTexture('#efd0b6', '#1c1d22'),
      roughness: 0.65,
    });
    const parkaMat = new THREE.MeshStandardMaterial({
      map: Tex.createParkaWrapTexture(coatHex, '#a64d42'),
      roughness: 0.78,
    });
    const sleeveMat = new THREE.MeshStandardMaterial({ color: coatHex, roughness: 0.8 });
    const jeansMat = new THREE.MeshStandardMaterial({ map: Tex.createJeansTexture('#1f293a'), roughness: 0.85 });
    const shoeMat = new THREE.MeshStandardMaterial({ color: 0x20252e, roughness: 0.65 });

    // Local forward = +Z for NPCs (rotate head/torso so front faces +Z!)
    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.165, 0.195, 0.56, 14), parkaMat);
    torso.scale.set(1.15, 1.0, 0.74);
    torso.rotation.y = Math.PI;
    torso.position.y = 1.15;

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.115, 16, 12), headMat);
    head.scale.set(0.95, 1.1, 1.02);
    head.rotation.y = -Math.PI / 2;
    head.position.y = 1.6;

    const legL = new THREE.Group();
    legL.position.set(-0.1, 0.86, 0);
    const lMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.062, 0.56, 6, 10), jeansMat);
    lMesh.position.y = -0.36;
    const lShoe = new THREE.Mesh(new THREE.CapsuleGeometry(0.052, 0.12, 6, 8), shoeMat);
    lShoe.rotation.x = Math.PI / 2;
    lShoe.position.set(0, -0.72, 0.04);
    legL.add(lMesh, lShoe);

    const legR = legL.clone();
    legR.position.x = 0.1;

    const armL = new THREE.Mesh(new THREE.CapsuleGeometry(0.048, 0.36, 6, 8), sleeveMat);
    armL.position.set(-0.22, 1.14, 0);
    const armR = new THREE.Mesh(new THREE.CapsuleGeometry(0.048, 0.34, 6, 8), sleeveMat);
    armR.position.set(0.22, 1.24, 0.14);
    armR.rotation.x = -0.82;

    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.92, 6), new THREE.MeshStandardMaterial({ color: 0xd8e0eb }));
    shaft.position.set(0.21, 1.74, 0.22);
    const canopy = new THREE.Mesh(
      new THREE.ConeGeometry(0.76, 0.26, 12, 1, true),
      new THREE.MeshStandardMaterial({ color: umbColor, transparent: true, opacity: 0.7, side: THREE.DoubleSide, roughness: 0.2 })
    );
    canopy.position.set(0.21, 2.12, 0.22);

    g.add(torso, head, legL, legR, armL, armR, shaft, canopy);
    g.position.set(x, 0.18, z);
    scene.add(g);

    pedestrians.push({
      mesh: g, legL, legR, axis, minV, maxV, dir,
      speed: 1.45 + Math.random() * 0.45,
      phase: Math.random() * Math.PI * 2,
    });
  }

  spawnUmbrellaWalker(106.2, -30, 'z', -76, 74, 1, '#2d3a4b', 0xd6efff);
  spawnUmbrellaWalker(-106.2, 35, 'z', -74, 74, -1, '#4b2a33', 0xffe08a);
  spawnUmbrellaWalker(18, -86.2, 'x', -88, 88, -1, '#2a4239', 0xff9bb0);
  spawnUmbrellaWalker(-24, 86.2, 'x', -88, 88, 1, '#3b334f', 0x9ce8c9);
  spawnUmbrellaWalker(130.5, -10, 'z', -72, 72, 1, '#263447', 0xd8e8ff);
  spawnUmbrellaWalker(-10, -110.5, 'x', -82, 82, 1, '#42362a', 0xfff0b3);

  function update(dt, elapsedTime, signalState, player) {
    let nearestDistSq = 99999;

    for (let i = 0; i < vehicles.length; i++) {
      const v = vehicles[i];
      const target = v.loop[(v.segIdx + 1) % v.loop.length];
      const dx = target.x - v.mesh.position.x;
      const dz = target.z - v.mesh.position.z;
      const distToCorner = Math.hypot(dx, dz);

      if (distToCorner < 1.2) {
        v.segIdx = (v.segIdx + 1) % v.loop.length;
        continue;
      }

      const dirX = dx / distToCorner;
      const dirZ = dz / distToCorner;
      const movingNS = Math.abs(dirZ) > Math.abs(dirX);
      v.mesh.rotation.y = Math.atan2(dirX, dirZ);

      let shouldStop = false;
      const myLight = movingNS ? signalState.ns : signalState.ew;
      if (myLight !== 'green' && distToCorner > 11.5 && distToCorner < 22.5) {
        shouldStop = true;
      }

      const pdx = player.x - v.mesh.position.x;
      const pdz = player.z - v.mesh.position.z;
      const forwardDot = pdx * dirX + pdz * dirZ;
      const lateralDist = Math.abs(pdx * -dirZ + pdz * dirX);
      if (forwardDot > 0 && forwardDot < v.halfLen + 7.5 && lateralDist < 3.0) {
        shouldStop = true;
      }

      for (let j = 0; j < vehicles.length; j++) {
        if (i === j) continue;
        const other = vehicles[j];
        if (other.loop !== v.loop) continue;
        const odx = other.mesh.position.x - v.mesh.position.x;
        const odz = other.mesh.position.z - v.mesh.position.z;
        const fDot = odx * dirX + odz * dirZ;
        const lDist = Math.abs(odx * -dirZ + odz * dirX);
        if (fDot > 0 && fDot < v.halfLen + other.halfLen + 5.5 && lDist < 2.2) {
          shouldStop = true;
          break;
        }
      }

      const targetSpeed = shouldStop ? 0 : v.maxSpeed;
      v.curSpeed += (targetSpeed - v.curSpeed) * Math.min(1, dt * (shouldStop ? 4.5 : 2.2));
      v.mesh.position.x += dirX * v.curSpeed * dt;
      v.mesh.position.z += dirZ * v.curSpeed * dt;

      if (v.curSpeed > 2) {
        const d2 = pdx * pdx + pdz * pdz;
        if (d2 < nearestDistSq) nearestDistSq = d2;
      }
    }

    for (let i = 0; i < pedestrians.length; i++) {
      const p = pedestrians[i];
      if (p.axis === 'z') {
        p.mesh.position.z += p.dir * p.speed * dt;
        if (p.mesh.position.z > p.maxV) p.dir = -1;
        if (p.mesh.position.z < p.minV) p.dir = 1;
        p.mesh.rotation.y = p.dir > 0 ? 0 : Math.PI;
      } else {
        p.mesh.position.x += p.dir * p.speed * dt;
        if (p.mesh.position.x > p.maxV) p.dir = -1;
        if (p.mesh.position.x < p.minV) p.dir = 1;
        p.mesh.rotation.y = p.dir > 0 ? Math.PI / 2 : -Math.PI / 2;
      }
      const stride = Math.sin(elapsedTime * 5.2 + p.phase);
      p.legL.rotation.x = stride * 0.36;
      p.legR.rotation.x = -stride * 0.36;
      p.mesh.position.y = 0.18 + Math.abs(stride) * 0.04;
    }

    return Math.sqrt(nearestDistSq);
  }

  return { vehicles, pedestrians, update };
};
