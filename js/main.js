// Main Entry Point — Xinzhuang Rainy Night Open-World Web Game
(function () {
  function boot() {
    if (typeof THREE === 'undefined') {
      document.getElementById('start-screen').classList.add('hidden');
      document.getElementById('load-error').classList.remove('hidden');
      return;
    }

    const container = document.getElementById('game-container');
    const scene = new THREE.Scene();

    const camera = new THREE.PerspectiveCamera(
      58,
      window.innerWidth / window.innerHeight,
      0.15,
      360
    );

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.outputEncoding = THREE.sRGBEncoding;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    container.appendChild(renderer.domElement);

    // Initialize World, Weather, Traffic, Living NPCs, Player, Audio, UI
    const world = XZ.createWorld(scene);
    const weather = XZ.createWeather(scene, world);
    const traffic = XZ.createTraffic(scene, world);
    const npcs = XZ.createNPCs(scene, world);
    const player = XZ.createPlayer(scene, camera, world);
    const audio = XZ.createAudio();
    const ui = XZ.createUI(world, player, traffic, audio, weather);

    player.bindMouse(renderer.domElement);

    let started = false;
    let ambientThoughtTimer = 26;
    let ambientThoughtIdx = 0;

    // ---- Shared Actions ----
    function handleInteract() {
      const it = player.state.nearestInteractable;
      if (!it || XZ.uiModalOpen) return;

      if (it.actionType === 'track_jog') {
        const jogging = player.toggleTrackJog();
        audio.playSoftChime(true);
        ui.showMonologue(
          jogging
            ? '收起雨傘踏進新莊田徑場紅土跑道，跟著大家一起逆時針夜跑！滑鼠可自由環顧四周，按方向鍵或再按 F 隨時離開。'
            : `慢下腳步結束田徑場夜跑（共完成 ${player.state.trackLaps} 圈），微風吹在額頭上很舒暢。`,
          6.0
        );
        return;
      }

      if (it.actionType === 'shop_clerk' && it.shopData) {
        if (it.shopData.sfx === '711') audio.play711Chime();
        else audio.playSoftChime(true);

        ui.openShopDialog(it.shopData, {
          onSelectItem: (shopData, item) => {
            if (item.cost > 0 && player.state.money < item.cost) {
              return `摸了摸口袋只剩 NT$ ${player.state.money}，不夠買「${item.label}」（需要 NT$ ${item.cost}）喔！`;
            }
            if (item.cost > 0) player.state.money -= item.cost;
            if (item.warmth) player.state.warmth = Math.min(100, player.state.warmth + item.warmth);
            if (item.dryness) player.state.dryness = Math.min(100, player.state.dryness + item.dryness);
            if (item.itemName) {
              player.state.holdingItem = { name: item.itemName, timer: 45 };
            }
            audio.playSoftChime(true);

            // Special mini-games inside 台灣彩券 & 寶島眼鏡!
            if (item.special === 'scratch_lottery') {
              const prizes = [0, 0, 50, 100, 200, 300, 500];
              const win = prizes[Math.floor(Math.random() * prizes.length)];
              if (win > 0) {
                player.state.money += win;
                return `太幸運了！！刮開銀漆竟然中了 NT$ ${win}！麗華姐笑得合不攏嘴立刻幫你換成現金（目前零錢 NT$ ${player.state.money}）！`;
              }
              return '刮開銀漆差一個號碼就連線了！「沒關係，做公益積福氣，下次一定中大獎！」麗華姐親切笑著說。';
            }
            if (item.special === 'lotto_quick') {
              const nums = [];
              while (nums.length < 6) {
                const n = String(1 + Math.floor(Math.random() * 49)).padStart(2, '0');
                if (nums.indexOf(n) === -1) nums.push(n);
              }
              return `電腦選號印出來了：【${nums.sort().join(' · ')}】！把彩券小心收進外套內袋。`;
            }
            if (item.special === 'sports_bet') {
              return '買了一張富邦悍將主場獨贏運彩！現在直接走去和興街進新莊棒球場幫悍將加油吧！';
            }
            if (item.special === 'eye_exam') {
              return '「右、上、左、下！」林師傅點點頭說你的視力 1.0 非常清晰，順便送你一張新莊街坊折價券！';
            }
            return item.note || `已購買「${item.label}」！`;
          },
        });
        return;
      }

      if (it.actionType === 'npc_talk' && it.npc) {
        audio.playSoftChime(true);
        npcs.setTalkingNpc(it.npc, player.state.x, player.state.z);
        ui.openNpcDialog(it.npc, weather.state, {
          getLine: (npc, idx) => npcs.getDialogueForNPC(npc, weather.state, idx),
          getReply: (npc, text, turn) => npcs.getReplyForMessage(npc, text, weather.state, turn),
          onReplySfx: () => audio.playSoftChime(false),
          onJoinTrackJog: () => {
            if (!player.state.trackJogging) player.toggleTrackJog();
            ui.showMonologue('跟跑友擊掌後直接加入新莊田徑場紅土跑道夜跑！', 5.0);
          },
          onCheerStadium: () => {
            audio.playSoftChime(true);
            player.state.warmth = Math.min(100, player.state.warmth + 10);
          },
          onClose: () => {
            npcs.setTalkingNpc(null);
          },
        });
        return;
      }

      if (it.cost && player.state.money < it.cost) {
        ui.showMonologue(`摸了摸口袋只剩 NT$ ${player.state.money}，今晚還是先省點花吧。`, 4.5);
        return;
      }
      if (it.cost) {
        player.state.money -= it.cost;
      }
      if (it.warmthDelta) {
        player.state.warmth = Math.min(100, player.state.warmth + it.warmthDelta);
      }
      if (it.drynessDelta) {
        player.state.dryness = Math.min(100, player.state.dryness + it.drynessDelta);
      }
      if (it.itemName) {
        player.state.holdingItem = {
          name: it.itemName,
          icon: it.itemIcon || '☕',
          timer: 42,
        };
      }

      if (it.sfx === '711') audio.play711Chime();
      else if (it.sfx === 'cat') audio.playCatMeow();
      else audio.playSoftChime(true);

      if (it.thought) {
        ui.showMonologue(it.thought, 7.5);
      }
    }

    const actions = {
      interact: handleInteract,
      toggleRun() {
        const on = player.toggleRunMode();
        ui.showMonologue(
          on
            ? '已切換為慢跑模式：按 W / ↑ 即可跑步，運動也會讓身體慢慢暖起來。'
            : '已切回輕鬆漫步模式。',
          3.2
        );
      },
      toggleUmbrella() {
        const open = player.toggleUmbrella();
        audio.playUmbrellaToggle(open);
        ui.showMonologue(
          open
            ? '撐開超商透明傘，雨點立刻劈哩啪啦地打在傘面上。'
            : '收起透明傘，冰涼的細雨落在臉頰與外套領口上。',
          3.8
        );
      },
      alignStreet() {
        player.alignToStreet();
        ui.showMonologue('已將前進方向對齊目前道路。', 2.2);
      },
      toggleRadio() {
        const on = audio.toggleRadio();
        ui.updateRadioIndicator(on);
        ui.showMonologue(
          on
            ? '戴上耳機打開 89.9 FM 雨夜電台，柔和的電鋼琴聲混進雨聲裡。'
            : '關掉耳機音樂，只留下新莊夜晚的雨聲與車流聲。',
          4.0
        );
      },
      cycleCamera() {
        const mode = player.cycleCameraMode();
        const names = ['第三人稱街景視角', '近距離電影視角', '第一人稱撐傘視角'];
        ui.showMonologue(`切換視角：${names[mode]}`, 2.6);
      },
      selectWeatherPreset(id) {
        const ws = weather.applyPreset(id);
        // Auto fold umbrella in clear weather, auto open when switching into heavy rain/typhoon!
        if (id === 'clear' && player.state.umbrellaOpen) {
          player.toggleUmbrella();
        } else if ((id === 'thunderstorm' || id === 'downpour' || id === 'typhoon') && !player.state.umbrellaOpen) {
          player.toggleUmbrella();
        }
        if (started) {
          const notes = {
            clear: '雲層散去，抬頭看得見新莊夜空裡的星光與微風。',
            drizzle: '細細的冬雨落了下來，柏油路面慢慢泛起反光。',
            thunderstorm: '遠方天空劃過閃電，雷聲在運動公園上空轟隆滾過。',
            downpour: '雨勢瞬間變成傾盆豪雨，傘面被敲得劈哩啪啦作響。',
            snow: '霸王級寒流來襲，細白的雪花在新莊路燈與招牌下紛飛。',
            typhoon: '強風豪雨橫掃街道，路樹劇烈搖晃，快找個騎樓避風吧！',
          };
          ui.showMonologue(notes[id] || `已切換天氣：${ws.name}`, 5.2);
          if (id === 'thunderstorm' || id === 'typhoon') {
            weather.triggerLightning(player.state, (intensity) => audio.playThunder(intensity));
          }
        }
      },
      setWeatherParam(key, val) {
        weather.setParam(key, val);
      },
      triggerLightning() {
        audio.init();
        weather.triggerLightning(player.state, (intensity) => audio.playThunder(intensity));
      },
    };

    ui.bindButtons(actions);

    // ---- Keyboard Shortcuts ----
    window.addEventListener('keydown', (e) => {
      if (!started) return;
      if (e.repeat) return;

      const isTyping = document.activeElement && (document.activeElement.tagName === 'INPUT' || document.activeElement.tagName === 'TEXTAREA');
      if (e.code === 'Escape') {
        if (XZ.uiModalOpen) {
          ui.closeDialog();
          ui.toggleMap(true);
          ui.togglePhone(true);
          ui.toggleWeather(true);
        }
        return;
      }
      if (isTyping) return;

      if (e.code === 'Space') {
        e.preventDefault();
        actions.toggleRun();
      } else if (e.code === 'KeyF' || e.key === 'f' || e.key === 'F' || (e.code === 'Enter' && !XZ.uiModalOpen && player.state.nearestInteractable)) {
        handleInteract();
      } else if (e.code === 'KeyG') {
        ui.toggleWeather();
      } else if (e.code === 'KeyC') {
        actions.alignStreet();
      } else if (e.code === 'KeyU') {
        actions.toggleUmbrella();
      } else if (e.code === 'KeyV') {
        actions.cycleCamera();
      } else if (e.code === 'KeyR') {
        actions.toggleRadio();
      } else if (e.code === 'KeyM') {
        ui.toggleMap();
      } else if (e.code === 'KeyT') {
        ui.togglePhone();
      } else if (e.code === 'KeyH') {
        ui.togglePhotoMode();
      }
    });

    // ---- Start Button ----
    const startScreen = document.getElementById('start-screen');
    document.getElementById('btn-start').addEventListener('click', () => {
      started = true;
      audio.init();
      startScreen.classList.add('hidden');
      ui.hudEl.classList.remove('hidden');
      const ws = weather.state;
      const startNotes = {
        clear: '今晚是晴朗微風的新莊夜晚，抬頭（滑鼠上移或按 Z）就能看見繁星、月亮與飄動的夜雲。按 G 可隨時切換成雨雪或颱風。',
        drizzle: '細雨輕輕落在新莊運動公園外圍，路面慢慢映出招牌倒影與積水。',
        thunderstorm: '雷聲在夜空遠處滾動，撐緊透明傘沿著復興路一段慢慢走吧。',
        downpour: '超大豪雨傾盆而下，路面很快積起大片水窪，可以隨時躲進騎樓避雨。',
        snow: '罕見的新莊下雪夜，細雪飄落在人行道與陽光草坪上，慢慢積起一層白雪。',
        typhoon: '強風豪雨橫掃街道，雲層飛快奔流、路樹劇烈搖晃，快靠向騎樓避風吧！',
      };
      ui.showMonologue(startNotes[ws.presetId] || '沿著新莊運動公園外圍慢慢走一圈吧，按 G 可隨時調整天氣。', 8.5);
    });

    // ---- Resize Handler ----
    window.addEventListener('resize', () => {
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
    });

    // ---- Main Render & Simulation Loop ----
    const clock = new THREE.Clock();

    function animate() {
      requestAnimationFrame(animate);
      const dt = Math.min(clock.getDelta(), 0.05);
      const elapsed = clock.elapsedTime;

      const signalState = world.update(elapsed);

      if (!started) {
        const sweep = Math.sin(elapsed * 0.16) * 24;
        camera.position.set(
          98 + Math.cos(elapsed * 0.14) * 12,
          7.2 + Math.sin(elapsed * 0.35) * 0.8,
          -92 + Math.sin(elapsed * 0.14) * 6
        );
        // Slightly elevated horizon so title preview showcases glowing signs + drifting clouds + stars & moon!
        camera.lookAt(14 + sweep, 14.5, -106);
        const previewWs = weather.update(dt, elapsed, player.state);
        traffic.update(dt, elapsed, signalState, player.state);
        npcs.update(dt, elapsed, previewWs);
        renderer.render(scene, camera);
        return;
      }

      const weatherState = weather.update(dt, elapsed, player.state, {
        onThunder: (intensity) => {
          audio.playThunder(intensity);
          npcs.onThunderFlash();
        },
      });

      player.update(dt, elapsed, weatherState, {
        getNearestNpc: (px, pz, maxD) => npcs.getNearestTalkable(px, pz, maxD),
        isBlockedByNpc: (px, pz, minD) => npcs.isBlockedByNpc(px, pz, minD),
        onFootstep: (inShelter, isRunning, isWet) => audio.playFootstep(inShelter, isRunning, isWet),
        onDiscover: (disc) => {
          audio.playSoftChime(true);
          ui.showDiscoveryBanner(disc);
        },
        onTrackLap: (laps) => {
          audio.playSoftChime(true);
          ui.showMonologue(`已完成新莊田徑場第 ${laps} 圈夜跑！身體越來越暖和了。`, 4.5);
        },
      });

      const nearestVehicleDist = traffic.update(dt, elapsed, signalState, player.state);
      npcs.update(dt, elapsed, weatherState, player.state);
      audio.updateAmbience(player.state, weatherState, nearestVehicleDist);
      ui.update(dt);

      // Periodic quiet poetic thoughts while strolling in the cold rain
      if (!XZ.uiModalOpen) {
        ambientThoughtTimer -= dt;
        if (ambientThoughtTimer <= 0) {
          ambientThoughtTimer = 42 + Math.random() * 20;
          const thoughts = XZ.CONFIG.ambientThoughts;
          ui.showMonologue(thoughts[ambientThoughtIdx % thoughts.length], 7.0);
          ambientThoughtIdx++;
        }
      }

      renderer.render(scene, camera);
    }

    animate();
  }

  function safeBoot() {
    try {
      boot();
    } catch (err) {
      console.error('Game boot failed:', err);
      const ss = document.getElementById('start-screen');
      const le = document.getElementById('load-error');
      if (ss) ss.classList.add('hidden');
      if (le) {
        le.classList.remove('hidden');
        const box = le.querySelector('.error-box');
        if (box) {
          box.innerHTML = '<h2>啟動發生錯誤</h2><p style="margin-top:8px;color:#a6aab0;">' + String(err) + '</p><p style="margin-top:8px;color:#a6aab0;">請按 Cmd+Shift+R 清除快取後重新整理。</p>';
        }
      }
    }
  }

  if (document.readyState === 'loading') {
    window.addEventListener('DOMContentLoaded', safeBoot);
  } else {
    safeBoot();
  }
})();
