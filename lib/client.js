(function () {
  var MOD_ID = "dsh-ski-pet";
  var STORAGE_KEY = "dsh-ski-pet:state:v1";
  var TASK_SESSION_KEY = "dsh-ski-pet:active-task:v1";
  var STYLE_ATTR = 'style[data-plugin="' + MOD_ID + '"]';

  var GRAVITY = 1380;
  var BOUNCE = 0.28;
  var TASK_END_IDLE_MS = 3000;
  var HOST_STALE_MS = 20000;

  var AWAKE_ACTION_IDS = [
    "idle_breath",
    "idle_bounce",
    "move_snowplow",
    "move_parallel",
    "move_carving",
    "turn_step",
    "turn_hop",
    "tech_stop",
    "lift_magic_carpet",
    "lift_board_chairlift",
    "lift_chairlift",
    "lift_tbar",
    "trick_grab",
    "trick_spin360",
    "trick_backflip",
    "safety_fall"
  ];

  var SHORT_REPEAT_ACTIONS = {
    turn_step: 2,
    turn_hop: 2,
    tech_stop: 2,
    safety_fall: 2,
    trick_grab: 2,
    trick_spin360: 2,
    trick_backflip: 2
  };

  var FALLBACK_ACTIVITY_PHRASES = [
    "正在拆解任务步骤并分析方案…",
    "正在读取上下文与代码细节…",
    "正在推理思路并整理输出内容…",
    "正在校验执行步骤与边界条件…",
    "正在持续推进当前回合的处理…"
  ];

  function pick(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
  }

  function clamp(v, min, max) {
    return Math.min(max, Math.max(min, v));
  }

  function formatDuration(sec) {
    var s = Math.max(1, Math.floor(sec));
    if (s < 60) return s + "s";
    var m = Math.floor(s / 60);
    var rem = s % 60;
    return m + "m" + (rem < 10 ? "0" : "") + rem + "s";
  }

  function shuffle(list) {
    var a = list.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var tmp = a[i];
      a[i] = a[j];
      a[j] = tmp;
    }
    return a;
  }

  function isTelemetryOrNoise(raw) {
    var s = String(raw || "").replace(/\s+/g, " ").trim();
    if (!s || s.length < 3) return true;
    if (
      /turn\s*cost|total\s*cost|cost\s*[:=]|tokens?\b|prompt\s*tokens|completion\s*tokens|cached\s*tokens|input\s*tokens|output\s*tokens|context\s*window|tok\/s|t\/s|\$\s*\d|¥\s*\d/i.test(s)
    ) {
      return true;
    }
    if (
      /^(stop|stop generating|停止|停止生成|取消|cancel|发送|send|copy|复制|retry|重试|regenerate|重新生成|edit|编辑|share|分享|model|模型|done|idle|ready|ok|true|false|null|undefined|loading|加载中|\d+(\.\d+)?\s*(ms|s|m|k|%)?)$/i.test(s)
    ) {
      return true;
    }
    if (/^[a-z0-9_\-\s]+\s*=\s*\d+(\.\d+)?$/i.test(s)) {
      return true;
    }
    return false;
  }

  function cleanSnippet(raw, maxLen) {
    var s = String(raw || "").replace(/\s+/g, " ").trim();
    if (isTelemetryOrNoise(s)) return "";
    var limit = maxLen || 34;
    return s.length > limit ? s.slice(0, limit) + "…" : s;
  }

  function pickLastMeaningfulLine(raw, maxLen) {
    var lines = String(raw || "").split(/[\n\r]+/);
    for (var i = lines.length - 1; i >= 0; i--) {
      var line = lines[i].replace(/^[\s\-*#>`]+/, "").trim();
      var cleaned = cleanSnippet(line, maxLen || 34);
      if (cleaned && cleaned.length >= 4) return cleaned;
    }
    return cleanSnippet(raw, maxLen || 34);
  }

  function factory(require, module, exports) {
    exports.name = MOD_ID;

    function loadSavedState() {
      try {
        var raw = window.localStorage.getItem(STORAGE_KEY);
        return raw ? JSON.parse(raw) : {};
      } catch (e) {
        return {};
      }
    }

    function saveState(patch) {
      try {
        var cur = loadSavedState();
        var next = Object.assign({}, cur, patch);
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch (e) {}
    }

    function loadPersistedTask() {
      try {
        var raw = window.sessionStorage.getItem(TASK_SESSION_KEY);
        if (!raw) return null;
        var parsed = JSON.parse(raw);
        if (parsed && typeof parsed.startedAt === "number" && Date.now() - parsed.startedAt < 6 * 3600 * 1000) {
          return parsed;
        }
      } catch (e) {}
      return null;
    }

    function savePersistedTask(startedAt, lastActiveAt) {
      try {
        if (startedAt > 0) {
          window.sessionStorage.setItem(
            TASK_SESSION_KEY,
            JSON.stringify({ startedAt: startedAt, lastActiveAt: lastActiveAt || Date.now() })
          );
        } else {
          window.sessionStorage.removeItem(TASK_SESSION_KEY);
        }
      } catch (e) {}
    }

    function injectStyles() {
      if (document.querySelector(STYLE_ATTR)) return null;
      var style = document.createElement("style");
      style.setAttribute("data-plugin", MOD_ID);
      style.setAttribute("data-plugin-css", MOD_ID);
      style.textContent = [
        "#dsh-ski-pet-fx { position: fixed; inset: 0; width: 100vw; height: 100vh; z-index: 9997; pointer-events: none; }",
        "#dsh-ski-pet-root { position: fixed; left: 0; top: 0; z-index: 9998; pointer-events: none; user-select: none; will-change: transform; transform-origin: 50% 90%; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; }",
        "#dsh-ski-pet-stage { position: relative; pointer-events: auto; cursor: grab; touch-action: none; display: flex; flex-direction: column; align-items: center; }",
        "#dsh-ski-pet-stage.dragging { cursor: grabbing; }",
        "#dsh-ski-pet-video { display: block; object-fit: contain; pointer-events: none; filter: drop-shadow(0 6px 12px rgba(15, 23, 42, 0.25)); opacity: 1; transition: opacity 0.16s ease; }",
        "#dsh-ski-pet-video.fading { opacity: 0.72; }",
        "#dsh-ski-pet-quickbar { position: absolute; bottom: -6px; right: 6px; display: flex; gap: 3px; opacity: 0; transition: opacity 0.18s ease; pointer-events: auto; }",
        "#dsh-ski-pet-stage:hover #dsh-ski-pet-quickbar { opacity: 1; }",
        ".dsh-ski-qbtn { width: 22px; height: 22px; border-radius: 999px; border: 1px solid rgba(56, 189, 248, 0.55); background: rgba(15, 23, 42, 0.88); color: #e2e8f0; font-size: 12px; line-height: 1; display: inline-flex; align-items: center; justify-content: center; cursor: pointer; padding: 0; }",
        ".dsh-ski-qbtn:hover { background: rgba(56, 189, 248, 0.35); color: #fff; }",
        "#dsh-ski-pet-bubble { position: absolute; bottom: calc(100% + 6px); left: 50%; transform: translateX(-50%); max-width: 290px; width: max-content; background: rgba(15, 23, 42, 0.92); color: #f8fafc; border: 1px solid rgba(56, 189, 248, 0.5); border-radius: 12px; padding: 7px 11px; font-size: 12px; line-height: 1.48; box-shadow: 0 8px 20px rgba(0, 0, 0, 0.28); backdrop-filter: blur(8px); opacity: 0; transition: opacity 0.2s ease; pointer-events: none; }",
        "#dsh-ski-pet-bubble.visible { opacity: 1; }",
        "#dsh-ski-pet-bubble.task-mode { border-color: rgba(251, 146, 60, 0.75); }",
        "#dsh-ski-pet-menu { position: absolute; bottom: calc(100% + 10px); right: 0; width: 264px; max-height: 400px; overflow-y: auto; background: rgba(15, 23, 42, 0.95); color: #e2e8f0; border: 1px solid rgba(56, 189, 248, 0.4); border-radius: 14px; padding: 10px; box-shadow: 0 12px 32px rgba(0, 0, 0, 0.4); backdrop-filter: blur(10px); pointer-events: auto; display: none; }",
        "#dsh-ski-pet-menu.open { display: block; }",
        ".dsh-ski-menu-hdr { display: flex; justify-content: space-between; align-items: center; font-size: 12px; font-weight: 600; color: #38bdf8; margin-bottom: 8px; padding-bottom: 6px; border-bottom: 1px solid rgba(148, 163, 184, 0.2); }",
        ".dsh-ski-cat-title { font-size: 11px; color: #94a3b8; margin: 6px 0 4px; }",
        ".dsh-ski-btn-grid { display: flex; flex-wrap: wrap; gap: 4px; }",
        ".dsh-ski-btn { background: rgba(30, 41, 59, 0.9); color: #e2e8f0; border: 1px solid rgba(148, 163, 184, 0.25); border-radius: 7px; padding: 3px 7px; font-size: 11px; cursor: pointer; }",
        ".dsh-ski-btn:hover, .dsh-ski-btn.active { background: rgba(56, 189, 248, 0.25); border-color: #38bdf8; color: #fff; }",
        ".dsh-ski-slider-row { display: flex; align-items: center; gap: 8px; margin-top: 8px; padding-top: 8px; border-top: 1px solid rgba(148, 163, 184, 0.2); font-size: 11px; color: #cbd5e1; }",
        ".dsh-ski-slider { flex: 1; accent-color: #38bdf8; cursor: pointer; }",
        ".dsh-ski-controls { display: flex; align-items: center; gap: 6px; margin-top: 8px; font-size: 11px; }",
        "#dsh-ski-pet-summon { position: fixed; right: 16px; bottom: 16px; z-index: 9998; background: rgba(15, 23, 42, 0.9); color: #f8fafc; border: 1px solid rgba(56, 189, 248, 0.5); border-radius: 999px; padding: 6px 12px; font-size: 12px; cursor: pointer; box-shadow: 0 6px 16px rgba(0, 0, 0, 0.25); display: none; }",
        "#dsh-ski-pet-summon.visible { display: inline-flex; align-items: center; gap: 5px; }"
      ].join("\n");
      document.head.appendChild(style);
      return style;
    }

    function mountPet() {
      if (typeof document === "undefined" || !document.body) return function () {};
      var oldRoot = document.getElementById("dsh-ski-pet-root");
      if (oldRoot) oldRoot.remove();
      var oldSummon = document.getElementById("dsh-ski-pet-summon");
      if (oldSummon) oldSummon.remove();
      var oldFx = document.getElementById("dsh-ski-pet-fx");
      if (oldFx) oldFx.remove();

      var styleEl = injectStyles();
      var saved = loadSavedState();
      var scale = typeof saved.scale === "number" ? clamp(saved.scale, 0.5, 2.0) : 1.0;
      var chatterEnabled = saved.chatter !== false;
      var hidden = Boolean(saved.hidden);

      var fxCanvas = document.createElement("canvas");
      fxCanvas.id = "dsh-ski-pet-fx";
      var fxCtx = fxCanvas.getContext ? fxCanvas.getContext("2d") : null;
      function resizeFx() {
        fxCanvas.width = window.innerWidth;
        fxCanvas.height = window.innerHeight;
      }
      resizeFx();
      document.body.appendChild(fxCanvas);

      var root = document.createElement("div");
      root.id = "dsh-ski-pet-root";

      var stage = document.createElement("div");
      stage.id = "dsh-ski-pet-stage";
      stage.title = "左键随机换动作 / 拖拽甩抛触发空中特技 / Shift+滚轮调大小 / 右键打开菜单";

      var bubble = document.createElement("div");
      bubble.id = "dsh-ski-pet-bubble";

      var video = document.createElement("video");
      video.id = "dsh-ski-pet-video";
      video.autoplay = true;
      video.muted = true;
      video.playsInline = true;

      var quickbar = document.createElement("div");
      quickbar.id = "dsh-ski-pet-quickbar";
      var btnMinus = document.createElement("button");
      btnMinus.className = "dsh-ski-qbtn";
      btnMinus.title = "缩小桌宠";
      btnMinus.textContent = "−";
      var btnPlus = document.createElement("button");
      btnPlus.className = "dsh-ski-qbtn";
      btnPlus.title = "放大桌宠";
      btnPlus.textContent = "+";
      var btnMenu = document.createElement("button");
      btnMenu.className = "dsh-ski-qbtn";
      btnMenu.title = "打开动作与缩放设置";
      btnMenu.textContent = "⚙";
      quickbar.appendChild(btnMinus);
      quickbar.appendChild(btnPlus);
      quickbar.appendChild(btnMenu);

      var menu = document.createElement("div");
      menu.id = "dsh-ski-pet-menu";

      stage.appendChild(bubble);
      stage.appendChild(video);
      stage.appendChild(quickbar);
      stage.appendChild(menu);
      root.appendChild(stage);
      document.body.appendChild(root);

      var summonBtn = document.createElement("button");
      summonBtn.id = "dsh-ski-pet-summon";
      summonBtn.textContent = "⛷️ 召唤雪宝小双板";
      document.body.appendChild(summonBtn);

      var scaleSliderEl = null;
      var scaleLabelEl = null;

      function getBounds() {
        var w = Math.round(240 * scale);
        var h = Math.round(135 * scale);
        var floorY = Math.max(12, window.innerHeight - h - 14);
        return {
          w: w,
          h: h,
          minX: 8,
          maxX: Math.max(8, window.innerWidth - w - 8),
          minY: 8,
          floorY: floorY
        };
      }

      var initB = getBounds();
      var px = typeof saved.x === "number" ? clamp(saved.x, initB.minX, initB.maxX) : Math.max(16, initB.maxX - 16);
      var py = initB.floorY;
      var vx = 0;
      var vy = 0;
      var squashX = 1.0;
      var squashY = 1.0;
      var airTiltDeg = 0;
      var isDragging = false;
      var dragMoved = false;
      var dragMode = null; // "air" | "ground" | null
      var dragOffsetX = 0;
      var dragOffsetY = 0;
      var lastPtrX = 0;
      var lastPtrY = 0;
      var lastPtrT = 0;
      var activeAirTrick = null;
      var airTrickLanded = false;
      var landingNextAction = null;
      var landingSettleTimer = null;
      var switchFadeTimer = null;
      var switchSeq = 0;
      var lastGroundedAction = "idle_breath";
      var particles = [];

      function spawnSnowBurst(x, y, count, gold) {
        if (!fxCtx) return;
        for (var i = 0; i < count; i++) {
          var ang = -Math.PI * Math.random();
          var spd = 70 + Math.random() * 210;
          particles.push({
            x: x + (Math.random() - 0.5) * 24,
            y: y + (Math.random() - 0.5) * 10,
            vx: Math.cos(ang) * spd,
            vy: Math.sin(ang) * spd - 40,
            r: 2 + Math.random() * 3.5,
            life: 0.45 + Math.random() * 0.45,
            maxLife: 0.9,
            color: gold && i % 3 === 0 ? "#38bdf8" : "#f8fafc"
          });
        }
      }

      function applyScale(nextScale, silent) {
        scale = clamp(Number(nextScale.toFixed(2)), 0.5, 2.0);
        var b = getBounds();
        video.width = b.w;
        video.height = b.h;
        px = clamp(px, b.minX, b.maxX);
        if (py > b.floorY) py = b.floorY;
        if (scaleSliderEl) scaleSliderEl.value = String(Math.round(scale * 100));
        if (scaleLabelEl) scaleLabelEl.textContent = Math.round(scale * 100) + "%";
        saveState({ scale: scale });
        if (!silent) {
          showBubble("当前桌宠大小：" + Math.round(scale * 100) + "%", 1800, false, null);
        }
      }
      applyScale(scale, true);

      btnMinus.onclick = function (e) { e.stopPropagation(); applyScale(scale - 0.1, false); };
      btnPlus.onclick = function (e) { e.stopPropagation(); applyScale(scale + 0.1, false); };
      btnMenu.onclick = function (e) { e.stopPropagation(); menu.classList.toggle("open"); };

      stage.addEventListener("wheel", function (e) {
        if (!e.shiftKey) return;
        e.preventDefault();
        applyScale(scale + (e.deltaY < 0 ? 0.08 : -0.08), false);
      }, { passive: false });

      var actionsMap = {};
      var actionsList = [];
      var tipsByAction = {};
      var perActionBags = {};
      var perActionToggle = {};
      var fallbackActivityBag = [];
      var shuffleBag = [];
      var currentAction = null;
      var remainingActionRepeats = 0;
      var bubbleTimer = null;
      var bubbleVisible = false;
      var bubbleActionId = null;
      var bubbleIsTaskStatus = false;
      var autoActionTimer = null;
      var idleSleepTimer = null;
      var taskPollTimer = null;
      var taskBubbleTimer = null;
      var rafId = null;
      var disposed = false;

      var taskRunning = false;
      var taskStartedAt = 0;
      var taskLastActiveAt = 0;
      var lastShownElapsedSec = 0;
      var taskBubbleToggle = 0;
      var hostTaskRunning = false;
      var hostTaskStartedAt = 0;
      var hostTaskActivity = "";
      var hostTaskLastUpdatedAt = 0;
      var ignoredStaleHostUpdatedAt = 0;

      function applyVisibility() {
        root.style.display = hidden ? "none" : "block";
        fxCanvas.style.display = hidden ? "none" : "block";
        summonBtn.classList.toggle("visible", hidden);
      }
      applyVisibility();

      function hideBubble() {
        if (bubbleTimer) {
          clearTimeout(bubbleTimer);
          bubbleTimer = null;
        }
        bubbleVisible = false;
        bubbleActionId = null;
        bubbleIsTaskStatus = false;
        bubble.classList.remove("visible");
      }

      function showBubble(text, ms, isTaskMode, actionId) {
        if (!text || disposed) return;
        bubble.textContent = text;
        bubble.classList.toggle("task-mode", Boolean(isTaskMode));
        bubble.classList.add("visible");
        bubbleVisible = true;
        bubbleIsTaskStatus = Boolean(isTaskMode);
        bubbleActionId = actionId || null;
        if (bubbleTimer) clearTimeout(bubbleTimer);
        bubbleTimer = setTimeout(function () {
          bubbleVisible = false;
          bubbleActionId = null;
          bubbleIsTaskStatus = false;
          bubble.classList.remove("visible");
        }, ms || 5800);
      }

      function stripBrackets(txt) {
        return String(txt || "").replace(/^【[^】]+】\s*/, "").trim();
      }

      function nextTipForAction(actionId) {
        var key = actionId || (currentAction && currentAction.id) || "idle_breath";
        var entry = tipsByAction[key] || tipsByAction["idle_breath"];
        if (!entry) return "基本站姿记住三点：小腿胫骨轻贴雪鞋鞋舌、双膝微屈、重心压脚掌前中部。";

        if (!Array.isArray(entry) && typeof entry === "object" && (Array.isArray(entry.learn) || Array.isArray(entry.caution))) {
          var learnPool = Array.isArray(entry.learn) ? entry.learn : [];
          var cautionPool = Array.isArray(entry.caution) ? entry.caution : [];
          if (!perActionBags[key]) perActionBags[key] = { learn: [], caution: [] };
          var turn = perActionToggle[key] || 0;
          perActionToggle[key] = turn + 1;
          var bucket = turn % 2 === 0 ? "learn" : "caution";
          if (bucket === "learn" && !learnPool.length) bucket = "caution";
          if (bucket === "caution" && !cautionPool.length) bucket = "learn";
          var sourcePool = bucket === "learn" ? learnPool : cautionPool;
          if (!perActionBags[key][bucket] || !perActionBags[key][bucket].length) {
            perActionBags[key][bucket] = shuffle(sourcePool);
          }
          return stripBrackets(perActionBags[key][bucket].pop());
        }

        var pool = Array.isArray(entry) ? entry : [];
        if (!pool.length) return "基本站姿记住三点：小腿胫骨轻贴雪鞋鞋舌、双膝微屈、重心压脚掌前中部。";
        if (!Array.isArray(perActionBags[key]) || !perActionBags[key].length) {
          perActionBags[key] = shuffle(pool);
        }
        return stripBrackets(perActionBags[key].pop());
      }

      function nextFallbackActivityPhrase() {
        if (!fallbackActivityBag.length) {
          fallbackActivityBag = shuffle(FALLBACK_ACTIVITY_PHRASES);
        }
        return fallbackActivityBag.pop();
      }

      function nextShuffledAction(excludeId) {
        if (!shuffleBag.length) {
          var available = AWAKE_ACTION_IDS.filter(function (id) { return Boolean(actionsMap[id]); });
          shuffleBag = shuffle(available.length ? available : AWAKE_ACTION_IDS);
        }
        var chosen = shuffleBag.pop();
        if (chosen === excludeId && shuffleBag.length) {
          shuffleBag.unshift(chosen);
          chosen = shuffleBag.pop();
        }
        return chosen;
      }

      function resetSleepTimer() {
        if (idleSleepTimer) clearTimeout(idleSleepTimer);
        if (taskRunning) return;
        idleSleepTimer = setTimeout(function () {
          if (!disposed && !hidden && !taskRunning && !isDragging && !activeAirTrick && currentAction && currentAction.id.indexOf("sleep_") !== 0) {
            playAction("sleep_start", true);
          }
        }, 180000);
      }

      function scheduleNextAutoAction() {
        if (autoActionTimer) clearTimeout(autoActionTimer);
        var delay = 13000 + Math.floor(Math.random() * 7000);
        autoActionTimer = setTimeout(function () {
          if (disposed) return;
          if (!hidden && !isDragging && !activeAirTrick && !landingSettleTimer && (!currentAction || currentAction.id.indexOf("sleep_") !== 0)) {
            if (taskRunning) {
              var workPool = ["move_carving", "move_parallel", "move_snowplow", "idle_bounce", "lift_magic_carpet", "lift_chairlift", "lift_tbar"];
              var nextWork = pick(workPool.filter(function (id) { return actionsMap[id] && (!currentAction || currentAction.id !== id); }));
              if (nextWork) playAction(nextWork, false, { smooth: true });
            } else {
              var nextId = nextShuffledAction(currentAction ? currentAction.id : null);
              playAction(nextId, chatterEnabled, { smooth: true });
            }
          }
          scheduleNextAutoAction();
        }, delay);
      }

      function clearPendingTransitions() {
        if (landingSettleTimer) {
          clearTimeout(landingSettleTimer);
          landingSettleTimer = null;
        }
        if (switchFadeTimer) {
          clearTimeout(switchFadeTimer);
          switchFadeTimer = null;
        }
        video.classList.remove("fading");
      }

      function applyActionImmediate(actionId, announce, opts) {
        var act = actionsMap[actionId];
        if (!act || disposed) return;
        var options = opts || {};
        var changed = !currentAction || currentAction.id !== actionId;
        currentAction = act;

        if (typeof options.repeats === "number") {
          remainingActionRepeats = Math.max(0, options.repeats - 1);
        } else {
          remainingActionRepeats = (!act.loop && !activeAirTrick && SHORT_REPEAT_ACTIONS[actionId])
            ? (SHORT_REPEAT_ACTIONS[actionId] - 1)
            : 0;
        }

        if (actionId.indexOf("trick_") !== 0 && actionId.indexOf("sleep_") !== 0) {
          lastGroundedAction = actionId;
        }
        video.loop = Boolean(act.loop);
        if (changed || !video.src) {
          video.src = "/dsh-ski-pet/webm/" + encodeURIComponent(act.file);
        } else if (!act.loop) {
          video.currentTime = 0;
        }
        var p = video.play();
        if (p && typeof p.catch === "function") p.catch(function () {});

        var btns = menu.querySelectorAll(".dsh-ski-btn[data-act]");
        for (var i = 0; i < btns.length; i++) {
          btns[i].classList.toggle("active", btns[i].getAttribute("data-act") === actionId);
        }

        if (announce && chatterEnabled) {
          showBubble(nextTipForAction(actionId), 5800, false, actionId);
        } else if (changed && bubbleVisible && !bubbleIsTaskStatus && bubbleActionId && bubbleActionId !== actionId) {
          hideBubble();
        }

        if (actionId.indexOf("sleep_") !== 0) resetSleepTimer();
      }

      function playAction(actionId, announce, opts) {
        var act = actionsMap[actionId];
        if (!act || disposed) return;
        var options = opts || {};
        var seq = ++switchSeq;
        clearPendingTransitions();

        if (options.smooth && currentAction && currentAction.id !== actionId) {
          video.classList.add("fading");
          switchFadeTimer = setTimeout(function () {
            if (disposed || seq !== switchSeq) return;
            switchFadeTimer = null;
            applyActionImmediate(actionId, announce, options);
            requestAnimationFrame(function () {
              video.classList.remove("fading");
            });
          }, 130);
        } else {
          applyActionImmediate(actionId, announce, options);
        }
      }

      function triggerAirTrick(trickId) {
        activeAirTrick = trickId;
        airTrickLanded = false;
        landingNextAction = null;
        clearPendingTransitions();
        // Play once cleanly in flight; do not abruptly hard-cut on first floor touch
        playAction(trickId, chatterEnabled, { repeats: 1 });
      }

      function finishLandingTransition() {
        if (disposed || isDragging) return;
        var target = landingNextAction || lastGroundedAction || "idle_breath";
        activeAirTrick = null;
        airTrickLanded = false;
        landingNextAction = null;
        clearPendingTransitions();
        // Smooth dissolve into landing brake or grounded stance; give a calm auto-action window after landing
        if (target === "tech_stop") {
          playAction("tech_stop", false, { smooth: true, repeats: 1 });
        } else {
          playAction(target, false, { smooth: true });
        }
        scheduleNextAutoAction();
      }

      video.addEventListener("ended", function () {
        if (disposed || isDragging) return;

        // If an air trick finished its natural animation:
        if (activeAirTrick) {
          if (airTrickLanded) {
            // Already on the floor — hold a tiny 180ms natural settle beat, then smoothly dissolve!
            clearPendingTransitions();
            landingSettleTimer = setTimeout(finishLandingTransition, 180);
          } else {
            // Still flying in mid-air (very high toss) — loop cleanly until landing
            video.currentTime = 0;
            var lp = video.play();
            if (lp && typeof lp.catch === "function") lp.catch(function () {});
          }
          return;
        }

        if (remainingActionRepeats > 0) {
          remainingActionRepeats -= 1;
          video.currentTime = 0;
          var p = video.play();
          if (p && typeof p.catch === "function") p.catch(function () {});
          return;
        }

        if (currentAction && currentAction.next && actionsMap[currentAction.next]) {
          var nextId = currentAction.next;
          var shouldAnnounce = nextId === "lift_chairlift" || nextId === "sleep_loop";
          // Brief 260ms breathing pause at end of one-shot action before softly dissolving to next action (no 抢拍!)
          clearPendingTransitions();
          landingSettleTimer = setTimeout(function () {
            landingSettleTimer = null;
            if (!disposed && !isDragging && !activeAirTrick) {
              playAction(nextId, shouldAnnounce, { smooth: true });
            }
          }, 260);
        }
      });

      function isExcludedChrome(el) {
        if (!el || root.contains(el) || el === summonBtn) return true;
        if (el.closest && el.closest("nav, aside, header, [role='navigation'], [role='banner']")) return true;
        return false;
      }

      function isNoiseContainer(el) {
        if (!el || isExcludedChrome(el)) return true;
        if (
          el.closest &&
          el.closest(
            "footer, form, textarea, [contenteditable='true'], [role='textbox'], [class*='footer'], [class*='cost'], [class*='token'], [class*='usage'], [class*='metric'], [class*='stats']"
          )
        ) {
          return true;
        }
        return false;
      }

      function isStopButtonEl(b) {
        if (!b || b.disabled || b.offsetParent === null || isExcludedChrome(b)) return false;
        var aria = (b.getAttribute("aria-label") || "").trim();
        var title = (b.getAttribute("title") || "").trim();
        var testId = (b.getAttribute("data-testid") || "").trim();
        var txt = (b.textContent || "").trim();
        return (
          /^(stop|stop generating|stop response|abort|cancel turn|停止|停止生成|终止|中断)$/i.test(aria) ||
          /^(stop|stop generating|stop response|abort|cancel turn|停止|停止生成|终止|中断)$/i.test(title) ||
          /^(stop|停止|停止生成|终止)$/i.test(txt) ||
          /stop-button|abort-button|cancel-turn/i.test(testId)
        );
      }

      function detectAuthoritativeUiTaskActive() {
        try {
          var inputs = document.querySelectorAll("textarea, [contenteditable='true'], [role='textbox']");
          var checkedComposer = false;
          for (var k = 0; k < inputs.length; k++) {
            var inp = inputs[k];
            if (isExcludedChrome(inp) || inp.offsetParent === null) continue;
            var box = inp.closest ? (inp.closest("form") || inp.parentElement) : inp.parentElement;
            for (var depth = 0; depth < 3 && box && box !== document.body; depth++) {
              var btns = box.querySelectorAll("button");
              if (btns.length > 0) {
                checkedComposer = true;
                for (var bi = 0; bi < btns.length; bi++) {
                  if (isStopButtonEl(btns[bi])) return true;
                }
              }
              box = box.parentElement;
            }
          }

          var mainRoot = document.querySelector("main, [role='main']") || document.body;
          if (!checkedComposer) {
            var mainBtns = mainRoot.querySelectorAll("button");
            for (var i = 0; i < mainBtns.length; i++) {
              if (isStopButtonEl(mainBtns[i])) return true;
            }
          }

          var activeNode = mainRoot.querySelector('[data-streaming="true"], [data-agent-status="running"], [data-turn-status="running"]');
          if (activeNode && !isExcludedChrome(activeNode) && activeNode.offsetParent !== null) {
            return true;
          }
        } catch (e) {}
        return false;
      }

      function extractLiveHarnessActivity() {
        var hostClean = cleanSnippet(hostTaskActivity, 40);
        if (hostClean) return hostClean;
        try {
          var mainRoot = document.querySelector("main, [role='main']") || document.body;

          var explicitSelectors = [
            '[data-tool-name]',
            '[data-working-activity]',
            '[data-status="running"]',
            '[aria-busy="true"]'
          ];
          for (var i = 0; i < explicitSelectors.length; i++) {
            var nodes = mainRoot.querySelectorAll(explicitSelectors[i]);
            for (var j = nodes.length - 1; j >= 0; j--) {
              var el = nodes[j];
              if (isNoiseContainer(el) || el.offsetParent === null) continue;
              var tName = cleanSnippet(el.getAttribute("data-tool-name"), 26);
              if (tName) return "正在执行工具：" + tName;
              var txt = pickLastMeaningfulLine(el.textContent, 34);
              if (txt) return txt;
            }
          }

          var spinners = mainRoot.querySelectorAll(".animate-spin, [role='progressbar']");
          for (var s = spinners.length - 1; s >= 0; s--) {
            var sp = spinners[s];
            if (isNoiseContainer(sp) || sp.offsetParent === null) continue;
            var parent = sp.parentElement;
            if (parent && !isNoiseContainer(parent)) {
              var pTxt = pickLastMeaningfulLine(parent.textContent, 34);
              if (pTxt) return pTxt;
            }
          }

          var summaries = mainRoot.querySelectorAll("details > summary");
          for (var d = summaries.length - 1; d >= 0; d--) {
            var sum = summaries[d];
            if (isNoiseContainer(sum) || sum.offsetParent === null) continue;
            var sTxt = cleanSnippet(sum.textContent, 32);
            if (!sTxt) continue;
            if (/think|思考|推理|reason|thought/i.test(sTxt)) {
              var detailEl = sum.parentElement;
              var bodyRaw = detailEl ? detailEl.textContent.replace(sum.textContent, "") : "";
              var liveThought = pickLastMeaningfulLine(bodyRaw, 30);
              return liveThought ? "正在思考：" + liveThought : "正在思考：" + sTxt;
            }
            return "正在执行：" + sTxt;
          }

          var semanticBlocks = mainRoot.querySelectorAll(
            "[class*='tool-call'], [class*='tool_call'], [class*='toolCall'], [class*='thinking'], [class*='reasoning']"
          );
          for (var sb = semanticBlocks.length - 1; sb >= 0; sb--) {
            var blk = semanticBlocks[sb];
            if (isNoiseContainer(blk) || blk.offsetParent === null) continue;
            var bLine = pickLastMeaningfulLine(blk.textContent, 30);
            if (bLine) {
              var cls = String(blk.className || "");
              return /think|reason/i.test(cls) ? "正在思考：" + bLine : "正在执行：" + bLine;
            }
          }

          var paras = mainRoot.querySelectorAll("p, li, h2, h3, h4, blockquote");
          for (var pIdx = paras.length - 1; pIdx >= 0; pIdx--) {
            var pEl = paras[pIdx];
            if (isNoiseContainer(pEl) || pEl.offsetParent === null) continue;
            var pLine = pickLastMeaningfulLine(pEl.textContent, 30);
            if (pLine && pLine.length >= 6) return "正在处理：" + pLine;
          }

          var userMsgs = mainRoot.querySelectorAll("[data-role='user'], [data-message-author-role='user'], [class*='user-message']");
          for (var u = userMsgs.length - 1; u >= 0; u--) {
            var uEl = userMsgs[u];
            if (isNoiseContainer(uEl) || uEl.offsetParent === null) continue;
            var uLine = pickLastMeaningfulLine(uEl.textContent, 28);
            if (uLine && uLine.length >= 4) return "正在分析任务：" + uLine;
          }
        } catch (e) {}
        return nextFallbackActivityPhrase();
      }

      function isRawRunning() {
        var uiActive = detectAuthoritativeUiTaskActive();
        if (uiActive) return true;
        if (hostTaskRunning) {
          if (hostTaskLastUpdatedAt > 0 && hostTaskLastUpdatedAt === ignoredStaleHostUpdatedAt) {
            return false;
          }
          if (hostTaskLastUpdatedAt > 0 && Date.now() - hostTaskLastUpdatedAt > HOST_STALE_MS) {
            ignoredStaleHostUpdatedAt = hostTaskLastUpdatedAt;
            return false;
          }
          return true;
        }
        return false;
      }

      function emitTaskChatter() {
        if (disposed || hidden || !chatterEnabled || !taskRunning) return;
        if (document.visibilityState === "hidden") return;
        if (!isRawRunning()) {
          if (Date.now() - taskLastActiveAt >= TASK_END_IDLE_MS) {
            concludeTask();
          }
          return;
        }
        var computedSec = Math.max(1, Math.round((Date.now() - taskStartedAt) / 1000));
        var monotonicSec = Math.max(lastShownElapsedSec, computedSec);
        lastShownElapsedSec = monotonicSec;

        if (taskBubbleToggle % 2 === 0) {
          var liveActivity = extractLiveHarnessActivity();
          showBubble("【任务执行中 · " + formatDuration(monotonicSec) + "】" + liveActivity, 6200, true, null);
        } else {
          var actId = currentAction ? currentAction.id : "idle_breath";
          showBubble(nextTipForAction(actId), 6200, false, actId);
        }
        taskBubbleToggle += 1;
      }

      function concludeTask() {
        if (!taskRunning) return;
        var endTs = taskLastActiveAt > taskStartedAt ? taskLastActiveAt : Date.now();
        var totalSec = Math.max(1, Math.round((endTs - taskStartedAt) / 1000));
        taskRunning = false;
        taskStartedAt = 0;
        taskLastActiveAt = 0;
        lastShownElapsedSec = 0;
        savePersistedTask(0, 0);
        if (taskBubbleTimer) {
          clearInterval(taskBubbleTimer);
          taskBubbleTimer = null;
        }
        if (!isDragging && !hidden) {
          var celebrate = pick(["trick_spin360", "trick_grab", "tech_stop"]);
          playAction(celebrate, false, { repeats: 1 });
          if (chatterEnabled) {
            showBubble("【任务完成 · 耗时 " + formatDuration(totalSec) + "】当前任务已执行完毕！", 5400, true, null);
          }
        }
        resetSleepTimer();
      }

      function updateTaskState(rawRunning) {
        var now = Date.now();
        if (rawRunning) {
          taskLastActiveAt = now;
          if (!taskRunning) {
            var persisted = loadPersistedTask();
            var earliest = now;
            if (hostTaskStartedAt > 0 && hostTaskStartedAt < earliest) earliest = hostTaskStartedAt;
            if (persisted && persisted.startedAt > 0 && persisted.startedAt < earliest) earliest = persisted.startedAt;
            taskRunning = true;
            taskStartedAt = earliest;
            savePersistedTask(taskStartedAt, taskLastActiveAt);
            lastShownElapsedSec = Math.max(1, Math.round((now - taskStartedAt) / 1000));
            taskBubbleToggle = 0;
            if (idleSleepTimer) clearTimeout(idleSleepTimer);
            if (currentAction && currentAction.id.indexOf("sleep_") === 0) {
              playAction("sleep_end", false);
            } else if (!isDragging && !activeAirTrick) {
              playAction(pick(["move_carving", "move_parallel", "idle_bounce"]), false, { smooth: true });
            }
            emitTaskChatter();
            if (taskBubbleTimer) clearInterval(taskBubbleTimer);
            taskBubbleTimer = setInterval(emitTaskChatter, 9000);
          } else {
            if (hostTaskStartedAt > 0 && hostTaskStartedAt < taskStartedAt) {
              taskStartedAt = hostTaskStartedAt;
            }
            savePersistedTask(taskStartedAt, taskLastActiveAt);
          }
        } else if (taskRunning) {
          if (now - taskLastActiveAt >= TASK_END_IDLE_MS) {
            concludeTask();
          }
        } else {
          var stale = loadPersistedTask();
          if (stale && now - (stale.lastActiveAt || stale.startedAt) >= TASK_END_IDLE_MS) {
            savePersistedTask(0, 0);
          }
        }
      }

      taskPollTimer = setInterval(function () {
        if (disposed) return;
        if (typeof fetch === "function") {
          fetch("/dsh-ski-pet/status")
            .then(function (r) { return r.ok ? r.json() : null; })
            .then(function (st) {
              if (disposed) return;
              hostTaskRunning = Boolean(st && st.running);
              hostTaskStartedAt = st && typeof st.startedAt === "number" ? st.startedAt : 0;
              hostTaskActivity = st && typeof st.activity === "string" ? st.activity : "";
              hostTaskLastUpdatedAt = st && typeof st.lastUpdatedAt === "number" ? st.lastUpdatedAt : 0;
              if (!hostTaskRunning) ignoredStaleHostUpdatedAt = 0;
              updateTaskState(isRawRunning());
            })
            .catch(function () {
              if (!disposed) updateTaskState(detectAuthoritativeUiTaskActive());
            });
        } else {
          updateTaskState(detectAuthoritativeUiTaskActive());
        }
      }, 1000);

      function renderMenu() {
        menu.innerHTML = "";
        var hdr = document.createElement("div");
        hdr.className = "dsh-ski-menu-hdr";
        hdr.innerHTML = "<span>⛷️ 雪宝小双板 (19动作)</span>";
        var closeBtn = document.createElement("button");
        closeBtn.className = "dsh-ski-btn";
        closeBtn.textContent = "✕";
        closeBtn.onclick = function () { menu.classList.remove("open"); };
        hdr.appendChild(closeBtn);
        menu.appendChild(hdr);

        var grouped = {};
        var order = [];
        actionsList.forEach(function (a) {
          if (!grouped[a.category]) {
            grouped[a.category] = [];
            order.push(a.category);
          }
          grouped[a.category].push(a);
        });

        order.forEach(function (cat) {
          var t = document.createElement("div");
          t.className = "dsh-ski-cat-title";
          t.textContent = cat;
          menu.appendChild(t);

          var grid = document.createElement("div");
          grid.className = "dsh-ski-btn-grid";
          grouped[cat].forEach(function (a) {
            var b = document.createElement("button");
            b.className = "dsh-ski-btn" + (currentAction && currentAction.id === a.id ? " active" : "");
            b.setAttribute("data-act", a.id);
            b.textContent = a.label;
            b.onclick = function () {
              activeAirTrick = null;
              airTrickLanded = false;
              landingNextAction = null;
              playAction(a.id, true);
              scheduleNextAutoAction();
              menu.classList.remove("open");
            };
            grid.appendChild(b);
          });
          menu.appendChild(grid);
        });

        var sliderRow = document.createElement("div");
        sliderRow.className = "dsh-ski-slider-row";
        var lblTitle = document.createElement("span");
        lblTitle.textContent = "大小";
        scaleSliderEl = document.createElement("input");
        scaleSliderEl.type = "range";
        scaleSliderEl.min = "50";
        scaleSliderEl.max = "200";
        scaleSliderEl.step = "5";
        scaleSliderEl.value = String(Math.round(scale * 100));
        scaleSliderEl.className = "dsh-ski-slider";
        scaleSliderEl.oninput = function () {
          applyScale(Number(scaleSliderEl.value) / 100, true);
        };
        scaleLabelEl = document.createElement("span");
        scaleLabelEl.style.minWidth = "34px";
        scaleLabelEl.style.textAlign = "right";
        scaleLabelEl.textContent = Math.round(scale * 100) + "%";
        sliderRow.appendChild(lblTitle);
        sliderRow.appendChild(scaleSliderEl);
        sliderRow.appendChild(scaleLabelEl);
        menu.appendChild(sliderRow);

        var ctrl = document.createElement("div");
        ctrl.className = "dsh-ski-controls";

        var chatterBtn = document.createElement("button");
        chatterBtn.className = "dsh-ski-btn";
        chatterBtn.textContent = chatterEnabled ? "碎碎念: 开" : "碎碎念: 关";
        chatterBtn.onclick = function () {
          chatterEnabled = !chatterEnabled;
          chatterBtn.textContent = chatterEnabled ? "碎碎念: 开" : "碎碎念: 关";
          saveState({ chatter: chatterEnabled });
        };

        var resetSizeBtn = document.createElement("button");
        resetSizeBtn.className = "dsh-ski-btn";
        resetSizeBtn.textContent = "还原 100%";
        resetSizeBtn.onclick = function () { applyScale(1.0, false); };

        var hideBtn = document.createElement("button");
        hideBtn.className = "dsh-ski-btn";
        hideBtn.textContent = "隐藏";
        hideBtn.onclick = function () {
          hidden = true;
          menu.classList.remove("open");
          applyVisibility();
          saveState({ hidden: true });
        };

        ctrl.appendChild(chatterBtn);
        ctrl.appendChild(resetSizeBtn);
        ctrl.appendChild(hideBtn);
        menu.appendChild(ctrl);
      }

      summonBtn.onclick = function () {
        hidden = false;
        applyVisibility();
        saveState({ hidden: false });
        playAction("idle_bounce", true);
        scheduleNextAutoAction();
      };

      stage.addEventListener("pointerdown", function (e) {
        if (e.button !== 0 || menu.contains(e.target) || quickbar.contains(e.target)) return;
        isDragging = true;
        dragMoved = false;
        dragMode = null;
        activeAirTrick = null;
        airTrickLanded = false;
        landingNextAction = null;
        clearPendingTransitions();
        stage.classList.add("dragging");
        try { stage.setPointerCapture(e.pointerId); } catch (_) {}
        dragOffsetX = e.clientX - px;
        dragOffsetY = e.clientY - py;
        lastPtrX = e.clientX;
        lastPtrY = e.clientY;
        lastPtrT = performance.now();
        vx = 0;
        vy = 0;
      });

      stage.addEventListener("pointermove", function (e) {
        if (!isDragging) return;
        var now = performance.now();
        var dt = Math.max(0.008, (now - lastPtrT) / 1000);
        var dx = e.clientX - lastPtrX;
        var dy = e.clientY - lastPtrY;
        if (Math.abs(dx) > 3 || Math.abs(dy) > 3) dragMoved = true;

        var b = getBounds();
        px = clamp(e.clientX - dragOffsetX, b.minX - 24, b.maxX + 24);
        py = clamp(e.clientY - dragOffsetY, b.minY, b.floorY);
        vx = vx * 0.4 + (dx / dt * 0.68) * 0.6;
        vy = vy * 0.4 + (dy / dt * 0.68) * 0.6;
        lastPtrX = e.clientX;
        lastPtrY = e.clientY;
        lastPtrT = now;

        // Live drag posture: lifted into air -> airborne grab; dragged along ground -> carving slide!
        if (dragMoved) {
          var lifted = b.floorY - py > 36;
          if (lifted && dragMode !== "air") {
            dragMode = "air";
            squashX = 0.94;
            squashY = 1.07;
            if (!currentAction || currentAction.id.indexOf("trick_") !== 0) {
              playAction("trick_grab", false, { repeats: 1 });
            }
          } else if (!lifted && dragMode !== "ground" && Math.abs(vx) > 90) {
            dragMode = "ground";
            if (!currentAction || currentAction.id.indexOf("move_") !== 0) {
              playAction("move_carving", false);
            }
          }
        }
      });

      stage.addEventListener("pointerup", function (e) {
        if (!isDragging) return;
        isDragging = false;
        stage.classList.remove("dragging");
        try { stage.releasePointerCapture(e.pointerId); } catch (_) {}

        var b = getBounds();
        if (!dragMoved) {
          squashX = 1.1;
          squashY = 0.9;
          if (currentAction && currentAction.id.indexOf("sleep_") === 0) {
            playAction("sleep_end", chatterEnabled);
          } else {
            var nextId = nextShuffledAction(currentAction ? currentAction.id : null);
            playAction(nextId, chatterEnabled);
          }
          scheduleNextAutoAction();
          return;
        }

        vx = clamp(vx, -1350, 1350);
        vy = clamp(vy, -1200, 850);
        var speed = Math.hypot(vx, vy);
        var heightAboveFloor = b.floorY - py;

        if (heightAboveFloor > 28 || vy < -170 || speed > 300) {
          // Airborne toss: pick freestyle trick by trajectory & let it finish naturally on landing!
          if (vy < -460 || (heightAboveFloor > 220 && Math.abs(vx) < 420)) {
            triggerAirTrick("trick_backflip");
          } else if (Math.abs(vx) > 380) {
            triggerAirTrick("trick_spin360");
          } else {
            triggerAirTrick("trick_grab");
          }
        } else if (Math.abs(vx) > 95) {
          // Ground slide: crisp single-cycle hockey stop with snow spray, then soft settle to idle
          playAction("tech_stop", chatterEnabled, { repeats: 1 });
          spawnSnowBurst(px + b.w * 0.5, b.floorY + b.h * 0.88, 18, false);
          squashX = 1.12;
          squashY = 0.9;
          scheduleNextAutoAction();
        } else {
          // Gentle placement: soft cushion without jarring action cut
          squashX = 1.08;
          squashY = 0.92;
          if (dragMode === "air") {
            playAction(lastGroundedAction || "idle_breath", false, { smooth: true });
          }
          scheduleNextAutoAction();
        }
        dragMode = null;
        saveState({ x: clamp(px, b.minX, b.maxX) });
      });

      stage.addEventListener("contextmenu", function (e) {
        e.preventDefault();
        menu.classList.toggle("open");
      });

      function onDocClick(e) {
        if (!root.contains(e.target)) menu.classList.remove("open");
      }

      function onResize() {
        resizeFx();
        var b = getBounds();
        px = clamp(px, b.minX, b.maxX);
        if (!isDragging && py > b.floorY) py = b.floorY;
      }

      document.addEventListener("click", onDocClick);
      window.addEventListener("resize", onResize);

      var prevTs = performance.now();
      function tick(now) {
        if (disposed) return;
        var dt = Math.min(0.04, (now - prevTs) / 1000);
        prevTs = now;
        var b = getBounds();

        if (!isDragging) {
          if (py < b.floorY - 0.5 || Math.abs(vy) > 5 || Math.abs(vx) > 8) {
            if (py < b.floorY - 0.5 || Math.abs(vy) > 5) {
              vy += GRAVITY * dt;
              py += vy * dt;
            }
            px += vx * dt;

            var targetTilt = activeAirTrick === "trick_grab" && !airTrickLanded ? clamp(vx * 0.018, -14, 14) : 0;
            airTiltDeg += (targetTilt - airTiltDeg) * Math.min(1, dt * 10);

            if (px < b.minX) {
              px = b.minX;
              vx = Math.abs(vx) * 0.62;
              if (activeAirTrick && !airTrickLanded) spawnSnowBurst(px + 20, py + b.h * 0.5, 10, true);
            }
            if (px > b.maxX) {
              px = b.maxX;
              vx = -Math.abs(vx) * 0.62;
              if (activeAirTrick && !airTrickLanded) spawnSnowBurst(px + b.w - 20, py + b.h * 0.5, 10, true);
            }
            if (py < b.minY) {
              py = b.minY;
              vy = Math.abs(vy) * BOUNCE;
            }

            if (py >= b.floorY) {
              py = b.floorY;
              var impactSpd = Math.abs(vy);

              if (activeAirTrick && !airTrickLanded) {
                // Soft cushioned touchdown: keep playing the trick smoothly to its natural end (ZERO 抢拍!)
                airTrickLanded = true;
                airTiltDeg = 0;
                squashX = 1.2;
                squashY = 0.82;
                spawnSnowBurst(px + b.w * 0.5, b.floorY + b.h * 0.9, 24, true);
                landingNextAction = Math.abs(vx) > 120 ? "tech_stop" : (lastGroundedAction || "idle_breath");
                // Safety cap in case video already ended or is near end
                if (video.ended || (video.duration && video.currentTime >= video.duration - 0.12)) {
                  clearPendingTransitions();
                  landingSettleTimer = setTimeout(finishLandingTransition, 260);
                }
              } else if (impactSpd > 380) {
                squashX = 1.18;
                squashY = 0.84;
                spawnSnowBurst(px + b.w * 0.5, b.floorY + b.h * 0.9, 14, false);
              } else if (impactSpd > 110) {
                squashX = 1.1;
                squashY = 0.9;
              }

              vy = -vy * BOUNCE;
              // Smooth snow-glide deceleration on floor
              vx *= Math.pow(0.06, dt);
              if (Math.abs(vy) < 40) vy = 0;
              if (Math.abs(vx) < 8) {
                vx = 0;
                saveState({ x: clamp(px, b.minX, b.maxX) });
              }
            }
          } else {
            py = b.floorY;
            vx = 0;
            airTiltDeg += (0 - airTiltDeg) * Math.min(1, dt * 14);
          }
        } else {
          airTiltDeg += (clamp(vx * 0.014, -12, 12) - airTiltDeg) * Math.min(1, dt * 12);
        }

        squashX += (1.0 - squashX) * Math.min(1, dt * 10);
        squashY += (1.0 - squashY) * Math.min(1, dt * 10);

        root.style.transform =
          "translate3d(" + px.toFixed(1) + "px, " + py.toFixed(1) + "px, 0) rotate(" + airTiltDeg.toFixed(2) + "deg) scale(" + squashX.toFixed(3) + ", " + squashY.toFixed(3) + ")";

        if (fxCtx && particles.length > 0) {
          fxCtx.clearRect(0, 0, fxCanvas.width, fxCanvas.height);
          for (var i = particles.length - 1; i >= 0; i--) {
            var pt = particles[i];
            pt.life -= dt;
            if (pt.life <= 0) {
              particles.splice(i, 1);
              continue;
            }
            pt.vy += 420 * dt;
            pt.x += pt.vx * dt;
            pt.y += pt.vy * dt;
            fxCtx.globalAlpha = clamp(pt.life / pt.maxLife, 0, 1);
            fxCtx.fillStyle = pt.color;
            fxCtx.beginPath();
            fxCtx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2);
            fxCtx.fill();
          }
          fxCtx.globalAlpha = 1;
          if (particles.length === 0) {
            fxCtx.clearRect(0, 0, fxCanvas.width, fxCanvas.height);
          }
        }

        rafId = window.requestAnimationFrame(tick);
      }

      if (typeof window.requestAnimationFrame === "function") {
        rafId = window.requestAnimationFrame(tick);
      }

      if (typeof fetch === "function") {
        fetch("/dsh-ski-pet/manifest.json")
          .then(function (r) { return r.json(); })
          .then(function (data) {
            if (disposed) return;
            actionsList = Array.isArray(data.actions) ? data.actions : [];
            actionsList.forEach(function (a) { actionsMap[a.id] = a; });
            if (data && data.byAction && typeof data.byAction === "object") {
              tipsByAction = data.byAction;
              perActionBags = {};
              perActionToggle = {};
            }
            renderMenu();
            playAction("idle_breath", false);
            scheduleNextAutoAction();
          })
          .catch(function () {});
      }

      return function cleanup() {
        disposed = true;
        clearPendingTransitions();
        if (rafId && typeof window.cancelAnimationFrame === "function") window.cancelAnimationFrame(rafId);
        if (bubbleTimer) clearTimeout(bubbleTimer);
        if (autoActionTimer) clearTimeout(autoActionTimer);
        if (idleSleepTimer) clearTimeout(idleSleepTimer);
        if (taskPollTimer) clearInterval(taskPollTimer);
        if (taskBubbleTimer) clearInterval(taskBubbleTimer);
        document.removeEventListener("click", onDocClick);
        window.removeEventListener("resize", onResize);
        root.remove();
        summonBtn.remove();
        fxCanvas.remove();
        if (styleEl) styleEl.remove();
      };
    }

    exports.apply = function apply(ctx) {
      var cleanup = mountPet();
      if (ctx && typeof ctx.effect === "function") {
        ctx.effect(function () { return cleanup; });
      } else if (ctx && typeof ctx.on === "function") {
        ctx.on("dispose", cleanup);
      }
    };

    exports.default = { name: MOD_ID, apply: exports.apply };
    return module.exports;
  }

  if (typeof window !== "undefined" && window.__ModuleLoader__ && typeof window.__ModuleLoader__.load === "function") {
    window.__ModuleLoader__.load({ id: MOD_ID, factory: factory });
  } else if (typeof module !== "undefined" && module.exports) {
    factory(function () { return {}; }, module, module.exports);
  }
})();
