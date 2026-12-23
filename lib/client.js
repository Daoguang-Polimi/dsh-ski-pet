(function () {
  var MOD_ID = "dsh-ski-pet";
  var STORAGE_KEY = "dsh-ski-pet:state:v1";
  var STYLE_ATTR = 'style[data-plugin="' + MOD_ID + '"]';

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
        "#dsh-ski-pet-root { position: fixed; z-index: 9998; pointer-events: none; user-select: none; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; }",
        "#dsh-ski-pet-stage { position: relative; pointer-events: auto; cursor: grab; display: flex; flex-direction: column; align-items: center; }",
        "#dsh-ski-pet-stage.dragging { cursor: grabbing; }",
        "#dsh-ski-pet-video { display: block; object-fit: contain; pointer-events: none; filter: drop-shadow(0 6px 12px rgba(15, 23, 42, 0.25)); }",
        "#dsh-ski-pet-bubble { position: absolute; bottom: calc(100% + 6px); left: 50%; transform: translateX(-50%); max-width: 240px; width: max-content; background: rgba(15, 23, 42, 0.9); color: #f8fafc; border: 1px solid rgba(56, 189, 248, 0.45); border-radius: 12px; padding: 7px 11px; font-size: 12px; line-height: 1.45; box-shadow: 0 8px 20px rgba(0, 0, 0, 0.28); backdrop-filter: blur(8px); opacity: 0; transition: opacity 0.2s ease; pointer-events: none; }",
        "#dsh-ski-pet-bubble.visible { opacity: 1; }",
        "#dsh-ski-pet-menu { position: absolute; bottom: calc(100% + 10px); right: 0; width: 256px; max-height: 360px; overflow-y: auto; background: rgba(15, 23, 42, 0.95); color: #e2e8f0; border: 1px solid rgba(56, 189, 248, 0.4); border-radius: 14px; padding: 10px; box-shadow: 0 12px 32px rgba(0, 0, 0, 0.4); backdrop-filter: blur(10px); pointer-events: auto; display: none; }",
        "#dsh-ski-pet-menu.open { display: block; }",
        ".dsh-ski-menu-hdr { display: flex; justify-content: space-between; align-items: center; font-size: 12px; font-weight: 600; color: #38bdf8; margin-bottom: 8px; padding-bottom: 6px; border-bottom: 1px solid rgba(148, 163, 184, 0.2); }",
        ".dsh-ski-cat-title { font-size: 11px; color: #94a3b8; margin: 6px 0 4px; }",
        ".dsh-ski-btn-grid { display: flex; flex-wrap: wrap; gap: 4px; }",
        ".dsh-ski-btn { background: rgba(30, 41, 59, 0.9); color: #e2e8f0; border: 1px solid rgba(148, 163, 184, 0.25); border-radius: 7px; padding: 3px 7px; font-size: 11px; cursor: pointer; }",
        ".dsh-ski-btn:hover, .dsh-ski-btn.active { background: rgba(56, 189, 248, 0.25); border-color: #38bdf8; color: #fff; }",
        ".dsh-ski-controls { display: flex; align-items: center; gap: 6px; margin-top: 8px; padding-top: 6px; border-top: 1px solid rgba(148, 163, 184, 0.2); font-size: 11px; }",
        "#dsh-ski-pet-summon { position: fixed; right: 16px; bottom: 16px; z-index: 9998; background: rgba(15, 23, 42, 0.9); color: #f8fafc; border: 1px solid rgba(56, 189, 248, 0.5); border-radius: 999px; padding: 6px 12px; font-size: 12px; cursor: pointer; box-shadow: 0 6px 16px rgba(0, 0, 0, 0.25); display: none; }",
        "#dsh-ski-pet-summon.visible { display: inline-flex; align-items: center; gap: 5px; }"
      ].join("\n");
      document.head.appendChild(style);
      return style;
    }

    function mountPet() {
      if (typeof document === "undefined" || !document.body) return function () {};
      var existing = document.getElementById("dsh-ski-pet-root");
      if (existing) existing.remove();
      var existingSummon = document.getElementById("dsh-ski-pet-summon");
      if (existingSummon) existingSummon.remove();

      var styleEl = injectStyles();
      var saved = loadSavedState();
      var scale = typeof saved.scale === "number" ? saved.scale : 1.0;
      var chatterEnabled = saved.chatter !== false;
      var hidden = Boolean(saved.hidden);

      var root = document.createElement("div");
      root.id = "dsh-ski-pet-root";
      root.style.left = (typeof saved.x === "number" ? saved.x : Math.max(16, window.innerWidth - 260)) + "px";
      root.style.top = (typeof saved.y === "number" ? saved.y : Math.max(16, window.innerHeight - 190)) + "px";

      var stage = document.createElement("div");
      stage.id = "dsh-ski-pet-stage";
      stage.title = "左键互动 / 拖拽移动 / 右键打开滑雪动作菜单";

      var bubble = document.createElement("div");
      bubble.id = "dsh-ski-pet-bubble";

      var video = document.createElement("video");
      video.id = "dsh-ski-pet-video";
      video.autoplay = true;
      video.muted = true;
      video.playsInline = true;
      video.width = Math.round(240 * scale);
      video.height = Math.round(135 * scale);

      var menu = document.createElement("div");
      menu.id = "dsh-ski-pet-menu";

      stage.appendChild(bubble);
      stage.appendChild(video);
      stage.appendChild(menu);
      root.appendChild(stage);
      document.body.appendChild(root);

      var summonBtn = document.createElement("button");
      summonBtn.id = "dsh-ski-pet-summon";
      summonBtn.textContent = "⛷️ 召唤雪宝小双板";
      document.body.appendChild(summonBtn);

      var actionsMap = {};
      var actionsList = [];
      var tipsList = [];
      var currentAction = null;
      var bubbleTimer = null;
      var chatterTimer = null;
      var idleSleepTimer = null;
      var disposed = false;

      function applyVisibility() {
        root.style.display = hidden ? "none" : "block";
        summonBtn.classList.toggle("visible", hidden);
      }
      applyVisibility();

      function showBubble(text, ms) {
        if (!text || disposed) return;
        bubble.textContent = text;
        bubble.classList.add("visible");
        if (bubbleTimer) clearTimeout(bubbleTimer);
        bubbleTimer = setTimeout(function () {
          bubble.classList.remove("visible");
        }, ms || 5000);
      }

      function pickRandomTip() {
        if (!tipsList.length) return "小声念叨：胫骨轻贴鞋舌、重心压前掌，千万别后坐～";
        var item = tipsList[Math.floor(Math.random() * tipsList.length)];
        return typeof item === "string" ? item : (item.text || item.tip || "");
      }

      function resetSleepTimer() {
        if (idleSleepTimer) clearTimeout(idleSleepTimer);
        idleSleepTimer = setTimeout(function () {
          if (!disposed && !hidden && currentAction && currentAction.id.indexOf("sleep_") !== 0) {
            playAction("sleep_start");
          }
        }, 180000);
      }

      function playAction(actionId) {
        var act = actionsMap[actionId];
        if (!act || disposed) return;
        currentAction = act;
        video.loop = Boolean(act.loop);
        video.src = "/dsh-ski-pet/webm/" + encodeURIComponent(act.file);
        var p = video.play();
        if (p && typeof p.catch === "function") p.catch(function () {});

        var btns = menu.querySelectorAll(".dsh-ski-btn[data-act]");
        for (var i = 0; i < btns.length; i++) {
          btns[i].classList.toggle("active", btns[i].getAttribute("data-act") === actionId);
        }
        if (actionId.indexOf("sleep_") !== 0) resetSleepTimer();
      }

      video.addEventListener("ended", function () {
        if (currentAction && currentAction.next && actionsMap[currentAction.next]) {
          playAction(currentAction.next);
        }
      });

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
              playAction(a.id);
              menu.classList.remove("open");
            };
            grid.appendChild(b);
          });
          menu.appendChild(grid);
        });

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

        var sizeBtn = document.createElement("button");
        sizeBtn.className = "dsh-ski-btn";
        sizeBtn.textContent = "缩放 " + Math.round(scale * 100) + "%";
        sizeBtn.onclick = function () {
          scale = scale >= 1.4 ? 0.75 : Number((scale + 0.25).toFixed(2));
          video.width = Math.round(240 * scale);
          video.height = Math.round(135 * scale);
          sizeBtn.textContent = "缩放 " + Math.round(scale * 100) + "%";
          saveState({ scale: scale });
        };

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
        ctrl.appendChild(sizeBtn);
        ctrl.appendChild(hideBtn);
        menu.appendChild(ctrl);
      }

      summonBtn.onclick = function () {
        hidden = false;
        applyVisibility();
        saveState({ hidden: false });
        showBubble("我又滑回来啦！今天冲哪条道？", 3500);
      };

      // Dragging + Click interaction
      var dragging = false;
      var moved = false;
      var startX = 0, startY = 0, origLeft = 0, origTop = 0;

      function onMouseMove(e) {
        if (!dragging) return;
        var dx = e.clientX - startX;
        var dy = e.clientY - startY;
        if (Math.abs(dx) > 4 || Math.abs(dy) > 4) moved = true;
        var nx = Math.min(Math.max(0, origLeft + dx), window.innerWidth - video.width);
        var ny = Math.min(Math.max(0, origTop + dy), window.innerHeight - video.height);
        root.style.left = nx + "px";
        root.style.top = ny + "px";
      }

      function onMouseUp() {
        if (!dragging) return;
        dragging = false;
        stage.classList.remove("dragging");
        if (moved) {
          saveState({ x: parseFloat(root.style.left) || 0, y: parseFloat(root.style.top) || 0 });
        } else {
          if (currentAction && currentAction.id === "sleep_loop") {
            playAction("sleep_end");
            showBubble("唔… 睡醒推镜继续陪你！", 3500);
          } else {
            var funPool = ["turn_hop", "trick_grab", "tech_stop"];
            playAction(funPool[Math.floor(Math.random() * funPool.length)]);
            showBubble(pickRandomTip(), 5000);
          }
        }
      }

      stage.addEventListener("mousedown", function (e) {
        if (e.button !== 0 || menu.contains(e.target)) return;
        dragging = true;
        moved = false;
        startX = e.clientX;
        startY = e.clientY;
        origLeft = parseFloat(root.style.left) || 0;
        origTop = parseFloat(root.style.top) || 0;
        stage.classList.add("dragging");
      });

      stage.addEventListener("contextmenu", function (e) {
        e.preventDefault();
        menu.classList.toggle("open");
      });

      function onDocClick(e) {
        if (!root.contains(e.target)) menu.classList.remove("open");
      }

      window.addEventListener("mousemove", onMouseMove);
      window.addEventListener("mouseup", onMouseUp);
      document.addEventListener("click", onDocClick);

      chatterTimer = setInterval(function () {
        if (!disposed && !hidden && chatterEnabled) {
          showBubble(pickRandomTip(), 6000);
        }
      }, 45000);

      // Load manifest from standalone host route
      if (typeof fetch === "function") {
        fetch("/dsh-ski-pet/manifest.json")
          .then(function (r) { return r.json(); })
          .then(function (data) {
            if (disposed) return;
            actionsList = Array.isArray(data.actions) ? data.actions : [];
            actionsList.forEach(function (a) { actionsMap[a.id] = a; });
            tipsList = Array.isArray(data.tips) ? data.tips : [];
            renderMenu();
            playAction("idle_breath");
          })
          .catch(function () {});
      }

      return function cleanup() {
        disposed = true;
        if (bubbleTimer) clearTimeout(bubbleTimer);
        if (chatterTimer) clearInterval(chatterTimer);
        if (idleSleepTimer) clearTimeout(idleSleepTimer);
        window.removeEventListener("mousemove", onMouseMove);
        window.removeEventListener("mouseup", onMouseUp);
        document.removeEventListener("click", onDocClick);
        root.remove();
        summonBtn.remove();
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
