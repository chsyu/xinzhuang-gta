// Procedural PBR & High-Detail CanvasTextures — Realistic Wet Taipei Streets, Courts, Grass, Vehicles & Organic Human Skins
window.XZ = window.XZ || {};

XZ.Textures = (function () {
  const cache = {};

  function makeCanvas(w, h) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return c;
  }

  function toTexture(canvas, repeatX, repeatY, isLinear) {
    const tex = new THREE.CanvasTexture(canvas);
    tex.encoding = isLinear ? THREE.LinearEncoding : THREE.sRGBEncoding;
    tex.needsUpdate = true;
    if (repeatX || repeatY) {
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(repeatX || 1, repeatY || 1);
    }
    tex.anisotropy = 4;
    return tex;
  }

  function getGlowTexture(colorHex) {
    const key = 'glow_' + colorHex;
    if (cache[key]) return cache[key];
    const c = makeCanvas(128, 128);
    const ctx = c.getContext('2d');
    const g = ctx.createRadialGradient(64, 64, 2, 64, 64, 64);
    g.addColorStop(0, colorHex || 'rgba(255,255,255,1)');
    g.addColorStop(0.38, colorHex || 'rgba(255,255,255,0.52)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
    const tex = new THREE.CanvasTexture(c);
    tex.encoding = THREE.sRGBEncoding;
    cache[key] = tex;
    return tex;
  }

  // Detailed Glowing Night Moon Texture (with subtle lunar maria craters & crisp edge)
  function getMoonTexture() {
    if (cache.moonTex) return cache.moonTex;
    const c = makeCanvas(256, 256);
    const ctx = c.getContext('2d');
    ctx.clearRect(0, 0, 256, 256);

    // Outer soft atmospheric halo
    const halo = ctx.createRadialGradient(128, 128, 48, 128, 128, 126);
    halo.addColorStop(0, 'rgba(235, 244, 255, 0.55)');
    halo.addColorStop(0.45, 'rgba(185, 210, 245, 0.18)');
    halo.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = halo;
    ctx.fillRect(0, 0, 256, 256);

    // Crisp luminous moon disc
    ctx.save();
    ctx.beginPath();
    ctx.arc(128, 128, 62, 0, Math.PI * 2);
    ctx.clip();

    const disc = ctx.createRadialGradient(112, 112, 8, 128, 128, 66);
    disc.addColorStop(0, '#fffdf4');
    disc.addColorStop(0.7, '#e8eef5');
    disc.addColorStop(1, '#c3d0e0');
    ctx.fillStyle = disc;
    ctx.fillRect(64, 64, 128, 128);

    // Lunar maria (dark seas) for realistic night-sky moon!
    const maria = [
      [104, 108, 18, 14, 0.16],
      [142, 100, 15, 11, 0.14],
      [148, 134, 20, 15, 0.17],
      [112, 146, 14, 10, 0.12],
      [126, 120, 12, 9, 0.11],
    ];
    maria.forEach(([mx, my, rx, ry, a]) => {
      ctx.fillStyle = `rgba(110, 126, 148, ${a})`;
      ctx.beginPath();
      ctx.ellipse(mx, my, rx, ry, 0.3, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.restore();

    cache.moonTex = toTexture(c);
    return cache.moonTex;
  }

  // Soft Billowing Night Cloud Puff Texture
  function getCloudTexture() {
    if (cache.cloudTex) return cache.cloudTex;
    const c = makeCanvas(256, 128);
    const ctx = c.getContext('2d');
    ctx.clearRect(0, 0, 256, 128);
    const puffs = [
      [82, 72, 54], [128, 56, 62], [174, 72, 50],
      [104, 78, 42], [154, 78, 44], [52, 82, 34], [204, 82, 32],
    ];
    puffs.forEach(([px, py, pr]) => {
      const g = ctx.createRadialGradient(px, py - pr * 0.15, pr * 0.1, px, py, pr);
      g.addColorStop(0, 'rgba(220, 232, 248, 0.78)');
      g.addColorStop(0.52, 'rgba(165, 184, 210, 0.42)');
      g.addColorStop(1, 'rgba(120, 140, 170, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(px, py, pr, 0, Math.PI * 2);
      ctx.fill();
    });
    cache.cloudTex = toTexture(c);
    return cache.cloudTex;
  }

  // Organic Irregular Rain Puddle Alpha/Color Texture (積水窪)
  function getPuddleTexture() {
    if (cache.puddleTex) return cache.puddleTex;
    const c = makeCanvas(256, 256);
    const ctx = c.getContext('2d');
    ctx.clearRect(0, 0, 256, 256);
    const blobs = [
      [128, 128, 84, 62, 0.15],
      [84, 118, 54, 42, -0.2],
      [172, 138, 52, 38, 0.3],
      [126, 94, 48, 36, 0.05],
      [136, 162, 56, 36, -0.1],
    ];
    blobs.forEach(([bx, by, rx, ry, rot]) => {
      const g = ctx.createRadialGradient(bx, by, rx * 0.18, bx, by, rx);
      g.addColorStop(0, 'rgba(130, 172, 224, 0.92)');
      g.addColorStop(0.7, 'rgba(92, 132, 185, 0.72)');
      g.addColorStop(0.92, 'rgba(60, 95, 145, 0.25)');
      g.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.save();
      ctx.translate(bx, by);
      ctx.rotate(rot);
      ctx.scale(1, ry / rx);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, 0, rx, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });
    // Subtle surface specular glint lines across standing water
    ctx.fillStyle = 'rgba(220, 240, 255, 0.22)';
    ctx.fillRect(88, 116, 68, 4);
    ctx.fillRect(104, 136, 52, 3);
    cache.puddleTex = toTexture(c);
    return cache.puddleTex;
  }

  // Sparkling Snow Blanket Texture (積雪表面微粒反光)
  function getSnowGroundTexture() {
    if (cache.snowGround) return cache.snowGround;
    const c = makeCanvas(256, 256);
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#dde6f0';
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 24; i++) {
      const gx = (i * 89) % 256;
      const gy = (i * 157) % 256;
      const gr = 28 + (i % 5) * 14;
      const g = ctx.createRadialGradient(gx, gy, 4, gx, gy, gr);
      g.addColorStop(0, i % 2 === 0 ? 'rgba(255,255,255,0.45)' : 'rgba(168,190,214,0.32)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.fillRect(gx - gr, gy - gr, gr * 2, gr * 2);
    }
    // Tiny ice crystal sparkles
    for (let i = 0; i < 900; i++) {
      const x = (i * 73) % 256;
      const y = (i * 139 + Math.floor(i / 256) * 29) % 256;
      ctx.fillStyle = i % 3 === 0 ? 'rgba(255,255,255,0.75)' : 'rgba(175,198,224,0.35)';
      ctx.fillRect(x, y, 2, 2);
    }
    cache.snowGround = toTexture(c, 18, 18);
    return cache.snowGround;
  }

  // ================= 1. ORGANIC HUMAN SKIN & CLOTHING TEXTURES =================

  // Equirectangular-friendly Sphere Head texture (front face centered at u = 0.75 or 0.5 depending on sphere rotation!)
  // For Three.js SphereGeometry rotated so face faces -Z, let's place face cleanly at u = 0.5 (center of canvas)!
  function createOrganicHeadTexture(skinTone, hairColor) {
    const key = 'orghead_' + (skinTone || 'def') + '_' + (hairColor || 'dark');
    if (cache[key]) return cache[key];
    const c = makeCanvas(512, 256);
    const ctx = c.getContext('2d');

    // Fill entire sphere with textured hair first (back, sides, crown)
    ctx.fillStyle = hairColor || '#1b1d24';
    ctx.fillRect(0, 0, 512, 256);
    for (let x = 0; x < 512; x += 3) {
      ctx.fillStyle = x % 6 === 0 ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.22)';
      ctx.fillRect(x, 0, 2, 256);
    }

    // Oval face region centered at x = 256 (u = 0.5), y = 142
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(256, 152, 84, 96, 0, 0, Math.PI * 2);
    ctx.clip();

    const skinGrad = ctx.createLinearGradient(0, 56, 0, 248);
    skinGrad.addColorStop(0, skinTone || '#efd0b6');
    skinGrad.addColorStop(0.75, '#e2ba99');
    skinGrad.addColorStop(1, '#c99c7c');
    ctx.fillStyle = skinGrad;
    ctx.fillRect(160, 50, 192, 206);

    // Soft cold-night cheek blush
    [216, 296].forEach((bx) => {
      const bl = ctx.createRadialGradient(bx, 166, 2, bx, 166, 20);
      bl.addColorStop(0, 'rgba(220, 110, 108, 0.28)');
      bl.addColorStop(1, 'rgba(220, 110, 108, 0)');
      ctx.fillStyle = bl;
      ctx.fillRect(bx - 22, 144, 44, 44);
    });

    // Natural layered fringe bangs over forehead
    ctx.fillStyle = hairColor || '#1b1d24';
    ctx.beginPath();
    ctx.moveTo(160, 50);
    ctx.lineTo(352, 50);
    ctx.lineTo(352, 112);
    ctx.lineTo(324, 96);
    ctx.lineTo(304, 118);
    ctx.lineTo(282, 92);
    ctx.lineTo(260, 116);
    ctx.lineTo(238, 94);
    ctx.lineTo(212, 118);
    ctx.lineTo(188, 98);
    ctx.lineTo(160, 114);
    ctx.closePath();
    ctx.fill();

    // Eyebrows
    ctx.strokeStyle = '#1e1b20';
    ctx.lineWidth = 4.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(210, 128);
    ctx.quadraticCurveTo(226, 122, 242, 127);
    ctx.moveTo(270, 127);
    ctx.quadraticCurveTo(286, 122, 302, 128);
    ctx.stroke();

    // Eyes (soft almond shape + iris + light catch)
    [226, 286].forEach((ex) => {
      ctx.fillStyle = '#faf8f5';
      ctx.beginPath();
      ctx.ellipse(ex, 144, 12, 7.5, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#241b18';
      ctx.beginPath();
      ctx.arc(ex, 144, 5.8, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(ex - 2.2, 141.5, 2.0, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = '#1b1514';
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.arc(ex, 145, 12, Math.PI * 1.12, Math.PI * 1.88);
      ctx.stroke();
    });

    // Subtle nose bridge & nostril shadow
    ctx.strokeStyle = 'rgba(135, 86, 62, 0.5)';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(256, 146);
    ctx.lineTo(253, 166);
    ctx.lineTo(260, 168);
    ctx.stroke();

    // Calm natural lips
    ctx.strokeStyle = '#ad645a';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(242, 188);
    ctx.quadraticCurveTo(256, 193, 270, 188);
    ctx.stroke();

    ctx.restore();

    const tex = toTexture(c);
    cache[key] = tex;
    return tex;
  }

  // Wrap-around winter parka torso texture (for smooth tapered CylinderGeometry!)
  // Front at u = 0.5, back at u = 0/1
  function createParkaWrapTexture(baseColor, accentColor) {
    const key = 'parkawrap_' + (baseColor || '#263850') + '_' + (accentColor || '#8c2b32');
    if (cache[key]) return cache[key];
    const c = makeCanvas(512, 256);
    const ctx = c.getContext('2d');

    ctx.fillStyle = baseColor || '#263850';
    ctx.fillRect(0, 0, 512, 256);

    // Subtle woven winter coat fabric texture
    for (let i = 0; i < 2400; i++) {
      const x = (i * 53) % 512;
      const y = (i * 97) % 256;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.06)';
      ctx.fillRect(x, y, 2, 2);
    }

    // Soft quilted horizontal winter down coat stitching
    for (let y = 40; y < 240; y += 38) {
      ctx.fillStyle = 'rgba(0,0,0,0.22)';
      ctx.fillRect(0, y, 512, 3);
      ctx.fillStyle = 'rgba(255,255,255,0.07)';
      ctx.fillRect(0, y + 3, 512, 2);
    }

    // Shoulder yoke shading
    ctx.fillStyle = 'rgba(10, 14, 22, 0.28)';
    ctx.fillRect(0, 0, 512, 34);

    // Side seam lines (u = 0.25 and u = 0.75)
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.fillRect(126, 0, 4, 256);
    ctx.fillRect(382, 0, 4, 256);

    // Front center placket, metallic zipper & pockets (centered at x = 256)
    ctx.fillStyle = 'rgba(8, 12, 18, 0.45)';
    ctx.fillRect(247, 0, 18, 256);
    ctx.fillStyle = '#bcc6d4';
    ctx.fillRect(255, 0, 3, 256);
    for (let y = 22; y < 240; y += 34) {
      ctx.fillStyle = '#d4dde8';
      ctx.beginPath();
      ctx.arc(256, y, 3, 0, Math.PI * 2);
      ctx.fill();
    }

    // Inner knit sweater V-peek at collar
    ctx.fillStyle = accentColor || '#8c2b32';
    ctx.beginPath();
    ctx.moveTo(230, 0);
    ctx.lineTo(282, 0);
    ctx.lineTo(256, 32);
    ctx.closePath();
    ctx.fill();

    // Angled hand-warmer winter coat pockets
    ctx.strokeStyle = 'rgba(255,255,255,0.24)';
    ctx.lineWidth = 3;
    ctx.strokeRect(166, 154, 58, 62);
    ctx.strokeRect(288, 154, 58, 62);
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    ctx.fillRect(166, 154, 58, 12);
    ctx.fillRect(288, 154, 58, 12);

    // Subtle reflective safety trim on lower back (around x = 0 & 512)
    ctx.fillStyle = 'rgba(205, 226, 250, 0.42)';
    ctx.fillRect(0, 206, 56, 5);
    ctx.fillRect(456, 206, 56, 5);

    const tex = toTexture(c);
    cache[key] = tex;
    return tex;
  }

  function createScarfTexture() {
    if (cache.scarf) return cache.scarf;
    const c = makeCanvas(128, 128);
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#8b2630';
    ctx.fillRect(0, 0, 128, 128);
    ctx.fillStyle = '#1b283d';
    ctx.fillRect(0, 24, 128, 22);
    ctx.fillRect(24, 0, 22, 128);
    ctx.fillRect(0, 86, 128, 18);
    ctx.fillRect(86, 0, 18, 128);
    ctx.fillStyle = '#e8c488';
    ctx.fillRect(0, 33, 128, 4);
    ctx.fillRect(33, 0, 4, 128);
    cache.scarf = toTexture(c);
    return cache.scarf;
  }

  function createJeansTexture(color) {
    const key = 'jeans_' + (color || 'navy');
    if (cache[key]) return cache[key];
    const c = makeCanvas(128, 256);
    const ctx = c.getContext('2d');
    ctx.fillStyle = color || '#223047';
    ctx.fillRect(0, 0, 128, 256);
    for (let y = 0; y < 256; y += 3) {
      ctx.fillStyle = y % 6 === 0 ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.12)';
      ctx.fillRect(0, y, 128, 2);
    }
    ctx.strokeStyle = '#7c6748';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(64, 0); ctx.lineTo(64, 256); ctx.stroke();
    ctx.fillStyle = '#364866';
    ctx.fillRect(0, 232, 128, 24);
    cache[key] = toTexture(c);
    return cache[key];
  }

  function createBackpackTexture() {
    if (cache.backpack) return cache.backpack;
    const c = makeCanvas(128, 160);
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#262b36';
    ctx.fillRect(0, 0, 128, 160);
    ctx.fillStyle = '#1c2029';
    ctx.fillRect(16, 86, 96, 58);
    ctx.strokeStyle = '#586478';
    ctx.lineWidth = 3;
    ctx.strokeRect(16, 86, 96, 58);
    ctx.fillStyle = '#b4c2d4';
    ctx.fillRect(22, 92, 84, 4);
    ctx.fillStyle = '#d98a3c';
    ctx.fillRect(48, 34, 32, 16);
    ctx.fillStyle = '#a0b8d4';
    ctx.fillRect(42, 126, 44, 5);
    cache.backpack = toTexture(c);
    return cache.backpack;
  }

  // ================= 2. REALISTIC GROUND, PAVING, GRASS & CONCRETE PBR TEXTURES =================

  // Wet Asphalt diffuse + puddle roughnessMap (so puddles actually glint differently from damp tarmac!)
  function getRoadAsphaltMaps() {
    if (cache.roadMaps) return cache.roadMaps;
    const cDiff = makeCanvas(512, 512);
    const ctxD = cDiff.getContext('2d');
    ctxD.fillStyle = '#191f28';
    ctxD.fillRect(0, 0, 512, 512);

    // Fine stone aggregate
    for (let i = 0; i < 14000; i++) {
      const x = (i * 131 + Math.floor(i / 512) * 17) % 512;
      const y = (i * 257 + Math.floor(i / 256) * 43) % 512;
      const v = 18 + ((i * 29) % 30);
      ctxD.fillStyle = `rgb(${v},${v + 3},${v + 8})`;
      ctxD.fillRect(x, y, 2, 2);
    }

    // Subtle tar repair cracks
    ctxD.strokeStyle = 'rgba(8, 10, 14, 0.65)';
    ctxD.lineWidth = 2;
    for (let k = 0; k < 5; k++) {
      ctxD.beginPath();
      let cx = (k * 107) % 512;
      let cy = (k * 173) % 512;
      ctxD.moveTo(cx, cy);
      for (let s = 0; s < 6; s++) {
        cx += ((s * 37 + k * 23) % 50) - 20;
        cy += 22 + ((s * 19) % 28);
        ctxD.lineTo(cx, cy);
      }
      ctxD.stroke();
    }

    // Roughness map: darker = mirror-smooth wet puddle, lighter = damp rough asphalt
    const cRough = makeCanvas(512, 512);
    const ctxR = cRough.getContext('2d');
    ctxR.fillStyle = '#707070'; // damp asphalt baseline
    ctxR.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 18; i++) {
      const px = ((i * 137 + 40) % 460) + 26;
      const py = ((i * 211 + 60) % 460) + 26;
      const pr = 36 + ((i * 29) % 58);
      const g = ctxR.createRadialGradient(px, py, 6, px, py, pr);
      g.addColorStop(0, '#0d0d0d'); // glossy puddle!
      g.addColorStop(0.65, '#242424');
      g.addColorStop(1, 'rgba(112,112,112,0)');
      ctxR.fillStyle = g;
      ctxR.fillRect(px - pr, py - pr, pr * 2, pr * 2);
    }

    cache.roadMaps = {
      map: toTexture(cDiff, 18, 18, false),
      roughnessMap: toTexture(cRough, 18, 18, true),
    };
    return cache.roadMaps;
  }

  // Authentic Taiwanese Sidewalk Interlocking Pavers (人行道連鎖磚 + 磚縫 + 濕氣色差)
  function getSidewalkTexture() {
    if (cache.sidewalk2) return cache.sidewalk2;
    const c = makeCanvas(512, 512);
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#252b34';
    ctx.fillRect(0, 0, 512, 512);

    const bw = 64;
    const bh = 32;
    for (let row = 0; row < 16; row++) {
      const offset = (row % 2) * (bw / 2);
      for (let col = -1; col <= 8; col++) {
        const bx = col * bw + offset;
        const by = row * bh;
        const hash = Math.sin(row * 19.3 + col * 47.7) * 10000;
        const r = hash - Math.floor(hash);
        // Subtle warm-grey Taiwanese concrete brick tones
        const base = 56 + Math.floor(r * 22);
        const warm = r > 0.72 ? 6 : 0;
        ctx.fillStyle = `rgb(${base + warm}, ${base + 3}, ${base + 7})`;
        ctx.fillRect(bx + 2, by + 2, bw - 4, bh - 4);

        // Micro stone speckles on each brick
        ctx.fillStyle = 'rgba(255,255,255,0.05)';
        ctx.fillRect(bx + 4, by + 4, bw - 8, 3);
      }
    }

    // Damp rain patch variation
    for (let i = 0; i < 6; i++) {
      const gx = ((i * 97) % 440) + 36;
      const gy = ((i * 151) % 440) + 36;
      const g = ctx.createRadialGradient(gx, gy, 10, gx, gy, 88);
      g.addColorStop(0, 'rgba(10, 14, 20, 0.32)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 512, 512);
    }

    cache.sidewalk2 = toTexture(c, 28, 28);
    return cache.sidewalk2;
  }

  // Taiwanese Yellow Tactile Guide Paving Strip (導盲磚)
  function getTactilePavingTexture() {
    if (cache.tactile) return cache.tactile;
    const c = makeCanvas(128, 128);
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#a88c28';
    ctx.fillRect(0, 0, 128, 128);
    ctx.fillStyle = '#caa938';
    for (let x = 14; x < 120; x += 26) {
      ctx.fillRect(x, 6, 12, 116);
    }
    ctx.strokeStyle = 'rgba(0,0,0,0.35)';
    ctx.lineWidth = 4;
    ctx.strokeRect(2, 2, 124, 124);
    cache.tactile = toTexture(c, 1, 90);
    return cache.tactile;
  }

  // Lush Realistic Wet Park Grass Texture (陽光草坪 & 公園草地 — multi-tone blades & wet patches!)
  function getParkGrassTexture() {
    if (cache.parkGrass) return cache.parkGrass;
    const c = makeCanvas(512, 512);
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#173623';
    ctx.fillRect(0, 0, 512, 512);

    // Organic soil/moss mottling patches
    for (let i = 0; i < 42; i++) {
      const gx = (i * 113) % 512;
      const gy = (i * 197) % 512;
      const gr = 28 + ((i * 23) % 56);
      const g = ctx.createRadialGradient(gx, gy, 4, gx, gy, gr);
      g.addColorStop(0, i % 2 === 0 ? 'rgba(38, 86, 48, 0.36)' : 'rgba(14, 34, 22, 0.42)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.fillRect(gx - gr, gy - gr, gr * 2, gr * 2);
    }

    // Thousands of fine grass blade strokes
    for (let i = 0; i < 9500; i++) {
      const x = (i * 73 + Math.floor(i / 31) * 19) % 512;
      const y = (i * 149 + Math.floor(i / 67) * 23) % 512;
      const gVal = 52 + ((i * 17) % 52);
      const rVal = 20 + ((i * 11) % 24);
      const bVal = 28 + ((i * 7) % 20);
      ctx.fillStyle = `rgb(${rVal},${gVal},${bVal})`;
      ctx.fillRect(x, y, 2, 6 + (i % 5));
    }

    cache.parkGrass = toTexture(c, 16, 14);
    return cache.parkGrass;
  }

  // Weathered Concrete / Architectural Wall Texture (eliminates flat solid stadium & building sides!)
  function getConcreteTexture(tintHex) {
    const key = 'conc_' + (tintHex || 'def');
    if (cache[key]) return cache[key];
    const c = makeCanvas(256, 256);
    const ctx = c.getContext('2d');
    ctx.fillStyle = tintHex || '#38414f';
    ctx.fillRect(0, 0, 256, 256);

    // Concrete panel joints
    ctx.strokeStyle = 'rgba(0,0,0,0.28)';
    ctx.lineWidth = 2;
    for (let y = 0; y < 256; y += 64) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(256, y); ctx.stroke();
    }
    for (let x = 0; x < 256; x += 128) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, 256); ctx.stroke();
    }
    // Rain weathering vertical streaks & speckle noise
    for (let i = 0; i < 2400; i++) {
      const x = (i * 59) % 256;
      const y = (i * 107) % 256;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.09)';
      ctx.fillRect(x, y, 2, 3);
    }
    for (let i = 0; i < 14; i++) {
      const rx = (i * 23) % 248;
      ctx.fillStyle = 'rgba(0,0,0,0.14)';
      ctx.fillRect(rx, 0, 4, 70 + ((i * 37) % 140));
    }
    cache[key] = toTexture(c, 3, 2);
    return cache[key];
  }

  // Textured Tree Bark
  function getBarkTexture() {
    if (cache.bark) return cache.bark;
    const c = makeCanvas(128, 256);
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#33251c';
    ctx.fillRect(0, 0, 128, 256);
    for (let x = 0; x < 128; x += 6) {
      ctx.fillStyle = x % 12 === 0 ? '#231811' : '#423125';
      ctx.fillRect(x, 0, 3, 256);
    }
    cache.bark = toTexture(c, 2, 2);
    return cache.bark;
  }

  // ================= 3. XINZHUANG SPORTS PARK COURTS & FACILITIES TEXTURES =================

  // Regulation Outdoor Tennis Court Surface (Green apron + Blue inner court + Crisp White lines!)
  function getTennisCourtTexture() {
    if (cache.tennis) return cache.tennis;
    const c = makeCanvas(512, 1024);
    const ctx = c.getContext('2d');

    // Outer green acrylic apron
    ctx.fillStyle = '#1e523a';
    ctx.fillRect(0, 0, 512, 1024);
    // Inner blue court
    ctx.fillStyle = '#1d4f7a';
    ctx.fillRect(64, 112, 384, 800);

    // Subtle rain sheen & scuff texture
    for (let i = 0; i < 3500; i++) {
      const x = (i * 67) % 512;
      const y = (i * 193) % 1024;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.05)';
      ctx.fillRect(x, y, 3, 3);
    }

    // Crisp white regulation tennis court lines
    ctx.strokeStyle = '#edf3fa';
    ctx.lineWidth = 6;
    ctx.strokeRect(64, 112, 384, 800); // doubles outer
    // Singles sidelines
    ctx.beginPath();
    ctx.moveTo(112, 112); ctx.lineTo(112, 912);
    ctx.moveTo(400, 112); ctx.lineTo(400, 912);
    // Service lines
    ctx.moveTo(112, 300); ctx.lineTo(400, 300);
    ctx.moveTo(112, 724); ctx.lineTo(400, 724);
    // Center service line
    ctx.moveTo(256, 300); ctx.lineTo(256, 724);
    // Net centerline
    ctx.moveTo(52, 512); ctx.lineTo(460, 512);
    ctx.stroke();

    cache.tennis = toTexture(c);
    return cache.tennis;
  }

  // Semi-transparent Chain-Link Fence Wire Mesh Texture (網球場鐵絲網圍籬)
  function getChainLinkTexture() {
    if (cache.chainlink) return cache.chainlink;
    const c = makeCanvas(128, 128);
    const ctx = c.getContext('2d');
    ctx.clearRect(0, 0, 128, 128);
    ctx.strokeStyle = 'rgba(130, 175, 145, 0.58)';
    ctx.lineWidth = 2.5;
    for (let i = -128; i < 256; i += 24) {
      ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i + 128, 128); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(i + 128, 0); ctx.lineTo(i, 128); ctx.stroke();
    }
    cache.chainlink = toTexture(c, 12, 3);
    return cache.chainlink;
  }

  // Regulation Outdoor Basketball Court (Teal + Terracotta key + Crisp 3-Point Arcs!)
  function getBasketballCourtTexture() {
    if (cache.basketball) return cache.basketball;
    const c = makeCanvas(512, 1024);
    const ctx = c.getContext('2d');

    // Outer apron & court surface
    ctx.fillStyle = '#204b52';
    ctx.fillRect(0, 0, 512, 1024);
    ctx.fillStyle = '#285e58';
    ctx.fillRect(40, 64, 432, 896);

    // Terracotta painted keys (禁區) & center circle fill
    ctx.fillStyle = '#8f392c';
    ctx.fillRect(184, 64, 144, 180);
    ctx.fillRect(184, 780, 144, 180);
    ctx.beginPath();
    ctx.arc(256, 512, 62, 0, Math.PI * 2);
    ctx.fill();

    // White court markings
    ctx.strokeStyle = '#f0f4f8';
    ctx.lineWidth = 6;
    ctx.strokeRect(40, 64, 432, 896);
    ctx.strokeRect(184, 64, 144, 180);
    ctx.strokeRect(184, 780, 144, 180);

    ctx.beginPath();
    // Half-court line & center circle
    ctx.moveTo(40, 512); ctx.lineTo(472, 512);
    ctx.moveTo(318, 512); ctx.arc(256, 512, 62, 0, Math.PI * 2);
    // Free-throw circles
    ctx.moveTo(314, 244); ctx.arc(256, 244, 58, 0, Math.PI * 2);
    ctx.moveTo(314, 780); ctx.arc(256, 780, 58, 0, Math.PI * 2);
    // 3-point arcs
    ctx.moveTo(86, 64); ctx.lineTo(86, 150);
    ctx.arc(256, 150, 170, Math.PI, 0, true);
    ctx.lineTo(426, 64);
    ctx.moveTo(86, 960); ctx.lineTo(86, 874);
    ctx.arc(256, 874, 170, Math.PI, 0, false);
    ctx.lineTo(426, 960);
    ctx.stroke();

    cache.basketball = toTexture(c);
    return cache.basketball;
  }

  // Athletic Track & Field Stadium Surface (8-lane red PU track + striped green soccer field!)
  function getTrackFieldTexture() {
    if (cache.trackField) return cache.trackField;
    const c = makeCanvas(1024, 1024);
    const ctx = c.getContext('2d');
    ctx.clearRect(0, 0, 1024, 1024);

    function drawStadiumPath(pad) {
      const left = 110 + pad;
      const right = 914 - pad;
      const top = 110 + pad;
      const bot = 914 - pad;
      const r = (right - left) / 2;
      const cy1 = top + r;
      const cy2 = bot - r;
      ctx.beginPath();
      ctx.arc(512, cy1, r, Math.PI, 0);
      ctx.arc(512, cy2, r, 0, Math.PI);
      ctx.closePath();
    }

    // Outer terracotta PU running track
    drawStadiumPath(0);
    ctx.fillStyle = '#7e3028';
    ctx.fill();

    // 6 crisp white running lanes
    ctx.strokeStyle = 'rgba(240, 245, 252, 0.85)';
    ctx.lineWidth = 3;
    for (let lane = 0; lane <= 6; lane++) {
      drawStadiumPath(lane * 22);
      ctx.stroke();
    }

    // Inner lush striped soccer turf
    ctx.save();
    drawStadiumPath(136);
    ctx.clip();
    for (let y = 0; y < 1024; y += 44) {
      ctx.fillStyle = (Math.floor(y / 44) % 2 === 0) ? '#1c4d2e' : '#235c37';
      ctx.fillRect(0, y, 1024, 44);
    }
    ctx.restore();

    // White soccer pitch markings
    ctx.strokeStyle = 'rgba(242, 248, 244, 0.88)';
    ctx.lineWidth = 4;
    ctx.strokeRect(306, 260, 412, 504);
    ctx.beginPath();
    ctx.moveTo(306, 512); ctx.lineTo(718, 512);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(512, 512, 58, 0, Math.PI * 2);
    ctx.stroke();
    // Penalty boxes
    ctx.strokeRect(402, 260, 220, 92);
    ctx.strokeRect(402, 672, 220, 92);

    cache.trackField = toTexture(c);
    return cache.trackField;
  }

  // ================= 4. VEHICLE & STREET PROP TEXTURES =================

  // Authentic Taiwanese License Plate (白牌機車 / 計程車車牌)
  function getLicensePlateTexture(plateText, isTaxi) {
    const key = 'plate_' + plateText + '_' + (isTaxi ? 't' : 'w');
    if (cache[key]) return cache[key];
    const c = makeCanvas(160, 80);
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#f5f6f8';
    ctx.fillRect(0, 0, 160, 80);
    ctx.strokeStyle = '#222';
    ctx.lineWidth = 5;
    ctx.strokeRect(4, 4, 152, 72);
    ctx.fillStyle = isTaxi ? '#c81c1c' : '#141619';
    ctx.font = '900 34px ui-monospace, Menlo, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(plateText || 'MKA-8291', 80, 44);
    cache[key] = toTexture(c);
    return cache[key];
  }

  // Taipower Painted Utility Transformer Box (台灣街頭經典台電彩繪變電箱!)
  function getTaipowerBoxTexture() {
    if (cache.taipower) return cache.taipower;
    const c = makeCanvas(256, 256);
    const ctx = c.getContext('2d');
    // Classic muted Taipower green with soft Taiwan sky/mountain paint motif
    const g = ctx.createLinearGradient(0, 0, 0, 256);
    g.addColorStop(0, '#3e6e6c');
    g.addColorStop(0.55, '#2b5944');
    g.addColorStop(1, '#1f4032');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 256);
    // Mountain silhouette
    ctx.fillStyle = '#1b382b';
    ctx.beginPath();
    ctx.moveTo(0, 185); ctx.lineTo(82, 115); ctx.lineTo(156, 162); ctx.lineTo(222, 108); ctx.lineTo(256, 150); ctx.lineTo(256, 256); ctx.lineTo(0, 256);
    ctx.fill();
    // Yellow high-voltage warning sticker
    ctx.fillStyle = '#e5b822';
    ctx.fillRect(92, 62, 72, 48);
    ctx.fillStyle = '#141619';
    ctx.font = '900 22px "PingFang TC", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('有電危險', 128, 94);
    // Louver vents
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    for (let y = 188; y < 236; y += 10) ctx.fillRect(36, y, 184, 5);
    ctx.strokeStyle = '#162920';
    ctx.lineWidth = 6;
    ctx.strokeRect(3, 3, 250, 250);
    cache.taipower = toTexture(c);
    return cache.taipower;
  }

  // Taipei 299 Bus Side Livery Texture (Windows + Lit Interior Silhouettes + Route Stripe)
  function getBusSideTexture() {
    if (cache.busSide) return cache.busSide;
    const c = makeCanvas(512, 192);
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#dfe5ed';
    ctx.fillRect(0, 0, 512, 192);
    // Classic blue & orange Taipei bus stripes
    ctx.fillStyle = '#19549c';
    ctx.fillRect(0, 118, 512, 34);
    ctx.fillStyle = '#e67e22';
    ctx.fillRect(0, 152, 512, 10);
    // 6 warm glowing passenger windows
    for (let i = 0; i < 6; i++) {
      const wx = 18 + i * 80;
      const wg = ctx.createLinearGradient(0, 22, 0, 108);
      wg.addColorStop(0, '#ffe8ba');
      wg.addColorStop(1, '#d99e57');
      ctx.fillStyle = wg;
      ctx.fillRect(wx, 24, 68, 82);
      ctx.strokeStyle = '#1d2430';
      ctx.lineWidth = 5;
      ctx.strokeRect(wx, 24, 68, 82);
      // Subtle seated commuter silhouette in a couple windows
      if (i === 1 || i === 4) {
        ctx.fillStyle = 'rgba(28, 34, 46, 0.65)';
        ctx.beginPath(); ctx.arc(wx + 34, 58, 10, 0, Math.PI * 2); ctx.fill();
        ctx.fillRect(wx + 20, 68, 28, 36);
      }
    }
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 22px "PingFang TC", sans-serif';
    ctx.fillText('299  大都會客運  新莊 ⇄ 台北', 24, 143);
    cache.busSide = toTexture(c);
    return cache.busSide;
  }

  // ================= 5. TAIWANESE SIGNBOARDS & SHOPFRONTS =================

  function createSignTexture(opts) {
    const {
      text,
      subtext = '',
      bg = '#10203a',
      fg = '#ffffff',
      accent = '#ffae52',
      vertical = false,
      style = 'default',
    } = opts;

    const w = vertical ? 192 : 640;
    const h = vertical ? 640 : 192;
    const c = makeCanvas(w, h);
    const ctx = c.getContext('2d');

    if (style === '711') {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#f58220';
      ctx.fillRect(0, 10, w, 30);
      ctx.fillStyle = '#008163';
      ctx.fillRect(0, 48, w, 22);
      ctx.fillStyle = '#e52521';
      ctx.fillRect(0, h - 32, w, 22);
      ctx.fillStyle = '#006e48';
      ctx.font = '900 72px "PingFang TC", "Noto Sans TC", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(text || '7-ELEVEN', w / 2, h / 2 + 12);
      if (subtext) {
        ctx.fillStyle = '#222';
        ctx.font = '700 24px "PingFang TC", sans-serif';
        ctx.fillText(subtext, w / 2, h - 48);
      }
      return toTexture(c);
    }

    if (style === 'family') {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#00a0e9';
      ctx.fillRect(0, 0, w, 42);
      ctx.fillStyle = '#00a650';
      ctx.fillRect(0, h - 38, w, 38);
      ctx.fillStyle = '#006eb8';
      ctx.font = '900 66px "PingFang TC", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(text || '全家 FamilyMart', w / 2, h / 2 + 2);
      return toTexture(c);
    }

    if (style === 'road') {
      ctx.fillStyle = '#0b6e42';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 10;
      ctx.strokeRect(10, 10, w - 20, h - 20);
      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = '900 68px "PingFang TC", "Noto Sans TC", sans-serif';
      ctx.fillText(text, w / 2, subtext ? h * 0.42 : h / 2);
      if (subtext) {
        ctx.font = '700 28px sans-serif';
        ctx.fillStyle = '#e0ffef';
        ctx.fillText(subtext, w / 2, h * 0.78);
      }
      return toTexture(c);
    }

    if (style === 'mcd') {
      ctx.fillStyle = '#c8102e';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#ffc72c';
      ctx.lineWidth = 10;
      ctx.strokeRect(8, 8, w - 16, h - 16);
      ctx.fillStyle = '#ffc72c';
      ctx.font = '900 76px "PingFang TC", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(text || 'M 麥當當 24H', w / 2, h * 0.45);
      if (subtext) {
        ctx.fillStyle = '#ffffff';
        ctx.font = '700 26px "PingFang TC", sans-serif';
        ctx.fillText(subtext, w / 2, h * 0.8);
      }
      return toTexture(c);
    }

    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, 'rgba(255,255,255,0.22)');
    grad.addColorStop(0.5, 'rgba(255,255,255,0.04)');
    grad.addColorStop(1, 'rgba(0,0,0,0.18)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = accent;
    ctx.lineWidth = 10;
    ctx.strokeRect(7, 7, w - 14, h - 14);

    ctx.fillStyle = fg;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    if (vertical) {
      const chars = Array.from(text);
      const step = (h - 56) / Math.max(chars.length, 1);
      const fontSize = Math.min(92, Math.floor(step * 0.86));
      ctx.font = `900 ${fontSize}px "PingFang TC", "Noto Sans TC", "Microsoft JhengHei", sans-serif`;
      ctx.lineWidth = 5;
      ctx.strokeStyle = 'rgba(0,0,0,0.45)';
      chars.forEach((ch, i) => {
        const y = 28 + step * (i + 0.5);
        ctx.strokeText(ch, w / 2, y);
        ctx.fillText(ch, w / 2, y);
      });
    } else {
      const len = Array.from(text).length;
      const fontSize = len > 10 ? 50 : len > 7 ? 64 : len > 5 ? 76 : 88;
      ctx.font = `900 ${fontSize}px "PingFang TC", "Noto Sans TC", "Microsoft JhengHei", sans-serif`;
      ctx.lineWidth = 6;
      ctx.strokeStyle = 'rgba(0,0,0,0.45)';
      const ty = subtext ? h * 0.42 : h * 0.52;
      ctx.strokeText(text, w / 2, ty);
      ctx.fillText(text, w / 2, ty);
      if (subtext) {
        ctx.fillStyle = accent;
        ctx.font = '700 28px "PingFang TC", sans-serif';
        ctx.fillText(subtext, w / 2, h * 0.8);
      }
    }

    return toTexture(c);
  }

  function createShopWindowTexture(kind, accentHex) {
    const key = 'shopwin_' + kind + '_' + (accentHex || '');
    if (cache[key]) return cache[key];
    const c = makeCanvas(512, 256);
    const ctx = c.getContext('2d');

    if (kind === 'shutter') {
      ctx.fillStyle = '#3b4452';
      ctx.fillRect(0, 0, 512, 256);
      for (let y = 0; y < 256; y += 12) {
        ctx.fillStyle = 'rgba(255,255,255,0.08)';
        ctx.fillRect(0, y, 512, 4);
        ctx.fillStyle = 'rgba(0,0,0,0.28)';
        ctx.fillRect(0, y + 6, 512, 4);
      }
      ctx.fillStyle = '#c42424';
      ctx.fillRect(204, 96, 104, 48);
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 3;
      ctx.strokeRect(208, 100, 96, 40);
      ctx.fillStyle = '#ffffff';
      ctx.font = '800 22px "PingFang TC", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('禁止停車', 256, 128);
      cache[key] = toTexture(c);
      return cache[key];
    }

    if (kind === 'convenience') {
      const g = ctx.createLinearGradient(0, 0, 0, 256);
      g.addColorStop(0, '#f4fbff');
      g.addColorStop(0.75, '#dceeff');
      g.addColorStop(1, '#a9c4de');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 512, 256);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(24, 14, 180, 12);
      ctx.fillRect(280, 14, 190, 12);
      const shelfColors = ['#ff8547', '#35b874', '#389bff', '#ffd24c', '#e64c4c'];
      for (let row = 0; row < 4; row++) {
        const ry = 76 + row * 38;
        ctx.fillStyle = '#6c7c92';
        ctx.fillRect(18, ry + 26, 220, 6);
        for (let col = 0; col < 10; col++) {
          ctx.fillStyle = shelfColors[(row * 3 + col) % shelfColors.length];
          ctx.fillRect(22 + col * 21, ry + 4, 16, 22);
        }
      }
      ctx.fillStyle = 'rgba(20, 40, 64, 0.14)';
      ctx.fillRect(272, 34, 140, 222);
      ctx.strokeStyle = '#4c6078';
      ctx.lineWidth = 6;
      ctx.strokeRect(272, 34, 140, 222);
      ctx.beginPath(); ctx.moveTo(342, 34); ctx.lineTo(342, 256); ctx.stroke();
      ctx.fillStyle = accentHex || '#f58220';
      ctx.fillRect(0, 144, 512, 10);
      ctx.fillStyle = '#00a650';
      ctx.fillRect(0, 156, 512, 7);
      ctx.fillStyle = '#0b5a3c';
      ctx.fillRect(426, 62, 72, 92);
      ctx.fillStyle = '#ffe599';
      ctx.font = '800 20px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('ATM', 462, 98);
      ctx.fillText('熱咖啡', 462, 130);
    } else if (kind === 'laundry') {
      ctx.fillStyle = '#ffe5bc';
      ctx.fillRect(0, 0, 512, 256);
      ctx.fillStyle = '#4f647d';
      ctx.fillRect(0, 128, 512, 128);
      for (let i = 0; i < 4; i++) {
        const cx = 66 + i * 124;
        ctx.fillStyle = '#dce6f2';
        ctx.fillRect(cx - 48, 86, 96, 152);
        ctx.strokeStyle = '#62758a';
        ctx.lineWidth = 4;
        ctx.strokeRect(cx - 48, 86, 96, 152);
        ctx.fillStyle = '#2d3a4b';
        ctx.beginPath(); ctx.arc(cx, 166, 34, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = i % 2 === 0 ? '#ffd07a' : '#85d6ff';
        ctx.beginPath(); ctx.arc(cx, 166, 25, 0, Math.PI * 2); ctx.fill();
      }
    } else if (kind === 'cafe') {
      const g = ctx.createLinearGradient(0, 0, 0, 256);
      g.addColorStop(0, '#5e3b20');
      g.addColorStop(0.55, '#d99b52');
      g.addColorStop(1, '#4a2e1a');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 512, 256);
      [110, 256, 402].forEach((lx) => {
        ctx.strokeStyle = '#1b1410';
        ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(lx, 0); ctx.lineTo(lx, 62); ctx.stroke();
        ctx.fillStyle = '#fff0b3';
        ctx.beginPath(); ctx.arc(lx, 70, 14, 0, Math.PI * 2); ctx.fill();
      });
      ctx.fillStyle = '#1d2126';
      ctx.fillRect(156, 86, 200, 68);
      ctx.fillStyle = '#f5e1ba';
      ctx.font = '700 22px "PingFang TC", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('熱拿鐵  ‧  黑糖薑茶', 256, 126);
      ctx.fillStyle = '#6b4324';
      ctx.fillRect(0, 178, 512, 78);
    } else {
      const g = ctx.createLinearGradient(0, 0, 0, 256);
      g.addColorStop(0, '#fff2cf');
      g.addColorStop(0.7, '#ffca78');
      g.addColorStop(1, '#a65c29');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 512, 256);
      const items = ['招牌', '熱湯', '現煮', '外帶', '宵夜'];
      items.forEach((txt, idx) => {
        const mx = 28 + idx * 92;
        ctx.fillStyle = idx % 2 === 0 ? '#c42323' : '#f2b824';
        ctx.fillRect(mx, 18, 66, 84);
        ctx.fillStyle = idx % 2 === 0 ? '#fff6d6' : '#3a140c';
        ctx.font = '900 24px "PingFang TC", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(txt, mx + 33, 66);
      });
      ctx.fillStyle = '#9aa8b8';
      ctx.fillRect(24, 166, 310, 90);
      ctx.fillStyle = '#5e6b7a';
      ctx.fillRect(24, 166, 310, 14);
      ctx.fillStyle = 'rgba(255, 240, 200, 0.72)';
      ctx.fillRect(360, 64, 124, 192);
      ctx.strokeStyle = '#5c2614';
      ctx.lineWidth = 6;
      ctx.strokeRect(360, 64, 124, 192);
    }

    ctx.strokeStyle = '#1c2430';
    ctx.lineWidth = 8;
    ctx.strokeRect(0, 0, 512, 256);
    const tex = toTexture(c);
    cache[key] = tex;
    return tex;
  }

  function getScooterBoxTexture() {
    if (cache.scooterBox) return cache.scooterBox;
    const c = makeCanvas(256, 256);
    const ctx = c.getContext('2d');
    ctx.clearRect(0, 0, 256, 256);
    ctx.strokeStyle = 'rgba(235, 242, 255, 0.88)';
    ctx.lineWidth = 10;
    ctx.strokeRect(10, 10, 236, 236);
    ctx.fillStyle = 'rgba(235, 242, 255, 0.9)';
    ctx.font = '900 44px "PingFang TC", "Noto Sans TC", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('機 車', 128, 92);
    ctx.fillText('停等區', 128, 162);
    cache.scooterBox = toTexture(c);
    return cache.scooterBox;
  }

  function createApartmentFacade(seed, baseColor) {
    const key = 'apt3_' + seed + '_' + baseColor;
    if (cache[key]) return cache[key];
    const c = makeCanvas(256, 512);
    const ctx = c.getContext('2d');
    ctx.fillStyle = baseColor || '#2f3745';
    ctx.fillRect(0, 0, 256, 512);

    ctx.strokeStyle = 'rgba(0,0,0,0.22)';
    ctx.lineWidth = 1;
    for (let y = 0; y < 512; y += 16) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(256, y); ctx.stroke();
    }
    for (let x = 0; x < 256; x += 32) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, 512); ctx.stroke();
    }
    // Rain staining
    ctx.fillStyle = 'rgba(0,0,0,0.16)';
    for (let i = 0; i < 10; i++) {
      ctx.fillRect(((seed * 31 + i * 27) % 240) + 4, 0, 5, 80 + ((i * 41) % 170));
    }

    for (let f = 0; f < 4; f++) {
      const wy = 24 + f * 120;
      ctx.fillStyle = 'rgba(12,16,24,0.72)';
      ctx.fillRect(0, wy + 82, 256, 12);
      for (let col = 0; col < 3; col++) {
        const wx = 18 + col * 80;
        const hash = Math.sin(seed * 91.3 + f * 17.7 + col * 43.1) * 10000;
        const r = hash - Math.floor(hash);
        ctx.fillStyle = '#0c111a';
        ctx.fillRect(wx - 3, wy - 3, 62, 68);
        if (r > 0.48) {
          const warm = r > 0.72 ? '#ffd28a' : '#d2e9ff';
          const g = ctx.createLinearGradient(wx, wy, wx, wy + 62);
          g.addColorStop(0, warm);
          g.addColorStop(1, r > 0.72 ? '#cf8236' : '#6c92bd');
          ctx.fillStyle = g;
          ctx.fillRect(wx, wy, 56, 62);
          ctx.fillStyle = 'rgba(20, 25, 36, 0.32)';
          ctx.fillRect(wx, wy, 12, 62);
          ctx.fillRect(wx + 44, wy, 12, 62);
        } else {
          ctx.fillStyle = '#141d2b';
          ctx.fillRect(wx, wy, 56, 62);
          ctx.fillStyle = 'rgba(120, 165, 220, 0.14)';
          ctx.fillRect(wx + 4, wy + 4, 20, 54);
        }
        ctx.strokeStyle = 'rgba(18, 22, 30, 0.75)';
        ctx.lineWidth = 2;
        for (let gx = wx + 8; gx < wx + 54; gx += 10) {
          ctx.beginPath(); ctx.moveTo(gx, wy); ctx.lineTo(gx, wy + 62); ctx.stroke();
        }
        ctx.beginPath(); ctx.moveTo(wx, wy + 31); ctx.lineTo(wx + 56, wy + 31); ctx.stroke();
        if (r > 0.6 && col < 2) {
          ctx.fillStyle = '#8b95a3';
          ctx.fillRect(wx + 58, wy + 42, 18, 22);
          ctx.fillStyle = '#252c36';
          ctx.beginPath(); ctx.arc(wx + 66, wy + 53, 6, 0, Math.PI * 2); ctx.fill();
        }
      }
    }
    const tex = toTexture(c);
    cache[key] = tex;
    return tex;
  }

  function getGlassCurtainTexture(tintWarm) {
    const key = 'glass_' + (tintWarm ? 'warm' : 'cool');
    if (cache[key]) return cache[key];
    const c = makeCanvas(256, 128);
    const ctx = c.getContext('2d');
    const g = ctx.createLinearGradient(0, 0, 0, 128);
    if (tintWarm) {
      g.addColorStop(0, '#5a4a36');
      g.addColorStop(0.5, '#d9a45e');
      g.addColorStop(1, '#ffebb8');
    } else {
      g.addColorStop(0, '#1a3250');
      g.addColorStop(0.55, '#3f76ad');
      g.addColorStop(1, '#94d0ff');
    }
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 128);
    ctx.strokeStyle = '#121a26';
    ctx.lineWidth = 4;
    for (let x = 0; x <= 256; x += 32) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, 128); ctx.stroke();
    }
    ctx.beginPath(); ctx.moveTo(0, 64); ctx.lineTo(256, 64); ctx.stroke();
    const tex = toTexture(c, 3, 1);
    cache[key] = tex;
    return tex;
  }

  function getBusLedTexture() {
    if (cache.busLed) return cache.busLed;
    const c = makeCanvas(256, 64);
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#090909';
    ctx.fillRect(0, 0, 256, 64);
    ctx.fillStyle = '#ff9d2e';
    ctx.font = '900 34px "PingFang TC", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('299  新莊 ⇄ 台北', 128, 34);
    cache.busLed = toTexture(c);
    return cache.busLed;
  }

  return {
    getGlowTexture,
    getMoonTexture,
    getCloudTexture,
    getPuddleTexture,
    getSnowGroundTexture,
    createOrganicHeadTexture,
    createParkaWrapTexture,
    createScarfTexture,
    createJeansTexture,
    createBackpackTexture,
    getRoadAsphaltMaps,
    getSidewalkTexture,
    getTactilePavingTexture,
    getParkGrassTexture,
    getConcreteTexture,
    getBarkTexture,
    getTennisCourtTexture,
    getChainLinkTexture,
    getBasketballCourtTexture,
    getTrackFieldTexture,
    getLicensePlateTexture,
    getTaipowerBoxTexture,
    getBusSideTexture,
    createSignTexture,
    createShopWindowTexture,
    getScooterBoxTexture,
    createApartmentFacade,
    getGlassCurtainTexture,
    getBusLedTexture,
  };
})();
