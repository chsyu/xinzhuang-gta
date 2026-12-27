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

  // Pedestrians are now managed by js/npcs.js (38 living street, park, track & court NPCs)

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
