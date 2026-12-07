(function () {
  "use strict";

  var cfg = window.PQ_CONFIG || {};

  function goal(name, params) {
    if (typeof window.pqGoal === "function") {
      window.pqGoal(name, params);
    }
  }

  // ---------- Ссылки на бота ----------

  if (cfg.botUrl) {
    document.querySelectorAll("[data-bot-link]").forEach(function (link) {
      var href = cfg.botUrl;
      var placement = link.getAttribute("data-placement") || "link";

      // Telegram передаёт боту start-параметр: /start landing_hero.
      // Так видно, из какого блока пришёл пользователь.
      try {
        var url = new URL(cfg.botUrl);
        url.searchParams.set("start", "landing_" + placement);
        href = url.toString();
      } catch (error) {
        // Если URL задан нестандартно, оставляем его как есть.
      }

      link.setAttribute("href", href);
    });
  }

  // ---------- Год в подвале ----------

  document.querySelectorAll("[data-year]").forEach(function (node) {
    node.textContent = String(new Date().getFullYear());
  });

  // ---------- Шапка и мобильная кнопка ----------

  var header = document.querySelector(".site-header");
  var mobileCta = document.querySelector("[data-mobile-cta]");
  var hero = document.querySelector(".hero");
  var finalCta = document.querySelector(".final-cta");
  var ticking = false;

  function updateChrome() {
    var y = window.scrollY || window.pageYOffset;

    if (header) {
      header.classList.toggle("is-scrolled", y > 8);
    }

    if (mobileCta && hero) {
      var heroBottom = hero.offsetTop + hero.offsetHeight;
      var nearBottom =
        y + window.innerHeight >
        document.documentElement.scrollHeight - 420;
      var finalVisible = false;

      if (finalCta) {
        var rect = finalCta.getBoundingClientRect();
        finalVisible = rect.top < window.innerHeight * 0.9;
      }

      mobileCta.classList.toggle(
        "is-visible",
        y > heroBottom - 260 && !nearBottom && !finalVisible
      );
    }

    ticking = false;
  }

  function requestChromeUpdate() {
    if (ticking) return;
    ticking = true;
    window.requestAnimationFrame(updateChrome);
  }

  window.addEventListener("scroll", requestChromeUpdate, { passive: true });
  window.addEventListener("resize", requestChromeUpdate);
  updateChrome();

  // ---------- До / после ----------

  var scenes = {
    portrait: {
      src: "assets/img/scene-portrait.jpg",
      beforeAlt: "Портрет до обработки",
      afterAlt: "Портрет после обработки",
      psnr: "34.8",
      ssim: "0.987",
      de: "1.2",
      time: "1.4",
    },
    landscape: {
      src: "assets/img/scene-landscape.jpg",
      beforeAlt: "Пейзаж до обработки",
      afterAlt: "Пейзаж после обработки",
      psnr: "36.2",
      ssim: "0.991",
      de: "0.9",
      time: "1.7",
    },
    product: {
      src: "assets/img/scene-product.jpg",
      beforeAlt: "Предметная съёмка до обработки",
      afterAlt: "Предметная съёмка после обработки",
      psnr: "33.6",
      ssim: "0.983",
      de: "1.6",
      time: "1.2",
    },
  };

  var ba = document.querySelector("[data-ba]");
  var baFrame = document.querySelector("[data-ba-frame]");
  var baRange = document.querySelector("[data-ba-range]");
  var baSceneImgs = Array.prototype.slice.call(document.querySelectorAll("[data-ba-scene]"));
  var baTabs = Array.prototype.slice.call(document.querySelectorAll(".ba-tab"));
  var metricPsnr = document.querySelector("[data-metric-psnr]");
  var metricSsim = document.querySelector("[data-metric-ssim]");
  var metricDe = document.querySelector("[data-metric-de]");
  var metricTime = document.querySelector("[data-metric-time]");
  var baInteracted = false;

  function setComparison(value) {
    if (!baFrame) return;
    var pos = Math.max(0, Math.min(100, Number(value) || 0));
    baFrame.style.setProperty("--pos", pos + "%");
    if (baRange) {
      if (String(baRange.value) !== String(Math.round(pos))) {
        baRange.value = String(Math.round(pos));
      }
      baRange.setAttribute("aria-valuetext", Math.round(pos) + " процентов результата");
    }
  }

  function trackBaInteraction() {
    if (baInteracted) return;
    baInteracted = true;
    goal("before_after_interact");
  }

  if (baRange) {
    baRange.addEventListener("input", function () {
      setComparison(baRange.value);
      trackBaInteraction();
    });
    baRange.addEventListener("keydown", trackBaInteraction);
  }

  // Перетаскивание: горизонтальный жест двигает ползунок, вертикальный —
  // остаётся прокруткой страницы.
  if (baFrame) {
    var drag = null;

    function positionFromClientX(clientX) {
      var rect = baFrame.getBoundingClientRect();
      if (!rect.width) return 52;
      return ((clientX - rect.left) / rect.width) * 100;
    }

    function capture(pointerId) {
      try {
        baFrame.setPointerCapture(pointerId);
      } catch (error) {
        // pointer capture не критичен
      }
    }

    baFrame.addEventListener("pointerdown", function (event) {
      if (event.pointerType === "mouse" && event.button !== 0) return;

      drag = {
        id: event.pointerId,
        startX: event.clientX,
        startY: event.clientY,
        active: false,
        cancelled: false,
      };

      if (event.target.closest(".ba__handle")) {
        drag.active = true;
        capture(event.pointerId);
        trackBaInteraction();
      }
    });

    baFrame.addEventListener(
      "pointermove",
      function (event) {
        if (!drag || drag.id !== event.pointerId) return;

        var dx = event.clientX - drag.startX;
        var dy = event.clientY - drag.startY;

        if (!drag.active) {
          if (Math.abs(dx) > 5 && Math.abs(dx) > Math.abs(dy)) {
            drag.active = true;
            capture(event.pointerId);
            trackBaInteraction();
          } else if (Math.abs(dy) > 8) {
            drag.cancelled = true;
            return;
          } else {
            return;
          }
        }

        event.preventDefault();
        setComparison(positionFromClientX(event.clientX));
      },
      { passive: false }
    );

    function endDrag(event) {
      if (!drag || drag.id !== event.pointerId) return;

      if (!drag.cancelled && !drag.active) {
        setComparison(positionFromClientX(event.clientX));
        trackBaInteraction();
      }

      drag = null;
    }

    baFrame.addEventListener("pointerup", endDrag);
    baFrame.addEventListener("pointercancel", function (event) {
      if (drag && drag.id === event.pointerId) drag = null;
    });
  }

  function setMetric(node, value, unit) {
    if (!node) return;
    node.innerHTML = value + (unit ? ' <small>' + unit + "</small>" : "");
  }

  function selectScene(key) {
    var scene = scenes[key];
    if (!scene || !baSceneImgs.length) return;

    baTabs.forEach(function (tab) {
      var active = tab.getAttribute("data-scene") === key;
      tab.classList.toggle("is-active", active);
      tab.setAttribute("aria-selected", active ? "true" : "false");
    });

    // Кадры всех сцен уже в DOM: переключаем видимость, а не src,
    // чтобы картинка не мигала и не исчезала на время загрузки.
    baSceneImgs.forEach(function (img) {
      var active = img.getAttribute("data-ba-scene") === key;
      img.classList.toggle("is-active", active);
      if (!active) return;
      img.alt = img.classList.contains("ba__img--before") ? scene.beforeAlt : scene.afterAlt;
    });

    setMetric(metricPsnr, scene.psnr, "dB");
    setMetric(metricSsim, scene.ssim, "");
    setMetric(metricDe, scene.de, "");
    setMetric(metricTime, scene.time, "с");

    goal("scene_switch", { scene: key });
  }

  // Предзагрузка кадров при приближении к блоку: иначе при переключении
  // сцены картинка на мгновение исчезает, пока грузится новый файл.
  function preloadScenes() {
    Object.keys(scenes).forEach(function (key) {
      var img = new Image();
      img.decoding = "async";
      img.src = scenes[key].src;
    });
  }

  if (ba && "IntersectionObserver" in window) {
    var scenesObserver = new IntersectionObserver(
      function (entries) {
        for (var i = 0; i < entries.length; i++) {
          if (!entries[i].isIntersecting) continue;
          preloadScenes();
          scenesObserver.disconnect();
          return;
        }
      },
      { rootMargin: "400px 0px" }
    );
    scenesObserver.observe(ba);
  } else {
    window.setTimeout(preloadScenes, 1200);
  }

  baTabs.forEach(function (tab, index) {
    tab.addEventListener("click", function () {
      selectScene(tab.getAttribute("data-scene"));
    });

    tab.addEventListener("keydown", function (event) {
      if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
      event.preventDefault();
      var direction = event.key === "ArrowRight" ? 1 : -1;
      var next = (index + direction + baTabs.length) % baTabs.length;
      baTabs[next].focus();
      baTabs[next].click();
    });
  });

  if (ba) {
    setComparison(baRange ? baRange.value : 52);
  }

  // ---------- Табы кода ----------

  var codeTabs = Array.prototype.slice.call(document.querySelectorAll(".code-tab"));
  var codePanels = Array.prototype.slice.call(document.querySelectorAll("[data-code-panel]"));
  var copyButton = document.querySelector("[data-copy-code]");

  function selectCode(key) {
    codeTabs.forEach(function (tab) {
      var active = tab.getAttribute("data-code-tab") === key;
      tab.classList.toggle("is-active", active);
      tab.setAttribute("aria-selected", active ? "true" : "false");
    });

    codePanels.forEach(function (panel) {
      panel.classList.toggle(
        "is-active",
        panel.getAttribute("data-code-panel") === key
      );
    });
  }

  codeTabs.forEach(function (tab, index) {
    tab.addEventListener("click", function () {
      selectCode(tab.getAttribute("data-code-tab"));
    });

    tab.addEventListener("keydown", function (event) {
      if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
      event.preventDefault();
      var direction = event.key === "ArrowRight" ? 1 : -1;
      var next = (index + direction + codeTabs.length) % codeTabs.length;
      codeTabs[next].focus();
      codeTabs[next].click();
    });
  });

  function legacyCopy(text) {
    var area = document.createElement("textarea");
    area.value = text;
    area.setAttribute("readonly", "");
    area.style.position = "fixed";
    area.style.opacity = "0";
    document.body.appendChild(area);
    area.focus();
    area.select();

    var ok = false;
    try {
      ok = document.execCommand("copy");
    } catch (error) {
      ok = false;
    } finally {
      document.body.removeChild(area);
    }

    if (!ok) throw new Error("copy failed");
  }

  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text).catch(function () {
        legacyCopy(text);
      });
    }

    return new Promise(function (resolve, reject) {
      try {
        legacyCopy(text);
        resolve();
      } catch (error) {
        reject(error);
      }
    });
  }

  if (copyButton) {
    var copyLabel = copyButton.querySelector("span");
    var copyTimer = null;

    copyButton.addEventListener("click", function () {
      var activePanel = document.querySelector(".code-panel.is-active code");
      if (!activePanel) return;

      copyText(activePanel.textContent).then(
        function () {
          copyButton.classList.add("is-copied");
          if (copyLabel) copyLabel.textContent = "Скопировано";
          goal("api_copy");

          window.clearTimeout(copyTimer);
          copyTimer = window.setTimeout(function () {
            copyButton.classList.remove("is-copied");
            if (copyLabel) copyLabel.textContent = "Копировать";
          }, 1800);
        },
        function () {
          if (copyLabel) copyLabel.textContent = "Не вышло";
          window.clearTimeout(copyTimer);
          copyTimer = window.setTimeout(function () {
            if (copyLabel) copyLabel.textContent = "Копировать";
          }, 1800);
        }
      );
    });
  }

  // ---------- Плавный скролл с учётом шапки ----------

  document.querySelectorAll('a[href^="#"]').forEach(function (link) {
    link.addEventListener("click", function (event) {
      var id = link.getAttribute("href");
      if (!id || id === "#") return;

      var target = document.querySelector(id);
      if (!target) return;

      event.preventDefault();
      var headerHeight = header ? header.offsetHeight : 0;
      var top =
        target.getBoundingClientRect().top +
        window.scrollY -
        headerHeight -
        12;

      window.scrollTo({
        top: Math.max(0, top),
        behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
          ? "auto"
          : "smooth",
      });

      if (history.replaceState) {
        history.replaceState(null, "", id);
      }
    });
  });
})();
