// Lone Walker Player Controller — Smooth Organic Stylized Human Avatar & Continuous 360° Steering Camera
window.XZ = window.XZ || {};

XZ.createPlayer = function (scene, camera, world) {
  const spawn = XZ.CONFIG.spawn;
  const Tex = XZ.Textures;

  const state = {
    x: spawn.x,
    y: world.getGroundHeight(spawn.x, spawn.z),
    z: spawn.z,
    facingYaw: spawn.yaw,
    camYaw: spawn.yaw,
    camPitch: 0.12,
    camDistance: 5.2,
    cameraMode: 0,
    umbrellaOpen: false, // Starts closed on a clear starry night!
    inShelter: false,
    shelterLabel: null,
    isMoving: false,
    isRunning: false,
    runMode: false,       // Toggleable with Space or toolbar button (avoids macOS Shift IME issues!)
    trackJogging: false,  // Auto-pace jogging on 新莊田徑場 alongside NPC runners!
    trackAngle: Math.PI,
    trackLaps: 0,
    trackProgress: 0,
    warmth: 80,
    dryness: 94,
    money: 350,
    holdingItem: null,
    discovered: new Set(),
    nearestInteractable: null,
    walkCycle: 0,
    lastStepHalf: 0,
  };

  // ================= 1. SCULPT SMOOTH ORGANIC HUMAN AVATAR (NO ROBOT CUBES) =================
  // Character faces -Z locally
  const avatar = new THREE.Group();

  const skinMat = new THREE.MeshStandardMaterial({ color: 0xe6be9e, roughness: 0.68 });
  const headMat = new THREE.MeshStandardMaterial({
    map: Tex.createOrganicHeadTexture('#efd0b6', '#1b1d24'),
    roughness: 0.62,
  });
  const hairMat = new THREE.MeshStandardMaterial({ color: 0x1a1c24, roughness: 0.78 });
  const parkaMat = new THREE.MeshStandardMaterial({
    map: Tex.createParkaWrapTexture('#24364e', '#8f2c34'),
    roughness: 0.76,
    metalness: 0.06,
  });
  const sleeveMat = new THREE.MeshStandardMaterial({ color: 0x22334a, roughness: 0.78 });
  const cuffMat = new THREE.MeshStandardMaterial({ color: 0x161b24, roughness: 0.88 });
  const scarfMat = new THREE.MeshStandardMaterial({ map: Tex.createScarfTexture(), roughness: 0.9 });
  const jeansMat = new THREE.MeshStandardMaterial({ map: Tex.createJeansTexture('#202d42'), roughness: 0.85 });
  const packMat = new THREE.MeshStandardMaterial({ map: Tex.createBackpackTexture(), roughness: 0.82 });
  const packDarkMat = new THREE.MeshStandardMaterial({ color: 0x1d212b, roughness: 0.85 });
  const shoeUpperMat = new THREE.MeshStandardMaterial({ color: 0x252b36, roughness: 0.55 });
  const shoeSoleMat = new THREE.MeshStandardMaterial({ color: 0xe5e8ed, roughness: 0.7 });

  // Smooth rounded pelvis/hips
  const pelvis = new THREE.Mesh(new THREE.SphereGeometry(0.175, 14, 12), jeansMat);
  pelvis.scale.set(1.12, 0.72, 0.82);
  pelvis.position.y = 0.86;
  avatar.add(pelvis);

  // Upper Body Group
  const upperBody = new THREE.Group();
  upperBody.position.y = 0.91;
  avatar.add(upperBody);

  // Contoured oval winter parka torso (CylinderGeometry u=0.5 faces -Z front!)
  const torsoMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.175, 0.195, 0.54, 18), parkaMat);
  torsoMesh.scale.set(1.18, 1.0, 0.74);
  torsoMesh.position.y = 0.27;
  upperBody.add(torsoMesh);

  // Smooth rounded upper chest / shoulder yoke
  const shoulderYoke = new THREE.Mesh(new THREE.CapsuleGeometry(0.125, 0.22, 8, 14), sleeveMat);
  shoulderYoke.rotation.z = Math.PI / 2;
  shoulderYoke.scale.set(1.0, 1.0, 0.96);
  shoulderYoke.position.y = 0.47;
  upperBody.add(shoulderYoke);

  // Softly flared parka lower coat skirt
  const coatHem = new THREE.Mesh(new THREE.CylinderGeometry(0.195, 0.225, 0.16, 18), parkaMat);
  coatHem.scale.set(1.18, 1.0, 0.78);
  coatHem.position.y = -0.04;
  upperBody.add(coatHem);

  // Soft curved parka hood resting behind collar (+Z)
  const hood = new THREE.Mesh(new THREE.SphereGeometry(0.135, 14, 10), sleeveMat);
  hood.scale.set(1.15, 0.65, 0.92);
  hood.position.set(0, 0.5, 0.14);
  hood.rotation.x = 0.3;
  upperBody.add(hood);

  // Cozy knitted plaid scarf wrapped smoothly around neck + hanging tails
  const scarfRing = new THREE.Mesh(new THREE.TorusGeometry(0.115, 0.048, 10, 18), scarfMat);
  scarfRing.rotation.x = Math.PI / 2;
  scarfRing.position.set(0, 0.565, 0.0);
  upperBody.add(scarfRing);

  const scarfTail1 = new THREE.Mesh(new THREE.CapsuleGeometry(0.036, 0.19, 6, 10), scarfMat);
  scarfTail1.scale.set(1.15, 1.0, 0.45);
  scarfTail1.position.set(-0.055, 0.41, -0.145);
  scarfTail1.rotation.z = 0.1;
  const scarfTail2 = new THREE.Mesh(new THREE.CapsuleGeometry(0.034, 0.14, 6, 10), scarfMat);
  scarfTail2.scale.set(1.1, 1.0, 0.45);
  scarfTail2.position.set(0.045, 0.44, -0.15);
  scarfTail2.rotation.z = -0.12;
  upperBody.add(scarfTail1, scarfTail2);

  // Soft rounded commuter backpack on back (+Z)
  const packBody = new THREE.Mesh(new THREE.CapsuleGeometry(0.145, 0.2, 8, 14), packMat);
  packBody.scale.set(1.08, 1.0, 0.58);
  packBody.position.set(0, 0.27, 0.185);
  upperBody.add(packBody);
  [-0.13, 0.13].forEach((sx) => {
    const strap = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.02, 6, 14, Math.PI * 1.15), packDarkMat);
    strap.rotation.y = Math.PI / 2;
    strap.position.set(sx, 0.31, 0.03);
    upperBody.add(strap);
  });

  // ---- Organic Sculpted Neck & Human Head ----
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.59, 0);
  upperBody.add(headGroup);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.062, 0.1, 12), skinMat);
  neck.position.y = 0.03;
  headGroup.add(neck);

  // Smooth ovoid head (SphereGeometry rotated +PI/2 so u=0.5 face points directly -Z!)
  const headMesh = new THREE.Mesh(new THREE.SphereGeometry(0.122, 22, 18), headMat);
  headMesh.scale.set(0.95, 1.12, 1.04);
  headMesh.rotation.y = Math.PI / 2;
  headMesh.position.y = 0.175;
  headGroup.add(headMesh);

  // Subtle sculpted hair volume shell on crown & back for silhouette richness
  const hairCrown = new THREE.Mesh(
    new THREE.SphereGeometry(0.129, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.56),
    hairMat
  );
  hairCrown.scale.set(0.98, 1.08, 1.08);
  hairCrown.position.set(0, 0.185, 0.01);
  headGroup.add(hairCrown);

  // Sculpted ears
  [-0.116, 0.116].forEach((ex) => {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.025, 8, 8), skinMat);
    ear.scale.set(0.55, 1.15, 0.85);
    ear.position.set(ex, 0.165, 0.0);
    headGroup.add(ear);
  });

  // ---- Smooth Articulated Organic Arms (CapsuleGeometry + Rounded Hands) ----
  function makeOrganicArm(sideSign) {
    const shoulder = new THREE.Group();
    shoulder.position.set(sideSign * 0.225, 0.47, 0);

    const upperArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.058, 0.18, 8, 12), sleeveMat);
    upperArm.position.y = -0.12;
    shoulder.add(upperArm);

    const elbow = new THREE.Group();
    elbow.position.y = -0.245;
    shoulder.add(elbow);

    const forearm = new THREE.Mesh(new THREE.CapsuleGeometry(0.05, 0.17, 8, 12), sleeveMat);
    forearm.position.y = -0.11;
    elbow.add(forearm);

    const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.046, 0.04, 10), cuffMat);
    cuff.position.y = -0.22;
    elbow.add(cuff);

    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.044, 10, 10), skinMat);
    hand.scale.set(0.85, 1.18, 0.72);
    hand.position.set(0, -0.275, -0.01);
    elbow.add(hand);

    return { shoulder, elbow, hand };
  }

  const leftArm = makeOrganicArm(-1);
  const rightArm = makeOrganicArm(1);
  upperBody.add(leftArm.shoulder, rightArm.shoulder);

  // Warm drink cup in left hand when holding a hot beverage
  const warmCupGroup = new THREE.Group();
  warmCupGroup.position.set(0, -0.31, -0.05);
  warmCupGroup.rotation.x = -1.3;
  const cupBody = new THREE.Mesh(
    new THREE.CylinderGeometry(0.042, 0.032, 0.12, 12),
    new THREE.MeshStandardMaterial({ color: 0xe6d5c0, roughness: 0.5 })
  );
  const cupSleeve = new THREE.Mesh(
    new THREE.CylinderGeometry(0.041, 0.038, 0.05, 12),
    new THREE.MeshStandardMaterial({ color: 0x8f4e27, roughness: 0.8 })
  );
  const cupLid = new THREE.Mesh(
    new THREE.CylinderGeometry(0.045, 0.045, 0.02, 12),
    new THREE.MeshStandardMaterial({ color: 0x1b1e24, roughness: 0.4 })
  );
  cupLid.position.y = 0.065;
  warmCupGroup.add(cupBody, cupSleeve, cupLid);
  warmCupGroup.visible = false;
  leftArm.elbow.add(warmCupGroup);

  // ---- Translucent Convenience-Store Plastic Umbrella (Clean Pivoted Ribs) ----
  const umbrellaGroup = new THREE.Group();
  umbrellaGroup.position.set(0, -0.28, -0.02);

  const shaft = new THREE.Mesh(
    new THREE.CylinderGeometry(0.011, 0.011, 1.06, 8),
    new THREE.MeshStandardMaterial({ color: 0xdce4ee, metalness: 0.75, roughness: 0.25 })
  );
  shaft.position.y = 0.46;

  const handle = new THREE.Mesh(
    new THREE.TorusGeometry(0.052, 0.014, 8, 12, Math.PI),
    new THREE.MeshStandardMaterial({ color: 0xf4f7fb, roughness: 0.35 })
  );
  handle.rotation.z = Math.PI;
  handle.position.set(0.048, -0.05, 0);

  const canopyGroup = new THREE.Group();
  canopyGroup.position.y = 0.94;
  const canopyMat = new THREE.MeshStandardMaterial({
    color: 0xd8f0ff,
    transparent: true,
    opacity: 0.34,
    roughness: 0.1,
    metalness: 0.18,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const canopy = new THREE.Mesh(new THREE.ConeGeometry(0.84, 0.27, 16, 1, true), canopyMat);
  canopyGroup.add(canopy);
  const ribMat = new THREE.MeshBasicMaterial({ color: 0xa6c8eb, transparent: true, opacity: 0.56 });
  const ribLen = Math.hypot(0.82, 0.26);
  const ribTilt = Math.atan2(0.26, 0.82);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const ribPivot = new THREE.Group();
    ribPivot.rotation.y = a;
    const rib = new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.01, ribLen), ribMat);
    rib.position.set(0, 0, ribLen * 0.5);
    rib.rotation.x = ribTilt;
    ribPivot.add(rib);
    canopyGroup.add(ribPivot);
  }
  umbrellaGroup.add(shaft, handle, canopyGroup);
  rightArm.elbow.add(umbrellaGroup);

  // ---- Smooth Articulated Organic Legs (CapsuleGeometry + Sculpted Sneakers) ----
  function makeOrganicLeg(sideSign) {
    const hip = new THREE.Group();
    hip.position.set(sideSign * 0.105, 0.82, 0);

    const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.072, 0.26, 8, 12), jeansMat);
    thigh.position.y = -0.19;
    hip.add(thigh);

    const knee = new THREE.Group();
    knee.position.y = -0.39;
    hip.add(knee);

    const shin = new THREE.Mesh(new THREE.CapsuleGeometry(0.06, 0.25, 8, 12), jeansMat);
    shin.position.y = -0.175;
    knee.add(shin);

    // Sculpted sneaker (rounded capsule upper + flat white sole)
    const shoeUpper = new THREE.Mesh(new THREE.CapsuleGeometry(0.056, 0.13, 8, 10), shoeUpperMat);
    shoeUpper.rotation.x = Math.PI / 2;
    shoeUpper.scale.set(1.05, 1.0, 0.78);
    shoeUpper.position.set(0, -0.375, -0.048);

    const shoeSole = new THREE.Mesh(new THREE.CapsuleGeometry(0.058, 0.14, 6, 10), shoeSoleMat);
    shoeSole.rotation.x = Math.PI / 2;
    shoeSole.scale.set(1.1, 1.0, 0.32);
    shoeSole.position.set(0, -0.412, -0.048);
    knee.add(shoeUpper, shoeSole);

    return { hip, knee };
  }

  const leftLeg = makeOrganicLeg(-1);
  const rightLeg = makeOrganicLeg(1);
  avatar.add(leftLeg.hip, rightLeg.hip);

  // Subtle rim light so character contours read cleanly in the rainy night
  const playerLight = new THREE.PointLight(0xaad0ff, 0.9, 11, 1.6);
  playerLight.position.set(0, 2.2, -0.6);
  avatar.add(playerLight);

  avatar.position.set(state.x, state.y, state.z);
  avatar.rotation.y = state.facingYaw;
  scene.add(avatar);

  // ================= 2. INPUT HANDLING =================
  const keys = {};
  let isDragging = false;
  let lastMouseX = 0;
  let lastMouseY = 0;
  let snapYawTarget = null;
  let snapPitchTarget = null;

  window.addEventListener('keydown', (e) => {
    if (document.activeElement && (document.activeElement.tagName === 'INPUT' || document.activeElement.tagName === 'TEXTAREA')) return;
    keys[e.code] = true;
  });
  window.addEventListener('keyup', (e) => { keys[e.code] = false; });

  function bindMouse(domElement) {
    domElement.addEventListener('mousedown', (e) => {
      if (e.button === 0 || e.button === 2) {
        isDragging = true;
        lastMouseX = e.clientX;
        lastMouseY = e.clientY;
        if (e.button === 0 && !document.pointerLockElement && !XZ.uiModalOpen) {
          if (domElement.requestPointerLock) {
            try { domElement.requestPointerLock(); } catch (_) {}
          }
        }
      }
    });

    window.addEventListener('mouseup', () => { isDragging = false; });

    window.addEventListener('mousemove', (e) => {
      if (XZ.uiModalOpen) return;
      if (document.pointerLockElement === domElement) {
        snapYawTarget = null;
        snapPitchTarget = null;
        state.camYaw -= e.movementX * 0.0024;
        state.camPitch = Math.max(-1.15, Math.min(1.05, state.camPitch + e.movementY * 0.0024));
      } else if (isDragging) {
        snapYawTarget = null;
        snapPitchTarget = null;
        const dx = e.clientX - lastMouseX;
        const dy = e.clientY - lastMouseY;
        lastMouseX = e.clientX;
        lastMouseY = e.clientY;
        state.camYaw -= dx * 0.0045;
        state.camPitch = Math.max(-1.15, Math.min(1.05, state.camPitch + dy * 0.0042));
      }
    });

    domElement.addEventListener('wheel', (e) => {
      if (XZ.uiModalOpen) return;
      state.camDistance = Math.max(2.4, Math.min(11.0, state.camDistance + e.deltaY * 0.0045));
    }, { passive: true });

    domElement.addEventListener('contextmenu', (e) => e.preventDefault());

    document.addEventListener('pointerlockchange', () => {
      const locked = document.pointerLockElement === domElement;
      const hint = document.getElementById('pointer-hint');
      if (hint) {
        hint.textContent = locked
          ? 'ESC 釋放滑鼠 · 上下移動滑鼠或 Z / X 仰望星空與低頭看地 · C 回正'
          : '拖曳滑鼠上下左右看 · ← → / Q E 轉向 · Z / X 仰望與俯視 · C 回正';
      }
    });
  }

  function toggleUmbrella() {
    state.umbrellaOpen = !state.umbrellaOpen;
    return state.umbrellaOpen;
  }

  function toggleRunMode() {
    state.runMode = !state.runMode;
    if (state.runMode && state.umbrellaOpen) {
      // Fold umbrella automatically when switching into athletic run mode? Keep user's choice, just run!
    }
    return state.runMode;
  }

  function toggleTrackJog() {
    state.trackJogging = !state.trackJogging;
    if (state.trackJogging) {
      // Compute nearest starting angle on Lane 2 of 新莊田徑場 (center 62, -46)
      state.trackAngle = Math.atan2(state.z - (-46), state.x - 62);
      state.trackProgress = 0;
      state.runMode = true;
      if (state.umbrellaOpen) state.umbrellaOpen = false;
    }
    return state.trackJogging;
  }

  function cycleCameraMode() {
    state.cameraMode = (state.cameraMode + 1) % 3;
    return state.cameraMode;
  }

  function alignToStreet() {
    const step = Math.PI / 2;
    snapYawTarget = Math.round(state.camYaw / step) * step;
    snapPitchTarget = 0.12;
    return snapYawTarget;
  }

  function lerpAngle(a, b, t) {
    let diff = ((b - a + Math.PI) % (Math.PI * 2)) - Math.PI;
    if (diff < -Math.PI) diff += Math.PI * 2;
    return a + diff * t;
  }

  // ================= 3. FRAME UPDATE =================
  const camTarget = new THREE.Vector3();
  const desiredCamPos = new THREE.Vector3();
  let umbrellaScale = 1;

  function update(dt, elapsedTime, weatherState, callbacks) {
    const ws = weatherState || { rain: 0, snow: 0, wind: 0.15, windGust: 0.15, temp: 19 };
    let moveF = 0;
    let moveR = 0;
    let turnInput = 0;
    let pitchInput = 0;
    if (!XZ.uiModalOpen) {
      if (keys['ArrowLeft'] || keys['KeyQ']) turnInput += 1;
      if (keys['ArrowRight'] || keys['KeyE']) turnInput -= 1;
      if (keys['KeyZ'] || keys['PageUp']) pitchInput -= 1;   // Look UP at stars, moon & clouds!
      if (keys['KeyX'] || keys['PageDown']) pitchInput += 1; // Look DOWN at puddles & snow!
      if (keys['KeyW'] || keys['ArrowUp']) moveF += 1;
      if (keys['KeyS'] || keys['ArrowDown']) moveF -= 1;
      if (keys['KeyD']) moveR += 1;
      if (keys['KeyA']) moveR -= 1;
    }

    if (turnInput !== 0) {
      snapYawTarget = null;
      const turnRate = keys['ShiftLeft'] || keys['ShiftRight'] ? 2.4 : 1.75;
      state.camYaw += turnInput * turnRate * dt;
    } else if (snapYawTarget !== null) {
      state.camYaw = lerpAngle(state.camYaw, snapYawTarget, Math.min(1, dt * 10));
      if (Math.abs(((snapYawTarget - state.camYaw + Math.PI) % (Math.PI * 2)) - Math.PI) < 0.008) {
        state.camYaw = snapYawTarget;
        snapYawTarget = null;
      }
    }

    if (pitchInput !== 0) {
      snapPitchTarget = null;
      state.camPitch = Math.max(-1.15, Math.min(1.05, state.camPitch + pitchInput * 1.25 * dt));
    } else if (snapPitchTarget !== null) {
      state.camPitch += (snapPitchTarget - state.camPitch) * Math.min(1, dt * 10);
      if (Math.abs(snapPitchTarget - state.camPitch) < 0.008) {
        state.camPitch = snapPitchTarget;
        snapPitchTarget = null;
      }
    }

    const inputLen = Math.hypot(moveF, moveR);
    // Manual WASD / Arrow movement smoothly exits auto track-jogging back to free control!
    if (inputLen > 0.01 && state.trackJogging) {
      state.trackJogging = false;
    }

    const shiftHeld = Boolean(keys['ShiftLeft'] || keys['ShiftRight']);

    if (state.trackJogging) {
      // Smoothly jog counter-clockwise around Lane 2 of 新莊田徑場 (center 62, -46) with the 8 NPC runners!
      const tcx = 62, tcz = -46, rx = 18.2, rz = 21.4;
      const jogSpeed = 4.2;
      const dAng = (jogSpeed / ((rx + rz) * 0.5)) * dt;
      state.trackAngle -= dAng;
      state.trackProgress += dAng;
      if (state.trackProgress >= Math.PI * 2) {
        state.trackProgress -= Math.PI * 2;
        state.trackLaps += 1;
        if (callbacks && callbacks.onTrackLap) callbacks.onTrackLap(state.trackLaps);
      }
      const targetX = tcx + Math.cos(state.trackAngle) * rx;
      const targetZ = tcz + Math.sin(state.trackAngle) * rz;
      const dx = targetX - state.x;
      const dz = targetZ - state.z;
      const dist = Math.hypot(dx, dz);
      const step = Math.min(dist, 5.8 * dt);
      if (dist > 0.01) {
        state.x += (dx / dist) * step;
        state.z += (dz / dist) * step;
      }
      // Tangent heading counter-clockwise around oval
      const tanX = Math.sin(state.trackAngle) * rx;
      const tanZ = -Math.cos(state.trackAngle) * rz;
      const desiredFacing = Math.atan2(-tanX, -tanZ);
      state.facingYaw = lerpAngle(state.facingYaw, desiredFacing, Math.min(1, dt * 8));
      // Gently follow behind runner if user isn't actively turning camera
      if (turnInput === 0 && !isDragging && !document.pointerLockElement) {
        state.camYaw = lerpAngle(state.camYaw, desiredFacing, Math.min(1, dt * 2.4));
      }
      state.isMoving = true;
      state.isRunning = true;
    } else {
      state.isMoving = inputLen > 0.01;
      state.isRunning = state.isMoving && (state.runMode || shiftHeld);
    }

    if (state.isMoving) {
      if (!state.trackJogging) {
        moveF /= inputLen;
        moveR /= inputLen;

        const fwdX = -Math.sin(state.camYaw);
        const fwdZ = -Math.cos(state.camYaw);
        const rightX = Math.cos(state.camYaw);
        const rightZ = -Math.sin(state.camYaw);

        const dirX = fwdX * moveF + rightX * moveR;
        const dirZ = fwdZ * moveF + rightZ * moveR;

        const speed = state.isRunning ? 7.2 : 3.5;
        const nextX = state.x + dirX * speed * dt;
        const nextZ = state.z + dirZ * speed * dt;

        const npcBlocked = (tx, tz) => Boolean(callbacks && callbacks.isBlockedByNpc && callbacks.isBlockedByNpc(tx, tz, 0.86));
        if (!world.isBlocked(nextX, state.z, 0.45) && !npcBlocked(nextX, state.z)) state.x = nextX;
        if (!world.isBlocked(state.x, nextZ, 0.45) && !npcBlocked(state.x, nextZ)) state.z = nextZ;

        const targetFacing = state.cameraMode === 2 ? state.camYaw : Math.atan2(-dirX, -dirZ);
        state.facingYaw = lerpAngle(state.facingYaw, targetFacing, Math.min(1, dt * 10));
      }

      const freq = state.isRunning ? 11.4 : 6.4;
      state.walkCycle += dt * freq;
      const s = Math.sin(state.walkCycle);
      const amp = state.isRunning ? 0.72 : 0.38;

      leftLeg.hip.rotation.x = s * amp;
      rightLeg.hip.rotation.x = -s * amp;
      leftLeg.knee.rotation.x = -Math.max(0, -Math.cos(state.walkCycle)) * (state.isRunning ? 0.92 : 0.42);
      rightLeg.knee.rotation.x = -Math.max(0, Math.cos(state.walkCycle)) * (state.isRunning ? 0.92 : 0.42);

      if (state.holdingItem) {
        leftArm.shoulder.rotation.x += (0.45 - leftArm.shoulder.rotation.x) * Math.min(1, dt * 8);
        leftArm.elbow.rotation.x += (0.85 - leftArm.elbow.rotation.x) * Math.min(1, dt * 8);
      } else if (state.isRunning) {
        // Athletic 90-degree pumping runner arm swing!
        leftArm.shoulder.rotation.x = -s * 0.78;
        leftArm.elbow.rotation.x = 1.25;
      } else {
        leftArm.shoulder.rotation.x = -s * amp * 0.75;
        leftArm.elbow.rotation.x = 0.25 + Math.max(0, -s) * 0.25;
      }

      upperBody.rotation.x += ((state.isRunning ? -0.14 : -0.03) - upperBody.rotation.x) * Math.min(1, dt * 8);

      const curHalf = Math.floor(state.walkCycle / Math.PI);
      if (curHalf !== state.lastStepHalf) {
        state.lastStepHalf = curHalf;
        if (callbacks && callbacks.onFootstep) {
          callbacks.onFootstep(state.inShelter, state.isRunning, ws.rain > 0.08);
        }
      }
    } else {
      leftLeg.hip.rotation.x *= 0.82;
      rightLeg.hip.rotation.x *= 0.82;
      leftLeg.knee.rotation.x *= 0.82;
      rightLeg.knee.rotation.x *= 0.82;
      upperBody.rotation.x *= 0.85;
      if (state.holdingItem) {
        leftArm.shoulder.rotation.x += (0.42 - leftArm.shoulder.rotation.x) * Math.min(1, dt * 8);
        leftArm.elbow.rotation.x += (0.88 - leftArm.elbow.rotation.x) * Math.min(1, dt * 8);
      } else {
        leftArm.shoulder.rotation.x *= 0.84;
        leftArm.elbow.rotation.x += (0.14 - leftArm.elbow.rotation.x) * Math.min(1, dt * 6);
      }
      headGroup.rotation.y = Math.sin(elapsedTime * 0.7) * 0.06;
      if (state.cameraMode === 2 || turnInput !== 0 || snapYawTarget !== null) {
        state.facingYaw = lerpAngle(state.facingYaw, state.camYaw, Math.min(1, dt * 10));
      }
    }

    warmCupGroup.visible = Boolean(state.holdingItem);

    const targetY = world.getGroundHeight(state.x, state.z);
    state.y += (targetY - state.y) * Math.min(1, dt * 14);

    const targetUmScale = state.umbrellaOpen ? 1.0 : 0.14;
    umbrellaScale += (targetUmScale - umbrellaScale) * Math.min(1, dt * 10);
    canopyGroup.scale.set(umbrellaScale, 0.55 + umbrellaScale * 0.45, umbrellaScale);

    const targetRSh = state.umbrellaOpen
      ? 0.55
      : (state.isRunning ? Math.sin(state.walkCycle) * 0.78 : (state.isMoving ? Math.sin(state.walkCycle) * 0.28 : 0.08));
    const targetRElb = state.umbrellaOpen
      ? 0.92
      : (state.isRunning ? 1.25 : 0.15);
    const targetUmbX = state.umbrellaOpen ? -1.55 : 2.95;
    rightArm.shoulder.rotation.x += (targetRSh - rightArm.shoulder.rotation.x) * Math.min(1, dt * 11);
    rightArm.elbow.rotation.x += (targetRElb - rightArm.elbow.rotation.x) * Math.min(1, dt * 11);
    umbrellaGroup.rotation.x += (targetUmbX - umbrellaGroup.rotation.x) * Math.min(1, dt * 10);
    const shelter = world.getShelterAt(state.x, state.z);
    state.inShelter = Boolean(shelter);
    state.shelterLabel = shelter;
    const isInsideShop = Boolean(shelter && shelter.indexOf('店內') !== -1);
    // Hide umbrella cleanly while inside a warm indoor shop or during track jogging!
    umbrellaGroup.visible = !state.trackJogging && !isInsideShop;

    // Gentle typhoon wind pushback when standing exposed in extreme gales (wind > 0.72)!
    if (!state.inShelter && ws.wind > 0.72) {
      const push = (ws.wind - 0.72) * 2.8 * (0.65 + ws.windGust * 0.5) * (state.umbrellaOpen ? 1.35 : 0.8);
      const wx = state.x - push * 0.8 * dt;
      const wz = state.z + push * 0.55 * dt;
      if (!world.isBlocked(wx, state.z, 0.45)) state.x = wx;
      if (!world.isBlocked(state.x, wz, 0.45)) state.z = wz;
    }

    if (state.umbrellaOpen && !state.inShelter) {
      const shiver = 0.01 + ws.wind * 0.095;
      canopyGroup.rotation.z = Math.sin(elapsedTime * (5 + ws.wind * 12)) * shiver + ws.wind * ws.wind * 0.14;
    } else {
      canopyGroup.rotation.z *= 0.85;
    }

    const bob = state.isMoving ? Math.abs(Math.sin(state.walkCycle)) * (state.isRunning ? 0.06 : 0.035) : 0;
    avatar.position.set(state.x, state.y + bob, state.z);
    avatar.rotation.y = state.facingYaw;
    avatar.visible = state.cameraMode !== 2;

    // (shelter computed above for indoor umbrella hiding)
    if (isInsideShop) {
      state.warmth = Math.min(100, state.warmth + dt * 4.5);
      state.dryness = Math.min(100, state.dryness + dt * 3.8);
    }

    if (state.holdingItem) {
      state.holdingItem.timer -= dt;
      state.warmth = Math.min(100, state.warmth + dt * 1.4);
      if (state.holdingItem.timer <= 0) state.holdingItem = null;
    }

    // Exercise warms you up naturally while jogging/running!
    if (state.isRunning) {
      state.warmth = Math.min(100, state.warmth + dt * 1.45);
    }

    // Subtle dynamic camera FOV boost while running for crisp speed sensation!
    const targetFov = state.isRunning ? 63 : 58;
    if (Math.abs(camera.fov - targetFov) > 0.05) {
      camera.fov += (targetFov - camera.fov) * Math.min(1, dt * 5);
      camera.updateProjectionMatrix();
    }

    // Dynamic temperature, rain, snow & wind warmth/dryness simulation
    const coldRate = Math.max(0, (17 - ws.temp) / 16) * (0.45 + ws.wind * 0.75);
    const wetRate = ws.rain * 2.6 + ws.snow * 0.45;

    if (state.inShelter) {
      state.warmth = Math.min(100, Math.max(25, state.warmth + (ws.temp >= 16 ? 0.4 : -coldRate * 0.25) * dt));
      state.dryness = Math.min(100, state.dryness + dt * 1.2);
    } else if (ws.rain <= 0.02 && ws.snow <= 0.02) {
      // Clear nice weather!
      state.warmth = Math.min(100, Math.max(40, state.warmth + (ws.temp >= 17 ? 0.8 : -coldRate * 0.4) * dt));
      state.dryness = Math.min(100, state.dryness + dt * 1.4);
    } else if (state.umbrellaOpen) {
      state.warmth = Math.max(10, state.warmth - dt * (coldRate * (state.isRunning ? 0.55 : 0.85)));
      const windBlowIn = ws.wind > 0.7 ? (ws.wind - 0.7) * 1.6 : 0;
      state.dryness = Math.max(45, state.dryness - dt * (0.15 + wetRate * 0.14 + windBlowIn));
    } else {
      state.warmth = Math.max(5, state.warmth - dt * (coldRate * 1.45 + ws.rain * 0.85));
      state.dryness = Math.max(8, state.dryness - dt * (0.5 + wetRate * 1.15));
    }

    let best = null;
    let bestDist = Infinity;
    for (let i = 0; i < world.interactables.length; i++) {
      const it = world.interactables[i];
      const d = Math.hypot(state.x - it.x, state.z - it.z);
      if (d <= it.radius && d < bestDist) {
        best = it;
        bestDist = d;
      }
    }
    // Also detect nearby talkable pedestrians / park NPCs / stadium fans (prioritized over huge ambient zones!)
    if (callbacks && callbacks.getNearestNpc) {
      const nearNpc = callbacks.getNearestNpc(state.x, state.z, 4.6);
      if (nearNpc) {
        const nd = Math.hypot(state.x - nearNpc.x, state.z - nearNpc.z);
        const bestIsLargeZone = best && best.radius >= 7.0;
        if (!best || (!isInsideShop && (nd < bestDist || bestIsLargeZone))) {
          best = {
            id: 'npc_' + nearNpc.id,
            actionType: 'npc_talk',
            npc: nearNpc,
            x: nearNpc.x,
            z: nearNpc.z,
            radius: 4.6,
            prompt: `與 ${nearNpc.displayName}（${nearNpc.roleLabel}）交談（按 F 或點擊）`,
          };
        }
      }
    }
    state.nearestInteractable = best;

    for (let i = 0; i < XZ.CONFIG.discoveries.length; i++) {
      const disc = XZ.CONFIG.discoveries[i];
      if (!state.discovered.has(disc.id)) {
        const d = Math.hypot(state.x - disc.x, state.z - disc.z);
        if (d <= disc.radius) {
          state.discovered.add(disc.id);
          if (callbacks && callbacks.onDiscover) callbacks.onDiscover(disc);
        }
      }
    }

    // Subtle character head tilt matching vertical look angle (looks up when stargazing!)
    headGroup.rotation.x += (Math.max(-0.45, Math.min(0.45, -state.camPitch * 0.5)) - headGroup.rotation.x) * Math.min(1, dt * 8);

    if (state.cameraMode === 2) {
      const eyeY = state.y + 1.66 + bob * 0.6;
      camera.position.set(state.x, eyeY, state.z);
      const lookX = state.x - Math.sin(state.camYaw) * Math.cos(state.camPitch) * 20;
      const lookY = eyeY - Math.sin(state.camPitch) * 20;
      const lookZ = state.z - Math.cos(state.camYaw) * Math.cos(state.camPitch) * 20;
      camera.lookAt(lookX, lookY, lookZ);
    } else {
      const baseDist = isInsideShop
        ? Math.min(state.camDistance, 2.95)
        : (state.cameraMode === 1 ? Math.min(state.camDistance, 3.0) : state.camDistance);
      const shoulderOffset = state.cameraMode === 1 ? 0.48 : 0.24;
      const focusY = state.y + (state.cameraMode === 1 ? 1.52 : 1.6);

      const fwdX = -Math.sin(state.camYaw);
      const fwdZ = -Math.cos(state.camYaw);
      const rightX = Math.cos(state.camYaw);
      const rightZ = -Math.sin(state.camYaw);

      if (state.camPitch < 0) {
        // Looking UP at stars, moon & clouds: keep camera above ground & tilt lookTarget smoothly skyward!
        const upAngle = -state.camPitch; // 0 .. 1.15 rad
        const dist = baseDist * (1 - upAngle * 0.35);
        let cx = state.x + rightX * shoulderOffset - fwdX * dist * Math.cos(upAngle * 0.5);
        let cz = state.z + rightZ * shoulderOffset - fwdZ * dist * Math.cos(upAngle * 0.5);
        let cy = Math.max(state.y + 0.85, focusY - Math.sin(upAngle) * 0.9);

        if (world.isBlocked(cx, cz, 0.2)) {
          cx = state.x + rightX * shoulderOffset - fwdX * (dist * 0.42);
          cz = state.z + rightZ * shoulderOffset - fwdZ * (dist * 0.42);
        }
        desiredCamPos.set(cx, cy, cz);
        camera.position.lerp(desiredCamPos, Math.min(1, dt * 12));

        const lookDist = 18;
        camTarget.set(
          state.x + rightX * shoulderOffset + fwdX * Math.cos(upAngle) * lookDist,
          focusY + Math.sin(upAngle) * lookDist,
          state.z + rightZ * shoulderOffset + fwdZ * Math.cos(upAngle) * lookDist
        );
        camera.lookAt(camTarget);
      } else {
        // Looking level or DOWN toward ground, puddles & snowdrifts!
        camTarget.set(
          state.x + rightX * shoulderOffset,
          focusY - Math.sin(state.camPitch) * 0.55,
          state.z + rightZ * shoulderOffset
        );

        const horiz = Math.cos(state.camPitch) * baseDist;
        const vert = Math.sin(state.camPitch) * baseDist;

        let cx = camTarget.x + Math.sin(state.camYaw) * horiz;
        let cz = camTarget.z + Math.cos(state.camYaw) * horiz;
        let cy = Math.max(state.y + 0.65, camTarget.y + vert);
        if (isInsideShop) cy = Math.min(cy, 3.45);

        if (world.isBlocked(cx, cz, 0.2)) {
          cx = camTarget.x + Math.sin(state.camYaw) * (horiz * 0.36);
          cz = camTarget.z + Math.cos(state.camYaw) * (horiz * 0.36);
        }

        desiredCamPos.set(cx, cy, cz);
        camera.position.lerp(desiredCamPos, Math.min(1, dt * 12));
        camera.lookAt(camTarget);
      }
    }
  }

  return {
    state,
    bindMouse,
    toggleUmbrella,
    toggleRunMode,
    toggleTrackJog,
    cycleCameraMode,
    alignToStreet,
    update,
  };
};
