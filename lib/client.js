(function () {
  var MOD_ID = "dsh-ski-pet";
  var STORAGE_KEY = "dsh-ski-pet:state:v1";
  var STYLE_ATTR = 'style[data-plugin="' + MOD_ID + '"]';

  var GRAVITY = 1450;
  var BOUNCE = 0.42;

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

  var ACTION_BUBBLES = {
    idle_breath: [
      "【持杖待机】胫骨轻贴鞋舌、重心压前掌，标准滑雪站姿随时待命～",
      "【持杖待机】嘶… 窗外看着像完美面条雪，好想搓两趟卡宾呀…",
      "【持杖待机】雪镜擦得锃亮，今天陪你稳稳刷完每一条道！"
    ],
    idle_bounce: [
      "【颠板热身】上道前原地颠颠板，把脚踝和膝盖活动开，待会儿更好立刃！",
      "【颠板热身】嘿咻嘿咻～ 找找雪板弹性，准备随时冲刺下一趟！",
      "【颠板热身】热身做到位，大弯小弯都不虚，主人也顺便活动下脖子吧～"
    ],
    move_snowplow: [
      "【犁式慢滑】内八字板型锁稳，外侧腿吃重，下陡坡也能从容控速～",
      "【犁式慢滑】过弯心别急着并板呀，稳稳推雪减速才最安全！",
      "【犁式慢滑】一步一个脚印画 S 弯，基础打牢后面进阶超丝滑～"
    ],
    move_parallel: [
      "【平行回转】双板全程平行等距，引申释放再同步换刃，丝滑走弧！",
      "【平行回转】上身稳稳朝向滚落线，下半身像雨刷一样灵活摆动～",
      "【平行回转】节奏感拉满！左弯、右弯，就像代码重构一样顺畅～"
    ],
    move_carving: [
      "【卡宾刻滑】护目镜拉下来啦！髋部反弓折叠，60° 高立刃走双轨！",
      "【卡宾刻滑】听这雪刃切进硬雪的刷刷声，太解压啦～",
      "【卡宾刻滑】重心压在外侧刃上，不搓雪纯走刃，这波弧线绝了！"
    ],
    turn_step: [
      "【碎步换向】小碎步原地扇形调头最稳当，缆车排队区必备神技！",
      "【碎步换向】左挪一步、右挪一步，狭窄雪道也能优雅掉头～",
      "【碎步换向】板尾别交叉打架哦，碎步换向稳得一批！"
    ],
    turn_hop: [
      "【轻跳换向】嘿咻！双杖轻撑原地 180° 轻跳换向，收紧核心稳落地～",
      "【轻跳换向】陡坡空间小？直接一个轻跳换刃，干脆利落！",
      "【轻跳换向】跳起收腿再柔和屈膝落地，膝盖减震满分！"
    ],
    tech_stop: [
      "【急停喷雪】横板高立刃冰球式急停！漫天雪雾帅不帅？",
      "【急停喷雪】刹住啦！记得别停在雪道正中间和坡顶盲区哦～",
      "【急停喷雪】双板瞬间横向立刃锁死，说停就停，控速满分！"
    ],
    lift_magic_carpet: [
      "【乘坐魔毯】双板平行踩稳魔毯，眼睛看前方，轻轻松松送上坡～",
      "【乘坐魔毯】在魔毯上别乱晃呀，快到终点记得顺势向前滑出！",
      "【乘坐魔毯】慢慢悠悠上山中，正好攒波体力准备下一趟！"
    ],
    lift_board_chairlift: [
      "【坐上吊椅】雪杖收进一只手，看准椅面稳稳坐下，立刻拉下安全护栏！",
      "【坐上吊椅】板尖微微抬起别挂雪，上吊椅一气呵成～",
      "【坐上吊椅】护栏压好啦，出发去山顶看雪景咯！"
    ],
    lift_chairlift: [
      "【吊椅索道】晃悠晃悠上山顶～ 歇歇大腿，俯瞰整片雪场太治愈了！",
      "【吊椅索道】迎面小风吹着，坐缆车就是滑雪最放松的回血时间～",
      "【吊椅索道】头班缆车的快乐谁懂呀，山顶无痕面条雪我来啦！"
    ],
    lift_tbar: [
      "【T型拖牵】横杆稳稳顶在屁股后边，千万别一屁股坐下去，站直跟它滑！",
      "【T型拖牵】双板保持平行走直线，拖牵拉着上坡超省力～",
      "【T型拖牵】稳住核心不后仰，快到站再优雅放开横杆！"
    ],
    trick_grab: [
      "【空中抓板】腾空起跳 Mute Grab！稳稳抓住板刃落地，帅不帅？",
      "【空中抓板】飞台出鞘，空中收膝拉满滞空姿态，公园气氛组就位！",
      "【空中抓板】起飞咯！稳住核心柔和落地～"
    ],
    trick_spin360: [
      "【空中360】留头甩肩抱膝转体 360°！视线锁定落地点稳稳接住！",
      "【空中360】转起来啦！一周圆满落地，丝滑得像一次通过单测！",
      "【空中360】高难度旋转打卡，给今天的好状态加个分！"
    ],
    trick_backflip: [
      "【后空翻】高光大招来咯！腾空后空翻一气呵成，全场欢呼！",
      "【后空翻】收腹抱团翻过去——稳稳落地，这波操作拉满！",
      "【后空翻】大招放完心情超爽，主人的灵感也跟着起飞吧！"
    ],
    safety_fall: [
      "【安全摔倒】哎呀失衡啦！收紧下巴、手臂抱胸侧身倒，绝不用手腕硬撑！",
      "【安全摔倒】摔倒不可怕，保护好手腕和膝盖，拍拍雪马上再战！",
      "【安全摔倒】标准安全侧摔示范！顺势卸力毫发无伤～"
    ],
    sleep_start: [
      "【准备睡觉】滑累啦，摘下护目镜抱紧雪杖，靠着雪堆眯一小会儿…",
      "【准备睡觉】先收板休息下，有任务随时叫醒我哦…"
    ],
    sleep_loop: [
      "【抱杖打呼】Zzz… 别吵… 正在梦里刷齐腰深粉雪…",
      "【抱杖打呼】呼噜… 明天抢头班缆车… 咕噜咕噜…",
      "【抱杖打呼】Zzz… 抱紧雪杖睡得香，点击我就醒来陪你～"
    ],
    sleep_end: [
      "【醒来起立】唔… 睡饱啦！推起雪镜满血起立，继续陪你并肩作战！",
      "【醒来起立】电充满咯！精神抖擞重回雪道～"
    ]
  };

  var TASK_PROGRESS_LINES = [
    "【任务执行中 · {sec}s】Agent 正在全力推进，雪宝帮你打蜡修刃盯进度～",
    "【任务执行中 · {sec}s】正在深度思考与执行中，稳稳过滚落线，马上出结果！",
    "【任务执行中 · {sec}s】工具链路顺畅运转中，双板并行稳步滑向终点～",
    "【任务执行中 · {sec}s】长坡慢滑不心急，任务正在踏实推进中…"
  ];

  var ENCOURAGE_LINES = [
    "【加油打气】你已经推进得很棒啦！趁任务跑着活动下肩膀和手腕～",
    "【加油打气】稳住重心不后坐，这波硬核需求咱们一定漂亮收弯！",
    "【加油打气】辛苦啦！喝口温水歇十秒，剩下的交给 Harness 和雪宝盯着～",
    "【加油打气】每攻克一个难题就像刷下一条黑道，你超厉害的！",
    "【加油打气】别给自己太大压力，保持自己的节奏，一步步滑就超稳～"
  ];

  var TASK_DONE_LINES = [
    "【任务完成 · 耗时 {sec}s】漂亮！一道干净利落的双轨卡宾完美收弯，干得漂亮～",
    "【任务完成 · 耗时 {sec}s】冲线成功！奖励一杯加棉花糖的热可可，继续加油！",
    "【任务完成 · 耗时 {sec}s】圆满落地！这趟滑得超顺，你太棒啦～"
  ];

  function pick(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
  }

  function clamp(v, min, max) {
    return Math.min(max, Math.max(min, v));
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
        "#dsh-ski-pet-video { display: block; object-fit: contain; pointer-events: none; filter: drop-shadow(0 6px 12px rgba(15, 23, 42, 0.25)); }",
        "#dsh-ski-pet-quickbar { position: absolute; bottom: -6px; right: 6px; display: flex; gap: 3px; opacity: 0; transition: opacity 0.18s ease; pointer-events: auto; }",
        "#dsh-ski-pet-stage:hover #dsh-ski-pet-quickbar { opacity: 1; }",
        ".dsh-ski-qbtn { width: 22px; height: 22px; border-radius: 999px; border: 1px solid rgba(56, 189, 248, 0.55); background: rgba(15, 23, 42, 0.88); color: #e2e8f0; font-size: 12px; line-height: 1; display: inline-flex; align-items: center; justify-content: center; cursor: pointer; padding: 0; }",
        ".dsh-ski-qbtn:hover { background: rgba(56, 189, 248, 0.35); color: #fff; }",
        "#dsh-ski-pet-bubble { position: absolute; bottom: calc(100% + 6px); left: 50%; transform: translateX(-50%); max-width: 260px; width: max-content; background: rgba(15, 23, 42, 0.92); color: #f8fafc; border: 1px solid rgba(56, 189, 248, 0.5); border-radius: 12px; padding: 7px 11px; font-size: 12px; line-height: 1.48; box-shadow: 0 8px 20px rgba(0, 0, 0, 0.28); backdrop-filter: blur(8px); opacity: 0; transition: opacity 0.2s ease; pointer-events: none; }",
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

      // Snow & trick particle FX canvas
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

      // Physics state (matching dsh_ski_pet_live_demo.html simulator!)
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
      var dragOffsetX = 0;
      var dragOffsetY = 0;
      var lastPtrX = 0;
      var lastPtrY = 0;
      var lastPtrT = 0;
      var activeAirTrick = null;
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
          showBubble("当前桌宠大小：" + Math.round(scale * 100) + "%", 1800, false);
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
      var tipsList = [];
      var shuffleBag = [];
      var currentAction = null;
      var bubbleTimer = null;
      var autoActionTimer = null;
      var idleSleepTimer = null;
      var taskPollTimer = null;
      var taskBubbleTimer = null;
      var rafId = null;
      var disposed = false;

      // Strictly authoritative task state
      var taskRunning = false;
      var taskStartedAt = 0;
      var taskBubbleToggle = 0;
      var hostTaskRunning = false;

      function applyVisibility() {
        root.style.display = hidden ? "none" : "block";
        fxCanvas.style.display = hidden ? "none" : "block";
        summonBtn.classList.toggle("visible", hidden);
      }
      applyVisibility();

      function showBubble(text, ms, isTaskMode) {
        if (!text || disposed) return;
        bubble.textContent = text;
        bubble.classList.toggle("task-mode", Boolean(isTaskMode));
        bubble.classList.add("visible");
        if (bubbleTimer) clearTimeout(bubbleTimer);
        bubbleTimer = setTimeout(function () {
          bubble.classList.remove("visible");
        }, ms || 5200);
      }

      function getMatchedBubbleForAction(actionId) {
        var lines = ACTION_BUBBLES[actionId];
        if (lines && lines.length) {
          if ((actionId === "idle_breath" || actionId === "idle_bounce") && tipsList.length && Math.random() < 0.35) {
            var item = pick(tipsList);
            var txt = typeof item === "string" ? item : (item.text || item.tip || "");
            if (txt) return txt;
          }
          return pick(lines);
        }
        return "【滑雪碎碎念】稳住重心压前掌，滑出最丝滑的弧线～";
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
          if (!hidden && !isDragging && !activeAirTrick && (!currentAction || currentAction.id.indexOf("sleep_") !== 0)) {
            if (taskRunning) {
              var workPool = ["move_carving", "move_parallel", "idle_bounce", "move_snowplow", "lift_magic_carpet"];
              var nextWork = pick(workPool.filter(function (id) { return actionsMap[id] && (!currentAction || currentAction.id !== id); }));
              if (nextWork) playAction(nextWork, false);
            } else {
              var nextId = nextShuffledAction(currentAction ? currentAction.id : null);
              playAction(nextId, chatterEnabled);
            }
          }
          scheduleNextAutoAction();
        }, delay);
      }

      function playAction(actionId, announce) {
        var act = actionsMap[actionId];
        if (!act || disposed) return;
        var changed = !currentAction || currentAction.id !== actionId;
        currentAction = act;
        if (actionId.indexOf("trick_") !== 0 && actionId.indexOf("sleep_") !== 0) {
          lastGroundedAction = actionId;
        }
        video.loop = Boolean(act.loop);
        if (changed || !video.src) {
          video.src = "/dsh-ski-pet/webm/" + encodeURIComponent(act.file);
        }
        var p = video.play();
        if (p && typeof p.catch === "function") p.catch(function () {});

        var btns = menu.querySelectorAll(".dsh-ski-btn[data-act]");
        for (var i = 0; i < btns.length; i++) {
          btns[i].classList.toggle("active", btns[i].getAttribute("data-act") === actionId);
        }

        if (announce && chatterEnabled) {
          showBubble(getMatchedBubbleForAction(actionId), 5200, false);
        }
        if (actionId.indexOf("sleep_") !== 0) resetSleepTimer();
      }

      function triggerAirTrick(trickId) {
        activeAirTrick = trickId;
        playAction(trickId, false);
      }

      video.addEventListener("ended", function () {
        if (activeAirTrick) return;
        if (currentAction && currentAction.next && actionsMap[currentAction.next]) {
          var shouldAnnounce = currentAction.next === "lift_chairlift" || currentAction.next === "sleep_loop";
          playAction(currentAction.next, shouldAnnounce);
        }
      });

      // Strictly authoritative DSH task active detection
      function detectAuthoritativeUiTaskActive() {
        try {
          var buttons = document.querySelectorAll("button");
          for (var i = 0; i < buttons.length; i++) {
            var b = buttons[i];
            if (root.contains(b) || b === summonBtn || b.disabled) continue;
            if (b.offsetParent === null) continue;
            var aria = (b.getAttribute("aria-label") || "").trim();
            var title = (b.getAttribute("title") || "").trim();
            var testId = (b.getAttribute("data-testid") || "").trim();
            var txt = (b.textContent || "").trim();
            if (
              /^(stop|stop generating|stop response|abort|cancel turn|停止|停止生成|终止|中断)$/i.test(aria) ||
              /^(stop|stop generating|stop response|abort|cancel turn|停止|停止生成|终止|中断)$/i.test(title) ||
              /^(stop|停止|停止生成|终止)$/i.test(txt) ||
              /stop-button|abort-button|cancel-turn/i.test(testId)
            ) {
              return true;
            }
          }
          var activeNode = document.querySelector('[data-streaming="true"], [data-agent-status="running"], [data-turn-status="running"]');
          if (activeNode && !root.contains(activeNode) && activeNode.offsetParent !== null) {
            return true;
          }
        } catch (e) {}
        return false;
      }

      function isCurrentlyRunning() {
        return hostTaskRunning || detectAuthoritativeUiTaskActive();
      }

      function emitTaskChatter() {
        if (disposed || hidden || !chatterEnabled) return;
        if (!taskRunning || !isCurrentlyRunning()) {
          updateTaskState(false);
          return;
        }
        var elapsedSec = Math.max(1, Math.round((Date.now() - taskStartedAt) / 1000));
        if (taskBubbleToggle % 2 === 0) {
          var line = pick(TASK_PROGRESS_LINES).replace("{sec}", String(elapsedSec));
          showBubble(line, 5600, true);
        } else {
          showBubble(pick(ENCOURAGE_LINES), 5600, true);
        }
        taskBubbleToggle += 1;
      }

      function updateTaskState(nowRunning) {
        if (nowRunning && !taskRunning) {
          taskRunning = true;
          taskStartedAt = Date.now();
          taskBubbleToggle = 0;
          if (idleSleepTimer) clearTimeout(idleSleepTimer);
          if (currentAction && currentAction.id.indexOf("sleep_") === 0) {
            playAction("sleep_end", false);
          } else if (!isDragging && !activeAirTrick) {
            playAction(pick(["move_carving", "move_parallel", "idle_bounce"]), false);
          }
          emitTaskChatter();
          if (taskBubbleTimer) clearInterval(taskBubbleTimer);
          taskBubbleTimer = setInterval(emitTaskChatter, 8500);
        } else if (!nowRunning && taskRunning) {
          var durationSec = Math.max(1, Math.round((Date.now() - taskStartedAt) / 1000));
          taskRunning = false;
          if (taskBubbleTimer) {
            clearInterval(taskBubbleTimer);
            taskBubbleTimer = null;
          }
          if (!isDragging && !hidden) {
            var celebrate = pick(["trick_spin360", "trick_grab", "tech_stop"]);
            playAction(celebrate, false);
            if (chatterEnabled) {
              showBubble(pick(TASK_DONE_LINES).replace("{sec}", String(durationSec)), 5200, true);
            }
          }
          resetSleepTimer();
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
              updateTaskState(isCurrentlyRunning());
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
              playAction(a.id, true);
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
        playAction("idle_bounce", false);
        showBubble("我又滑回来啦！今天冲哪条道？", 3800, false);
      };

      // Simulator-grade Pointer Capture Drag & Throw Physics!
      stage.addEventListener("pointerdown", function (e) {
        if (e.button !== 0 || menu.contains(e.target) || quickbar.contains(e.target)) return;
        isDragging = true;
        dragMoved = false;
        activeAirTrick = null;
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

        px = e.clientX - dragOffsetX;
        py = e.clientY - dragOffsetY;
        vx = vx * 0.35 + (dx / dt * 0.72) * 0.65;
        vy = vy * 0.35 + (dy / dt * 0.72) * 0.65;
        lastPtrX = e.clientX;
        lastPtrY = e.clientY;
        lastPtrT = now;
      });

      stage.addEventListener("pointerup", function (e) {
        if (!isDragging) return;
        isDragging = false;
        stage.classList.remove("dragging");
        try { stage.releasePointerCapture(e.pointerId); } catch (_) {}

        var b = getBounds();
        if (!dragMoved) {
          squashX = 1.12;
          squashY = 0.88;
          if (currentAction && currentAction.id.indexOf("sleep_") === 0) {
            playAction("sleep_end", chatterEnabled);
          } else {
            var nextId = nextShuffledAction(currentAction ? currentAction.id : null);
            playAction(nextId, chatterEnabled);
          }
          return;
        }

        vx = clamp(vx, -1450, 1450);
        vy = clamp(vy, -1300, 900);
        var speed = Math.hypot(vx, vy);
        var heightAboveFloor = b.floorY - py;

        // Automatic freestyle ski trick matching throw trajectory (exact simulator tuning!)
        if (heightAboveFloor > 24 || vy < -160 || speed > 260) {
          if (vy < -460 || (heightAboveFloor > 220 && Math.abs(vx) < 420)) {
            triggerAirTrick("trick_backflip");
          } else if (Math.abs(vx) > 380) {
            triggerAirTrick("trick_spin360");
          } else {
            triggerAirTrick("trick_grab");
          }
        } else {
          // Gentle horizontal slide along floor -> clean hockey stop + snow spray
          playAction("tech_stop", chatterEnabled);
          spawnSnowBurst(px + b.w * 0.5, b.floorY + b.h * 0.88, 20, false);
          squashX = 1.14;
          squashY = 0.88;
        }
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

      // Main 60fps physics, squash-and-stretch & snow particle loop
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

            var targetTilt = activeAirTrick === "trick_grab" ? clamp(vx * 0.02, -14, 14) : 0;
            airTiltDeg += (targetTilt - airTiltDeg) * Math.min(1, dt * 10);

            // Wall bounce
            if (px < b.minX) {
              px = b.minX;
              vx = Math.abs(vx) * 0.68;
              if (activeAirTrick) spawnSnowBurst(px + 20, py + b.h * 0.5, 12, true);
            }
            if (px > b.maxX) {
              px = b.maxX;
              vx = -Math.abs(vx) * 0.68;
              if (activeAirTrick) spawnSnowBurst(px + b.w - 20, py + b.h * 0.5, 12, true);
            }
            if (py < b.minY) {
              py = b.minY;
              vy = Math.abs(vy) * BOUNCE;
            }

            // Floor landing!
            if (py >= b.floorY) {
              py = b.floorY;
              var impactSpd = Math.abs(vy);

              if (activeAirTrick) {
                var landedTrick = activeAirTrick;
                activeAirTrick = null;
                airTiltDeg = 0;
                squashX = 1.24;
                squashY = 0.78;
                spawnSnowBurst(px + b.w * 0.5, b.floorY + b.h * 0.9, 26, true);
                if (chatterEnabled) showBubble(getMatchedBubbleForAction(landedTrick), 4600, false);
                playAction(lastGroundedAction || "move_parallel", false);
              } else if (impactSpd > 420) {
                squashX = 1.24;
                squashY = 0.78;
                spawnSnowBurst(px + b.w * 0.5, b.floorY + b.h * 0.9, 18, false);
              } else if (impactSpd > 120) {
                squashX = 1.12;
                squashY = 0.88;
              }

              vy = -vy * BOUNCE;
              vx *= 0.72;
              if (Math.abs(vy) < 45) vy = 0;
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
          // Smooth dynamic lean into drag velocity while holding
          airTiltDeg += (clamp(vx * 0.015, -12, 12) - airTiltDeg) * Math.min(1, dt * 12);
        }

        // Spring squash back to 1.0
        squashX += (1.0 - squashX) * Math.min(1, dt * 11);
        squashY += (1.0 - squashY) * Math.min(1, dt * 11);

        root.style.transform =
          "translate3d(" + px.toFixed(1) + "px, " + py.toFixed(1) + "px, 0) rotate(" + airTiltDeg.toFixed(2) + "deg) scale(" + squashX.toFixed(3) + ", " + squashY.toFixed(3) + ")";

        // Render snow particles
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
            tipsList = Array.isArray(data.tips) ? data.tips : [];
            renderMenu();
            playAction("idle_breath", false);
            scheduleNextAutoAction();
          })
          .catch(function () {});
      }

      return function cleanup() {
        disposed = true;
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
