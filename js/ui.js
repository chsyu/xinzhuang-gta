// Minimalist Edge-Anchored HUD, Street Minimap, Full Street Plan & Walk Checklist
window.XZ = window.XZ || {};

XZ.createUI = function (world, player, traffic, audio, weather) {
  const cfg = XZ.CONFIG;

  const hudEl = document.getElementById('hud');
  const vignetteEl = document.getElementById('screen-vignette');
  const streetNameEl = document.getElementById('street-name');
  const clockEl = document.getElementById('hud-clock');
  const hudTempEl = document.getElementById('hud-temp');
  const hudWeatherLabelEl = document.getElementById('hud-weather-label');
  const phoneTimeEl = document.getElementById('phone-time');
  const phoneWeatherSummaryEl = document.getElementById('phone-weather-summary');
  const startWeatherMetaEl = document.getElementById('start-weather-meta');
  const weatherPanelStatusEl = document.getElementById('weather-panel-status');
  const moneyEl = document.getElementById('hud-money');
  const discCountEl = document.getElementById('hud-discoveries');
  const barWarmth = document.getElementById('bar-warmth');
  const valWarmth = document.getElementById('val-warmth');
  const barDryness = document.getElementById('bar-dryness');
  const valDryness = document.getElementById('val-dryness');
  const shelterLine = document.getElementById('pill-shelter');
  const shelterText = document.getElementById('shelter-text');
  const lblUmbrella = document.getElementById('lbl-umbrella');
  const btnRun = document.getElementById('btn-run');
  const lblRun = document.getElementById('lbl-run');
  const holdingEl = document.getElementById('holding-item');
  const holdingName = document.getElementById('holding-name');
  const interactPrompt = document.getElementById('interact-prompt');
  const interactText = document.getElementById('interact-text');
  const monologueBox = document.getElementById('monologue-box');
  const monologueText = document.getElementById('monologue-text');
  const discBanner = document.getElementById('discovery-banner');
  const discTitle = document.getElementById('disc-title');
  const discSub = document.getElementById('disc-sub');
  const radioNow = document.getElementById('radio-now-playing');
  const photoHint = document.getElementById('photo-mode-hint');
  const miniHeadingEl = document.getElementById('minimap-heading');

  const mapModal = document.getElementById('map-modal');
  const phoneModal = document.getElementById('phone-modal');
  const weatherModal = document.getElementById('weather-modal');
  const dialogModal = document.getElementById('dialog-modal');
  const dialogKicker = document.getElementById('dialog-kicker');
  const dialogTitle = document.getElementById('dialog-title');
  const dialogChatLog = document.getElementById('dialog-chat-log');
  const dialogWallet = document.getElementById('dialog-wallet');
  const dialogStatusNote = document.getElementById('dialog-status-note');
  const dialogOptions = document.getElementById('dialog-options');
  const dialogInputForm = document.getElementById('dialog-input-form');
  const dialogInput = document.getElementById('dialog-input');
  const phoneChecklist = document.getElementById('phone-checklist');
  const phoneDiscCount = document.getElementById('phone-disc-count');
  let onDialogCloseCb = null;
  let onDialogSendCb = null;

  function appendChatMsg(speaker, text, isPlayer) {
    if (!dialogChatLog) return;
    const div = document.createElement('div');
    div.className = 'chat-msg' + (isPlayer ? ' player' : '');
    const sp = document.createElement('span');
    sp.className = 'chat-speaker';
    sp.textContent = speaker;
    const body = document.createElement('span');
    body.textContent = text;
    div.appendChild(sp);
    div.appendChild(body);
    dialogChatLog.appendChild(div);
    dialogChatLog.scrollTop = dialogChatLog.scrollHeight;
  }

  if (dialogInputForm) {
    dialogInputForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const val = dialogInput ? dialogInput.value.trim() : '';
      if (!val || !onDialogSendCb) return;
      dialogInput.value = '';
      onDialogSendCb(val);
    });
  }

  // Weather slider elements
  const slRain = document.getElementById('sl-rain');
  const slSnow = document.getElementById('sl-snow');
  const slWind = document.getElementById('sl-wind');
  const slLightning = document.getElementById('sl-lightning');
  const slFog = document.getElementById('sl-fog');
  const slTemp = document.getElementById('sl-temp');
  const valSlRain = document.getElementById('val-sl-rain');
  const valSlSnow = document.getElementById('val-sl-snow');
  const valSlWind = document.getElementById('val-sl-wind');
  const valSlLightning = document.getElementById('val-sl-lightning');
  const valSlFog = document.getElementById('val-sl-fog');
  const valSlTemp = document.getElementById('val-sl-temp');

  const miniCanvas = document.getElementById('minimap');
  const miniCtx = miniCanvas.getContext('2d');
  const miniNorthEl = document.getElementById('minimap-north');
  const fullCanvas = document.getElementById('fullmap');
  const fullCtx = fullCanvas.getContext('2d');

  let monologueTimer = 0;
  let bannerTimer = 0;
  let photoMode = false;
  let gameMinutes = 20 * 60 + 25;

  XZ.uiModalOpen = false;

  function showMonologue(text, duration) {
    monologueText.textContent = text;
    monologueBox.classList.remove('hidden');
    monologueTimer = duration || 6.5;
  }

  function showDiscoveryBanner(disc) {
    discTitle.textContent = disc.name;
    discSub.textContent = disc.subtitle;
    discBanner.classList.remove('hidden');
    bannerTimer = 5.2;
    showMonologue(disc.thought, 7.5);
    refreshPhoneChecklist();
  }

  function refreshPhoneChecklist() {
    const total = cfg.discoveries.length;
    const count = player.state.discovered.size;
    discCountEl.textContent = `${count} / ${total}`;
    phoneDiscCount.textContent = `${count} / ${total}`;

    phoneChecklist.innerHTML = '';
    cfg.discoveries.forEach((d) => {
      const done = player.state.discovered.has(d.id);
      const row = document.createElement('div');
      row.className = 'check-item' + (done ? ' done' : '');
      row.innerHTML = `<span class="ci-mark">${done ? '✓' : '·'}</span><span>${d.name}</span><span class="ci-road">${d.road}</span>`;
      phoneChecklist.appendChild(row);
    });
  }

  function syncModalFlag() {
    XZ.uiModalOpen =
      !mapModal.classList.contains('hidden') ||
      !phoneModal.classList.contains('hidden') ||
      !weatherModal.classList.contains('hidden') ||
      (dialogModal && !dialogModal.classList.contains('hidden'));
  }

  function closeDialog() {
    if (!dialogModal) return;
    dialogModal.classList.add('hidden');
    onDialogSendCb = null;
    if (dialogInputForm) dialogInputForm.classList.add('hidden');
    if (dialogInput) dialogInput.blur();
    if (onDialogCloseCb) {
      const cb = onDialogCloseCb;
      onDialogCloseCb = null;
      cb();
    }
    syncModalFlag();
  }

  function openShopDialog(shopData, handlers) {
    if (!dialogModal) return;
    mapModal.classList.add('hidden');
    phoneModal.classList.add('hidden');
    weatherModal.classList.add('hidden');
    if (document.pointerLockElement) document.exitPointerLock();

    onDialogCloseCb = (handlers && handlers.onClose) || null;
    onDialogSendCb = null;
    if (dialogInputForm) dialogInputForm.classList.add('hidden');

    dialogKicker.textContent = `${shopData.category} · 店內互動`;
    dialogTitle.textContent = `${shopData.name} — ${shopData.clerkTitle} ${shopData.clerkName}`;
    if (dialogChatLog) dialogChatLog.innerHTML = '';
    appendChatMsg(`${shopData.clerkTitle} ${shopData.clerkName}`, `「${shopData.greeting}」`, false);
    dialogWallet.textContent = `目前零錢：NT$ ${player.state.money}`;
    dialogStatusNote.textContent = `體溫 ${Math.round(player.state.warmth)}% · 乾爽 ${Math.round(player.state.dryness)}%`;

    let chatIdx = 0;
    function renderMenu() {
      dialogWallet.textContent = `目前零錢：NT$ ${player.state.money}`;
      dialogStatusNote.textContent = `體溫 ${Math.round(player.state.warmth)}% · 乾爽 ${Math.round(player.state.dryness)}%`;
      dialogOptions.innerHTML = '';

      (shopData.menu || []).forEach((item) => {
        const btn = document.createElement('button');
        btn.className = 'dialog-opt-btn';
        const priceStr = item.cost > 0 ? `NT$ ${item.cost}` : '免費服務';
        btn.innerHTML = `<span>${item.label}</span><span class="dialog-opt-price ${item.cost === 0 ? 'free' : ''}">${priceStr}</span>`;
        btn.addEventListener('click', () => {
          appendChatMsg('你', `我要點「${item.label}」`, true);
          const resultMsg = handlers && handlers.onSelectItem ? handlers.onSelectItem(shopData, item) : item.note;
          appendChatMsg(`${shopData.clerkTitle} ${shopData.clerkName}`, resultMsg, false);
          renderMenu();
        });
        dialogOptions.appendChild(btn);
      });

      const chatBtn = document.createElement('button');
      chatBtn.className = 'dialog-opt-btn secondary';
      chatBtn.innerHTML = `<span>跟${shopData.clerkName}聊聊天</span><span class="dialog-opt-price">閒聊</span>`;
      chatBtn.addEventListener('click', () => {
        appendChatMsg('你', '生意好嗎？這附近有什麼好逛的？', true);
        const lines = shopData.chatLines || ['歡迎有空常來新莊運動公園附近逛逛喔！'];
        appendChatMsg(`${shopData.clerkTitle} ${shopData.clerkName}`, `「${lines[chatIdx % lines.length]}」`, false);
        chatIdx++;
      });
      dialogOptions.appendChild(chatBtn);
    }

    renderMenu();
    dialogModal.classList.remove('hidden');
    syncModalFlag();
  }

  function openNpcDialog(npc, weatherState, handlers) {
    if (!dialogModal) return;
    mapModal.classList.add('hidden');
    phoneModal.classList.add('hidden');
    weatherModal.classList.add('hidden');
    if (document.pointerLockElement) document.exitPointerLock();

    onDialogCloseCb = (handlers && handlers.onClose) || null;
    dialogKicker.textContent = `${npc.roleLabel} · 街頭交談`;
    dialogTitle.textContent = npc.displayName;
    dialogWallet.textContent = `目前天氣：${weatherState ? weatherState.name : '晴朗'}`;
    dialogStatusNote.textContent = '可點按鈕或直接輸入文字對話 · ESC 離開';

    let turnCount = 0;
    const npcSpeaker = `${npc.displayName}（${npc.roleLabel}）`;
    const getLine = (idx) => (handlers && handlers.getLine ? handlers.getLine(npc, idx) : '你好啊！');
    const getReply = (text) => (handlers && handlers.getReply ? handlers.getReply(npc, text, turnCount++) : getLine(turnCount++));

    if (dialogChatLog) dialogChatLog.innerHTML = '';
    appendChatMsg(npcSpeaker, `「${getLine(0)}」`, false);

    function sayToNpc(userText) {
      appendChatMsg('你', userText, true);
      const reply = getReply(userText);
      appendChatMsg(npcSpeaker, `「${reply}」`, false);
      if (handlers && handlers.onReplySfx) handlers.onReplySfx();
    }

    onDialogSendCb = sayToNpc;
    if (dialogInputForm) dialogInputForm.classList.remove('hidden');

    dialogOptions.innerHTML = '';

    const greetBtn = document.createElement('button');
    greetBtn.className = 'dialog-opt-btn';
    greetBtn.innerHTML = '<span>打招呼：「晚安！今晚天氣真特別」</span><span class="dialog-opt-price">對話</span>';
    greetBtn.addEventListener('click', () => sayToNpc('晚安！今晚天氣真特別，你也在散步嗎？'));
    dialogOptions.appendChild(greetBtn);

    const recBtn = document.createElement('button');
    recBtn.className = 'dialog-opt-btn';
    recBtn.innerHTML = '<span>問問：「附近有哪間商店可以走進去逛？」</span><span class="dialog-opt-price">在地推薦</span>';
    recBtn.addEventListener('click', () => sayToNpc('請問附近有哪間商店可以走進去逛？'));
    dialogOptions.appendChild(recBtn);

    const stadiumBtn = document.createElement('button');
    stadiumBtn.className = 'dialog-opt-btn';
    stadiumBtn.innerHTML = '<span>問問：「新莊棒球場現在有比賽嗎？」</span><span class="dialog-opt-price">球場情報</span>';
    stadiumBtn.addEventListener('click', () => sayToNpc('新莊棒球場現在有人在打棒球比賽嗎？'));
    dialogOptions.appendChild(stadiumBtn);

    if (npc.role === 'jogger' && handlers && handlers.onJoinTrackJog) {
      const jogBtn = document.createElement('button');
      jogBtn.className = 'dialog-opt-btn';
      jogBtn.innerHTML = '<span>「好啊！一起在田徑場跑幾圈」</span><span class="dialog-opt-price free">加入夜跑</span>';
      jogBtn.addEventListener('click', () => {
        closeDialog();
        handlers.onJoinTrackJog();
      });
      dialogOptions.appendChild(jogBtn);
    }

    if (npc.role === 'stadium' && handlers && handlers.onCheerStadium) {
      const cheerBtn = document.createElement('button');
      cheerBtn.className = 'dialog-opt-btn';
      cheerBtn.innerHTML = '<span>一起為場上球員大聲加油！</span><span class="dialog-opt-price free">加油應援</span>';
      cheerBtn.addEventListener('click', () => {
        handlers.onCheerStadium();
        appendChatMsg('你', '悍將加油！！安打全壘打！', true);
        appendChatMsg(npcSpeaker, '「太棒了！！現場看球就是要這樣吼才過癮啊！」', false);
      });
      dialogOptions.appendChild(cheerBtn);
    }

    dialogModal.classList.remove('hidden');
    syncModalFlag();
  }

  function toggleMap(forceClose) {
    const willOpen = forceClose ? false : mapModal.classList.contains('hidden');
    if (willOpen) {
      phoneModal.classList.add('hidden');
      weatherModal.classList.add('hidden');
      mapModal.classList.remove('hidden');
      if (document.pointerLockElement) document.exitPointerLock();
      drawFullMap();
    } else {
      mapModal.classList.add('hidden');
    }
    syncModalFlag();
  }

  function togglePhone(forceClose) {
    const willOpen = forceClose ? false : phoneModal.classList.contains('hidden');
    if (willOpen) {
      mapModal.classList.add('hidden');
      weatherModal.classList.add('hidden');
      phoneModal.classList.remove('hidden');
      if (document.pointerLockElement) document.exitPointerLock();
      refreshPhoneChecklist();
    } else {
      phoneModal.classList.add('hidden');
    }
    syncModalFlag();
  }

  function toggleWeather(forceClose) {
    const willOpen = forceClose ? false : weatherModal.classList.contains('hidden');
    const btn = document.getElementById('btn-weather');
    if (willOpen) {
      mapModal.classList.add('hidden');
      phoneModal.classList.add('hidden');
      weatherModal.classList.remove('hidden');
      if (document.pointerLockElement) document.exitPointerLock();
      syncWeatherControls();
    } else {
      weatherModal.classList.add('hidden');
    }
    if (btn) btn.classList.toggle('active', !weatherModal.classList.contains('hidden'));
    syncModalFlag();
  }

  function syncWeatherControls() {
    if (!weather) return;
    const ws = weather.state;
    const rainPct = Math.round(ws.rain * 100);
    const snowPct = Math.round(ws.snow * 100);
    const windPct = Math.round(ws.wind * 100);
    const windBft = Math.round(ws.wind * 12);
    const lightPct = Math.round(ws.lightning * 100);
    const fogPct = Math.round(ws.fog * 100);
    const tempVal = Math.round(ws.temp);

    if (slRain) slRain.value = rainPct;
    if (slSnow) slSnow.value = snowPct;
    if (slWind) slWind.value = windPct;
    if (slLightning) slLightning.value = lightPct;
    if (slFog) slFog.value = fogPct;
    if (slTemp) slTemp.value = tempVal;

    if (valSlRain) valSlRain.textContent = rainPct + '%';
    if (valSlSnow) valSlSnow.textContent = snowPct + '%';
    if (valSlWind) valSlWind.textContent = windBft + ' 級';
    if (valSlLightning) valSlLightning.textContent = lightPct + '%';
    if (valSlFog) valSlFog.textContent = fogPct + '%';
    if (valSlTemp) valSlTemp.textContent = tempVal + '°C';

    if (hudTempEl) hudTempEl.textContent = tempVal + '°C';
    if (hudWeatherLabelEl) hudWeatherLabelEl.textContent = ws.name;
    if (startWeatherMetaEl) startWeatherMetaEl.textContent = `新北市新莊區 · ${tempVal}°C · ${ws.name}`;
    if (weatherPanelStatusEl) weatherPanelStatusEl.textContent = `目前：${ws.name} · ${tempVal}°C · 風力 ${windBft} 級`;
    if (phoneWeatherSummaryEl) phoneWeatherSummaryEl.textContent = `· ${tempVal}°C · ${ws.name} · 風力 ${windBft} 級`;

    // Highlight active preset button across both Start screen and HUD Weather panel
    document.querySelectorAll('.preset-btn').forEach((btn) => {
      btn.classList.toggle('active', btn.getAttribute('data-preset') === ws.presetId);
    });
  }

  function togglePhotoMode() {
    photoMode = !photoMode;
    hudEl.classList.toggle('hidden', photoMode);
    photoHint.classList.toggle('hidden', !photoMode);
  }

  // Convert camYaw to 8-way compass label + degrees (0° = North, 90° = East, 180° = South, 270° = West)
  function formatHeading(camYaw) {
    // camYaw = 0 -> North (-Z), camYaw = -PI/2 -> East (+X), camYaw = +PI/2 -> West (-X)
    const deg = ((-camYaw * 180) / Math.PI % 360 + 360) % 360;
    const dirs = ['北', '東北', '東', '東南', '南', '西南', '西', '西北'];
    const idx = Math.round(deg / 45) % 8;
    return `朝向 ${dirs[idx]} ${String(Math.round(deg)).padStart(3, '0')}°`;
  }

  // ---- Shared Practical Street Map Drawing (Restrained palette matching frontend-design.md) ----
  function drawMapBase(ctx, worldToCanvas) {
    const r = cfg.roads;
    const p = cfg.park;

    // Ground base
    ctx.fillStyle = '#12151a';
    ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);

    // Park greenery (muted slate-green, not neon)
    const pTL = worldToCanvas(p.minX, p.minZ);
    const pBR = worldToCanvas(p.maxX, p.maxZ);
    ctx.fillStyle = '#1b2b22';
    ctx.fillRect(pTL.x, pTL.y, pBR.x - pTL.x, pBR.y - pTL.y);

    // 4 main roads
    ctx.fillStyle = '#292e36';
    const roadHalf = r.halfWidth;
    [r.westX, r.eastX].forEach((rx) => {
      const a = worldToCanvas(rx - roadHalf, -145);
      const b = worldToCanvas(rx + roadHalf, 145);
      ctx.fillRect(a.x, a.y, b.x - a.x, b.y - a.y);
    });
    [r.northZ, r.southZ].forEach((rz) => {
      const a = worldToCanvas(-165, rz - roadHalf);
      const b = worldToCanvas(165, rz + roadHalf);
      ctx.fillRect(a.x, a.y, b.x - a.x, b.y - a.y);
    });

    // Buildings, Stadiums & Scenic Lake
    world.mapBuildings.forEach((b) => {
      ctx.fillStyle = b.color || '#222831';
      if (b.type === 'rect') {
        const tl = worldToCanvas(b.x, b.z);
        const br = worldToCanvas(b.x + b.w, b.z + b.h);
        ctx.fillRect(tl.x, tl.y, br.x - tl.x, br.y - tl.y);
      } else if (b.type === 'circle') {
        const c = worldToCanvas(b.x, b.z);
        const edge = worldToCanvas(b.x + b.r, b.z);
        ctx.beginPath();
        ctx.arc(c.x, c.y, Math.abs(edge.x - c.x), 0, Math.PI * 2);
        ctx.fill();
      } else if (b.type === 'ellipse') {
        const c = worldToCanvas(b.x, b.z);
        const ex = worldToCanvas(b.x + b.rx, b.z);
        const ez = worldToCanvas(b.x, b.z + b.rz);
        ctx.beginPath();
        ctx.ellipse(c.x, c.y, Math.abs(ex.x - c.x), Math.abs(ez.y - c.y), 0, 0, Math.PI * 2);
        ctx.fill();
      }
    });

    // Wooden bridge over lake
    const brA = worldToCanvas(world.bridgeInfo.x - 2.2, world.bridgeInfo.zMin);
    const brB = worldToCanvas(world.bridgeInfo.x + 2.2, world.bridgeInfo.zMax);
    ctx.fillStyle = '#7c5d42';
    ctx.fillRect(brA.x, brA.y, brB.x - brA.x, brB.y - brA.y);

    // Interactive shops & walk-in doorways (amber highlight for the 10 walk-in shops!)
    world.interactables.forEach((it) => {
      const pt = worldToCanvas(it.x, it.z);
      ctx.fillStyle = it.actionType === 'shop_clerk' ? '#d9822b' : '#c9a87c';
      const sz = it.actionType === 'shop_clerk' ? 6 : 4.5;
      ctx.fillRect(pt.x - sz / 2, pt.y - sz / 2, sz, sz);
    });

    // Moving traffic (subtle neutral slate)
    traffic.vehicles.forEach((v) => {
      const pt = worldToCanvas(v.mesh.position.x, v.mesh.position.z);
      ctx.fillStyle = v.type === 'bus' ? '#b8c0cc' : '#7f8896';
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, v.type === 'bus' ? 3.2 : 2.1, 0, Math.PI * 2);
      ctx.fill();
    });
  }

  // ---- Rotating Rectangular Minimap ----
  function drawMinimap() {
    const w = miniCanvas.width;
    const h = miniCanvas.height;
    const scale = 1.0;
    const st = player.state;

    miniCtx.save();
    miniCtx.clearRect(0, 0, w, h);
    miniCtx.fillStyle = '#12151a';
    miniCtx.fillRect(0, 0, w, h);

    miniCtx.translate(w / 2, h / 2);
    miniCtx.rotate(st.camYaw);
    miniCtx.translate(-w / 2, -h / 2);

    const worldToMini = (wx, wz) => ({
      x: w / 2 + (wx - st.x) * scale,
      y: h / 2 + (wz - st.z) * scale,
    });

    drawMapBase(miniCtx, worldToMini);

    // Footprints: Amber = undiscovered, Road-sign green = discovered
    cfg.discoveries.forEach((d) => {
      const pt = worldToMini(d.x, d.z);
      miniCtx.fillStyle = st.discovered.has(d.id) ? '#4d7c5d' : '#d9822b';
      miniCtx.beginPath();
      miniCtx.arc(pt.x, pt.y, 3.6, 0, Math.PI * 2);
      miniCtx.fill();
    });

    miniCtx.restore();

    // Orbiting North indicator pinned cleanly inside the square perimeter
    if (miniNorthEl) {
      const northAngle = -Math.PI / 2 + st.camYaw;
      const rEdge = 82;
      const nx = w / 2 + Math.cos(northAngle) * rEdge;
      const ny = h / 2 + Math.sin(northAngle) * rEdge;
      miniNorthEl.style.left = nx + 'px';
      miniNorthEl.style.top = ny + 'px';
      miniNorthEl.style.transform = 'translate(-50%, -50%)';
    }

    // Crisp center player arrow (off-white, no neon blur)
    miniCtx.save();
    miniCtx.translate(w / 2, h / 2);
    miniCtx.fillStyle = '#f2f1ec';
    miniCtx.beginPath();
    miniCtx.moveTo(0, -8);
    miniCtx.lineTo(5.5, 7);
    miniCtx.lineTo(0, 4);
    miniCtx.lineTo(-5.5, 7);
    miniCtx.closePath();
    miniCtx.fill();
    miniCtx.restore();
  }

  // ---- Full Interactive Street Map (M) ----
  function drawFullMap() {
    const w = fullCanvas.width;
    const h = fullCanvas.height;
    const scale = 1.95;
    const st = player.state;

    const worldToFull = (wx, wz) => ({
      x: w / 2 + wx * scale,
      y: h / 2 + wz * scale,
    });

    drawMapBase(fullCtx, worldToFull);

    // Road Labels
    fullCtx.font = '600 13px "PingFang TC", "Noto Sans TC", sans-serif';
    fullCtx.fillStyle = '#d7d8d4';
    fullCtx.textAlign = 'center';
    fullCtx.textBaseline = 'middle';

    const nPos = worldToFull(0, cfg.roads.northZ);
    fullCtx.fillText('復興路一段（珍品鴨肉 / 霸味薑母鴨 / 狂一鍋）', nPos.x, nPos.y);
    const sPos = worldToFull(0, cfg.roads.southZ);
    fullCtx.fillText('公園路（永和豆漿 / 福隆一嘉便當 / 24H 自助洗衣）', sPos.x, sPos.y);

    fullCtx.save();
    const wPos = worldToFull(cfg.roads.westX, 0);
    fullCtx.translate(wPos.x, wPos.y);
    fullCtx.rotate(-Math.PI / 2);
    fullCtx.fillText('和興街（新莊棒球場大門 / 熱豆花 / 躲雨橘貓）', 0, 0);
    fullCtx.restore();

    fullCtx.save();
    const ePos = worldToFull(cfg.roads.eastX, 0);
    fullCtx.translate(ePos.x, ePos.y);
    fullCtx.rotate(Math.PI / 2);
    fullCtx.fillText('中華路一段（忠將蔥蔬餅 / 麥當當 / 往捷運新莊站）', 0, 0);
    fullCtx.restore();

    // Park Landmark Labels
    fullCtx.font = '700 13px "PingFang TC", sans-serif';
    fullCtx.fillStyle = '#f2f1ec';
    world.mapBuildings.forEach((b) => {
      if (!b.label) return;
      const cx = b.type === 'rect' ? b.x + b.w / 2 : b.x;
      const cz = b.type === 'rect' ? b.z + b.h / 2 : b.z;
      const pt = worldToFull(cx, cz);
      fullCtx.fillText(b.label, pt.x, pt.y);
    });

    // Discovery Markers
    cfg.discoveries.forEach((d) => {
      const pt = worldToFull(d.x, d.z);
      const done = st.discovered.has(d.id);
      fullCtx.fillStyle = done ? '#4d7c5d' : '#d9822b';
      fullCtx.beginPath();
      fullCtx.arc(pt.x, pt.y, 5, 0, Math.PI * 2);
      fullCtx.fill();
    });

    // Player Marker & Facing Cone
    const pp = worldToFull(st.x, st.z);
    fullCtx.save();
    fullCtx.translate(pp.x, pp.y);
    fullCtx.rotate(-st.camYaw);
    fullCtx.fillStyle = 'rgba(242, 241, 236, 0.2)';
    fullCtx.beginPath();
    fullCtx.moveTo(0, 0);
    fullCtx.arc(0, 0, 26, -Math.PI / 2 - 0.42, -Math.PI / 2 + 0.42);
    fullCtx.closePath();
    fullCtx.fill();

    fullCtx.fillStyle = '#f2f1ec';
    fullCtx.beginPath();
    fullCtx.arc(0, 0, 5.5, 0, Math.PI * 2);
    fullCtx.fill();
    fullCtx.restore();
  }

  function bindButtons(actions) {
    document.getElementById('btn-run').addEventListener('click', (e) => {
      e.currentTarget.blur();
      actions.toggleRun();
    });
    document.getElementById('btn-weather').addEventListener('click', () => toggleWeather());
    document.getElementById('btn-umbrella').addEventListener('click', actions.toggleUmbrella);
    document.getElementById('btn-align').addEventListener('click', actions.alignStreet);
    document.getElementById('btn-radio').addEventListener('click', actions.toggleRadio);
    document.getElementById('btn-camera').addEventListener('click', actions.cycleCamera);
    document.getElementById('btn-map').addEventListener('click', () => toggleMap());
    document.getElementById('btn-phone').addEventListener('click', () => togglePhone());
    document.getElementById('btn-hide-hud').addEventListener('click', togglePhotoMode);
    document.getElementById('btn-close-map').addEventListener('click', () => toggleMap(true));
    document.getElementById('phone-btn-close').addEventListener('click', () => togglePhone(true));
    document.getElementById('weather-btn-close').addEventListener('click', () => toggleWeather(true));
    const dlgClose = document.getElementById('dialog-btn-close');
    if (dlgClose) dlgClose.addEventListener('click', closeDialog);
    if (interactPrompt && actions.interact) {
      interactPrompt.addEventListener('click', (e) => {
        e.stopPropagation();
        actions.interact();
      });
    }
    document.getElementById('phone-btn-radio').addEventListener('click', actions.toggleRadio);
    document.getElementById('phone-btn-umbrella').addEventListener('click', actions.toggleUmbrella);
    document.getElementById('btn-test-lightning').addEventListener('click', actions.triggerLightning);

    // Preset buttons (both Start screen & Live Weather panel)
    document.querySelectorAll('.preset-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-preset');
        actions.selectWeatherPreset(id);
        syncWeatherControls();
      });
    });

    // Free real-time weather sliders
    const bindSlider = (el, key, scale) => {
      if (!el) return;
      el.addEventListener('input', () => {
        const v = Number(el.value) * scale;
        actions.setWeatherParam(key, v);
        syncWeatherControls();
      });
    };
    bindSlider(slRain, 'rain', 0.01);
    bindSlider(slSnow, 'snow', 0.01);
    bindSlider(slWind, 'wind', 0.01);
    bindSlider(slLightning, 'lightning', 0.01);
    bindSlider(slFog, 'fog', 0.01);
    bindSlider(slTemp, 'temp', 1);
  }

  function updateRadioIndicator(on) {
    radioNow.classList.toggle('hidden', !on);
    document.getElementById('btn-radio').classList.toggle('active', on);
  }

  function update(dt) {
    const st = player.state;

    gameMinutes = (gameMinutes + (dt / 60) * 2) % (24 * 60);
    const hh = String(Math.floor(gameMinutes / 60)).padStart(2, '0');
    const mm = String(Math.floor(gameMinutes % 60)).padStart(2, '0');
    const timeStr = `${hh}:${mm}`;
    clockEl.textContent = timeStr;
    phoneTimeEl.textContent = timeStr;

    streetNameEl.textContent = XZ.getLocationLabel(st.x, st.z, st.inShelter, st.shelterLabel);
    moneyEl.textContent = `NT$ ${st.money}`;

    const wPct = Math.round(st.warmth);
    const dPct = Math.round(st.dryness);
    barWarmth.style.width = wPct + '%';
    barWarmth.classList.toggle('low', st.warmth < 40);
    valWarmth.textContent = wPct + '%';
    barDryness.style.width = dPct + '%';
    valDryness.textContent = dPct + '%';

    vignetteEl.classList.toggle('chilly', st.warmth < 40);

    // State line & dynamic umbrella / run verbs
    if (lblUmbrella) lblUmbrella.textContent = st.umbrellaOpen ? '收傘' : '撐傘';
    if (lblRun) lblRun.textContent = st.runMode || st.trackJogging ? '跑步中' : '跑步';
    if (btnRun) btnRun.classList.toggle('active', Boolean(st.runMode || st.trackJogging));

    const ws = weather ? weather.state : { rain: 0.3, snow: 0, wind: 0.3 };
    shelterLine.classList.remove('is-shelter', 'is-wet');
    if (st.trackJogging) {
      shelterLine.classList.add('is-shelter');
      shelterText.textContent = `田徑場夜跑跟跑中 · 已完成 ${st.trackLaps} 圈`;
    } else if (st.inShelter) {
      shelterLine.classList.add('is-shelter');
      shelterText.textContent = `避雨遮風 · ${st.shelterLabel || '騎樓下'}`;
    } else if (st.isRunning) {
      shelterText.textContent = ws.rain > 0.08 ? '雨中慢跑中' : '夜跑慢跑中';
    } else if (ws.rain <= 0.02 && ws.snow <= 0.02) {
      shelterText.textContent = ws.wind > 0.65 ? '強風夜色漫步' : '晴朗夜色漫步';
    } else if (ws.snow > 0.15 && ws.rain <= 0.05) {
      shelterText.textContent = st.umbrellaOpen ? '撐傘賞雪中' : '雪中漫步';
    } else if (st.umbrellaOpen) {
      shelterText.textContent = ws.wind > 0.72 ? '強風中緊握透明傘' : '撐傘漫步中';
    } else {
      shelterLine.classList.add('is-wet');
      shelterText.textContent = ws.rain > 0.7 ? '大雨中未撐傘' : '未撐傘 · 淋雨中';
    }

    if (st.holdingItem) {
      holdingEl.classList.remove('hidden');
      holdingName.textContent = st.holdingItem.name;
    } else {
      holdingEl.classList.add('hidden');
    }

    if (st.nearestInteractable && !XZ.uiModalOpen) {
      interactPrompt.classList.remove('hidden');
      if (st.nearestInteractable.actionType === 'track_jog') {
        interactText.textContent = st.trackJogging
          ? '結束田徑場跟跑（或直接按方向鍵離開跑道）'
          : st.nearestInteractable.prompt;
      } else {
        interactText.textContent = st.nearestInteractable.prompt;
      }
    } else {
      interactPrompt.classList.add('hidden');
    }

    if (miniHeadingEl) {
      miniHeadingEl.textContent = formatHeading(st.camYaw);
    }

    if (monologueTimer > 0) {
      monologueTimer -= dt;
      if (monologueTimer <= 0) monologueBox.classList.add('hidden');
    }
    if (bannerTimer > 0) {
      bannerTimer -= dt;
      if (bannerTimer <= 0) discBanner.classList.add('hidden');
    }

    drawMinimap();
    if (!mapModal.classList.contains('hidden')) {
      drawFullMap();
    }
  }

  refreshPhoneChecklist();
  syncWeatherControls();

  return {
    hudEl,
    showMonologue,
    showDiscoveryBanner,
    openShopDialog,
    openNpcDialog,
    closeDialog,
    toggleMap,
    togglePhone,
    toggleWeather,
    togglePhotoMode,
    syncWeatherControls,
    bindButtons,
    updateRadioIndicator,
    update,
  };
};
